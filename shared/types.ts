// Contrat partagé client <-> serveur (types uniquement).

export type SignalLevel = 'ok' | 'unsure' | 'lost';

export interface Course {
  id: string;
  title: string;
  pdfUrl: string;
  source: 'local' | 'gdrive';
}

export interface StudentInfo {
  id: string;
  name: string;
  joinedAt: number;
  connected: boolean;
}

export interface SignalInfo {
  studentId: string;
  slide: number;
  level: SignalLevel;
  at: number;
}

export interface QuestionForTeacher {
  id: string;
  text: string;
  slide: number;
  studentId: string;
  votes: string[];
  voteCount: number;
  answered: boolean;
  at: number;
}

export interface QuestionForStudent {
  id: string;
  text: string;
  slide: number;
  voteCount: number;
  voted: boolean;
  mine: boolean;
  answered: boolean;
  at: number;
}

export interface TeacherState {
  code: string;
  course: Course;
  currentSlide: number;
  totalSlides: number;
  createdAt: number;
  students: StudentInfo[];
  signals: SignalInfo[];
  questions: QuestionForTeacher[];
  quizzes: unknown[];
}

export interface StudentState {
  code: string;
  course: Course;
  currentSlide: number;
  totalSlides: number;
  me: { id: string; name: string };
  mySignal: SignalLevel | null;
  questions: QuestionForStudent[];
}

export type Ack<T> = (res: T) => void;

export interface ClientToServerEvents {
  'teacher:create': (p: { courseId: string }, ack: Ack<{ code?: string; error?: string }>) => void;
  'teacher:join': (p: { code: string }, ack: Ack<{ ok: boolean; error?: string }>) => void;
  'teacher:goto': (p: { slide: number }) => void;
  'teacher:setTotalSlides': (p: { total: number }) => void;
  'student:join': (
    p: { code: string; name: string; studentId?: string },
    ack: Ack<{ ok: boolean; studentId?: string; error?: string }>
  ) => void;
}

export interface ServerToClientEvents {
  'teacher:state': (s: TeacherState) => void;
  'student:state': (s: StudentState) => void;
}
