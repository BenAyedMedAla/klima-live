import { useState, type FormEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Brand, Logo } from '../components/Logo';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { emitAck, socket } from '../lib/socket';

const COURSE_ID = 'article29';

export default function Landing() {
  const params = useParams();
  const navigate = useNavigate();
  const [code, setCode] = useState((params.code ?? '').toUpperCase());
  const [name, setName] = useState('');
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [studentError, setStudentError] = useState<string | null>(null);

  const [demoLoading, setDemoLoading] = useState(false);

  async function createSession(demo = false) {
    if (demo) setDemoLoading(true);
    else setCreating(true);
    setError(null);
    try {
      const res = await emitAck<{ code?: string; error?: string }>((ack) => socket.emit('teacher:create', { courseId: COURSE_ID }, ack));
      if (!res.code) {
        if (!res.error) throw new Error('no code');
        setError(res.error);
        setCreating(false);
        setDemoLoading(false);
        return;
      }
      navigate(demo ? `/teacher/${res.code}?demo=1` : `/teacher/${res.code}`);
    } catch {
      setError('Impossible de créer la session. Vérifiez que le serveur est lancé, puis réessayez.');
      setCreating(false);
      setDemoLoading(false);
    }
  }

  async function join(e: FormEvent) {
    e.preventDefault();
    const c = code.trim().toUpperCase();
    if (c.length !== 6) return setStudentError('Le code de session contient 6 caractères.');
    if (!name.trim()) return setStudentError('Indiquez votre prénom pour que votre professeur vous reconnaisse.');
    const r = await fetch(`/api/sessions/${c}`).catch(() => null);
    if (!r || !r.ok) return setStudentError('Aucune session active avec ce code. Vérifiez-le auprès de votre professeur.');
    navigate(`/student/${c}`, { state: { name: name.trim() } });
  }

  return (
    <div className="min-h-screen">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-6">
        <Brand size={40} />
        <a href="https://www.klimaschool.com/" target="_blank" rel="noreferrer" className="text-sm font-medium text-klima-blue hover:underline">
          klimaschool.com
        </a>
      </header>

      <main className="mx-auto max-w-6xl px-6 pb-20">
        <section className="relative overflow-hidden rounded-[2rem] bg-klima-navy px-8 py-14 text-klima-white sm:px-14 sm:py-20">
          <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-klima-gradient opacity-30 blur-3xl" />
          <div className="relative flex flex-col items-start gap-8 sm:flex-row sm:items-center">
            <Logo size={88} className="rounded-2xl" />
            <div>
              <p className="font-mono text-xs uppercase tracking-[0.2em] text-klima-mint">Klima School · Cours en direct</p>
              <h1 className="mt-3 text-4xl text-klima-white sm:text-6xl">Klima Live</h1>
              <p className="mt-4 max-w-xl text-lg text-klima-white/75">
                Le compagnon de classe en temps réel : vos étudiants suivent les slides sur leur téléphone et vous disent, à chaque instant, où ils en sont.
              </p>
            </div>
          </div>
        </section>

        <section className="mt-10">
          <button
            type="button"
            onClick={() => createSession(true)}
            disabled={demoLoading}
            className="group relative flex w-full items-center gap-5 overflow-hidden rounded-2xl bg-klima-white p-6 text-left shadow-soft ring-2 ring-klima-mint transition hover:-translate-y-0.5 hover:ring-klima-green focus-visible:outline-none focus-visible:ring-4 disabled:opacity-60 sm:p-7"
          >
            <span className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-klima-gradient opacity-40 blur-2xl" />
            <span className="relative flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-klima-mint text-2xl text-klima-navy transition group-hover:scale-105" aria-hidden>
              ▶
            </span>
            <span className="relative flex-1">
              <span className="block font-mono text-xs uppercase tracking-wider text-klima-green">Découvrir en 2 minutes</span>
              <span className="mt-1 block font-display text-3xl text-klima-navy">{demoLoading ? 'Préparation de la classe…' : 'Essayer la démo'}</span>
              <span className="mt-1 block text-klima-muted">Une classe simulée de 25 étudiants, prête en 1 clic — avec un guide pas à pas.</span>
            </span>
            <span className="relative hidden font-semibold text-klima-navy sm:block" aria-hidden>→</span>
          </button>
        </section>

        <section className="mt-6 grid gap-6 md:grid-cols-2">
          <Card className="flex flex-col p-8">
            <span className="font-mono text-xs uppercase tracking-wider text-klima-blue">Professeur</span>
            <h2 className="mt-2 text-3xl">Je suis professeur</h2>
            <p className="mt-3 text-klima-muted">
              Lancez une session pour le cours <strong className="text-klima-navy">Finance durable — Article 29 LEC</strong>. Vous obtiendrez un code et un QR code à projeter.
            </p>
            <div className="mt-auto pt-8">
              <Button onClick={() => createSession()} disabled={creating} className="w-full py-4 text-base">
                {creating ? 'Création de la session…' : 'Lancer une session'}
              </Button>
              {error && <p className="mt-3 text-sm text-signal-lost">{error}</p>}
            </div>
          </Card>

          <Card className="p-8">
            <span className="font-mono text-xs uppercase tracking-wider text-klima-green">Étudiant</span>
            <h2 className="mt-2 text-3xl">Je suis étudiant</h2>
            <p className="mt-3 text-klima-muted">Saisissez le code affiché par votre professeur.</p>
            <form onSubmit={join} className="mt-6 space-y-4">
              <div>
                <label className="label" htmlFor="code">Code de session</label>
                <input
                  id="code"
                  className="input font-mono text-xl uppercase tracking-[0.3em]"
                  value={code}
                  maxLength={6}
                  autoComplete="off"
                  placeholder="ABC234"
                  onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
                />
              </div>
              <div>
                <label className="label" htmlFor="name">Votre prénom</label>
                <input id="name" className="input" value={name} maxLength={40} placeholder="Camille" autoFocus={!!params.code} onChange={(e) => setName(e.target.value)} />
              </div>
              <Button type="submit" variant="accent" className="w-full py-4 text-base">
                Rejoindre le cours
              </Button>
              {studentError && <p className="text-sm text-signal-lost">{studentError}</p>}
            </form>
          </Card>
        </section>
      </main>
    </div>
  );
}
