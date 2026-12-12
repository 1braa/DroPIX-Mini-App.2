import type { ButtonHTMLAttributes } from 'react';
import { haptic } from '@/shared/tg/sdk';

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'quiet';
  busy?: boolean;
};

/** Во время запроса (busy) кнопка заблокирована: защита от двойного клика по денежным действиям. */
export function Button({ variant = 'primary', busy, disabled, className = '', onClick, children, ...rest }: Props) {
  const base = 'min-h-[48px] w-full rounded-chip px-5 font-semibold transition active:scale-[0.98] disabled:opacity-50 disabled:active:scale-100';
  const look = variant === 'primary' ? 'bg-action text-white' : 'bg-raised text-ink border border-line';
  return (
    <button
      {...rest}
      disabled={disabled || busy}
      className={`${base} ${look} ${className}`}
      onClick={(e) => { haptic.light(); onClick?.(e); }}
    >
      {busy ? 'Подождите…' : children}
    </button>
  );
}
