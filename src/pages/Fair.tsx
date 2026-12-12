import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/shared/api/client';
import { ApiError, errorText } from '@/shared/api/errors';
import { RotateSchema, SeedStateSchema, VerifySchema } from '@/shared/api/schemas';
import { Button } from '@/shared/ui/Button';
import { Sheet } from '@/shared/ui/Sheet';
import { computeRoll, pickByRoll, sha256Hex } from '@/shared/lib/fair';
import { haptic } from '@/shared/tg/sdk';

type Check = { hashOk: boolean; localRoll: number; serverRoll: number; localTitle: string; serverTitle: string; rollOk: boolean; itemOk: boolean; data: typeof VerifySchema._type };

const mono = 'break-all rounded-chip bg-night/60 p-3 font-mono text-xs';

export function Fair() {
  const qc = useQueryClient();
  const [sp] = useSearchParams();
  const seed = useQuery({ queryKey: ['fair-seed'], queryFn: () => api('GET', '/fair/seed', SeedStateSchema) });
  const [clientSeed, setClientSeed] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [rotateOpen, setRotateOpen] = useState(false);
  const [rotating, setRotating] = useState(false);
  const [revealed, setRevealed] = useState<{ server_seed: string; server_seed_hash: string; nonce_count: number } | null>(null);
  const [openingId, setOpeningId] = useState(sp.get('opening') ?? '');
  const [checking, setChecking] = useState(false);
  const [check, setCheck] = useState<Check | null>(null);
  const [verr, setVerr] = useState<string | null>(null);

  const copy = async (t: string) => { try { await navigator.clipboard.writeText(t); haptic.light(); setMsg('Скопировано'); setTimeout(() => setMsg(null), 1500); } catch { /* нет доступа к буферу */ } };

  const saveClient = async () => {
    if (clientSeed === null) return;
    setSaving(true); setMsg(null);
    try {
      await api('POST', '/fair/client-seed', SeedStateSchema, { client_seed: clientSeed.trim() });
      await qc.invalidateQueries({ queryKey: ['fair-seed'] });
      setClientSeed(null); setMsg('Клиентский сид сохранён');
    } catch (e) { setMsg(errorText[e instanceof ApiError ? e.code : 'unknown']); }
    finally { setSaving(false); }
  };

  const rotate = async () => {
    setRotating(true);
    try {
      const r = await api('POST', '/fair/rotate', RotateSchema);
      setRevealed({ server_seed: r.revealed.server_seed, server_seed_hash: r.revealed.server_seed_hash, nonce_count: r.revealed.nonce_count });
      await qc.invalidateQueries({ queryKey: ['fair-seed'] });
      setRotateOpen(false);
      haptic.success();
    } catch (e) { setMsg(errorText[e instanceof ApiError ? e.code : 'unknown']); setRotateOpen(false); }
    finally { setRotating(false); }
  };

  /** Загружаем данные открытия с сервера и пересчитываем всё сами: хеш, roll и выпавший предмет. */
  const verify = async () => {
    setChecking(true); setVerr(null); setCheck(null);
    try {
      const d = await api('GET', `/fair/verify?opening_id=${encodeURIComponent(openingId.trim())}`, VerifySchema);
      const hashOk = (await sha256Hex(d.server_seed)) === d.server_seed_hash;
      const localRoll = await computeRoll(d.server_seed, d.client_seed, d.nonce, d.total_weight);
      const picked = pickByRoll(d.items, localRoll);
      const serverItem = d.items.find((i) => i.id === d.item_id);
      setCheck({ hashOk, localRoll, serverRoll: d.roll, localTitle: picked?.title ?? '—', serverTitle: serverItem?.title ?? '—', rollOk: localRoll === d.roll, itemOk: picked?.id === d.item_id, data: d });
    } catch (e) {
      const code = e instanceof ApiError ? e.code : 'unknown';
      setVerr(code === 'not_eligible' ? 'Открытие не найдено или его сид ещё не раскрыт. Смените сид выше, затем повторите проверку.' : errorText[code]);
    } finally { setChecking(false); }
  };

  const Row = ({ ok, children }: { ok: boolean; children: React.ReactNode }) => (
    <li className="flex items-start gap-2 text-sm">
      <span className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full text-xs font-bold ${ok ? 'bg-ok text-night' : 'bg-bad text-night'}`} aria-hidden>{ok ? '✓' : '✕'}</span>
      <span>{children}</span>
    </li>
  );

  return (
    <div className="space-y-5">
      <Link to="/profile" className="inline-block py-2 text-mute">← Профиль</Link>
      <h1 className="text-2xl font-extrabold">Честность</h1>
      <p className="text-mute">Исход открытия считает сервер по сиду, который зафиксирован до вас. Мы показываем его хеш заранее. После смены сида раскрывается сам сид, и вы можете пересчитать каждое открытие.</p>

      <section className="glass space-y-3 p-4">
        <h2 className="font-bold">Текущий сид</h2>
        {seed.isLoading && <div className="h-20 animate-pulse rounded-chip bg-white/10" />}
        {seed.data && (
          <>
            <div>
              <div className="mb-1 text-sm text-mute">Хеш серверного сида (SHA-256)</div>
              <div className={mono}>{seed.data.server_seed_hash}</div>
              <button className="mt-1 text-sm text-drop" onClick={() => void copy(seed.data.server_seed_hash)}>Копировать</button>
            </div>
            <div className="text-sm text-mute">Открытий на этом сиде: <b className="text-ink">{seed.data.nonce}</b></div>
            <div>
              <label htmlFor="cs" className="mb-1 block text-sm text-mute">Ваш клиентский сид</label>
              <div className="flex gap-2">
                <input id="cs" maxLength={64} value={clientSeed ?? seed.data.client_seed} onChange={(e) => setClientSeed(e.target.value)}
                  className="min-h-[48px] min-w-0 flex-1 rounded-chip border border-line bg-night/60 px-3 font-mono" />
                <Button className="!w-auto" busy={saving} disabled={clientSeed === null || clientSeed.trim() === '' || clientSeed === seed.data.client_seed} onClick={() => void saveClient()}>Сохранить</Button>
              </div>
            </div>
            <Button variant="quiet" onClick={() => setRotateOpen(true)}>Сменить сид и раскрыть прошлый</Button>
          </>
        )}
        {msg && <p className="text-sm text-star" role="status">{msg}</p>}
      </section>

      {revealed && (
        <section className="glass space-y-2 p-4">
          <h2 className="font-bold">Раскрытый сид</h2>
          <p className="text-sm text-mute">Открытий на нём: {revealed.nonce_count}. Сохраните сид: по нему проверяются все эти открытия.</p>
          <div className={mono}>{revealed.server_seed}</div>
          <button className="text-sm text-drop" onClick={() => void copy(revealed.server_seed)}>Копировать сид</button>
          <p className="text-xs text-mute">Хеш, который мы показывали раньше: {revealed.server_seed_hash.slice(0, 16)}…</p>
        </section>
      )}

      <section className="glass space-y-3 p-4">
        <h2 className="font-bold">Проверить открытие</h2>
        <p className="text-sm text-mute">Введите номер открытия. Приложение само пересчитает хеш, число и предмет и сравнит с ответом сервера.</p>
        <div className="flex gap-2">
          <input inputMode="numeric" aria-label="Номер открытия" placeholder="Номер открытия" value={openingId} onChange={(e) => setOpeningId(e.target.value.replace(/\D/g, ''))}
            className="min-h-[48px] min-w-0 flex-1 rounded-chip border border-line bg-night/60 px-3" />
          <Button className="!w-auto" busy={checking} disabled={!openingId} onClick={() => void verify()}>Проверить</Button>
        </div>
        {verr && <p className="text-sm text-bad" role="alert">{verr}</p>}
        {check && (
          <div className="space-y-3">
            <ul className="space-y-2">
              <Row ok={check.hashOk}>Хеш сида совпадает с тем, что был показан до открытия</Row>
              <Row ok={check.rollOk}>Число {check.localRoll} из {check.data.total_weight} пересчитано и совпало с сервером</Row>
              <Row ok={check.itemOk}>Выпал «{check.localTitle}»{check.itemOk ? '' : `, а сервер выдал «${check.serverTitle}»`}</Row>
            </ul>
            <details className="text-sm text-mute">
              <summary className="cursor-pointer py-1">Состав кейса на момент открытия</summary>
              <ul className="mt-2 space-y-1">
                {check.data.items.slice().sort((a, b) => a.id - b.id).map((i) => (<li key={i.id} className="flex justify-between"><span>{i.title}</span><span>вес {i.weight}</span></li>))}
              </ul>
            </details>
          </div>
        )}
      </section>

      <Sheet open={rotateOpen} onClose={() => !rotating && setRotateOpen(false)} title="Сменить сид?">
        <div className="space-y-3">
          <p className="text-mute">Текущий серверный сид раскроется, и новые открытия пойдут на новом сиде с новым хешем. Это безопасно и бесплатно.</p>
          <Button busy={rotating} onClick={() => void rotate()}>Сменить</Button>
          <Button variant="quiet" disabled={rotating} onClick={() => setRotateOpen(false)}>Отмена</Button>
        </div>
      </Sheet>
    </div>
  );
}
