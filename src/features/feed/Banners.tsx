import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';

export type Banner = { to: string; title: string; sub: string; cta: string; from: string; to2: string; emoji: string };

/** Карусель баннеров со скроллом-прилипанием и точками. */
export function Banners({ items }: { items: Banner[] }) {
  const ref = useRef<HTMLUListElement>(null);
  const [idx, setIdx] = useState(0);
  const onScroll = () => {
    const el = ref.current;
    if (!el || !el.firstElementChild) return;
    const w = (el.firstElementChild as HTMLElement).offsetWidth + 12;
    setIdx(Math.min(items.length - 1, Math.round(el.scrollLeft / w)));
  };
  return (
    <section aria-label="Акции">
      <ul ref={ref} onScroll={onScroll} className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4">
        {items.map((b) => (
          <li key={b.title} className="w-[88%] shrink-0 snap-center">
            <Link to={b.to} className="relative block h-44 overflow-hidden rounded-card p-5" style={{ background: `linear-gradient(135deg, ${b.from}, ${b.to2})` }}>
              <span className="absolute -right-2 -top-1 text-[110px] opacity-90 drop-shadow-[0_12px_20px_rgba(0,0,0,.35)]" aria-hidden>{b.emoji}</span>
              <h2 className="relative max-w-[58%] text-2xl font-extrabold leading-tight">{b.title}</h2>
              <p className="relative mt-1 max-w-[58%] text-sm text-white/80">{b.sub}</p>
              <span className="absolute bottom-5 left-5 rounded-full bg-white px-4 py-2 text-sm font-bold text-night">{b.cta}</span>
            </Link>
          </li>
        ))}
      </ul>
      <div className="mt-2 flex justify-center gap-1.5" aria-hidden>
        {items.map((_, i) => (<span key={i} className={`h-1.5 rounded-full transition-all ${i === idx ? 'w-5 bg-white' : 'w-1.5 bg-white/30'}`} />))}
      </div>
    </section>
  );
}
