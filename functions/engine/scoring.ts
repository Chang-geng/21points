import type { HandCard, RodCard, RodPlayerState, Score, SpecialCard } from './types.ts';
import { createRodState } from './rod.ts';

/** 普通牌 + 罗德牌点数之和（特殊王牌计 0） */
export function normalSum(hand: HandCard[]): number {
  return hand.reduce(
    (acc, h) => (h.card.kind === 'special' ? acc : acc + h.card.value),
    0,
  );
}

/** 是否持有未作废的特殊王牌 */
export function hasUnvoidedSpecial(hand: HandCard[]): boolean {
  return hand.some((h) => h.card.kind === 'special' && !h.voided);
}

/** 未作废特殊王牌的类型列表 */
export function unvoidedSpecialTypes(hand: HandCard[]): Array<'king' | 'queen'> {
  return hand
    .filter((h): h is HandCard & { card: SpecialCard } => h.card.kind === 'special' && !h.voided)
    .map((h) => h.card.type);
}

/** 手牌中的罗德牌 */
export function rodCards(hand: HandCard[]): Array<HandCard & { card: RodCard }> {
  return hand.filter((h): h is HandCard & { card: RodCard } => h.card.kind === 'rod');
}

/** 是否持有某张罗德牌 */
export function hasRodCard(hand: HandCard[], rodId: string): boolean {
  return hand.some((h) => h.card.kind === 'rod' && h.card.rodId === rodId);
}

/**
 * 计算一手牌的最终点数（严格遵循规则 2.3 优先级）：
 *   1. 21 点（普通牌恰好 21 / 罗德 21 效果）
 *   2. 国王 20（未作废国王，或双王共存，或开拓之风升级）
 *   3. 皇后 20（未作废皇后，或未升级的开拓之风）
 *   4. 普通 20
 *   5. 19 ~ 1
 *   6. 爆牌 / 作废（0 点）
 */
export function computeHandScore(hand: HandCard[], rod: RodPlayerState = createRodState()): Score {
  if (rod.auto21) return { kind: 'twentyone' };

  const types = unvoidedSpecialTypes(hand);
  const hasPioneer = hasRodCard(hand, '1-15');
  if (types.includes('king') || (hasPioneer && rod.queenAsKing)) return { kind: 'king20' };
  if (types.includes('queen') || hasPioneer) return { kind: 'queen20' };

  const sum = normalSum(hand) + rod.settlementBonus;
  if (sum > 21) {
    if (rod.bustShield) return { kind: 'normal', value: 1 };
    return { kind: 'bust' };
  }
  if (sum === 21) return { kind: 'twentyone' };
  return { kind: 'normal', value: sum };
}

/** 爆牌判定：总点数超过 21 且没有未作废王牌救命 */
export function isBust(hand: HandCard[], rod: RodPlayerState = createRodState()): boolean {
  return computeHandScore(hand, rod).kind === 'bust';
}

/** 将点数映射为可比较的 [档位, 同档比较值] */
export function scoreKey(score: Score): [number, number] {
  switch (score.kind) {
    case 'bust':
      return [0, 0];
    case 'normal':
      return [1, score.value];
    case 'queen20':
      return [2, 0];
    case 'king20':
      return [3, 0];
    case 'twentyone':
      return [4, 0];
  }
}

/** 比较两个点数：>0 表示 a 更大，<0 表示 b 更大 */
export function compareScore(a: Score, b: Score): number {
  const ka = scoreKey(a);
  const kb = scoreKey(b);
  if (ka[0] !== kb[0]) return ka[0] - kb[0];
  return ka[1] - kb[1];
}

/** 展示用总点数（王牌未作废时显示 20，爆牌显示 0） */
export function displayTotal(hand: HandCard[], rod: RodPlayerState = createRodState()): number {
  const score = computeHandScore(hand, rod);
  switch (score.kind) {
    case 'bust':
      return 0;
    case 'normal':
      return score.value;
    case 'twentyone':
      return 21;
    case 'queen20':
    case 'king20':
      return 20;
  }
}

/** 点数的中文描述（用于结算面板） */
export function scoreLabel(score: Score): string {
  switch (score.kind) {
    case 'bust':
      return '爆牌 / 作废 (0点)';
    case 'normal':
      return `${score.value}点`;
    case 'twentyone':
      return '21点';
    case 'queen20':
      return '皇后 20点';
    case 'king20':
      return '国王 20点';
  }
}
