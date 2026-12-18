/**
 * Classe simulée : des étudiants « bots » qui passent EXACTEMENT par les mêmes
 * fonctions que les vrais étudiants (actions.ts) et la même diffusion.
 * Comportement piloté par la base de connaissances : profil de difficulté par slide,
 * questions réalistes, réponses de quiz biaisées vers les confusions connues,
 * et amélioration visible après une clarification partagée.
 */
import type { SignalLevel } from '../../shared/types';
import { addQuestion, answerQuiz, applySignal, toggleUpvote } from './actions';
import { getKnowledge, getSlideKnowledge } from './knowledge';
import type { Session } from './state';

const BOT_NAMES = [
  'Léa', 'Hugo', 'Inès', 'Yanis', 'Chloé', 'Mathis', 'Camille', 'Adam', 'Manon', 'Sacha',
  'Jade', 'Nathan', 'Louise', 'Rayan', 'Emma', 'Lucas', 'Sarah', 'Noah', 'Lina', 'Théo',
  'Zoé', 'Enzo', 'Maëlle', 'Ilyes', 'Clara', 'Jules', 'Alice', 'Malo', 'Nina', 'Samuel',
];

/** Questions rédigées à la main pour les slides de démonstration. */
const QUESTION_POOL: Record<number, string[]> = {
  15: [
    'Quelle est la différence entre un risque physique et un risque de transition ?',
    'Une taxe carbone, c’est un risque physique ou de transition ?',
    'Une inondation qui touche une usine, c’est quel type de risque ?',
    'Le risque de contentieux fait partie des risques de transition ?',
  ],
};

const TEMPLATES = [
  (label: string) => `Pouvez-vous redonner un exemple sur ${label.toLowerCase()} ?`,
  (label: string) => `Je n’ai pas bien compris : ${label.toLowerCase()}`,
];

const rand = (min: number, max: number) => min + Math.random() * (max - min);
const chance = (p: number) => Math.random() < p;
const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];
const shuffled = <T,>(arr: T[]): T[] => [...arr].sort(() => Math.random() - 0.5);

type Notify = (session: Session) => void;

class Simulator {
  private timers = new Set<ReturnType<typeof setTimeout>>();
  private askedOnSlide = new Set<number>();

  constructor(
    private session: Session,
    private notify: Notify
  ) {}

  get bots(): string[] {
    return [...this.session.students.values()].filter((s) => s.simulated && s.connected).map((s) => s.id);
  }

  private later(ms: number, fn: () => void) {
    const t = setTimeout(() => {
      this.timers.delete(t);
      if (!this.session.simulation.active || this.session.endedAt) return;
      fn();
    }, ms);
    this.timers.add(t);
  }

  stop() {
    this.timers.forEach(clearTimeout);
    this.timers.clear();
  }

  /** Profil de difficulté de la slide, d'après la base de connaissances. */
  private struggleRate(slide: number): number {
    if (this.session.sharedSlides.has(slide)) return 0.15;
    const ks = getSlideKnowledge(getKnowledge(this.session.courseId), slide);
    if (ks?.demoScenario) return 0.65;
    if (ks?.misconceptions.length) return 0.3;
    return 0.1;
  }

  onSlideChange() {
    const slide = this.session.currentSlide;
    const struggle = this.struggleRate(slide);
    const demo = !!getSlideKnowledge(getKnowledge(this.session.courseId), slide)?.demoScenario;

    for (const id of this.bots) {
      if (this.session.signals.has(`${id}:${slide}`) || !chance(0.8)) continue;
      let level: SignalLevel = 'ok';
      if (chance(struggle)) level = chance(demo ? 0.6 : 0.4) ? 'lost' : 'unsure';
      this.later(rand(2000, 12000), () => {
        if (this.session.currentSlide !== slide) return;
        if (applySignal(this.session, id, level, false)) this.notify(this.session);
      });
    }
    this.scheduleQuestions(slide, demo);
  }

  private scheduleQuestions(slide: number, demo: boolean) {
    if (this.askedOnSlide.has(slide)) return;
    this.askedOnSlide.add(slide);
    const ks = getSlideKnowledge(getKnowledge(this.session.courseId), slide);
    let texts: string[] = [];
    if (demo) {
      const pool = QUESTION_POOL[slide] ?? (ks?.concepts ?? []).map((c) => TEMPLATES[0](c.label));
      texts = shuffled(pool).slice(0, Math.min(pool.length, chance(0.5) ? 3 : 4));
    } else if (ks?.concepts.length && chance(0.2)) {
      texts = [pick(TEMPLATES)(pick(ks.concepts).label)];
    }
    const askers = shuffled(this.bots);
    texts.forEach((text, i) => {
      // Première question en 4–7 s, les suivantes étalées sur ~20 s.
      const delay = i === 0 ? rand(4000, 7000) : rand(7000, 20000);
      const asker = askers[i];
      if (!asker) return;
      this.later(delay, () => {
        if (this.session.currentSlide !== slide) return;
        const res = addQuestion(this.session, asker, text);
        if (res.ok) {
          this.notify(this.session);
          if (res.id) this.onQuestionAdded(res.id);
        }
      });
    });
  }

  /** D'autres bots votent pour une nouvelle question (2 à 8 votes au fil du temps). */
  onQuestionAdded(questionId: string) {
    const q = this.session.questions.find((x) => x.id === questionId);
    if (!q) return;
    const voters = shuffled(this.bots.filter((id) => id !== q.studentId)).slice(0, Math.floor(rand(2, 9)));
    for (const v of voters) {
      this.later(rand(2000, 25000), () => {
        if (q.votes.has(v)) return;
        if (toggleUpvote(this.session, v, questionId)) this.notify(this.session);
      });
    }
  }

  onQuizLaunched() {
    const quiz = this.session.activeQuiz;
    if (!quiz) return;
    const ks = getSlideKnowledge(getKnowledge(this.session.courseId), quiz.slide);
    const mainMisconception = ks?.misconceptions[0]?.id;
    const correctRate = this.session.sharedSlides.has(quiz.slide) ? 0.85 : 0.35;
    const correct = quiz.options.find((o) => o.correct);
    const wrong = quiz.options.filter((o) => !o.correct);
    // Les mauvaises réponses penchent vers la confusion principale de la slide.
    const weighted = wrong.flatMap((o) => (o.misconception && o.misconception === mainMisconception ? [o, o, o] : [o]));
    const startedAt = quiz.startedAt;

    for (const id of this.bots) {
      if (!chance(0.9)) continue;
      const option = chance(correctRate) || !weighted.length ? correct : pick(weighted);
      if (!option) continue;
      this.later(rand(3000, 15000), () => {
        const q = this.session.activeQuiz;
        if (!q || q.startedAt !== startedAt || q.revealed) return;
        if (answerQuiz(this.session, id, option.id)) this.notify(this.session);
      });
    }
  }

  /** Après une clarification : ~75 % des bots en difficulté passent à « ok », les autres à « pas sûr ». */
  onInsightShared(slide: number) {
    for (const id of this.bots) {
      const level = this.session.signals.get(`${id}:${slide}`)?.level;
      if (level !== 'unsure' && level !== 'lost') continue;
      const next: SignalLevel = chance(0.75) ? 'ok' : 'unsure';
      if (next === level) continue;
      this.later(rand(5000, 15000), () => {
        if (this.session.currentSlide !== slide) return;
        if (applySignal(this.session, id, next, false)) this.notify(this.session);
      });
    }
  }
}

const simulators = new Map<string, Simulator>();

export function getSimulator(session: Session): Simulator | undefined {
  return session.simulation.active ? simulators.get(session.code) : undefined;
}

export function startSimulation(session: Session, count: number, notify: Notify): boolean {
  if (session.endedAt || session.simulation.active) return false;
  const n = Math.max(1, Math.min(40, Math.round(count) || 25));
  // Réutilise les bots existants (redémarrage), complète si besoin.
  const existing = [...session.students.values()].filter((s) => s.simulated);
  existing.forEach((s) => (s.connected = true));
  const used = new Set(existing.map((s) => s.name));
  const free = BOT_NAMES.filter((name) => !used.has(name));
  for (let i = existing.length; i < n; i++) {
    const id = `sim-${session.code}-${i}`;
    session.students.set(id, {
      id,
      name: free[i - existing.length] ?? `Étudiant ${i + 1}`,
      joinedAt: Date.now(),
      connected: true,
      simulated: true,
    });
  }
  session.simulation = { active: true, count: n };
  const sim = new Simulator(session, notify);
  simulators.set(session.code, sim);
  sim.onSlideChange();
  if (session.activeQuiz && !session.activeQuiz.revealed) sim.onQuizLaunched();
  return true;
}

export function stopSimulation(session: Session): boolean {
  if (!session.simulation.active) return false;
  simulators.get(session.code)?.stop();
  simulators.delete(session.code);
  for (const s of session.students.values()) if (s.simulated) s.connected = false;
  session.simulation = { ...session.simulation, active: false };
  return true;
}
