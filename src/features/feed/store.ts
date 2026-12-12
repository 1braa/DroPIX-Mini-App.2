import { create } from 'zustand';
import type { FeedDrop } from '@/shared/api/schemas';

/** Лента LIVE строится только из реальных событий feed.drop. Последние 20. */
export const useFeed = create<{ items: FeedDrop[]; push: (d: FeedDrop) => void }>((set) => ({
  items: [],
  push: (d) => set((s) => ({ items: [d, ...s.items.filter((x) => x.id !== d.id)].slice(0, 20) })),
}));
