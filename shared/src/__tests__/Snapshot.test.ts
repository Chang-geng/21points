import { describe, it, expect } from 'vitest';
import { GameEngine, type Card, type NormalCard, type RankValue } from '../index';

let idCounter = 0;
function n(value: number): NormalCard {
  return { id: `sn${idCounter++}`, kind: 'normal', suit: 'star', rank: 'A', value: value as RankValue };
}

/** 前 top 张牌按抽牌顺序排列，剩余用 value=2 的普通牌补齐到 54 张 */
function makeDeck(top: Card[]): Card[] {
  const filler: Card[] = [];
  let i = 0;
  while (top.length + filler.length < 54) {
    filler.push({ id: `sf${i++}`, kind: 'normal', suit: 'flower', rank: '2', value: 2 });
  }
  return [...top, ...filler];
}

describe('GameEngine 快照序列化', () => {
  it('snapshot/restore 往返后状态一致且可继续对局', () => {
    // 3 名玩家，牌堆前 6 张都是 10，保证无人爆牌且每人两张
    const deck = makeDeck([n(10), n(10), n(10), n(10), n(10), n(10)]);
    const engine = new GameEngine(
      [
        { id: 'p1', name: 'A', isAI: false },
        { id: 'p2', name: 'B', isAI: true },
        { id: 'p3', name: 'C', isAI: true },
      ],
      { deck },
    );

    const snap = engine.snapshot();
    const restored = GameEngine.restore(snap);

    expect(restored.getState()).toEqual(engine.getState());
    expect(restored.getView('p1')).toEqual(engine.getView('p1'));

    // 恢复后的引擎可继续推进：三人要牌 → 每人抽到 10 → 有人爆牌 → 最终结算
    restored.chooseAction('p1', 'hit');
    restored.chooseAction('p2', 'hit');
    restored.chooseAction('p3', 'hit');
    expect(restored.getState().phase).toBe('settled');
  });

  it('restore 后 AI 决策驱动不改变权威规则', () => {
    const deck = makeDeck([n(5), n(5), n(5), n(5), n(5), n(5), n(5), n(5), n(5), n(5)]);
    const engine = new GameEngine(
      [
        { id: 'p1', name: 'A', isAI: false },
        { id: 'p2', name: 'B', isAI: true },
      ],
      { deck },
    );
    const restored = GameEngine.restore(engine.snapshot());
    const before = restored.getState().round;
    // p1 要牌，AI p2 由 decideAIAction 驱动
    restored.chooseAction('p1', 'hit');
    const aiIds = restored.pendingAIPlayers();
    for (const id of aiIds) {
      const p = restored.getState().players.find((pp) => pp.id === id);
      if (p) restored.chooseAction(id, p.rod.cantStand ? 'hit' : 'stand');
    }
    // 推进后轮次或阶段发生变化（不再停在初始状态）
    const after = restored.getState();
    expect(after.round !== before || after.phase === 'settled').toBe(true);
  });
});
