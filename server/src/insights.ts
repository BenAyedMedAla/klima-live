/**
 * Teaching Intelligence — moteur de règles PUR.
 * Croise, slide par slide, trois familles de signaux :
 *   🚦 ressentis (ok / pas sûr / perdu)   💬 questions (concepts détectés)   🧩 réponses aux quiz (confusions taguées)
 * avec la base de connaissances du cours pour produire des recommandations actionnables.
 * Aucun effet de bord : la gestion des statuts (partagé, résolu…) vit dans state.ts.
 */
import type {
  EvidenceLine,
  Insight,
  InsightConfidence,
  InsightSeverity,
  SignalKind,
  SignalLevel,
} from '../../shared/types';
import { difficultyRate } from './analytics';
import { getSlideKnowledge, matchConcepts, type KSlide, type Knowledge } from './knowledge';

// ---- Entrées minimales (compatibles avec Session, faciles à fabriquer en test) ----
export interface EngineInput {
  currentSlide: number;
  signals: Iterable<{ slide: number; level: SignalLevel }>;
  questions: { text: string; slide: number; answered: boolean }[];
  /** Toutes les réponses de quiz connues (quiz actif + historique) */
  quizRuns: { quizId: string; slide: number; answers: Iterable<string> }[];
}

export const THRESHOLDS = {
  difficulty: 0.4,
  minRespondents: 3,
  questionsForConfusion: 2,
  quizShare: 0.3,
  quizShareAlone: 0.4,
  minQuizAnswers: 3,
  recurringQuestions: 3,
  slideDifficult: 0.5,
  atEaseOk: 0.8,
  atEaseRespondents: 5,
  atEaseQuiz: 0.8,
};

const SEVERITY_RANK: Record<InsightSeverity, number> = { critical: 0, warning: 1, info: 2, success: 3 };

const pctFmt = new Intl.NumberFormat('fr-FR', { style: 'percent', maximumFractionDigits: 0 });
const pct = (r: number) => pctFmt.format(r);
const lowerFirst = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
const plural = (n: number, one: string, many: string) => `${n} ${n > 1 ? many : one}`;

function joinFr(items: string[]): string {
  if (items.length <= 1) return items.join('');
  return `${items.slice(0, -1).join(', ')} et ${items[items.length - 1]}`;
}

/** « Risques physiques » → « les risques physiques » */
function withArticle(label: string): string {
  const l = lowerFirst(label);
  return /s\b/.test(l.split(' ')[0]) ? `les ${l}` : `la notion « ${label} »`;
}

interface SlideData {
  slide: number;
  ok: number;
  unsure: number;
  lost: number;
  respondents: number;
  rate: number;
  questions: { text: string; answered: boolean; concepts: string[] }[];
  quizAnswers: { quizId: string; optionId: string }[];
}

function collect(input: EngineInput, kb: Knowledge): Map<number, SlideData> {
  const map = new Map<number, SlideData>();
  const get = (slide: number) => {
    let d = map.get(slide);
    if (!d) {
      d = { slide, ok: 0, unsure: 0, lost: 0, respondents: 0, rate: 0, questions: [], quizAnswers: [] };
      map.set(slide, d);
    }
    return d;
  };
  for (const s of input.signals) get(s.slide)[s.level]++;
  for (const q of input.questions) get(q.slide).questions.push({ ...q, concepts: matchConcepts(q.text, q.slide, kb) });
  for (const run of input.quizRuns) for (const optionId of run.answers) get(run.slide).quizAnswers.push({ quizId: run.quizId, optionId });
  for (const d of map.values()) {
    d.respondents = d.ok + d.unsure + d.lost;
    d.rate = difficultyRate(d);
  }
  return map;
}

function difficultyEvidence(d: SlideData): EvidenceLine {
  return {
    kind: 'difficulty',
    text: `${pct(d.rate)} de la classe en difficulté (${d.unsure + d.lost} sur ${plural(d.respondents, 'réponse', 'réponses')})`,
  };
}

function confidenceOf(n: number): InsightConfidence {
  return n >= 3 ? 'élevée' : n === 2 ? 'moyenne' : 'faible';
}

function evaluateSlide(d: SlideData, kb: Knowledge): Insight[] {
  const ks: KSlide | undefined = getSlideKnowledge(kb, d.slide);
  const slideTitle = ks?.title ?? `Slide ${d.slide}`;
  const out: Insight[] = [];
  const difficult = d.respondents >= THRESHOLDS.minRespondents && d.rate >= THRESHOLDS.difficulty;
  const conceptLabel = (id: string) => ks?.concepts.find((c) => c.id === id)?.label ?? id;
  const optionInfo = (quizId: string, optionId: string) => ks?.quiz.find((q) => q.id === quizId)?.options.find((o) => o.id === optionId);

  // ---------- 1. clarify ----------
  let clarify: Insight | undefined;
  if (ks) {
    const candidates = ks.misconceptions.map((m) => {
      const signals: SignalKind[] = [];
      const evidence: EvidenceLine[] = [];
      if (difficult) {
        signals.push('difficulty');
        evidence.push(difficultyEvidence(d));
      }
      // Questions : une question qui touche 2 concepts de la même confusion compte double.
      let questionScore = 0;
      let questionCount = 0;
      const touched = new Set<string>();
      for (const q of d.questions) {
        const hits = q.concepts.filter((c) => m.concepts.includes(c));
        if (hits.length) {
          questionScore += hits.length;
          questionCount++;
          hits.forEach((h) => touched.add(h));
        }
      }
      if (questionScore >= THRESHOLDS.questionsForConfusion) {
        signals.push('questions');
        const labels = m.concepts.filter((c) => touched.has(c)).map((c) => withArticle(conceptLabel(c)));
        evidence.push({
          kind: 'questions',
          text: `${plural(questionCount, 'question évoque', 'questions évoquent')} ${joinFr(labels)}`,
        });
      }
      // Quiz : part des réponses tombées sur une option taguée avec cette confusion.
      const total = d.quizAnswers.length;
      const tagged = d.quizAnswers.filter((a) => optionInfo(a.quizId, a.optionId)?.misconception === m.id);
      const share = total ? tagged.length / total : 0;
      const quizOk = total >= THRESHOLDS.minQuizAnswers && share >= THRESHOLDS.quizShare;
      if (quizOk) {
        signals.push('quiz');
        // Option piégeuse la plus choisie, pour une preuve concrète.
        const byText = new Map<string, number>();
        for (const a of tagged) {
          const t = optionInfo(a.quizId, a.optionId)!.text;
          byText.set(t, (byText.get(t) ?? 0) + 1);
        }
        const [topText, topCount] = [...byText.entries()].sort((a, b) => b[1] - a[1])[0];
        const topShare = topCount / total;
        evidence.push({
          kind: 'quiz',
          text:
            topCount === tagged.length
              ? `${pct(topShare)} ont répondu « ${topText} » au quiz — signe d'une ${lowerFirst(m.label)}`
              : `${pct(share)} des réponses au quiz relèvent d'une ${lowerFirst(m.label)} (dont ${pct(topShare)} « ${topText} »)`,
        });
      }
      const triggered = signals.length >= 2 || (quizOk && share >= THRESHOLDS.quizShareAlone);
      return { m, signals, evidence, share, triggered };
    });

    const best = candidates
      .filter((c) => c.triggered)
      .sort((a, b) => b.signals.length - a.signals.length || b.share - a.share)[0];

    if (best) {
      const relatedQuiz = ks.quiz.find((q) => q.options.some((o) => o.misconception === best.m.id));
      clarify = {
        id: `${d.slide}:clarify:${best.m.id}`,
        slide: d.slide,
        slideTitle,
        type: 'clarify',
        severity: 'critical',
        title: 'Une notion nécessite une clarification',
        observation: best.m.observation,
        evidence: best.evidence,
        action: best.m.action,
        suggestion: best.m.suggestion,
        misconceptionId: best.m.id,
        relatedQuizId: relatedQuiz?.id,
        confidence: confidenceOf(best.signals.length),
        signalsCount: best.signals.length,
        signals: best.signals,
      };
      out.push(clarify);
    }
  }

  // ---------- 2. recurring_question ----------
  if (ks) {
    const covered = new Set(clarify ? ks.misconceptions.find((m) => m.id === clarify!.misconceptionId)?.concepts : []);
    const counts = new Map<string, number>();
    for (const q of d.questions) if (!q.answered) for (const c of q.concepts) counts.set(c, (counts.get(c) ?? 0) + 1);
    for (const [conceptId, n] of counts) {
      if (n < THRESHOLDS.recurringQuestions || covered.has(conceptId)) continue;
      const g = kb.genericInsights.recurringQuestion;
      const label = conceptLabel(conceptId);
      out.push({
        id: `${d.slide}:recurring_question:${conceptId}`,
        slide: d.slide,
        slideTitle,
        type: 'recurring_question',
        severity: 'info',
        title: `Question récurrente : ${label}`,
        observation: g.observation,
        evidence: [{ kind: 'questions', text: `${n} questions non traitées portent sur ${withArticle(label)}` }],
        action: g.action,
        suggestion: g.suggestion,
        conceptId,
        confidence: confidenceOf(1),
        signalsCount: 1,
        signals: ['questions'],
      });
    }
  }

  // ---------- 3. silent_dropout ----------
  if (difficult && d.questions.length === 0 && !clarify) {
    const g = kb.genericInsights.silentDropout;
    out.push({
      id: `${d.slide}:silent_dropout:`,
      slide: d.slide,
      slideTitle,
      type: 'silent_dropout',
      severity: 'warning',
      title: g.title,
      observation: g.observation,
      evidence: [difficultyEvidence(d), { kind: 'questions', text: 'Aucune question posée sur cette slide' }],
      action: g.action,
      suggestion: g.suggestion,
      relatedQuizId: ks?.quiz[0]?.id,
      confidence: confidenceOf(1),
      signalsCount: 1,
      signals: ['difficulty'],
    });
  }

  // ---------- 4. slide_difficult ----------
  if (out.length === 0 && d.respondents >= THRESHOLDS.minRespondents && d.rate >= THRESHOLDS.slideDifficult) {
    const g = kb.genericInsights.highDifficultyNoKnowledge;
    out.push({
      id: `${d.slide}:slide_difficult:`,
      slide: d.slide,
      slideTitle,
      type: 'slide_difficult',
      severity: 'warning',
      title: g.title,
      observation: g.observation,
      evidence: [difficultyEvidence(d)],
      action: g.action,
      suggestion: g.suggestion,
      relatedQuizId: ks?.quiz[0]?.id,
      confidence: confidenceOf(1),
      signalsCount: 1,
      signals: ['difficulty'],
    });
  }

  // ---------- 5. at_ease ----------
  if (out.length === 0 && d.respondents >= THRESHOLDS.atEaseRespondents && d.ok / d.respondents >= THRESHOLDS.atEaseOk) {
    const total = d.quizAnswers.length;
    const correct = d.quizAnswers.filter((a) => optionInfo(a.quizId, a.optionId)?.correct).length;
    if (total === 0 || correct / total >= THRESHOLDS.atEaseQuiz) {
      const g = kb.genericInsights.classAtEase;
      const evidence: EvidenceLine[] = [
        { kind: 'difficulty', text: `${pct(d.ok / d.respondents)} de la classe comprend (${d.ok} sur ${d.respondents} réponses)` },
      ];
      if (total) evidence.push({ kind: 'quiz', text: `${pct(correct / total)} de bonnes réponses au quiz (${correct} sur ${total})` });
      out.push({
        id: `${d.slide}:at_ease:`,
        slide: d.slide,
        slideTitle,
        type: 'at_ease',
        severity: 'success',
        title: g.title,
        observation: total ? g.observation : 'La grande majorité de la classe indique comprendre cette slide.',
        evidence,
        action: g.action,
        suggestion: g.suggestion,
        confidence: confidenceOf(evidence.length),
        signalsCount: evidence.length,
        signals: evidence.map((e) => e.kind),
      });
    }
  }

  return out;
}

/** Insights de toute la session : slide courante d'abord, puis par gravité. */
export function computeInsights(input: EngineInput, kb: Knowledge): Insight[] {
  const data = collect(input, kb);
  const all = [...data.values()].flatMap((d) => evaluateSlide(d, kb));
  return all.sort(
    (a, b) =>
      Number(b.slide === input.currentSlide) - Number(a.slide === input.currentSlide) ||
      SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity] ||
      a.slide - b.slide
  );
}
