import { useEffect, useState, type ReactNode } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Page } from 'react-pdf';
import type { SessionRecap } from '@shared/types';
import { Brand } from '../components/Logo';
import { Button } from '../components/Button';
import { ErrorCard } from '../components/Card';
import { PdfDocument } from '../components/Pdf';
import { difficultyLevel, fmtPercent, type DifficultyLevel } from '../lib/format';

const BAR: Record<DifficultyLevel, string> = {
  none: 'bg-klima-line',
  ok: 'bg-signal-ok',
  warn: 'bg-signal-unsure',
  alert: 'bg-signal-lost',
};

const dateFmt = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'long', timeStyle: 'short' });

function Section({ title, children, className = '' }: { title: string; children: ReactNode; className?: string }) {
  return (
    <section className={`break-inside-avoid rounded-2xl bg-klima-white p-6 shadow-soft ring-1 ring-klima-line/70 print:shadow-none ${className}`}>
      <h2 className="text-2xl">{title}</h2>
      <div className="mt-4">{children}</div>
    </section>
  );
}

function Kpi({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="break-inside-avoid rounded-2xl bg-klima-white p-5 shadow-soft ring-1 ring-klima-line/70 print:p-3 print:shadow-none">
      <p className="font-mono text-[11px] uppercase tracking-wider text-klima-muted print:text-[9px]">{label}</p>
      <p className="mt-2 font-display text-4xl text-klima-navy print:text-3xl">{value}</p>
      {hint && <p className="mt-1 text-xs text-klima-muted">{hint}</p>}
    </div>
  );
}

export default function RecapPage() {
  const code = (useParams().code ?? '').toUpperCase();
  const navigate = useNavigate();
  const [recap, setRecap] = useState<SessionRecap | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    fetch(`/api/sessions/${code}/recap`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(setRecap)
      .catch(() => setError(true));
  }, [code]);

  if (error)
    return <ErrorCard title="Récapitulatif indisponible" message={`Aucune séance ne correspond au code ${code}. Les données sont conservées tant que le serveur reste démarré.`} />;
  if (!recap) return <div className="flex min-h-screen items-center justify-center text-klima-muted">Préparation du récapitulatif…</div>;

  const { participants: p } = recap;
  const maxRate = Math.max(0.0001, ...recap.slideDifficulty.map((d) => d.difficultyRate));

  return (
    <div className="min-h-screen bg-klima-bg print:bg-klima-white">
      <header className="border-b border-klima-line bg-klima-white print:border-0">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-6 py-4">
          <Brand size={36} subtitle={false} />
          <div className="flex gap-2 print:hidden">
            <Button variant="ghost" onClick={() => window.print()}>
              Imprimer / Exporter en PDF
            </Button>
            <Button onClick={() => navigate('/')}>Nouvelle séance</Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-6 px-6 py-8 print:space-y-4 print:px-0 print:py-2">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-klima-green">Récapitulatif de séance</p>
          <h1 className="mt-2 text-4xl">{recap.course.title}</h1>
          <p className="mt-2 text-sm text-klima-muted">
            Séance {recap.code} · {dateFmt.format(recap.createdAt)} · {recap.durationMin} min
          </p>
        </div>

        <div className="grid grid-cols-2 gap-4 md:grid-cols-5 print:grid-cols-5 print:gap-2">
          <Kpi
            label="Participants"
            value={String(p.real + p.simulated)}
            hint={p.simulated ? `${p.real} réel${p.real > 1 ? 's' : ''} · ${p.simulated} simulé${p.simulated > 1 ? 's' : ''}` : 'tous réels'}
          />
          <Kpi label="Participation" value={fmtPercent(recap.signalParticipation)} hint="aux ressentis par slide" />
          <Kpi label="Questions" value={String(recap.questionsAsked)} hint="posées anonymement" />
          <Kpi
            label="Quiz"
            value={String(recap.quizzes.played)}
            hint={recap.quizzes.correctRate == null ? 'aucun joué' : `${fmtPercent(recap.quizzes.correctRate)} de bonnes réponses`}
          />
          <Kpi label="Insights" value={`${recap.insights.resolved}/${recap.insights.detected}`} hint="résolus / détectés" />
        </div>

        <Section title="Slides à retravailler">
          {recap.hardestSlides.length === 0 ? (
            <p className="text-sm text-klima-muted">Aucune slide n’a dépassé 25 % de difficulté. 🎉</p>
          ) : (
            <PdfDocument url={recap.course.pdfUrl}>
              <ol className="grid gap-4 md:grid-cols-3 print:grid-cols-3">
                {recap.hardestSlides.map((s, i) => (
                  <li key={s.slide} className="break-inside-avoid overflow-hidden rounded-xl ring-1 ring-klima-line">
                    <div className="relative overflow-hidden bg-klima-bg [&_canvas]:!h-auto [&_canvas]:!w-full [&_.react-pdf\_\_Page]:!min-w-0">
                      <Page pageNumber={s.slide} width={300} renderTextLayer={false} renderAnnotationLayer={false} loading={<div className="aspect-[4/3]" />} />
                      <span className="absolute left-2 top-2 rounded-full bg-klima-navy px-2 py-0.5 font-mono text-xs text-klima-white">#{i + 1}</span>
                    </div>
                    <div className="p-3">
                      <div className="flex items-baseline justify-between gap-2">
                        <p className="font-mono text-xs text-klima-muted">Slide {s.slide}</p>
                        <p className={`font-mono text-lg font-medium ${s.difficultyRate >= 0.4 ? 'text-signal-lost' : 'text-klima-ink'}`}>
                          {fmtPercent(s.difficultyRate)}
                        </p>
                      </div>
                      <p className="mt-0.5 text-sm font-medium text-klima-navy">{s.title}</p>
                      {s.mainConfusion && <p className="mt-1 text-xs text-klima-muted">Confusion détectée : {s.mainConfusion}</p>}
                    </div>
                  </li>
                ))}
              </ol>
            </PdfDocument>
          )}
        </Section>

        {recap.whatWorked.length > 0 && (
          <Section title="Ce qui a fonctionné">
            <ul className="space-y-2">
              {recap.whatWorked.map((w, i) => (
                <li key={i} className="flex flex-wrap items-center gap-3 rounded-xl bg-signal-ok/10 px-4 py-3">
                  <span className="text-klima-greenDark" aria-hidden>✓</span>
                  <span className="flex-1 text-sm text-klima-ink">
                    <strong className="font-semibold text-klima-navy">Slide {w.slide}</strong> · {fmtPercent(w.before)} → {fmtPercent(w.after)} en difficulté après clarification
                    <span className="block text-xs text-klima-muted">{w.label}</span>
                  </span>
                  <span className="rounded-full bg-signal-ok/20 px-2 py-0.5 font-mono text-xs font-semibold text-klima-greenDark">
                    −{Math.max(0, Math.round((w.before - w.after) * 100))} pts
                  </span>
                </li>
              ))}
            </ul>
          </Section>
        )}

        <Section title="Difficulté par slide">
          {recap.slideDifficulty.length === 0 ? (
            <p className="text-sm text-klima-muted">Aucun ressenti enregistré.</p>
          ) : (
            <>
              <div className="flex h-48 items-end gap-1.5 border-b border-klima-line print:h-28" role="img" aria-label="Taux de difficulté par slide">
                {recap.slideDifficulty.map((d) => {
                  const lvl = difficultyLevel(d.difficultyRate, d.respondents, 0);
                  return (
                    <div key={d.slide} className="flex h-full min-w-[18px] max-w-[56px] flex-1 flex-col items-center justify-end gap-1" title={`Slide ${d.slide} — ${fmtPercent(d.difficultyRate)} (${d.respondents} réponses)`}>
                      <span className="font-mono text-[10px] text-klima-muted">{fmtPercent(d.difficultyRate)}</span>
                      <div
                        className={`w-full rounded-t-md ${BAR[lvl]} print-exact`}
                        style={{ height: `${Math.max(3, (d.difficultyRate / maxRate) * 85)}%` }}
                      />
                    </div>
                  );
                })}
              </div>
              <div className="mt-1 flex gap-1.5">
                {recap.slideDifficulty.map((d) => (
                  <span key={d.slide} className="min-w-[18px] max-w-[56px] flex-1 text-center font-mono text-[10px] text-klima-muted">
                    {d.slide}
                  </span>
                ))}
              </div>
              <p className="mt-3 flex flex-wrap gap-4 text-xs text-klima-muted">
                <span>Pic de difficulté (avant clarification le cas échéant)</span>
                <span><span className="mr-1 inline-block h-2 w-2 rounded-full bg-signal-ok print-exact" />moins de 25 %</span>
                <span><span className="mr-1 inline-block h-2 w-2 rounded-full bg-signal-unsure print-exact" />25 à 40 %</span>
                <span><span className="mr-1 inline-block h-2 w-2 rounded-full bg-signal-lost print-exact" />40 % et plus</span>
              </p>
            </>
          )}
        </Section>

        <div className="grid gap-6 md:grid-cols-2 print:grid-cols-2 print:gap-4">
          <Section title="Questions restées sans réponse">
            {recap.unansweredQuestions.length === 0 ? (
              <p className="text-sm text-klima-muted">Toutes les questions ont été traitées.</p>
            ) : (
              <ul className="space-y-2">
                {recap.unansweredQuestions.map((q, i) => (
                  <li key={i} className="break-inside-avoid flex gap-3 rounded-xl bg-klima-bg p-3 text-sm">
                    <span className="font-mono text-xs text-klima-muted">▲ {q.votes}</span>
                    <span className="flex-1 text-klima-ink">{q.text}</span>
                    <span className="shrink-0 font-mono text-xs text-klima-muted">Slide {q.slide}</span>
                  </li>
                ))}
              </ul>
            )}
          </Section>

          <Section title="Quiz">
            {recap.quizResults.length === 0 ? (
              <p className="text-sm text-klima-muted">Aucun quiz joué pendant la séance.</p>
            ) : (
              <ul className="space-y-3">
                {recap.quizResults.map((q, i) => (
                  <li key={i} className="break-inside-avoid">
                    <div className="flex items-baseline justify-between gap-2 text-sm">
                      <span className="text-klima-ink">{q.question}</span>
                      <span className="shrink-0 font-mono text-sm font-medium text-klima-navy">{fmtPercent(q.correctRate)}</span>
                    </div>
                    <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-klima-bg">
                      <div className="h-full rounded-full bg-signal-ok print-exact" style={{ width: `${q.correctRate * 100}%` }} />
                    </div>
                    <p className="mt-1 text-xs text-klima-muted">
                      Slide {q.slide} · {q.answers} réponses{q.dominantMisconception ? ` · confusion dominante : ${q.dominantMisconception}` : ''}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </Section>
        </div>

        <p className="break-before-avoid pb-6 text-center text-xs text-klima-muted print:pb-0">Ce récapitulatif aide à préparer la prochaine séance.</p>
      </main>
    </div>
  );
}
