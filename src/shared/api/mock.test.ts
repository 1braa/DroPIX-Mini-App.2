import { describe, expect, it } from 'vitest';
import { mockRequest } from './mock';

describe('mock open', () => {
  it('повтор с тем же request_id не списывает дважды', async () => {
    const a = (await mockRequest('POST', '/cases/2/open', { request_id: 'r1', count: 1 })) as { balance: number };
    const b = (await mockRequest('POST', '/cases/2/open', { request_id: 'r1', count: 1 })) as { balance: number };
    expect(b).toEqual(a);
  });
  it('не хватает баланса', async () => {
    await expect(mockRequest('POST', '/cases/4/open', { request_id: 'r2', count: 10 })).rejects.toMatchObject({ code: 'insufficient_balance' });
  });
});

describe('mock deposit', () => {
  it('сумма вне лимитов отклоняется, повтор request_id не зачисляет дважды', async () => {
    await expect(mockRequest('POST', '/deposits/stars', { request_id: 'd0', amount: 10 })).rejects.toMatchObject({ code: 'validation_error' });
    const a = await mockRequest('POST', '/deposits/stars', { request_id: 'd1', amount: 100 });
    const me1 = (await mockRequest('GET', '/me')) as { balance: number };
    const b = await mockRequest('POST', '/deposits/stars', { request_id: 'd1', amount: 100 });
    const me2 = (await mockRequest('GET', '/me')) as { balance: number };
    expect(b).toEqual(a);
    expect(me2.balance).toBe(me1.balance);
  });
});

describe('mock withdraw', () => {
  it('заявка резервирует предмет, отмена возвращает, повтор request_id не плодит заявки', async () => {
    let invId: number | null = null;
    for (let i = 0; i < 30 && invId === null; i++) {
      const r = (await mockRequest('POST', '/cases/free/claim', { request_id: `w${i}` })) as { openings: { inventory_id: number | null }[] };
      invId = r.openings[0].inventory_id;
    }
    expect(invId).not.toBeNull();
    const a = (await mockRequest('POST', `/inventory/${invId}/withdraw`, { request_id: 'wd1', recipient_tg_id: null })) as { id: number; status: string };
    const b = (await mockRequest('POST', `/inventory/${invId}/withdraw`, { request_id: 'wd1', recipient_tg_id: null })) as { id: number };
    expect(b.id).toBe(a.id);
    const list1 = (await mockRequest('GET', '/inventory')) as { id: number; status: string }[];
    expect(list1.find((x) => x.id === invId)?.status).toBe('withdraw_pending');
    await mockRequest('POST', `/withdrawals/${a.id}/cancel`, { request_id: 'c1' });
    const list2 = (await mockRequest('GET', '/inventory')) as { id: number; status: string }[];
    expect(list2.find((x) => x.id === invId)?.status).toBe('held');
  });
});

describe('mock fair', () => {
  it('открытие проверяется после раскрытия сида: хеш, roll и предмет сходятся', async () => {
    const { computeRoll, pickByRoll, sha256Hex } = await import('../lib/fair');
    const before = (await mockRequest('GET', '/fair/seed')) as { server_seed_hash: string };
    const r = (await mockRequest('POST', '/cases/free/claim', { request_id: 'f1' })) as { openings: { opening_id: number }[] };
    const id = r.openings[0].opening_id;
    await expect(mockRequest('GET', `/fair/verify?opening_id=${id}`)).rejects.toMatchObject({ code: 'not_eligible' }); // сид ещё скрыт
    await mockRequest('POST', '/fair/rotate', {});
    const d = (await mockRequest('GET', `/fair/verify?opening_id=${id}`)) as { server_seed: string; server_seed_hash: string; client_seed: string; nonce: number; total_weight: number; items: { id: number; weight: number }[]; roll: number; item_id: number };
    expect(d.server_seed_hash).toBe(before.server_seed_hash);
    expect(await sha256Hex(d.server_seed)).toBe(d.server_seed_hash);
    const roll = await computeRoll(d.server_seed, d.client_seed, d.nonce, d.total_weight);
    expect(roll).toBe(d.roll);
    expect(pickByRoll(d.items, roll)?.id).toBe(d.item_id);
  });
});
