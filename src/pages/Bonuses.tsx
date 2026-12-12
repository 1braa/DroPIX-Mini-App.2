import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { api } from '@/shared/api/client';
import { ReferralsSchema, TasksSchema } from '@/shared/api/schemas';
import { useAuth } from '@/features/auth/store';
import { Button } from '@/shared/ui/Button';
import { formatStars } from '@/shared/lib/format';
import { haptic, openTelegramLink } from '@/shared/tg/sdk';

export function Bonuses() {
  const p = useAuth((s) => s.profile);
  const tasks = useQuery({ queryKey: ['tasks'], queryFn: () => api('GET', '/tasks', TasksSchema) });
  const refs = useQuery({ queryKey: ['referrals'], queryFn: () => api('GET', '/referrals', ReferralsSchema) });
  const [copied, setCopied] = useState(false);
  const streak = tasks.data?.find((t) => t.type === 'daily_login');
  const days = streak?.target ?? 7;

  const copy = async () => {
    if (!refs.data) return;
    try { await navigator.clipboard.writeText(refs.data.link); setCopied(true); haptic.success(); setTimeout(() => setCopied(false), 2000); } catch { /* буфер недоступен */ }
  };
  const share = () => refs.data && openTelegramLink(`https://t.me/share/url?url=${encodeURIComponent(refs.data.link)}&text=${encodeURIComponent('Заходи в DroPix: открывай кейсы и забирай подарки!')}`);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold">Бонусы</h1>

      {streak && (
        <section className="glass-strong space-y-3 p-4">
          <h2 className="text-lg font-extrabold">Календарь входов</h2>
          <p className="text-sm text-mute">Заходите каждый день: серия растёт, за каждый день малый бонус.</p>
          <ol className="grid grid-cols-7 gap-1.5">
            {Array.from({ length: days }, (_, i) => {
              const done = i < streak.progress;
              const today = i === streak.progress && streak.state === 'claimable';
              return (
                <li key={i} className={`grid aspect-square place-items-center rounded-chip text-sm font-bold ${done ? 'bg-ok/90 text-night' : today ? 'bg-action text-white shadow-[0_0_14px_rgba(124,92,255,.7)]' : 'bg-white/10 text-mute'}`}>
                  {done ? '✓' : i + 1}
                </li>
              );
            })}
          </ol>
          <Link to="/tasks" className="block text-center font-semibold text-drop">Забрать в заданиях ›</Link>
        </section>
      )}

      <section className="space-y-3">
        <h2 className="text-lg font-extrabold">Ваши бонусы</h2>
        <div className="glass p-4">
          <div className="text-sm text-mute">Бонусный баланс</div>
          <div className="text-3xl font-extrabold text-star">{formatStars(p?.bonus_balance ?? 0)}</div>
          <p className="mt-1 text-xs text-mute">Бонус нельзя продать или вывести, пока не отыгран.</p>
        </div>
        {(p?.bonuses ?? []).map((b) => {
          const pct = Math.min(100, Math.round((b.wager_done / b.wager_required) * 100));
          const left = Math.max(0, Math.ceil((new Date(b.expires_at).getTime() - Date.now()) / 864e5));
          return (
            <div key={b.id} className="glass space-y-2 p-4">
              <div className="flex justify-between"><span className="font-bold">Бонус {formatStars(b.amount)}</span><span className="text-sm text-mute">осталось {left} дн.</span></div>
              <div className="h-2 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-gradient-to-r from-drop to-action" style={{ width: `${pct}%` }} /></div>
              <div className="text-xs text-mute">Отыграно {formatStars(b.wager_done)} из {formatStars(b.wager_required)}</div>
            </div>
          );
        })}
      </section>

      <section className="glass space-y-3 p-4">
        <h2 className="text-lg font-extrabold">Пригласить друзей</h2>
        {refs.data && (
          <>
            <ul className="space-y-1 text-sm text-mute">
              <li>Вы получаете {refs.data.percent}% от пополнений друга бонусом.</li>
              <li>Награда идёт на бонусный баланс и требует отыгрыша.</li>
              <li>Друг без пополнения награды не приносит.</li>
            </ul>
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="glass !rounded-chip p-2"><div className="text-xl font-extrabold">{refs.data.count}</div><div className="text-xs text-mute">друзей</div></div>
              <div className="glass !rounded-chip p-2"><div className="text-xl font-extrabold">{refs.data.friends.filter((f) => f.status === 'deposited').length}</div><div className="text-xs text-mute">пополнили</div></div>
              <div className="glass !rounded-chip p-2"><div className="text-xl font-extrabold text-star">{refs.data.earned}</div><div className="text-xs text-mute">★ заработано</div></div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Button onClick={share}>Поделиться</Button>
              <Button variant="quiet" onClick={() => void copy()}>{copied ? 'Скопировано' : 'Копировать ссылку'}</Button>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
