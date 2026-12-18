/** Les couleurs pointent vers les variables CSS de src/styles/theme.css (source unique). */
const v = (name) => `rgb(var(--${name}) / <alpha-value>)`;

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        klima: {
          navy: v('klima-navy'),
          navy2: v('klima-navy2'),
          blue: v('klima-blue'),
          blueSoft: v('klima-blue-soft'),
          mint: v('klima-mint'),
          mintHover: v('klima-mint-hover'),
          mintSoft: v('klima-mint-soft'),
          green: v('klima-green'),
          greenDark: v('klima-green-dark'),
          beige: v('klima-beige'),
          beige2: v('klima-beige2'),
          ink: v('klima-ink'),
          muted: v('klima-muted'),
          line: v('klima-line'),
          bg: v('klima-bg'),
          white: v('klima-white'),
        },
        signal: {
          ok: v('signal-ok'),
          unsure: v('signal-unsure'),
          lost: v('signal-lost'),
        },
      },
      fontFamily: {
        display: ['"Hedvig Letters Serif"', 'Georgia', 'serif'],
        sans: ['Inter', 'Arial', 'sans-serif'],
        mono: ['"DM Mono"', 'ui-monospace', 'monospace'],
      },
      boxShadow: {
        soft: '0 1px 2px rgb(var(--klima-navy) / 0.04), 0 8px 24px -8px rgb(var(--klima-navy) / 0.12)',
      },
      keyframes: {
        softPulse: {
          '0%, 100%': { boxShadow: '0 0 0 0 rgb(var(--signal-lost) / 0.35)' },
          '50%': { boxShadow: '0 0 0 6px rgb(var(--signal-lost) / 0)' },
        },
        flash: {
          '0%': { backgroundColor: 'rgb(var(--klima-mint) / 0.55)' },
          '100%': { backgroundColor: 'rgb(var(--klima-white) / 1)' },
        },
        rise: {
          '0%': { opacity: '0', transform: 'translateY(10px) scale(0.99)' },
          '100%': { opacity: '1', transform: 'translateY(0) scale(1)' },
        },
        pop: {
          '0%': { opacity: '0', transform: 'translate(-50%, 8px) scale(0.98)' },
          '100%': { opacity: '1', transform: 'translate(-50%, 0) scale(1)' },
        },
      },
      animation: {
        softPulse: 'softPulse 1.8s ease-in-out infinite',
        flash: 'flash 2.2s ease-out',
        pop: 'pop 180ms ease-out',
        rise: 'rise 420ms cubic-bezier(0.2, 0.8, 0.2, 1)',
      },
      backgroundImage: {
        'klima-gradient': 'linear-gradient(135deg, rgb(var(--klima-mint)), rgb(var(--klima-mint-soft)))',
      },
    },
  },
  plugins: [],
};
