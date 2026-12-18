import type { ReactNode } from 'react';

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-2xl bg-klima-white p-6 shadow-soft ring-1 ring-klima-line/70 ${className}`}>{children}</div>;
}

export function Placeholder({ title, hint }: { title: string; hint: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-klima-beige2 bg-klima-beige/60 p-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg">{title}</h3>
        <span className="rounded-full bg-klima-white px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-klima-muted">
          Bientôt
        </span>
      </div>
      <p className="mt-1 text-sm text-klima-muted">{hint}</p>
    </div>
  );
}

export function ErrorCard({ title, message }: { title: string; message: string }) {
  return (
    <div className="flex min-h-screen items-center justify-center p-6">
      <Card className="max-w-md text-center">
        <div className="mx-auto mb-4 h-1.5 w-16 rounded-full bg-klima-gradient" />
        <h1 className="text-2xl">{title}</h1>
        <p className="mt-2 text-klima-muted">{message}</p>
        <a href="/" className="mt-6 inline-flex rounded-xl bg-klima-navy px-5 py-3 text-sm font-semibold text-klima-white hover:bg-klima-navy2">
          Retour à l’accueil
        </a>
      </Card>
    </div>
  );
}
