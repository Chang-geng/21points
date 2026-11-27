import { describe, expect, it } from 'vitest';
import { GameEngine } from '../GameEngine';
import { createRodDeck2, ROD_CARDS_2 } from '../rod';
import type { Card, RodCard } from '../types';

const P = [
  { id: 'you', name: '你', isAI: false },
  { id: 'ai', name: 'AI', isAI: true },
];

function rodDeck2(cards: Card[]): Card[] {
  const rest = createRodDeck2().filter((c) => !cards.some((x) => x.id === c.id));
  return [...cards, ...rest];
}

describe('罗德牌组 2', () => {
  it('牌堆含 18 罗德 + 皇后 + 35 普通 = 54', () => {
    const deck = createRodDeck2();
    expect(deck).toHaveLength(54);
    expect(deck.filter((c) => c.kind === 'rod')).toHaveLength(18);
    expect(deck.filter((c) => c.kind === 'special')).toHaveLength(1);
    expect(deck.filter((c) => c.kind === 'normal')).toHaveLength(35);
  });

  it('18 张罗德牌均有定义', () => {
    expect(ROD_CARDS_2).toHaveLength(18);
    expect(new Set(ROD_CARDS_2.map((d) => d.rodId)).size).toBe(18);
  });

  it('时间使徒 不发动 → 保留为国王', () => {
    const time = createRodDeck2().find((c) => c.kind === 'rod' && c.rodId === '2-17')!;
    const other = createRodDeck2().find((c) => c.kind === 'normal' && c.value <= 3)!;
    const engine = new GameEngine(P, { rod: true, rodDeck: 2, deck: rodDeck2([other, time]) });
    expect(engine.getState().pending?.kind).toBe('confirmActivate');
    expect(engine.getState().pending?.rodId).toBe('2-17');
    engine.resolveInteraction('you', { type: 'confirm', value: false });
    const you = engine.getState().players.find((p) => p.id === 'you')!;
    expect(you.hand.some((h) => h.card.kind === 'special' && h.card.type === 'king')).toBe(true);
  });

  it('鲁格左轮 单数手牌 → 可调 10/11', () => {
    const revolver = createRodDeck2().find((c) => c.kind === 'rod' && c.rodId === '2-1')!;
    const low = (used: string[]) =>
      createRodDeck2().find((c) => c.kind === 'normal' && c.value <= 3 && !used.includes(c.id))!;
    const youHole = low([]);
    const youUp = low([youHole.id]);
    const aiHole = low([youHole.id, youUp.id]);
    const aiUp = low([youHole.id, youUp.id, aiHole.id]);
    const deck = [youHole, youUp, aiHole, aiUp, revolver];
    const engine = new GameEngine(P, { rod: true, rodDeck: 2, deck });
    engine.chooseAction('ai', 'stand');
    engine.chooseAction('you', 'hit');
    expect(engine.getState().pending?.kind).toBe('confirmActivate');
    expect(engine.getState().pending?.rodId).toBe('2-1');
    engine.resolveInteraction('you', { type: 'confirm', value: true });
    expect(engine.getState().pending?.kind).toBe('announce');
    engine.dismissAnnounce();
    expect(engine.getState().pending?.kind).toBe('pickNumber');
    engine.resolveInteraction('you', { type: 'number', value: 11 });
    const you = engine.getState().players.find((p) => p.id === 'you')!;
    const rev = you.hand.find((h) => h.card.kind === 'rod' && h.card.rodId === '2-1')!;
    expect((rev.card as RodCard).value).toBe(11);
  });
});
