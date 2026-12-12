import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/shared/api/client';
import { HistorySchema } from '@/shared/api/schemas';
import { formatStars } from '@/shared/lib/format';

const FILTERS = [
  { id: 'all', label: 'Все', types: null },
  { id: 'deposit', label: 'Пополнения', types: ['deposit', 'refund'] },
  { id: 'games', label: 'Игры', types: ['open'] },
  { id: 'sell', label: 'Продажи', types: ['sell'] },
  { id: 'bonus', label: 'Бонусы', types: ['bonus', 'task', 'referral'] },
] as const;
const icon: Record<string, string> = { deposit: '💳', open: '📦', sell: '💰', bonus: '🎁', task: '✅', referral: '🤝', refund: '↩️' };

export function History() {
  const { data, isLoading, isError, refetch } = useQuery({ queryKey: ['history'], queryFn: () => api('GET', '/history', HistorySchema) });
  const [f, setF] = useState<(typeof FILTERS)[number]['id']>('all');
  const types = FILTERS.find((x) => x.id === f)!.types;
  const list = (data ?? []).filter((h) => !types || (types as readonly string[]).includes(h.type));
  const deposited = (data ?? []).filter((h) => h.type === 'deposit').reduce((a, h) => a + h.amount, 0);
  const games = (data ?? []).filter((h) => h.type === 'open').reduce((a, h) => a + h.amount, 0);

  return (
    <div className="space-y-4">
      <Link to="/profile" className="inline-block py-2 text-mute">← Профиль</Link>
      <h1 className="text-2xl font-extrabold">История</h1>
      <div className="grid grid-cols-2 gap-3">
        <div className="glass p-3"><div className="text-sm text-mute">Пополнено</div><div className="text-xl font-extrabold text-ok">+{formatStars(deposited)}</div></div>
        <div className="glass p-3"><div className="text-sm text-mute">Игры</div><div className={`text-xl font-extrabold ${games < 0 ? 'text-bad' : 'text-ok'}`}>{games > 0 ? '+' : ''}{formatStars(games)}</div></div>
      </div>
      <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4">
        {FILTERS.map((x) => (<button key={x.id} className={`chip ${f === x.id ? 'chip-on' : ''}`} onClick={() => setF(x.id)}>{x.label}</button>))}
      </div>
      {isLoading && <div className="glass h-40 animate-pulse" />}
      {isError && <button className="text-drop" onClick={() => void refetch()}>Не загрузилось. Повторить</button>}
      {!isLoading && !isError && list.length === 0 && <p className="py-8 text-center text-mute">Операций пока нет.</p>}
      <ul className="divide-y divide-white/10">
        {list.map((h) => (
          <li key={h.id} className="flex items-center gap-3 py-3">
            <div className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-white/10 text-xl" aria-hidden>{icon[h.type] ?? '•'}</div>
            <div className="min-w-0 flex-1">
              <div className="truncate font-semibold">{h.title}</div>
              <div className="text-xs text-mute">{new Date(h.created_at).toLocaleString('ru-RU', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</div>
            </div>
            <div className={`font-bold ${h.amount < 0 ? 'text-bad' : 'text-ok'}`}>{h.amount > 0 ? '+' : ''}{formatStars(h.amount)}</div>
          </li>
        ))}
      </ul>
    </div>
  );
}
