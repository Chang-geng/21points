import { useId } from 'react';
import { useTheme } from '../utils/themeManager';

/** 午夜星象蓝 · 星月烫金 */
function StarMoonBack({ gid }: { gid: string }) {
  return (
    <svg viewBox="0 0 100 140" preserveAspectRatio="none" className="absolute inset-0 w-full h-full">
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#1c2c60" />
          <stop offset="0.5" stopColor="#12204a" />
          <stop offset="1" stopColor="#0a1633" />
        </linearGradient>
      </defs>
      <rect width="100" height="140" fill={`url(#${gid})`} />
      {/* 星月烫金几何纹 */}
      <g fill="#d4af37">
        <path d="M10 10l1.1 3 3 1.1-3 1.1-1.1 3-1.1-3-3-1.1 3-1.1L10 10z" opacity="0.5" />
        <path d="M30 24l1.1 3 3 1.1-3 1.1-1.1 3-1.1-3-3-1.1 3-1.1L30 24z" opacity="0.32" />
        <path d="M70 24l1.1 3 3 1.1-3 1.1-1.1 3-1.1-3-3-1.1 3-1.1L70 24z" opacity="0.32" />
        <path d="M90 40l1.1 3 3 1.1-3 1.1-1.1 3-1.1-3-3-1.1 3-1.1L90 40z" opacity="0.45" />
        <path d="M20 60l1.1 3 3 1.1-3 1.1-1.1 3-1.1-3-3-1.1 3-1.1L20 60z" opacity="0.28" />
        <path d="M78 62l1.1 3 3 1.1-3 1.1-1.1 3-1.1-3-3-1.1 3-1.1L78 62z" opacity="0.28" />
        <path d="M24 104l1.1 3 3 1.1-3 1.1-1.1 3-1.1-3-3-1.1 3-1.1L24 104z" opacity="0.4" />
        <path d="M74 106l1.1 3 3 1.1-3 1.1-1.1 3-1.1-3-3-1.1 3-1.1L74 106z" opacity="0.4" />
        <path d="M44 122l1.1 3 3 1.1-3 1.1-1.1 3-1.1-3-3-1.1 3-1.1L44 122z" opacity="0.5" />
      </g>
      {/* 月牙 */}
      <g fill="#f0d98c">
        <path d="M48 16a6 6 0 0 0 0 12 5 5 0 0 1 0-12z" opacity="0.4" />
        <path d="M84 96a5 5 0 0 0 0 10 4.2 4.2 0 0 1 0-10z" opacity="0.35" />
      </g>
      {/* 中心徽章 */}
      <circle cx="50" cy="70" r="24" fill="none" stroke="#d4af37" strokeWidth="0.9" opacity="0.55" />
      <circle cx="50" cy="70" r="18" fill="none" stroke="#f0d98c" strokeWidth="0.7" opacity="0.45" />
      <circle cx="50" cy="70" r="13" fill="none" stroke="#d4af37" strokeWidth="0.6" opacity="0.4" />
      <path d="M50 55l2.4 5.9 5.9 2.4-5.9 2.4L50 71.6l-2.4-5.9-5.9-2.4 5.9-2.4L50 55z" fill="#d4af37" opacity="0.85" />
      <path d="M60 64a9 9 0 0 0-6.2-6.2 8 8 0 0 1 0 12.4A9 9 0 0 0 60 64z" fill="#f0d98c" opacity="0.5" />
      <rect x="4" y="4" width="92" height="132" fill="none" stroke="#d4af37" strokeWidth="1.2" rx="6" opacity="0.6" />
      <rect x="7" y="7" width="86" height="126" fill="none" stroke="#d4af37" strokeWidth="0.5" rx="4" opacity="0.35" />
    </svg>
  );
}

/** 维多利亚黄铜蒸汽 · 发条齿轮 */
function GearBack({ gid }: { gid: string }) {
  const rivets: Array<[number, number]> = [
    [9, 10],
    [91, 10],
    [9, 130],
    [91, 130],
    [50, 10],
    [50, 130],
  ];
  return (
    <svg viewBox="0 0 100 140" preserveAspectRatio="none" className="absolute inset-0 w-full h-full">
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#5a4020" />
          <stop offset="0.5" stopColor="#3a2817" />
          <stop offset="1" stopColor="#241708" />
        </linearGradient>
      </defs>
      <rect width="100" height="140" fill={`url(#${gid})`} />
      {/* 铆钉 */}
      {rivets.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="2.4" fill="#c9a227" opacity="0.85" />
      ))}
      {/* 大齿轮 */}
      <g stroke="#c9a227" fill="none" opacity="0.9">
        <circle cx="50" cy="70" r="20" strokeWidth="1.6" />
        <circle cx="50" cy="70" r="13" strokeWidth="0.8" opacity="0.7" />
        <circle cx="50" cy="70" r="6" strokeWidth="0.7" opacity="0.8" />
      </g>
      {Array.from({ length: 12 }).map((_, i) => {
        const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
        const x = 50 + 20 * Math.cos(a);
        const y = 70 + 20 * Math.sin(a);
        return <rect key={i} x={x - 2.4} y={y - 2.4} width={4.8} height={4.8} fill="#c9a227" opacity="0.85" />;
      })}
      {/* 中心轴 */}
      <circle cx="50" cy="70" r="3.2" fill="#c9a227" />
      <circle cx="50" cy="70" r="1.3" fill="#241708" />
      {/* 发条螺栓点缀 */}
      <g fill="#c9a227" opacity="0.5">
        <circle cx="22" cy="28" r="1.4" />
        <circle cx="78" cy="28" r="1.4" />
        <circle cx="22" cy="112" r="1.4" />
        <circle cx="78" cy="112" r="1.4" />
      </g>
      <rect x="4" y="4" width="92" height="132" fill="none" stroke="#c9a227" strokeWidth="1.4" rx="6" opacity="0.7" />
      <rect x="7" y="7" width="86" height="126" fill="none" stroke="#c9a227" strokeWidth="0.6" rx="4" opacity="0.4" />
    </svg>
  );
}

/** 绯红皇家天鹅绒 · 鎏金王冠 */
function CrownBack({ gid }: { gid: string }) {
  return (
    <svg viewBox="0 0 100 140" preserveAspectRatio="none" className="absolute inset-0 w-full h-full">
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#5c1a2c" />
          <stop offset="0.5" stopColor="#3c0f1e" />
          <stop offset="1" stopColor="#240711" />
        </linearGradient>
      </defs>
      <rect width="100" height="140" fill={`url(#${gid})`} />
      {/* 顶部小冠 + 底部小冠 */}
      <g transform="translate(50 34) scale(0.5)" opacity="0.55">
        <path d="M-22 14 L-13 -6 L-5 10 L0 -14 L5 10 L13 -6 L22 14 Z" fill="#e6c15c" />
        <rect x="-22" y="14" width="44" height="6" rx="2" fill="#e6c15c" />
      </g>
      <g transform="translate(50 118) scale(0.5) rotate(180)" opacity="0.55">
        <path d="M-22 14 L-13 -6 L-5 10 L0 -14 L5 10 L13 -6 L22 14 Z" fill="#e6c15c" />
        <rect x="-22" y="14" width="44" height="6" rx="2" fill="#e6c15c" />
      </g>
      {/* 主王冠 */}
      <g transform="translate(50 64)">
        <path d="M-22 14 L-13 -6 L-5 10 L0 -14 L5 10 L13 -6 L22 14 Z" fill="#e6c15c" />
        <path d="M-22 14 L-13 -6 L-5 10 L0 -14 L5 10 L13 -6 L22 14 Z" fill="#fff" opacity="0.08" />
        <rect x="-24" y="14" width="48" height="7" rx="2.5" fill="#e6c15c" />
        <rect x="-24" y="21" width="48" height="2.5" rx="1.2" fill="#b8891e" />
        <circle cx="-13" cy="-6" r="2.2" fill="#fff" opacity="0.75" />
        <circle cx="0" cy="-14" r="2.4" fill="#fff" opacity="0.75" />
        <circle cx="13" cy="-6" r="2.2" fill="#fff" opacity="0.75" />
        <circle cx="0" cy="9" r="2.6" fill="#b03a56" opacity="0.9" />
      </g>
      {/* 角花 */}
      <g fill="#e6c15c" opacity="0.5">
        <path d="M14 16l1 2.4 2.4 1-2.4 1-1 2.4-1-2.4-2.4-1 2.4-1 1-2.4z" />
        <path d="M86 16l1 2.4 2.4 1-2.4 1-1 2.4-1-2.4-2.4-1 2.4-1 1-2.4z" />
        <path d="M14 124l1 2.4 2.4 1-2.4 1-1 2.4-1-2.4-2.4-1 2.4-1 1-2.4z" />
        <path d="M86 124l1 2.4 2.4 1-2.4 1-1 2.4-1-2.4-2.4-1 2.4-1 1-2.4z" />
      </g>
      <rect x="4" y="4" width="92" height="132" fill="none" stroke="#e6c15c" strokeWidth="1.4" rx="6" opacity="0.7" />
      <rect x="7" y="7" width="86" height="126" fill="none" stroke="#e6c15c" strokeWidth="0.6" rx="4" opacity="0.4" />
    </svg>
  );
}

/** 暗牌牌背：随当前主题渲染对应花纹 */
export function CardBackArt() {
  const { theme } = useTheme();
  const gid = useId();
  if (theme === 'steampunk') return <GearBack gid={gid} />;
  if (theme === 'crimson') return <CrownBack gid={gid} />;
  return <StarMoonBack gid={gid} />;
}
