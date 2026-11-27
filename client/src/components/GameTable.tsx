import { useEffect, useState } from 'react';
import {
  currentRoundNumber,
  seriesRounds,
  type ChatMessage,
  type PlayerAction,
  type PublicGameView,
  type SeriesState,
} from '@card21/shared';
import { CardView } from './CardView';
import { Seat } from './Seat';
import { ResultPanel } from './ResultPanel';
import { CompassDeck } from './CompassDeck';
import { SoundToggle } from './SoundToggle';
import { ThemeSwitcher } from './ThemeSwitcher';
import { AvatarBubble } from './AvatarBubble';
import { useGameSounds } from '../game/useGameSounds';
import { rodDetailFrom, type RodDetailData } from './CardDetailModal';
import { STATUS_META, seatStatus } from './status';

interface GameTableProps {
  view: PublicGameView;
  localId: string;
  myTurn: boolean;
  onAction?: (action: PlayerAction) => void;
  onRevealHole?: () => void;
  /** 指向性技能的可选目标（金色高亮） */
  pendingTargets?: string[] | null;
  onPickTarget?: (id: string) => void;
  /** 点击罗德牌查看详情 */
  onOpenDetail?: (data: RodDetailData) => void;
  roomCode?: string;
  deadline?: number | null;
  onBackToLobby?: () => void;
  onRematch?: () => void;
  rodActive?: boolean;
  /** 待决策（是否发动）的罗德牌 cardId */
  pendingDecisionCardId?: string | null;
  /** 快捷发动（等同点击【发动】） */
  onActivate?: () => void;
  /** 快捷跳过（等同点击【不发动】） */
  onDecline?: () => void;
  /** 赛制累计状态（BO1/BO3/BO5） */
  series?: SeriesState;
  /** 当前轮（已结算时）每位玩家得分 */
  roundPoints?: Record<string, number>;
  /** 当前轮已结算且整场打满 */
  isFinal?: boolean;
  /** 进入下一轮（非最终轮结算后） */
  onNextRound?: () => void;
  /** 各玩家当前活跃聊天气泡（由外层 useChatBubbles 提供） */
  bubbles?: Record<string, ChatMessage>;
}

export function GameTable({
  view,
  localId,
  myTurn,
  onAction,
  onRevealHole,
  pendingTargets = null,
  onPickTarget,
  onOpenDetail,
  roomCode,
  deadline = null,
  onBackToLobby,
  onRematch,
  rodActive = false,
  pendingDecisionCardId = null,
  onActivate,
  onDecline,
  series,
  roundPoints = {},
  isFinal = false,
  onNextRound,
  bubbles = {},
}: GameTableProps) {
  const local = view.players.find((p) => p.id === localId)!;
  const opponents = view.players.filter((p) => p.id !== localId);
  const settled = view.phase === 'settled';
  const hasDecision = pendingDecisionCardId != null;

  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (deadline == null) return;
    const t = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(t);
  }, [deadline]);
  const remaining = deadline == null ? null : Math.max(0, Math.ceil((deadline - now) / 1000));

  useGameSounds(view, localId);

  const localMeta = STATUS_META[seatStatus(local)];
  const highlightCardId = view.pending?.kind === 'announce' ? view.pending.cardId : null;

  return (
    <div className="relative w-full max-w-5xl mx-auto h-full min-h-0">
      <div className="relative flex flex-col w-full h-full table-frame rounded-3xl overflow-hidden">
        <CompassDeck />

        {/* 顶栏：房间信息与回合状态 */}
        <header className="relative z-10 mx-2 mt-2 md:mx-3 md:mt-3 rounded-2xl glass">
          {/* 移动端：单行精简胶囊 + 纯图标按钮 */}
          <div className="md:hidden flex items-center justify-between gap-2 px-3 py-1.5 whitespace-nowrap">
            <span className="min-w-0 truncate text-xs font-black tracking-wide text-amber-100/90 tabular-nums">
              21点{rodActive ? ' · 罗德' : ''} · 第{view.round}轮
              {!settled && remaining != null ? ` · ${remaining}s` : ''}
            </span>
            <div className="flex items-center gap-1.5 shrink-0">
              <SoundToggle compact />
              <ThemeSwitcher compact />
            </div>
          </div>

          {/* 桌面端：完整信息布局 */}
          <div className="hidden md:flex items-center justify-between gap-3 px-4 py-3">
            <div className="flex items-center gap-3">
              <h1 className="text-lg font-black tracking-wide text-transparent bg-clip-text bg-gradient-to-b from-yellow-100 via-amber-300 to-amber-600">
                21点
              </h1>
              {rodActive && (
                <span className="text-xs px-2 py-1 rounded-lg bg-violet-500/20 border border-violet-300/30 text-violet-200">
                  罗德秘仪
                </span>
              )}
              {series && series.format !== 'BO1' && (
                <span className="text-xs px-2 py-1 rounded-lg bg-amber-500/15 border border-amber-300/30 text-amber-200 font-semibold tabular-nums">
                  {series.format} · 第 {currentRoundNumber(series)} / {seriesRounds(series.format)} 轮
                </span>
              )}
              {roomCode && (
                <span className="text-xs px-2 py-1 rounded-lg bg-black/20 border border-amber-300/20 text-amber-100/80">
                  房间 <b className="text-amber-200">{roomCode}</b>
                </span>
              )}
            </div>
            <div className="flex items-center gap-3">
              <span className="text-sm text-white/70">
                {settled ? '结算' : `第 ${view.round} 轮 · 要牌阶段`}
              </span>
              {!settled && remaining != null && (
                <span
                  className={`text-sm font-bold tabular-nums px-2 py-0.5 rounded-lg ${
                    remaining <= 5 ? 'text-rose-300 bg-rose-500/20' : 'text-amber-100 bg-black/20'
                  }`}
                >
                  {remaining}s
                </span>
              )}
              <SoundToggle />
              <ThemeSwitcher compact />
            </div>
          </div>
        </header>

        {/* 中央：其他玩家座位区 */}
        <main className="relative z-10 flex-1 min-h-0 flex flex-col">
          <div className="flex items-stretch justify-center gap-2 w-full px-2 md:flex-wrap md:items-start md:gap-3 md:px-4 md:py-4">
            {opponents.map((p) => (
              <Seat
                key={p.id}
                player={p}
                isLocal={false}
                highlighted={pendingTargets?.includes(p.id) ?? false}
                onClick={onPickTarget ? () => onPickTarget(p.id) : undefined}
                onOpenDetail={onOpenDetail}
                highlightCardId={highlightCardId}
                totalScore={series ? series.totals[p.id] : undefined}
                bubble={bubbles[p.id] ?? null}
              />
            ))}
          </div>
        </main>

        {/* 底部：本地玩家手牌与操作 */}
        <footer className="relative z-10 px-3 pb-4 pt-3 md:px-4 md:pb-5 md:pt-2 bg-gradient-to-t from-black/50 via-black/20 to-transparent">
          <div className="relative flex items-center justify-center gap-2.5 mb-3">
            {bubbles[localId] && <AvatarBubble message={bubbles[localId]} offsetY={46} />}
            <span
              className={`inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full border glass ${localMeta.badge}`}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${localMeta.dot}`} />
              {localMeta.label}
            </span>
            {series && series.format !== 'BO1' && (
              <span className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-full font-black bg-amber-500/90 text-amber-950 shadow">
                🏆 {series.totals[localId] ?? 0}分
              </span>
            )}
            <span className="text-3xl font-black leading-none tabular-nums text-transparent bg-clip-text bg-gradient-to-b from-yellow-100 via-amber-300 to-amber-500 drop-shadow">
              {local.displayTotal}
            </span>
            <span className="text-xs text-amber-200/70 self-end mb-0.5">点</span>
            {local.hasUnvoidedSpecial && local.status !== 'busted' && (
              <span className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-full text-amber-100 gold-shield animate-shield-pulse">
                👑 锁定 20
              </span>
            )}
          </div>

          <div className={`flex items-end justify-center ${hasDecision ? 'min-h-[12.5rem]' : 'min-h-[9.5rem]'}`}>
            {local.hand.map((h, i) => {
              const n = local.hand.length;
              const mid = (n - 1) / 2;
              const spread = Math.min(6, 60 / Math.max(1, n - 1));
              const rot = (i - mid) * spread;
              const detail = rodDetailFrom(h.card, h.rodTriggered);
              const isDecision = h.card != null && h.card.id === pendingDecisionCardId;
              return (
                <div
                  key={`${local.id}-${i}`}
                  className="origin-bottom relative"
                  style={{
                    transform: `rotate(${rot}deg) translateY(${Math.abs(rot) * 0.7}px)`,
                    marginLeft: i === 0 ? 0 : -36,
                  }}
                >
                  {isDecision && (
                    <div className="absolute -top-11 left-1/2 -translate-x-1/2 z-30 flex gap-1.5">
                      <button
                        type="button"
                        onClick={onActivate}
                        className="mini-decision-btn mini-activate"
                      >
                        发动
                      </button>
                      <button
                        type="button"
                        onClick={onDecline}
                        className="mini-decision-btn mini-decline"
                      >
                        跳过
                      </button>
                    </div>
                  )}
                  {isDecision && <span className="decision-badge">✦ 点击响应</span>}
                  <CardView
                    card={h.card}
                    voided={h.voided}
                    size="lg"
                    dealIn
                    isOwnHole={h.card != null && !h.faceUp}
                    onClick={detail && onOpenDetail ? () => onOpenDetail(detail) : undefined}
                    pulse={h.card != null && h.card.id === highlightCardId}
                    decision={isDecision}
                  />
                </div>
              );
            })}
          </div>

          {onRevealHole && local.hand[0] && !local.hand[0].faceUp && !settled && (
            <div className="flex justify-center mt-3">
              <button
                onClick={onRevealHole}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold text-indigo-100 bg-indigo-500/25 hover:bg-indigo-500/35 border border-indigo-300/40 transition"
              >
                👁 掀开暗牌
              </button>
            </div>
          )}

          <div className="flex items-center justify-center gap-5 mt-5">
            {!settled && (
              <>
                <button
                  disabled={!myTurn}
                  onClick={() => onAction?.('hit')}
                  className="btn3d btn-hit px-11 py-3.5 text-lg sm:px-14"
                >
                  要牌
                </button>
                <button
                  disabled={!myTurn}
                  onClick={() => onAction?.('stand')}
                  className="btn3d btn-stand px-11 py-3.5 text-lg sm:px-14"
                >
                  停牌
                </button>
              </>
            )}
          </div>
        </footer>

        <div className="vignette" />

        {settled && view.settlement && (
          <ResultPanel
            view={view}
            localId={localId}
            onRematch={onRematch}
            onBackToLobby={onBackToLobby}
            onOpenDetail={onOpenDetail}
            series={series}
            roundPoints={roundPoints}
            isFinal={isFinal}
            onNextRound={onNextRound}
          />
        )}

      </div>
    </div>
  );
}
