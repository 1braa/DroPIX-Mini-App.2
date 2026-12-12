import { AnimatePresence, motion } from 'framer-motion';
import { useFeed } from './store';
import { ItemArt } from '@/shared/ui/ItemArt';
import { formatNum } from '@/shared/lib/format';
import { StarIcon } from '@/shared/ui/StarIcon';

export function LiveStrip() {
  const items = useFeed((s) => s.items);
  if (items.length === 0) return null; // пустую ленту не рисуем и ничего не выдумываем
  return (
    <div className="flex items-stretch gap-2" aria-label="Последние выигрыши">
      <div className="glass grid w-9 shrink-0 place-items-center !rounded-chip">
        <span className="rotate-[-90deg] text-[11px] font-extrabold tracking-widest text-ok">LIVE</span>
      </div>
      <ul className="no-scrollbar flex flex-1 gap-2 overflow-x-auto">
        <AnimatePresence initial={false}>
          {items.map((d) => (
            <motion.li key={d.id} layout initial={{ opacity: 0, scale: 0.85 }} animate={{ opacity: 1, scale: 1 }}
              className="glass flex shrink-0 items-center gap-2 !rounded-chip p-2 pr-3">
              <ItemArt item={d.item} size={40} />
              <div className="leading-tight">
                <div className="max-w-[88px] truncate text-sm font-semibold">{d.item.title}</div>
                <div className="flex items-center gap-1 text-xs text-star">{formatNum(d.item.value)} <StarIcon size={11} /></div>
              </div>
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
    </div>
  );
}
