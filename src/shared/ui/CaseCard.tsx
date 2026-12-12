import { Link } from 'react-router-dom';
import type { CaseSummary } from '@/shared/api/schemas';
import { formatNum } from '@/shared/lib/format';
import { StarIcon } from './StarIcon';

/** Карточка кейса: свечение цвета кейса, крупная картинка (пока emoji), название и цена. */
export function CaseCard({ c }: { c: CaseSummary }) {
  const theme = c.theme ?? '#7C5CFF';
  return (
    <Link to={`/cases/${c.id}`} className="glass block overflow-hidden transition active:scale-[0.98]">
      <div className="grid h-36 place-items-center"
        style={{ background: `radial-gradient(circle at 50% 58%, ${theme}99 0%, ${theme}26 42%, transparent 70%)` }}>
        <span className="text-[64px] drop-shadow-[0_10px_18px_rgba(0,0,0,.45)]" aria-hidden>{c.emoji ?? '📦'}</span>
      </div>
      <div className="flex items-center justify-between gap-2 px-3 pb-3 pt-1">
        <span className="truncate font-semibold">{c.title}</span>
        {c.kind === 'free'
          ? <span className="pill-free">Бесплатно</span>
          : <span className="pill-price">{formatNum(c.price)} <StarIcon size={14} /></span>}
      </div>
    </Link>
  );
}
