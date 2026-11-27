import { describe, it, expect } from 'vitest';
import {
  buildPublicView,
  createRodState,
  GameEngine,
  type Card,
  type GameState,
  type NormalCard,
  type RankValue,
} from '../index';

let idCounter = 0;
function n(value: number): NormalCard {
  return { id: `vm${idCounter++}`, kind: 'normal', suit: 'star', rank: 'A', value: value as RankValue };
}
function makeDeck(top: Card[]): Card[] {
  const filler: Card[] = [];
  let i = 0;
  while (top.length + filler.length < 54) {
    filler.push({ id: `vf${i++}`, kind: 'normal', suit: 'flower', rank: '2', value: 2 });
  }
  return [...top, ...filler];
}

describe('暗牌隔离（buildPublicView）', () => {
  it('对手暗牌为国王时不泄漏「锁定 20」与真实点数', () => {
    // 发牌顺序：p1 hole=2, p1 up=2, p2 hole=国王, p2 up=2
    const deck = makeDeck([n(2), n(2), { id: 'special-king', kind: 'special', type: 'king' }, n(2)]);
    const engine = new GameEngine(
      [
        { id: 'p1', name: 'A', isAI: false },
        { id: 'p2', name: 'B', isAI: false },
      ],
      { deck },
    );
    const view = engine.getView('p1');
    const p2 = view.players.find((p) => p.id === 'p2')!;
    expect(p2.hand[0].card).toBeNull(); // 暗牌被隐藏
    expect(p2.hasUnvoidedSpecial).toBe(false); // 不泄漏国王
    expect(p2.displayTotal).toBe(2); // 只按明牌计算
  });

  it('托贝斯克冠军(1-13)私密查看：仅偷看者可见该暗牌', () => {
    const starA: Card = { id: 'star-A', kind: 'normal', suit: 'star', rank: 'A', value: 1 };
    const two: Card = { id: 'flower-2', kind: 'normal', suit: 'flower', rank: '2', value: 2 };
    const rodA = createRodState();
    const rodB = createRodState();
    rodB.peeks = ['star-A']; // B 偷看了 A 的暗牌
    const rodC = createRodState();

    const state: GameState = {
      phase: 'choosing',
      round: 1,
      turnOrder: ['a', 'b', 'c'],
      deckSize: 40,
      winners: [],
      allBustDraw: false,
      settlement: null,
      rodActive: true,
      pending: null,
      discardPile: [],
      log: [],
      players: [
        { id: 'a', name: 'A', isAI: false, hand: [{ card: starA, faceUp: false, voided: false }], status: 'playing', hasChosen: false, lastAction: null, rod: rodA },
        { id: 'b', name: 'B', isAI: false, hand: [{ card: two, faceUp: true, voided: false }], status: 'playing', hasChosen: false, lastAction: null, rod: rodB },
        { id: 'c', name: 'C', isAI: false, hand: [{ card: two, faceUp: true, voided: false }], status: 'playing', hasChosen: false, lastAction: null, rod: rodC },
      ],
    };

    const viewB = buildPublicView(state, 'b');
    expect(viewB.players.find((p) => p.id === 'a')!.hand[0].card?.id).toBe('star-A'); // 偷看者可见

    const viewC = buildPublicView(state, 'c');
    expect(viewC.players.find((p) => p.id === 'a')!.hand[0].card).toBeNull(); // 其他人不可见
    expect(viewC.players.find((p) => p.id === 'b')!.rod.peeks).toEqual([]); // 不泄漏偷看列表
  });
});
