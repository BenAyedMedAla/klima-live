import { useEffect, useState } from 'react';
import type { QuizSummary, TeacherQuizView } from '@shared/types';
import { socket } from '../../lib/socket';
import { fmtPercent } from '../../lib/format';
import { Button } from '../Button';

function useElapsed(since: number) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const s = Math.max(0, Math.floor((now - since) / 1000));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

function LiveQuiz({ quiz, total, currentSlide }: { quiz: TeacherQuizView; total: number; currentSlide: number }) {
  const elapsed = useElapsed(quiz.startedAt);
  const n = quiz.answeredCount;
  return (
    <div className="animate-rise">
      <div className="flex items-center justify-between gap-2 font-mono text-xs text-klima-muted">
        <span className="inline-flex items-center gap-1.5">
          <span className={`h-2 w-2 rounded-full ${quiz.revealed ? 'bg-klima-blue' : 'animate-pulse bg-signal-ok'}`} />
          {quiz.revealed ? 'Réponse révélée' : 'En cours'} · {elapsed}
          {quiz.slide !== currentSlide && <> · slide {quiz.slide}</>}
        </span>
        <span>
          {n} / {total} ont répondu
        </span>
      </div>
      <p className="mt-2 font-medium text-klima-navy">{quiz.question}</p>
      <ul className="mt-3 space-y-2">
        {quiz.options.map((o) => {
          const share = n ? o.count / n : 0;
          return (
            <li key={o.id} className={`rounded-xl p-2.5 ring-1 ${o.correct ? 'ring-signal-ok/50' : 'ring-klima-line'}`}>
              <div className="flex items-center justify-between gap-2 text-sm">
                <span className={`font-medium ${o.correct ? 'text-klima-greenDark' : 'text-klima-ink'}`}>
                  {o.correct && <span aria-label="bonne réponse">✓ </span>}
                  {o.text}
                </span>
                <span className="shrink-0 font-mono text-xs text-klima-muted">
                  {fmtPercent(share)} · {o.count}
                </span>
              </div>
              <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-klima-bg">
                <div
                  className={`h-full rounded-full transition-all duration-500 ease-out ${o.correct ? 'bg-signal-ok' : 'bg-klima-blue/60'}`}
                  style={{ width: `${share * 100}%` }}
                />
              </div>
              {!o.correct && o.misconceptionLabel && o.count > 0 && (
                <p className="mt-1 text-[11px] text-klima-muted">↳ {o.misconceptionLabel}</p>
              )}
            </li>
          );
        })}
      </ul>
      <div className="mt-3 flex gap-2">
        {!quiz.revealed ? (
          <Button className="flex-1 py-2.5" onClick={() => socket.emit('teacher:revealQuiz')}>
            Révéler la réponse
          </Button>
        ) : (
          <Button variant="accent" className="flex-1 py-2.5" onClick={() => socket.emit('teacher:closeQuiz')}>
            Terminer
          </Button>
        )}
      </div>
    </div>
  );
}

export function QuizPanel({
  active,
  available,
  slide,
  totalStudents,
}: {
  active: TeacherQuizView | null;
  available: QuizSummary[];
  slide: number;
  totalStudents: number;
}) {
  const forSlide = available.filter((q) => q.slide === slide);
  const [pick, setPick] = useState('');
  const launch = (quizId: string) => socket.emit('teacher:launchQuiz', { quizId });

  return (
    <section aria-labelledby="quiz-panel-title" className="rounded-2xl bg-klima-white p-5 ring-1 ring-klima-line">
      <h2 id="quiz-panel-title" className="text-xl">Quiz</h2>
      <div className="mt-3">
        {active ? (
          <LiveQuiz key={active.quizId + active.startedAt} quiz={active} total={totalStudents} currentSlide={slide} />
        ) : forSlide.length ? (
          <ul className="space-y-2">
            {forSlide.map((q) => (
              <li key={q.id} className="flex items-start gap-3 rounded-xl bg-klima-bg p-3">
                <p className="flex-1 text-sm text-klima-ink">{q.question}</p>
                <Button variant="accent" className="px-3 py-1.5 text-xs" onClick={() => launch(q.id)}>
                  Lancer
                </Button>
              </li>
            ))}
          </ul>
        ) : (
          <div className="space-y-2">
            <p className="text-sm text-klima-muted">Aucun quiz pour cette slide.</p>
            <div className="flex gap-2">
              <label htmlFor="quiz-pick" className="sr-only">Choisir un quiz du cours</label>
              <select id="quiz-pick" className="input py-2 text-sm" value={pick} onChange={(e) => setPick(e.target.value)}>
                <option value="">Choisir un quiz du cours…</option>
                {available.map((q) => (
                  <option key={q.id} value={q.id}>
                    Slide {q.slide} — {q.question.length > 70 ? `${q.question.slice(0, 70)}…` : q.question}
                  </option>
                ))}
              </select>
              <Button variant="ghost" className="px-3 py-2 text-xs" disabled={!pick} onClick={() => launch(pick)}>
                Lancer
              </Button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
