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
      backgroundImage: {
        'klima-gradient': 'linear-gradient(135deg, rgb(var(--klima-mint)), rgb(var(--klima-mint-soft)))',
      },
    },
  },
  plugins: [],
};
