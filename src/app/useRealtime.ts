import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Realtime } from '@/shared/ws/socket';
import { getToken } from '@/shared/api/client';
import { BalanceEventSchema, FeedDropSchema } from '@/shared/api/schemas';
import { useAuth } from '@/features/auth/store';
import { useFeed } from '@/features/feed/store';

/** WebSocket после входа: баланс, статусы заявок, задания и лента LIVE. В режиме моков лента наполняется демо-событиями. */
export function useRealtime(enabled: boolean) {
  const qc = useQueryClient();
  useEffect(() => {
    if (!enabled) return;
    const push = useFeed.getState().push;

    if (import.meta.env.VITE_MOCK === '1') {
      // Только для разработки: имитация сервера. В продакшене ленту шлёт бэкенд из реальных открытий.
      const demo = [
        { title: 'Мишка', value: 40, rarity: 'common', emoji: '🧸' },
        { title: 'Ракета', value: 300, rarity: 'epic', emoji: '🚀' },
        { title: 'Алмаз', value: 900, rarity: 'legendary', emoji: '💎' },
        { title: 'Кубок', value: 120, rarity: 'rare', emoji: '🏆' },
      ] as const;
      let n = 0;
      const emit = () => {
        const d = demo[n % demo.length];
        const parsed = FeedDropSchema.safeParse({ id: `demo-${Date.now()}-${n++}`, player: `Игрок ${Math.floor(Math.random() * 90 + 10)}`, item: { id: n, type: 'gift', ...d } });
        if (parsed.success) push(parsed.data);
      };
      emit(); emit();
      const t = setInterval(emit, 6000);
      return () => clearInterval(t);
    }

    const url = import.meta.env.VITE_WS_URL;
    if (!url) return;
    const rt = new Realtime(url, getToken);
    rt.on('balance.updated', (data) => {
      const p = BalanceEventSchema.safeParse(data);
      if (p.success) useAuth.getState().setBalance(p.data.balance, p.data.bonus_balance);
    });
    rt.on('withdrawal.updated', () => {
      void qc.invalidateQueries({ queryKey: ['withdrawals'] });
      void qc.invalidateQueries({ queryKey: ['inventory'] });
    });
    rt.on('task.updated', () => void qc.invalidateQueries({ queryKey: ['tasks'] }));
    rt.on('feed.drop', (data) => {
      const p = FeedDropSchema.safeParse(data);
      if (p.success) push(p.data);
    });
    rt.connect(() => void useAuth.getState().refreshProfile());
    return () => rt.close();
  }, [enabled, qc]);
}

