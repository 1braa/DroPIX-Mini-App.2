import { ApiError } from './errors';
import { computeRoll, pickByRoll, randomHex, sha256Hex } from '../lib/fair';

/** Моки на время, пока бэкенд не готов (VITE_MOCK=1). Формат совпадает с ТЗ бэкенда. Рандом здесь только для демо. */
const profile = {
  id: 1, username: 'demo', balance: 1500, bonus_balance: 100, status: 'active',
  age_confirmed: false, ref_code: 'demo123',
  bonuses: [{ id: 1, amount: 100, wager_required: 1000, wager_done: 300, expires_at: new Date(Date.now() + 6 * 864e5).toISOString() }],
};

type MItem = { id: number; title: string; value: number; rarity: 'common' | 'rare' | 'epic' | 'legendary'; type: 'gift' | 'nft' | 'stars'; emoji: string; weight: number };
const I = (id: number, title: string, value: number, rarity: MItem['rarity'], emoji: string, weight: number, type: MItem['type'] = 'gift'): MItem =>
  ({ id, title, value, rarity, type, emoji, weight });

const cases = [
  { id: 1, slug: 'free-daily', title: 'Ежедневный', price: 0, kind: 'free', active: true, emoji: '🎁', theme: '#3EE6D0',
    items: [I(1, '2 Stars', 2, 'common', '⭐', 5000, 'stars'), I(2, '5 Stars', 5, 'common', '⭐', 3000, 'stars'), I(3, 'Сердечко', 15, 'rare', '💖', 1500), I(4, 'Мишка', 40, 'epic', '🧸', 450), I(5, 'Кубок', 120, 'legendary', '🏆', 50)] },
  { id: 2, slug: 'starter', title: 'Стартовый', price: 50, kind: 'paid', active: true, emoji: '🧸', theme: '#FF6FB5',
    items: [I(11, '10 Stars', 10, 'common', '⭐', 3500, 'stars'), I(12, 'Сердечко', 15, 'common', '💖', 2500), I(13, 'Мишка', 40, 'common', '🧸', 2000), I(14, 'Кубок', 120, 'rare', '🏆', 1200), I(15, 'Ракета', 300, 'epic', '🚀', 650), I(16, 'Алмаз', 900, 'legendary', '💎', 150)] },
  { id: 3, slug: 'gold', title: 'Золотой', price: 250, kind: 'paid', active: true, emoji: '🏆', theme: '#FFC44D',
    items: [I(21, '50 Stars', 50, 'common', '⭐', 3000, 'stars'), I(22, 'Мишка', 40, 'common', '🧸', 2000), I(23, 'Кубок', 120, 'common', '🏆', 2200), I(24, 'Ракета', 300, 'rare', '🚀', 1500), I(25, 'Алмаз', 900, 'epic', '💎', 900), I(26, 'Корона', 2500, 'legendary', '👑', 120)] },
  { id: 4, slug: 'legend', title: 'Легенда', price: 1000, kind: 'paid', active: true, emoji: '👑', theme: '#B66BFF',
    items: [I(31, 'Ракета', 300, 'common', '🚀', 3000), I(32, 'Алмаз', 900, 'common', '💎', 3200), I(33, 'Алмаз', 900, 'rare', '💎', 1500), I(34, 'Корона', 2500, 'epic', '👑', 1000), I(35, 'Золотая корона', 9000, 'legendary', '🏅', 100)] },
];

const done = new Map<string, unknown>(); // идемпотентность по request_id, как на сервере
let openingId = 100;
type HEntry = { id: number; type: string; title: string; amount: number; created_at: string };
const history: HEntry[] = [];
let hId = 0;
function log(type: string, title: string, amount: number) {
  history.push({ id: ++hId, type, title, amount, created_at: new Date().toISOString() });
}

type MInv = { id: number; item: Omit<MItem, 'weight'>; sell_price: number; status: 'held' | 'withdraw_pending' | 'sold' | 'withdrawn' };
const inv = new Map<number, MInv>();
type MW = { id: number; inventory_id: number; status: string; reason_code: string | null; comment: string | null; recipient_tg_id: number | null; dispute_status: string | null; created_at: number; n: number };
const wds: MW[] = [];
let wdId = 0;

// Сиды: как на сервере. Текущий server_seed скрыт, раскрывается при смене.
type MSeed = { id: number; serverSeed: string; hash: string; revealed: boolean; nonce: number };
const seeds: MSeed[] = [];
let clientSeed = 'dropix';
async function currentSeed(): Promise<MSeed> {
  let cur = seeds[seeds.length - 1];
  if (!cur || cur.revealed) {
    const serverSeed = randomHex();
    cur = { id: seeds.length + 1, serverSeed, hash: await sha256Hex(serverSeed), revealed: false, nonce: 0 };
    seeds.push(cur);
  }
  return cur;
}
type MOpening = { opening_id: number; seedId: number; nonce: number; clientSeed: string; roll: number; item_id: number; total_weight: number; items: { id: number; title: string; weight: number }[] };
const openingsLog: MOpening[] = [];

async function pick(items: MItem[]) {
  const seed = await currentSeed();
  const total = items.reduce((a, b) => a + b.weight, 0);
  const n = ++seed.nonce;
  const roll = await computeRoll(seed.serverSeed, clientSeed, n, total);
  const it = pickByRoll(items, roll) ?? items[items.length - 1];
  return { it, roll, nonce: n, seed, total };
}

type Body = { request_id?: string; count?: number } | undefined;

async function open(caseId: number, body: Body, free = false) {
  const c = cases.find((x) => x.id === caseId);
  if (!c || !c.active) throw new ApiError('case_inactive');
  const rid = body?.request_id;
  if (!rid) throw new ApiError('validation_error');
  if (done.has(rid)) return done.get(rid); // повтор того же request_id возвращает прежний результат
  const count = free ? 1 : Math.trunc(body?.count ?? 1);
  if (count < 1 || count > 10) throw new ApiError('validation_error');
  const total = c.price * count;
  if (profile.balance < total) throw new ApiError('insufficient_balance');
  profile.balance -= total;
  const openings = [];
  for (let k = 0; k < count; k++) {
    const { it, roll, nonce: n, seed, total: tw } = await pick(c.items);
    let inventory_id: number | null = null;
    let sell_price: number | null = null;
    if (it.type === 'stars') profile.balance += it.value;
    else {
      inventory_id = ++openingId * 10; sell_price = Math.floor(it.value * 0.8);
      const { weight: _x, ...plain } = it;
      inv.set(inventory_id, { id: inventory_id, item: plain, sell_price, status: 'held' });
    }
    const { weight: _w, ...item } = it;
    const opening_id = ++openingId;
    openingsLog.push({ opening_id, seedId: seed.id, nonce: n, clientSeed, roll, item_id: it.id, total_weight: tw, items: c.items.map((x) => ({ id: x.id, title: x.title, weight: x.weight })) });
    log('open', `Кейс «${c.title}»`, it.type === 'stars' ? it.value - c.price : -c.price);
    openings.push({ opening_id, inventory_id, item, price_paid: c.price, sell_price, nonce: n, roll });
  }
  const res = { openings, balance: profile.balance, bonus_balance: profile.bonus_balance };
  done.set(rid, res);
  return res;
}

const deposits: { id: number; amount: number; status: 'paid'; created_at: string }[] = [];
let depositId = 0;
let depositedToday = 0;
const DAILY = 20000;

type MTask = { id: number; type: string; title: string; reward_text: string; progress: number; target: number; state: string; link: string | null };
const tasks: MTask[] = [
  { id: 1, type: 'daily_login', title: 'Заходите каждый день', reward_text: '10 ★ бонусом за день серии', progress: 3, target: 7, state: 'claimable', link: null },
  { id: 2, type: 'subscribe_channel', title: 'Подпишитесь на канал DroPix', reward_text: 'Бесплатный кейс', progress: 0, target: 1, state: 'available', link: 'https://t.me/telegram' },
  { id: 3, type: 'invite_n', title: 'Пригласите 3 друзей', reward_text: '100 ★ бонусом', progress: 1, target: 3, state: 'in_progress', link: null },
  { id: 4, type: 'first_deposit', title: 'Первое пополнение', reward_text: 'Бонус с отыгрышем', progress: 0, target: 1, state: 'available', link: null },
];
let subscribeTries = 0;

export async function mockRequest(method: string, path: string, body?: unknown): Promise<unknown> {
  await new Promise((r) => setTimeout(r, 300));
  if (path === '/auth/telegram') return { token: 'mock-token', profile };
  if (path === '/me') return profile;
  if (path === '/cases') return cases.map(({ items: _i, ...c }) => c);
  if (path === '/me/age-confirm' && method === 'POST') { profile.age_confirmed = true; return profile; }

  if (path === '/deposits/config') {
    return {
      min: 50, max: 5000, presets: [100, 250, 500, 1000, 2500],
      daily_remaining: DAILY - depositedToday, monthly_remaining: 100000,
      bonus: { percent: 5, wager_multiplier: 10, expires_days: 7 },
    };
  }
  if (path === '/deposits' && method === 'GET') return deposits.slice().reverse().slice(0, 10);
  if (path === '/deposits/stars' && method === 'POST') {
    const b = body as { request_id?: string; amount?: number; accept_bonus?: boolean } | undefined;
    if (!b?.request_id || !Number.isInteger(b.amount) || (b.amount as number) < 50 || (b.amount as number) > 5000) throw new ApiError('validation_error');
    if (done.has(b.request_id)) return done.get(b.request_id);
    if (depositedToday + (b.amount as number) > DAILY) throw new ApiError('limit_exceeded');
    const amount = b.amount as number;
    // Имитация webhook successful_payment: зачисляем сразу (на сервере это произойдёт после оплаты)
    depositedToday += amount;
    profile.balance += amount;
    if (b.accept_bonus) profile.bonus_balance += Math.floor((amount * 5) / 100);
    deposits.push({ id: ++depositId, amount, status: 'paid', created_at: new Date().toISOString() });
    log('deposit', 'Пополнение Stars', amount);
    if (b.accept_bonus) log('bonus', 'Бонус +5% за пополнение', Math.floor((amount * 5) / 100));
    const res = { deposit_id: depositId, invoice_url: 'mock://invoice' };
    done.set(b.request_id, res);
    return res;
  }

  if (path === '/tasks' && method === 'GET') return tasks;
  const tclaim = path.match(/^\/tasks\/(\d+)\/claim$/);
  if (tclaim && method === 'POST') {
    const t = tasks.find((x) => x.id === Number(tclaim[1]));
    if (!t || t.state === 'claimed' || t.state === 'in_progress') throw new ApiError('not_eligible');
    if (t.type === 'subscribe_channel' && ++subscribeTries < 2) throw new ApiError('not_eligible'); // первая проверка: «не подписан»
    if (t.type === 'daily_login') { t.progress += 1; profile.bonus_balance += 10; log('task', 'Награда за вход', 10); }
    t.state = 'claimed';
    return t;
  }
  if (path === '/referrals') {
    return { code: profile.ref_code, link: `https://t.me/dropix_bot/play?startapp=ref_${profile.ref_code}`, percent: 10, count: 2, earned: 30,
      friends: [{ label: 'Друг 1', status: 'deposited' }, { label: 'Друг 2', status: 'registered' }] };
  }

  if (path === '/history' && method === 'GET') return history.slice().reverse();

  if (path === '/fair/seed' && method === 'GET') { const sd = await currentSeed(); return { server_seed_hash: sd.hash, client_seed: clientSeed, nonce: sd.nonce }; }
  if (path === '/fair/client-seed' && method === 'POST') {
    const cs = (body as { client_seed?: string } | undefined)?.client_seed ?? '';
    if (cs.length < 1 || cs.length > 64) throw new ApiError('validation_error');
    clientSeed = cs;
    const sd = await currentSeed();
    return { server_seed_hash: sd.hash, client_seed: clientSeed, nonce: sd.nonce };
  }
  if (path === '/fair/rotate' && method === 'POST') {
    const old = await currentSeed();
    old.revealed = true;
    const fresh = await currentSeed();
    return { revealed: { server_seed: old.serverSeed, server_seed_hash: old.hash, client_seed: clientSeed, nonce_count: old.nonce }, current: { server_seed_hash: fresh.hash, client_seed: clientSeed, nonce: fresh.nonce } };
  }
  const fv = path.match(/^\/fair\/verify\?opening_id=(\d+)$/);
  if (fv && method === 'GET') {
    const o = openingsLog.find((x) => x.opening_id === Number(fv[1]));
    if (!o) throw new ApiError('not_eligible');
    const sd = seeds.find((x) => x.id === o.seedId);
    if (!sd?.revealed) throw new ApiError('not_eligible'); // сид ещё не раскрыт
    return { server_seed: sd.serverSeed, server_seed_hash: sd.hash, client_seed: o.clientSeed, nonce: o.nonce, total_weight: o.total_weight, items: o.items, roll: o.roll, item_id: o.item_id };
  }

  const detail = path.match(/^\/cases\/(\d+)$/);
  if (detail && method === 'GET') {
    const c = cases.find((x) => x.id === Number(detail[1]));
    if (!c) throw new ApiError('case_inactive');
    return c;
  }
  const op = path.match(/^\/cases\/(\d+)\/open$/);
  if (op && method === 'POST') return open(Number(op[1]), body as Body);
  if (path === '/cases/free/claim' && method === 'POST') return open(1, body as Body, true);

  const sell = path.match(/^\/inventory\/(\d+)\/sell$/);
  if (sell && method === 'POST') {
    const row = inv.get(Number(sell[1]));
    if (!row || row.status !== 'held') throw new ApiError('not_eligible');
    row.status = 'sold';
    profile.balance += row.sell_price;
    log('sell', `Продажа «${row.item.title}»`, row.sell_price);
    return { sold_for: row.sell_price, balance: profile.balance, bonus_balance: profile.bonus_balance };
  }

  if (path === '/inventory' && method === 'GET') {
    return [...inv.values()].filter((r) => r.status !== 'sold').reverse()
      .map((r) => ({ id: r.id, item: r.item, status: r.status, sell_price: r.sell_price, locked_wager_left: null }));
  }

  // Модерация в моке: статусы меняются по времени. 2-я заявка просит данные, 3-я отклоняется, остальные уходят.
  const progress = (w: MW) => {
    const age = Date.now() - w.created_at;
    const row = inv.get(w.inventory_id);
    if (w.status === 'pending_review' && age > 8000) {
      if (w.n % 3 === 2) { w.status = 'needs_info'; w.comment = 'Подтвердите, что получатель активен в Telegram.'; }
      else if (w.n % 3 === 0) { w.status = 'rejected'; w.reason_code = 'multi_account'; if (row) row.status = 'held'; }
      else w.status = 'approved';
    }
    if (w.status === 'approved' && age > 16000) { w.status = 'sent'; if (row) row.status = 'withdrawn'; }
  };
  const shape = (w: MW) => {
    const row = inv.get(w.inventory_id)!;
    return { id: w.id, inventory_id: w.inventory_id, item: row.item, status: w.status, reason_code: w.reason_code, comment: w.comment,
      recipient_tg_id: w.recipient_tg_id, dispute_status: w.dispute_status, created_at: new Date(w.created_at).toISOString() };
  };
  const active = () => wds.filter((w) => ['pending_review', 'needs_info', 'approved', 'failed'].includes(w.status)).length;

  if (path === '/withdrawals/eligibility') {
    const n = active();
    return { ok: n < 3, frozen: false, active_count: n, max_active: 3, cooldown_seconds_left: 0 };
  }
  if (path === '/withdrawals' && method === 'GET') { wds.forEach(progress); return wds.slice().reverse().map(shape); }

  const wd = path.match(/^\/inventory\/(\d+)\/withdraw$/);
  if (wd && method === 'POST') {
    const b = body as { request_id?: string; recipient_tg_id?: number | null } | undefined;
    if (!b?.request_id) throw new ApiError('validation_error');
    if (done.has(b.request_id)) return done.get(b.request_id);
    const row = inv.get(Number(wd[1]));
    if (!row || row.status !== 'held') throw new ApiError('not_eligible');
    if (active() >= 3) throw new ApiError('limit_exceeded');
    row.status = 'withdraw_pending';
    const w: MW = { id: ++wdId, inventory_id: row.id, status: 'pending_review', reason_code: null, comment: null,
      recipient_tg_id: b.recipient_tg_id ?? null, dispute_status: null, created_at: Date.now(), n: wdId };
    wds.push(w);
    const res = shape(w);
    done.set(b.request_id, res);
    return res;
  }
  const wact = path.match(/^\/withdrawals\/(\d+)\/(cancel|dispute)$/);
  if (wact && method === 'POST') {
    const w = wds.find((x) => x.id === Number(wact[1]));
    if (!w) throw new ApiError('not_eligible');
    progress(w);
    if (wact[2] === 'cancel') {
      if (w.status !== 'pending_review' && w.status !== 'needs_info') throw new ApiError('not_eligible');
      w.status = 'cancelled';
      const row = inv.get(w.inventory_id); if (row) row.status = 'held';
    } else {
      if (w.status !== 'rejected' || w.dispute_status) throw new ApiError('not_eligible');
      w.dispute_status = 'open';
    }
    return shape(w);
  }
  return {};
}
