import { useId } from 'react';

/** Логотип DroPix: капля (drop) из пикселей (pix). */
export function Logo({ size = 30 }: { size?: number }) {
  const id = useId();
  return (
    <span className="inline-flex items-center gap-1.5" aria-label="DroPix">
      <svg width={size} height={size * 1.1} viewBox="0 0 32 36" aria-hidden>
        <defs>
          <linearGradient id={id} x1="4" y1="2" x2="28" y2="34" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#3EE6D0" />
            <stop offset="1" stopColor="#7C5CFF" />
          </linearGradient>
        </defs>
        <path d="M16 2C16 2 4 15 4 23a12 12 0 0 0 24 0C28 15 16 2 16 2Z" fill={`url(#${id})`} />
        <rect x="10" y="19" width="5" height="5" rx="1" fill="#fff" opacity=".9" />
        <rect x="16" y="24" width="4" height="4" rx="1" fill="#fff" opacity=".55" />
        <rect x="18" y="16" width="3" height="3" rx="0.8" fill="#fff" opacity=".4" />
      </svg>
      <span className="text-[22px] font-extrabold leading-none tracking-tight">
        Dro<span className="bg-gradient-to-r from-drop to-action bg-clip-text text-transparent">Pix</span>
      </span>
    </span>
  );
}
