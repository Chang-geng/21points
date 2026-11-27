import type { ChatMessage, PublicPlayerView } from '@card21/shared';
import { CardView } from './CardView';
import { AvatarBubble } from './AvatarBubble';
import { rodDetailFrom, type RodDetailData } from './CardDetailModal';
import { STATUS_META, seatStatus } from './status';
import { useIsMobile } from '../utils/useIsMobile';

interface SeatProps {
  player: PublicPlayerView;
  isLocal: boolean;
  /** 指向性技能可选目标：金色高亮边框 + 可点击 */
  highlighted?: boolean;
  onClick?: () => void;
  onOpenDetail?: (data: RodDetailData) => void;
  /** 发动者卡牌金色脉冲高亮 cardId */
  highlightCardId?: string | null;
  /** 赛制累计总积分（有值时在头像旁展示徽章） */
  totalScore?: number;
  /** 当前活跃聊天气泡 */
  bubble?: ChatMessage | null;
}

export function Seat({
  player,
  isLocal,
  highlighted = false,
  onClick,
  onOpenDetail,
  highlightCardId = null,
  totalScore,
  bubble = null,
}: SeatProps) {
  const mobile = useIsMobile();
  const meta = STATUS_META[seatStatus(player)];
  const status = seatStatus(player);

  if (mobile) {
    return (
      <div
        onClick={onClick}
        className={`relative flex flex-col items-center rounded-2xl px-2 py-1.5 glass transition flex-1 min-w-0 max-w-[48%] md:max-w-none md:flex-none md:min-w-[132px]
          ${highlighted ? '!border-amber-300 cursor-pointer animate-target-glow' : ''}`}
      >
        {bubble && <AvatarBubble message={bubble} offsetY={30} />}

        {/* 顶部一行：头像 20px + 昵称单行省略 + 状态小圆点 */}
        <div className="flex items-center gap-1.5 w-full">
          <div className="relative shrink-0">
            <div className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-black shadow-inner ring-1 ring-white/20 bg-gradient-to-br from-indigo-400 to-fuchsia-600 text-white">
              {player.name.slice(0, 1)}
            </div>
            {totalScore !== undefined && (
              <span className="absolute -bottom-2 left-1/2 -translate-x-1/2 whitespace-nowrap text-[9px] font-black px-1 py-px rounded-full bg-amber-500/90 text-amber-950 shadow">
                🏆{totalScore}
              </span>
            )}
          </div>
          <div className="min-w-0 flex-1 text-xs font-bold truncate text-white/90">
            {player.name}
          </div>
          <span
            className={`w-1.5 h-1.5 rounded-full shrink-0 ${meta.dot} ${status === 'thinking' ? 'animate-pulse' : ''}`}
          />
        </div>

        {/* 中间：横向叠放迷你手牌（36×52，-12px 重叠） */}
        <div className="flex items-center justify-center -space-x-3 mt-1">
          {player.hand.map((h, i) => {
            const detail = rodDetailFrom(h.card, h.rodTriggered);
            return (
              <CardView
                key={`${player.id}-${i}`}
                card={h.card}
                voided={h.voided}
                size="xxs"
                dealIn
                onClick={detail && onOpenDetail ? () => onOpenDetail(detail) : undefined}
                pulse={h.card != null && h.card.id === highlightCardId}
              />
            );
          })}
        </div>

        {/* 底部一行：明面点数 */}
        <div className="flex items-center gap-1 mt-1 h-4">
          <span className="text-base font-black leading-none tabular-nums text-transparent bg-clip-text bg-gradient-to-b from-yellow-100 via-amber-300 to-amber-500 drop-shadow">
            {player.displayTotal}
          </span>
          <span className="text-[10px] text-amber-200/70">点</span>
          {player.hasUnvoidedSpecial && player.status !== 'busted' && (
            <span className="inline-flex items-center text-[9px] px-1.5 py-0.5 rounded-full text-amber-100 gold-shield animate-shield-pulse">
              👑20
            </span>
          )}
        </div>
      </div>
    );
  }

  return (
    <div
      onClick={onClick}
      className={`relative flex flex-col items-center gap-2.5 rounded-2xl px-3 py-3 min-w-[132px] glass transition
        ${isLocal ? '!border-amber-300/50' : ''}
        ${highlighted ? '!border-amber-300 cursor-pointer animate-target-glow' : ''}`}
    >
      {bubble && <AvatarBubble message={bubble} offsetY={38} />}
      <div className="flex items-center gap-2 self-stretch">
        <div className="relative shrink-0">
          <div
            className={`w-10 h-10 rounded-full flex items-center justify-center text-base font-black shadow-inner ring-1 ring-white/20
              ${isLocal ? 'bg-gradient-to-br from-amber-300 to-yellow-600 text-amber-950' : 'bg-gradient-to-br from-indigo-400 to-fuchsia-600 text-white'}`}
          >
            {player.name.slice(0, 1)}
          </div>
          {totalScore !== undefined && (
            <span className="absolute -bottom-2 left-1/2 -translate-x-1/2 whitespace-nowrap text-[10px] font-black px-1.5 py-px rounded-full bg-amber-500/90 text-amber-950 shadow">
              🏆 {totalScore}分
            </span>
          )}
        </div>
        <div className="min-w-0">
          <div className="text-sm font-bold truncate text-white/90">
            {player.name}
            {isLocal && <span className="text-amber-300 ml-1">· 你</span>}
          </div>
          <span
            className={`inline-flex items-center gap-1.5 text-[11px] px-2 py-0.5 rounded-full border ${meta.badge}`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${meta.dot} ${seatStatus(player) === 'thinking' ? 'animate-pulse' : ''}`}
            />
            {meta.label}
          </span>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-1.5">
        {player.hand.map((h, i) => {
          const detail = rodDetailFrom(h.card, h.rodTriggered);
          return (
            <CardView
              key={`${player.id}-${i}`}
              card={h.card}
              voided={h.voided}
              size="md"
              dealIn
              onClick={detail && onOpenDetail ? () => onOpenDetail(detail) : undefined}
              pulse={h.card != null && h.card.id === highlightCardId}
            />
          );
        })}
      </div>

      <div className="flex items-center gap-2 h-7">
        <span className="text-2xl font-black leading-none tabular-nums text-transparent bg-clip-text bg-gradient-to-b from-yellow-100 via-amber-300 to-amber-500 drop-shadow">
          {player.displayTotal}
        </span>
        <span className="text-[11px] text-amber-200/70 self-end mb-0.5">点</span>
        {player.hasUnvoidedSpecial && player.status !== 'busted' && (
          <span className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full text-amber-100 gold-shield animate-shield-pulse">
            👑 锁定 20
          </span>
        )}
      </div>
    </div>
  );
}
