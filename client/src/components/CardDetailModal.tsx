import type { ReactNode } from 'react';
import { ROD_BY_ID, ROD_SERIES_LABEL, type Card, type RodId, type RodSeries } from '@card21/shared';
import { RodFace } from '../rod/faces';

const PASSIVE_IDS = new Set<RodId>(['1-7', '1-8', '1-11', '1-16', '1-17']);

/** 由一张牌计算详情数据；非罗德牌返回 null */
export function rodDetailFrom(card: Card | null, rodTriggered?: boolean): RodDetailData | null {
  if (!card || card.kind !== 'rod') return null;
  let status: RodDetailStatus;
  if (rodTriggered) status = PASSIVE_IDS.has(card.rodId) ? 'passive' : 'triggered';
  else status = 'idle';
  return { rodId: card.rodId, value: card.value, status };
}

export type RodDetailStatus = 'idle' | 'triggered' | 'passive';

export interface RodDetailData {
  rodId: RodId;
  /** 当前生效点数（可能被效果调整） */
  value: number;
  status: RodDetailStatus;
}

const SUIT_LABEL: Record<string, string> = {
  moon: '月亮',
  star: '星辰',
  sun: '太阳',
  flower: '花朵',
};

const STATUS_LABEL: Record<RodDetailStatus, { label: string; cls: string }> = {
  idle: { label: '未发动', cls: 'text-white/60 border-white/20 bg-white/5' },
  triggered: { label: '已发动', cls: 'text-amber-200 border-amber-300/50 bg-amber-400/15' },
  passive: { label: '被动生效中', cls: 'text-sky-200 border-sky-300/50 bg-sky-400/15' },
};

const SERIES_TAG_CLS: Record<RodSeries, string> = {
  origin: 'text-violet-200 border-violet-300/50 bg-violet-500/15',
  steam: 'text-amber-200 border-amber-300/50 bg-amber-500/10',
  arcana: 'text-sky-200 border-sky-300/40 bg-sky-500/10',
};

const KEYWORDS = [
  '二十面骰',
  '六面骰',
  '弃牌堆',
  '21点',
  '20点',
  '国王',
  '皇后',
  '太阳',
  '月亮',
  '星辰',
  '花朵',
  '锁定',
  '暗牌',
  '明牌',
  '爆牌',
  '停牌',
  '要牌',
  '护盾',
  '胜利',
];

/** 对规则正文中的核心关键词做金色加粗高亮 */
function highlightRule(text: string): ReactNode[] {
  const pattern = new RegExp(`(${KEYWORDS.map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'g');
  const parts = text.split(pattern);
  return parts.map((part, i) =>
    KEYWORDS.includes(part) ? (
      <b key={i} className="text-amber-300 font-bold">
        {part}
      </b>
    ) : (
      <span key={i}>{part}</span>
    ),
  );
}

interface CardDetailModalProps {
  data: RodDetailData | null;
  onClose: () => void;
  /** 待决策（是否发动）状态下提供的发动/不发动回调 */
  onActivate?: () => void;
  onDecline?: () => void;
  /** 主动卡（创始·时间）在决策阶段可点击发动 */
  onActivateActive?: () => void;
}

/** 全局卡牌详情检查器（点击遮罩或 ✕ 关闭） */
export function CardDetailModal({ data, onClose, onActivate, onDecline, onActivateActive }: CardDetailModalProps) {
  if (!data) return null;
  const def = ROD_BY_ID[data.rodId];
  const status = STATUS_LABEL[data.status];
  const modified = data.value !== def.baseValue;

  return (
    <div
      className="absolute inset-0 z-[60] flex items-start justify-center bg-black/45 p-4 pt-14 sm:pt-20 animate-pop-in"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-3xl glass p-5 sm:p-6 flex flex-col gap-4 max-h-full overflow-y-auto shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <span className="text-xs text-white/40 tracking-widest">卡 牌 详 情</span>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-white/80 flex items-center justify-center transition"
          >
            ✕
          </button>
        </div>

        <div className="flex flex-col sm:flex-row gap-5">
          {/* 左侧：高清卡面 */}
          <div className="shrink-0 self-center sm:self-start">
            <div
              className="w-40 sm:w-48 aspect-[3/4] rounded-xl"
              style={{ boxShadow: '0 16px 40px rgba(0,0,0,0.6)' }}
            >
              <RodFace rodId={def.rodId} />
            </div>
          </div>

          {/* 右侧：档案与效果 */}
          <div className="flex-1 min-w-0 flex flex-col gap-3">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[11px] px-2 py-0.5 rounded-full border border-amber-300/40 bg-amber-400/10 text-amber-200">
                罗德秘仪 · 牌组 1
              </span>
              <span className={`text-[11px] px-2 py-0.5 rounded-full border ${SERIES_TAG_CLS[def.series]}`}>
                {ROD_SERIES_LABEL[def.series]}系列
              </span>
            </div>

            <h2 className="serif-gold text-xl sm:text-2xl font-bold leading-tight">
              {def.name}
            </h2>

            {/* 属性与实时状态 */}
            <div className="flex items-center gap-2 flex-wrap">
              {def.rank ? (
                <span className="text-xs px-2 py-1 rounded-lg bg-black/25 border border-white/15 text-white/70">
                  {SUIT_LABEL[def.suit]} · {def.baseValue}点
                </span>
              ) : (
                <span className="text-xs px-2 py-1 rounded-lg bg-black/25 border border-white/15 text-white/70">
                  {def.replacesKing ? '国王' : '皇后'}
                </span>
              )}
              {modified && (
                <span className="text-xs px-2 py-1 rounded-lg font-bold text-amber-950 bg-gradient-to-b from-yellow-200 to-amber-400 shadow-[0_0_12px_rgba(245,197,66,0.5)]">
                  当前生效 {data.value} 点
                </span>
              )}
              <span className={`text-xs px-2 py-1 rounded-full border ${status.cls}`}>{status.label}</span>
            </div>

            <div className="h-px bg-gradient-to-r from-transparent via-amber-300/40 to-transparent" />

            <p className="text-sm text-white/75 leading-relaxed">{highlightRule(def.rule)}</p>

            {onActivate && onDecline && (
              <div className="flex items-center gap-3 pt-1">
                <button
                  onClick={onActivate}
                  className="inline-flex items-center gap-1.5 px-7 py-2.5 rounded-xl font-black text-base text-amber-950 bg-gradient-to-b from-yellow-200 to-amber-400 shadow-[0_4px_0_#a16207,0_0_20px_rgba(245,197,66,0.4)] hover:brightness-105 active:translate-y-0.5 transition"
                >
                  ✨ 发动效果
                </button>
                <button
                  onClick={onDecline}
                  className="inline-flex items-center px-6 py-2.5 rounded-xl font-bold text-base text-emerald-100 bg-emerald-600/25 hover:bg-emerald-600/35 border border-emerald-300/40 shadow-[0_4px_0_rgba(6,95,70,0.55)] active:translate-y-0.5 transition"
                >
                  不发动
                </button>
              </div>
            )}

            {onActivateActive && (
              <div className="flex items-center gap-3 pt-1">
                <button
                  onClick={onActivateActive}
                  className="inline-flex items-center gap-1.5 px-7 py-2.5 rounded-xl font-black text-base text-amber-950 bg-gradient-to-b from-yellow-200 to-amber-400 shadow-[0_4px_0_#a16207,0_0_20px_rgba(245,197,66,0.4)] hover:brightness-105 active:translate-y-0.5 transition"
                >
                  ✨ 发动（重置手牌）
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
