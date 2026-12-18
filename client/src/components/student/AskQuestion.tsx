import { useState, type FormEvent } from 'react';
import { emitAck, socket } from '../../lib/socket';
import { Button } from '../Button';

export function AskQuestion({ onSent }: { onSent: () => void }) {
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const clean = text.trim();

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (clean.length < 3) return setError('Votre question est un peu courte (3 caractères minimum).');
    setSending(true);
    try {
      const res = await emitAck<{ ok: boolean; error?: string }>((ack) => socket.emit('student:question', { text: clean }, ack));
      if (!res.ok) return setError(res.error ?? 'Impossible d’envoyer la question.');
      setText('');
      setError(null);
      onSent();
    } catch {
      setError('Connexion perdue : réessayez dans un instant.');
    } finally {
      setSending(false);
    }
  }

  return (
    <section aria-labelledby="ask-title" className="rounded-2xl bg-klima-white p-4 shadow-soft ring-1 ring-klima-line/70">
      <h2 id="ask-title" className="text-xl">Poser une question</h2>
      <form onSubmit={submit} className="mt-3 space-y-2">
        <label htmlFor="question" className="sr-only">Votre question</label>
        <textarea
          id="question"
          className="input min-h-[88px] resize-none"
          maxLength={280}
          placeholder="Une notion pas claire ? Demandez !"
          value={text}
          onChange={(e) => { setText(e.target.value); setError(null); }}
        />
        <div className="flex items-center justify-between gap-3">
          <p className="text-xs text-klima-muted">Les questions sont anonymes · {text.length}/280</p>
          <Button type="submit" variant="accent" disabled={sending || clean.length === 0} className="px-4 py-2.5">
            {sending ? 'Envoi…' : 'Envoyer'}
          </Button>
        </div>
        {error && <p className="text-sm text-signal-lost">{error}</p>}
      </form>
    </section>
  );
}
