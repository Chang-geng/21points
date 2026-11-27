import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import {
  championIds,
  compareScore,
  finalRanking,
  seriesRounds,
  type PublicGameView,
  type PublicSettlementView,
  type Score,
  type SeriesState,
} from '@card21/shared';
import { CardView } from './CardView';
import { rodDetailFrom, type RodDetailData } from './CardDetailModal';
import { newMatchId, statsManager, type MatchOutcome, type MatchResult, type RecordResult } from '../utils/statsManager';

interface ResultPanelProps {
  view: PublicGameView;
  localId: string;
  onRematch?: () => void;
  onBackToLobby?: () => void;
  onOpenDetail?: (data: RodDetailData) => void;
  /** 赛制累计状态（含当前轮） */
  series?: SeriesState;
  /** 当前轮每位玩家得分 */
  roundPoints?: Record<string, number>;
  /** 当前轮已结算且整场打满 */
  isFinal?: boolean;
  /** 进入下一轮 */
  onNextRound?: () => void;
}

/** 按牌数计算每张牌的重叠量，使整行手牌始终在 ~160px 内排开（不溢出） */
function spreadOverlap(count: number): number {
  if (count <= 2) return 0;
  const cardW = 40;
  const target = 160;
  const needed = (count * cardW - target) / (count - 1);
  return Math.max(0, Math.min(30, Math.round(needed)));
}

function outcomeOf(me: PublicSettlementView): MatchOutcome {
  const outcome: MatchOutcome = { result: me.result };
  if (me.result === 'win') {
    if (me.score.kind === 'twentyone') outcome.winKind = 'twentyone';
    else if (me.score.kind === 'king20' || me.score.kind === 'queen20') outcome.winKind = 'royal20';
    else outcome.winKind = 'normal';
  } else if (me.result === 'lose') {
    outcome.busted = me.score.kind === 'bust';
  }
  return outcome;
}

/** 牌型定级徽章 */
function badgeOf(score: Score): { label: string; cls: string } {
  switch (score.kind) {
    case 'twentyone':
      return { label: '✨ 21点', cls: 'text-yellow-100 border-yellow-300/50 bg-yellow-400/15' };
    case 'king20':
      return { label: '👑 国王 20点', cls: 'text-amber-100 border-amber-300/50 bg-amber-400/15' };
    case 'queen20':
      return { label: '👸 皇后 20点', cls: 'text-rose-100 border-rose-300/50 bg-rose-400/15' };
    case 'bust':
      return { label: '💥 爆牌', cls: 'text-white/60 border-white/20 bg-white/5' };
    case 'normal':
      return { label: `${score.value}点`, cls: 'text-sky-100 border-sky-300/50 bg-sky-400/15' };
  }
}

/** 竞争排名（并列共享名次，后续顺延） */
function computeRanks(entries: PublicSettlementView[]): number[] {
  const sorted = entries.slice().sort((a, b) => compareScore(b.score, a.score));
  const ranks: number[] = [];
  for (let i = 0; i < sorted.length; i++) {
    if (i === 0) ranks.push(1);
    else if (compareScore(sorted[i].score, sorted[i - 1].score) === 0) ranks.push(ranks[i - 1]);
    else ranks.push(i + 1);
  }
  return ranks;
}

function RowShell({ isMe, children }: { isMe: boolean; children: ReactNode }) {
  return (
    <div
      className={`flex items-center gap-2 sm:gap-3 rounded-2xl border px-3 py-2 ${
        isMe ? 'border-amber-300/40 bg-amber-400/10' : 'border-white/10 bg-white/5'
      }`}
    >
      {children}
    </div>
  );
}

function RankBadge({ rank }: { rank: number }) {
  return (
    <div
      className={`shrink-0 w-7 h-7 rounded-full flex items-center justify-center text-sm ${
        rank === 1
          ? 'bg-gradient-to-br from-yellow-200 to-amber-500 text-amber-950 shadow-[0_0_12px_rgba(245,197,66,0.5)]'
          : 'bg-black/25 border border-white/15 text-white/60'
      }`}
    >
      {rank === 1 ? '👑' : rank}
    </div>
  );
}

function RevealedHand({ entry, onOpenDetail }: { entry: PublicSettlementView; onOpenDetail?: (d: RodDetailData) => void }) {
  const overlap = spreadOverlap(entry.revealedHand.length);
  return (
    <div className="flex-1 min-w-0 flex items-center justify-center">
      {entry.revealedHand.map((h, j) => {
        const detail = rodDetailFrom(h.card, h.rodTriggered);
        return (
          <div key={j} className="relative shrink-0" style={{ marginLeft: j === 0 ? 0 : -overlap, zIndex: j }}>
            <CardView
              card={h.card}
              voided={h.voided}
              size="xs"
              onClick={detail && onOpenDetail ? () => onOpenDetail(detail) : undefined}
            />
            {j === 0 && (
              <span className="absolute -top-1.5 -right-1.5 z-10 text-[8px] font-bold px-1 py-px rounded bg-indigo-600/90 text-white border border-amber-300/60 whitespace-nowrap">
                暗牌
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
}

/** 生涯战绩与连胜（整场锦标赛只记录一次） */
function useMatchRecord(me: PublicSettlementView | undefined, isRod: boolean, outcome: MatchOutcome | null) {
  const [record, setRecord] = useState<RecordResult | null>(null);
  const matchIdRef = useRef<string | null>(null);
  if (matchIdRef.current === null) matchIdRef.current = newMatchId();
  const recordedRef = useRef(false);

  useLayoutEffect(() => {
    if (recordedRef.current || !me || isRod || !outcome) return;
    recordedRef.current = true;
    setRecord(statsManager.recordMatchResult(matchIdRef.current!, outcome));
  }, [me, isRod, outcome]);

  return record;
}

function StreakCapsules({ record, isRod }: { record: RecordResult | null; isRod: boolean }) {
  if (isRod) return null;
  const stats = record?.stats ?? statsManager.getStats();
  const winRate = stats.totalGames > 0 ? Math.round((stats.wins / stats.totalGames) * 100) : 0;
  return (
    <div className="flex items-center justify-center gap-3">
      <span className="capsule-gold text-xs px-3 py-1 rounded-full">
        当前连胜 <b className="text-amber-200">{stats.currentStreak}</b>
      </span>
      <span className="capsule-gold text-xs px-3 py-1 rounded-full">
        生涯胜率 <b className="text-amber-200">{winRate}%</b>
      </span>
    </div>
  );
}

export function ResultPanel({
  view,
  localId,
  onRematch,
  onBackToLobby,
  onOpenDetail,
  series,
  roundPoints = {},
  isFinal = false,
  onNextRound,
}: ResultPanelProps) {
  const multiRound = series != null && series.format !== 'BO1';

  if (multiRound && !isFinal) {
    return (
      <RoundSettlePanel
        view={view}
        localId={localId}
        onOpenDetail={onOpenDetail}
        series={series!}
        roundPoints={roundPoints}
        onNextRound={onNextRound}
      />
    );
  }
  if (multiRound && isFinal) {
    return (
      <TournamentPodium
        view={view}
        localId={localId}
        onRematch={onRematch}
        onBackToLobby={onBackToLobby}
        series={series!}
      />
    );
  }
  return (
    <ClassicPanel
      view={view}
      localId={localId}
      onRematch={onRematch}
      onBackToLobby={onBackToLobby}
      onOpenDetail={onOpenDetail}
    />
  );
}

/** BO1：单局即整场，沿用原有胜负横幅 + 手牌排行榜 + 生涯战绩 */
function ClassicPanel({ view, localId, onRematch, onBackToLobby, onOpenDetail }: Omit<ResultPanelProps, 'series' | 'roundPoints' | 'isFinal' | 'onNextRound'>) {
  const me = view.settlement?.find((s) => s.playerId === localId);
  const isRod = view.rodActive;
  const record = useMatchRecord(me, isRod, me ? outcomeOf(me) : null);

  const stats = record?.stats ?? statsManager.getStats();
  const newRecord = record?.newRecord ?? false;
  const result = me?.result ?? 'draw';

  const entries = (view.settlement ?? []).slice().sort((a, b) => compareScore(b.score, a.score));
  const ranks = computeRanks(entries);

  const showStreak = result === 'win' && stats.currentStreak >= 2;
  const showNewRecord = showStreak && newRecord;
  const drawReason = view.allBustDraw ? '全员同时爆牌' : '最高点数相同';

  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/80 backdrop-blur-md p-4 animate-pop-in">
      <div className="w-full max-w-xl rounded-3xl glass p-4 sm:p-6 flex flex-col gap-4 max-h-full overflow-y-auto shadow-2xl">
        <div className="text-center">
          {result === 'win' ? (
            <>
              <h2 className="serif-gold-shimmer text-2xl sm:text-3xl font-bold">✦ 本局胜利 ✦</h2>
              <div className="mt-2 flex items-center justify-center gap-2 flex-wrap">
                {showStreak && (
                  <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-sm font-black text-amber-100 bg-gradient-to-r from-orange-500/30 to-amber-500/20 border border-orange-300/50 shadow-[0_0_16px_rgba(251,146,60,0.35)] animate-streak-bounce">
                    🔥 {stats.currentStreak} 连胜
                  </span>
                )}
                {showNewRecord && (
                  <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-black tracking-wider text-amber-950 bg-gradient-to-b from-yellow-200 to-amber-400 shadow-[0_0_14px_rgba(245,197,66,0.6)]">
                    NEW RECORD!
                  </span>
                )}
              </div>
            </>
          ) : result === 'draw' ? (
            <>
              <h2 className="serif-gold text-2xl sm:text-3xl font-bold text-sky-200">⚖ 势均力敌 · 平局 ⚖</h2>
              <p className="mt-1.5 text-xs text-white/50 tracking-widest">{drawReason}</p>
            </>
          ) : (
            <h2 className="text-2xl sm:text-3xl font-bold text-transparent bg-clip-text bg-gradient-to-b from-violet-200 via-indigo-300 to-slate-400">
              ☾ 遗憾落败 ☾
            </h2>
          )}
        </div>

        <div className="flex flex-col gap-2">
          {entries.map((e, i) => {
            const isMe = e.playerId === localId;
            return (
              <RowShell key={e.playerId} isMe={isMe}>
                <RankBadge rank={ranks[i]} />
                <div className="w-14 sm:w-20 shrink-0 text-sm font-semibold truncate">
                  {e.name}
                  {isMe && <span className="text-amber-300"> · 你</span>}
                </div>
                <RevealedHand entry={e} onOpenDetail={onOpenDetail} />
                <span className={`shrink-0 inline-block text-xs px-2 py-1 rounded-full border whitespace-nowrap ${badgeOf(e.score).cls}`}>
                  {badgeOf(e.score).label}
                </span>
              </RowShell>
            );
          })}
        </div>

        <div className="flex flex-col gap-3">
          <StreakCapsules record={record} isRod={isRod} />
          <div className="flex gap-3 justify-center">
            {onBackToLobby && (
              <button onClick={onBackToLobby} className="px-5 py-2.5 rounded-xl font-bold bg-white/10 hover:bg-white/15 border border-white/15 text-white transition">
                返回大厅
              </button>
            )}
            {onRematch && (
              <button onClick={onRematch} className="btn3d btn-hit px-6 py-2.5">
                再来一局
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/** BO3/BO5 单轮小结算：手牌排行榜 + 本轮得分 / 累计总分 + 进入下一轮 */
function RoundSettlePanel({
  view,
  localId,
  onOpenDetail,
  series,
  roundPoints,
  onNextRound,
}: {
  view: PublicGameView;
  localId: string;
  onOpenDetail?: (d: RodDetailData) => void;
  series: SeriesState;
  roundPoints: Record<string, number>;
  onNextRound?: () => void;
}) {
  const entries = (view.settlement ?? []).slice().sort((a, b) => compareScore(b.score, a.score));
  const ranks = computeRanks(entries);
  const nextRound = series.played + 1;
  const total = seriesRounds(series.format);

  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/80 backdrop-blur-md p-4 animate-pop-in">
      <div className="w-full max-w-xl rounded-3xl glass p-4 sm:p-6 flex flex-col gap-4 max-h-full overflow-y-auto shadow-2xl">
        <div className="text-center">
          <h2 className="serif-gold text-2xl sm:text-3xl font-bold">第 {series.played} 轮结束</h2>
          <p className="mt-1.5 text-xs text-white/50 tracking-widest">
            {series.format} · {series.played} / {total} 轮
          </p>
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex items-center px-3 text-[11px] text-white/40">
            <span className="w-7 shrink-0" />
            <span className="w-14 sm:w-20 shrink-0">玩家</span>
            <span className="flex-1 text-center">手牌</span>
            <span className="w-14 shrink-0 text-center">本轮</span>
            <span className="w-14 shrink-0 text-center">累计</span>
          </div>
          {entries.map((e, i) => {
            const isMe = e.playerId === localId;
            const pts = roundPoints[e.playerId] ?? 0;
            const totalPts = series.totals[e.playerId] ?? 0;
            return (
              <RowShell key={e.playerId} isMe={isMe}>
                <RankBadge rank={ranks[i]} />
                <div className="w-14 sm:w-20 shrink-0 text-sm font-semibold truncate">
                  {e.name}
                  {isMe && <span className="text-amber-300"> · 你</span>}
                </div>
                <RevealedHand entry={e} onOpenDetail={onOpenDetail} />
                <div className="w-14 shrink-0 text-center">
                  <span className="text-xs font-black text-amber-200">+{pts}分</span>
                </div>
                <div className="w-14 shrink-0 text-center">
                  <span className="text-xs font-black text-white/80">{totalPts}分</span>
                </div>
              </RowShell>
            );
          })}
        </div>

        {onNextRound ? (
          <div className="flex justify-center">
            <button onClick={onNextRound} className="btn3d btn-hit px-6 py-3">
              进入下一轮（第 {nextRound}/{total} 轮）
            </button>
          </div>
        ) : (
          <div className="text-center text-sm text-white/50">等待房主进入下一轮…</div>
        )}
      </div>
    </div>
  );
}

/** 最终锦标赛颁奖台：冠军/亚军/季军 + 各轮得分明细 + 生涯战绩（只记录一次） */
function TournamentPodium({
  view,
  localId,
  onRematch,
  onBackToLobby,
  series,
}: {
  view: PublicGameView;
  localId: string;
  onRematch?: () => void;
  onBackToLobby?: () => void;
  series: SeriesState;
}) {
  const ids = view.players.map((p) => p.id);
  const nameOf = (id: string) => view.players.find((p) => p.id === id)?.name ?? id;
  const ranking = finalRanking(series, ids);
  const champions = championIds(series, ids);
  const me = view.settlement?.find((s) => s.playerId === localId);

  // 冠军判定：最终总分第一记一胜，并列第一记平局，其余记负
  const myResult: MatchResult = champions.includes(localId)
    ? champions.length === 1
      ? 'win'
      : 'draw'
    : 'lose';
  const record = useMatchRecord(me, view.rodActive, { result: myResult });

  const stats = record?.stats ?? statsManager.getStats();
  const newRecord = record?.newRecord ?? false;
  const showStreak = myResult === 'win' && stats.currentStreak >= 2;

  // 颁奖名次（并列共享奖牌，后续顺延）
  const podium: { playerId: string; total: number; place: number }[] = [];
  for (let i = 0; i < ranking.length; i++) {
    const place = i === 0 || ranking[i].total !== ranking[i - 1].total ? i + 1 : podium[i - 1].place;
    podium.push({ ...ranking[i], place });
  }
  const MEDALS: Record<number, { label: string; emoji: string; cls: string }> = {
    1: { label: '冠军', emoji: '🥇', cls: 'from-yellow-200 to-amber-500 text-amber-950' },
    2: { label: '亚军', emoji: '🥈', cls: 'from-slate-200 to-slate-400 text-slate-800' },
    3: { label: '季军', emoji: '🥉', cls: 'from-orange-300 to-amber-700 text-amber-950' },
  };

  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/80 backdrop-blur-md p-4 animate-pop-in">
      <div className="w-full max-w-xl rounded-3xl glass p-4 sm:p-6 flex flex-col gap-4 max-h-full overflow-y-auto shadow-2xl">
        <div className="text-center">
          <h2 className="serif-gold-shimmer text-2xl sm:text-3xl font-bold">🏆 锦标赛结算</h2>
          <p className="mt-1.5 text-xs text-white/50 tracking-widest">{series.format} · 已打满 {series.played} 轮</p>
        </div>

        {/* 颁奖台 */}
        <div className="grid grid-cols-1 gap-2">
          {podium.map((p) => {
            const medal = MEDALS[p.place];
            const isMe = p.playerId === localId;
            return (
              <div
                key={p.playerId}
                className={`flex items-center gap-3 rounded-2xl border px-3 py-2 ${
                  isMe ? 'border-amber-300/50 bg-amber-400/10' : 'border-white/10 bg-white/5'
                }`}
              >
                <div
                  className={`shrink-0 w-9 h-9 rounded-full flex items-center justify-center text-lg bg-gradient-to-br ${
                    medal ? medal.cls : 'from-slate-500 to-slate-700 text-white/80'
                  }`}
                >
                  {medal ? medal.emoji : p.place}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-bold truncate">
                    {nameOf(p.playerId)}
                    {isMe && <span className="text-amber-300"> · 你</span>}
                  </div>
                  {medal && <div className="text-[11px] text-amber-200/80">{medal.label}</div>}
                </div>
                <div className="text-right shrink-0">
                  <div className="text-xl font-black tabular-nums text-amber-300">{p.total}</div>
                  <div className="text-[10px] text-white/40">总积分</div>
                </div>
              </div>
            );
          })}
        </div>

        {/* 各轮得分明细 */}
        <div className="rounded-2xl border border-white/10 bg-black/20 p-3 overflow-x-auto">
          <table className="w-full text-xs text-white/80">
            <thead>
              <tr className="text-white/40">
                <th className="text-left py-1 pr-2 font-medium">玩家</th>
                {series.history.map((h) => (
                  <th key={h.round} className="text-center py-1 px-1.5 font-medium whitespace-nowrap">
                    第{h.round}轮
                  </th>
                ))}
                <th className="text-center py-1 pl-2 font-medium">总分</th>
              </tr>
            </thead>
            <tbody>
              {ranking.map((r) => (
                <tr key={r.playerId} className={r.playerId === localId ? 'text-amber-200' : ''}>
                  <td className="py-1 pr-2 font-semibold truncate max-w-[96px]">{nameOf(r.playerId)}</td>
                  {series.history.map((h) => (
                    <td key={h.round} className="text-center py-1 px-1.5 tabular-nums">
                      {h.points[r.playerId] ?? 0}
                    </td>
                  ))}
                  <td className="text-center py-1 pl-2 font-black tabular-nums text-amber-300">{r.total}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex flex-col gap-3">
          <StreakCapsules record={record} isRod={view.rodActive} />
          {!view.rodActive && myResult === 'win' && showStreak && (
            <div className="text-center">
              {newRecord && (
                <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-black tracking-wider text-amber-950 bg-gradient-to-b from-yellow-200 to-amber-400 shadow-[0_0_14px_rgba(245,197,66,0.6)]">
                  NEW RECORD!
                </span>
              )}
            </div>
          )}
          <div className="flex gap-3 justify-center">
            {onBackToLobby && (
              <button onClick={onBackToLobby} className="px-5 py-2.5 rounded-xl font-bold bg-white/10 hover:bg-white/15 border border-white/15 text-white transition">
                返回大厅
              </button>
            )}
            {onRematch && (
              <button onClick={onRematch} className="btn3d btn-hit px-6 py-2.5">
                再来一局
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
