import type { Card, RankLabel, RodCard, RodId, RodPlayerState, RodSeries, Suit } from './types.ts';
import { RANK_ORDER, SUITS } from './cards.ts';

/** 新建一份空的罗德玩家状态 */
export function createRodState(): RodPlayerState {
  return {
    auto21: false,
    instantWin: false,
    queenAsKing: false,
    bustShield: false,
    settlementMinus1: false,
    cantStand: false,
    darkActive: false,
    forcedDrawRounds: 0,
    forceTwoThisRound: false,
    guesses: [],
    peeks: [],
    settlementBonus: 0,
    declined: [],
    adjustBlocked: false,
    heartContract: false,
    timeUsed: false,
    disableOthers: false,
    gakielWin: false,
    gakielResolved: false,
  };
}

/** 罗德牌定义（牌组 1，共 18 张） */
export interface RodCardDef {
  rodId: RodId;
  name: string;
  /** 取代的普通牌花色（取代皇后/国王时为空） */
  suit: Suit;
  /** 取代的普通牌点数（取代皇后/国王时为空） */
  rank: RankLabel | null;
  /** 是否取代皇后王牌（牌组1·开拓之风） */
  replacesQueen?: boolean;
  /** 是否取代国王王牌（牌组2·时间使徒） */
  replacesKing?: boolean;
  /** 主动卡：抽到时不自动询问，可在决策阶段点击主动发动（牌组2·创始·时间） */
  active?: boolean;
  series: RodSeries;
  seriesLabel: string;
  /** 基础点数 */
  baseValue: number;
  /** 图鉴用简短规则说明 */
  rule: string;
}

export const ROD_SERIES_LABEL: Record<RodSeries, string> = {
  origin: '创始',
  steam: '蒸汽机械',
  arcana: '秘仪',
};

export const ROD_CARDS: RodCardDef[] = [
  { rodId: '1-1', name: '北方城市·冷水港市', suit: 'moon', rank: '7', series: 'arcana', seriesLabel: '秘仪', baseValue: 7, rule: '展示后，若已用牌超过一半（>27），可选一张 ≤7 的牌混入对手手牌。' },
  { rodId: '1-2', name: '古代童话·火柴女', suit: 'star', rank: '6', series: 'arcana', seriesLabel: '秘仪', baseValue: 6, rule: '连续掷两次 d20，若均为 10 或 20，可在 6/7 内手动调整。' },
  { rodId: '1-3', name: '原始蒸汽机·马克九号', suit: 'sun', rank: '10', series: 'steam', seriesLabel: '蒸汽机械', baseValue: 10, rule: '若至少有 2 张明牌且全是太阳花色，可在 9/10 内手动调整。' },
  { rodId: '1-4', name: '旧大陆东部风貌·提斯湖', suit: 'flower', rank: '8', series: 'arcana', seriesLabel: '秘仪', baseValue: 8, rule: '选一名有暗牌的对手猜其暗牌数字；猜中则其日后掀牌时你可令其 +1。' },
  { rodId: '1-5', name: '创始·银月', suit: 'sun', rank: '3', series: 'origin', seriesLabel: '创始', baseValue: 3, rule: '发动后可在 1~5 内手动调整点数。' },
  { rodId: '1-6', name: '海盗王·骷髅船长维克托', suit: 'moon', rank: 'K', series: 'arcana', seriesLabel: '秘仪', baseValue: 13, rule: '掷 d20：≤10 则点数调为 22；>10 可在 13/1 内调整。' },
  { rodId: '1-7', name: '卡森里克南方民俗·月舞节', suit: 'sun', rank: '4', series: 'arcana', seriesLabel: '秘仪', baseValue: 4, rule: '若持有月亮花色且手牌和 ≤7，获得护盾：爆牌时总点数调整为 1。' },
  { rodId: '1-8', name: '创始·平衡', suit: 'flower', rank: '7', series: 'origin', seriesLabel: '创始', baseValue: 7, rule: '持有期间若总点数超 21，则点数归零并重抽 2 张（1暗1明）。' },
  { rodId: '1-9', name: '恶魔·灵魂窃者毕肖普', suit: 'moon', rank: '9', series: 'arcana', seriesLabel: '秘仪', baseValue: 9, rule: '选一名未停牌对手，其下一轮强制抽两张；异色可选弃一张。' },
  { rodId: '1-10', name: '国王密令·替身', suit: 'flower', rank: '2', series: 'arcana', seriesLabel: '秘仪', baseValue: 2, rule: '选一名有暗牌的对手，将本牌与其暗牌互换；本局无法停牌。' },
  { rodId: '1-11', name: '创始·黑暗', suit: 'star', rank: 'J', series: 'origin', seriesLabel: '创始', baseValue: 11, rule: '开局首张暗牌则直接获胜；否则后续抽牌隐藏、爆牌后仍可继续。' },
  { rodId: '1-12', name: '蒸汽大时代·放工的纺织女郎', suit: 'moon', rank: 'A', series: 'steam', seriesLabel: '蒸汽机械', baseValue: 1, rule: '第 1 或第 3 张抽到则掷 d20，5/10 获得结算时可手动 -1 的标记。' },
  { rodId: '1-13', name: '大城玩家·1853年托贝斯克冠军', suit: 'star', rank: 'Q', series: 'arcana', seriesLabel: '秘仪', baseValue: 12, rule: '选一名有暗牌的对手，私密查看其一张未掀开的手牌。' },
  { rodId: '1-14', name: '勇者传说·吟游诗人弗莱彻', suit: 'flower', rank: '9', series: 'arcana', seriesLabel: '秘仪', baseValue: 9, rule: '若非第 1 张且前一张为花朵偶数牌，可在 9/10 内调整。' },
  { rodId: '1-15', name: '新大陆开拓史·开拓之风', suit: 'sun', rank: null, replacesQueen: true, series: 'arcana', seriesLabel: '秘仪', baseValue: 0, rule: '从剩余牌组随机展示一张；若为太阳花色则升级为国王（享国王20点优先级）。' },
  { rodId: '1-16', name: '蒸汽机械船·咆哮的蓝色里昂人', suit: 'moon', rank: '2', series: 'steam', seriesLabel: '蒸汽机械', baseValue: 2, rule: '与红色约克人连续两张被同一人抽到（任意顺序）则默认 21 点。' },
  { rodId: '1-17', name: '蒸汽机械船·静默的红色约克人', suit: 'sun', rank: '2', series: 'steam', seriesLabel: '蒸汽机械', baseValue: 2, rule: '与蓝色里昂人连续两张被同一人抽到（任意顺序）则默认 21 点。' },
  { rodId: '1-18', name: '慈善机构·蛇心医院', suit: 'sun', rank: 'K', series: 'arcana', seriesLabel: '秘仪', baseValue: 13, rule: '连续掷三次 d20，若均为 20 则本局总点数视为 21 点。' },
];

function makeRodCard(def: RodCardDef): RodCard {
  return {
    id: `rod-${def.rodId}`,
    kind: 'rod',
    rodId: def.rodId,
    name: def.name,
    suit: def.suit,
    value: def.baseValue,
    series: def.series,
  };
}

/** 罗德牌组 1 牌堆：17 张罗德牌替换普通牌，开拓之风替换皇后，保留国王（共 54 张） */
export function createRodDeck(): Card[] {
  const byKey = new Map<string, RodCardDef>();
  for (const def of ROD_CARDS) {
    if (!def.replacesQueen) byKey.set(`${def.suit}-${def.rank}`, def);
  }

  const cards: Card[] = [];
  for (const suit of SUITS) {
    for (const r of RANK_ORDER) {
      const key = `${suit}-${r.label}`;
      const def = byKey.get(key);
      if (def) {
        cards.push(makeRodCard(def));
      } else {
        cards.push({ id: key, kind: 'normal', suit, rank: r.label, value: r.value });
      }
    }
  }
  cards.push({ id: 'special-king', kind: 'special', type: 'king' });
  const queenDef = ROD_CARDS.find((d) => d.replacesQueen)!;
  cards.push(makeRodCard(queenDef));
  return cards;
}

/** 罗德牌组 2（共 18 张） */
export const ROD_CARDS_2: RodCardDef[] = [
  { rodId: '2-1', name: '枪械·鲁格左轮', suit: 'sun', rank: '10', series: 'steam', seriesLabel: '蒸汽机械', baseValue: 10, rule: '抽中后，若手牌总数（含此牌）为单数，可在 10 / 11 内手动调整。' },
  { rodId: '2-2', name: '摩登女郎·花店姑娘', suit: 'moon', rank: '7', series: 'arcana', seriesLabel: '秘仪', baseValue: 7, rule: '抽到时，若手牌总数 ≤ 2 张，选择一名对手，使其本轮持有的国王与皇后失效（视为 0 点）。' },
  { rodId: '2-3', name: '蒸汽大时代·汽笛声中的站台', suit: 'star', rank: '6', series: 'steam', seriesLabel: '蒸汽机械', baseValue: 6, rule: '若手中除此牌外还持有 1 或 2 张罗德牌，可猜一名有暗牌对手任一暗牌的花色；猜中则禁止其下一张调整数字的牌生效（对创始系列无效）。' },
  { rodId: '2-4', name: '旧大陆南部风貌·沃土葡萄园', suit: 'sun', rank: 'A', series: 'arcana', seriesLabel: '秘仪', baseValue: 1, rule: '若自己已同时持有月亮、星辰、花朵三种花色的牌，可在 1 / 3 内手动调整。' },
  { rodId: '2-5', name: '创始·死亡', suit: 'sun', rank: '6', series: 'origin', seriesLabel: '创始', baseValue: 6, rule: '若总点数超过 21 点，可从弃牌堆选一张牌与此牌交换（被选牌的特殊效果无效，仅取其基础点数）。' },
  { rodId: '2-6', name: '古代童话·沉眠公主', suit: 'sun', rank: '4', series: 'arcana', seriesLabel: '秘仪', baseValue: 4, rule: '连续掷两次 d20，若均为 10 或 20，可在 4 / 5 内手动调整。' },
  { rodId: '2-7', name: '卡森里克恐怖故事·无头骑士杰克', suit: 'star', rank: 'A', series: 'arcana', seriesLabel: '秘仪', baseValue: 1, rule: '若对手第一张明牌也是星辰花色且数字 < 5，可让该对手最终总点数 -1。' },
  { rodId: '2-8', name: '摩登女郎·酒馆姑娘', suit: 'star', rank: '7', series: 'arcana', seriesLabel: '秘仪', baseValue: 7, rule: '掷一枚 d20，若为 1 或 20，可在 6 / 7 内手动调整。' },
  { rodId: '2-9', name: '人生仪式·婚礼', suit: 'flower', rank: '5', series: 'arcana', seriesLabel: '秘仪', baseValue: 5, rule: '掷两次 d20，若两次相差 ≤ 2，可在 4 / 5 内手动调整。' },
  { rodId: '2-10', name: '勇敢者的游戏·王尔德式摔跤', suit: 'moon', rank: '9', series: 'arcana', seriesLabel: '秘仪', baseValue: 9, rule: '掷两次 d20，若两次点数完全相同，可在 7 / 11 内手动调整。' },
  { rodId: '2-11', name: '人类器官·心脏', suit: 'star', rank: '2', series: 'steam', seriesLabel: '蒸汽机械', baseValue: 2, rule: '若自身总点数为奇数，可指定一名未停牌的对手施加心脏契约：结算时其总点数为偶数则 -2、奇数则 +2。' },
  { rodId: '2-12', name: '旧大陆矿产·卡维尔宝石矿', suit: 'sun', rank: 'K', series: 'arcana', seriesLabel: '秘仪', baseValue: 13, rule: '若此牌是本局抽到的第 4 张牌，可在 12 / 13 内手动调整。' },
  { rodId: '2-13', name: '天使·宣告末日的迦凯尔', suit: 'sun', rank: '2', series: 'arcana', seriesLabel: '秘仪', baseValue: 2, rule: '最终结算时若全场均为爆牌且爆牌点数差距 ≤ 2，可猜牌库顶下一张牌的花色；猜中则免于爆牌获胜。' },
  { rodId: '2-14', name: '创始·时间', suit: 'moon', rank: '2', active: true, series: 'origin', seriesLabel: '创始', baseValue: 2, rule: '从抽中到最终结算前的任意决策阶段均可主动发动（限一次）：选择任意数量玩家丢弃所有手牌并重抽等量手牌（首张仍为暗牌）。' },
  { rodId: '2-15', name: '蒸汽大时代·夜晚长明的煤气路灯', suit: 'flower', rank: '10', series: 'steam', seriesLabel: '蒸汽机械', baseValue: 10, rule: '掷一次 d6，若为偶数（2/4/6），场上所有玩家强制翻开并展示首张暗牌。' },
  { rodId: '2-16', name: '古代刑罚·割鼻', suit: 'sun', rank: '9', series: 'arcana', seriesLabel: '秘仪', baseValue: 9, rule: '掷 d20：≤ 10 则目标丢掉点数最小的牌（有两张及以上则无效）；> 10 则目标丢掉点数最大的牌（有两张及以上则无效）。' },
  { rodId: '2-17', name: '愚者故事·时间使徒', suit: 'star', rank: null, replacesKing: true, series: 'arcana', seriesLabel: '秘仪', baseValue: 13, rule: '抽到时，可选择弃置此牌并立刻重抽一张；若不发动则保留为正常的国王 20 点。' },
  { rodId: '2-18', name: '古代童话·白雪公主', suit: 'star', rank: '9', series: 'arcana', seriesLabel: '秘仪', baseValue: 9, rule: '掷 d20，若恰好为 9，可在 3~9 内调整（但不能使总点数成为 20 或 21）；一旦调整，本轮内其他特殊规则牌全部不生效。' },
];

/** 罗德牌组 2 牌堆：17 张罗德牌替换普通牌，时间使徒替换国王，保留皇后（共 54 张） */
export function createRodDeck2(): Card[] {
  const byKey = new Map<string, RodCardDef>();
  for (const def of ROD_CARDS_2) {
    if (!def.replacesKing) byKey.set(`${def.suit}-${def.rank}`, def);
  }

  const cards: Card[] = [];
  for (const suit of SUITS) {
    for (const r of RANK_ORDER) {
      const key = `${suit}-${r.label}`;
      const def = byKey.get(key);
      if (def) {
        cards.push(makeRodCard(def));
      } else {
        cards.push({ id: key, kind: 'normal', suit, rank: r.label, value: r.value });
      }
    }
  }
  cards.push({ id: 'special-queen', kind: 'special', type: 'queen' });
  const kingDef = ROD_CARDS_2.find((d) => d.replacesKing)!;
  cards.push(makeRodCard(kingDef));
  return cards;
}

export const ROD_BY_ID: Record<RodId, RodCardDef> = Object.fromEntries(
  [...ROD_CARDS, ...ROD_CARDS_2].map((d) => [d.rodId, d]),
) as Record<RodId, RodCardDef>;
