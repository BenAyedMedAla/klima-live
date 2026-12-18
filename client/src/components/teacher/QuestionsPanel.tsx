import { useEffect, useRef, useState } from 'react';
import type { QuestionForTeacher } from '@shared/types';
import { socket } from '../../lib/socket';
import { plural } from '../../lib/format';

type Filter = 'slide' | 'all';

export function QuestionsPanel({ questions, slide }: { questions: QuestionForTeacher[]; slide: number }) {
  const [filter, setFilter] = useState<Filter>('all');
  // Repère les questions arrivées après le premier rendu pour les mettre en évidence.
  const seen = useRef<Set<string> | null>(null);
  const [fresh, setFresh] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (!seen.current) {
      seen.current = new Set(questions.map((q) => q.id));
      return;
    }
    const added = questions.filter((q) => !seen.current!.has(q.id)).map((q) => q.id);
    if (!added.length) return;
    added.forEach((id) => seen.current!.add(id));
    setFresh((f) => new Set([...f, ...added]));
    const t = setTimeout(() => setFresh((f) => new Set([...f].filter((id) => !added.includes(id)))), 2300);
    return () => clearTimeout(t);
  }, [questions]);

  const list = filter === 'slide' ? questions.filter((q) => q.slide === slide) : questions;
  const pending = questions.filter((q) => !q.answered).length;

  return (
    <section aria-labelledby="q-title" className="rounded-2xl bg-klima-white p-5 ring-1 ring-klima-line">
      <div className="flex items-center justify-between gap-2">
        <h2 id="q-title" className="text-xl">
          Questions{' '}
          {pending > 0 && <span className="ml-1 rounded-full bg-klima-mint px-2 py-0.5 align-middle font-sans text-xs font-semibold text-klima-navy">{pending}</span>}
        </h2>
        <div role="group" aria-label="Filtrer les questions" className="inline-flex rounded-lg bg-klima-bg p-0.5 text-xs font-medium ring-1 ring-klima-line">
          {(['slide', 'all'] as const).map((f) => (
            <button
              key={f}
              type="button"
              aria-pressed={filter === f}
              onClick={() => setFilter(f)}
              className={`rounded-md px-2.5 py-1 transition ${filter === f ? 'bg-klima-white text-klima-navy shadow-soft' : 'text-klima-muted hover:text-klima-navy'}`}
            >
              {f === 'slide' ? 'Cette slide' : 'Toutes'}
            </button>
          ))}
        </div>
      </div>

      {list.length === 0 ? (
        <p className="mt-3 rounded-xl bg-klima-beige p-4 text-sm text-klima-muted">
          {filter === 'slide' ? 'Aucune question sur cette slide.' : 'Aucune question pour l’instant. Elles apparaîtront ici en direct.'}
        </p>
      ) : (
        <ul className="mt-3 space-y-2">
          {list.map((q) => (
            <li
              key={q.id}
              className={`flex items-start gap-3 rounded-xl p-3 ring-1 ring-klima-line transition-opacity ${q.answered ? 'opacity-55' : ''} ${
                fresh.has(q.id) ? 'animate-flash' : 'bg-klima-white'
              }`}
            >
              <div className="flex min-w-[44px] flex-col items-center rounded-lg bg-klima-bg px-2 py-1.5" aria-label={plural(q.voteCount, 'vote', 'votes')}>
                <span className="text-[10px] text-klima-muted" aria-hidden>▲</span>
                <span className="font-mono text-base font-medium text-klima-navy">{q.voteCount}</span>
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm text-klima-ink">{q.text}</p>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <span className={`rounded-full px-2 py-0.5 font-mono text-[11px] ${q.slide === slide ? 'bg-klima-navy text-klima-white' : 'bg-klima-beige text-klima-muted'}`}>
                    Slide {q.slide}
                  </span>
                  {q.answered ? (
                    <span className="rounded-full bg-signal-ok/15 px-2 py-0.5 text-[11px] font-semibold text-klima-greenDark">Traitée ✓</span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => socket.emit('teacher:answerQuestion', { questionId: q.id })}
                      className="rounded-full px-2 py-0.5 text-[11px] font-semibold text-klima-blue ring-1 ring-klima-blue/30 hover:bg-klima-blue/5"
                    >
                      Marquer comme traitée
                    </button>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
