import type { Item } from '@/shared/api/schemas';

export const rarityColor: Record<Item['rarity'], string> = {
  common: '#8F8BB5',
  rare: '#4FA3FF',
  epic: '#B66BFF',
  legendary: '#F5B544',
};
export const rarityLabel: Record<Item['rarity'], string> = {
  common: 'Обычный',
  rare: 'Редкий',
  epic: 'Эпический',
  legendary: 'Легендарный',
};
export const rarityOrder: Item['rarity'][] = ['legendary', 'epic', 'rare', 'common'];
