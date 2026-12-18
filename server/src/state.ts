import { randomUUID } from 'node:crypto';
import type {
  Course,
  SignalLevel,
  StudentState,
  TeacherState,
} from '../../shared/types';
import { getCourse } from './courses';
import { computeHeatmap, computeSlideStats, sortQuestions } from './analytics';

export interface Student {
  id: string;
  name: string;
  joinedAt: number;
  connected: boolean;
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
  quizzes: any[]; // utilisé dans une prochaine étape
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
    quizzes: [],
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
    quizzes: session.quizzes,
    currentSlideStats: computeSlideStats(signals, session.currentSlide, connectedIds),
    slideHeatmap: computeHeatmap(signals),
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
  };
}
