import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/shared/api/client';
import { InventorySchema, ReferralsSchema } from '@/shared/api/schemas';
import { useAuth } from '@/features/auth/store';
import { ItemArt } from '@/shared/ui/ItemArt';
import { StarIcon } from '@/shared/ui/StarIcon';
import { Button } from '@/shared/ui/Button';
import { formatNum, formatStars } from '@/shared/lib/format';
import { useLocalFlag } from '@/shared/lib/useLocalFlag';

export function Profile() {
  const nav = useNavigate();
  const p = useAuth((s) => s.profile);
  const inv = useQuery({ queryKey: ['inventory'], queryFn: () => api('GET', '/inventory', InventorySchema) });
  const refs = useQuery({ queryKey: ['referrals'], queryFn: () => api('GET', '/referrals', ReferralsSchema) });
  const [fast, setFast] = useLocalFlag('dropix.fast');
  const held = (inv.data ?? []).filter((i) => i.status === 'held');
  const heldValue = held.reduce((a, i) => a + i.item.value, 0);
  const name = p?.username ? `@${p.username}` : 'Игрок';

  return (
    <div className="space-y-5">
      <section className="glass-strong space-y-4 p-5 text-center">
        <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-gradient-to-br from-drop to-action text-2xl font-extrabold text-night">{(p?.username ?? '?').slice(0, 1).toUpperCase()}</div>
        <div className="font-bold">{name}</div>
        <div>
          <div className="text-sm text-mute">Баланс</div>
          <div className="flex items-center justify-center gap-2 text-4xl font-extrabold"><StarIcon size={32} />{formatNum(p?.balance ?? 0)}</div>
          {(p?.bonus_balance ?? 0) > 0 && <div className="mt-1 text-sm text-mute">и бонусом {formatStars(p?.bonus_balance ?? 0)}</div>}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Button onClick={() => nav('/deposit')}>Пополнить</Button>
          <Button variant="quiet" onClick={() => nav('/inventory')}>Вывести подарок</Button>
        </div>
      </section>

      <section className="glass p-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-extrabold">Инвентарь</h2>
            <div className="text-sm text-mute">{held.length} предметов · {formatStars(heldValue)}</div>
          </div>
          <Link to="/inventory" className="font-semibold text-drop">Все ›</Link>
        </div>
        {held.length > 0 ? (
          <ul className="no-scrollbar mt-3 flex gap-3 overflow-x-auto">
            {held.slice(0, 8).map((i) => (
              <li key={i.id} className="shrink-0 text-center"><ItemArt item={i.item} size={84} /><div className="mt-1 text-sm text-star">{formatNum(i.item.value)} ★</div></li>
            ))}
          </ul>
        ) : <p className="mt-3 text-sm text-mute">Пока пусто. Откройте первый кейс.</p>}
      </section>

      <Link to="/bonuses" className="glass flex items-center justify-between p-4">
        <div>
          <div className="text-lg font-extrabold">Друзья · {refs.data?.count ?? 0}</div>
          <div className="text-sm text-mute">Награда за пополнения друзей</div>
        </div>
        <span className="rounded-full bg-action px-4 py-2 text-sm font-bold">Пригласить</span>
      </Link>

      <section className="glass divide-y divide-white/10">
        <label className="flex min-h-[52px] items-center justify-between px-4">
          <span>Быстрое открытие без анимации</span>
          <input type="checkbox" className="h-5 w-5 accent-[#7C5CFF]" checked={fast} onChange={(e) => setFast(e.target.checked)} />
        </label>
        <Link to="/inventory?tab=requests" className="flex min-h-[52px] items-center justify-between px-4">Заявки на вывод <span className="text-mute">›</span></Link>
        <Link to="/history" className="flex min-h-[52px] items-center justify-between px-4">История операций <span className="text-mute">›</span></Link>
        <Link to="/fair" className="flex min-h-[52px] items-center justify-between px-4">Честность и проверка <span className="text-mute">›</span></Link>
      </section>
    </div>
  );
}
