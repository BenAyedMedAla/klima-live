import type { InsightSeverity, InsightView, SignalKind } from '@shared/types';
import { socket } from '../../lib/socket';
import { fmtPercent } from '../../lib/format';
import { Button } from '../Button';

const SEVERITY: Record<InsightSeverity, { chip: string; label: string; frame: string }> = {
  critical: { chip: 'bg-signal-lost/10 text-signal-lost ring-signal-lost/30', label: 'Attention pédagogique', frame: 'ring-signal-lost/30' },
  warning: { chip: 'bg-signal-unsure/15 text-klima-ink ring-signal-unsure/40', label: 'À surveiller', frame: 'ring-signal-unsure/40' },
  info: { chip: 'bg-klima-blue/10 text-klima-blue ring-klima-blue/30', label: 'Information', frame: 'ring-klima-blue/25' },
  success: { chip: 'bg-signal-ok/15 text-klima-greenDark ring-signal-ok/40', label: 'Tout va bien', frame: 'ring-signal-ok/40' },
};

const ICON: Record<SignalKind, { icon: string; label: string }> = {
  difficulty: { icon: '🚦', label: 'Ressentis' },
  questions: { icon: '💬', label: 'Questions' },
  quiz: { icon: '🧩', label: 'Quiz' },
};

const TYPE_LABEL: Record<InsightView['type'], string> = {
  clarify: 'Clarification',
  silent_dropout: 'Décrochage silencieux',
  recurring_question: 'Question récurrente',
  slide_difficult: 'Slide difficile',
  at_ease: 'Classe à l’aise',
};

function BeforeAfter({ insight }: { insight: InsightView }) {
  const before = insight.difficultyAtShare ?? 0;
  const now = insight.currentDifficulty;
  const delta = Math.round((now - before) * 100);
  const better = delta < 0;
  return (
    <div className="mt-4 rounded-xl bg-klima-bg p-3 ring-1 ring-klima-line">
      <p className="font-mono text-[11px] uppercase tracking-wider text-klima-muted">Effet de la clarification</p>
      <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-klima-ink">
        <span>
          Avant : <strong className="font-semibold">{fmtPercent(before)}</strong> en difficulté
        </span>
        <span aria-hidden className="text-klima-muted">→</span>
        <span>
          Maintenant : <strong className="font-semibold">{fmtPercent(now)}</strong>
        </span>
        <span
          className={`ml-auto rounded-full px-2 py-0.5 font-mono text-xs font-semibold transition-colors ${
            better ? 'bg-signal-ok/15 text-klima-greenDark' : delta > 0 ? 'bg-signal-lost/10 text-signal-lost' : 'bg-klima-line/60 text-klima-muted'
          }`}
        >
          {delta === 0 ? '±0 pt' : `${delta > 0 ? '+' : '−'}${Math.abs(delta)} pts`}
        </span>
      </div>
      <p className="mt-1 text-xs text-klima-muted">
        {insight.currentRespondents} réponse{insight.currentRespondents > 1 ? 's' : ''} — les étudiants peuvent mettre à jour leur ressenti.
      </p>
    </div>
  );
}

function Primary({
  insight,
  canLaunchQuiz,
  noteActive,
}: {
  insight: InsightView;
  canLaunchQuiz: boolean;
  noteActive: boolean;
}) {
  const resolved = insight.status === 'resolved';
  const sev = SEVERITY[resolved ? 'success' : insight.severity];
  const kinds = [...new Set(insight.evidence.map((e) => e.kind))];

  return (
    <article key={insight.id} className={`animate-rise rounded-2xl bg-klima-white p-5 shadow-soft ring-2 ${sev.frame}`} aria-labelledby="insight-title">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-klima-blue">Insight pédagogique</p>
        <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ${sev.chip}`}>{resolved ? 'Clarification efficace ✓' : sev.label}</span>
      </header>
      <p className="mt-1 text-xs text-klima-muted">
        Fiabilité : {insight.confidence} · {insight.signalsCount} signa{insight.signalsCount > 1 ? 'ux concordants' : 'l'}
      </p>

      <h2 id="insight-title" className="mt-3 text-2xl leading-tight">
        {resolved ? 'Clarification efficace ✓' : insight.title}
      </h2>
      <p className="mt-1 text-sm text-klima-muted">
        Slide {insight.slide}
        {insight.slideTitle !== `Slide ${insight.slide}` && <> · {insight.slideTitle}</>}
      </p>

      {(insight.status === 'shared' || resolved) && <BeforeAfter insight={insight} />}

      <section className="mt-4">
        <h3 className="font-sans text-xs font-semibold uppercase tracking-wider text-klima-muted">Ce que nous observons</h3>
        <p className="mt-1.5 text-sm text-klima-ink">{insight.observation}</p>
        <ul className="mt-2 space-y-1.5">
          {insight.evidence.map((e, i) => (
            <li key={i} className="flex gap-2 text-sm text-klima-ink">
              <span aria-label={ICON[e.kind].label}>{ICON[e.kind].icon}</span>
              <span>{e.text}</span>
            </li>
          ))}
        </ul>
        {kinds.length > 0 && <span className="sr-only">Sources : {kinds.map((k) => ICON[k].label).join(', ')}</span>}
      </section>

      <section className="mt-4">
        <h3 className="font-sans text-xs font-semibold uppercase tracking-wider text-klima-muted">Action suggérée</h3>
        <p className="mt-1.5 text-sm font-medium text-klima-navy">{insight.action}</p>
      </section>

      {insight.suggestion && (
        <section className="mt-4">
          <h3 className="font-sans text-xs font-semibold uppercase tracking-wider text-klima-muted">Suggestion pédagogique</h3>
          <blockquote className="mt-1.5 border-l-4 border-klima-mint bg-klima-mintSoft/30 py-2 pl-3 pr-2 font-display text-[15px] leading-relaxed text-klima-navy">
            {insight.suggestion}
          </blockquote>
        </section>
      )}

      <div className="mt-5 flex flex-wrap gap-2">
        {insight.status === 'active' && insight.suggestion && (
          <Button className="py-2.5" onClick={() => socket.emit('teacher:shareInsight', { insightId: insight.id })}>
            Partager l’exemple aux étudiants
          </Button>
        )}
        {noteActive && (
          <Button variant="ghost" className="py-2.5" onClick={() => socket.emit('teacher:clearSharedNote')}>
            Retirer des écrans
          </Button>
        )}
        {insight.relatedQuizId && canLaunchQuiz && !resolved && (
          <Button variant="accent" className="py-2.5" onClick={() => socket.emit('teacher:launchQuiz', { quizId: insight.relatedQuizId! })}>
            Lancer un quiz de vérification
          </Button>
        )}
        <Button variant="ghost" className="py-2.5" onClick={() => socket.emit('teacher:dismissInsight', { insightId: insight.id })}>
          {resolved ? 'Fermer' : 'Marquer comme traité'}
        </Button>
      </div>

      <p className="mt-4 border-t border-klima-line pt-3 text-[11px] text-klima-muted">
        Analyse fondée sur le contenu du cours et les interactions de la classe.
      </p>
    </article>
  );
}

export function InsightCard({
  insights,
  currentSlide,
  canLaunchQuiz,
  sharedInsightId,
  onGoto,
}: {
  insights: InsightView[];
  currentSlide: number;
  canLaunchQuiz: boolean;
  sharedInsightId: string | null;
  onGoto: (slide: number) => void;
}) {
  const statusRank = { shared: 0, active: 1, resolved: 2 } as const;
  const sevRank = { critical: 0, warning: 1, info: 2, success: 3 } as const;
  const primary = insights
    .filter((i) => i.slide === currentSlide)
    .sort((a, b) => statusRank[a.status] - statusRank[b.status] || sevRank[a.severity] - sevRank[b.severity])[0];
  const others = insights.filter((i) => i !== primary);

  return (
    <div className="space-y-2">
      {primary ? (
        <Primary insight={primary} canLaunchQuiz={canLaunchQuiz} noteActive={sharedInsightId === primary.id} />
      ) : (
        <section className="rounded-2xl bg-klima-white p-5 ring-1 ring-klima-line">
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-klima-blue">Insight pédagogique</p>
          <div className="mt-3 flex items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-klima-mintSoft text-klima-greenDark" aria-hidden>
              ✓
            </span>
            <p className="text-sm text-klima-ink">La classe suit — aucun signal particulier pour le moment.</p>
          </div>
        </section>
      )}

      {others.length > 0 && (
        <details className="rounded-2xl bg-klima-bg px-4 py-2.5 ring-1 ring-klima-line" open={!primary}>
          <summary className="cursor-pointer text-sm font-semibold text-klima-navy">Autres insights ({others.length})</summary>
          <ul className="mt-2 space-y-1">
            {others.map((i) => (
              <li key={i.id}>
                <button
                  type="button"
                  onClick={() => onGoto(i.slide)}
                  className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm hover:bg-klima-white"
                  aria-label={`Aller à la slide ${i.slide} : ${i.title}`}
                >
                  <span
                    className={`h-2 w-2 shrink-0 rounded-full ${
                      i.status === 'resolved' || i.severity === 'success'
                        ? 'bg-signal-ok'
                        : i.severity === 'critical'
                          ? 'bg-signal-lost'
                          : i.severity === 'warning'
                            ? 'bg-signal-unsure'
                            : 'bg-klima-blue'
                    }`}
                  />
                  <span className="font-mono text-xs text-klima-muted">Slide {i.slide}</span>
                  <span className="min-w-0 flex-1 truncate text-klima-ink">
                    {i.title.startsWith(TYPE_LABEL[i.type].slice(0, 8)) ? i.title : `${TYPE_LABEL[i.type]} — ${i.title}`}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}
