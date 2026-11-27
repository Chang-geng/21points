import { describe, it, expect } from 'vitest';
import {
  applyRound,
  championIds,
  currentRoundNumber,
  emptySeries,
  finalRanking,
  isSeriesDone,
  scoreRound,
  seriesRounds,
  type Score,
} from '../series';

const norm = (v: number): Score => ({ kind: 'normal', value: v });
const bust: Score = { kind: 'bust' };

describe('赛制总局数', () => {
  it('BO1=1、BO3=3、BO5=5', () => {
    expect(seriesRounds('BO1')).toBe(1);
    expect(seriesRounds('BO3')).toBe(3);
    expect(seriesRounds('BO5')).toBe(5);
  });
});

describe('单轮得分', () => {
  it('第 1 名得 N 分，依次递减；爆牌得 0 分', () => {
    const pts = scoreRound(
      [
        { playerId: 'a', score: norm(20) },
        { playerId: 'b', score: norm(15) },
        { playerId: 'c', score: bust },
        { playerId: 'd', score: norm(10) },
      ],
      4,
    );
    expect(pts).toEqual({ a: 4, b: 3, c: 0, d: 2 });
  });

  it('同分并列共享顺位分，后续名次顺延（4 人局两人并列第 1 → 各 4 分，第 3 名 2 分）', () => {
    const pts = scoreRound(
      [
        { playerId: 'a', score: norm(20) },
        { playerId: 'b', score: norm(20) },
        { playerId: 'c', score: norm(19) },
        { playerId: 'd', score: bust },
      ],
      4,
    );
    expect(pts.a).toBe(4);
    expect(pts.b).toBe(4);
    expect(pts.c).toBe(2);
    expect(pts.d).toBe(0);
  });

  it('全员爆牌 → 全部 0 分', () => {
    const pts = scoreRound(
      [
        { playerId: 'a', score: bust },
        { playerId: 'b', score: bust },
      ],
      2,
    );
    expect(pts).toEqual({ a: 0, b: 0 });
  });

  it('规则优先级排序：21点 > 国王20 > 皇后20 > 普通20 > 19', () => {
    const pts = scoreRound(
      [
        { playerId: 'k', score: { kind: 'king20' } },
        { playerId: 't', score: { kind: 'twentyone' } },
        { playerId: 'q', score: { kind: 'queen20' } },
        { playerId: 'n', score: norm(20) },
        { playerId: 'x', score: norm(19) },
      ],
      5,
    );
    expect(pts).toEqual({ t: 5, k: 4, q: 3, n: 2, x: 1 });
  });
});

describe('累计与冠军判定', () => {
  it('applyRound 累加总积分并记录明细', () => {
    let s = emptySeries('BO3');
    s = applyRound(s, { a: 4, b: 3 });
    s = applyRound(s, { a: 2, b: 3 });
    expect(s.played).toBe(2);
    expect(s.totals).toEqual({ a: 6, b: 6 });
    expect(s.history).toHaveLength(2);
    expect(s.history[1]).toEqual({ round: 2, points: { a: 2, b: 3 } });
  });

  it('isSeriesDone 与 currentRoundNumber', () => {
    const s = emptySeries('BO3');
    expect(isSeriesDone(s)).toBe(false);
    expect(currentRoundNumber(s)).toBe(1);
    const done = applyRound(applyRound(applyRound(s, { a: 1 }), { a: 1 }), { a: 1 });
    expect(isSeriesDone(done)).toBe(true);
    expect(currentRoundNumber(done)).toBe(3);
  });

  it('finalRanking 按总分降序，championIds 支持并列第一', () => {
    const s = applyRound(applyRound(emptySeries('BO3'), { a: 4, b: 2, c: 0 }), { a: 0, b: 2, c: 2 });
    expect(finalRanking(s, ['a', 'b', 'c']).map((r) => r.playerId)).toEqual(['a', 'b', 'c']);
    expect(championIds(s, ['a', 'b', 'c'])).toEqual(['a', 'b']);
  });
});
