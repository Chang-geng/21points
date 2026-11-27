import { describe, it, expect } from 'vitest';
import {
  createDeck,
  GameEngine,
  computeHandScore,
  compareScore,
  displayTotal,
  decideAIAction,
  scoreLabel,
  type Card,
  type HandCard,
  type NormalCard,
  type RankValue,
  type SpecialCard,
} from '../index';

let idCounter = 0;
function n(value: number): NormalCard {
  return {
    id: `t${idCounter++}`,
    kind: 'normal',
    suit: 'star',
    rank: 'A',
    value: value as RankValue,
  };
}
function king(): SpecialCard {
  return { id: 'special-king', kind: 'special', type: 'king' };
}
function queen(): SpecialCard {
  return { id: 'special-queen', kind: 'special', type: 'queen' };
}
function hc(card: Card, faceUp = true, voided = false): HandCard {
  return { card, faceUp, voided };
}

/** 前 top 张牌按抽牌顺序排列，剩余用 value=2 的普通牌补齐到 54 张 */
function makeDeck(top: Card[]): Card[] {
  const filler: Card[] = [];
  let i = 0;
  while (top.length + filler.length < 54) {
    filler.push({ id: `f${i++}`, kind: 'normal', suit: 'flower', rank: '2', value: 2 });
  }
  return [...top, ...filler];
}

const P1 = { id: 'p1', name: '玩家1', isAI: false };
const P2 = { id: 'p2', name: '玩家2', isAI: true };

describe('牌堆', () => {
  it('共 54 张：52 普通 + 国王 + 皇后', () => {
    const deck = createDeck();
    expect(deck).toHaveLength(54);
    expect(deck.filter((c) => c.kind === 'normal')).toHaveLength(52);
    expect(deck.filter((c) => c.kind === 'special')).toHaveLength(2);
  });

  it('四种花色各 13 张，点数 A=1..K=13', () => {
    const deck = createDeck();
    const normals = deck.filter((c) => c.kind === 'normal') as NormalCard[];
    for (const suit of ['star', 'moon', 'sun', 'flower'] as const) {
      expect(normals.filter((c) => c.suit === suit)).toHaveLength(13);
    }
    expect(normals.find((c) => c.rank === 'A')?.value).toBe(1);
    expect(normals.find((c) => c.rank === 'J')?.value).toBe(11);
    expect(normals.find((c) => c.rank === 'Q')?.value).toBe(12);
    expect(normals.find((c) => c.rank === 'K')?.value).toBe(13);
  });
});

describe('开局发牌', () => {
  it('每人两张：第一张暗牌、第二张明牌', () => {
    const engine = new GameEngine([P1, P2], { deck: makeDeck([n(5), n(6), n(7), n(8)]) });
    const state = engine.getState();
    for (const p of state.players) {
      expect(p.hand).toHaveLength(2);
      expect(p.hand[0].faceUp).toBe(false);
      expect(p.hand[1].faceUp).toBe(true);
    }
  });

  it('玩家数量必须在 2~4 之间', () => {
    expect(() => new GameEngine([P1])).toThrow();
    expect(() => new GameEngine([P1, P2, P1, P2, P1])).toThrow();
  });
});

describe('算分优先级', () => {
  it('21点 > 国王20 > 皇后20 > 普通20 > 19 > 1 > 爆牌', () => {
    const scores = [
      { kind: 'twentyone' },
      { kind: 'king20' },
      { kind: 'queen20' },
      { kind: 'normal', value: 20 },
      { kind: 'normal', value: 19 },
      { kind: 'normal', value: 1 },
      { kind: 'bust' },
    ] as const;

    for (let i = 0; i < scores.length - 1; i++) {
      for (let j = i + 1; j < scores.length; j++) {
        expect(compareScore(scores[i], scores[j])).toBeGreaterThan(0);
      }
    }
  });

  it('普通 20 点与普通 19 点同档比较', () => {
    expect(compareScore({ kind: 'normal', value: 20 }, { kind: 'normal', value: 19 })).toBeGreaterThan(0);
  });

  it('普通牌恰好 21 点判定为 21点', () => {
    expect(computeHandScore([hc(n(10)), hc(n(11))]).kind).toBe('twentyone');
  });

  it('未作废国王锁定 20（即使普通点数超过 21 也不爆）', () => {
    const hand = [hc(king()), hc(n(13)), hc(n(13))];
    expect(computeHandScore(hand).kind).toBe('king20');
  });

  it('作废王牌计 0，仅按普通牌计算', () => {
    expect(computeHandScore([hc(king(), true, true), hc(n(10)), hc(n(10))]).kind).toBe('normal');
    expect(displayTotal([hc(king(), true, true), hc(n(10)), hc(n(10))])).toBe(20);
    expect(computeHandScore([hc(king(), true, true), hc(n(13)), hc(n(13))]).kind).toBe('bust');
  });

  it('双王共存按国王 20 结算', () => {
    expect(computeHandScore([hc(king()), hc(queen())]).kind).toBe('king20');
    expect(computeHandScore([hc(queen()), hc(king())]).kind).toBe('king20');
  });
});

describe('完整对局流程', () => {
  it('国王 20 胜过普通 20', () => {
    // p1 暗牌国王 + 明牌1；p2 暗牌10 + 明牌10
    const engine = new GameEngine([P1, P2], { deck: makeDeck([king(), n(1), n(10), n(10)]) });
    engine.chooseAction('p1', 'stand');
    engine.chooseAction('p2', 'stand');
    const state = engine.getState();
    expect(state.phase).toBe('settled');
    expect(state.winners).toEqual(['p1']);
    const s1 = state.settlement!.find((s) => s.playerId === 'p1')!;
    expect(s1.score.kind).toBe('king20');
    expect(s1.result).toBe('win');
  });

  it('皇后 20 锁定并获胜', () => {
    const engine = new GameEngine([P1, P2], { deck: makeDeck([queen(), n(1), n(3), n(3)]) });
    engine.chooseAction('p1', 'stand');
    engine.chooseAction('p2', 'stand');
    const state = engine.getState();
    const s1 = state.settlement!.find((s) => s.playerId === 'p1')!;
    expect(s1.score.kind).toBe('queen20');
    expect(state.winners).toEqual(['p1']);
  });

  it('继续要牌使国王作废，再抽到皇后重新生效', () => {
    // p1: 暗牌国王 + 明牌1；要牌后抽到皇后。p2: 3+3 停牌
    const engine = new GameEngine([P1, P2], { deck: makeDeck([king(), n(1), n(3), n(3), queen()]) });
    engine.chooseAction('p1', 'hit');
    engine.chooseAction('p2', 'stand');
    let state = engine.getState();
    expect(state.phase).toBe('choosing');
    expect(state.round).toBe(2);
    // p1 的国王已作废，皇后未作废
    const p1 = state.players.find((p) => p.id === 'p1')!;
    expect(p1.hand[0].voided).toBe(true);
    expect(p1.hand[2].voided).toBe(false);
    expect(computeHandScore(p1.hand).kind).toBe('queen20');

    engine.chooseAction('p1', 'stand');
    state = engine.getState();
    expect(state.phase).toBe('settled');
    expect(state.winners).toEqual(['p1']);
  });

  it('双王同时持有，继续要牌两张王牌均作废', () => {
    // p1: 暗牌国王 + 明牌皇后；要牌后两张均作废，只剩 1 点普通牌
    const engine = new GameEngine([P1, P2], { deck: makeDeck([king(), queen(), n(3), n(3), n(1)]) });
    engine.chooseAction('p1', 'hit');
    engine.chooseAction('p2', 'stand');
    let state = engine.getState();
    const p1 = state.players.find((p) => p.id === 'p1')!;
    expect(p1.hand[0].voided).toBe(true);
    expect(p1.hand[1].voided).toBe(true);
    expect(computeHandScore(p1.hand).kind).toBe('normal');
    expect(displayTotal(p1.hand)).toBe(1);

    engine.chooseAction('p1', 'stand');
    state = engine.getState();
    expect(state.winners).toEqual(['p2']);
  });

  it('开局即爆牌（13+13），强制翻开暗牌并出局', () => {
    const engine = new GameEngine([P1, P2], { deck: makeDeck([n(13), n(13), n(1), n(1)]) });
    const state = engine.getState();
    const p1 = state.players.find((p) => p.id === 'p1')!;
    expect(p1.status).toBe('busted');
    expect(p1.hand[0].faceUp).toBe(true);
  });

  it('所有玩家同时爆牌 → 平局', () => {
    const engine = new GameEngine([P1, P2], { deck: makeDeck([n(13), n(13), n(13), n(13)]) });
    const state = engine.getState();
    expect(state.phase).toBe('settled');
    expect(state.allBustDraw).toBe(true);
    expect(state.settlement!.every((s) => s.result === 'draw')).toBe(true);
    expect(state.winners).toEqual([]);
  });

  it('最高点数并列 → 平局', () => {
    const engine = new GameEngine([P1, P2], { deck: makeDeck([n(10), n(10), n(10), n(10)]) });
    engine.chooseAction('p1', 'stand');
    engine.chooseAction('p2', 'stand');
    const state = engine.getState();
    expect(state.winners).toEqual(['p1', 'p2']);
    expect(state.settlement!.every((s) => s.result === 'draw')).toBe(true);
  });

  it('三人局唯一胜者', () => {
    const players = [P1, P2, { id: 'p3', name: '玩家3', isAI: true }];
    const engine = new GameEngine(players, {
      deck: makeDeck([n(10), n(10), n(9), n(10), n(8), n(10)]),
    });
    engine.chooseAction('p1', 'stand');
    engine.chooseAction('p2', 'stand');
    engine.chooseAction('p3', 'stand');
    const state = engine.getState();
    expect(state.winners).toEqual(['p1']);
  });

  it('要牌后爆牌（16+7>21）', () => {
    // p1: 暗牌9 + 明牌7 = 16，要牌抽到 8 → 24 爆；p2: 10+10 停
    const engine = new GameEngine([P1, P2], { deck: makeDeck([n(9), n(7), n(10), n(10), n(8)]) });
    engine.chooseAction('p1', 'hit');
    engine.chooseAction('p2', 'stand');
    const state = engine.getState();
    const p1 = state.players.find((p) => p.id === 'p1')!;
    expect(p1.status).toBe('busted');
    expect(state.phase).toBe('settled'); // p2 已停牌，无人可继续 → 结算
    expect(state.winners).toEqual(['p2']);
  });
});

describe('AI 策略', () => {
  it('持未作废王牌 → 必然停牌', () => {
    expect(decideAIAction([hc(king())])).toBe('stand');
    expect(decideAIAction([hc(queen())])).toBe('stand');
  });
  it('普通 ≤15 → 要牌', () => {
    expect(decideAIAction([hc(n(10)), hc(n(5))])).toBe('hit');
  });
  it('普通 ≥16 → 停牌', () => {
    expect(decideAIAction([hc(n(10)), hc(n(6))])).toBe('stand');
    expect(decideAIAction([hc(n(10)), hc(n(7))])).toBe('stand');
  });
});

describe('暗牌数据隔离', () => {
  it('其他玩家视图看不到暗牌真实花色与点数', () => {
    const engine = new GameEngine([P1, P2], { deck: makeDeck([king(), n(5), n(10), n(10)]) });
    // p2 视角看 p1 的暗牌（国王）应为隐藏
    const viewP2 = engine.getView('p2');
    const p1FromP2 = viewP2.players.find((p) => p.id === 'p1')!;
    expect(p1FromP2.hand[0].card).toBeNull();
    expect(p1FromP2.hand[0].faceUp).toBe(false);
    // p2 视角看 p1 的明牌应可见
    expect(p1FromP2.hand[1].card).not.toBeNull();

    // p1 自己的视角能看到自己的暗牌
    const viewP1 = engine.getView('p1');
    const p1FromP1 = viewP1.players.find((p) => p.id === 'p1')!;
    expect(p1FromP1.hand[0].card?.kind).toBe('special');
  });

  it('结算后所有暗牌对所有人可见', () => {
    const engine = new GameEngine([P1, P2], { deck: makeDeck([king(), n(5), n(10), n(10)]) });
    engine.chooseAction('p1', 'stand');
    engine.chooseAction('p2', 'stand');
    const viewP2 = engine.getView('p2');
    const p1FromP2 = viewP2.players.find((p) => p.id === 'p1')!;
    expect(p1FromP2.hand[0].card?.kind).toBe('special');
  });
});

describe('点数描述', () => {
  it('中文描述正确', () => {
    expect(scoreLabel({ kind: 'king20' })).toBe('国王 20点');
    expect(scoreLabel({ kind: 'queen20' })).toBe('皇后 20点');
    expect(scoreLabel({ kind: 'twentyone' })).toBe('21点');
    expect(scoreLabel({ kind: 'normal', value: 19 })).toBe('19点');
    expect(scoreLabel({ kind: 'bust' })).toBe('爆牌 / 作废 (0点)');
  });
});
