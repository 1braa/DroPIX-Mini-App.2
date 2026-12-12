import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/shared/api/client';
import { CasesSchema } from '@/shared/api/schemas';
import { CaseCard } from '@/shared/ui/CaseCard';

const FILTERS = [
  { id: 'all', label: 'Все', test: () => true },
  { id: 'free', label: 'Бесплатные', test: (p: number) => p === 0 },
  { id: 'low', label: 'До 100', test: (p: number) => p > 0 && p <= 100 },
  { id: 'mid', label: '100–500', test: (p: number) => p > 100 && p <= 500 },
  { id: 'high', label: 'Дорогие', test: (p: number) => p > 500 },
] as const;

export function Cases() {
  const { data, isLoading, isError, refetch } = useQuery({ queryKey: ['cases'], queryFn: () => api('GET', '/cases', CasesSchema), staleTime: 60_000 });
  const [f, setF] = useState<(typeof FILTERS)[number]['id']>('all');
  const [asc, setAsc] = useState(true);
  const test = FILTERS.find((x) => x.id === f)!.test;
  const list = (data ?? []).filter((c) => c.active && test(c.price)).sort((a, b) => (asc ? a.price - b.price : b.price - a.price));

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-extrabold">Кейсы</h1>
      <div className="flex items-center gap-2">
        <div className="no-scrollbar -mx-4 flex flex-1 gap-2 overflow-x-auto px-4">
          {FILTERS.map((x) => (
            <button key={x.id} className={`chip ${f === x.id ? 'chip-on' : ''}`} onClick={() => setF(x.id)}>{x.label}</button>
          ))}
        </div>
        <button className="chip !px-3" onClick={() => setAsc(!asc)} aria-label={asc ? 'Сначала дорогие' : 'Сначала дешёвые'}>{asc ? '↑' : '↓'}</button>
      </div>
      {isLoading && <div className="grid grid-cols-2 gap-3">{[0, 1, 2, 3].map((i) => <div key={i} className="glass h-48 animate-pulse" />)}</div>}
      {isError && <button className="text-drop" onClick={() => void refetch()}>Не загрузилось. Повторить</button>}
      {!isLoading && list.length === 0 && !isError && <p className="py-8 text-center text-mute">В этой категории пока нет кейсов.</p>}
      <div className="grid grid-cols-2 gap-3">{list.map((c) => <CaseCard key={c.id} c={c} />)}</div>
    </div>
  );
}
