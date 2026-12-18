/**
 * Base de connaissances pédagogique du cours (concepts, confusions, quiz).
 * Chargée une fois au démarrage depuis data/course-knowledge.json.
 */
import raw from './data/course-knowledge.json' with { type: 'json' };
import type { QuizSummary } from '../../shared/types';

export interface KConcept {
  id: string;
  label: string;
  keywords: string[];
}

export interface KMisconception {
  id: string;
  label: string;
  concepts: string[];
  observation: string;
  action: string;
  suggestion: string;
}

export interface KQuizOption {
  id: string;
  text: string;
  correct?: boolean;
  misconception?: string;
}

export interface KQuiz {
  id: string;
  question: string;
  options: KQuizOption[];
  explanation: string;
}

export interface KSlide {
  title: string;
  demoScenario?: boolean;
  concepts: KConcept[];
  misconceptions: KMisconception[];
  quiz: KQuiz[];
}

export interface KGeneric {
  title: string;
  observation: string;
  action: string;
  suggestion: string;
}

export interface Knowledge {
  courseId: string;
  title: string;
  slides: Record<string, KSlide>;
  genericInsights: {
    silentDropout: KGeneric;
    highDifficultyNoKnowledge: KGeneric;
    recurringQuestion: KGeneric;
    classAtEase: KGeneric;
  };
}

const KNOWLEDGE: Record<string, Knowledge> = {
  [(raw as Knowledge).courseId]: raw as Knowledge,
};

export const EMPTY_KNOWLEDGE: Knowledge = {
  courseId: '',
  title: '',
  slides: {},
  genericInsights: (raw as Knowledge).genericInsights,
};

export function getKnowledge(courseId: string): Knowledge {
  return KNOWLEDGE[courseId] ?? EMPTY_KNOWLEDGE;
}

export function getSlideKnowledge(kb: Knowledge, slide: number): KSlide | undefined {
  return kb.slides[String(slide)];
}

/** minuscules, sans accents, ponctuation → espaces, espaces compactés */
export function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

/** Identifiants des concepts de la slide dont un mot-clé apparaît dans le texte. */
export function matchConcepts(text: string, slide: number, kb: Knowledge = Object.values(KNOWLEDGE)[0]): string[] {
  const s = getSlideKnowledge(kb, slide);
  if (!s) return [];
  const t = ` ${normalize(text)} `;
  return s.concepts.filter((c) => c.keywords.some((k) => t.includes(normalize(k)))).map((c) => c.id);
}

export function allQuizzes(kb: Knowledge): QuizSummary[] {
  return Object.entries(kb.slides)
    .flatMap(([n, s]) => s.quiz.map((q) => ({ id: q.id, slide: Number(n), question: q.question })))
    .sort((a, b) => a.slide - b.slide);
}

export function findQuiz(kb: Knowledge, quizId: string): { quiz: KQuiz; slide: number } | undefined {
  for (const [n, s] of Object.entries(kb.slides)) {
    const quiz = s.quiz.find((q) => q.id === quizId);
    if (quiz) return { quiz, slide: Number(n) };
  }
  return undefined;
}

export function findMisconception(kb: Knowledge, slide: number, id: string): KMisconception | undefined {
  return getSlideKnowledge(kb, slide)?.misconceptions.find((m) => m.id === id);
}
