import { NavLink } from 'react-router-dom';
import type { ReactNode } from 'react';

const ic = (d: ReactNode) => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>{d}</svg>
);
const tabs = [
  { to: '/', label: 'Главная', icon: ic(<path d="M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1v-9z" />) },
  { to: '/cases', label: 'Кейсы', icon: ic(<><path d="M3 8l9-5 9 5v8l-9 5-9-5V8z" /><path d="M3 8l9 5 9-5M12 13v8" /></>) },
  { to: '/tasks', label: 'Задания', icon: ic(<><path d="M9 6h11M9 12h11M9 18h11" /><path d="M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2" /></>) },
  { to: '/bonuses', label: 'Бонусы', icon: ic(<><rect x="3" y="8" width="18" height="5" rx="1" /><path d="M12 8v13M5 13v7h14v-7M12 8c-2-4-6-3-5 0 .5 1.5 5 0 5 0zM12 8c2-4 6-3 5 0-.5 1.5-5 0-5 0z" /></>) },
];

/** Плавающая плашка навигации. Активная вкладка подсвечена пилюлей. */
export function BottomNav() {
  return (
    <nav className="pointer-events-none fixed inset-x-0 bottom-0 z-40 px-4 pb-[calc(var(--safe-bottom)+10px)]" aria-label="Основная навигация">
      <ul className="glass-strong pointer-events-auto mx-auto flex max-w-md gap-1 !rounded-full bg-night/80 p-1.5 shadow-[0_8px_30px_rgba(0,0,0,.5)]">
        {tabs.map((t) => (
          <li key={t.to} className="flex-1">
            <NavLink to={t.to} end={t.to === '/'}
              className={({ isActive }) => `flex min-h-[48px] flex-col items-center justify-center rounded-full text-[11px] font-semibold transition ${isActive ? 'bg-action/90 text-white shadow-[0_0_18px_rgba(124,92,255,.55)]' : 'text-mute'}`}>
              {t.icon}
              <span>{t.label}</span>
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
