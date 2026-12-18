import { randomUUID } from 'node:crypto';
import type {
  Course,
  Insight,
  InsightStatus,
  InsightView,
  SharedNote,
  SignalKind,
  SignalLevel,
  StudentState,
  TeacherState,
} from '../../shared/types';
import { getCourse } from './courses';
import { computeHeatmap, computeSlideStats, difficultyRate, sortQuestions } from './analytics';
import { computeInsights, THRESHOLDS } from './insights';
import { allQuizzes, findMisconception, findQuiz, getKnowledge, type KQuizOption } from './knowledge';

export interface Student {
  id: string;
  name: string;
  joinedAt: number;
  connected: boolean;
  simulated?: boolean;
}

export interface Signal {
  studentId: string;
  slide: number;
  level: SignalLevel;
  at: number;
}

export interface Question {
  id: string;
  text: string;
  slide: number;
  studentId: string;
  votes: Set<string>;
  answered: boolean;
  at: number;
}

export interface Session {
  code: string;
  courseId: string;
  currentSlide: number; // 1-based
  totalSlides: number;
  createdAt: number;
  students: Map<string, Student>;
  signals: Map<`${string}:${number}`, Signal>;
  questions: Question[];
  activeQuiz: ActiveQuiz | null;
  quizHistory: QuizRun[];
  insightStatus: Map<string, InsightStatusEntry>;
  /** Insights visibles, recalculés à chaque changement d'état (refreshInsights) */
  insights: InsightView[];
  sharedNote: SharedNote | null;
  /** Slides affichées pendant la séance (taux de participation) */
  visitedSlides: Set<number>;
  /** Slides sur lesquelles une clarification a été partagée */
  sharedSlides: Set<number>;
  simulation: { active: boolean; count: number };
  endedAt: number | null;
  /** Dernière activité (pour purger les séances abandonnées). */
  lastActivity: number;
  /** Depuis quand aucun professeur n'est connecté (null = un professeur est là). */
  teacherAwaySince: number | null;
}

export interface ActiveQuiz {
  quizId: string;
  slide: number;
  question: string;
  /** Mélangées une seule fois au lancement (dans le JSON la bonne réponse est toujours la 1re) */
  options: KQuizOption[];
  explanation: string;
  startedAt: number;
  answers: Map<string, string>;
  revealed: boolean;
}

export interface QuizRun {
  quizId: string;
  slide: number;
  answers: Map<string, string>;
  closedAt: number;
}

export interface InsightStatusEntry {
  status: InsightStatus;
  difficultyAtShare?: number;
  sharedAt?: number;
  /** Types de signaux présents au moment du dernier changement de statut */
  signals: SignalKind[];
  /** Dernière version connue (un insight partagé reste visible même si les signaux retombent) */
  snapshot: Insight;
}

export const sessions = new Map<string, Session>();

// Sans caractères ambigus (0/O, 1/I)
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function genCode(): string {
  let code: string;
  do {
    code = Array.from({ length: 6 }, () => ALPHABET[Math.floor(Math.random() * ALPHABET.length)]).join('');
  } while (sessions.has(code));
  return code;
}

export function normalizeCode(code: unknown): string {
  return String(code ?? '').trim().toUpperCase();
}

export function createSession(courseId: string): Session {
  const session: Session = {
    code: genCode(),
    courseId,
    currentSlide: 1,
    totalSlides: 0,
    createdAt: Date.now(),
    students: new Map(),
    signals: new Map(),
    questions: [],
    activeQuiz: null,
    quizHistory: [],
    insightStatus: new Map(),
    insights: [],
    sharedNote: null,
    visitedSlides: new Set([1]),
    sharedSlides: new Set(),
    simulation: { active: false, count: 0 },
    endedAt: null,
    lastActivity: Date.now(),
    teacherAwaySince: null,
  };
  sessions.set(session.code, session);
  return session;
}

export function newQuestionId(): string {
  return randomUUID();
}

export function newStudentId(): string {
  return randomUUID();
}

function courseOf(session: Session): Course {
  return getCourse(session.courseId)!;
}

export function serializeForTeacher(session: Session): TeacherState {
  const signals = [...session.signals.values()];
  const connectedIds = [...session.students.values()].filter((s) => s.connected).map((s) => s.id);
  return {
    code: session.code,
    course: courseOf(session),
    currentSlide: session.currentSlide,
    totalSlides: session.totalSlides,
    createdAt: session.createdAt,
    students: [...session.students.values()].map((s) => ({ ...s })),
    signals: [...session.signals.values()].map((s) => ({ ...s })),
    questions: sortQuestions(session.questions).map((q) => ({
      id: q.id,
      text: q.text,
      slide: q.slide,
      studentId: q.studentId,
      votes: [...q.votes],
      voteCount: q.votes.size,
      answered: q.answered,
      at: q.at,
    })),
    availableQuizzes: allQuizzes(getKnowledge(session.courseId)),
    activeQuiz: teacherQuizView(session),
    currentSlideStats: computeSlideStats(signals, session.currentSlide, connectedIds),
    slideHeatmap: computeHeatmap(signals),
    insights: session.insights,
    sharedNote: session.sharedNote,
    simulation: { ...session.simulation },
    endedAt: session.endedAt,
  };
}

export function serializeForStudent(session: Session, studentId: string): StudentState {
  const me = session.students.get(studentId);
  const mySignal = session.signals.get(`${studentId}:${session.currentSlide}`);
  return {
    code: session.code,
    course: courseOf(session),
    currentSlide: session.currentSlide,
    totalSlides: session.totalSlides,
    me: { id: studentId, name: me?.name ?? '' },
    mySignal: mySignal?.level ?? null,
    questions: sortQuestions(session.questions).map((q) => ({
      id: q.id,
      text: q.text,
      slide: q.slide,
      voteCount: q.votes.size,
      voted: q.votes.has(studentId),
      mine: q.studentId === studentId,
      answered: q.answered,
      at: q.at,
    })),
    activeQuiz: studentQuizView(session, studentId),
    sharedNote: session.sharedNote?.slide === session.currentSlide ? session.sharedNote : null,
    ended: session.endedAt ? studentSummary(session, studentId) : null,
  };
}

function studentSummary(session: Session, studentId: string) {
  let quizAnswered = 0;
  let quizCorrect = 0;
  for (const run of session.quizHistory) {
    const a = run.answers.get(studentId);
    if (!a) continue;
    quizAnswered++;
    if (findQuiz(getKnowledge(session.courseId), run.quizId)?.quiz.options.find((o) => o.id === a)?.correct) quizCorrect++;
  }
  const signalsGiven = [...session.signals.values()].filter((s) => s.studentId === studentId).length;
  return { quizAnswered, quizCorrect, signalsGiven };
}

// ---------------- Quiz ----------------

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function launchQuiz(session: Session, quizId: string): boolean {
  const found = findQuiz(getKnowledge(session.courseId), quizId);
  if (!found) return false;
  closeQuiz(session); // un seul quiz actif à la fois
  session.activeQuiz = {
    quizId,
    slide: found.slide,
    question: found.quiz.question,
    options: shuffle(found.quiz.options),
    explanation: found.quiz.explanation,
    startedAt: Date.now(),
    answers: new Map(),
    revealed: false,
  };
  return true;
}

export function closeQuiz(session: Session) {
  const q = session.activeQuiz;
  if (!q) return;
  session.quizHistory.push({ quizId: q.quizId, slide: q.slide, answers: q.answers, closedAt: Date.now() });
  session.activeQuiz = null;
}

function teacherQuizView(session: Session): TeacherState['activeQuiz'] {
  const q = session.activeQuiz;
  if (!q) return null;
  const kb = getKnowledge(session.courseId);
  const answers = [...q.answers.values()];
  return {
    quizId: q.quizId,
    slide: q.slide,
    question: q.question,
    explanation: q.explanation,
    startedAt: q.startedAt,
    revealed: q.revealed,
    answeredCount: answers.length,
    options: q.options.map((o) => ({
      id: o.id,
      text: o.text,
      correct: !!o.correct,
      misconceptionLabel: o.misconception ? findMisconception(kb, q.slide, o.misconception)?.label : undefined,
      count: answers.filter((a) => a === o.id).length,
    })),
  };
}

function studentQuizView(session: Session, studentId: string): StudentState['activeQuiz'] {
  const q = session.activeQuiz;
  if (!q) return null;
  return {
    quizId: q.quizId,
    question: q.question,
    options: q.options.map((o) => ({ id: o.id, text: o.text })), // jamais les drapeaux avant correction
    myAnswer: q.answers.get(studentId) ?? null,
    revealed: q.revealed,
    ...(q.revealed ? { correctOptionId: q.options.find((o) => o.correct)?.id, explanation: q.explanation } : {}),
  };
}

// ---------------- Teaching Intelligence : statuts ----------------

function slideDifficulty(session: Session, slide: number) {
  const c = { ok: 0, unsure: 0, lost: 0 };
  for (const s of session.signals.values()) if (s.slide === slide) c[s.level]++;
  return { rate: difficultyRate(c), respondents: c.ok + c.unsure + c.lost };
}

/**
 * Recalcule les insights (moteur pur) puis applique la couche de statuts :
 * - « dismissed » : masqué, sauf si un NOUVEAU type de signal apparaît ;
 * - « shared » / « resolved » : conservés même si les signaux retombent (avant / après) ;
 * - résolution automatique quand la difficulté passe sous 25 % (≥ 3 réponses).
 */
export function refreshInsights(session: Session) {
  const kb = getKnowledge(session.courseId);
  const computed = computeInsights(
    {
      currentSlide: session.currentSlide,
      signals: session.signals.values(),
      questions: session.questions,
      quizRuns: [
        ...session.quizHistory.map((r) => ({ quizId: r.quizId, slide: r.slide, answers: r.answers.values() })),
        ...(session.activeQuiz
          ? [{ quizId: session.activeQuiz.quizId, slide: session.activeQuiz.slide, answers: session.activeQuiz.answers.values() }]
          : []),
      ],
    },
    kb
  );

  const byId = new Map(computed.map((i) => [i.id, i]));
  const views: InsightView[] = [];

  for (const insight of computed) {
    let entry = session.insightStatus.get(insight.id);
    if (!entry) {
      entry = { status: 'active', signals: insight.signals, snapshot: insight };
      session.insightStatus.set(insight.id, entry);
    }
    if (entry.status === 'dismissed') {
      const newKind = insight.signals.some((k) => !entry!.signals.includes(k));
      if (!newKind) continue;
      entry.status = 'active';
    }
    entry.snapshot = insight;
    if (entry.status === 'active') entry.signals = insight.signals;
  }

  // Insights partagés / résolus : toujours visibles (dernière version connue).
  for (const [id, entry] of session.insightStatus) {
    if (entry.status === 'dismissed') continue;
    const insight = byId.get(id) ?? (entry.status !== 'active' ? entry.snapshot : undefined);
    if (!insight) continue;
    const { rate, respondents } = slideDifficulty(session, insight.slide);
    if (entry.status === 'shared' && respondents >= THRESHOLDS.minRespondents && rate < 0.25) entry.status = 'resolved';
    views.push({
      ...insight,
      status: entry.status as InsightView['status'],
      difficultyAtShare: entry.difficultyAtShare,
      sharedAt: entry.sharedAt,
      currentDifficulty: rate,
      currentRespondents: respondents,
    });
  }

  const rank = { critical: 0, warning: 1, info: 2, success: 3 } as const;
  session.insights = views.sort(
    (a, b) =>
      Number(b.slide === session.currentSlide) - Number(a.slide === session.currentSlide) ||
      rank[a.severity] - rank[b.severity] ||
      a.slide - b.slide
  );
}

export function shareInsight(session: Session, insightId: string): boolean {
  const entry = session.insightStatus.get(insightId);
  if (!entry || entry.status === 'dismissed') return false;
  const insight = entry.snapshot;
  const { rate } = slideDifficulty(session, insight.slide);
  entry.status = 'shared';
  session.sharedSlides.add(insight.slide);
  entry.difficultyAtShare = rate;
  entry.sharedAt = Date.now();
  const kb = getKnowledge(session.courseId);
  const text =
    insight.suggestion ||
    (insight.misconceptionId ? findMisconception(kb, insight.slide, insight.misconceptionId)?.suggestion : '') ||
    insight.action;
  session.sharedNote = { insightId, slide: insight.slide, title: '💡 Le professeur précise', text, at: Date.now() };
  return true;
}

export function dismissInsight(session: Session, insightId: string): boolean {
  const entry = session.insightStatus.get(insightId);
  if (!entry) return false;
  entry.status = 'dismissed';
  entry.signals = entry.snapshot.signals;
  if (session.sharedNote?.insightId === insightId) session.sharedNote = null;
  return true;
}
