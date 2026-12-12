import type { Item } from '@/shared/api/schemas';
import { rarityColor } from '@/shared/lib/rarity';

/** Картинка предмета. Пока нет ассетов от дизайнера, показывается emoji; потом сюда подключаются image и Lottie. */
export function ItemArt({ item, size = 92 }: { item: Pick<Item, 'rarity' | 'image' | 'emoji' | 'title'>; size?: number }) {
  const color = rarityColor[item.rarity];
  return (
    <div
      className="grid shrink-0 place-items-center glass"
      style={{ width: size, height: size, border: `2px solid ${color}`, boxShadow: `0 0 ${size / 4}px ${color}55 inset` }}
      aria-label={item.title}
    >
      {item.image ? (
        <img src={item.image} alt="" className="h-3/4 w-3/4 object-contain" loading="lazy" />
      ) : (
        <span style={{ fontSize: size * 0.48 }} aria-hidden>{item.emoji ?? '🎁'}</span>
      )}
    </div>
  );
}
