import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Document, Page } from 'react-pdf';
import type { SlideHeat } from '@shared/types';
import '../lib/pdf';
import { difficultyLevel, type DifficultyLevel } from '../lib/format';

const HEAT_BAR: Record<DifficultyLevel, string> = {
  none: 'bg-klima-line',
  ok: 'bg-signal-ok',
  warn: 'bg-signal-unsure',
  alert: 'bg-signal-lost',
};

function heatTitle(n: number, h?: SlideHeat) {
  if (!h) return `Slide ${n} — aucune réponse`;
  return `Slide ${n} — ${h.ok} comprennent · ${h.unsure} pas sûr${h.unsure > 1 ? 's' : ''} · ${h.lost} perdu${h.lost > 1 ? 's' : ''}`;
}


export function PdfDocument({
  url,
  onPages,
  children,
}: {
  url: string;
  onPages?: (n: number) => void;
  children: ReactNode;
}) {
  return (
    <Document
      file={url}
      onLoadSuccess={(pdf) => onPages?.(pdf.numPages)}
      loading={<Loading text="Chargement du cours…" />}
      error={<Loading text="Impossible de charger le PDF du cours." />}
      className="contents"
    >
      {children}
    </Document>
  );
}

function Loading({ text }: { text: string }) {
  return (
    <div className="flex h-full min-h-[200px] w-full items-center justify-center text-sm text-klima-muted">{text}</div>
  );
}

function useSize<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setSize({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, size] as const;
}

/**
 * Une seule page, ajustée à la largeur (et à la hauteur si fitHeight) du conteneur.
 */
export function SlideView({ page, fitHeight = false }: { page: number; fitHeight?: boolean }) {
  const [ref, { w, h }] = useSize<HTMLDivElement>();
  const [ratio, setRatio] = useState(16 / 9);
  const width = Math.floor(fitHeight && h > 0 ? Math.min(w, h * ratio) : w);

  return (
    <div ref={ref} className="flex h-full w-full items-center justify-center">
      {width > 0 && (
        <div className="overflow-hidden rounded-xl bg-klima-white shadow-soft ring-1 ring-klima-line">
          <Page
            key={page}
            pageNumber={page}
            width={width}
            renderTextLayer={false}
            renderAnnotationLayer={false}
            onLoadSuccess={(p) => setRatio(p.originalWidth / p.originalHeight)}
            loading={<div style={{ width, height: width / ratio }} className="bg-klima-white" />}
          />
        </div>
      )}
    </div>
  );
}

function Thumb({ n, active, onClick, heat }: { n: number; active: boolean; onClick: () => void; heat?: SlideHeat }) {
  const level = heat ? difficultyLevel(heat.difficultyRate, heat.ok + heat.unsure + heat.lost, 0) : 'none';
  const ref = useRef<HTMLButtonElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setVisible(true), { rootMargin: '200px' });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    if (active) ref.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
  }, [active]);

  return (
    <button
      ref={ref}
      onClick={onClick}
      title={heatTitle(n, heat)}
      aria-label={`Aller à la slide ${n}. ${heatTitle(n, heat)}`}
      className={`group relative shrink-0 overflow-hidden rounded-lg bg-klima-white transition ${
        active ? 'ring-2 ring-klima-mint ring-offset-2' : 'opacity-70 ring-1 ring-klima-line hover:opacity-100'
      }`}
      style={{ width: 112, height: 63 }}
    >
      {visible && (
        <Page pageNumber={n} width={112} renderTextLayer={false} renderAnnotationLayer={false} loading={null} />
      )}
      <span className="absolute bottom-2 right-1 rounded bg-klima-navy/80 px-1.5 font-mono text-[10px] text-klima-white">{n}</span>
      <span className={`absolute inset-x-0 bottom-0 h-1 transition-colors duration-500 ${HEAT_BAR[level]}`} aria-hidden />
    </button>
  );
}

export function ThumbStrip({
  total,
  current,
  onSelect,
  heat,
}: {
  total: number;
  current: number;
  onSelect: (n: number) => void;
  heat?: Map<number, SlideHeat>;
}) {
  return (
    <div className="flex gap-3 overflow-x-auto px-1 py-3">
      {Array.from({ length: total }, (_, i) => i + 1).map((n) => (
        <Thumb key={n} n={n} active={n === current} onClick={() => onSelect(n)} heat={heat?.get(n)} />
      ))}
    </div>
  );
}
