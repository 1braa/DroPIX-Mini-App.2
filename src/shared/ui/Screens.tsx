import { errorText, type ApiErrorCode } from '@/shared/api/errors';
import { Button } from './Button';

export function Splash() {
  return <div className="grid h-full place-items-center text-mute">Загрузка…</div>;
}

export function NotInTelegram() {
  return (
    <div className="grid h-full place-items-center p-8 text-center">
      <div>
        <h1 className="text-2xl font-bold">Откройте в Telegram</h1>
        <p className="mt-2 text-mute">DroPix работает только как Mini App внутри Telegram.</p>
      </div>
    </div>
  );
}

export function ErrorScreen({ code, onRetry }: { code?: string; onRetry: () => void }) {
  const text = errorText[(code as ApiErrorCode) ?? 'unknown'] ?? errorText.unknown;
  return (
    <div className="grid h-full place-items-center p-8 text-center">
      <div className="w-full max-w-xs">
        <p className="mb-4 text-lg">{text}</p>
        <Button onClick={onRetry}>Повторить</Button>
      </div>
    </div>
  );
}

export function AgeGate({ onConfirm, busy }: { onConfirm: () => void; busy: boolean }) {
  return (
    <div className="grid h-full place-items-center p-6">
      <div className="w-full max-w-sm glass p-6">
        <h1 className="text-2xl font-bold">Вам есть 18 лет?</h1>
        <p className="mt-2 text-mute">
          Игра с призами доступна только совершеннолетним. Условия бонусов и вывода вы увидите до первого пополнения.
        </p>
        <div className="mt-6 grid gap-3">
          <Button busy={busy} onClick={onConfirm}>Мне есть 18</Button>
        </div>
      </div>
    </div>
  );
}
