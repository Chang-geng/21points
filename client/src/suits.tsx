import type { Suit } from '@card21/shared';

interface IconProps {
  className?: string;
}

const base = {
  viewBox: '0 0 24 24',
  'aria-hidden': true as const,
};

/** 星辰（金珀宝石，四芒星带高光） */
export function StarIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M12 1.6l2.35 6.05L20.4 10l-6.05 2.35L12 18.4l-2.35-6.05L3.6 10l6.05-2.35L12 1.6z" fill="currentColor" />
      <path d="M12 3.9l1.35 3.48L16.8 8.7l-3.45 1.35L12 13.5l-1.35-3.45L7.2 8.7l3.45-1.32L12 3.9z" fill="#fff" opacity="0.5" />
      <path d="M19.4 14.6l.9 2.3 2.3.9-2.3.9-.9 2.3-.9-2.3-2.3-.9 2.3-.9.9-2.3z" fill="currentColor" opacity="0.65" />
    </svg>
  );
}

/** 月亮（月光石银蓝） */
export function MoonIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M20.6 13.8A8.6 8.6 0 1 1 10.2 3.4a7 7 0 0 0 10.4 10.4z" fill="currentColor" />
      <path d="M16.4 6.4a6.4 6.4 0 0 1-4.4 8.9 6.4 6.4 0 0 1-5.9-3.2 7.6 7.6 0 0 0 6.4 2.4 7.6 7.6 0 0 0 3.9-8.1z" fill="#fff" opacity="0.28" />
      <circle cx="17.6" cy="4.9" r="0.9" fill="currentColor" opacity="0.85" />
    </svg>
  );
}

/** 太阳（石榴石橙红） */
export function SunIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <circle cx="12" cy="12" r="4.4" fill="currentColor" />
      <circle cx="10.6" cy="10.6" r="1.6" fill="#fff" opacity="0.5" />
      <g stroke="currentColor" strokeWidth="1.9" strokeLinecap="round">
        <path d="M12 1.8v2.4M12 19.8v2.4M1.8 12h2.4M19.8 12h2.4M4.8 4.8l1.7 1.7M17.5 17.5l1.7 1.7M19.2 4.8l-1.7 1.7M6.5 17.5l-1.7 1.7" />
      </g>
    </svg>
  );
}

/** 花朵（紫晶蔷薇） */
export function FlowerIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <circle cx="12" cy="12" r="3" fill="currentColor" />
      <circle cx="12" cy="12" r="1.15" fill="#fff" opacity="0.55" />
      <g fill="currentColor">
        <ellipse cx="12" cy="4.4" rx="2.7" ry="3.4" />
        <ellipse cx="12" cy="19.6" rx="2.7" ry="3.4" />
        <ellipse cx="4.4" cy="12" rx="3.4" ry="2.7" />
        <ellipse cx="19.6" cy="12" rx="3.4" ry="2.7" />
      </g>
      <g fill="#fff" opacity="0.3">
        <ellipse cx="12" cy="3.4" rx="1.2" ry="1.6" />
        <ellipse cx="3.4" cy="12" rx="1.6" ry="1.2" />
      </g>
    </svg>
  );
}

/** 国王（皇冠，镶宝石） */
export function KingIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M3 7.4l3.4 3.1 3-5.2L12 9.4l2.6-4.1 3 5.2L21 7.4l-1.25 8.9a2 2 0 0 1-1.95 1.6H6.2a2 2 0 0 1-1.95-1.6L3 7.4z" fill="currentColor" />
      <path d="M5.2 8.6l2.2 2L9 7.4l1.9 2.5L12.9 7l2 3.6 1.9-2 2.3 2.6-1.2 7.2a1 1 0 0 1-1 .8H6.9a1 1 0 0 1-1-.8l-.7-7.8z" fill="#fff" opacity="0.22" />
      <circle cx="12" cy="10.4" r="1.35" fill="#fff" />
      <circle cx="5.9" cy="8.9" r="0.85" fill="#e05d5d" />
      <circle cx="18.1" cy="8.9" r="0.85" fill="#e05d5d" />
      <path d="M7 18.2v2.2M17 18.2v2.2M5.6 21.4h12.8" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

/** 皇后（后冠，镶珍珠） */
export function QueenIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M4 6.6l3 2.7 2.5-4.6 2.5 4 2.5-4 2.5 4.6 3-2.7-1 8.5a2 2 0 0 1-2 1.9H7a2 2 0 0 1-2-1.9l-1-8.5z" fill="currentColor" />
      <path d="M5 8.2l2.1 1.9 1.7-3.1L12 11l3.2-4 1.7 3.1 2.1-1.9-.9 7.6a1 1 0 0 1-1 .9H7a1 1 0 0 1-1-.9L5 8.2z" fill="#fff" opacity="0.2" />
      <g fill="#fff">
        <circle cx="4.1" cy="6.2" r="1.15" />
        <circle cx="12" cy="3.9" r="1.15" />
        <circle cx="19.9" cy="6.2" r="1.15" />
      </g>
      <circle cx="12" cy="11.6" r="1.2" fill="#fff" opacity="0.9" />
    </svg>
  );
}

export const SUIT_ICONS: Record<Suit, (p: IconProps) => JSX.Element> = {
  star: StarIcon,
  moon: MoonIcon,
  sun: SunIcon,
  flower: FlowerIcon,
};

export const SUIT_LABELS: Record<Suit, string> = {
  star: '星辰',
  moon: '月亮',
  sun: '太阳',
  flower: '花朵',
};

export const SUIT_COLORS: Record<Suit, string> = {
  star: 'text-amber-300',
  moon: 'text-sky-200',
  sun: 'text-orange-500',
  flower: 'text-fuchsia-400',
};
