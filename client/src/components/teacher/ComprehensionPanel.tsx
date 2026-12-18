import type { SlideStats } from '@shared/types';
import { difficultyLevel, fmtPercent } from '../../lib/format';

const SEGMENTS = [
  { key: 'ok', label: 'Comprend', bar: 'bg-signal-ok' },
  { key: 'unsure', label: 'Pas sûr', bar: 'bg-signal-unsure' },
  { key: 'lost', label: 'Perdu', bar: 'bg-signal-lost' },
] as const;

export function ComprehensionPanel({ stats, slide }: { stats: SlideStats; slide: number }) {
  const respondents = stats.ok + stats.unsure + stats.lost;
  const level = difficultyLevel(stats.difficultyRate, respondents);
  const pctText = fmtPercent(stats.difficultyRate);

  return (
    <section aria-labelledby="comp-title" className="rounded-2xl bg-klima-white p-5 ring-1 ring-klima-line">
      <div className="flex items-baseline justify-between gap-2">
        <h2 id="comp-title" className="text-xl">Compréhension — slide {slide}</h2>
        <span className="font-mono text-xs text-klima-muted">
          {respondents} / {stats.total} ont répondu
        </span>
      </div>

      {level === 'alert' && (
        <div role="alert" className="mt-3 animate-softPulse rounded-xl bg-signal-lost/10 px-4 py-3 text-sm font-semibold text-signal-lost ring-1 ring-signal-lost/40">
          ⚠️ {pctText} de la classe est en difficulté sur cette slide
        </div>
      )}
      {level === 'warn' && (
        <div role="status" className="mt-3 rounded-xl bg-signal-unsure/10 px-4 py-3 text-sm font-semibold text-klima-ink ring-1 ring-signal-unsure/50">
          {pctText} de la classe hésite sur cette slide
        </div>
      )}

      <div
        className="mt-4 flex h-4 w-full overflow-hidden rounded-full bg-klima-bg ring-1 ring-klima-line"
        role="img"
        aria-label={`${stats.ok} comprennent, ${stats.unsure} pas sûrs, ${stats.lost} perdus, ${stats.noAnswer} sans réponse`}
      >
        {SEGMENTS.map((s) => (
          <div
            key={s.key}
            className={`${s.bar} h-full transition-all duration-500 ease-out`}
            style={{ width: respondents ? `${(stats[s.key] / respondents) * 100}%` : '0%' }}
          />
        ))}
      </div>

      <ul className="mt-3 grid grid-cols-4 gap-2 text-center">
        {SEGMENTS.map((s) => (
          <li key={s.key} className="rounded-lg bg-klima-bg px-1 py-2">
            <span className="block font-mono text-xl font-medium text-klima-navy">{stats[s.key]}</span>
            <span className="inline-flex items-center gap-1 text-[11px] text-klima-muted">
              <span className={`h-1.5 w-1.5 rounded-full ${s.bar}`} />
              {s.label}
            </span>
          </li>
        ))}
        <li className="rounded-lg bg-klima-bg px-1 py-2">
          <span className="block font-mono text-xl font-medium text-klima-muted">{stats.noAnswer}</span>
          <span className="text-[11px] text-klima-muted">Sans réponse</span>
        </li>
      </ul>
      {respondents === 0 && <p className="mt-3 text-sm text-klima-muted">Aucune réponse pour l’instant sur cette slide.</p>}
    </section>
  );
}
