import { describe, expect, it } from 'vitest';
import { GameEngine } from '../GameEngine';
import { createRodDeck, ROD_CARDS } from '../rod';
import type { Card, RodCard } from '../types';
import { computeHandScore } from '../scoring';

const P = [
  { id: 'you', name: '你', isAI: false },
  { id: 'ai', name: 'AI', isAI: true },
];

function rodDeck(cards: Card[]): Card[] {
  // 用 createRodDeck 补全余牌，保证 54 张
  const rest = createRodDeck().filter((c) => !cards.some((x) => x.id === c.id));
  return [...cards, ...rest];
}

/** 确认发动当前罗德牌（confirmActivate → 发动）并解除随后的技能播报 */
function activate(engine: GameEngine, playerId = 'you'): void {
  const pend = engine.getState().pending;
  if (pend?.kind === 'confirmActivate') {
    engine.resolveInteraction(playerId, { type: 'confirm', value: true });
  }
  const next = engine.getState().pending;
  if (next?.kind === 'announce') engine.dismissAnnounce();
}

describe('罗德牌组 1', () => {
  it('牌堆含 18 张罗德牌 + 国王 + 35 普通 = 54', () => {
    const deck = createRodDeck();
    expect(deck).toHaveLength(54);
    expect(deck.filter((c) => c.kind === 'rod')).toHaveLength(18);
    expect(deck.filter((c) => c.kind === 'special')).toHaveLength(1); // 仅国王
    expect(deck.filter((c) => c.kind === 'normal')).toHaveLength(35);
  });

  it('18 张罗德牌均有定义', () => {
    expect(ROD_CARDS).toHaveLength(18);
    expect(new Set(ROD_CARDS.map((d) => d.rodId)).size).toBe(18);
  });

  it('创始·黑暗 作为首张暗牌 → instantWin', () => {
    const dark = createRodDeck().find((c) => c.kind === 'rod' && c.rodId === '1-11')!;
    const hole = createRodDeck().find((c) => c.kind === 'normal')!;
    // 构造 deck：you 的暗牌为黑暗，第二张为普通牌
    const deck = rodDeck([dark, hole]);
    const engine = new GameEngine(P, { rod: true, deck });
    const state = engine.getState();
    const you = state.players.find((p) => p.id === 'you')!;
    expect(you.rod.instantWin).toBe(true);
  });

  it('银月触发 pickNumber 交互，可调至 5', () => {
    const silver = createRodDeck().find((c) => c.kind === 'rod' && c.rodId === '1-5')!;
    const other = createRodDeck().find((c) => c.kind === 'normal' && c.value <= 3)!;
    const engine = new GameEngine(P, { rod: true, deck: rodDeck([other, silver]) });
    let pending = engine.getState().pending;
    // 先询问是否发动 → 确认 → 弹技能播报 → 解除后再进入数字选择
    expect(pending?.kind).toBe('confirmActivate');
    expect(pending?.rodId).toBe('1-5');
    activate(engine);
    pending = engine.getState().pending;
    expect(pending?.kind).toBe('pickNumber');
    engine.resolveInteraction('you', { type: 'number', value: 5 });
    const state = engine.getState();
    const you = state.players.find((p) => p.id === 'you')!;
    const silverCard = you.hand.find((h) => h.card.kind === 'rod' && h.card.rodId === '1-5')!;
    expect((silverCard.card as RodCard).value).toBe(5);
  });

  it('维克托 d20 ≤10 → 22 点（必然爆牌）', () => {
    const viktor = createRodDeck().find((c) => c.kind === 'rod' && c.rodId === '1-6')!;
    const other = createRodDeck().find((c) => c.kind === 'normal' && c.value <= 3)!;
    const engine = new GameEngine(P, { rod: true, deck: rodDeck([other, viktor]), rng: () => 0.1 });
    expect(engine.getState().pending?.kind).toBe('confirmActivate');
    activate(engine);
    const pending = engine.getState().pending;
    expect(pending?.kind).toBe('rollDice');
    engine.resolveInteraction('you', { type: 'roll' });
    const state = engine.getState();
    const you = state.players.find((p) => p.id === 'you')!;
    const v = you.hand.find((h) => h.card.kind === 'rod' && h.card.rodId === '1-6')!;
    expect((v.card as RodCard).value).toBe(22);
  });

  it('蛇心医院 三 20 → auto21', () => {
    const hospital = createRodDeck().find((c) => c.kind === 'rod' && c.rodId === '1-18')!;
    const other = createRodDeck().find((c) => c.kind === 'normal' && c.value <= 3)!;
    // rng 恒为 1.0 - epsilon → 20 点
    const engine = new GameEngine(P, { rod: true, deck: rodDeck([other, hospital]), rng: () => 0.999999 });
    expect(engine.getState().pending?.kind).toBe('confirmActivate');
    activate(engine);
    const pending = engine.getState().pending;
    expect(pending?.kind).toBe('rollDice');
    expect(pending && pending.kind === 'rollDice' && pending.lucky).toBe(true);
    engine.resolveInteraction('you', { type: 'roll' });
    const you = engine.getState().players.find((p) => p.id === 'you')!;
    expect(you.rod.auto21).toBe(true);
    expect(computeHandScore(you.hand, you.rod).kind).toBe('twentyone');
  });

  it('主动掀开暗牌可触发罗德效果', () => {
    const silver = createRodDeck().find((c) => c.kind === 'rod' && c.rodId === '1-5')!;
    const other = createRodDeck().find((c) => c.kind === 'normal' && c.value <= 3)!;
    // 暗牌为银月（第 1 张），明牌为普通牌
    const engine = new GameEngine(P, { rod: true, deck: rodDeck([silver, other]) });
    let state = engine.getState();
    const you = state.players.find((p) => p.id === 'you')!;
    expect(you.hand[0].faceUp).toBe(false);
    // 未掀开前无 pending（暗牌不生效）
    expect(state.pending).toBeNull();
    // 掀开暗牌
    engine.revealHole('you');
    state = engine.getState();
    expect(state.players.find((p) => p.id === 'you')!.hand[0].faceUp).toBe(true);
    expect(state.pending?.kind).toBe('confirmActivate');
    expect(state.pending?.rodId).toBe('1-5');
  });

  it('替身换给目标后，目标不可再次发动（一次性效果）', () => {
    const rod = createRodDeck();
    const substitute = rod.find((c) => c.kind === 'rod' && c.rodId === '1-10')!;
    const youHole = rod.find((c) => c.kind === 'normal' && c.value <= 5)!;
    const aiHole = rod.find((c) => c.kind === 'normal' && c.value <= 5 && c.id !== youHole.id)!;
    const aiUp = rod.find((c) => c.kind === 'normal' && c.id !== youHole.id && c.id !== aiHole.id)!;
    const used = new Set([substitute.id, youHole.id, aiHole.id, aiUp.id]);
    const rest = rod.filter((c) => !used.has(c.id));
    const deck = [youHole, substitute, aiHole, aiUp, ...rest];

    const engine = new GameEngine(P, { rod: true, deck });
    let state = engine.getState();
    // 你（明牌为替身）先选择发动：确认 → 播报 → 选目标 ai
    expect(state.pending?.kind).toBe('confirmActivate');
    expect(state.pending?.rodId).toBe('1-10');
    activate(engine);
    state = engine.getState();
    expect(state.pending?.kind).toBe('pickTarget');
    engine.resolveInteraction('you', { type: 'target', targetId: 'ai' });

    state = engine.getState();
    // 替身已换到 ai 手中
    const ai = state.players.find((p) => p.id === 'ai')!;
    expect(ai.hand.some((h) => h.card.kind === 'rod' && h.card.rodId === '1-10')).toBe(true);
    // 一次性效果：目标拿到替身后不能再发动，也没有新的交互挂起
    expect(state.pending).toBeNull();
    // 你因发动替身而本局无法停牌
    expect(state.players.find((p) => p.id === 'you')!.rod.cantStand).toBe(true);
  });

  it('要牌抽到需交互的罗德牌不会重复发牌', () => {
    const silver = createRodDeck().find((c) => c.kind === 'rod' && c.rodId === '1-5')!;
    const low = (used: string[]) =>
      createRodDeck().find((c) => c.kind === 'normal' && c.value <= 3 && !used.includes(c.id))!;
    const youHole = low([]);
    const youUp = low([youHole.id]);
    const aiHole = low([youHole.id, youUp.id]);
    const aiUp = low([youHole.id, youUp.id, aiHole.id]);
    // 发牌顺序：you 暗、you 明、ai 暗、ai 明，随后 you 要牌抽到银月
    const deck = [youHole, youUp, aiHole, aiUp, silver];

    const engine = new GameEngine(P, { rod: true, deck });
    expect(engine.getState().pending).toBeNull(); // 初始无罗德明牌

    engine.chooseAction('ai', 'stand');
    engine.chooseAction('you', 'hit');

    let pending = engine.getState().pending;
    expect(pending?.kind).toBe('confirmActivate');
    expect(pending?.rodId).toBe('1-5');
    activate(engine);
    pending = engine.getState().pending;
    expect(pending?.kind).toBe('pickNumber');
    engine.resolveInteraction('you', { type: 'number', value: 5 });

    const you = engine.getState().players.find((p) => p.id === 'you')!;
    // 关键：交互挂起重入后不得重复发牌，手牌应仍为 3 张（暗 + 明 + 银月）
    expect(you.hand).toHaveLength(3);
    const silverCard = you.hand.find((h) => h.card.kind === 'rod' && h.card.rodId === '1-5')!;
    expect((silverCard.card as RodCard).value).toBe(5);
  });

  it('可选择不发动罗德效果', () => {
    const silver = createRodDeck().find((c) => c.kind === 'rod' && c.rodId === '1-5')!;
    const other = createRodDeck().find((c) => c.kind === 'normal' && c.value <= 3)!;
    const engine = new GameEngine(P, { rod: true, deck: rodDeck([other, silver]) });
    expect(engine.getState().pending?.kind).toBe('confirmActivate');
    engine.resolveInteraction('you', { type: 'confirm', value: false });
    const state = engine.getState();
    const you = state.players.find((p) => p.id === 'you')!;
    const silverCard = you.hand.find((h) => h.card.kind === 'rod' && h.card.rodId === '1-5')!;
    expect((silverCard.card as RodCard).value).toBe(3); // 基础值不变
    expect(you.rod.declined).toContain('1-5');
    expect(state.pending).toBeNull(); // 无后续交互
  });
});
