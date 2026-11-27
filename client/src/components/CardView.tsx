import { type CSSProperties } from 'react';
import type { Card, NormalCard, SpecialCard } from '@card21/shared';
import { SUIT_ICONS, SUIT_COLORS, KingIcon, QueenIcon } from '../suits';
import { RodFace } from '../rod/faces';
import { CardBackArt } from './CardBackArt';

export type CardSize = 'xxs' | 'xs' | 'sm' | 'md' | 'lg';

const SIZES: Record<CardSize, { w: number; h: number; r: number; rank: string; icon: string }> = {
  xxs: { w: 36, h: 52, r: 5, rank: 'text-[10px]', icon: 'w-3 h-3' },
  xs: { w: 40, h: 56, r: 6, rank: 'text-[11px]', icon: 'w-3.5 h-3.5' },
  sm: { w: 52, h: 73, r: 7, rank: 'text-[13px]', icon: 'w-[18px] h-[18px]' },
  md: { w: 84, h: 118, r: 10, rank: 'text-base', icon: 'w-7 h-7' },
  lg: { w: 104, h: 146, r: 12, rank: 'text-lg', icon: 'w-9 h-9' },
};

const IVORY_FACE: CSSProperties = {
  background: 'linear-gradient(160deg, #fdf9ef 0%, #f5ecd8 55%, #ece0c6 100%)',
  border: '1.5px solid #b8912a',
  boxShadow:
    'inset 0 0 0 1.5px #fdf9ef, inset 0 0 0 4px rgba(184,145,42,0.55), inset 0 0 20px rgba(120,90,20,0.08)',
  borderRadius: 'inherit',
};

function NormalFace({ card, size }: { card: NormalCard; size: CardSize }) {
  const Suit = SUIT_ICONS[card.suit];
  const s = SIZES[size];
  return (
    <div className="relative w-full h-full" style={IVORY_FACE}>
      <div className="absolute inset-[7px] flex flex-col justify-between" style={{ borderRadius: 'inherit' }}>
        <div className={`${s.rank} leading-none font-bold text-[#3a2c10] pl-0.5`}>{card.rank}</div>
        <div className={`${SUIT_COLORS[card.suit]} ${s.icon} self-center drop-shadow-md`}>
          <Suit />
        </div>
        <div className={`${s.rank} leading-none font-bold text-[#3a2c10] self-end rotate-180 pr-0.5`}>{card.rank}</div>
      </div>
    </div>
  );
}

function SpecialFace({ card, size }: { card: SpecialCard; size: CardSize }) {
  const isKing = card.type === 'king';
  const Icon = isKing ? KingIcon : QueenIcon;
  const label = isKing ? '国王' : '皇后';
  const s = SIZES[size];
  return (
    <div
      className={`relative w-full h-full flex flex-col items-center justify-between px-1 py-1.5
        ${isKing ? 'bg-gradient-to-br from-amber-200 via-amber-100 to-yellow-400' : 'bg-gradient-to-br from-rose-200 via-fuchsia-100 to-purple-300'}`}
      style={{ border: '1.5px solid #b8912a', borderRadius: 'inherit' }}
    >
      <div className={`${s.rank} leading-none font-bold ${isKing ? 'text-amber-900' : 'text-purple-900'}`}>{label}</div>
      <div className={`${isKing ? 'text-amber-700' : 'text-purple-700'} ${s.icon} drop-shadow`}>
        <Icon />
      </div>
      <div className={`${s.rank} leading-none font-black ${isKing ? 'text-amber-900' : 'text-purple-900'}`}>20</div>
    </div>
  );
}

interface CardViewProps {
  card: Card | null;
  dealIn?: boolean;
  voided?: boolean;
  size?: CardSize;
  className?: string;
  /** 玩家自己的暗牌：可见但叠加磨砂层 + 徽章 */
  isOwnHole?: boolean;
  /** 点击回调（查看罗德牌详情） */
  onClick?: () => void;
  /** 发动者卡牌金色脉冲高亮 */
  pulse?: boolean;
  /** 待决策（是否发动）状态：金色脉冲发光边框 */
  decision?: boolean;
}

export function CardView({
  card,
  dealIn,
  voided = false,
  size = 'md',
  className = '',
  isOwnHole = false,
  onClick,
  pulse = false,
  decision = false,
}: CardViewProps) {
  const visible = card !== null;
  const s = SIZES[size];
  const isRoyal = card?.kind === 'special';
  const glowing = isRoyal && !voided;

  return (
    <div
      className={`${dealIn ? 'animate-deal-in' : ''} ${className} ${onClick ? 'cursor-pointer' : ''}`}
      onClick={onClick}
    >
      <div
        className={`flip-card relative ${glowing ? 'royal-glow' : 'card-shadow'} ${pulse ? 'animate-card-pulse' : ''} ${decision ? 'animate-decision-glow' : ''}`}
        style={{ width: s.w, height: s.h, borderRadius: s.r }}
      >
        <div className={`flip-inner ${visible ? '' : 'show-back'}`}>
          <div className="flip-face">
            {card && card.kind === 'normal' && <NormalFace card={card} size={size} />}
            {card && card.kind === 'rod' && <RodFace rodId={card.rodId} />}
            {card && card.kind === 'special' && (
              <>
                <div className={voided ? 'card-voided w-full h-full' : 'w-full h-full'} style={{ borderRadius: 'inherit' }}>
                  {glowing ? (
                    <div className="royal-frame w-full h-full" style={{ borderRadius: 'inherit' }}>
                      <SpecialFace card={card} size={size} />
                    </div>
                  ) : (
                    <SpecialFace card={card} size={size} />
                  )}
                </div>
                {voided && (
                  <div className="void-stamp">
                    <span>已作废</span>
                  </div>
                )}
              </>
            )}
          </div>
          <div className="flip-face flip-back">
            <CardBack />
          </div>
        </div>

        {isOwnHole && <span className="hole-badge">暗牌 · 仅自己可见</span>}
      </div>
    </div>
  );
}

function CardBack() {
  return (
    <div className="relative w-full h-full" style={{ borderRadius: 'inherit' }}>
      <CardBackArt />
    </div>
  );
}
