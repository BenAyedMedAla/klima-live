const pct = new Intl.NumberFormat('fr-FR', { style: 'percent', maximumFractionDigits: 0 });

export const fmtPercent = (rate: number) => pct.format(rate);

export type DifficultyLevel = 'none' | 'ok' | 'warn' | 'alert';

export const ALERT_RATE = 0.4;
export const WARN_RATE = 0.25;
export const ALERT_MIN_RESPONDENTS = 3;

/** Niveau d'alerte d'une slide. `minRespondents` = plancher pour le rouge (0 pour la heatmap). */
export function difficultyLevel(rate: number, respondents: number, minRespondents = ALERT_MIN_RESPONDENTS): DifficultyLevel {
  if (respondents === 0) return 'none';
  if (rate >= ALERT_RATE && respondents >= minRespondents) return 'alert';
  if (rate >= WARN_RATE) return 'warn';
  return 'ok';
}

export const plural = (n: number, one: string, many: string) => `${n.toLocaleString('fr-FR')} ${n > 1 ? many : one}`;
