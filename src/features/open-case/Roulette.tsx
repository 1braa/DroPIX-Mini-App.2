import { useEffect, useMemo, useRef } from 'react';
import { animate, useMotionValue, motion } from 'framer-motion';
import type { CaseItem, Item } from '@/shared/api/schemas';
import { ItemArt } from '@/shared/ui/ItemArt';
import { haptic } from '@/shared/tg/sdk';

const CARD = 92;
const GAP = 8;
const STEP = CARD + GAP;
const TOTAL = 45;
const WIN_INDEX = 36;

type Props = { pool: CaseItem[]; winner: Item; fast?: boolean; onDone: () => void };

/**
 * Рулетка. Победитель уже известен от сервера (winner): анимация только подстраивается под него.
 * Лента случайна для красоты и на результат не влияет.
 */
export function Roulette({ pool, winner, onDone }: Props) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const x = useMotionValue(0);
  const finished = useRef(false);
  const stopRef = useRef<() => void>(() => {});
  const targetRef = useRef(0);

  const strip = useMemo(() => {
    const arr: Item[] = Array.from({ length: TOTAL }, () => pool[Math.floor(Math.random() * pool.length)]);
    arr[WIN_INDEX] = winner;
    return arr;
  }, [pool, winner]);

  const finish = () => {
    if (finished.current) return;
    finished.current = true;
    if (winner.rarity === 'legendary') haptic.heavy();
    else if (winner.rarity === 'epic' || winner.rarity === 'rare') haptic.medium();
    else haptic.light();
    onDone();
  };

  useEffect(() => {
    const w = wrapRef.current?.offsetWidth ?? 360;
    const jitter = (Math.random() - 0.5) * CARD * 0.6; // приземляемся не ровно в центр карточки
    const target = -(WIN_INDEX * STEP + CARD / 2 - w / 2 + jitter);
    targetRef.current = target;

    let lastIdx = -1;
    let lastTick = 0;
    const unsub = x.on('change', (v) => {
      const idx = Math.round((-v + w / 2 - CARD / 2) / STEP);
      const now = performance.now();
      if (idx !== lastIdx && now - lastTick > 70) { haptic.light(); lastTick = now; }
      lastIdx = idx;
    });

    const controls = animate(x, target, { duration: 5.2, ease: [0.12, 0.7, 0.12, 1], onComplete: finish });
    stopRef.current = () => { controls.stop(); x.set(target); finish(); };
    return () => { controls.stop(); unsub(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div>
      <div ref={wrapRef} className="relative overflow-hidden rounded-card bg-night py-3" aria-live="polite" aria-label="Открываем кейс">
        <motion.div className="flex will-change-transform" style={{ x, gap: GAP }}>
          {strip.map((it, i) => (<ItemArt key={i} item={it} size={CARD} />))}
        </motion.div>
        <div className="pointer-events-none absolute inset-y-0 left-1/2 w-[3px] -translate-x-1/2 bg-star" />
        <div className="pointer-events-none absolute inset-y-0 left-0 w-10 bg-gradient-to-r from-night to-transparent" />
        <div className="pointer-events-none absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-night to-transparent" />
      </div>
      <button className="mt-3 w-full py-2 text-sm text-mute" onClick={() => stopRef.current()}>Пропустить</button>
    </div>
  );
}
