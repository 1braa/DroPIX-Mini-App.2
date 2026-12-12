import { describe, expect, it } from 'vitest';
import { chancesPercent, formatStars } from './format';

describe('formatStars', () => {
  it('группирует разряды', () => expect(formatStars(1234567)).toBe('1\u00A0234\u00A0567\u00A0★'));
  it('отрицательные', () => expect(formatStars(-50)).toBe('−50\u00A0★'));
});

describe('chancesPercent', () => {
  it('сумма ровно 100', () => {
    const p = chancesPercent([1, 1, 1]);
    expect(Math.round(p.reduce((a, b) => a + b, 0) * 100) / 100).toBe(100);
  });
  it('пропорции', () => expect(chancesPercent([50, 50])).toEqual([50, 50]));
});
