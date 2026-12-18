import { useEffect, useState } from 'react';
import type { TeacherState } from '@shared/types';

const DEMO_SLIDE = 15;

interface Step {
  label: string;
  done: (s: TeacherState) => boolean;
}

const STEPS: Step[] = [
  { label: 'Allez sur la slide 15 — Gestion des risques de durabilité', done: (s) => s.currentSlide === DEMO_SLIDE },
  { label: 'Observez l’insight pédagogique qui apparaît', done: (s) => s.insights.some((i) => i.slide === DEMO_SLIDE) },
  { label: 'Lancez le quiz de vérification depuis l’insight', done: (s) => s.activeQuiz?.slide === DEMO_SLIDE },
  { label: 'Révélez la réponse', done: (s) => s.activeQuiz?.slide === DEMO_SLIDE && s.activeQuiz.revealed },
  { label: 'Partagez l’exemple aux étudiants', done: (s) => s.insights.some((i) => i.status === 'shared' || i.status === 'resolved') },
  {
    label: 'Observez l’effet : avant / après',
    done: (s) =>
      s.insights.some(
        (i) => (i.status === 'shared' || i.status === 'resolved') && i.difficultyAtShare != null && i.currentDifficulty < i.difficultyAtShare
      ),
  },
  { label: 'Terminez la séance pour voir le récapitulatif', done: (s) => !!s.endedAt },
];

/** Panneau flottant de démonstration : les étapes se cochent toutes seules (et le restent). */
export function DemoGuide({ state, onGoto }: { state: TeacherState; onGoto: (slide: number) => void }) {
  const key = `klima-live:demo:${state.code}`;
  const [done, setDone] = useState<number[]>(() => {
    try {
      return JSON.parse(sessionStorage.getItem(key) ?? '[]');
    } catch {
      return [];
    }
  });
  const [collapsed, setCollapsed] = useState(false);
  const [closed, setClosed] = useState(() => sessionStorage.getItem(`${key}:closed`) === '1');

  useEffect(() => {
    const now = STEPS.map((st, i) => (st.done(state) ? i : -1)).filter((i) => i >= 0 && !done.includes(i));
    if (!now.length) return;
    const next = [...done, ...now];
    setDone(next);
    sessionStorage.setItem(key, JSON.stringify(next));
  }, [state, done, key]);

  if (closed) return null;
  const nextStep = STEPS.findIndex((_, i) => !done.includes(i));

  return (
    <aside
      aria-label="Guide de démo"
      className="fixed bottom-4 left-4 z-40 w-[340px] max-w-[calc(100vw-2rem)] animate-rise rounded-2xl bg-klima-white shadow-soft ring-1 ring-klima-line"
    >
      <header className="flex items-center justify-between gap-2 rounded-t-2xl bg-klima-navy px-4 py-2.5 text-klima-white">
        <p className="text-sm font-semibold">
          <span className="mr-1.5 inline-block h-2 w-2 animate-pulse rounded-full bg-klima-mint align-middle" />
          Guide de démo · {done.length}/{STEPS.length}
        </p>
        <div className="flex gap-1">
          <button
            type="button"
            onClick={() => setCollapsed(!collapsed)}
            aria-expanded={!collapsed}
            className="rounded-md px-2 py-0.5 text-xs text-klima-white/80 hover:bg-klima-white/10"
          >
            {collapsed ? 'Déplier' : 'Replier'}
          </button>
          <button
            type="button"
            aria-label="Fermer le guide de démo"
            onClick={() => {
              setClosed(true);
              sessionStorage.setItem(`${key}:closed`, '1');
            }}
            className="rounded-md px-2 py-0.5 text-xs text-klima-white/80 hover:bg-klima-white/10"
          >
            ✕
          </button>
        </div>
      </header>
      {!collapsed && (
        <div className="px-4 py-3">
          <ol className="space-y-1.5">
            {STEPS.map((st, i) => {
              const isDone = done.includes(i);
              const isNext = i === nextStep;
              return (
                <li key={i} className={`flex items-start gap-2 text-sm ${isDone ? 'text-klima-muted' : isNext ? 'font-medium text-klima-navy' : 'text-klima-ink'}`}>
                  <span
                    className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold transition-colors ${
                      isDone ? 'bg-signal-ok text-klima-white' : isNext ? 'bg-klima-mint text-klima-navy' : 'bg-klima-bg text-klima-muted ring-1 ring-klima-line'
                    }`}
                    aria-label={isDone ? 'étape terminée' : `étape ${i + 1}`}
                  >
                    {isDone ? '✓' : i + 1}
                  </span>
                  <span className={`flex-1 ${isDone ? 'line-through decoration-klima-line' : ''}`}>{st.label}</span>
                  {i === 0 && !isDone && (
                    <button
                      type="button"
                      onClick={() => onGoto(DEMO_SLIDE)}
                      className="shrink-0 rounded-md bg-klima-navy px-2 py-0.5 text-xs font-semibold text-klima-white hover:bg-klima-navy2"
                    >
                      Y aller
                    </button>
                  )}
                </li>
              );
            })}
          </ol>
          <p className="mt-3 rounded-lg bg-klima-beige px-3 py-2 text-xs text-klima-muted">
            Astuce : scannez le QR code avec votre téléphone pour rejoindre la classe en tant qu’étudiant réel.
          </p>
        </div>
      )}
    </aside>
  );
}
