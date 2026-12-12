import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/shared/api/client';
import { ApiError, errorText, type ApiErrorCode } from '@/shared/api/errors';
import { DepositConfigSchema, DepositCreateSchema, DepositListSchema } from '@/shared/api/schemas';
import { useAuth } from '@/features/auth/store';
import { Button } from '@/shared/ui/Button';
import { formatStars } from '@/shared/lib/format';
import { newRequestId } from '@/shared/lib/requestId';
import { haptic, openInvoice } from '@/shared/tg/sdk';

type Phase =
  | { k: 'idle' }
  | { k: 'creating' }
  | { k: 'waiting'; amount: number }
  | { k: 'done'; amount: number }
  | { k: 'slow' }
  | { k: 'error'; code: ApiErrorCode; text?: string };

const statusText = { created: 'Ожидает оплаты', paid: 'Зачислено', refunded: 'Возврат', failed: 'Не удалось' } as const;

export function Deposit() {
  const qc = useQueryClient();
  const { data: cfg, isLoading, isError, refetch } = useQuery({
    queryKey: ['deposit-config'],
    queryFn: () => api('GET', '/deposits/config', DepositConfigSchema),
  });
  const { data: history } = useQuery({
    queryKey: ['deposits'],
    queryFn: () => api('GET', '/deposits', DepositListSchema),
  });
  const refreshProfile = useAuth((s) => s.refreshProfile);

  const [input, setInput] = useState('');
  const [acceptBonus, setAcceptBonus] = useState(false);
  const [phase, setPhase] = useState<Phase>({ k: 'idle' });
  const ridRef = useRef<string | null>(null);
  const alive = useRef(true);
  useEffect(() => () => { alive.current = false; }, []);

  if (isLoading) return <div className="h-64 animate-pulse glass" />;
  if (isError || !cfg) {
    return (
      <div className="space-y-3 text-center">
        <p>Не удалось загрузить условия пополнения.</p>
        <Button onClick={() => void refetch()}>Повторить</Button>
      </div>
    );
  }

  const amount = /^\d+$/.test(input) ? Number(input) : 0;
  const limitLeft = Math.min(cfg.daily_remaining, cfg.monthly_remaining);
  let problem: string | null = null;
  if (input && amount === 0) problem = 'Введите целое число.';
  else if (amount && amount < cfg.min) problem = `Минимум ${formatStars(cfg.min)}.`;
  else if (amount > cfg.max) problem = `Максимум за раз ${formatStars(cfg.max)}.`;
  else if (amount > limitLeft) problem = `Лимит пополнения: осталось ${formatStars(Math.max(limitLeft, 0))}.`;

  const bonusAmount = cfg.bonus ? Math.floor((amount * cfg.bonus.percent) / 100) : 0;
  const wager = cfg.bonus ? bonusAmount * cfg.bonus.wager_multiplier : 0;
  const busy = phase.k === 'creating' || phase.k === 'waiting';
  const canPay = amount >= cfg.min && !problem && !busy;

  /** Ждём зачисления: событие balance.updated обновит баланс само, плюс опрос /me раз в 2 секунды до 30 секунд. */
  const waitForCredit = async (paid: number, before: { balance: number; bonus: number }) => {
    for (let i = 0; i < 15 && alive.current; i++) {
      await new Promise((r) => setTimeout(r, 2000));
      try { await refreshProfile(); } catch { /* повторим на следующем шаге */ }
      const p = useAuth.getState().profile;
      if (p && (p.balance !== before.balance || p.bonus_balance !== before.bonus)) {
        if (alive.current) { haptic.success(); setPhase({ k: 'done', amount: paid }); }
        void qc.invalidateQueries({ queryKey: ['deposits'] });
        void qc.invalidateQueries({ queryKey: ['deposit-config'] });
        return;
      }
    }
    if (alive.current) setPhase({ k: 'slow' });
  };

  const pay = async () => {
    const rid = (ridRef.current ??= newRequestId());
    const p0 = useAuth.getState().profile;
    const before = { balance: p0?.balance ?? 0, bonus: p0?.bonus_balance ?? 0 };
    setPhase({ k: 'creating' });
    try {
      const dep = await api('POST', '/deposits/stars', DepositCreateSchema, {
        request_id: rid, amount, accept_bonus: Boolean(cfg.bonus) && acceptBonus,
      });
      ridRef.current = null;
      const status = await openInvoice(dep.invoice_url);
      if (status === 'paid' || status === 'pending') {
        setPhase({ k: 'waiting', amount });
        await waitForCredit(amount, before);
      } else if (status === 'cancelled') {
        setPhase({ k: 'idle' });
      } else {
        setPhase({ k: 'error', code: 'unknown', text: 'Оплата не прошла. Деньги не списаны, попробуйте ещё раз.' });
      }
    } catch (e) {
      const code: ApiErrorCode = e instanceof ApiError ? e.code : 'unknown';
      if (code !== 'network' && code !== 'timeout') ridRef.current = null;
      setPhase({ k: 'error', code });
    }
  };

  return (
    <div className="space-y-5">
      <header className="flex items-center justify-between">
        <Link to="/cases" className="py-2 text-mute">← Назад</Link>
      </header>

      <h1 className="text-2xl font-extrabold">Пополнение</h1>

      {phase.k === 'done' && (
        <div className="rounded-card bg-ok/10 p-4 text-center" role="status">
          <div className="text-lg font-bold text-ok">Зачислено {formatStars(phase.amount)}</div>
          <Link to="/cases" className="mt-2 inline-block text-action">Перейти к кейсам</Link>
        </div>
      )}
      {phase.k === 'slow' && (
        <p className="glass p-4 text-center" role="status">
          Платёж обрабатывается. Баланс обновится автоматически, закрывать приложение не нужно.
        </p>
      )}

      <section className="space-y-3">
        <label htmlFor="amount" className="block text-sm text-mute">Сумма в Stars</label>
        <input
          id="amount" inputMode="numeric" autoComplete="off" placeholder={`от ${cfg.min} до ${cfg.max}`}
          value={input} disabled={busy}
          onChange={(e) => { setInput(e.target.value.replace(/\s/g, '')); if (phase.k !== 'idle') setPhase({ k: 'idle' }); }}
          className="min-h-[52px] w-full rounded-chip border border-line bg-surface px-4 text-xl font-bold text-star placeholder:font-normal placeholder:text-mute"
        />
        <div className="flex flex-wrap gap-2">
          {cfg.presets.map((p) => (
            <button key={p} disabled={busy} onClick={() => { setInput(String(p)); haptic.light(); }}
              className={`min-h-[44px] rounded-chip border px-4 font-semibold ${amount === p ? 'border-star text-star' : 'border-line bg-surface'}`}>
              {formatStars(p)}
            </button>
          ))}
        </div>
        {problem && <p className="text-sm text-bad" role="alert">{problem}</p>}
        <p className="text-sm text-mute">
          Лимит на сегодня: осталось {formatStars(cfg.daily_remaining)}. Свой лимит можно поставить в <Link to="/profile" className="text-action">профиле</Link>.
        </p>
      </section>

      {cfg.bonus && (
        <section className="glass p-4">
          <h2 className="font-bold">Бонус +{cfg.bonus.percent}% к пополнению</h2>
          <ul className="mt-2 space-y-1 text-sm text-mute">
            <li>Бонус идёт на отдельный бонусный баланс{amount >= cfg.min ? `: +${formatStars(bonusAmount)}` : ''}.</li>
            <li>Чтобы его продавать или выводить, нужно отыграть в кейсах {cfg.bonus.wager_multiplier}× от бонуса{wager ? ` (${formatStars(wager)})` : ''}.</li>
            <li>Срок: {cfg.bonus.expires_days} дней, потом бонус сгорает.</li>
          </ul>
          <label className="mt-3 flex min-h-[44px] items-center gap-3">
            <input type="checkbox" className="h-5 w-5 accent-[#7C5CFF]" checked={acceptBonus} onChange={(e) => setAcceptBonus(e.target.checked)} />
            <span>Принимаю условия бонуса</span>
          </label>
          <p className="mt-1 text-xs text-mute">Без галочки пополнение пройдёт без бонуса.</p>
        </section>
      )}

      <section className="glass p-4 text-sm text-mute">
        <p>Stars нельзя вывести обратно: баланс остаётся в игре, а из игры вы получаете предметы. Каждый вывод подарка проверяет модератор, это занимает до 24 часов.</p>
      </section>

      {phase.k === 'error' && (
        <p className="rounded-chip bg-bad/10 p-3 text-center text-bad" role="alert">{phase.text ?? errorText[phase.code]}</p>
      )}

      <Button busy={busy} disabled={!canPay} onClick={() => void pay()}>
        {phase.k === 'waiting' ? 'Зачисляем…' : phase.k === 'error' && (phase.code === 'network' || phase.code === 'timeout') ? 'Повторить' : amount >= cfg.min ? `Пополнить на ${formatStars(amount)}` : 'Введите сумму'}
      </Button>

      {history && history.length > 0 && (
        <section>
          <h2 className="mb-2 text-lg font-bold">История</h2>
          <ul className="space-y-2">
            {history.slice(0, 5).map((d) => (
              <li key={d.id} className="flex items-center justify-between glass !rounded-chip px-4 py-3">
                <div>
                  <div className="font-semibold">{formatStars(d.amount)}</div>
                  <div className="text-xs text-mute">{new Date(d.created_at).toLocaleString('ru-RU', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</div>
                </div>
                <div className={`text-sm ${d.status === 'paid' ? 'text-ok' : 'text-mute'}`}>{statusText[d.status]}</div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
