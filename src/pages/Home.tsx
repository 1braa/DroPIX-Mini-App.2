import { useQuery } from '@tanstack/react-query';
import { api } from '@/shared/api/client';
import { CasesSchema, DepositConfigSchema } from '@/shared/api/schemas';
import { CaseCard } from '@/shared/ui/CaseCard';
import { Banners, type Banner } from '@/features/feed/Banners';
import { LiveStrip } from '@/features/feed/LiveStrip';

export function Home() {
  const { data, isLoading } = useQuery({ queryKey: ['cases'], queryFn: () => api('GET', '/cases', CasesSchema), staleTime: 60_000 });
  const { data: dep } = useQuery({ queryKey: ['deposit-config'], queryFn: () => api('GET', '/deposits/config', DepositConfigSchema), staleTime: 60_000 });
  const active = data?.filter((c) => c.active) ?? [];
  const free = active.filter((c) => c.kind === 'free');
  const paid = active.filter((c) => c.kind === 'paid');

  const banners: Banner[] = [
    { to: free[0] ? `/cases/${free[0].id}` : '/cases', title: 'Бесплатный кейс каждый день', sub: 'Откройте раз в сутки и заберите приз', cta: 'Открыть', from: '#1D8F85', to2: '#4B3BD1', emoji: '🎁' },
    ...(dep?.bonus ? [{ to: '/deposit', title: `+${dep.bonus.percent}% к пополнению`, sub: 'Условия бонуса видны до оплаты', cta: 'Пополнить', from: '#6A3BE0', to2: '#C23C9A', emoji: '💎' }] : []),
    { to: '/bonuses', title: 'Зовите друзей', sub: 'Награда за пополнения друзей', cta: 'Пригласить', from: '#C27A1B', to2: '#7C2FD4', emoji: '🤝' },
  ];

  return (
    <div className="space-y-6">
      <Banners items={banners} />
      <LiveStrip />

      {isLoading && <div className="grid grid-cols-2 gap-3">{[0, 1, 2, 3].map((i) => <div key={i} className="glass h-48 animate-pulse" />)}</div>}

      {free.length > 0 && (
        <section>
          <h2 className="mb-3 text-xl font-extrabold">Бесплатные</h2>
          <div className="grid grid-cols-2 gap-3">{free.map((c) => <CaseCard key={c.id} c={c} />)}</div>
        </section>
      )}
      {paid.length > 0 && (
        <section>
          <h2 className="mb-3 text-xl font-extrabold">Кейсы</h2>
          <div className="grid grid-cols-2 gap-3">{paid.map((c) => <CaseCard key={c.id} c={c} />)}</div>
        </section>
      )}
    </div>
  );
}
