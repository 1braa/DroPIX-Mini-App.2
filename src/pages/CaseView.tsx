import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/shared/api/client';
import { ApiError, errorText, type ApiErrorCode } from '@/shared/api/errors';
import { CaseDetailSchema, OpenResponseSchema, type OpenResponse } from '@/shared/api/schemas';
import { useAuth } from '@/features/auth/store';
import { Roulette } from '@/features/open-case/Roulette';
import { SafeRoulette } from '@/features/open-case/SafeRoulette';
import { Results } from '@/features/open-case/Results';
import { Button } from '@/shared/ui/Button';
import { ItemArt } from '@/shared/ui/ItemArt';
import { chancesPercent, formatStars } from '@/shared/lib/format';
import { newRequestId } from '@/shared/lib/requestId';
import { rarityColor, rarityOrder } from '@/shared/lib/rarity';
import { prefersReducedMotion, useLocalFlag } from '@/shared/lib/useLocalFlag';

type Phase =
  | { k: 'idle' }
  | { k: 'loading' }
  | { k: 'spin'; res: OpenResponse }
  | { k: 'result'; res: OpenResponse }
  | { k: 'error'; code: ApiErrorCode };

export function CaseView() {
  const { id } = useParams();
  const { data: c, isLoading, isError, refetch } = useQuery({
    queryKey: ['case', id],
    queryFn: () => api('GET', `/cases/${id}`, CaseDetailSchema),
    staleTime: 60_000,
  });
  const balance = useAuth((s) => s.profile?.balance ?? 0);
  const setBalance = useAuth((s) => s.setBalance);

  const [count, setCount] = useState(1);
  const [fastFlag, setFast] = useLocalFlag('dropix.fast');
  const fast = fastFlag || prefersReducedMotion();
  const [phase, setPhase] = useState<Phase>({ k: 'idle' });

  // request_id живёт, пока запрос не завершится определённым ответом. При сбое сети повтор идёт с тем же id.
  const ridRef = useRef<string | null>(null);
  // Баланс обновляем после анимации, чтобы не раскрыть исход раньше времени
  const pendingRes = useRef<OpenResponse | null>(null);

  const applyPending = () => {
    if (pendingRes.current) {
      setBalance(pendingRes.current.balance, pendingRes.current.bonus_balance);
      pendingRes.current = null;
    }
  };
  useEffect(() => applyPending, []); // eslint-disable-line react-hooks/exhaustive-deps

  const rows = useMemo(() => {
    if (!c) return [];
    const pct = chancesPercent(c.items.map((i) => i.weight));
    return c.items
      .map((item, i) => ({ item, pct: pct[i] }))
      .sort((a, b) => rarityOrder.indexOf(a.item.rarity) - rarityOrder.indexOf(b.item.rarity) || b.item.value - a.item.value);
  }, [c]);

  if (isLoading) return <div className="h-64 animate-pulse glass" />;
  if (isError || !c) {
    return (
      <div className="space-y-3 text-center">
        <p>Не удалось загрузить кейс.</p>
        <Button onClick={() => void refetch()}>Повторить</Button>
      </div>
    );
  }

  const isFree = c.kind === 'free';
  const qty = isFree ? 1 : count;
  const total = c.price * qty;
  const enough = balance >= total;
  const busy = phase.k === 'loading';

  const open = async () => {
    const rid = (ridRef.current ??= newRequestId());
    setPhase({ k: 'loading' });
    try {
      const res = await api(
        'POST',
        isFree ? '/cases/free/claim' : `/cases/${c.id}/open`,
        OpenResponseSchema,
        { request_id: rid, count: qty },
      );
      ridRef.current = null;
      pendingRes.current = res;
      if (fast || res.openings.length > 1) {
        applyPending();
        setPhase({ k: 'result', res });
      } else {
        setPhase({ k: 'spin', res });
      }
    } catch (e) {
      const code: ApiErrorCode = e instanceof ApiError ? e.code : 'unknown';
      if (code !== 'network' && code !== 'timeout') ridRef.current = null; // определённый отказ: новое намерение получит новый id
      setPhase({ k: 'error', code });
    }
  };

  const showResult = (res: OpenResponse) => { applyPending(); setPhase({ k: 'result', res }); };

  return (
    <div className="space-y-5">
      <header className="flex items-center justify-between">
        <Link to="/cases" className="py-2 text-mute">← Кейсы</Link>
      </header>

      <section className="text-center">
        <div className="mx-auto grid h-36 w-36 place-items-center text-[84px]" style={{ background: `radial-gradient(circle, ${c.theme ?? rarityColor.legendary}88 0%, transparent 68%)` }} aria-hidden>{c.emoji ?? '📦'}</div>
        <h1 className="mt-3 text-2xl font-extrabold">{c.title}</h1>
        <div className="text-star">{isFree ? 'Бесплатно раз в сутки' : formatStars(c.price)}</div>
      </section>

      {phase.k === 'spin' && (
        <SafeRoulette onFail={() => showResult(phase.res)}>
          <Roulette pool={c.items} winner={phase.res.openings[0].item} onDone={() => showResult(phase.res)} />
        </SafeRoulette>
      )}

      {phase.k === 'result' && (
        <>
          <Results res={phase.res} />
          <Button onClick={() => { setPhase({ k: 'idle' }); }}>{isFree ? 'Готово' : 'Открыть ещё'}</Button>
          <Link to="/inventory" className="block py-2 text-center font-semibold text-drop">Перейти в инвентарь ›</Link>
        </>
      )}

      {(phase.k === 'idle' || phase.k === 'loading' || phase.k === 'error') && (
        <section className="space-y-3">
          {!isFree && (
            <div className="flex items-center justify-between glass !rounded-chip p-2">
              <button className="h-11 w-11 rounded-chip bg-raised text-xl disabled:opacity-40" disabled={count <= 1 || busy} onClick={() => setCount(count - 1)} aria-label="Меньше">−</button>
              <div className="text-center">
                <div className="text-lg font-bold">{count} {count === 1 ? 'кейс' : count < 5 ? 'кейса' : 'кейсов'}</div>
                <div className="text-sm text-mute">до 10 за раз</div>
              </div>
              <button className="h-11 w-11 rounded-chip bg-raised text-xl disabled:opacity-40" disabled={count >= 10 || busy} onClick={() => setCount(count + 1)} aria-label="Больше">+</button>
            </div>
          )}

          {phase.k === 'error' && (
            <p className="rounded-chip bg-bad/10 p-3 text-center text-bad" role="alert">{errorText[phase.code]}</p>
          )}

          {enough || isFree ? (
            <Button busy={busy} onClick={() => void open()}>
              {phase.k === 'error' && (phase.code === 'network' || phase.code === 'timeout') ? 'Повторить' : isFree ? 'Забрать бесплатно' : `Открыть за ${formatStars(total)}`}
            </Button>
          ) : (
            <Link to="/deposit" className="grid min-h-[48px] place-items-center rounded-chip bg-star font-semibold text-night">
              Не хватает {formatStars(total - balance)}. Пополнить
            </Link>
          )}

          <label className="flex items-center justify-between glass !rounded-chip px-4 py-3">
            <span>Быстрое открытие без анимации</span>
            <input type="checkbox" className="h-5 w-5 accent-[#7C5CFF]" checked={fastFlag} onChange={(e) => setFast(e.target.checked)} />
          </label>
        </section>
      )}

      <section>
        <h2 className="mb-3 text-lg font-bold">Что внутри</h2>
        <ul className="space-y-2">
          {rows.map(({ item, pct }) => (
            <li key={item.id} className="flex items-center gap-3 glass p-3">
              <ItemArt item={item} size={48} />
              <div className="min-w-0 flex-1">
                <div className="truncate font-semibold">{item.title}</div>
                <div className="text-sm text-star">{formatStars(item.value)}</div>
              </div>
              <div className="text-right font-semibold" style={{ color: rarityColor[item.rarity] }}>{pct}%</div>
            </li>
          ))}
        </ul>
        <p className="mt-2 text-xs text-mute">Шансы считает сервер. Каждое открытие можно проверить в разделе <Link to="/fair" className="text-drop">«Честность»</Link>.</p>
      </section>
    </div>
  );
}
