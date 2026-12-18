import type { SharedNote } from '@shared/types';

export function SharedNoteCard({ note }: { note: SharedNote }) {
  return (
    <section
      key={note.at}
      role="status"
      aria-live="polite"
      className="animate-rise rounded-2xl border-l-4 border-klima-mint bg-klima-white p-4 shadow-soft ring-1 ring-klima-mint/50 sm:p-5"
    >
      <p className="font-display text-lg text-klima-navy">{note.title}</p>
      <p className="mt-2 text-[15px] leading-relaxed text-klima-ink">{note.text}</p>
    </section>
  );
}
