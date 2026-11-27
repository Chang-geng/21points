import { useMemo } from 'react';
import { StarIcon, SunIcon, FlowerIcon, KingIcon, QueenIcon } from '../suits';

interface Particle {
  left: number;
  top: number;
  size: number;
  dur: number;
  delay: number;
}

/** 大厅背景：旋转星象罗盘 + 星尘粒子 + 底部扇形装饰塔罗牌 */
export function AtmosphereBackground() {
  const particles = useMemo<Particle[]>(
    () =>
      Array.from({ length: 28 }, () => ({
        left: Math.random() * 100,
        top: Math.random() * 100,
        size: 1.5 + Math.random() * 2.6,
        dur: 3 + Math.random() * 5,
        delay: Math.random() * 6,
      })),
    [],
  );

  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none select-none">
      {/* 缓慢旋转的星象罗盘 */}
      <div className="absolute left-1/2 top-1/2 w-[min(120vw,960px)] aspect-square opacity-[0.14] animate-spin-slow">
        <CompassLarge />
      </div>

      {/* 星尘粒子 */}
      {particles.map((p, i) => (
        <span
          key={i}
          className="particle"
          style={{
            left: `${p.left}%`,
            top: `${p.top}%`,
            width: p.size,
            height: p.size,
            animationDuration: `${p.dur}s`,
            animationDelay: `${p.delay}s`,
          }}
        />
      ))}

      {/* 底部扇形装饰塔罗牌 */}
      <TarotFan />
    </div>
  );
}

function CompassLarge() {
  return (
    <svg viewBox="0 0 800 800" className="w-full h-full">
      <g fill="none" stroke="#d4af37">
        <circle cx="400" cy="400" r="380" strokeWidth="1" opacity="0.6" />
        <circle cx="400" cy="400" r="330" strokeWidth="0.7" opacity="0.5" />
        <circle cx="400" cy="400" r="250" strokeWidth="0.7" opacity="0.45" />
        <circle cx="400" cy="400" r="150" strokeWidth="0.8" opacity="0.5" />
        {Array.from({ length: 72 }).map((_, i) => {
          const a = (i / 72) * Math.PI * 2;
          const r1 = 384;
          const r2 = i % 6 === 0 ? 366 : 376;
          return (
            <line
              key={i}
              x1={400 + r1 * Math.cos(a)}
              y1={400 + r1 * Math.sin(a)}
              x2={400 + r2 * Math.cos(a)}
              y2={400 + r2 * Math.sin(a)}
              strokeWidth="0.8"
              opacity="0.6"
            />
          );
        })}
      </g>
      <g stroke="#d4af37" strokeWidth="0.7" opacity="0.4">
        <line x1="400" y1="16" x2="400" y2="784" />
        <line x1="16" y1="400" x2="784" y2="400" />
        <line x1="128" y1="128" x2="672" y2="672" />
        <line x1="672" y1="128" x2="128" y2="672" />
      </g>
      {/* 四元素钻石标记 */}
      <g fill="#d4af37" opacity="0.75">
        <path d="M400 36l10 26 26 10-26 10-10 26-10-26-26-10 26-10 10-26z" />
        <path d="M764 400l10 26 26 10-26 10-10 26-10-26-26-10 26-10 10-26z" />
        <path d="M400 764l10 26 26 10-26 10-10 26-10-26-26-10 26-10 10-26z" />
        <path d="M36 400l10 26 26 10-26 10-10 26-10-26-26-10 26-10 10-26z" />
      </g>
      {/* 中央大星 */}
      <g fill="#d4af37" opacity="0.8">
        <path d="M400 286l7.5 18.5 18.5 7.5-18.5 7.5-7.5 18.5-7.5-18.5-18.5-7.5 18.5-7.5 7.5-18.5z" />
      </g>
    </svg>
  );
}

function TarotFan() {
  const cards = [
    { Icon: FlowerIcon, color: 'text-fuchsia-300', rot: -46, x: -210 },
    { Icon: KingIcon, color: 'text-amber-300', rot: -24, x: -105 },
    { Icon: SunIcon, color: 'text-orange-400', rot: 0, x: 0 },
    { Icon: QueenIcon, color: 'text-rose-300', rot: 24, x: 105 },
    { Icon: StarIcon, color: 'text-amber-200', rot: 46, x: 210 },
  ];
  return (
    <div className="absolute bottom-0 left-1/2 h-40 w-full">
      {cards.map(({ Icon, color, rot, x }, i) => (
        <div
          key={i}
          className="absolute left-1/2 bottom-[-96px]"
          style={{ transform: `translateX(calc(-50% + ${x}px)) rotate(${rot}deg)`, transformOrigin: 'bottom center' }}
        >
          <div className="w-24 h-40 rounded-xl border border-amber-300/40 bg-gradient-to-b from-[#1a2340] to-[#0c1428] shadow-[0_18px_40px_rgba(0,0,0,0.55)] flex flex-col items-center justify-start pt-5 gap-2">
            <Icon className={`w-9 h-9 ${color} drop-shadow`} />
            <div className="w-7 h-px bg-amber-300/40" />
            <span className="text-amber-200/50 text-[10px] tracking-[0.35em]">✦</span>
          </div>
        </div>
      ))}
    </div>
  );
}
