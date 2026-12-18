/**
 * Mutations de l'état d'une séance, partagées par les sockets (vrais étudiants)
 * et le simulateur (étudiants simulés) : même logique, même diffusion.
 * Chaque fonction renvoie true si l'état a changé (l'appelant diffuse alors).
 */
import type { SignalLevel } from '../../shared/types';
import { newQuestionId, type Session } from './state';

const LEVELS: SignalLevel[] = ['ok', 'unsure', 'lost'];

export function gotoSlide(session: Session, slide: number): boolean {
  const max = session.totalSlides || 1;
  const next = Math.min(Math.max(1, Math.round(Number(slide) || 1)), max);
  if (next === session.currentSlide) return false;
  session.currentSlide = next;
  session.visitedSlides.add(next);
  session.sharedNote = null; // l'explication partagée accompagne une slide
  return true;
}

/**
 * Ressenti d'un étudiant sur la slide courante.
 * toggle : renvoyer le même niveau l'annule (comportement de l'interface étudiant).
 */
export function applySignal(session: Session, studentId: string, level: SignalLevel, toggle = true): boolean {
  if (session.endedAt || !LEVELS.includes(level) || !session.students.has(studentId)) return false;
  const key = `${studentId}:${session.currentSlide}` as const;
  const current = session.signals.get(key)?.level;
  if (current === level) {
    if (!toggle) return false;
    session.signals.delete(key);
  } else {
    session.signals.set(key, { studentId, slide: session.currentSlide, level, at: Date.now() });
  }
  return true;
}

const MAX_QUESTIONS_PER_STUDENT = 50;

export function addQuestion(
  session: Session,
  studentId: string,
  text: string
): { ok: boolean; error?: string; id?: string; duplicate?: boolean } {
  if (session.endedAt) return { ok: false, error: 'La séance est terminée.' };
  if (!session.students.has(studentId)) return { ok: false, error: 'Vous n’êtes pas connecté à la session.' };
  if (session.questions.filter((q) => q.studentId === studentId).length >= MAX_QUESTIONS_PER_STUDENT)
    return { ok: false, error: 'Vous avez atteint la limite de 50 questions pour cette séance.' };
  const clean = String(text ?? '').trim().replace(/\s+/g, ' ');
  if (clean.length < 3) return { ok: false, error: 'Votre question est un peu courte (3 caractères minimum).' };
  if (clean.length > 280) return { ok: false, error: 'Votre question est trop longue (280 caractères maximum).' };
  // Réseau mobile instable : une même question renvoyée (reconnexion, double appui) n'est enregistrée qu'une fois.
  const key = clean.toLowerCase();
  const dup = session.questions.find((q) => q.studentId === studentId && q.text.toLowerCase() === key && Date.now() - q.at < 2 * 60 * 1000);
  if (dup) return { ok: true, id: dup.id, duplicate: true };
  const id = newQuestionId();
  session.questions.push({
    id,
    text: clean,
    slide: session.currentSlide,
    studentId,
    votes: new Set(),
    answered: false,
    at: Date.now(),
  });
  return { ok: true, id };
}

export function toggleUpvote(session: Session, studentId: string, questionId: string): boolean {
  const q = session.questions.find((x) => x.id === questionId);
  if (session.endedAt || !q || q.studentId === studentId) return false;
  if (q.votes.has(studentId)) q.votes.delete(studentId);
  else q.votes.add(studentId);
  return true;
}

export function answerQuiz(session: Session, studentId: string, optionId: string): boolean {
  const quiz = session.activeQuiz;
  if (!quiz || quiz.revealed || !quiz.options.some((o) => o.id === optionId)) return false;
  if (quiz.answers.get(studentId) === optionId) return false;
  quiz.answers.set(studentId, optionId);
  return true;
}
