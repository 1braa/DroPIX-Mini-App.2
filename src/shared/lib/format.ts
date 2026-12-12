/** Все суммы в приложении целые, 1 единица = 1 Star. Дробей и float нет. */
export function formatStars(amount: number): string {
  const n = Math.trunc(amount);
  const sign = n < 0 ? '−' : '';
  return `${sign}${Math.abs(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '\u00A0')}\u00A0★`;
}

/** Шансы: weight / Σweight в процентах, остаток округления отдаётся наибольшему. Сумма всегда 100. */
export function chancesPercent(weights: number[], decimals = 2): number[] {
  const total = weights.reduce((a, b) => a + b, 0);
  if (total <= 0) return weights.map(() => 0);
  const scale = 10 ** decimals;
  const raw = weights.map((w) => (w / total) * 100 * scale);
  const floored = raw.map(Math.floor);
  let rest = 100 * scale - floored.reduce((a, b) => a + b, 0);
  const order = raw.map((v, i) => ({ i, frac: v - Math.floor(v) })).sort((a, b) => b.frac - a.frac);
  for (const { i } of order) {
    if (rest <= 0) break;
    floored[i] += 1;
    rest -= 1;
  }
  return floored.map((v) => v / scale);
}

/** Число без значка: для пилюли баланса, где звезда рисуется иконкой. */
export function formatNum(amount: number): string {
  return Math.trunc(amount).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '\u00A0');
}
