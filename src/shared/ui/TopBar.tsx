import { Link } from 'react-router-dom';
import { useAuth } from '@/features/auth/store';
import { formatNum } from '@/shared/lib/format';
import { Logo } from './Logo';
import { StarIcon } from './StarIcon';

export function TopBar() {
  const p = useAuth((s) => s.profile);
  const initial = (p?.username ?? '?').slice(0, 1).toUpperCase();
  return (
    <header className="sticky top-0 z-30 -mx-4 bg-night/60 px-4 pb-2 pt-[calc(var(--safe-top)+8px)] backdrop-blur-lg">
      <div className="flex items-center gap-2">
        <Link to="/" aria-label="На главную" className="mr-auto"><Logo /></Link>
        <Link to="/deposit" className="glass flex min-h-[40px] items-center gap-1.5 !rounded-full px-3" aria-label="Баланс">
          <StarIcon />
          <span className="font-bold tabular-nums">{formatNum(p?.balance ?? 0)}</span>
        </Link>
        <Link to="/deposit" className="grid min-h-[40px] place-items-center rounded-full bg-action px-4 text-sm font-bold shadow-[0_0_20px_rgba(124,92,255,.5)]">
          Пополнить
        </Link>
        <Link to="/profile" aria-label="Профиль" className="grid h-10 w-10 place-items-center rounded-full bg-gradient-to-br from-drop to-action font-bold text-night">
          {initial}
        </Link>
      </div>
    </header>
  );
}
