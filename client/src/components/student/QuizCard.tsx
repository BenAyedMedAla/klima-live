import type { StudentQuizView } from '@shared/types';
import { socket } from '../../lib/socket';

const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

export function QuizCard({ quiz }: { quiz: StudentQuizView }) {
  const answered = quiz.myAnswer !== null;
  const correct = quiz.revealed && quiz.myAnswer === quiz.correctOptionId;

  return (
    <section
      key={quiz.quizId}
      aria-labelledby="quiz-title"
      className="animate-rise rounded-2xl bg-klima-navy p-4 text-klima-white shadow-soft sm:p-5"
    >
      <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-klima-mint">Quiz éclair</p>
      <h2 id="quiz-title" className="mt-1 text-xl text-klima-white">{quiz.question}</h2>

      <div className="mt-4 space-y-2" role="radiogroup" aria-label="Réponses possibles">
        {quiz.options.map((o, i) => {
          const selected = quiz.myAnswer === o.id;
          const isCorrect = quiz.revealed && o.id === quiz.correctOptionId;
          const isWrongPick = quiz.revealed && selected && !isCorrect;
          let tone = selected ? 'bg-klima-mint text-klima-navy ring-klima-mint' : 'bg-klima-white/5 text-klima-white ring-klima-white/20 hover:bg-klima-white/10';
          if (quiz.revealed) {
            tone = isCorrect
              ? 'bg-signal-ok text-klima-white ring-signal-ok'
              : isWrongPick
                ? 'bg-signal-lost/90 text-klima-white ring-signal-lost'
                : 'bg-klima-white/5 text-klima-white/50 ring-klima-white/10';
          }
          return (
            <button
              key={o.id}
              type="button"
              role="radio"
              aria-checked={selected}
              disabled={quiz.revealed}
              onClick={() => socket.emit('student:answerQuiz', { optionId: o.id })}
              className={`flex min-h-[56px] w-full items-center gap-3 rounded-xl px-4 py-3 text-left text-base font-medium ring-1 transition active:scale-[0.99] ${tone}`}
            >
              <span className="font-mono text-sm opacity-70" aria-hidden>{LETTERS[i]}</span>
              <span className="flex-1">{o.text}</span>
              {isCorrect && <span aria-label="bonne réponse">✓</span>}
              {isWrongPick && <span aria-label="mauvaise réponse">✗</span>}
            </button>
          );
        })}
      </div>

      {!quiz.revealed && (
        <p className="mt-3 text-xs text-klima-white/70" aria-live="polite">
          {answered ? 'Réponse enregistrée — vous pouvez la modifier jusqu’à la correction.' : 'Touchez une réponse : elle reste anonyme pour la classe.'}
        </p>
      )}

      {quiz.revealed && (
        <div
          role="status"
          className={`mt-4 rounded-xl p-3 text-sm ${correct ? 'bg-signal-ok/15 text-klima-white' : 'bg-klima-white/10 text-klima-white'}`}
        >
          <p className="font-semibold">
            {!answered ? 'Correction' : correct ? 'Bonne réponse, bravo ! 🎉' : 'Pas tout à fait — voici l’explication.'}
          </p>
          {quiz.explanation && <p className="mt-1 text-klima-white/85">{quiz.explanation}</p>}
        </div>
      )}
    </section>
  );
}
