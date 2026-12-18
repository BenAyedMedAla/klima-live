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
  /** Étudiant de la classe simulée */
  simulated?: boolean;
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

export interface SlideStats {
  ok: number;
  unsure: number;
  lost: number;
  /** Étudiants connectés sans réponse sur la slide */
  noAnswer: number;
  /** Étudiants connectés */
  total: number;
  /** (unsure + lost) / répondants, 0 si aucun répondant */
  difficultyRate: number;
}

export interface SlideHeat {
  slide: number;
  ok: number;
  unsure: number;
  lost: number;
  difficultyRate: number;
}

// ---------- Quiz ----------

export interface QuizSummary {
  id: string;
  slide: number;
  question: string;
}

export interface TeacherQuizOption {
  id: string;
  text: string;
  correct: boolean;
  misconceptionLabel?: string;
  count: number;
}

export interface TeacherQuizView {
  quizId: string;
  slide: number;
  question: string;
  options: TeacherQuizOption[];
  explanation: string;
  startedAt: number;
  revealed: boolean;
  answeredCount: number;
}

export interface StudentQuizView {
  quizId: string;
  question: string;
  options: { id: string; text: string }[];
  myAnswer: string | null;
  revealed: boolean;
  /** Seulement après correction */
  correctOptionId?: string;
  explanation?: string;
}

// ---------- Teaching Intelligence ----------

export type InsightType = 'clarify' | 'silent_dropout' | 'recurring_question' | 'slide_difficult' | 'at_ease';
export type InsightSeverity = 'critical' | 'warning' | 'info' | 'success';
export type InsightConfidence = 'élevée' | 'moyenne' | 'faible';
export type SignalKind = 'difficulty' | 'questions' | 'quiz';
export type InsightStatus = 'active' | 'shared' | 'resolved' | 'dismissed';

export interface EvidenceLine {
  kind: SignalKind;
  text: string;
}

export interface Insight {
  id: string;
  slide: number;
  slideTitle: string;
  type: InsightType;
  severity: InsightSeverity;
  title: string;
  observation: string;
  evidence: EvidenceLine[];
  action: string;
  suggestion: string;
  misconceptionId?: string;
  conceptId?: string;
  relatedQuizId?: string;
  confidence: InsightConfidence;
  signalsCount: number;
  signals: SignalKind[];
}

export interface InsightView extends Insight {
  status: Exclude<InsightStatus, 'dismissed'>;
  difficultyAtShare?: number;
  sharedAt?: number;
  /** Difficulté actuelle de la slide de l'insight (pour l'avant / après) */
  currentDifficulty: number;
  currentRespondents: number;
}

export interface SharedNote {
  insightId: string;
  slide: number;
  title: string;
  text: string;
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
  /** Triées : non traitées d'abord, puis votes décroissants, puis plus récentes */
  questions: QuestionForTeacher[];
  availableQuizzes: QuizSummary[];
  activeQuiz: TeacherQuizView | null;
  currentSlideStats: SlideStats;
  slideHeatmap: SlideHeat[];
  insights: InsightView[];
  sharedNote: SharedNote | null;
  simulation: { active: boolean; count: number };
  endedAt: number | null;
}

export interface StudentState {
  code: string;
  course: Course;
  currentSlide: number;
  totalSlides: number;
  me: { id: string; name: string };
  mySignal: SignalLevel | null;
  questions: QuestionForStudent[];
  activeQuiz: StudentQuizView | null;
  /** Explication partagée par le professeur pour la slide courante */
  sharedNote: SharedNote | null;
  /** Renseigné quand la séance est terminée */
  ended: { quizAnswered: number; quizCorrect: number; signalsGiven: number } | null;
}

// ---------- Récapitulatif de séance ----------

export interface SessionRecap {
  code: string;
  course: Course;
  createdAt: number;
  endedAt: number | null;
  durationMin: number;
  participants: { real: number; simulated: number };
  /** Part des couples (étudiant, slide parcourue) avec un ressenti */
  signalParticipation: number;
  questionsAsked: number;
  quizzes: { played: number; correctRate: number | null };
  insights: { detected: number; resolved: number };
  hardestSlides: { slide: number; title: string; difficultyRate: number; respondents: number; mainConfusion?: string }[];
  whatWorked: { slide: number; title: string; label: string; before: number; after: number }[];
  slideDifficulty: { slide: number; difficultyRate: number; respondents: number }[];
  unansweredQuestions: { text: string; slide: number; votes: number }[];
  quizResults: { quizId: string; slide: number; question: string; answers: number; correctRate: number; dominantMisconception?: string }[];
}

export type Ack<T> = (res: T) => void;

export interface ClientToServerEvents {
  'teacher:create': (p: { courseId: string }, ack: Ack<{ code?: string; error?: string }>) => void;
  'teacher:join': (p: { code: string }, ack: Ack<{ ok: boolean; error?: string }>) => void;
  'teacher:goto': (p: { slide: number }) => void;
  'teacher:setTotalSlides': (p: { total: number }) => void;
  'teacher:answerQuestion': (p: { questionId: string }) => void;
  'teacher:launchQuiz': (p: { quizId: string }) => void;
  'teacher:revealQuiz': () => void;
  'teacher:closeQuiz': () => void;
  'teacher:shareInsight': (p: { insightId: string }) => void;
  'teacher:dismissInsight': (p: { insightId: string }) => void;
  'teacher:clearSharedNote': () => void;
  'teacher:startSimulation': (p: { count: number }) => void;
  'teacher:stopSimulation': () => void;
  'teacher:endSession': () => void;
  'student:answerQuiz': (p: { optionId: string }) => void;
  'student:signal': (p: { level: SignalLevel }) => void;
  'student:question': (p: { text: string }, ack: Ack<{ ok: boolean; error?: string }>) => void;
  'student:upvote': (p: { questionId: string }) => void;
  'student:join': (
    p: { code: string; name: string; studentId?: string },
    ack: Ack<{ ok: boolean; studentId?: string; error?: string }>
  ) => void;
}

export interface ServerToClientEvents {
  'teacher:state': (s: TeacherState) => void;
  'student:state': (s: StudentState) => void;
}
