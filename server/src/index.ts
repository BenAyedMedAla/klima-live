import express from 'express';
import { createServer } from 'node:http';
import { existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Server, type Socket } from 'socket.io';
import type { ClientToServerEvents, ServerToClientEvents } from '../../shared/types';
import { COURSES, getCourse } from './courses';
import {
  closeQuiz,
  createSession,
  dismissInsight,
  launchQuiz,
  newQuestionId,
  refreshInsights,
  shareInsight,
  newStudentId,
  normalizeCode,
  serializeForStudent,
  serializeForTeacher,
  sessions,
  type Session,
} from './state';

interface SocketData {
  role?: 'teacher' | 'student';
  code?: string;
  studentId?: string;
}

type IO = Server<ClientToServerEvents, ServerToClientEvents, Record<string, never>, SocketData>;
type S = Socket<ClientToServerEvents, ServerToClientEvents, Record<string, never>, SocketData>;

const PORT = Number(process.env.PORT) || 3001;
const app = express();
const httpServer = createServer(app);
const io: IO = new Server(httpServer, { cors: { origin: true } });

app.get('/api/courses', (_req, res) => res.json(COURSES));
app.get('/api/sessions/:code', (req, res) => {
  const session = sessions.get(normalizeCode(req.params.code));
  if (!session) return res.status(404).json({ error: 'Session introuvable' });
  res.json({ code: session.code, course: getCourse(session.courseId) });
});

const teacherRoom = (code: string) => `teacher:${code}`;
const studentsRoom = (code: string) => `students:${code}`;

/** Diffuse l'état à tout le monde après chaque changement. */
async function broadcast(session: Session) {
  refreshInsights(session);
  io.to(teacherRoom(session.code)).emit('teacher:state', serializeForTeacher(session));
  const sockets = await io.in(studentsRoom(session.code)).fetchSockets();
  for (const s of sockets) {
    if (s.data.studentId) s.emit('student:state', serializeForStudent(session, s.data.studentId));
  }
}

function teacherSession(socket: S): Session | undefined {
  if (socket.data.role !== 'teacher' || !socket.data.code) return undefined;
  return sessions.get(socket.data.code);
}

function studentCtx(socket: S): { session: Session; studentId: string } | undefined {
  const { role, code, studentId } = socket.data;
  if (role !== 'student' || !code || !studentId) return undefined;
  const session = sessions.get(code);
  if (!session || !session.students.has(studentId)) return undefined;
  return { session, studentId };
}

io.on('connection', (socket: S) => {
  socket.on('teacher:create', ({ courseId }, ack) => {
    if (!getCourse(courseId)) return ack({ error: 'Cours inconnu' });
    const session = createSession(courseId);
    socket.data = { role: 'teacher', code: session.code };
    socket.join(teacherRoom(session.code));
    ack({ code: session.code });
    broadcast(session);
  });

  socket.on('teacher:join', ({ code }, ack) => {
    const session = sessions.get(normalizeCode(code));
    if (!session) return ack({ ok: false, error: 'Session introuvable' });
    socket.data = { role: 'teacher', code: session.code };
    socket.join(teacherRoom(session.code));
    ack({ ok: true });
    broadcast(session);
  });

  socket.on('teacher:goto', ({ slide }) => {
    const session = teacherSession(socket);
    if (!session) return;
    const max = session.totalSlides || 1;
    const next = Math.min(Math.max(1, Math.round(Number(slide) || 1)), max);
    if (next === session.currentSlide) return;
    session.currentSlide = next;
    session.sharedNote = null; // l'explication partagée accompagne une slide
    broadcast(session);
  });

  socket.on('teacher:setTotalSlides', ({ total }) => {
    const session = teacherSession(socket);
    if (!session) return;
    const t = Math.max(0, Math.round(Number(total) || 0));
    if (t === session.totalSlides) return;
    session.totalSlides = t;
    if (session.currentSlide > t && t > 0) session.currentSlide = t;
    broadcast(session);
  });

  socket.on('student:join', ({ code, name, studentId }, ack) => {
    const session = sessions.get(normalizeCode(code));
    if (!session) return ack({ ok: false, error: 'Session introuvable' });
    const cleanName = String(name ?? '').trim().slice(0, 40);
    // Un socket déjà inscrit dans cette session garde son identité (double émission, StrictMode…).
    const existingId =
      studentId ?? (socket.data.role === 'student' && socket.data.code === session.code ? socket.data.studentId : undefined);
    let student = existingId ? session.students.get(existingId) : undefined;
    if (!student) {
      if (!cleanName) return ack({ ok: false, error: 'Merci d’indiquer votre prénom' });
      student = { id: newStudentId(), name: cleanName, joinedAt: Date.now(), connected: true };
      session.students.set(student.id, student);
    } else {
      if (cleanName) student.name = cleanName;
      student.connected = true;
    }
    socket.data = { role: 'student', code: session.code, studentId: student.id };
    socket.join(studentsRoom(session.code));
    ack({ ok: true, studentId: student.id });
    broadcast(session);
  });

  socket.on('teacher:answerQuestion', ({ questionId }) => {
    const session = teacherSession(socket);
    const q = session?.questions.find((x) => x.id === questionId);
    if (!session || !q || q.answered) return;
    q.answered = true;
    broadcast(session);
  });

  socket.on('teacher:launchQuiz', ({ quizId }) => {
    const session = teacherSession(socket);
    if (session && launchQuiz(session, String(quizId))) broadcast(session);
  });

  socket.on('teacher:revealQuiz', () => {
    const session = teacherSession(socket);
    if (!session?.activeQuiz || session.activeQuiz.revealed) return;
    session.activeQuiz.revealed = true;
    broadcast(session);
  });

  socket.on('teacher:closeQuiz', () => {
    const session = teacherSession(socket);
    if (!session?.activeQuiz) return;
    closeQuiz(session);
    broadcast(session);
  });

  socket.on('teacher:shareInsight', ({ insightId }) => {
    const session = teacherSession(socket);
    if (session && shareInsight(session, String(insightId))) broadcast(session);
  });

  socket.on('teacher:dismissInsight', ({ insightId }) => {
    const session = teacherSession(socket);
    if (session && dismissInsight(session, String(insightId))) broadcast(session);
  });

  socket.on('teacher:clearSharedNote', () => {
    const session = teacherSession(socket);
    if (!session?.sharedNote) return;
    session.sharedNote = null;
    broadcast(session);
  });

  socket.on('student:answerQuiz', ({ optionId }) => {
    const ctx = studentCtx(socket);
    const quiz = ctx?.session.activeQuiz;
    if (!ctx || !quiz || quiz.revealed || !quiz.options.some((o) => o.id === optionId)) return;
    quiz.answers.set(ctx.studentId, optionId);
    broadcast(ctx.session);
  });

  socket.on('student:signal', ({ level }) => {
    const ctx = studentCtx(socket);
    if (!ctx || !['ok', 'unsure', 'lost'].includes(level)) return;
    const { session, studentId } = ctx;
    const key = `${studentId}:${session.currentSlide}` as const;
    // Renvoyer le même niveau l'annule (bascule).
    if (session.signals.get(key)?.level === level) session.signals.delete(key);
    else session.signals.set(key, { studentId, slide: session.currentSlide, level, at: Date.now() });
    broadcast(session);
  });

  socket.on('student:question', ({ text }, ack) => {
    const ctx = studentCtx(socket);
    if (!ctx) return ack?.({ ok: false, error: 'Vous n’êtes pas connecté à la session.' });
    const clean = String(text ?? '').trim().replace(/\s+/g, ' ');
    if (clean.length < 3) return ack?.({ ok: false, error: 'Votre question est un peu courte (3 caractères minimum).' });
    if (clean.length > 280) return ack?.({ ok: false, error: 'Votre question est trop longue (280 caractères maximum).' });
    ctx.session.questions.push({
      id: newQuestionId(),
      text: clean,
      slide: ctx.session.currentSlide,
      studentId: ctx.studentId,
      votes: new Set(),
      answered: false,
      at: Date.now(),
    });
    ack?.({ ok: true });
    broadcast(ctx.session);
  });

  socket.on('student:upvote', ({ questionId }) => {
    const ctx = studentCtx(socket);
    const q = ctx?.session.questions.find((x) => x.id === questionId);
    if (!ctx || !q || q.studentId === ctx.studentId) return;
    if (q.votes.has(ctx.studentId)) q.votes.delete(ctx.studentId);
    else q.votes.add(ctx.studentId);
    broadcast(ctx.session);
  });

  socket.on('disconnect', async () => {
    const { role, code, studentId } = socket.data;
    if (role !== 'student' || !code || !studentId) return;
    const session = sessions.get(code);
    const student = session?.students.get(studentId);
    if (!session || !student) return;
    // Un même étudiant peut avoir plusieurs onglets : on ne le marque hors ligne
    // que s'il n'a plus aucun socket actif.
    const others = await io.in(studentsRoom(code)).fetchSockets();
    if (others.some((s) => s.data.studentId === studentId)) return;
    student.connected = false;
    broadcast(session);
  });
});

// Production : le serveur sert le client buildé.
const here = dirname(fileURLToPath(import.meta.url));
const clientDist = resolve(here, '../../client/dist');
if (process.env.NODE_ENV === 'production' && existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get(/^\/(?!api|socket\.io).*/, (_req, res) => res.sendFile(resolve(clientDist, 'index.html')));
}

httpServer.listen(PORT, () => {
  console.log(`Klima Live — serveur prêt sur http://localhost:${PORT}`);
});
