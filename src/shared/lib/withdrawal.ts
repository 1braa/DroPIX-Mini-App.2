import type { WithdrawalStatus } from '@/shared/api/schemas';

/** Что видит игрок. Статус failed на сервере возвращает заявку в approved, поэтому показываем «задерживается». */
export const statusLabel: Record<WithdrawalStatus, string> = {
  pending_review: 'На проверке',
  needs_info: 'Нужны данные',
  approved: 'Одобрено',
  sent: 'Отправлено',
  rejected: 'Отклонено',
  failed: 'Отправка задерживается',
  cancelled: 'Отменено',
};
export const statusColor: Record<WithdrawalStatus, string> = {
  pending_review: 'text-star',
  needs_info: 'text-star',
  approved: 'text-rarity-rare',
  sent: 'text-ok',
  rejected: 'text-bad',
  failed: 'text-star',
  cancelled: 'text-mute',
};

export const reasonText: Record<string, string> = {
  wager_not_met: 'Не выполнен отыгрыш бонуса.',
  multi_account: 'Найдены связанные аккаунты.',
  bonus_abuse: 'Нарушены условия бонуса.',
  payment_dispute: 'Есть спорный платёж.',
  recipient_invalid: 'Получатель недоступен в Telegram.',
  kyc_required: 'Нужна проверка личности.',
  other: 'Причина указана модератором.',
};

export function waitText(seconds: number): string {
  if (seconds < 90) return `${Math.max(seconds, 1)} с`;
  const m = Math.ceil(seconds / 60);
  return m < 90 ? `${m} мин` : `${Math.ceil(m / 60)} ч`;
}
