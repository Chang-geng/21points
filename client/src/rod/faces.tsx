import { useId, type CSSProperties, type ReactElement } from 'react';
import type { RodId, RodSeries } from '@card21/shared';
import { ROD_BY_ID } from '@card21/shared';

/* ---------------- 系列牌框 ---------------- */

export const ROD_FRAME: Record<RodSeries, CSSProperties> = {
  origin: {
    background: 'linear-gradient(160deg, #1a1030 0%, #0e1230 45%, #241245 100%)',
    border: '2px solid #b8912a',
    boxShadow:
      'inset 0 0 0 2px rgba(24,10,40,0.9), inset 0 0 22px rgba(140,90,220,0.45), 0 0 14px rgba(140,90,220,0.35), 0 0 0 1px rgba(212,175,55,0.5)',
  },
  steam: {
    background: 'linear-gradient(160deg, #3a2a14 0%, #241708 50%, #4a3318 100%)',
    border: '2px solid #c9a24b',
    boxShadow:
      'inset 0 0 0 2px rgba(60,40,12,0.9), inset 0 0 20px rgba(201,162,75,0.28), 0 0 12px rgba(201,162,75,0.3)',
  },
  arcana: {
    background: 'linear-gradient(160deg, #0c1c3a 0%, #0a1430 55%, #10254a 100%)',
    border: '2px solid #d4af37',
    boxShadow:
      'inset 0 0 0 2px rgba(8,18,40,0.9), inset 0 0 18px rgba(212,175,55,0.22), 0 0 12px rgba(212,175,55,0.28)',
  },
};

export const ROD_FRAME_TEXT: Record<RodSeries, string> = {
  origin: 'text-[#e8d9ff]',
  steam: 'text-[#f4dfae]',
  arcana: 'text-[#f4e2a8]',
};

/* ---------------- 18 张中心图腾 ---------------- */

interface TotemProps {
  className?: string;
}

function useGid(): string {
  return useId().replace(/[^a-zA-Z0-9]/g, '');
}

function Moon({ x, y, r, fill = '#eaf2ff' }: { x: number; y: number; r: number; fill?: string }) {
  return <path d={`M${x} ${y - r}a${r} ${r} 0 1 0 ${r * 0.6} ${r * 1.6}a${r * 0.86} ${r * 0.86} 0 1 1 ${-r * 0.6} ${-r * 1.6}z`} fill={fill} />;
}

function Star({ x, y, s, fill = '#f5d76e' }: { x: number; y: number; s: number; fill?: string }) {
  return (
    <path
      d={`M${x} ${y - s}l${s * 0.28} ${s * 0.85}h${s * 0.9}l-${s * 0.72} ${s * 0.52}l${s * 0.28} ${s * 0.85}l-${s * 0.74} ${-s * 0.54}l-${s * 0.74} ${s * 0.54}l${s * 0.28} ${-s * 0.85}l-${s * 0.72} ${-s * 0.52}h${s * 0.9}z`}
      fill={fill}
    />
  );
}

function T1Lighthouse() {
  const g = useGid();
  return (
    <svg viewBox="0 0 64 64" className="w-full h-full">
      <defs>
        <linearGradient id={g} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#aecbff" />
          <stop offset="1" stopColor="#23365e" />
        </linearGradient>
      </defs>
      <Moon x={46} y={12} r={8} />
      <rect x="26" y="20" width="12" height="30" rx="2" fill={`url(#${g})`} />
      <rect x="24" y="18" width="16" height="5" rx="1" fill="#1c2c52" />
      <rect x="25" y="46" width="14" height="4" fill="#8a6d1f" />
      <path d="M28 52h8l3 8h-14z" fill="#8a6d1f" />
      <circle cx="32" cy="24" r="2.4" fill="#fff7d6" />
      <path d="M32 24l2-6M30 25l-2.5-5" stroke="#ffe9a8" strokeWidth="1.4" strokeLinecap="round" />
      <path d="M6 56q8-4 16 0t16 0t16 0" stroke="#5f8fd0" strokeWidth="1.6" fill="none" opacity="0.7" />
      <path d="M6 60q8-3 16 0t16 0t16 0" stroke="#4a6fae" strokeWidth="1.2" fill="none" opacity="0.5" />
    </svg>
  );
}

function T2MatchGirl() {
  const g = useGid();
  return (
    <svg viewBox="0 0 64 64" className="w-full h-full">
      <defs>
        <radialGradient id={g} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#fff3b0" />
          <stop offset="0.5" stopColor="#ffb84d" />
          <stop offset="1" stopColor="#d95b0d" />
        </radialGradient>
      </defs>
      <rect x="28" y="20" width="5" height="34" rx="2" fill="#8a5a2b" />
      <ellipse cx="30.5" cy="16" rx="7" ry="10" fill={`url(#${g})`} />
      <path d="M30.5 8l2 5h-4z" fill="#ffe08a" />
      <Star x={16} y={16} s={3} fill="#eaf2ff" />
      <Star x={46} y={22} s={2.4} fill="#eaf2ff" />
      <Star x={20} y={40} s={2.2} fill="#eaf2ff" />
      <Star x={44} y={48} s={2.6} fill="#eaf2ff" />
      <circle cx="30.5" cy="30" r="1.4" fill="#fff" opacity="0.9" />
    </svg>
  );
}

function T3Engine() {
  const g = useGid();
  return (
    <svg viewBox="0 0 64 64" className="w-full h-full">
      <defs>
        <linearGradient id={g} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#e8c078" />
          <stop offset="1" stopColor="#8a5a1f" />
        </linearGradient>
      </defs>
      <rect x="14" y="28" width="36" height="26" rx="5" fill={`url(#${g})`} stroke="#5c3a12" />
      <rect x="20" y="34" width="24" height="14" rx="2" fill="#3a240c" />
      <circle cx="32" cy="41" r="5" fill="#f4e6c3" stroke="#5c3a12" />
      <path d="M32 41l3.5-2.5" stroke="#a32222" strokeWidth="1.6" strokeLinecap="round" />
      <rect x="26" y="20" width="12" height="8" rx="2" fill="#5c3a12" />
      <path d="M32 20v-6" stroke="#5c3a12" strokeWidth="3" />
      <g fill="none" stroke="#d8dde8" strokeWidth="2.4" strokeLinecap="round" opacity="0.85">
        <path d="M24 20q-3-4-6-2" />
        <path d="M40 20q3-4 6-2" />
        <path d="M30 20q0-4 2-5" />
      </g>
    </svg>
  );
}

function T4Lake() {
  const g = useGid();
  return (
    <svg viewBox="0 0 64 64" className="w-full h-full">
      <defs>
        <linearGradient id={g} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#bfe0e8" />
          <stop offset="1" stopColor="#2a5060" />
        </linearGradient>
      </defs>
      <rect x="4" y="10" width="56" height="22" rx="6" fill={`url(#${g})`} opacity="0.9" />
      <path d="M8 24q8-3 16 0t16 0t16 0" stroke="#eaf6f8" strokeWidth="1.2" fill="none" opacity="0.7" />
      <ellipse cx="32" cy="17" rx="7" ry="3.4" fill="none" stroke="#123a4a" strokeWidth="1.6" />
      <circle cx="32" cy="17" r="2.2" fill="#0e2c3a" />
      <path d="M32 17v-2" stroke="#0e2c3a" strokeWidth="1" />
      <path d="M12 38q10-4 20 0t20 0" stroke="#4a7d90" strokeWidth="1.4" fill="none" opacity="0.8" />
      <ellipse cx="32" cy="52" rx="7" ry="2.4" fill="none" stroke="#3a6476" strokeWidth="1.2" opacity="0.7" />
    </svg>
  );
}

function T5SilverMoon() {
  const g = useGid();
  return (
    <svg viewBox="0 0 64 64" className="w-full h-full">
      <defs>
        <linearGradient id={g} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="1" stopColor="#9fb4d8" />
        </linearGradient>
      </defs>
      <circle cx="32" cy="32" r="26" fill="none" stroke="#8fa8d8" strokeWidth="1" strokeDasharray="2 3" />
      <circle cx="32" cy="32" r="20" fill="none" stroke="#c7d4ee" strokeWidth="0.7" opacity="0.6" />
      <path d="M40 12a20 20 0 1 0 0 40a16 16 0 0 1 0-40z" fill={`url(#${g})`} />
      <Star x={46} y={46} s={4} />
      <path d="M10 46q10 3 20 0" stroke="#c7d4ee" strokeWidth="1.2" fill="none" />
      <path d="M8 52q12 3 24 0" stroke="#9fb4d8" strokeWidth="1" fill="none" />
    </svg>
  );
}

function T6SkullCaptain() {
  return (
    <svg viewBox="0 0 64 64" className="w-full h-full">
      <path d="M16 24h32l-4 8h-24z" fill="#2a2114" />
      <path d="M20 24l12 14l12-14" fill="#1a1308" />
      <rect x="18" y="22" width="28" height="4" rx="2" fill="#3a2c14" />
      <ellipse cx="32" cy="38" rx="13" ry="12" fill="#f0d9a8" stroke="#8a6d1f" />
      <circle cx="26" cy="37" r="4" fill="#1a1308" />
      <circle cx="38" cy="37" r="4" fill="#1a1308" />
      <path d="M27 46h10" stroke="#8a6d1f" strokeWidth="1.6" />
      <path d="M29 45v3h2v-3M33 45v3h2v-3" stroke="#8a6d1f" strokeWidth="1.4" />
      <path d="M32 24l-2.5-4M32 24l2.5-4" stroke="#8a6d1f" strokeWidth="1.2" />
      <g stroke="#b8912a" strokeWidth="2" strokeLinecap="round">
        <path d="M10 52l8-8M10 44l8 0" />
        <path d="M54 52l-8-8M54 44l-8 0" />
      </g>
    </svg>
  );
}

function T7MoonDance() {
  const g = useGid();
  return (
    <svg viewBox="0 0 64 64" className="w-full h-full">
      <defs>
        <radialGradient id={g} cx="0.5" cy="0.6" r="0.5">
          <stop offset="0" stopColor="#ffe9a8" />
          <stop offset="1" stopColor="#e0701a" />
        </radialGradient>
      </defs>
      <Moon x={48} y={16} r={10} />
      <path d="M26 58l-6-14l10 4z" fill={`url(#${g})`} />
      <path d="M32 54l-8-10l12-1z" fill="#ff9a3c" />
      <circle cx="22" cy="46" r="1.4" fill="#fff3b0" />
      <circle cx="26" cy="50" r="1" fill="#fff3b0" />
      <path d="M8 52q12-6 24 0" stroke="#8fa8d8" strokeWidth="1" fill="none" strokeDasharray="2 3" />
      <Star x={14} y={26} s={3} />
      <Star x={24} y={14} s={2.4} />
      <Star x={38} y={44} s={2.2} />
    </svg>
  );
}

function T8Balance() {
  return (
    <svg viewBox="0 0 64 64" className="w-full h-full">
      <circle cx="32" cy="32" r="24" fill="none" stroke="#7a5cd8" strokeWidth="0.8" opacity="0.6" />
      <path d="M14 18h36" stroke="#b8912a" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M32 18v10" stroke="#b8912a" strokeWidth="1.6" />
      <circle cx="32" cy="17" r="2" fill="#f5d76e" />
      <path d="M14 40l18-6l18 6" fill="none" stroke="#b8912a" strokeWidth="1.6" />
      <path d="M32 40v-4" stroke="#b8912a" strokeWidth="1.4" />
      <g>
        <path d="M14 40l-6 8h12z" fill="#f0d98c" stroke="#8a6d1f" />
        <path d="M50 40l-6 8h12z" fill="#f0d98c" stroke="#8a6d1f" />
        <circle cx="14" cy="46" r="2" fill="#ffe9a8" />
        <circle cx="50" cy="46" r="2" fill="#ffe9a8" />
        <circle cx="18" cy="50" r="4" fill="#f0b428" />
        <circle cx="46" cy="50" r="3.2" fill="#9fb4d8" />
      </g>
    </svg>
  );
}

function T9Bishop() {
  return (
    <svg viewBox="0 0 64 64" className="w-full h-full">
      <path d="M18 26c0-10 6-14 14-14s14 4 14 14c0 8-4 14-6 18h-16c-2-4-6-10-6-18z" fill="#241a30" />
      <path d="M20 22c0-8 5-12 12-12s12 4 12 12c0 6-4 11-5 14h-14c-1-3-5-8-5-14z" fill="#1a1024" />
      <path d="M14 26l6 8l-2 12h-8z" fill="#2a1a34" />
      <path d="M50 26l-6 8l2 12h8z" fill="#2a1a34" />
      <circle cx="24" cy="34" r="2.4" fill="#ff5a4a" />
      <circle cx="40" cy="34" r="2.4" fill="#ff5a4a" />
      <rect x="22" y="46" width="20" height="10" rx="3" fill="#b8912a" stroke="#5c3a12" />
      <rect x="26" y="48" width="12" height="6" rx="2" fill="#ffe9a8" />
      <path d="M8 58h48" stroke="#8a6d1f" strokeWidth="2" />
      <path d="M8 58q6-3 12 0t12 0t12 0t12 0" fill="none" stroke="#5c3a12" strokeWidth="1.6" />
    </svg>
  );
}

function T10Substitute() {
  return (
    <svg viewBox="0 0 64 64" className="w-full h-full">
      <path d="M16 22c0-8 6-13 16-13s16 5 16 13c0 9-7 13-9 17H25c-2-4-9-8-9-17z" fill="#f0e6d0" stroke="#8a6d1f" />
      <path d="M20 24c0-6 5-11 12-11s12 5 12 11c0 7-5 10-7 13H27c-2-3-7-6-7-13z" fill="#d9c9a8" />
      <circle cx="26" cy="26" r="2" fill="#3a2c10" />
      <circle cx="38" cy="26" r="2" fill="#3a2c10" />
      <path d="M26 34q6 4 12 0" stroke="#8a6d1f" strokeWidth="1.4" fill="none" />
      <circle cx="32" cy="54" r="10" fill="#a32222" stroke="#6a140e" />
      <circle cx="32" cy="54" r="6" fill="#c0392b" />
      <path d="M32 51c-2 1-2 4 0 6c2-2 2-5 0-6z" fill="#fff3d0" />
      <path d="M24 60h16" stroke="#6a140e" strokeWidth="1.6" />
    </svg>
  );
}

function T11DarkEclipse() {
  const g = useGid();
  return (
    <svg viewBox="0 0 64 64" className="w-full h-full">
      <defs>
        <radialGradient id={g} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#0a0a12" />
          <stop offset="0.7" stopColor="#0a0a12" />
          <stop offset="1" stopColor="#3a2a5c" />
        </radialGradient>
      </defs>
      <circle cx="32" cy="32" r="24" fill="#0a0a12" stroke="#6a4a9a" strokeWidth="1.4" />
      <circle cx="32" cy="32" r="20" fill={`url(#${g})`} />
      <g stroke="#8a5cd0" strokeWidth="1" fill="none" opacity="0.7">
        <path d="M32 4v12M32 48v12M4 32h12M48 32h12" />
        <path d="M12 12l8 8M44 44l8 8M52 12l-8 8M20 44l-8 8" />
      </g>
      <path d="M20 40q10-8 22-4t6 8" stroke="#4a2a6a" strokeWidth="1.4" fill="none" opacity="0.8" />
    </svg>
  );
}

function T12Spinner() {
  return (
    <svg viewBox="0 0 64 64" className="w-full h-full">
      <path d="M10 30h44l-4 30H14z" fill="#2a2438" stroke="#8a6d1f" />
      <circle cx="32" cy="28" r="8" fill="#f0e6d0" stroke="#8a6d1f" />
      <path d="M32 28l4-4" stroke="#a32222" strokeWidth="1.6" strokeLinecap="round" />
      <rect x="29" y="20" width="6" height="8" rx="2" fill="#b8912a" />
      <path d="M32 20v-5" stroke="#8a6d1f" strokeWidth="1.6" />
      <ellipse cx="32" cy="44" rx="7" ry="3" fill="#ffd98c" opacity="0.8" />
      <path d="M12 50q8 6 16 0" stroke="#ffd98c" strokeWidth="1.2" fill="none" />
      <path d="M36 50q8 6 16 0" stroke="#ffd98c" strokeWidth="1.2" fill="none" />
      <Star x={14} y={20} s={2.4} />
      <Star x={50} y={20} s={2.4} />
    </svg>
  );
}

function T13Champion() {
  const g = useGid();
  return (
    <svg viewBox="0 0 64 64" className="w-full h-full">
      <defs>
        <radialGradient id={g} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#fff3d0" />
          <stop offset="1" stopColor="#c9972e" />
        </radialGradient>
      </defs>
      <path d="M16 30q8-10 16-10t16 10q-2 6-8 8l6 18H18l6-18q-6-2-8-8z" fill={`url(#${g})`} stroke="#8a6d1f" />
      <path d="M24 24q4-6 8-6t8 6" fill="none" stroke="#8a6d1f" strokeWidth="1.2" />
      <circle cx="32" cy="26" r="4.4" fill="none" stroke="#5c3a12" strokeWidth="1.6" />
      <circle cx="32" cy="26" r="1.8" fill="#3a240c" />
      <rect x="26" y="42" width="12" height="10" rx="3" fill="#3a240c" />
      <circle cx="32" cy="47" r="3" fill="#ffd98c" stroke="#5c3a12" />
      <Star x={16} y={40} s={3} />
      <Star x={48} y={40} s={3} />
    </svg>
  );
}

function T14Bard() {
  return (
    <svg viewBox="0 0 64 64" className="w-full h-full">
      <path d="M14 14c8 0 12 16 12 30c0-6 4-8 8-8l10 18c-8-2-16 0-22 6c2-12-4-24-8-32z" fill="#f5d76e" stroke="#8a6d1f" />
      <path d="M16 16c6 0 10 12 10 24" stroke="#8a6d1f" strokeWidth="1.2" fill="none" />
      <g stroke="#f5d76e" strokeWidth="1" fill="none" opacity="0.9">
        <path d="M34 16l14 10M34 16l-6 6" strokeLinecap="round" />
      </g>
      <g fill="#f5d76e">
        <circle cx="36" cy="20" r="1.4" />
        <circle cx="44" cy="26" r="1.2" />
        <circle cx="30" cy="30" r="1.2" />
        <circle cx="50" cy="34" r="1" />
      </g>
      <path d="M8 56q10-4 20 0t20 0" stroke="#8fa8d8" strokeWidth="1" fill="none" strokeDasharray="2 3" />
    </svg>
  );
}

function T15Wind() {
  return (
    <svg viewBox="0 0 64 64" className="w-full h-full">
      <circle cx="32" cy="36" r="22" fill="none" stroke="#b8912a" strokeWidth="1.4" />
      <path d="M32 14l3 18l-3 22l-3-22z" fill="#f0d9a8" stroke="#8a6d1f" />
      <path d="M32 14l3 18h-6z" fill="#ffe9c4" />
      <path d="M32 20l10 8l-6-8M32 24l-8 6l6-6" stroke="#8a6d1f" strokeWidth="1" fill="none" />
      <g stroke="#b8912a" strokeWidth="1.6" strokeLinecap="round">
        <path d="M32 8v6M56 36h-8M8 36h6" />
        <path d="M48 20l-6 4M16 48l6-4" />
      </g>
      <Star x={49} y={22} s={3} />
      <path d="M10 58q11-5 22 0t22 0" stroke="#5f8fd0" strokeWidth="1.4" fill="none" />
    </svg>
  );
}

function T16BlueShip() {
  const g = useGid();
  return (
    <svg viewBox="0 0 64 64" className="w-full h-full">
      <defs>
        <linearGradient id={g} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#5f9fe8" />
          <stop offset="1" stopColor="#1c4a9a" />
        </linearGradient>
      </defs>
      <path d="M8 40q10 6 24 6t24-6l-6 16H14z" fill={`url(#${g})`} stroke="#123a6a" />
      <path d="M24 40l6-18l10 18z" fill="#2c5aa8" stroke="#123a6a" />
      <rect x="30" y="20" width="6" height="24" rx="2" fill="#0e2c5c" />
      <path d="M36 26l10 2v6l-10 2z" fill="#e8f0fa" opacity="0.9" />
      <path d="M8 48q12 5 24 0t24 0" stroke="#cfe0f5" strokeWidth="2" fill="none" />
      <path d="M12 54q10 4 20 0t20 0" stroke="#8fb8e8" strokeWidth="1.6" fill="none" />
    </svg>
  );
}

function T17RedShip() {
  const g = useGid();
  return (
    <svg viewBox="0 0 64 64" className="w-full h-full">
      <defs>
        <linearGradient id={g} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#c0433a" />
          <stop offset="1" stopColor="#6a1a16" />
        </linearGradient>
      </defs>
      <path d="M10 40q10 6 22 6t22-6l-5 16H15z" fill={`url(#${g})`} stroke="#4a0e0a" />
      <rect x="22" y="30" width="22" height="12" rx="2" fill="#8a2620" stroke="#4a0e0a" />
      <rect x="28" y="18" width="8" height="14" rx="2" fill="#4a0e0a" />
      <path d="M30 22q-4-6-2-10" stroke="#8a4a3a" strokeWidth="1.6" fill="none" />
      <path d="M36 20q5-5 8-3" stroke="#8a4a3a" strokeWidth="1.6" fill="none" />
      <g fill="#6a3a2e" opacity="0.8">
        <circle cx="30" cy="18" r="2.4" />
        <circle cx="36" cy="16" r="2" />
        <circle cx="40" cy="14" r="1.6" />
      </g>
      <path d="M8 50q12 5 24 0t24 0" stroke="#e8a8a0" strokeWidth="1.6" fill="none" />
    </svg>
  );
}

function T18Caduceus() {
  const g = useGid();
  return (
    <svg viewBox="0 0 64 64" className="w-full h-full">
      <defs>
        <linearGradient id={g} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#e8eef2" />
          <stop offset="1" stopColor="#b8912a" />
        </linearGradient>
      </defs>
      <rect x="30" y="8" width="4" height="48" rx="2" fill="#d4af37" />
      <circle cx="32" cy="10" r="3" fill="none" stroke="#d4af37" strokeWidth="1.6" />
      <circle cx="32" cy="56" r="3" fill="none" stroke="#d4af37" strokeWidth="1.6" />
      <g fill="none" stroke={g} strokeWidth="0">
        <path d="M20 30c6-10 18-10 24 0" stroke="#6fb06f" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M44 30c-6-10-18-10-24 0" stroke="#6fb06f" strokeWidth="2.4" strokeLinecap="round" />
      </g>
      <circle cx="20" cy="30" r="2.4" fill="#9fd8a0" />
      <circle cx="44" cy="30" r="2.4" fill="#9fd8a0" />
      <path d="M16 40h8M40 40h8" stroke="#a32222" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M28 40h8M28 40v-4M36 40v-4" stroke="#a32222" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

/* ---------------- 牌组 2 中心图腾 ---------------- */

function T21Revolver() {
  const g = useGid();
  return (
    <svg viewBox="0 0 64 64" className="w-full h-full">
      <defs>
        <linearGradient id={g} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f0d9a8" />
          <stop offset="1" stopColor="#8a5a1f" />
        </linearGradient>
      </defs>
      <rect x="20" y="27" width="32" height="10" rx="2" fill={`url(#${g})`} stroke="#5c3a12" />
      <circle cx="22" cy="32" r="8" fill="#d4af37" stroke="#5c3a12" strokeWidth="1.4" />
      <circle cx="22" cy="32" r="3" fill="#3a240c" />
      <g fill="#8a6d1f" stroke="#5c3a12" strokeWidth="0.5">
        <circle cx="22" cy="19" r="2" />
        <circle cx="22" cy="45" r="2" />
        <circle cx="11" cy="25" r="2" />
        <circle cx="11" cy="39" r="2" />
        <circle cx="33" cy="32" r="2" />
      </g>
      <rect x="46" y="31" width="12" height="4" rx="2" fill="#d4af37" />
      <path d="M56 30v6h5v-6z" fill="#5c3a12" />
    </svg>
  );
}

function T22Florist() {
  return (
    <svg viewBox="0 0 64 64" className="w-full h-full">
      <path d="M32 40c0 10-8 16-14 16-7 0-8-12-3-17 4 2 7 6 7 11 3-6 7-9 12-9 8 0 12 8 12 16-9-2-14-8-14-17z" fill="#c0392b" />
      <path d="M18 40c-4-6-4-12 2-15 4 4 3 9 0 14" fill="#7f2a1e" />
      <path d="M32 56c0-4 3-8 8-8s8 4 8 8c-5 2-11 2-16 0z" fill="#2e7d4f" />
      <g stroke="#d8dde8" strokeWidth="2" fill="none" strokeLinecap="round">
        <path d="M44 18l-6 16M50 20l-7 12" />
      </g>
      <circle cx="42" cy="15" r="2.4" fill="none" stroke="#d8dde8" strokeWidth="1.4" />
      <path d="M10 56q8 2 16 0" stroke="#d8dde8" strokeWidth="1.2" fill="none" />
    </svg>
  );
}

function T23Station() {
  const g = useGid();
  return (
    <svg viewBox="0 0 64 64" className="w-full h-full">
      <defs>
        <linearGradient id={g} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#cfe8f0" />
          <stop offset="1" stopColor="#4a6a8a" />
        </linearGradient>
      </defs>
      <path d="M14 30q6-14 18-14t18 14" fill={`url(#${g})`} stroke="#1c3a52" />
      <path d="M32 16v14M20 24q4 2 8 0M36 24q6 2 12 0" stroke="#1c3a52" strokeWidth="1.2" fill="none" />
      <circle cx="32" cy="36" r="7" fill="#f0e6d0" stroke="#8a6d1f" />
      <path d="M32 36l3-4" stroke="#a32222" strokeWidth="1.6" strokeLinecap="round" />
      <g stroke="#cfe0ea" strokeWidth="2.4" fill="none" opacity="0.7">
        <path d="M22 48q4-4 8 0t8 0" />
        <path d="M36 52q3-3 6-1" />
      </g>
      <path d="M8 58h48" stroke="#3a2c14" strokeWidth="2.4" />
    </svg>
  );
}

function T24Vineyard() {
  return (
    <svg viewBox="0 0 64 64" className="w-full h-full">
      <path d="M32 22h14l-2 20a10 10 0 0 1-20 0l2-20z" fill="#d4af37" stroke="#8a6d1f" />
      <path d="M32 22c-4-6 4-10 6-2M32 22c4-4 10 0 8 6" stroke="#2e7d4f" strokeWidth="1.4" fill="none" />
      <g fill="#5a3a8a">
        <circle cx="26" cy="34" r="2.4" />
        <circle cx="34" cy="36" r="2.4" />
        <circle cx="30" cy="42" r="2.2" />
        <circle cx="38" cy="44" r="2.2" />
        <circle cx="27" cy="48" r="2" />
      </g>
      <path d="M32 22c-1-4 1-6 0-10M32 22c1-4-1-6 0-10" stroke="#2e7d4f" strokeWidth="1.2" fill="none" />
      <path d="M8 56q12 2 24 0t24 0" stroke="#8fa8d8" strokeWidth="1" fill="none" strokeDasharray="2 3" />
    </svg>
  );
}

function T25Death() {
  const g = useGid();
  return (
    <svg viewBox="0 0 64 64" className="w-full h-full">
      <defs>
        <linearGradient id={g} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f0e6d0" />
          <stop offset="1" stopColor="#8a6d1f" />
        </linearGradient>
      </defs>
      <rect x="24" y="16" width="16" height="32" rx="2" fill="none" stroke="#8a6d1f" strokeWidth="2" />
      <path d="M24 16h16M24 48h16" stroke="#8a6d1f" strokeWidth="2" />
      <path d="M26 26l12 12M38 26l-12 12" stroke="#8a6d1f" strokeWidth="1.2" opacity="0.6" />
      <path d="M32 16l8-4M32 48l8 4" stroke="#d8dde8" strokeWidth="1.4" fill="none" />
      <circle cx="32" cy="32" r="2.4" fill="#c9b98a" />
      <path d="M18 56q3-6 6-6M46 56q-3-6-6-6" stroke="#d8dde8" strokeWidth="1.2" fill="none" />
      <g stroke="#e8eef2" strokeWidth="1.6" strokeLinecap="round" fill="none">
        <path d="M18 54l3 3M21 54l-3 3" />
      </g>
      <path d="M32 60v-6M32 10v-4" stroke="#8a6d1f" strokeWidth="1" opacity="0.5" />
    </svg>
  );
}

function T26Sleeping() {
  return (
    <svg viewBox="0 0 64 64" className="w-full h-full">
      <path d="M20 26c0-8 5-13 12-13s12 5 12 13l-2 4H22z" fill="#d4af37" stroke="#8a6d1f" />
      <path d="M22 26l2 4M42 26l-2 4" stroke="#8a6d1f" strokeWidth="1" fill="none" />
      <g stroke="#2e7d4f" strokeWidth="1.4" fill="none">
        <path d="M20 40q-6 6-4 14M44 40q6 6 4 14" />
        <path d="M32 34v6" />
      </g>
      <g fill="#c0392b">
        <circle cx="16" cy="30" r="2.4" />
        <circle cx="48" cy="30" r="2.4" />
        <circle cx="20" cy="46" r="2" />
        <circle cx="44" cy="46" r="2" />
      </g>
      <path d="M32 14v-4M32 14l6-4M32 14l-6-4" stroke="#d8dde8" strokeWidth="1.4" fill="none" />
      <circle cx="32" cy="10" r="1.6" fill="#d8dde8" />
    </svg>
  );
}

function T27Headless() {
  const g = useGid();
  return (
    <svg viewBox="0 0 64 64" className="w-full h-full">
      <defs>
        <radialGradient id={g} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#ffd98c" />
          <stop offset="1" stopColor="#e0701a" />
        </radialGradient>
      </defs>
      <circle cx="46" cy="20" r="9" fill={`url(#${g})`} stroke="#8a5a1f" />
      <path d="M46 13v-4M46 13l5-3M46 13l-5-3" stroke="#8a5a1f" strokeWidth="1.2" fill="none" />
      <path d="M40 20h12" stroke="#8a5a1f" strokeWidth="1" />
      <path d="M22 20l10-6 16 10c0 10-8 16-16 16-9 0-16-6-16-16z" fill="#1c1c24" stroke="#3a2c14" />
      <path d="M22 20c-4 0-6 3-6 6 4 0 6-2 6-6z" fill="#2a2438" />
      <g stroke="#e0701a" strokeWidth="1.2" fill="none" opacity="0.9">
        <path d="M30 22l-2 4M34 22l-2 4" />
      </g>
      <path d="M8 56h48" stroke="#3a2c14" strokeWidth="2" />
      <path d="M16 56l4-8h8l4 8M32 56l4-8h8l4 8" stroke="#5c3a12" strokeWidth="1.2" fill="none" />
    </svg>
  );
}

function T28Tavern() {
  return (
    <svg viewBox="0 0 64 64" className="w-full h-full">
      <path d="M22 26h20l-2 18H24z" fill="none" stroke="#d8dde8" strokeWidth="1.6" />
      <path d="M24 24h16l2-6H22z" fill="#e8a020" stroke="#8a5a1f" />
      <path d="M24 24h-2l-3-4M38 24h2l3-4" stroke="#d8dde8" strokeWidth="1" fill="none" />
      <g fill="#e8c078" opacity="0.9">
        <circle cx="27" cy="24" r="1.6" />
        <circle cx="32" cy="24" r="1.6" />
        <circle cx="37" cy="24" r="1.6" />
      </g>
      <rect x="26" y="30" width="8" height="8" rx="1.6" fill="#eaf2ff" stroke="#8a6d1f" />
      <g fill="#8a6d1f">
        <circle cx="28" cy="32" r="1" />
        <circle cx="32" cy="32" r="1" />
        <circle cx="28" cy="36" r="1" />
        <circle cx="32" cy="36" r="1" />
      </g>
      <rect x="40" y="44" width="8" height="10" rx="2" fill="#d4af37" />
      <path d="M44 44v-3q3-2 5 1" fill="#ffd98c" />
    </svg>
  );
}

function T29Wedding() {
  return (
    <svg viewBox="0 0 64 64" className="w-full h-full">
      <g stroke="#d4af37" strokeWidth="2.4" fill="none">
        <circle cx="27" cy="34" r="7" />
        <circle cx="37" cy="34" r="7" />
      </g>
      <path d="M32 26l3 6-3 3-3-3z" fill="#f0d98c" stroke="#8a6d1f" />
      <path d="M24 48q4-8 8-8t8 8" fill="none" stroke="#2e7d4f" strokeWidth="1.4" />
      <g fill="#c0392b">
        <circle cx="27" cy="34" r="1.6" />
        <circle cx="37" cy="34" r="1.6" />
      </g>
      <g stroke="#e8eef2" strokeWidth="1.6" opacity="0.85">
        <path d="M12 12l8 8M52 12l-8 8M12 56l8-8M52 56l-8-8" />
      </g>
    </svg>
  );
}

function T30Wrestling() {
  return (
    <svg viewBox="0 0 64 64" className="w-full h-full">
      <path d="M18 30q-6 4-6 14 6-4 6-14zM46 30q6 4 6 14-6-4-6-14z" fill="#c9823a" stroke="#8a5a1f" />
      <path d="M22 22l10 8 10-8" fill="none" stroke="#c9823a" strokeWidth="3" strokeLinecap="round" />
      <rect x="22" y="40" width="20" height="10" rx="3" fill="#d4af37" stroke="#8a6d1f" />
      <circle cx="32" cy="45" r="3.4" fill="#ffd98c" stroke="#8a6d1f" />
      <Star x={18} y={16} s={3.4} />
      <Star x={46} y={16} s={3.4} />
      <path d="M10 56q11-4 22 0t22 0" stroke="#8fa8d8" strokeWidth="1" fill="none" strokeDasharray="2 3" />
    </svg>
  );
}

function T31Heart() {
  const g = useGid();
  return (
    <svg viewBox="0 0 64 64" className="w-full h-full">
      <defs>
        <linearGradient id={g} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#e0701a" />
          <stop offset="1" stopColor="#8a2a1a" />
        </linearGradient>
      </defs>
      <path d="M32 52c-10-6-16-11-16-19 0-7 6-12 13-12 4 0 7 2 9 5 2-3 5-5 9-5 7 0 13 5 13 12 0 8-6 13-16 19z" fill={`url(#${g})`} stroke="#5c1a10" />
      <g fill="none" stroke="#d4af37" strokeWidth="1.2" opacity="0.9">
        <circle cx="32" cy="36" r="7" />
        <path d="M32 36l5-3M32 36l-4-4" />
        <path d="M26 32h-5M38 32h5" />
        <path d="M32 44v-3" />
      </g>
      <path d="M20 44q-3 4-1 8M44 44q3 4 1 8" stroke="#a32222" strokeWidth="1.4" fill="none" />
    </svg>
  );
}

function T32GemMine() {
  const g = useGid();
  return (
    <svg viewBox="0 0 64 64" className="w-full h-full">
      <defs>
        <linearGradient id={g} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#cfe6ff" />
          <stop offset="1" stopColor="#5f9fe8" />
        </linearGradient>
      </defs>
      <g stroke="#8a5a2b" strokeWidth="3" strokeLinecap="round">
        <path d="M16 22l20 12M48 22l-20 12" />
      </g>
      <path d="M32 34l-8 16 8 8 8-8z" fill={`url(#${g})`} stroke="#1c4a8a" strokeWidth="1.2" />
      <path d="M32 34l-8 16M32 34l8 16M24 50l8 8M40 50l-8 8M32 34l0 24" stroke="#8fb8e8" strokeWidth="0.8" fill="none" />
      <path d="M8 56q12 2 24 0t24 0" stroke="#8fa8d8" strokeWidth="1" fill="none" strokeDasharray="2 3" />
      <Star x={14} y={18} s={2.4} fill="#eaf2ff" />
      <Star x={50} y={18} s={2.4} fill="#eaf2ff" />
    </svg>
  );
}

function T33Angel() {
  return (
    <svg viewBox="0 0 64 64" className="w-full h-full">
      <path d="M32 12l6 8 6 2-4 8 6 8-8 2-6 12-6-12-8-2 6-8-4-8 6-2z" fill="#eaf2ff" stroke="#9fb4d8" />
      <g stroke="#d8dde8" strokeWidth="1.2" fill="none" opacity="0.9">
        <path d="M20 26l-8 6M20 30l-9 2M44 26l8 6M44 30l9 2" />
      </g>
      <path d="M26 20l6 14 6-14" fill="#c9d8f0" />
      <path d="M30 34h4l2 14h-8z" fill="#d4af37" stroke="#8a6d1f" />
      <path d="M24 50h16" stroke="#8a6d1f" strokeWidth="2" />
      <g stroke="#8a6d1f" strokeWidth="1.2" opacity="0.85">
        <path d="M18 48l-3 6 6 1M46 48l3 6-6 1" />
      </g>
    </svg>
  );
}

function T34Time() {
  const g = useGid();
  return (
    <svg viewBox="0 0 64 64" className="w-full h-full">
      <defs>
        <linearGradient id={g} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" />
          <stop offset="1" stopColor="#9fb4d8" />
        </linearGradient>
      </defs>
      <circle cx="32" cy="34" r="18" fill="none" stroke="#b8912a" strokeWidth="1.6" />
      <path d="M32 16l3 18 3-18M32 52l-3-18-3 18" fill={`url(#${g})`} opacity="0.9" />
      <g stroke="#8a6d1f" strokeWidth="1" fill="none">
        <path d="M14 28h8M14 34h8M42 28h8M42 34h8" />
      </g>
      <Star x={20} y={22} s={2.4} />
      <Star x={44} y={22} s={2.4} />
      <path d="M8 58q12 2 24 0t24 0" stroke="#8fa8d8" strokeWidth="1" fill="none" strokeDasharray="2 3" />
    </svg>
  );
}

function T35GasLamp() {
  const g = useGid();
  return (
    <svg viewBox="0 0 64 64" className="w-full h-full">
      <defs>
        <radialGradient id={g} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#fff3b0" />
          <stop offset="1" stopColor="#e0701a" />
        </radialGradient>
      </defs>
      <rect x="30" y="24" width="4" height="32" rx="1" fill="#2a2a30" />
      <path d="M26 56h12" stroke="#2a2a30" strokeWidth="2" />
      <path d="M30 24l-4-4M34 24l4-4" stroke="#2a2a30" strokeWidth="1.4" fill="none" />
      <rect x="24" y="14" width="16" height="12" rx="3" fill="#2a2a30" />
      <ellipse cx="32" cy="20" rx="5" ry="7" fill={`url(#${g})`} />
      <circle cx="32" cy="20" r="9" fill="none" stroke="#ffd98c" strokeWidth="1.4" opacity="0.5" />
      <g fill="#c9d0da" opacity="0.4">
        <circle cx="18" cy="30" r="3" />
        <circle cx="46" cy="26" r="2.4" />
        <circle cx="20" cy="42" r="2" />
      </g>
    </svg>
  );
}

function T36Blade() {
  const g = useGid();
  return (
    <svg viewBox="0 0 64 64" className="w-full h-full">
      <defs>
        <linearGradient id={g} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#e8eef2" />
          <stop offset="1" stopColor="#8a94a8" />
        </linearGradient>
      </defs>
      <path d="M40 12l6 26-6 4-6-4z" fill={`url(#${g})`} stroke="#4a5468" />
      <rect x="34" y="40" width="6" height="10" rx="2" fill="#2a2a30" />
      <path d="M18 22l-4 4 4 4 4-4zM46 22l4 4-4 4-4-4z" fill="none" stroke="#8a6d1f" strokeWidth="1.4" />
      <path d="M20 24l16 8M48 24l-16 8" stroke="#8a6d1f" strokeWidth="1.6" />
      <circle cx="32" cy="32" r="2.4" fill="#d4af37" />
      <path d="M8 56q12 2 24 0t24 0" stroke="#8fa8d8" strokeWidth="1" fill="none" strokeDasharray="2 3" />
    </svg>
  );
}

function T37Apostle() {
  return (
    <svg viewBox="0 0 64 64" className="w-full h-full">
      <path d="M32 14c-8 0-14 10-14 22 0 14 6 22 14 22s14-8 14-22c0-12-6-22-14-22z" fill="#1c2c52" stroke="#4a6a9a" />
      <path d="M32 14c-4 0-6 6-6 14s2 14 6 14 6-6 6-14-2-14-6-14z" fill="#2c5aa8" />
      <circle cx="32" cy="20" r="6" fill="#e8c9a0" />
      <path d="M32 20l-6 8q6 2 12 0z" fill="#5c3a12" />
      <circle cx="32" cy="36" r="6" fill="#d4af37" stroke="#8a6d1f" />
      <path d="M32 36l3-3" stroke="#3a240c" strokeWidth="1.4" strokeLinecap="round" />
      <path d="M32 46q0 6-6 8M32 46q0 6 6 8" stroke="#d8dde8" strokeWidth="1.4" fill="none" />
      <path d="M28 12q-8-4-14 2M36 12q8-4 14 2" stroke="#d8dde8" strokeWidth="1.2" fill="none" />
    </svg>
  );
}

function T38SnowWhite() {
  return (
    <svg viewBox="0 0 64 64" className="w-full h-full">
      <path d="M32 30c-6 0-10 4-10 10 0 7 4 11 10 11s10-4 10-11c0-6-4-10-10-10z" fill="#c0392b" stroke="#7f1a1a" />
      <path d="M32 30c-1-3 1-5 0-8" stroke="#5c3a12" strokeWidth="1.4" fill="none" />
      <ellipse cx="28" cy="26" rx="4" ry="2.4" fill="#2e7d4f" />
      <rect x="22" y="48" width="20" height="12" rx="2" fill="#2a4a7a" stroke="#8a94a8" />
      <path d="M24 50h16" stroke="#8a94a8" strokeWidth="1" />
      <g fill="#eaf2ff">
        <circle cx="26" cy="54" r="1.4" />
        <circle cx="32" cy="54" r="1.4" />
        <circle cx="38" cy="54" r="1.4" />
      </g>
      <Star x={14} y={18} s={2.6} />
      <Star x={50} y={16} s={2.2} />
      <Star x={20} y={10} s={2} />
      <Star x={44} y={8} s={2.4} />
      <Star x={32} y={6} s={2} />
    </svg>
  );
}

const ROD_TOTEMS: Record<RodId, (p: TotemProps) => ReactElement> = {
  '1-1': T1Lighthouse,
  '1-2': T2MatchGirl,
  '1-3': T3Engine,
  '1-4': T4Lake,
  '1-5': T5SilverMoon,
  '1-6': T6SkullCaptain,
  '1-7': T7MoonDance,
  '1-8': T8Balance,
  '1-9': T9Bishop,
  '1-10': T10Substitute,
  '1-11': T11DarkEclipse,
  '1-12': T12Spinner,
  '1-13': T13Champion,
  '1-14': T14Bard,
  '1-15': T15Wind,
  '1-16': T16BlueShip,
  '1-17': T17RedShip,
  '1-18': T18Caduceus,
  '2-1': T21Revolver,
  '2-2': T22Florist,
  '2-3': T23Station,
  '2-4': T24Vineyard,
  '2-5': T25Death,
  '2-6': T26Sleeping,
  '2-7': T27Headless,
  '2-8': T28Tavern,
  '2-9': T29Wedding,
  '2-10': T30Wrestling,
  '2-11': T31Heart,
  '2-12': T32GemMine,
  '2-13': T33Angel,
  '2-14': T34Time,
  '2-15': T35GasLamp,
  '2-16': T36Blade,
  '2-17': T37Apostle,
  '2-18': T38SnowWhite,
};

/** 单张罗德塔罗卡面 */
export function RodFace({ rodId }: { rodId: RodId }) {
  const def = ROD_BY_ID[rodId];
  const Totem = ROD_TOTEMS[rodId];
  const frame = ROD_FRAME[def.series];
  const text = ROD_FRAME_TEXT[def.series];
  return (
    <div className="relative w-full h-full flex flex-col items-center justify-between px-1 py-1.5" style={{ ...frame, borderRadius: 'inherit' }}>
      <div className={`text-[9px] leading-none font-bold tracking-wide ${text}`}>{def.name}</div>
      <div className="flex-1 flex items-center justify-center w-[74%]">
        <Totem />
      </div>
      <div className={`text-[10px] leading-none font-black ${text}`}>
        {def.replacesKing ? '国王' : def.replacesQueen ? '皇后' : def.baseValue}
      </div>
    </div>
  );
}
