import { useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/shared/api/client';
import { ApiError, errorText, type ApiErrorCode } from '@/shared/api/errors';
import { EligibilitySchema, InventorySchema, WithdrawalSchema } from '@/shared/api/schemas';
import { Button } from '@/shared/ui/Button';
import { ItemArt } from '@/shared/ui/ItemArt';
import { formatStars } from '@/shared/lib/format';
import { newRequestId } from '@/shared/lib/requestId';
import { waitText } from '@/shared/lib/withdrawal';
import { haptic } from '@/shared/tg/sdk';

function Check({ ok, children }: { ok: boolean; children: React.ReactNode }) {
  return (
    <li className="flex items-start gap-2 text-sm">
      <span className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full text-xs font-bold ${ok ? 'bg-ok text-night' : 'bg-bad text-night'}`} aria-hidden>{ok ? '✓' : '!'}</span>
      <span className={ok ? 'text-ink' : 'text-bad'}>{children}</span>
    </li>
  );
}

export function Withdraw() {
  const { id } = useParams();
  const qc = useQueryClient();
  const inv = useQuery({ queryKey: ['inventory'], queryFn: () => api('GET', '/inventory', InventorySchema) });
  const elig = useQuery({ queryKey: ['eligibility'], queryFn: () => api('GET', '/withdrawals/eligibility', EligibilitySchema) });
  const [other, setOther] = useState(false);
  const [tgId, setTgId] = useState('');
  const [phase, setPhase] = useState<{ k: 'idle' | 'busy' | 'done' } | { k: 'error'; code: ApiErrorCode }>({ k: 'idle' });
  const rid = useRef<string | null>(null);

  const row = inv.data?.find((r) => r.id === Number(id));
  if (inv.isLoading || elig.isLoading) return <div className="glass h-64 animate-pulse" />;
  if (!row || !elig.data) return <div className="space-y-3 text-center"><p>Предмет не найден или недоступен для вывода.</p><Link to="/inventory" className="text-drop">В инвентарь</Link></div>;

  const e = elig.data;
  const locked = (row.locked_wager_left ?? 0) > 0;
  const tgValid = !other || /^\d{5,12}$/.test(tgId);
  const canSend = row.status === 'held' && !locked && e.ok && !e.frozen && tgValid;

  if (phase.k === 'done') {
    return (
      <div className="glass space-y-4 p-6 text-center">
        <div className="text-5xl" aria-hidden>✅</div>
        <h1 className="text-2xl font-extrabold">Заявка создана</h1>
        <p className="text-mute">Модератор проверит её в течение 24 часов, статус придёт в бот и появится в приложении. Пока заявка не решена, её можно отменить.</p>
        <Link to="/inventory?tab=requests" className="grid min-h-[48px] place-items-center rounded-chip bg-action font-semibold">Мои заявки</Link>
      </div>
    );
  }

  const send = async () => {
    const key = (rid.current ??= newRequestId());
    setPhase({ k: 'busy' });
    try {
      await api('POST', `/inventory/${row.id}/withdraw`, WithdrawalSchema, { request_id: key, recipient_tg_id: other ? Number(tgId) : null });
      rid.current = null;
      haptic.success();
      void qc.invalidateQueries({ queryKey: ['inventory'] });
      void qc.invalidateQueries({ queryKey: ['withdrawals'] });
      void qc.invalidateQueries({ queryKey: ['eligibility'] });
      setPhase({ k: 'done' });
    } catch (err) {
      const code: ApiErrorCode = err instanceof ApiError ? err.code : 'unknown';
      if (code !== 'network' && code !== 'timeout') rid.current = null;
      setPhase({ k: 'error', code });
    }
  };

  return (
    <div className="space-y-5">
      <Link to="/inventory" className="inline-block py-2 text-mute">← Инвентарь</Link>
      <h1 className="text-2xl font-extrabold">Вывод подарка</h1>

      <div className="glass flex items-center gap-4 p-4">
        <ItemArt item={row.item} size={72} />
        <div>
          <div className="text-lg font-bold">{row.item.title}</div>
          <div className="text-star">{formatStars(row.item.value)}</div>
        </div>
      </div>

      <section className="space-y-2">
        <h2 className="font-bold">Кому отправить</h2>
        <label className="glass flex min-h-[48px] items-center gap-3 px-4"><input type="radio" name="r" checked={!other} onChange={() => setOther(false)} className="accent-[#7C5CFF]" /> Мне</label>
        <label className="glass flex min-h-[48px] items-center gap-3 px-4"><input type="radio" name="r" checked={other} onChange={() => setOther(true)} className="accent-[#7C5CFF]" /> Другому человеку</label>
        {other && (
          <div>
            <input inputMode="numeric" value={tgId} onChange={(ev) => setTgId(ev.target.value.replace(/\D/g, ''))} placeholder="Telegram ID получателя"
              className="min-h-[48px] w-full rounded-chip border border-line bg-night/60 px-4" aria-label="Telegram ID получателя" />
            <p className="mt-1 text-xs text-mute">Получатель должен быть активен в Telegram и хотя бы раз написать боту.</p>
          </div>
        )}
      </section>

      <section className="glass space-y-2 p-4">
        <h2 className="font-bold">Проверка условий</h2>
        <ul className="space-y-2">
          <Check ok={!locked}>{locked ? `Нужно отыграть ещё ${formatStars(row.locked_wager_left ?? 0)}` : 'Отыгрыш бонуса выполнен'}</Check>
          <Check ok={e.active_count < e.max_active}>Активных заявок: {e.active_count} из {e.max_active}</Check>
          <Check ok={e.cooldown_seconds_left === 0}>{e.cooldown_seconds_left ? `Следующая заявка через ${waitText(e.cooldown_seconds_left)}` : 'Пауза между заявками прошла'}</Check>
          <Check ok={!e.frozen}>{e.frozen ? 'Вывод ограничен, напишите в поддержку' : 'Ограничений на аккаунте нет'}</Check>
        </ul>
      </section>

      <p className="text-sm text-mute">Подарок отправляется вручную после проверки модератором, срок решения до 24 часов. Предмет на время проверки зарезервирован за вами.</p>

      {phase.k === 'error' && <p className="rounded-chip bg-bad/10 p-3 text-center text-bad" role="alert">{errorText[phase.code]}</p>}
      <Button busy={phase.k === 'busy'} disabled={!canSend} onClick={() => void send()}>
        {phase.k === 'error' && (phase.code === 'network' || phase.code === 'timeout') ? 'Повторить' : 'Отправить заявку'}
      </Button>
    </div>
  );
}
