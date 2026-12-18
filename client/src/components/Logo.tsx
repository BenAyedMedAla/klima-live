interface Props {
  size?: number;
  className?: string;
}

/** Le logo JPG a un fond blanc : on le pose toujours dans un conteneur blanc arrondi. */
export function Logo({ size = 40, className = '' }: Props) {
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center overflow-hidden rounded-xl bg-klima-white ring-1 ring-klima-line ${className}`}
      style={{ width: size, height: size }}
    >
      <img src="/brand/klima-logo.jpg" alt="Klima School" className="h-full w-full object-contain" />
    </span>
  );
}

export function Brand({ size = 40, subtitle = true }: { size?: number; subtitle?: boolean }) {
  return (
    <span className="inline-flex items-center gap-3">
      <Logo size={size} />
      <span className="leading-tight">
        <span className="block font-display text-xl text-klima-navy">Klima Live</span>
        {subtitle && <span className="block font-mono text-[11px] uppercase tracking-wider text-klima-muted">par Klima School</span>}
      </span>
    </span>
  );
}
