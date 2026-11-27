/**
 * 21点 —— 核心类型定义
 *
 * 规则严格遵循 docs/21点.md：
 * - 54 张牌 = 52 张普通牌（四种花色 x 13 点数）+ 国王 + 皇后
 * - 花色：星辰 / 月亮 / 太阳 / 花朵
 * - 点数：A=1, 2..10=牌面, J=11, Q=12, K=13
 *
 * 罗德秘仪模式：牌组 1 以 18 张「罗德牌」替换对应普通牌与皇后，
 * 引入掷骰、目标选择、数字调整等交互机制（详见 rod.ts）。
 */

export type Suit = 'star' | 'moon' | 'sun' | 'flower';

export type RankLabel =
  | 'A' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '10' | 'J' | 'Q' | 'K';

export type RankValue = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13;

/** 普通牌 */
export interface NormalCard {
  id: string;
  kind: 'normal';
  suit: Suit;
  rank: RankLabel;
  value: RankValue;
}

export type SpecialType = 'king' | 'queen';

/** 特殊王牌（国王 / 皇后） */
export interface SpecialCard {
  id: string;
  kind: 'special';
  type: SpecialType;
}

// ============ 罗德秘仪 ============

export type RodSeries = 'origin' | 'steam' | 'arcana';

export type RodId =
  | '1-1' | '1-2' | '1-3' | '1-4' | '1-5' | '1-6'
  | '1-7' | '1-8' | '1-9' | '1-10' | '1-11' | '1-12'
  | '1-13' | '1-14' | '1-15' | '1-16' | '1-17' | '1-18'
  | '2-1' | '2-2' | '2-3' | '2-4' | '2-5' | '2-6'
  | '2-7' | '2-8' | '2-9' | '2-10' | '2-11' | '2-12'
  | '2-13' | '2-14' | '2-15' | '2-16' | '2-17' | '2-18';

/** 罗德牌：替换普通牌 / 皇后，携带可变点数与专属效果 */
export interface RodCard {
  id: string;
  kind: 'rod';
  rodId: RodId;
  name: string;
  suit: Suit;
  /** 当前点数（部分效果可调整） */
  value: number;
  series: RodSeries;
}

export type Card = NormalCard | SpecialCard | RodCard;

/** 手牌中的一张牌：记录朝向与作废状态 */
export interface HandCard {
  card: Card;
  /** 是否牌面朝上（全场可见） */
  faceUp: boolean;
  /** 特殊王牌是否已作废（作废后计 0 点） */
  voided: boolean;
  /** 罗德牌效果是否已触发过（即时响应窗口，错过不可再发动） */
  rodTriggered?: boolean;
}

export type PlayerStatus = 'playing' | 'stood' | 'busted';
export type PlayerAction = 'hit' | 'stand';
export type Phase = 'choosing' | 'settled';

/** 罗德模式下玩家级别的持续效果状态 */
export interface RodPlayerState {
  /** 里昂人+约克人连抽 / 蛇心医院三 20 → 本局 21 点 */
  auto21: boolean;
  /** 创始·黑暗 开局首张暗牌 → 直接获胜 */
  instantWin: boolean;
  /** 开拓之风 揭示到太阳 → 升级为国王优先级 */
  queenAsKing: boolean;
  /** 月舞节：本轮爆牌 → 总点数调整为 1 */
  bustShield: boolean;
  /** 放工的纺织女郎：结算时可用手动 -1 */
  settlementMinus1: boolean;
  /** 国王密令·替身：本局无法停牌 */
  cantStand: boolean;
  /** 创始·黑暗（非首张）：后续抽牌隐藏 + 爆牌后仍可继续 */
  darkActive: boolean;
  /** 灵魂窃者毕肖普：被强制连抽两张的剩余轮数 */
  forcedDrawRounds: number;
  /** 本轮被强制抽两张（毕肖普效果落地） */
  forceTwoThisRound: boolean;
  /** 提斯湖：己方做出的暗牌猜测（目标掀牌时结算） */
  guesses: RodGuess[];
  /** 托贝斯克冠军：己方可私密查看的暗牌 cardId 列表 */
  peeks: string[];
  /** 本局结算总点数附加调整（提斯湖 +1 等） */
  settlementBonus: number;
  /** 玩家选择「不发动」的罗德牌 rodId 列表（被动效果据此跳过） */
  declined: RodId[];
  /** 汽笛声中的站台(2-3)：下一张调整数字的牌失效（对创始系列无效） */
  adjustBlocked: boolean;
  /** 人类器官·心脏(2-11)：结算时偶数 -2 / 奇数 +2 */
  heartContract: boolean;
  /** 创始·时间(2-14)：本局是否已发动 */
  timeUsed: boolean;
  /** 白雪公主(2-18)：本轮内其他特殊规则牌不生效 */
  disableOthers: boolean;
  /** 天使·宣告末日的迦凯尔(2-13)：猜中花色，免于爆牌获胜 */
  gakielWin: boolean;
  /** 天使·宣告末日的迦凯尔(2-13)：是否已触发过猜花色（防重复） */
  gakielResolved: boolean;
}

export interface RodGuess {
  targetId: string;
  value: number;
}

export type DiceKind = 'd20' | 'd6';

/** 技能发动战报日志条目 */
export interface ActivationEvent {
  by: string;
  rodId: RodId;
  cardId: string;
  text: string;
}

/** 等待玩家回应的交互（掷骰 / 选目标 / 选数字 / 选牌 / 猜数 / 确认） */
export type PendingInteraction = {
  /** 需要回应的玩家 id */
  by: string;
  rodId: RodId;
  /** 触发交互的罗德牌 cardId */
  cardId: string;
  prompt: string;
  /** 多步交互的中间上下文（如已选中的手牌 id / 目标 id） */
  context?: string;
} & (
  | { kind: 'rollDice'; dice: DiceKind; count: number; results: number[]; lucky: boolean }
  | { kind: 'pickTarget'; targets: string[] }
  | { kind: 'pickNumber'; options: number[] }
  | { kind: 'pickFromHand'; options: string[] }
  | { kind: 'guessNumber'; targetId: string }
  | { kind: 'guessSuit'; options: Suit[] }
  | { kind: 'pickFromDiscard'; options: string[] }
  | { kind: 'multiSelect'; targets: string[] }
  | { kind: 'confirm' }
  | { kind: 'confirmActivate' }
  | { kind: 'announce' }
);

export type InteractionAnswer =
  | { type: 'roll' }
  | { type: 'target'; targetId: string }
  | { type: 'number'; value: number }
  | { type: 'card'; cardId: string }
  | { type: 'guess'; value: number }
  | { type: 'suit'; suit: Suit }
  | { type: 'multiSelect'; targetIds: string[] }
  | { type: 'confirm'; value: boolean }
  | { type: 'decline' };

export interface PlayerSeed {
  id: string;
  name: string;
  isAI: boolean;
}

export interface PlayerState {
  id: string;
  name: string;
  isAI: boolean;
  hand: HandCard[];
  status: PlayerStatus;
  /** 本轮是否已做出选择 */
  hasChosen: boolean;
  lastAction: PlayerAction | null;
  rod: RodPlayerState;
}

/** 最终点数（按规则优先级排序） */
export type Score =
  | { kind: 'bust' }
  | { kind: 'normal'; value: number }
  | { kind: 'twentyone' }
  | { kind: 'queen20' }
  | { kind: 'king20' };

export type GameResult = 'win' | 'lose' | 'draw';

export interface SettlementEntry {
  playerId: string;
  score: Score;
  result: GameResult;
}

export interface GameState {
  phase: Phase;
  /** 当前要牌轮次（0 = 尚未开始要牌） */
  round: number;
  /** 座位顺序（发牌顺序） */
  turnOrder: string[];
  /** 按座位顺序排列的玩家状态 */
  players: PlayerState[];
  /** 牌堆剩余张数 */
  deckSize: number;
  winners: string[];
  /** 是否所有在局玩家同轮爆牌导致平局 */
  allBustDraw: boolean;
  settlement: SettlementEntry[] | null;
  /** 是否罗德秘仪模式 */
  rodActive: boolean;
  /** 等待玩家回应的交互（非空时暂停推进） */
  pending: PendingInteraction | null;
  /** 弃牌堆（平衡 / 毕肖普 / 开拓之风 等丢弃的牌） */
  discardPile: Card[];
  /** 技能发动战报日志（历史） */
  log: ActivationEvent[];
}

/** 提供给特定玩家的视图：隐藏其他玩家暗牌真实信息 */
export interface PublicViewCard {
  /** null 表示该牌对当前观察者隐藏（暗牌隔离） */
  card: Card | null;
  faceUp: boolean;
  voided: boolean;
  rodTriggered?: boolean;
}

export interface PublicPlayerView {
  id: string;
  name: string;
  isAI: boolean;
  hand: PublicViewCard[];
  status: PlayerStatus;
  hasChosen: boolean;
  lastAction: PlayerAction | null;
  /** 展示用总点数（非本人且未揭晓时仅统计明牌） */
  displayTotal: number;
  /** 是否持有未作废王牌（护盾光效） */
  hasUnvoidedSpecial: boolean;
  /** 罗德持续效果（供 UI 展示标记） */
  rod: RodPlayerState;
}

export interface PublicSettlementView extends SettlementEntry {
  name: string;
  isAI: boolean;
  revealedHand: HandCard[];
}

export interface PublicGameView {
  phase: Phase;
  round: number;
  turnOrder: string[];
  players: PublicPlayerView[];
  deckSize: number;
  winners: string[];
  allBustDraw: boolean;
  settlement: PublicSettlementView[] | null;
  rodActive: boolean;
  /** 面向当前观察者的待回应交互（播报对所有人可见，输入仅本人） */
  pending: PendingInteraction | null;
  /** 技能发动战报日志（所有人可见） */
  log: ActivationEvent[];
  /** 弃牌堆（所有人可见，供「创始·死亡」选牌） */
  discardPile: Card[];
}
