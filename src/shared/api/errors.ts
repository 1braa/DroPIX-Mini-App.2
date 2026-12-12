export type ApiErrorCode =
  | 'insufficient_balance' | 'case_inactive' | 'rate_limited' | 'duplicate_request'
  | 'limit_exceeded' | 'account_frozen' | 'not_eligible' | 'validation_error'
  | 'unauthorized' | 'network' | 'timeout' | 'unknown';

export class ApiError extends Error {
  constructor(public code: ApiErrorCode, message?: string, public status?: number) {
    super(message ?? code);
  }
}

/** Тексты для игрока. Ошибки без извинений: что случилось и что делать. */
export const errorText: Record<ApiErrorCode, string> = {
  insufficient_balance: 'Не хватает Stars. Пополните баланс.',
  case_inactive: 'Этот кейс сейчас недоступен.',
  rate_limited: 'Слишком часто. Подождите несколько секунд.',
  duplicate_request: 'Запрос уже выполнен.',
  limit_exceeded: 'Достигнут лимит. Подробности в профиле.',
  account_frozen: 'Аккаунт заморожен. Напишите в поддержку.',
  not_eligible: 'Условие не выполнено.',
  validation_error: 'Проверьте введённые данные.',
  unauthorized: 'Нужно войти заново. Перезапустите приложение.',
  network: 'Нет связи. Проверьте интернет и повторите.',
  timeout: 'Сервер отвечает долго. Повторите попытку.',
  unknown: 'Что-то пошло не так. Повторите попытку.',
};
