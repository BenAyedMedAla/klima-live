import type { QuestionForStudent } from '@shared/types';
import { socket } from '../../lib/socket';

export function ClassQuestions({ questions, slide }: { questions: QuestionForStudent[]; slide: number }) {
  const list = questions.filter((q) => q.slide === slide);
  return (
    <section aria-labelledby="cq-title" className="rounded-2xl bg-klima-white p-4 shadow-soft ring-1 ring-klima-line/70">
      <div className="flex items-baseline justify-between">
        <h2 id="cq-title" className="text-xl">Questions de la classe</h2>
        <span className="font-mono text-xs text-klima-muted">Slide {slide}</span>
      </div>
      {list.length === 0 ? (
        <p className="mt-3 text-sm text-klima-muted">Aucune question sur cette slide pour l’instant.</p>
      ) : (
        <ul className="mt-3 space-y-2">
          {list.map((q) => (
            <li key={q.id} className={`flex items-start gap-3 rounded-xl p-3 ring-1 ring-klima-line ${q.answered ? 'bg-klima-bg' : 'bg-klima-white'}`}>
              <button
                type="button"
                disabled={q.mine}
                aria-pressed={q.voted}
                aria-label={q.mine ? 'Votre question : vous ne pouvez pas voter pour elle' : q.voted ? `Retirer mon vote (${q.voteCount} votes)` : `Voter pour cette question (${q.voteCount} votes)`}
                onClick={() => socket.emit('student:upvote', { questionId: q.id })}
                className={`flex min-w-[48px] flex-col items-center rounded-lg px-2 py-1.5 text-sm font-semibold transition ${
                  q.voted ? 'bg-klima-mint text-klima-navy' : 'bg-klima-bg text-klima-navy ring-1 ring-klima-line hover:ring-klima-blue/40'
                } disabled:cursor-default disabled:opacity-60`}
              >
                <span aria-hidden>▲</span>
                <span className="font-mono">{q.voteCount}</span>
              </button>
              <div className="min-w-0 flex-1">
                <p className={`text-sm ${q.answered ? 'text-klima-muted' : 'text-klima-ink'}`}>{q.text}</p>
                <div className="mt-1 flex flex-wrap gap-1.5">
                  {q.mine && <span className="rounded-full bg-klima-beige px-2 py-0.5 text-[11px] text-klima-muted">Votre question</span>}
                  {q.answered && <span className="rounded-full bg-signal-ok/15 px-2 py-0.5 text-[11px] font-semibold text-klima-greenDark">Traitée ✓</span>}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
