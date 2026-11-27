import type { Card, NormalCard, RankLabel, RankValue, Suit } from './types.ts';

export const SUITS: Suit[] = ['star', 'moon', 'sun', 'flower'];

export const RANK_ORDER: Array<{ label: RankLabel; value: RankValue }> = [
  { label: 'A', value: 1 },
  { label: '2', value: 2 },
  { label: '3', value: 3 },
  { label: '4', value: 4 },
  { label: '5', value: 5 },
  { label: '6', value: 6 },
  { label: '7', value: 7 },
  { label: '8', value: 8 },
  { label: '9', value: 9 },
  { label: '10', value: 10 },
  { label: 'J', value: 11 },
  { label: 'Q', value: 12 },
  { label: 'K', value: 13 },
];

/** 创建一副完整的 54 张牌（52 普通 + 国王 + 皇后） */
export function createDeck(): Card[] {
  const cards: Card[] = [];
  for (const suit of SUITS) {
    for (const r of RANK_ORDER) {
      const card: NormalCard = {
        id: `${suit}-${r.label}`,
        kind: 'normal',
        suit,
        rank: r.label,
        value: r.value,
      };
      cards.push(card);
    }
  }
  cards.push({ id: 'special-king', kind: 'special', type: 'king' });
  cards.push({ id: 'special-queen', kind: 'special', type: 'queen' });
  return cards;
}

/** Fisher–Yates 洗牌（原地） */
export function shuffle<T>(arr: T[], rng: () => number = Math.random): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

/** 可复现的伪随机数生成器（用于测试与可选的服务端固定种子） */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
