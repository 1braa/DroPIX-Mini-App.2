import { useState } from 'react';

/** Простая настройка на устройстве (например, быстрый режим). Если хранилище недоступно, живёт в памяти. */
export function useLocalFlag(key: string, initial = false): [boolean, (v: boolean) => void] {
  const [v, setV] = useState(() => {
    try { const s = localStorage.getItem(key); return s === null ? initial : s === '1'; } catch { return initial; }
  });
  const set = (n: boolean) => {
    setV(n);
    try { localStorage.setItem(key, n ? '1' : '0'); } catch { /* не критично */ }
  };
  return [v, set];
}

export const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
