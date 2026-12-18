import type { SignalLevel } from '@shared/types';
import { socket } from '../../lib/socket';

const OPTIONS: { level: SignalLevel; emoji: string; label: string; active: string; dot: string }[] = [
  { level: 'ok', emoji: '🟢', label: 'Je comprends', active: 'bg-signal-ok/15 ring-signal-ok', dot: 'bg-signal-ok' },
  { level: 'unsure', emoji: '🟠', label: 'Pas sûr(e)', active: 'bg-signal-unsure/15 ring-signal-unsure', dot: 'bg-signal-unsure' },
  { level: 'lost', emoji: '🔴', label: 'Je suis perdu(e)', active: 'bg-signal-lost/15 ring-signal-lost', dot: 'bg-signal-lost' },
];

export function SignalButtons({ current, slide, prompt }: { current: SignalLevel | null; slide: number; prompt?: string }) {
  return (
    <section
      aria-labelledby="signal-title"
      className={`rounded-2xl bg-klima-white p-4 shadow-soft ring-1 ${prompt ? 'ring-2 ring-klima-mint' : 'ring-klima-line/70'}`}
    >
      <h2 id="signal-title" className="text-xl">{prompt ?? 'Où en êtes-vous sur cette slide ?'}</h2>
      <div className="mt-3 grid grid-cols-3 gap-2">
        {OPTIONS.map((o) => {
          const selected = current === o.level;
          return (
            <button
              key={o.level}
              type="button"
              aria-pressed={selected}
              aria-label={`${o.label} — slide ${slide}${selected ? ' (sélectionné, appuyez pour annuler)' : ''}`}
              onClick={() => socket.emit('student:signal', { level: o.level })}
              className={`relative flex min-h-[92px] flex-col items-center justify-center gap-1.5 rounded-2xl px-2 py-3 text-center text-sm font-semibold text-klima-navy ring-2 transition active:scale-[0.97] ${
                selected ? `${o.active} shadow-soft` : 'bg-klima-bg ring-transparent hover:ring-klima-line'
              }`}
            >
              <span className="text-2xl leading-none" aria-hidden>{o.emoji}</span>
              <span className="leading-tight">{o.label}</span>
              {selected && <span className={`absolute right-2 top-2 h-2.5 w-2.5 rounded-full ${o.dot}`} aria-hidden />}
            </button>
          );
        })}
      </div>
      <p className="mt-3 text-xs text-klima-muted">Votre réponse est anonyme pour la classe.</p>
    </section>
  );
}
