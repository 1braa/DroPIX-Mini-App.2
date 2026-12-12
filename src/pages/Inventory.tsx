import { useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/shared/api/client';
import { ApiError, errorText } from '@/shared/api/errors';
import {
  InventorySchema, SellResponseSchema, WithdrawalSchema, WithdrawalsSchema,
  type InventoryItem, type Withdrawal,
} from '@/shared/api/schemas';
import { useAuth } from '@/features/auth/store';
import { Button } from '@/shared/ui/Button';
import { Sheet } from '@/shared/ui/Sheet';
import { ItemArt } from '@/shared/ui/ItemArt';
import { StatusBadge } from '@/shared/ui/StatusBadge';
import { formatStars } from '@/shared/lib/format';
import { newRequestId } from '@/shared/lib/requestId';
import { rarityColor, rarityLabel } from '@/shared/lib/rarity';
import { reasonText } from '@/shared/lib/withdrawal';
import { haptic, openTelegramLink } from '@/shared/tg/sdk';

const BOT = import.meta.env.VITE_BOT_USERNAME ?? 'dropix_bot';

export function Inventory() {
  const [sp, setSp] = useSearchParams();
  const tab = sp.get('tab') === 'requests' ? 'requests' : 'items';
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-extrabold">Инвентарь</h1>
      <div className="glass flex gap-1 !rounded-full p-1" role="tablist">
        {([['items', 'Предметы'], ['requests', 'Заявки на вывод']] as const).map(([k, l]) => (
          <button key={k} role="tab" aria-selected={tab === k} onClick={() => setSp(k === 'items' ? {} : { tab: k })}
            className={`min-h-[44px] flex-1 rounded-full text-sm font-semibold ${tab === k ? 'bg-action text-white' : 'text-mute'}`}>{l}</button>
        ))}
      </div>
      {tab === 'items' ? <Items /> : <Requests />}
    </div>
  );
}

function Items() {
  const nav = useNavigate();
  const qc = useQueryClient();
  const setBalance = useAuth((s) => s.setBalance);
  const { data, isLoading, isError, refetch } = useQuery({ queryKey: ['inventory'], queryFn: () => api('GET', '/inventory', InventorySchema) });
  const [sellItem, setSellItem] = useState<InventoryItem | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const rid = useRef('');

  const openSell = (it: InventoryItem) => { rid.current = newRequestId(); setErr(null); setSellItem(it); };
  const confirmSell = async () => {
    if (!sellItem) return;
    setBusy(true); setErr(null);
    try {
      const r = await api('POST', `/inventory/${sellItem.id}/sell`, SellResponseSchema, { request_id: rid.current });
      setBalance(r.balance, r.bonus_balance);
      haptic.success();
      setSellItem(null);
      void qc.invalidateQueries({ queryKey: ['inventory'] });
    } catch (e) {
      setErr(errorText[e instanceof ApiError ? e.code : 'unknown']);
    } finally { setBusy(false); }
  };

  if (isLoading) return <div className="glass h-40 animate-pulse" />;
  if (isError) return <button className="text-drop" onClick={() => void refetch()}>Не загрузилось. Повторить</button>;
  if (!data || data.length === 0) {
    return (
      <div className="glass p-8 text-center">
        <div className="text-5xl" aria-hidden>🎒</div>
        <p className="mt-2 text-mute">Здесь появятся выигранные предметы.</p>
        <Link to="/cases" className="mt-4 inline-block rounded-full bg-action px-5 py-3 font-bold">К кейсам</Link>
      </div>
    );
  }

  return (
    <>
      <ul className="space-y-2">
        {data.map((it) => {
          const locked = (it.locked_wager_left ?? 0) > 0;
          return (
            <li key={it.id} className="glass flex items-center gap-3 p-3">
              <ItemArt item={it.item} size={64} />
              <div className="min-w-0 flex-1">
                <div className="truncate font-bold">{it.item.title}</div>
                <div className="text-sm" style={{ color: rarityColor[it.item.rarity] }}>{rarityLabel[it.item.rarity]}</div>
                <div className="text-sm text-star">{formatStars(it.item.value)}</div>
                {locked && <div className="mt-1 text-xs text-mute">Отыграйте ещё {formatStars(it.locked_wager_left ?? 0)}, чтобы продать или вывести.</div>}
              </div>
              <div className="flex w-28 shrink-0 flex-col gap-2">
                {it.status === 'held' && (
                  <>
                    <Button className="!min-h-[40px] text-sm" disabled={locked} onClick={() => nav(`/withdraw/${it.id}`)}>Вывести</Button>
                    {it.sell_price !== null && <Button variant="quiet" className="!min-h-[40px] text-xs" disabled={locked} onClick={() => openSell(it)}>Продать {formatStars(it.sell_price)}</Button>}
                  </>
                )}
                {it.status === 'withdraw_pending' && <Link to="/inventory?tab=requests" className="rounded-full bg-white/10 py-2 text-center text-xs font-semibold text-star">На проверке</Link>}
                {it.status === 'withdrawn' && <span className="rounded-full bg-white/10 py-2 text-center text-xs font-semibold text-ok">Отправлено</span>}
              </div>
            </li>
          );
        })}
      </ul>

      <Sheet open={sellItem !== null} onClose={() => !busy && setSellItem(null)} title="Продать предмет?">
        {sellItem && (
          <div className="space-y-3">
            <p className="text-mute">«{sellItem.item.title}» будет продан за <b className="text-star">{formatStars(sellItem.sell_price ?? 0)}</b> на баланс. Стоимость предмета {formatStars(sellItem.item.value)}, выкуп ниже её. Отменить продажу нельзя.</p>
            {err && <p className="text-bad" role="alert">{err}</p>}
            <Button busy={busy} onClick={() => void confirmSell()}>Продать</Button>
            <Button variant="quiet" disabled={busy} onClick={() => setSellItem(null)}>Оставить</Button>
          </div>
        )}
      </Sheet>
    </>
  );
}

function Requests() {
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['withdrawals'], queryFn: () => api('GET', '/withdrawals', WithdrawalsSchema),
    refetchInterval: 15_000, // запасной опрос, основное приходит по withdrawal.updated
  });
  if (isLoading) return <div className="glass h-40 animate-pulse" />;
  if (isError) return <button className="text-drop" onClick={() => void refetch()}>Не загрузилось. Повторить</button>;
  if (!data || data.length === 0) return <div className="glass p-8 text-center text-mute">Заявок на вывод пока нет.</div>;
  return <ul className="space-y-3">{data.map((w) => <RequestCard key={w.id} w={w} />)}</ul>;
}

function RequestCard({ w }: { w: Withdrawal }) {
  const qc = useQueryClient();
  const [sheet, setSheet] = useState<'cancel' | 'dispute' | null>(null);
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const rid = useRef('');

  const act = async (kind: 'cancel' | 'dispute') => {
    setBusy(true); setErr(null);
    try {
      await api('POST', `/withdrawals/${w.id}/${kind}`, WithdrawalSchema, { request_id: rid.current, ...(kind === 'dispute' ? { comment: comment.trim() } : {}) });
      setSheet(null); setComment('');
      void qc.invalidateQueries({ queryKey: ['withdrawals'] });
      void qc.invalidateQueries({ queryKey: ['inventory'] });
    } catch (e) {
      setErr(errorText[e instanceof ApiError ? e.code : 'unknown']);
    } finally { setBusy(false); }
  };
  const openSheet = (k: 'cancel' | 'dispute') => { rid.current = newRequestId(); setErr(null); setSheet(k); };

  return (
    <li className="glass space-y-3 p-3">
      <div className="flex items-center gap-3">
        <ItemArt item={w.item} size={52} />
        <div className="min-w-0 flex-1">
          <div className="truncate font-bold">{w.item.title}</div>
          <div className="text-xs text-mute">{new Date(w.created_at).toLocaleString('ru-RU', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</div>
        </div>
        <StatusBadge status={w.status} />
      </div>

      {w.status === 'pending_review' && <p className="text-sm text-mute">Модератор проверит заявку в течение 24 часов.</p>}
      {w.status === 'approved' && <p className="text-sm text-mute">Заявка одобрена, подарок отправят вручную.</p>}
      {w.status === 'failed' && <p className="text-sm text-mute">Отправка задерживается, мы повторим попытку.</p>}
      {w.status === 'sent' && <p className="text-sm text-ok">Подарок отправлен. Проверьте Telegram.</p>}
      {w.status === 'needs_info' && (
        <div className="space-y-2">
          <p className="text-sm">{w.comment ?? 'Модератор запросил данные.'}</p>
          <Button variant="quiet" className="!min-h-[44px] text-sm" onClick={() => openTelegramLink(`https://t.me/${BOT}`)}>Ответить в боте</Button>
        </div>
      )}
      {w.status === 'rejected' && (
        <div className="space-y-2">
          <p className="text-sm text-bad">{reasonText[w.reason_code ?? 'other'] ?? reasonText.other}{w.reason_code === 'other' && w.comment ? ` ${w.comment}` : ''}</p>
          <p className="text-sm text-mute">Предмет вернулся в инвентарь.</p>
          {w.dispute_status === 'open' && <p className="text-sm text-star">Спор на рассмотрении.</p>}
          {w.dispute_status === 'declined' && <p className="text-sm text-mute">Спор рассмотрен, решение осталось прежним.</p>}
          {w.dispute_status === null && <Button variant="quiet" className="!min-h-[44px] text-sm" onClick={() => openSheet('dispute')}>Оспорить</Button>}
        </div>
      )}
      {(w.status === 'pending_review' || w.status === 'needs_info') && (
        <button className="text-sm text-mute underline" onClick={() => openSheet('cancel')}>Отменить заявку</button>
      )}

      <Sheet open={sheet === 'cancel'} onClose={() => !busy && setSheet(null)} title="Отменить заявку?">
        <div className="space-y-3">
          <p className="text-mute">Предмет «{w.item.title}» вернётся в инвентарь.</p>
          {err && <p className="text-bad" role="alert">{err}</p>}
          <Button busy={busy} onClick={() => void act('cancel')}>Отменить заявку</Button>
          <Button variant="quiet" disabled={busy} onClick={() => setSheet(null)}>Не отменять</Button>
        </div>
      </Sheet>
      <Sheet open={sheet === 'dispute'} onClose={() => !busy && setSheet(null)} title="Оспорить отказ">
        <div className="space-y-3">
          <label htmlFor={`d${w.id}`} className="text-sm text-mute">Что нужно учесть? Спор рассмотрит старший модератор.</label>
          <textarea id={`d${w.id}`} value={comment} maxLength={500} onChange={(e) => setComment(e.target.value)} rows={4}
            className="w-full rounded-chip border border-line bg-night/60 p-3" />
          {err && <p className="text-bad" role="alert">{err}</p>}
          <Button busy={busy} disabled={comment.trim().length < 5} onClick={() => void act('dispute')}>Отправить</Button>
        </div>
      </Sheet>
    </li>
  );
}
