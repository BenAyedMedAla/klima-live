/**
 * Calculs pédagogiques purs (aucun effet de bord, aucune dépendance socket).
 * Sera étendu à l'étape suivante pour le moteur « Teaching Intelligence ».
 */
import type { SignalLevel, SlideHeat, SlideStats } from '../../shared/types';

export interface SignalLike {
  studentId: string;
  slide: number;
  level: SignalLevel;
}

export interface QuestionLike {
  answered: boolean;
  votes: { size: number } | unknown[];
  at: number;
}

function count(signals: SignalLike[]) {
  const c = { ok: 0, unsure: 0, lost: 0 };
  for (const s of signals) c[s.level]++;
  return c;
}

export function difficultyRate(c: { ok: number; unsure: number; lost: number }): number {
  const respondents = c.ok + c.unsure + c.lost;
  return respondents === 0 ? 0 : (c.unsure + c.lost) / respondents;
}

export function computeSlideStats(
  signals: SignalLike[],
  slide: number,
  connectedStudentIds: string[]
): SlideStats {
  const onSlide = signals.filter((s) => s.slide === slide);
  const c = count(onSlide);
  const answered = new Set(onSlide.map((s) => s.studentId));
  const noAnswer = connectedStudentIds.filter((id) => !answered.has(id)).length;
  return { ...c, noAnswer, total: connectedStudentIds.length, difficultyRate: difficultyRate(c) };
}

export function computeHeatmap(signals: SignalLike[]): SlideHeat[] {
  const bySlide = new Map<number, SignalLike[]>();
  for (const s of signals) {
    const arr = bySlide.get(s.slide) ?? [];
    arr.push(s);
    bySlide.set(s.slide, arr);
  }
  return [...bySlide.entries()]
    .sort(([a], [b]) => a - b)
    .map(([slide, list]) => {
      const c = count(list);
      return { slide, ...c, difficultyRate: difficultyRate(c) };
    });
}

const voteCount = (q: QuestionLike) => (Array.isArray(q.votes) ? q.votes.length : (q.votes as { size: number }).size);

/** Non traitées d'abord, puis votes décroissants, puis plus récentes. */
export function sortQuestions<T extends QuestionLike>(questions: T[]): T[] {
  return [...questions].sort(
    (a, b) => Number(a.answered) - Number(b.answered) || voteCount(b) - voteCount(a) || b.at - a.at
  );
}
