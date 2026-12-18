import { useEffect, useRef } from 'react';

/** Fait clignoter le titre de l'onglet quand un nouvel identifiant apparaît. */
export function useTitleFlash(ids: string[], flashTitle = '(1) Insight — Klima Live', durationMs = 8000) {
  const seen = useRef<Set<string> | null>(null);
  useEffect(() => {
    if (!seen.current) {
      seen.current = new Set(ids);
      return;
    }
    const fresh = ids.filter((id) => !seen.current!.has(id));
    ids.forEach((id) => seen.current!.add(id));
    if (!fresh.length) return;
    const original = document.title;
    let on = false;
    const timer = setInterval(() => {
      on = !on;
      document.title = on ? flashTitle : original;
    }, 900);
    const stop = setTimeout(() => {
      clearInterval(timer);
      document.title = original;
    }, durationMs);
    return () => {
      clearInterval(timer);
      clearTimeout(stop);
      document.title = original;
    };
  }, [ids.join('|')]); // eslint-disable-line react-hooks/exhaustive-deps
}
