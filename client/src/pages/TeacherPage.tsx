import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import type { TeacherState } from '@shared/types';
import { socket } from '../lib/socket';
import { useConnected } from '../lib/useConnected';
import { Brand } from '../components/Logo';
import { Button } from '../components/Button';
import { ErrorCard } from '../components/Card';
import { ConnectionPill } from '../components/ConnectionPill';
import { PdfDocument, SlideView, ThumbStrip } from '../components/Pdf';
import { ComprehensionPanel } from '../components/teacher/ComprehensionPanel';
import { QuestionsPanel } from '../components/teacher/QuestionsPanel';
import { QuestionAlerts } from '../components/teacher/QuestionAlerts';
import { QuizPanel } from '../components/teacher/QuizPanel';
import { InsightCard } from '../components/teacher/InsightCard';
import { useTitleFlash } from '../lib/useTitleFlash';
import { DemoGuide } from '../components/teacher/DemoGuide';
import { ConfirmModal } from '../components/ConfirmModal';

export default function TeacherPage() {
  const code = (useParams().code ?? '').toUpperCase();
  const connected = useConnected();
  const [state, setState] = useState<TeacherState | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [pages, setPages] = useState(0);
  // null = automatique (replié dès qu'un étudiant a rejoint)
  const [qrOpen, setQrOpen] = useState<boolean | null>(null);
  const [confirmEnd, setConfirmEnd] = useState(false);
  const navigate = useNavigate();
  const demo = useSearchParams()[0].get('demo') === '1';
  const demoStarted = useRef(false);

  // Mode démo : lance la classe simulée une seule fois.
  useEffect(() => {
    if (!demo || !state || demoStarted.current || state.endedAt) return;
    demoStarted.current = true;
    if (!state.simulation.active) socket.emit('teacher:startSimulation', { count: 25 });
  }, [demo, state]);

  // Séance terminée : direction le récapitulatif.
  useEffect(() => {
    if (state?.endedAt) navigate(`/teacher/${code}/recap`, { replace: true });
  }, [state?.endedAt, code, navigate]);

  // (Re)rejoint la session à chaque connexion du socket.
  useEffect(() => {
    const join = () =>
      socket.emit('teacher:join', { code }, (res) => {
        if (!res.ok) setNotFound(true);
      });
    const onState = (s: TeacherState) => s.code === code && setState(s);
    socket.on('teacher:state', onState);
    socket.on('connect', join);
    if (socket.connected) join();
    return () => {
      socket.off('teacher:state', onState);
      socket.off('connect', join);
    };
  }, [code]);

  // Communique le nombre de pages au serveur une fois le PDF chargé (et après reconnexion).
  useEffect(() => {
    if (pages > 0 && state && state.totalSlides !== pages) socket.emit('teacher:setTotalSlides', { total: pages });
  }, [pages, state]);

  const heat = useMemo(() => new Map((state?.slideHeatmap ?? []).map((h) => [h.slide, h])), [state?.slideHeatmap]);
  const total = pages || state?.totalSlides || 0;
  useTitleFlash((state?.insights ?? []).filter((i) => i.status === 'active').map((i) => i.id));
  const current = state?.currentSlide ?? 1;

  // Cible optimiste : les appuis rapides s'enchaînent sans attendre l'écho du serveur.
  const targetRef = useRef(current);
  useEffect(() => {
    targetRef.current = current;
  }, [current]);

  const goto = useCallback(
    (n: number) => {
      if (!total) return;
      const target = Math.min(Math.max(1, n), total);
      if (target === targetRef.current) return;
      targetRef.current = target;
      socket.emit('teacher:goto', { slide: target });
    },
    [total]
  );
  const step = useCallback((d: number) => goto(targetRef.current + d), [goto]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (['ArrowRight', 'PageDown', ' '].includes(e.key)) { e.preventDefault(); step(1); }
      if (['ArrowLeft', 'PageUp'].includes(e.key)) { e.preventDefault(); step(-1); }
      if (e.key === 'Home') goto(1);
      if (e.key === 'End') goto(total);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [goto, step, total]);

  if (notFound)
    return <ErrorCard title="Session introuvable" message={`Aucune session active ne correspond au code ${code}. Elle a peut-être expiré : lancez-en une nouvelle depuis l’accueil.`} />;
  if (!state) return <div className="flex min-h-screen items-center justify-center text-klima-muted">Connexion à la session…</div>;

  const joinUrl = `${window.location.origin}/join/${code}`;
  const showQr = qrOpen ?? state.students.length === 0;
  const online = state.students.filter((s) => s.connected).length;
  const simulatedOnline = state.students.filter((s) => s.connected && s.simulated).length;
  const students = [...state.students].sort(
    (a, b) =>
      Number(!!a.simulated) - Number(!!b.simulated) ||
      Number(b.connected) - Number(a.connected) ||
      a.name.localeCompare(b.name, 'fr')
  );
  const simActive = state.simulation.active;

  return (
    <div className="flex h-screen flex-col overflow-hidden">
      <header className="flex items-center justify-between border-b border-klima-line bg-klima-white px-6 py-3">
        <div className="flex items-center gap-6">
          <Brand size={36} subtitle={false} />
          <span className="hidden h-6 w-px bg-klima-line md:block" />
          <span className="hidden text-sm font-medium text-klima-navy md:block">{state.course.title}</span>
        </div>
        <div className="flex items-center gap-2">
          <ConnectionPill connected={connected} />
          <Button
            variant="ghost"
            className="px-3 py-2 text-xs"
            aria-pressed={simActive}
            title={simActive ? 'Arrêter la classe simulée' : 'Lancer une classe simulée de 25 étudiants'}
            onClick={() => socket.emit(simActive ? 'teacher:stopSimulation' : 'teacher:startSimulation', { count: 25 })}
          >
            <span className={`h-2 w-2 rounded-full ${simActive ? 'animate-pulse bg-klima-mint ring-2 ring-klima-mint/40' : 'bg-klima-line'}`} aria-hidden />
            Simulation{simActive ? ' active' : ''}
          </Button>
          <Button className="px-3 py-2 text-xs" onClick={() => setConfirmEnd(true)}>
            Terminer la séance
          </Button>
        </div>
      </header>

      <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-[minmax(0,65fr)_minmax(320px,35fr)]">
        {/* Zone slide */}
        <main className="flex min-h-0 flex-col bg-klima-beige/50 px-6 pt-5">
          <PdfDocument url={state.course.pdfUrl} onPages={setPages}>
            <div className="min-h-0 flex-1">
              <SlideView page={current} fitHeight />
            </div>
            <div className="flex items-center justify-center gap-4 pt-4">
              <Button variant="ghost" onClick={() => step(-1)} disabled={current <= 1} aria-label="Slide précédente">
                ← Précédente
              </Button>
              <span className="min-w-[90px] text-center font-mono text-lg text-klima-navy">
                {current} / {total || '…'}
              </span>
              <Button onClick={() => step(1)} disabled={!total || current >= total} aria-label="Slide suivante">
                Suivante →
              </Button>
            </div>
            <ThumbStrip total={total} current={current} onSelect={goto} heat={heat} />
          </PdfDocument>
        </main>

        {/* Panneau latéral */}
        <aside className="min-h-0 space-y-4 overflow-y-auto border-l border-klima-line bg-klima-white p-5">
          <InsightCard
            insights={state.insights}
            currentSlide={current}
            canLaunchQuiz={!state.activeQuiz}
            sharedInsightId={state.sharedNote?.insightId ?? null}
            onGoto={goto}
          />

          <section className="rounded-2xl bg-klima-navy p-5 text-klima-white">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-klima-mint">Code de session</p>
                <p className={`font-mono font-medium tracking-[0.12em] transition-all ${showQr ? 'mt-1 text-6xl xl:text-7xl' : 'text-3xl'}`}>{code}</p>
              </div>
              {state.students.length > 0 && (
                <button
                  type="button"
                  onClick={() => setQrOpen(!showQr)}
                  aria-expanded={showQr}
                  className="shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold text-klima-white ring-1 ring-klima-white/30 hover:bg-klima-white/10"
                >
                  {showQr ? 'Réduire' : 'Afficher le QR code'}
                </button>
              )}
            </div>
            {showQr && (
              <div className="mt-4 flex items-center gap-4">
                <div className="rounded-xl bg-klima-white p-2.5 text-klima-navy">
                  <QRCodeSVG value={joinUrl} size={112} fgColor="currentColor" bgColor="transparent" marginSize={0} />
                </div>
                <p className="text-sm text-klima-white/75">
                  Scannez pour rejoindre, ou rendez-vous sur <span className="break-all font-medium text-klima-white">{window.location.host}</span> avec le code.
                </p>
              </div>
            )}
          </section>

          <ComprehensionPanel stats={state.currentSlideStats} slide={current} />
          <QuizPanel active={state.activeQuiz} available={state.availableQuizzes} slide={current} totalStudents={online} />
          <div id="questions-panel" className="scroll-mt-4 transition-shadow">
            <QuestionsPanel questions={state.questions} slide={current} />
          </div>

          <section aria-labelledby="students-title">
            <div className="flex items-baseline justify-between">
              <h2 id="students-title" className="text-xl">Étudiants</h2>
              <span className="font-mono text-sm text-klima-muted">
                <span className="text-2xl font-medium text-klima-navy">{online}</span> étudiant{online > 1 ? 's' : ''}
                {simulatedOnline > 0 && <> dont {simulatedOnline} simulé{simulatedOnline > 1 ? 's' : ''}</>}
              </span>
            </div>
            {students.length === 0 ? (
              <p className="mt-3 rounded-xl bg-klima-beige p-4 text-sm text-klima-muted">En attente des premiers étudiants… Projetez le QR code !</p>
            ) : (
              <ul className="mt-3 flex flex-wrap gap-2">
                {students.map((s) => (
                  <li key={s.id} className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-sm ring-1 ring-klima-line ${s.connected ? 'text-klima-navy' : 'text-klima-muted'}`}>
                    <span className={`h-2 w-2 rounded-full ${s.connected ? 'bg-signal-ok' : 'bg-klima-line'}`} aria-label={s.connected ? 'connecté' : 'déconnecté'} />
                    {s.name}
                    {s.simulated && <span className="rounded bg-klima-bg px-1 font-mono text-[10px] text-klima-muted">simulé</span>}
                  </li>
                ))}
              </ul>
            )}
          </section>

        </aside>
      </div>

      <QuestionAlerts questions={state.questions} targetId="questions-panel" />
      {demo && <DemoGuide state={state} onGoto={goto} />}
      <ConfirmModal
        open={confirmEnd}
        title="Terminer la séance ?"
        message="Les étudiants verront un écran de fin avec leur bilan, et vous accéderez au récapitulatif de la séance. Cette action est définitive."
        confirmLabel="Terminer la séance"
        onCancel={() => setConfirmEnd(false)}
        onConfirm={() => {
          setConfirmEnd(false);
          socket.emit('teacher:endSession');
        }}
      />
    </div>
  );
}
