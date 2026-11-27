import type { Score } from './types.ts';
import { compareScore } from './scoring.ts';

/**
 * BO1 / BO3 / BO5 多轮积分锦标赛（赛制层）。
 * 每轮小局结算时按「爆牌 0 分 + 未爆牌竞争排名共享顺位分」累计总积分，
 * 打满整场后以累计总积分定冠军（并列第一记为平局）。
 */

export type SeriesFormat = 'BO1' | 'BO3' | 'BO5';

export const SERIES_FORMATS: SeriesFormat[] = ['BO1', 'BO3', 'BO5'];

/** 赛制对应的总局数 */
export function seriesRounds(format: SeriesFormat): number {
  if (format === 'BO3') return 3;
  if (format === 'BO5') return 5;
  return 1;
}

/** 单轮积分记录 */
export interface SeriesRoundRecord {
  /** 第几轮（1-based） */
  round: number;
  /** 该轮每位玩家的得分 */
  points: Record<string, number>;
}

/** 锦标赛累计状态（可 JSON 序列化，服务端持久化到 series_json） */
export interface SeriesState {
  format: SeriesFormat;
  /** 已打完的轮数 */
  played: number;
  /** 累计总积分 */
  totals: Record<string, number>;
  /** 每轮积分明细（用于最终颁奖台） */
  history: SeriesRoundRecord[];
}

export function emptySeries(format: SeriesFormat): SeriesState {
  return { format, played: 0, totals: {}, history: [] };
}

/**
 * 计算单轮得分：
 * - 爆牌 / 作废 → 0 分（无论是否全员爆牌）
 * - 未爆牌玩家按规则优先级（21点 > 国王20 > 皇后20 > 普通20 > 19~1）竞争排名，
 *   第 k 名得 N-k+1 分；同分并列共享顺位最高分，后续名次顺延（1,1,3,4…）
 */
export function scoreRound(
  entries: { playerId: string; score: Score }[],
  N: number,
): Record<string, number> {
  const points: Record<string, number> = {};
  for (const e of entries) points[e.playerId] = 0;

  const ranked = entries.filter((e) => e.score.kind !== 'bust');
  ranked.sort((a, b) => compareScore(b.score, a.score));

  let rank = 0;
  for (let i = 0; i < ranked.length; i++) {
    if (i === 0 || compareScore(ranked[i].score, ranked[i - 1].score) !== 0) rank = i + 1;
    points[ranked[i].playerId] = N - rank + 1;
  }
  return points;
}

/** 将一轮得分累加进系列状态，返回新的 SeriesState */
export function applyRound(series: SeriesState, roundPoints: Record<string, number>): SeriesState {
  const played = series.played + 1;
  const totals: Record<string, number> = { ...series.totals };
  for (const [id, p] of Object.entries(roundPoints)) {
    totals[id] = (totals[id] ?? 0) + p;
  }
  return {
    ...series,
    played,
    totals,
    history: [...series.history, { round: played, points: { ...roundPoints } }],
  };
}

/** 是否已打满整场（BO1 打 1 轮、BO3 打 3 轮、BO5 打 5 轮） */
export function isSeriesDone(series: SeriesState): boolean {
  return series.played >= seriesRounds(series.format);
}

/** 当前进行中的轮次（1-based，用于顶栏「第 X/Y 轮」） */
export function currentRoundNumber(series: SeriesState): number {
  return Math.min(series.played + 1, seriesRounds(series.format));
}

/** 按累计总积分降序排列（用于颁奖台） */
export function finalRanking(
  series: SeriesState,
  playerIds: string[],
): { playerId: string; total: number }[] {
  return playerIds
    .map((id) => ({ playerId: id, total: series.totals[id] ?? 0 }))
    .sort((a, b) => b.total - a.total);
}

/** 冠军玩家（累计总积分最高者，可并列） */
export function championIds(series: SeriesState, playerIds: string[]): string[] {
  if (playerIds.length === 0) return [];
  const ranking = finalRanking(series, playerIds);
  const top = ranking[0].total;
  return ranking.filter((r) => r.total === top).map((r) => r.playerId);
}
