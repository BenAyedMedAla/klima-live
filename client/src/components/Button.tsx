import type { ButtonHTMLAttributes } from 'react';

type Variant = 'primary' | 'accent' | 'ghost';

const styles: Record<Variant, string> = {
  primary: 'bg-klima-navy text-klima-white hover:bg-klima-navy2 focus-visible:ring-klima-blue/30',
  accent: 'bg-klima-mint text-klima-navy hover:bg-klima-mintHover focus-visible:ring-klima-mint/40',
  ghost: 'bg-klima-navy/[0.04] text-klima-navy ring-1 ring-inset ring-klima-navy/15 hover:bg-klima-navy/[0.08] focus-visible:ring-klima-blue/30',
};

export function Button({
  variant = 'primary',
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return (
    <button
      {...props}
      className={`inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold transition
        focus-visible:outline-none focus-visible:ring-4 disabled:cursor-not-allowed disabled:opacity-40 ${styles[variant]} ${className}`}
    />
  );
}
