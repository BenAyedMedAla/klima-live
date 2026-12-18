import { useEffect, useRef, useState } from 'react';
import type { QuestionForTeacher } from '@shared/types';

const SHOW_MS = 9000;
const MAX_VISIBLE = 3;

/**
 * Notifie clairement le professeur de chaque nouvelle question :
 * carte en haut à droite (avec « Voir »), titre de l'onglet qui clignote, panneau Questions mis en évidence.
 */
export function QuestionAlerts({ questions, targetId }: { questions: QuestionForTeacher[]; targetId: string }) {
  const seen = useRef<Set<string> | null>(null);
  const [alerts, setAlerts] = useState<QuestionForTeacher[]>([]);
  const timers = useRef<{
    blink?: ReturnType<typeof setInterval>;
    stop?: ReturnType<typeof setTimeout>;
    unflash?: ReturnType<typeof setTimeout>;
    title?: string | null;
  }>({});

  useEffect(
    () => () => {
      const t = timers.current;
      clearInterval(t.blink);
      clearTimeout(t.stop);
      clearTimeout(t.unflash);
      if (t.title) document.title = t.title;
    },
    []
  );

  useEffect(() => {
    if (!seen.current) {
      // Questions déjà présentes au chargement : pas de notification.
      seen.current = new Set(questions.map((q) => q.id));
      return;
    }
    const fresh = questions.filter((q) => !seen.current!.has(q.id));
    if (!fresh.length) return;
    fresh.forEach((q) => seen.current!.add(q.id));
    // Jamais deux cartes pour le même texte.
    setAlerts((prev) => {
      const merged = [...fresh, ...prev];
      return merged.filter((q, i) => merged.findIndex((x) => x.text.toLowerCase() === q.text.toLowerCase()) === i).slice(0, MAX_VISIBLE);
    });
    fresh.forEach((q) => setTimeout(() => setAlerts((prev) => prev.filter((a) => a.id !== q.id)), SHOW_MS));

    // Titre de l'onglet qui clignote (utile si le professeur projette une autre fenêtre).
    // Les minuteries sont gardées en ref : chaque diffusion d'état ne doit pas les interrompre.
    const t = timers.current;
    clearInterval(t.blink);
    clearTimeout(t.stop);
    clearTimeout(t.unflash);
    if (t.title == null) t.title = document.title;
    const original = t.title;
    let on = false;
    t.blink = setInterval(() => {
      on = !on;
      document.title = on ? `(${fresh.length}) Question — ${original}` : original;
    }, 900);
    t.stop = setTimeout(() => {
      clearInterval(t.blink);
      document.title = original;
      t.title = null;
    }, SHOW_MS);

    // Mise en évidence du panneau Questions.
    const panel = document.getElementById(targetId);
    panel?.classList.add('ring-4', 'ring-klima-mint', 'rounded-2xl');
    t.unflash = setTimeout(() => panel?.classList.remove('ring-4', 'ring-klima-mint', 'rounded-2xl'), 2500);
  }, [questions, targetId]);

  if (!alerts.length) return null;

  const view = (id: string) => {
    document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setAlerts((prev) => prev.filter((a) => a.id !== id));
  };

  return (
    <div aria-live="polite" className="fixed right-4 top-20 z-40 flex w-[340px] max-w-[calc(100vw-2rem)] flex-col gap-2">
      {alerts.map((q) => (
        <div key={q.id} role="status" className="animate-pop rounded-2xl bg-klima-navy p-4 text-klima-white shadow-soft ring-2 ring-klima-mint">
          <div className="flex items-center justify-between gap-2">
            <p className="font-mono text-[11px] uppercase tracking-wider text-klima-mint">💬 Nouvelle question · Slide {q.slide}</p>
            <button
              type="button"
              aria-label="Fermer la notification"
              onClick={() => setAlerts((prev) => prev.filter((a) => a.id !== q.id))}
              className="rounded-md px-1.5 text-xs text-klima-white/70 hover:bg-klima-white/10"
            >
              ✕
            </button>
          </div>
          <p className="mt-1.5 line-clamp-3 text-sm">« {q.text} »</p>
          <button
            type="button"
            onClick={() => view(q.id)}
            className="mt-3 rounded-lg bg-klima-mint px-3 py-1.5 text-xs font-semibold text-klima-navy hover:bg-klima-mintHover"
          >
            Voir les questions
          </button>
        </div>
      ))}
    </div>
  );
}
