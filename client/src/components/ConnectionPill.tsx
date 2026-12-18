export function ConnectionPill({ connected }: { connected: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${
        connected ? 'bg-signal-ok/10 text-klima-greenDark' : 'bg-signal-unsure/15 text-klima-ink'
      }`}
    >
      <span className={`h-2 w-2 rounded-full ${connected ? 'bg-signal-ok' : 'animate-pulse bg-signal-unsure'}`} />
      {connected ? 'Connecté' : 'Reconnexion…'}
    </span>
  );
}
