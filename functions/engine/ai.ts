import type { HandCard, InteractionAnswer, PendingInteraction, PlayerAction } from './types.ts';
import { hasUnvoidedSpecial, normalSum } from './scoring.ts';

/**
 * AI 基础策略（人机与联机补位共用）：
 * - 持有未作废王牌 → 必然停牌（锁定 20 点）
 * - 普通点数 ≤ 15 → 倾向要牌
 * - 普通点数 ≥ 16 → 倾向停牌
 */
export function decideAIAction(hand: HandCard[]): PlayerAction {
  if (hasUnvoidedSpecial(hand)) return 'stand';
  const sum = normalSum(hand);
  if (sum <= 15) return 'hit';
  return 'stand';
}

/** AI 对罗德交互的自动应答（简单策略：掷骰照单全收，目标随机，数字随机，弃牌选第一张） */
export function decideAIInteractionAnswer(
  pend: PendingInteraction,
  rng: () => number = Math.random,
): InteractionAnswer {
  switch (pend.kind) {
    case 'rollDice':
      return { type: 'roll' };
    case 'pickTarget':
      return { type: 'target', targetId: pend.targets[Math.floor(rng() * pend.targets.length)] };
    case 'pickNumber':
      return { type: 'number', value: pend.options[Math.floor(rng() * pend.options.length)] };
    case 'pickFromHand':
      return { type: 'card', cardId: pend.options[Math.floor(rng() * pend.options.length)] };
    case 'guessNumber':
      return { type: 'guess', value: 7 };
    case 'guessSuit':
      return { type: 'suit', suit: pend.options[Math.floor(rng() * pend.options.length)] };
    case 'pickFromDiscard':
      return { type: 'card', cardId: pend.options[Math.floor(rng() * pend.options.length)] };
    case 'multiSelect':
      return { type: 'multiSelect', targetIds: [...pend.targets] };
    case 'confirm':
      return { type: 'confirm', value: true };
    case 'confirmActivate':
      return { type: 'confirm', value: true };
    case 'announce':
      return { type: 'decline' };
  }
}
