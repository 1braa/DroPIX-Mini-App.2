import { createHmac, createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { computeRoll, pickByRoll, sha256Hex } from './fair';

describe('provably fair', () => {
  it('sha256 совпадает с node', async () => {
    expect(await sha256Hex('seed')).toBe(createHash('sha256').update('seed').digest('hex'));
  });
  it('roll совпадает с эталонной реализацией (HMAC, 6 байт big-endian)', async () => {
    const h = createHmac('sha256', 'server').update('client:7').digest();
    const r = h.readUIntBE(0, 6);
    expect(await computeRoll('server', 'client', 7, 10000)).toBe(r % 10000);
  });
  it('выбор предмета по отрезкам', () => {
    const items = [{ id: 2, weight: 30 }, { id: 1, weight: 70 }]; // порядок по id: 1 (0..69), 2 (70..99)
    expect(pickByRoll(items, 0)?.id).toBe(1);
    expect(pickByRoll(items, 69)?.id).toBe(1);
    expect(pickByRoll(items, 70)?.id).toBe(2);
    expect(pickByRoll(items, 99)?.id).toBe(2);
  });
});
