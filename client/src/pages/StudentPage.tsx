import { useEffect, useState, type FormEvent } from 'react';
import { useLocation, useParams } from 'react-router-dom';
import type { StudentState } from '@shared/types';
import { emitAck, socket } from '../lib/socket';
import { clearStudent, loadStudent, loadTabStudent, saveStudent } from '../lib/storage';
import { useConnected } from '../lib/useConnected';
import { Logo } from '../components/Logo';
import { Button } from '../components/Button';
import { Card, ErrorCard } from '../components/Card';
import { Toast, useToast } from '../components/Toast';
import { SignalButtons } from '../components/student/SignalButtons';
import { AskQuestion } from '../components/student/AskQuestion';
import { ClassQuestions } from '../components/student/ClassQuestions';
import { QuizCard } from '../components/student/QuizCard';
import { SharedNoteCard } from '../components/student/SharedNoteCard';
import { ConnectionPill } from '../components/ConnectionPill';
import { PdfDocument, SlideView } from '../components/Pdf';

type JoinRes = { ok: boolean; studentId?: string; error?: string };

export default function StudentPage() {
  const code = (useParams().code ?? '').toUpperCase();
  const location = useLocation();
  const connected = useConnected();
  // Rejoint automatiquement si le prénom vient de l'accueil ou de cet onglet (rechargement).
  const autoName = (location.state as { name?: string } | null)?.name ?? loadTabStudent(code)?.name ?? '';
  // Sinon, on pré-remplit avec le dernier prénom utilisé sur cet appareil.
  // Prénom déjà utilisé sur cet appareil : proposé en un clic, jamais pré-rempli dans le champ.
  const remembered = autoName ? null : loadStudent(code)?.name || null;
  const [name, setName] = useState('');
  const [joinedName, setJoinedName] = useState<string | null>(autoName || null);
  const [state, setState] = useState<StudentState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);
  const toast = useToast();

  useEffect(() => {
    fetch(`/api/sessions/${code}`)
      .then((r) => r.status === 404 && setNotFound(true))
      .catch(() => {});
  }, [code]);

  useEffect(() => {
    if (!joinedName) return;
    const join = async () => {
      const stored = loadStudent(code);
      // On ne réutilise l'identité que si le prénom correspond (sinon : nouvel étudiant).
      const sameName = stored && stored.name.trim().toLowerCase() === joinedName.trim().toLowerCase();
      try {
        const res = await emitAck<JoinRes>((ack) =>
          socket.emit('student:join', { code, name: joinedName, studentId: sameName ? stored.studentId : undefined }, ack)
        );
        if (res.ok && res.studentId) {
          saveStudent(code, { studentId: res.studentId, name: joinedName });
          setError(null);
        } else if (res.error === 'Session introuvable') {
          clearStudent(code);
          setNotFound(true);
        } else {
          setError(res.error ?? 'Impossible de rejoindre la session.');
          setJoinedName(null);
        }
      } catch {
        /* timeout : on retentera à la prochaine connexion */
      }
    };
    const onState = (s: StudentState) => s.code === code && setState(s);
    socket.on('student:state', onState);
    socket.on('connect', join);
    if (socket.connected) join();
    return () => {
      socket.off('student:state', onState);
      socket.off('connect', join);
    };
  }, [code, joinedName]);

  if (notFound)
    return <ErrorCard title="Session introuvable" message={`Le code ${code} ne correspond à aucune session en cours. Vérifiez-le auprès de votre professeur.`} />;

  if (!joinedName) {
    const submit = (e: FormEvent) => {
      e.preventDefault();
      if (!name.trim()) return setError('Indiquez votre prénom pour rejoindre le cours.');
      setError(null);
      setJoinedName(name.trim());
    };
    return (
      <div className="flex min-h-screen flex-col items-center justify-center p-5">
        <Card className="w-full max-w-sm p-7">
          <Logo size={48} />
          <h1 className="mt-5 text-3xl">Bienvenue !</h1>
          <p className="mt-2 text-klima-muted">
            Vous rejoignez la session <span className="font-mono font-medium tracking-wider text-klima-navy">{code}</span>.
          </p>
          <form onSubmit={submit} className="mt-6 space-y-4">
            <div>
              <label className="label" htmlFor="name">Votre prénom</label>
              <input id="name" className="input" autoFocus value={name} maxLength={40} placeholder="Camille" onChange={(e) => setName(e.target.value)} />
            </div>
            <Button type="submit" variant="accent" className="w-full py-4 text-base">Rejoindre le cours</Button>
            {remembered && (
              <Button type="button" variant="ghost" className="w-full" onClick={() => setJoinedName(remembered)}>
                Continuer en tant que {remembered}
              </Button>
            )}
            {error && <p className="text-sm text-signal-lost">{error}</p>}
          </form>
        </Card>
      </div>
    );
  }

  if (state?.ended) {
    const e = state.ended;
    return (
      <div className="flex min-h-screen items-center justify-center p-5">
        <Card className="w-full max-w-sm p-7 text-center">
          <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-klima-mintSoft text-2xl text-klima-greenDark" aria-hidden>
            ✓
          </div>
          <h1 className="text-3xl">Séance terminée — merci !</h1>
          <p className="mt-2 text-klima-muted">Merci {state.me.name} pour votre participation à « {state.course.title} ».</p>
          <dl className="mt-6 grid grid-cols-3 gap-2 text-center">
            <div className="rounded-xl bg-klima-bg p-3">
              <dt className="text-[11px] text-klima-muted">Ressentis</dt>
              <dd className="font-mono text-2xl text-klima-navy">{e.signalsGiven}</dd>
            </div>
            <div className="rounded-xl bg-klima-bg p-3">
              <dt className="text-[11px] text-klima-muted">Quiz répondus</dt>
              <dd className="font-mono text-2xl text-klima-navy">{e.quizAnswered}</dd>
            </div>
            <div className="rounded-xl bg-klima-bg p-3">
              <dt className="text-[11px] text-klima-muted">Bonnes réponses</dt>
              <dd className="font-mono text-2xl text-klima-navy">{e.quizCorrect}</dd>
            </div>
          </dl>
          <p className="mt-6 text-sm text-klima-muted">À bientôt chez Klima School 🌱</p>
        </Card>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-10 border-b border-klima-line bg-klima-white/95 px-4 py-3 backdrop-blur">
        <div className="flex items-center gap-3">
          <Logo size={32} className="rounded-lg" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-klima-navy">{state?.course.title ?? 'Klima Live'}</p>
            <p className="font-mono text-xs text-klima-muted">
              Slide {state?.currentSlide ?? '–'} / {state?.totalSlides || '–'}
            </p>
          </div>
          <ConnectionPill connected={connected} />
        </div>
      </header>

      <main className="flex-1 space-y-4 p-3 pb-24 sm:mx-auto sm:w-full sm:max-w-3xl sm:p-5">
        {state?.activeQuiz && <QuizCard quiz={state.activeQuiz} />}
        {state?.sharedNote && <SharedNoteCard note={state.sharedNote} />}
        {state?.sharedNote && (
          <SignalButtons current={state.mySignal} slide={state.currentSlide} prompt="Et maintenant, c’est plus clair ?" />
        )}
        {state ? (
          <PdfDocument url={state.course.pdfUrl}>
            <SlideView page={state.currentSlide} />
          </PdfDocument>
        ) : (
          <div className="py-16 text-center text-klima-muted">Connexion au cours…</div>
        )}
        <p className="px-1 text-sm text-klima-muted">
          Connecté en tant que <span className="font-medium text-klima-navy">{state?.me.name ?? joinedName}</span>. La slide suit automatiquement votre professeur.
        </p>
        {state && (
          <>
            {!state.sharedNote && <SignalButtons current={state.mySignal} slide={state.currentSlide} />}
            <AskQuestion onSent={() => toast.show('Question envoyée ✓')} />
            <ClassQuestions questions={state.questions} slide={state.currentSlide} />
          </>
        )}
      </main>
      <Toast message={toast.message} />
    </div>
  );
}
