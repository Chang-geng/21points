import { useTheme } from '../utils/themeManager';

/** 齿轮（黄铜发条） */
function Gear({ cx, cy, r, teeth, className }: { cx: number; cy: number; r: number; teeth: number; className?: string }) {
  return (
    <g className={className}>
      <circle cx={cx} cy={cy} r={r} fill="none" stroke="currentColor" strokeWidth="2" />
      <circle cx={cx} cy={cy} r={r * 0.62} fill="none" stroke="currentColor" strokeWidth="1.1" opacity="0.55" />
      <circle cx={cx} cy={cy} r={r * 0.3} fill="none" stroke="currentColor" strokeWidth="0.9" opacity="0.7" />
      {Array.from({ length: 6 }).map((_, i) => (
        <line
          key={i}
          x1={cx}
          y1={cy - r * 0.32}
          x2={cx}
          y2={cy + r * 0.32}
          stroke="currentColor"
          strokeWidth="0.8"
          opacity="0.45"
          transform={`rotate(${i * 30} ${cx} ${cy})`}
        />
      ))}
      {Array.from({ length: teeth }).map((_, i) => (
        <rect
          key={i}
          x={cx - 5}
          y={cy - r - 8}
          width={10}
          height={16}
          rx={2}
          fill="currentColor"
          opacity="0.9"
          transform={`rotate(${(360 / teeth) * i} ${cx} ${cy})`}
        />
      ))}
    </g>
  );
}

/** 四芒星 */
function StarGlyph({ x, y, s }: { x: number; y: number; s: number }) {
  return (
    <path
      d={`M ${x} ${y - s} L ${x + s * 0.32} ${y - s * 0.32} L ${x + s} ${y} L ${x + s * 0.32} ${y + s * 0.32} L ${x} ${y + s} L ${x - s * 0.32} ${y + s * 0.32} L ${x - s} ${y} L ${x - s * 0.32} ${y - s * 0.32} Z`}
      fill="currentColor"
    />
  );
}

/** 月牙 */
function MoonGlyph({ x, y, s }: { x: number; y: number; s: number }) {
  return <path d={`M ${x + s * 0.55} ${y - s} a ${s} ${s} 0 1 0 0 ${s * 2} a ${s * 0.82} ${s * 0.82} 0 0 1 0 ${-s * 2} Z`} fill="currentColor" />;
}

/** 太阳 */
function SunGlyph({ x, y, s }: { x: number; y: number; s: number }) {
  return (
    <g fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round">
      <circle cx={x} cy={y} r={s * 0.52} fill="currentColor" stroke="none" />
      {Array.from({ length: 8 }).map((_, i) => {
        const a = (i / 8) * Math.PI * 2;
        return <line key={i} x1={x + Math.cos(a) * s * 0.72} y1={y + Math.sin(a) * s * 0.72} x2={x + Math.cos(a) * s} y2={y + Math.sin(a) * s} />;
      })}
    </g>
  );
}

/** 花朵（四瓣） */
function FlowerGlyph({ x, y, s }: { x: number; y: number; s: number }) {
  return (
    <g fill="currentColor">
      <ellipse cx={x} cy={y - s * 0.62} rx={s * 0.34} ry={s * 0.48} />
      <ellipse cx={x} cy={y + s * 0.62} rx={s * 0.34} ry={s * 0.48} />
      <ellipse cx={x - s * 0.62} cy={y} rx={s * 0.48} ry={s * 0.34} />
      <ellipse cx={x + s * 0.62} cy={y} rx={s * 0.48} ry={s * 0.34} />
      <circle cx={x} cy={y} r={s * 0.26} fill="#fff" opacity="0.35" />
    </g>
  );
}

/** 主题一：金色星象罗盘与黄道星轨 */
function StarlightFormation() {
  return (
    <svg viewBox="0 0 400 400" className="w-[min(64vw,420px)] h-auto opacity-20 animate-formation-spin">
      <g stroke="currentColor" strokeWidth="1" fill="none">
        {Array.from({ length: 60 }).map((_, i) => {
          const a = (i / 60) * Math.PI * 2;
          const r1 = 196;
          const r2 = i % 5 === 0 ? 182 : 190;
          return (
            <line
              key={i}
              x1={200 + r1 * Math.cos(a)}
              y1={200 + r1 * Math.sin(a)}
              x2={200 + r2 * Math.cos(a)}
              y2={200 + r2 * Math.sin(a)}
            />
          );
        })}
      </g>
      <circle cx="200" cy="200" r="180" fill="none" stroke="currentColor" strokeWidth="1.4" opacity="0.8" />
      <circle cx="200" cy="200" r="158" fill="none" stroke="currentColor" strokeWidth="0.8" opacity="0.6" />
      <circle cx="200" cy="200" r="96" fill="none" stroke="currentColor" strokeWidth="0.8" opacity="0.55" />
      <circle cx="200" cy="200" r="70" fill="none" stroke="currentColor" strokeWidth="0.7" opacity="0.5" />
      <g stroke="currentColor" strokeWidth="0.7" opacity="0.5">
        <line x1="200" y1="20" x2="200" y2="380" />
        <line x1="20" y1="200" x2="380" y2="200" />
        <line x1="72.7" y1="72.7" x2="327.3" y2="327.3" />
        <line x1="327.3" y1="72.7" x2="72.7" y2="327.3" />
      </g>
      <StarGlyph x={200} y={30} s={9} />
      <MoonGlyph x={374} y={200} s={9} />
      <SunGlyph x={200} y={370} s={9} />
      <FlowerGlyph x={26} y={200} s={9} />
      <g>
        <circle cx="200" cy="200" r="16" fill="currentColor" opacity="0.5" />
        <StarGlyph x={200} y={200} s={22} />
      </g>
    </svg>
  );
}

/** 主题二：双层咬合黄铜齿轮与罗盘指针 */
function SteampunkFormation() {
  return (
    <svg viewBox="0 0 400 400" className="w-[min(64vw,420px)] h-auto opacity-20">
      <g stroke="currentColor" strokeWidth="1" fill="none" opacity="0.7">
        {Array.from({ length: 48 }).map((_, i) => {
          const a = (i / 48) * Math.PI * 2;
          const r1 = 196;
          const r2 = i % 6 === 0 ? 184 : 191;
          return (
            <line
              key={i}
              x1={200 + r1 * Math.cos(a)}
              y1={200 + r1 * Math.sin(a)}
              x2={200 + r2 * Math.cos(a)}
              y2={200 + r2 * Math.sin(a)}
            />
          );
        })}
      </g>
      <circle cx="200" cy="200" r="178" fill="none" stroke="currentColor" strokeWidth="2" opacity="0.8" />
      <circle cx="200" cy="200" r="168" fill="none" stroke="currentColor" strokeWidth="0.7" opacity="0.45" />
      <Gear cx={200} cy={200} r={150} teeth={16} className="animate-formation-spin" />
      <Gear cx={200} cy={200} r={88} teeth={12} className="animate-formation-spin-reverse" />
      {/* 罗盘指针 */}
      <g className="animate-formation-spin-reverse">
        <path d="M200 128 L210 200 L200 272 L190 200 Z" fill="currentColor" opacity="0.9" />
        <path d="M200 272 L210 200 L200 128 L190 200 Z" fill="#fff" opacity="0.12" />
        <circle cx="200" cy="200" r="7" fill="currentColor" />
      </g>
    </svg>
  );
}

/** 主题三：国王皇后双冠交织四花色皇家法阵 */
function CrimsonFormation() {
  const crown = (x: number, y: number, s: number, flip: boolean) => (
    <g transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`}>
      <path d="M-16 12 L-10 -4 L-4 8 L0 -10 L4 8 L10 -4 L16 12 Z" fill="currentColor" />
      <path d="M-16 12 L-10 -4 L-4 8 L0 -10 L4 8 L10 -4 L16 12 Z" fill="#fff" opacity="0.1" />
      <rect x="-16" y="12" width="32" height="5" rx="1.5" fill="currentColor" />
      <circle cx="-10" cy="-4" r="1.6" fill="#fff" opacity="0.6" />
      <circle cx="0" cy="-10" r="1.6" fill="#fff" opacity="0.6" />
      <circle cx="10" cy="-4" r="1.6" fill="#fff" opacity="0.6" />
    </g>
  );
  return (
    <svg viewBox="0 0 400 400" className="w-[min(64vw,420px)] h-auto opacity-20 animate-formation-spin">
      <circle cx="200" cy="200" r="182" fill="none" stroke="currentColor" strokeWidth="2" opacity="0.8" />
      <circle cx="200" cy="200" r="168" fill="none" stroke="currentColor" strokeWidth="0.7" opacity="0.5" />
      <circle cx="200" cy="200" r="120" fill="none" stroke="currentColor" strokeWidth="0.8" opacity="0.55" />
      {/* 双冠交织 */}
      <g opacity="0.9">{crown(168, 156, 3.4, true)}</g>
      <g opacity="0.85">{crown(232, 244, 3.4, false)}</g>
      {/* 四花色 */}
      <StarGlyph x={200} y={42} s={11} />
      <MoonGlyph x={358} y={200} s={11} />
      <SunGlyph x={200} y={358} s={11} />
      <FlowerGlyph x={42} y={200} s={11} />
      {/* 中央纹章 */}
      <g>
        <circle cx="200" cy="200" r="22" fill="currentColor" opacity="0.5" />
        <StarGlyph x={200} y={200} s={30} />
      </g>
    </svg>
  );
}

/**
 * 牌桌中央阵图：根据当前主题渲染对应低透明度、缓慢旋转的 SVG 阵法。
 */
export function CompassDeck() {
  const { theme } = useTheme();
  return (
    <div
      className="absolute inset-0 flex items-center justify-center pointer-events-none select-none"
      style={{ color: 'var(--accent-primary)' }}
    >
      {theme === 'starlight' && <StarlightFormation />}
      {theme === 'steampunk' && <SteampunkFormation />}
      {theme === 'crimson' && <CrimsonFormation />}
    </div>
  );
}
