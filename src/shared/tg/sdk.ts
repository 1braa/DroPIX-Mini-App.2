import { init, retrieveRawInitData, retrieveLaunchParams } from '@telegram-apps/sdk';

const MOCK = import.meta.env.VITE_MOCK === '1';

type TgWebApp = {
  ready?: () => void;
  expand?: () => void;
  disableVerticalSwipes?: () => void;
  initData?: string;
  HapticFeedback?: { impactOccurred: (s: 'light' | 'medium' | 'heavy') => void; notificationOccurred: (s: 'success' | 'error' | 'warning') => void };
  openInvoice?: (url: string, cb: (status: 'paid' | 'cancelled' | 'failed' | 'pending') => void) => void;
  openTelegramLink?: (url: string) => void;
};
const webApp = (): TgWebApp | undefined => (window as unknown as { Telegram?: { WebApp?: TgWebApp } }).Telegram?.WebApp;

export function isInTelegram(): boolean {
  return Boolean(webApp()?.initData) || MOCK;
}

export function initTelegram(): void {
  try {
    init();
  } catch {
    /* вне Telegram: работаем в режиме мока или показываем заглушку */
  }
  const wa = webApp();
  wa?.ready?.();
  wa?.expand?.();
  wa?.disableVerticalSwipes?.();
}

/** Строка initData для POST /auth/telegram. Хранить её нигде не нужно и логировать нельзя. */
export function getInitData(): string {
  if (MOCK) return 'mock';
  try {
    return retrieveRawInitData() ?? webApp()?.initData ?? '';
  } catch {
    return webApp()?.initData ?? '';
  }
}

/** Реферальный код из t.me/<bot>?startapp=ref_<code>. */
export function getStartParam(): string | undefined {
  try {
    const p = retrieveLaunchParams().startParam as string | undefined;
    return p?.startsWith('ref_') ? p.slice(4) : undefined;
  } catch {
    return undefined;
  }
}

export const haptic = {
  light: () => webApp()?.HapticFeedback?.impactOccurred('light'),
  medium: () => webApp()?.HapticFeedback?.impactOccurred('medium'),
  heavy: () => webApp()?.HapticFeedback?.impactOccurred('heavy'),
  success: () => webApp()?.HapticFeedback?.notificationOccurred('success'),
  error: () => webApp()?.HapticFeedback?.notificationOccurred('error'),
};

export function openInvoice(url: string): Promise<'paid' | 'cancelled' | 'failed' | 'pending'> {
  return new Promise((resolve) => {
    if (MOCK) return void setTimeout(() => resolve('paid'), 800);
    const wa = webApp();
    if (!wa?.openInvoice) return resolve('failed');
    wa.openInvoice(url, resolve);
  });
}

export function openTelegramLink(url: string): void {
  webApp()?.openTelegramLink?.(url);
}
