import type {
  Card,
  GameResult,
  GameState,
  HandCard,
  InteractionAnswer,
  PendingInteraction,
  PlayerAction,
  PlayerSeed,
  PlayerState,
  PublicGameView,
  RodCard,
  RodId,
  Score,
  SettlementEntry,
} from './types.ts';
import { createDeck, shuffle, SUITS } from './cards.ts';
import { createRodDeck, createRodDeck2, createRodState, ROD_BY_ID } from './rod.ts';
import {
  compareScore,
  computeHandScore,
  displayTotal,
  hasRodCard,
  hasUnvoidedSpecial,
  normalSum,
} from './scoring.ts';

export interface EngineOptions {
  /** 随机源（默认 Math.random） */
  rng?: () => number;
  /** 预先排好抽牌顺序的整副牌（测试用，下标 0 先被抽出） */
  deck?: Card[];
  /** 是否启用罗德秘仪模式 */
  rod?: boolean;
  /** 罗德牌组选择（1 = 牌组1，2 = 牌组2） */
  rodDeck?: 1 | 2;
}

function revealAll(player: PlayerState): void {
  for (const h of player.hand) h.faceUp = true;
}

/**
 * 核心游戏状态机（纯 TypeScript，无任何 I/O）。
 * 单机人机与联机服务端共用同一实例逻辑，保证零误差规则。
 *
 * 罗德秘仪模式引入「待回应交互」（掷骰 / 选目标 / 选数字 / 选牌 / 猜数 / 确认）：
 * 效果触发时 state.pending 非空，推进暂停；resolveInteraction 应答后继续。
 */
export class GameEngine {
  private deck: Card[];
  private state: GameState;
  private rng: () => number;
  /** 播报（announce）解除后要设置的下一交互（可序列化，随快照持久化） */
  private nextPending: PendingInteraction | null = null;
  /** 本轮是否已统一发牌（罗德交互挂起重入时防止重复发牌） */
  private dealtThisRound = false;
  /** 本轮被强制抽两张（毕肖普）的玩家，重入时保持续接 */
  private forcedTwoIds: string[] = [];

  constructor(players: PlayerSeed[], options: EngineOptions = {}) {
    if (players.length < 2 || players.length > 4) {
      throw new Error('GameEngine 需要 2~4 名玩家');
    }
    this.rng = options.rng ?? Math.random;
    const rod = options.rod ?? false;
    const rodDeck = options.rodDeck ?? 1;
    this.deck = options.deck
      ? [...options.deck]
      : shuffle(
          rod ? (rodDeck === 2 ? createRodDeck2() : createRodDeck()) : createDeck(),
          this.rng,
        );

    this.state = {
      phase: 'choosing',
      round: 0,
      turnOrder: players.map((p) => p.id),
      players: players.map((p) => ({
        id: p.id,
        name: p.name,
        isAI: p.isAI,
        hand: [],
        status: 'playing',
        hasChosen: false,
        lastAction: null,
        rod: createRodState(),
      })),
      deckSize: this.deck.length,
      winners: [],
      allBustDraw: false,
      settlement: null,
      rodActive: rod,
      pending: null,
      discardPile: [],
      log: [],
    };

    this.dealInitial();
    this.detectInitialRod();
    this.advance();
  }

  // ============ 基础工具 ============

  private getPlayer(id: string): PlayerState | undefined {
    return this.state.players.find((p) => p.id === id);
  }

  private getHandCard(cardId: string): { player: PlayerState; card: HandCard; index: number } | null {
    for (const p of this.state.players) {
      const i = p.hand.findIndex((h) => h.card.id === cardId);
      if (i >= 0) return { player: p, card: p.hand[i], index: i };
    }
    return null;
  }

  private tryDraw(): Card | null {
    const card = this.deck.shift();
    this.state.deckSize = this.deck.length;
    return card ?? null;
  }

  private rollDice(kind: 'd20' | 'd6'): number {
    const sides = kind === 'd20' ? 20 : 6;
    return Math.floor(this.rng() * sides) + 1;
  }

  private usedCount(): number {
    return 54 - this.deck.length;
  }

  /** 开局发牌：每人两张，第一张暗牌、第二张明牌 */
  private dealInitial(): void {
    for (const p of this.state.players) {
      const hole = this.tryDraw();
      const up = this.tryDraw();
      if (hole) p.hand.push({ card: hole, faceUp: false, voided: false });
      if (up) p.hand.push({ card: up, faceUp: true, voided: false });
    }
  }

  /** 开局罗德检测：黑暗首张暗牌 → 直接获胜 */
  private detectInitialRod(): void {
    if (!this.state.rodActive) return;
    for (const p of this.state.players) {
      const hole = p.hand[0];
      if (hole && hole.card.kind === 'rod' && hole.card.rodId === '1-11') {
        p.rod.instantWin = true;
      }
    }
  }

  /** 将目标玩家中未作废的特殊王牌全部作废（继续要牌触发） */
  private voidSpecials(player: PlayerState): void {
    for (const h of player.hand) {
      if (h.card.kind === 'special' && !h.voided) h.voided = true;
    }
  }

  private discardCard(player: PlayerState, index: number): void {
    const [card] = player.hand.splice(index, 1);
    if (card) this.state.discardPile.push(card.card);
  }

  private discardHand(player: PlayerState): void {
    for (const h of player.hand) this.state.discardPile.push(h.card);
    player.hand = [];
  }

  /** 记录战报并弹出技能发动播报（挂起推进），nextPending 为播报解除后要设置的下一交互 */
  private announce(playerId: string, rodId: RodId, cardId: string, text: string, nextPending?: PendingInteraction): boolean {
    this.state.log.push({ by: playerId, rodId, cardId, text });
    this.state.pending = { kind: 'announce', by: playerId, rodId, cardId, prompt: text };
    this.nextPending = nextPending ?? null;
    return true;
  }

  /** 仅记录战报（不弹播报），用于结算期被动效果 */
  private logOnly(playerId: string, rodId: RodId, cardId: string, text: string): void {
    this.state.log.push({ by: playerId, rodId, cardId, text });
  }

  /** 关闭当前技能播报并继续推进（任意玩家可调用） */
  dismissAnnounce(): void {
    const pend = this.state.pending;
    if (!pend || pend.kind !== 'announce') return;
    this.state.pending = this.nextPending;
    this.nextPending = null;
    this.advance();
  }

  // ============ 主推进循环 ============

  /** 在不等待玩家「要牌/停牌」选择的前提下，尽可能推进（可被 pending 中断） */
  private advance(): void {
    // 循环推进：毕肖普自动强制要牌会让 beginNextRound 直接标记 hasChosen=true，
    // 若此时无其他可行动的真人，需立即再结算一次以完成强制发牌。
    for (let i = 0; i < 64; i++) {
      if (this.state.pending || this.state.phase === 'settled') return;
      if (this.state.round === 0) this.setupPhase();
      else this.resolveRound();
      if (this.state.pending) return;
      const playing = this.state.players.filter((p) => p.status === 'playing');
      if (playing.length === 0 || !playing.every((p) => p.hasChosen)) return;
    }
  }

  /** 开局阶段：触发初始罗德效果 → 爆牌判定 → 进入第 1 轮 */
  private setupPhase(): void {
    for (const p of this.state.players) {
      if (this.triggerNewRodCards(p.id)) return;
    }
    if (this.bustCheckAll()) return;
    this.beginNextRound();
  }

  /** 本轮结算：统一发牌 → 触发效果 → 爆牌判定 → 下一轮/结算（可重入） */
  private resolveRound(): void {
    const playing = this.state.players.filter((p) => p.status === 'playing');
    if (playing.length === 0) {
      this.settle();
      return;
    }
    if (!playing.every((p) => p.hasChosen)) return;

    const standers = playing.filter((p) => p.lastAction === 'stand');
    const hitters = playing.filter((p) => p.lastAction === 'hit');

    // 统一发牌（每轮仅一次：罗德交互挂起重入时跳过，避免重复发牌）
    if (!this.dealtThisRound) {
      this.dealtThisRound = true;
      this.forcedTwoIds = hitters.filter((p) => p.rod.forceTwoThisRound).map((p) => p.id);
      for (const s of standers) s.status = 'stood';
      if (hitters.length === 0) {
        this.settle();
        return;
      }
      for (const p of hitters) {
        this.voidSpecials(p);
        const n = this.forcedTwoIds.includes(p.id) ? 2 : 1;
        p.rod.forceTwoThisRound = false;
        for (let k = 0; k < n; k++) {
          const card = this.tryDraw();
          if (!card) {
            this.settle();
            return;
          }
          // 黑暗：后续抽牌以暗牌形式隐藏
          const faceUp = p.rod.darkActive ? false : true;
          p.hand.push({ card, faceUp, voided: false });
        }
      }
    }

    // 触发新抽到的罗德牌（rodTriggered 保证每张只触发一次，可重入）
    for (const p of hitters) {
      if (this.triggerNewRodCards(p.id)) return;
    }
    // 里昂人+约克人连抽检测
    for (const p of hitters) {
      this.checkShipCombo(p);
    }
    // 毕肖普强制双抽的异色弃牌选择
    for (const id of this.forcedTwoIds) {
      if (this.pendingForcedDiscard(id)) return;
    }

    if (this.bustCheckAll()) return;
    this.beginNextRound();
  }

  /** 爆牌判定（含平衡救场 / 黑暗续命 / 月舞节护盾），可重入 */
  private bustCheckAll(): boolean {
    let changed = true;
    while (changed) {
      changed = false;
      for (const p of this.state.players) {
        if (p.status !== 'playing') continue;
        const score = computeHandScore(p.hand, p.rod);
        if (score.kind !== 'bust') continue;
        if (p.rod.darkActive) continue; // 黑暗：爆牌后仍可继续
        if (hasRodCard(p.hand, '1-8') && !p.rod.declined.includes('1-8')) {
          // 平衡：点数归零，全部丢弃重抽 2 张（1暗1明）
          this.logOnly(p.id, '1-8', '', `${p.name} 的【创始·平衡】触发：弃牌并重抽 2 张`);
          this.discardHand(p);
          const h1 = this.tryDraw();
          const h2 = this.tryDraw();
          if (!h1 || !h2) {
            this.settle();
            return true;
          }
          p.hand.push({ card: h1, faceUp: false, voided: false });
          p.hand.push({ card: h2, faceUp: true, voided: false });
          changed = true;
          if (this.triggerNewRodCards(p.id)) return true;
          continue;
        }
        p.status = 'busted';
        revealAll(p);
      }
    }
    return false;
  }

  /** 本轮结算后推进：若无人可继续则结算，否则开启下一轮 */
  private beginNextRound(): void {
    const alive = this.state.players.filter((p) => p.status === 'playing');
    if (alive.length === 0) {
      this.settle();
      return;
    }
    this.state.round += 1;
    this.dealtThisRound = false;
    this.forcedTwoIds = [];
    for (const p of alive) {
      p.hasChosen = false;
      p.lastAction = null;
      p.rod.forceTwoThisRound = false;
      p.rod.disableOthers = false;
      // 毕肖普强制双抽：跳过选择，自动要牌并抽两张
      if (p.rod.forcedDrawRounds > 0) {
        p.rod.forcedDrawRounds -= 1;
        p.hasChosen = true;
        p.lastAction = 'hit';
        p.rod.forceTwoThisRound = true;
      }
    }
    this.state.phase = 'choosing';
  }

  // ============ 罗德效果触发 ============

  /** 触发玩家手中「已明牌且未触发过」的罗德牌，返回是否设置了 pending */
  private triggerNewRodCards(playerId: string): boolean {
    const p = this.getPlayer(playerId);
    if (!p || !this.state.rodActive) return false;
    for (const h of p.hand) {
      if (h.card.kind !== 'rod') continue;
      if (!h.faceUp || h.rodTriggered) continue;
      if (ROD_BY_ID[h.card.rodId].active) continue; // 主动卡：抽到不自动询问
      if (this.offerRodEffect(p.id, h)) return true;
    }
    return false;
  }

  /** 询问玩家是否发动罗德牌效果（不再自动发动），返回 true 表示已挂起确认交互 */
  private offerRodEffect(playerId: string, h: HandCard): boolean {
    const rod = h.card.kind === 'rod' ? h.card : null;
    if (!rod) return false;
    h.rodTriggered = true;
    this.state.pending = {
      kind: 'confirmActivate',
      by: playerId,
      rodId: rod.rodId,
      cardId: rod.id,
      prompt: `是否发动【${rod.name}】的效果？`,
    };
    return true;
  }

  /** 触发单张罗德牌效果，返回是否设置了 pending（先弹技能播报，再执行效果） */
  private triggerRodEffect(playerId: string, h: HandCard): boolean {
    const p = this.getPlayer(playerId)!;
    const rod = h.card.kind === 'rod' ? h.card : null;
    if (!rod) return false;
    const rid = rod.rodId;
    const name = `${p.name} 发动了【${rod.name}】`;

    switch (rid) {
      case '1-1': { // 冷水港市
        if (this.usedCount() > 27) {
          const options = p.hand.filter((x) => x.card.kind !== 'special' && x.card.value <= 7).map((x) => x.card.id);
          if (options.length > 0) {
            return this.announce(playerId, rid, rod.id, name, { kind: 'pickFromHand', by: playerId, rodId: rid, cardId: rod.id, options, prompt: '选择一张 ≤7 的牌混入对手手牌' });
          }
        }
        return false;
      }
      case '1-2': { // 火柴女：两次 d20，均为 10 或 20 → 6/7 调整
        const results = [this.rollDice('d20'), this.rollDice('d20')];
        const lucky = results.every((r) => r === 10 || r === 20);
        return this.announce(playerId, rid, rod.id, `${name}，掷出 ${results[0]}、${results[1]}`, { kind: 'rollDice', by: playerId, rodId: rid, cardId: rod.id, dice: 'd20', count: 2, results, lucky, prompt: '连续掷两次 d20' });
      }
      case '1-3': { // 马克九号
        const faceUps = p.hand.filter((x) => x.faceUp).length;
        const allSun = p.hand.every((x) => x.card.kind !== 'special' && x.card.suit === 'sun');
        if (faceUps >= 2 && allSun) {
          return this.announce(playerId, rid, rod.id, name, { kind: 'pickNumber', by: playerId, rodId: rid, cardId: rod.id, options: [9, 10], prompt: '可将马克九号在 9/10 内调整' });
        }
        return false;
      }
      case '1-4': { // 提斯湖：选对手猜暗牌
        const targets = this.opponentsWithHidden(playerId);
        if (targets.length > 0) {
          return this.announce(playerId, rid, rod.id, name, { kind: 'pickTarget', by: playerId, rodId: rid, cardId: rod.id, targets, prompt: '选择一名对手猜测其暗牌数字' });
        }
        return false;
      }
      case '1-5': // 银月：1~5 调整
        return this.announce(playerId, rid, rod.id, name, { kind: 'pickNumber', by: playerId, rodId: rid, cardId: rod.id, options: [1, 2, 3, 4, 5], prompt: '可将银月在 1~5 内调整' });
      case '1-6': { // 维克托：d20
        const result = this.rollDice('d20');
        return this.announce(playerId, rid, rod.id, `${name}，掷出 ${result} 点`, { kind: 'rollDice', by: playerId, rodId: rid, cardId: rod.id, dice: 'd20', count: 1, results: [result], lucky: false, prompt: '掷一枚 d20' });
      }
      case '1-7': { // 月舞节：被动护盾
        const hasMoon = p.hand.some((x) => x.card.kind !== 'special' && x.card.suit === 'moon');
        const shield = hasMoon && normalSum(p.hand) <= 7;
        if (shield) p.rod.bustShield = true;
        return this.announce(playerId, rid, rod.id, shield ? `${p.name} 的【月舞节】触发护盾` : name);
      }
      case '1-8': // 平衡：被动（爆牌时触发）
        return false;
      case '1-9': { // 毕肖普：选未停牌对手
        const targets = this.state.players
          .filter((x) => x.id !== playerId && x.status === 'playing')
          .map((x) => x.id);
        if (targets.length > 0) {
          return this.announce(playerId, rid, rod.id, name, { kind: 'pickTarget', by: playerId, rodId: rid, cardId: rod.id, targets, prompt: '选择一名未停牌的对手（其下一轮强制抽两张）' });
        }
        return false;
      }
      case '1-10': { // 替身：换暗牌
        const targets = this.opponentsWithHidden(playerId);
        if (targets.length > 0) {
          return this.announce(playerId, rid, rod.id, name, { kind: 'pickTarget', by: playerId, rodId: rid, cardId: rod.id, targets, prompt: '选择一名有暗牌的对手交换暗牌（本局无法停牌）' });
        }
        return false;
      }
      case '1-11': { // 黑暗：非首张 → darkActive
        p.rod.darkActive = true;
        return this.announce(playerId, rid, rod.id, `${p.name} 的【创始·黑暗】生效：后续抽牌隐藏，爆牌后仍可继续`);
      }
      case '1-12': { // 纺织女郎：第 1 或第 3 张 → d20
        const index = p.hand.indexOf(h);
        if (index === 0 || index === 2) {
          const result = this.rollDice('d20');
          const lucky = result === 5 || result === 10;
          return this.announce(playerId, rid, rod.id, `${name}，掷出 ${result} 点`, { kind: 'rollDice', by: playerId, rodId: rid, cardId: rod.id, dice: 'd20', count: 1, results: [result], lucky, prompt: '掷一枚 d20' });
        }
        return false;
      }
      case '1-13': { // 托贝斯克冠军：私密查看
        const targets = this.opponentsWithHidden(playerId);
        if (targets.length > 0) {
          return this.announce(playerId, rid, rod.id, name, { kind: 'pickTarget', by: playerId, rodId: rid, cardId: rod.id, targets, prompt: '选择一名对手私密查看其一张暗牌' });
        }
        return false;
      }
      case '1-14': { // 弗莱彻：非第1张且前一张为花朵偶数
        const index = p.hand.indexOf(h);
        if (index > 0) {
          const prev = p.hand[index - 1];
          if (prev.card.kind !== 'special' && prev.card.suit === 'flower' && prev.card.value % 2 === 0) {
            return this.announce(playerId, rid, rod.id, name, { kind: 'pickNumber', by: playerId, rodId: rid, cardId: rod.id, options: [9, 10], prompt: '可将弗莱彻在 9/10 内调整' });
          }
        }
        return false;
      }
      case '1-15': { // 开拓之风：展示牌组一张
        const revealed = this.tryDraw();
        let upgrade = false;
        if (revealed) {
          this.state.discardPile.push(revealed);
          if (revealed.kind !== 'special' && revealed.suit === 'sun') {
            p.rod.queenAsKing = true;
            upgrade = true;
          }
        }
        return this.announce(playerId, rid, rod.id, upgrade ? `${name}，展示到太阳牌，升级为国王 20 点` : name);
      }
      case '1-16': // 里昂人 / 1-17 约克人：连抽检测
      case '1-17': {
        const before = p.rod.auto21;
        this.checkShipCombo(p);
        if (p.rod.auto21 && !before) {
          return this.announce(playerId, rid, rod.id, `${p.name} 集齐【蓝色里昂人+红色约克人】，点数锁定 21 点！`);
        }
        return false;
      }
      case '1-18': { // 蛇心医院：三次 d20 全 20 → 21
        const results = [this.rollDice('d20'), this.rollDice('d20'), this.rollDice('d20')];
        const lucky = results.every((r) => r === 20);
        return this.announce(playerId, rid, rod.id, `${name}，掷出 ${results.join('、')}`, { kind: 'rollDice', by: playerId, rodId: rid, cardId: rod.id, dice: 'd20', count: 3, results, lucky, prompt: '连续掷三次 d20' });
      }
      // ============ 牌组 2 ============
      case '2-1': { // 枪械·鲁格左轮：手牌总数为单数 → 10/11
        if (p.hand.length % 2 === 1) {
          return this.announce(playerId, rid, rod.id, name, { kind: 'pickNumber', by: playerId, rodId: rid, cardId: rod.id, options: [10, 11], prompt: '可将鲁格左轮在 10/11 内调整' });
        }
        return false;
      }
      case '2-2': { // 摩登女郎·花店姑娘：手牌总数 ≤2 → 选对手，其国王/皇后失效
        if (p.hand.length <= 2) {
          const targets = this.state.players.filter((x) => x.id !== playerId).map((x) => x.id);
          if (targets.length > 0) {
            return this.announce(playerId, rid, rod.id, name, { kind: 'pickTarget', by: playerId, rodId: rid, cardId: rod.id, targets, prompt: '选择一名对手，使其国王/皇后失效' });
          }
        }
        return false;
      }
      case '2-3': { // 汽笛声中的站台：除本牌外有 1 或 2 张罗德牌 → 选有暗牌对手猜花色
        const otherRods = p.hand.filter((x) => x.card.id !== rod.id && x.card.kind === 'rod').length;
        if (otherRods === 1 || otherRods === 2) {
          const targets = this.opponentsWithHidden(playerId);
          if (targets.length > 0) {
            return this.announce(playerId, rid, rod.id, name, { kind: 'pickTarget', by: playerId, rodId: rid, cardId: rod.id, targets, prompt: '选择一名有暗牌的对手猜测其暗牌花色' });
          }
        }
        return false;
      }
      case '2-4': { // 沃土葡萄园：同时持有月/星/花 → 1/3
        const suits = new Set<string>();
        for (const x of p.hand) if (x.card.kind !== 'special') suits.add(x.card.suit);
        if (suits.has('moon') && suits.has('star') && suits.has('flower')) {
          return this.announce(playerId, rid, rod.id, name, { kind: 'pickNumber', by: playerId, rodId: rid, cardId: rod.id, options: [1, 3], prompt: '可将沃土葡萄园在 1/3 内调整' });
        }
        return false;
      }
      case '2-5': { // 创始·死亡：总点数 >21 → 从弃牌堆选牌交换
        if (normalSum(p.hand) > 21 && this.state.discardPile.length > 0) {
          const options = this.state.discardPile.map((c) => c.id);
          return this.announce(playerId, rid, rod.id, name, { kind: 'pickFromDiscard', by: playerId, rodId: rid, cardId: rod.id, options, prompt: '从弃牌堆选择一张牌与创始·死亡交换' });
        }
        return false;
      }
      case '2-6': { // 沉眠公主：两次 d20 均为 10 或 20 → 4/5
        const results = [this.rollDice('d20'), this.rollDice('d20')];
        const lucky = results.every((r) => r === 10 || r === 20);
        return this.announce(playerId, rid, rod.id, `${name}，掷出 ${results[0]}、${results[1]}`, { kind: 'rollDice', by: playerId, rodId: rid, cardId: rod.id, dice: 'd20', count: 2, results, lucky, prompt: '连续掷两次 d20' });
      }
      case '2-7': { // 无头骑士：对手第一张明牌是星辰且 <5 → 其最终 -1
        const targets = this.state.players
          .filter((x) => {
            if (x.id === playerId) return false;
            const up = x.hand.find((h) => h.faceUp);
            return !!up && up.card.kind !== 'special' && up.card.suit === 'star' && up.card.value < 5;
          })
          .map((x) => x.id);
        if (targets.length > 0) {
          return this.announce(playerId, rid, rod.id, name, { kind: 'pickTarget', by: playerId, rodId: rid, cardId: rod.id, targets, prompt: '选择一名对手，使其最终总点数 -1' });
        }
        return false;
      }
      case '2-8': { // 酒馆姑娘：d20 为 1 或 20 → 6/7
        const result = this.rollDice('d20');
        const lucky = result === 1 || result === 20;
        return this.announce(playerId, rid, rod.id, `${name}，掷出 ${result} 点`, { kind: 'rollDice', by: playerId, rodId: rid, cardId: rod.id, dice: 'd20', count: 1, results: [result], lucky, prompt: '掷一枚 d20' });
      }
      case '2-9': { // 婚礼：两次 d20 相差 ≤2 → 4/5
        const results = [this.rollDice('d20'), this.rollDice('d20')];
        const lucky = Math.abs(results[0] - results[1]) <= 2;
        return this.announce(playerId, rid, rod.id, `${name}，掷出 ${results[0]}、${results[1]}`, { kind: 'rollDice', by: playerId, rodId: rid, cardId: rod.id, dice: 'd20', count: 2, results, lucky, prompt: '连续掷两次 d20' });
      }
      case '2-10': { // 王尔德式摔跤：两次 d20 完全相同 → 7/11
        const results = [this.rollDice('d20'), this.rollDice('d20')];
        const lucky = results[0] === results[1];
        return this.announce(playerId, rid, rod.id, `${name}，掷出 ${results[0]}、${results[1]}`, { kind: 'rollDice', by: playerId, rodId: rid, cardId: rod.id, dice: 'd20', count: 2, results, lucky, prompt: '连续掷两次 d20' });
      }
      case '2-11': { // 人类器官·心脏：总点数为奇数 → 选未停牌对手施加契约
        if (normalSum(p.hand) % 2 === 1) {
          const targets = this.state.players.filter((x) => x.id !== playerId && x.status === 'playing').map((x) => x.id);
          if (targets.length > 0) {
            return this.announce(playerId, rid, rod.id, name, { kind: 'pickTarget', by: playerId, rodId: rid, cardId: rod.id, targets, prompt: '选择一名未停牌的对手施加心脏契约' });
          }
        }
        return false;
      }
      case '2-12': { // 卡维尔宝石矿：第 4 张 → 12/13
        if (p.hand.length === 4) {
          return this.announce(playerId, rid, rod.id, name, { kind: 'pickNumber', by: playerId, rodId: rid, cardId: rod.id, options: [12, 13], prompt: '可将卡维尔宝石矿在 12/13 内调整' });
        }
        return false;
      }
      case '2-13': // 迦凯尔：结算时触发
        return false;
      case '2-14': // 创始·时间：主动卡（决策阶段点击发动）
        return false;
      case '2-15': { // 煤气路灯：d6 偶数 → 全场翻开暗牌
        const result = this.rollDice('d6');
        const lucky = result % 2 === 0;
        return this.announce(playerId, rid, rod.id, `${name}，掷出 ${result} 点`, { kind: 'rollDice', by: playerId, rodId: rid, cardId: rod.id, dice: 'd6', count: 1, results: [result], lucky, prompt: '掷一次六面骰' });
      }
      case '2-16': { // 割鼻：d20 ≤10 → 丢最小牌；>10 → 丢最大牌
        const result = this.rollDice('d20');
        return this.announce(playerId, rid, rod.id, `${name}，掷出 ${result} 点`, { kind: 'rollDice', by: playerId, rodId: rid, cardId: rod.id, dice: 'd20', count: 1, results: [result], lucky: false, prompt: '掷一枚 d20' });
      }
      case '2-17': { // 愚者故事·时间使徒：发动 → 弃置重抽（不发动则保留为国王）
        const idx = p.hand.indexOf(h);
        if (idx >= 0) {
          this.discardCard(p, idx);
          const card = this.tryDraw();
          if (card) p.hand.push({ card, faceUp: true, voided: false });
        }
        return this.announce(playerId, rid, rod.id, `${name}，弃置此牌并重抽一张`);
      }
      case '2-18': { // 白雪公主：d20 恰好 9 → 3~9
        const result = this.rollDice('d20');
        const lucky = result === 9;
        return this.announce(playerId, rid, rod.id, `${name}，掷出 ${result} 点`, { kind: 'rollDice', by: playerId, rodId: rid, cardId: rod.id, dice: 'd20', count: 1, results: [result], lucky, prompt: '掷一枚 d20' });
      }
    }
    return false;
  }

  /** 从手牌中移除（不移入弃牌堆，用于换牌/混入） */
  private removeFromHand(player: PlayerState, index: number): HandCard | undefined {
    return player.hand.splice(index, 1)[0];
  }

  /** 里昂人 + 约克人 连续两张 → 21 点 */
  private checkShipCombo(p: PlayerState): void {
    const hand = p.hand;
    if (hand.length < 2) return;
    const a = hand[hand.length - 1].card;
    const b = hand[hand.length - 2].card;
    const isShip = (c: Card): c is RodCard =>
      c.kind === 'rod' &&
      (c.rodId === '1-16' || c.rodId === '1-17') &&
      !p.rod.declined.includes(c.rodId);
    if (isShip(a) && isShip(b) && a.rodId !== b.rodId) p.rod.auto21 = true;
  }

  private opponentsWithHidden(playerId: string): string[] {
    return this.state.players
      .filter((x) => x.id !== playerId && x.hand.some((h) => !h.faceUp))
      .map((x) => x.id);
  }

  /** 毕肖普强制双抽：若两张异色，则目标需选择弃掉一张 */
  private pendingForcedDiscard(playerId: string): boolean {
    const p = this.getPlayer(playerId)!;
    const justDealt = p.hand.slice(-2);
    if (justDealt.length < 2) return false;
    const [c1, c2] = justDealt;
    const suitOf = (c: HandCard): string | null => (c.card.kind === 'special' ? null : c.card.suit);
    const s1 = suitOf(c1);
    const s2 = suitOf(c2);
    if (s1 !== s2) {
      this.state.pending = {
        kind: 'pickFromHand',
        by: playerId,
        rodId: '1-9',
        cardId: '',
        options: [c1.card.id, c2.card.id],
        prompt: '两张强制牌花色不同，请选择放弃其中一张',
      };
      return true;
    }
    return false;
  }

  // ============ 玩家操作 ============

  /** 玩家在本轮做出选择（要牌 / 停牌） */
  chooseAction(playerId: string, action: PlayerAction): void {
    if (this.state.phase !== 'choosing') {
      throw new Error('当前不在要牌阶段');
    }
    const p = this.getPlayer(playerId);
    if (!p) throw new Error(`玩家不存在: ${playerId}`);
    if (p.status !== 'playing') {
      throw new Error(`玩家 ${playerId} 已停牌或已爆牌，无法选择`);
    }
    if (p.hasChosen) {
      throw new Error(`玩家 ${playerId} 本轮已选择`);
    }
    if (action === 'stand' && p.rod.cantStand) {
      throw new Error(`玩家 ${playerId} 受替身效果影响，本局无法停牌`);
    }
    p.hasChosen = true;
    p.lastAction = action;
    this.advance();
  }

  /** 主动掀开自己的首张暗牌（永久翻为明牌，罗德牌立即触发效果） */
  revealHole(playerId: string): void {
    if (this.state.phase !== 'choosing' || this.state.pending) return;
    const p = this.getPlayer(playerId);
    if (!p || p.hand.length === 0) return;
    const hole = p.hand[0];
    if (hole.faceUp) return;
    hole.faceUp = true;
    this.state.phase = 'choosing';
    // 罗德暗牌掀开 → 触发效果（黑暗例外：首张暗牌为黑暗直接获胜，已由 detectInitialRod 标记；主动卡仅翻开不询问）
    if (this.state.rodActive && hole.card.kind === 'rod' && !ROD_BY_ID[hole.card.rodId].active) {
      if (!hole.rodTriggered) {
        if (this.offerRodEffect(playerId, hole)) return;
      }
    }
    // 提斯湖猜中检测
    this.checkGuessesOnReveal(playerId, hole.card);
    this.advance();
  }

  /** 主动发动手中「主动卡」（创始·时间 2-14）：决策阶段点击发动，限一次 */
  activateCard(playerId: string, cardId: string): void {
    if (this.state.phase !== 'choosing' || this.state.pending) return;
    const p = this.getPlayer(playerId);
    if (!p || p.status !== 'playing' || p.hasChosen || p.rod.timeUsed) return;
    const h = p.hand.find((x) => x.card.id === cardId);
    if (!h || h.card.kind !== 'rod' || !ROD_BY_ID[h.card.rodId].active) return;
    this.state.pending = {
      kind: 'multiSelect',
      by: playerId,
      rodId: h.card.rodId,
      cardId: h.card.id,
      targets: this.state.players.map((x) => x.id),
      prompt: '选择要重置手牌的玩家（可多选，含自己）',
    };
  }

  /** 提斯湖：目标掀开暗牌时，检验是否有人猜中 */
  private checkGuessesOnReveal(targetId: string, revealed: Card): void {
    const value = revealed.kind === 'special' ? null : revealed.value;
    if (value == null) return;
    for (const g of this.state.players) {
      const guess = g.rod.guesses.find((x) => x.targetId === targetId && x.value === value);
      if (guess) {
        g.rod.guesses = g.rod.guesses.filter((x) => x !== guess);
        this.state.pending = {
          kind: 'confirm',
          by: g.id,
          rodId: '1-4',
          cardId: '',
          context: targetId,
          prompt: `你猜中了 ${this.getPlayer(targetId)?.name} 的暗牌，是否令其总点数 +1？`,
        };
        return;
      }
    }
  }

  /** 回应待处理交互 */
  resolveInteraction(playerId: string, answer: InteractionAnswer): void {
    const pend = this.state.pending;
    if (!pend) return;
    if (pend.kind === 'announce') {
      this.dismissAnnounce();
      return;
    }
    if (pend.by !== playerId) return;
    this.state.pending = null;

    const p = this.getPlayer(playerId)!;

    if (pend.kind === 'confirmActivate') {
      const found = this.getHandCard(pend.cardId);
      const rodName = ROD_BY_ID[pend.rodId]?.name ?? pend.rodId;
      const activate = answer.type === 'confirm' && answer.value === true;
      if (activate && found && found.card.card.kind === 'rod') {
        const fired = this.triggerRodEffect(playerId, found.card);
        if (fired) return; // 已挂起后续交互（播报/掷骰/选目标等）
        this.logOnly(playerId, pend.rodId, pend.cardId, `${p.name} 发动了【${rodName}】`);
      } else if (pend.rodId === '2-17' && found) {
        // 愚者故事·时间使徒：不发动则保留为正常国王
        found.card.card = { id: 'special-king', kind: 'special', type: 'king' };
        found.card.voided = false;
        this.logOnly(playerId, pend.rodId, pend.cardId, `${p.name} 保留【时间使徒】为国王 20 点`);
      } else {
        if (!p.rod.declined.includes(pend.rodId)) p.rod.declined.push(pend.rodId);
        this.logOnly(playerId, pend.rodId, pend.cardId, `${p.name} 选择不发动【${rodName}】`);
      }
      this.advance();
      return;
    }

    if (answer.type === 'decline') {
      this.advance();
      return;
    }

    switch (pend.rodId) {
      case '1-1': {
        if (pend.kind === 'pickFromHand' && answer.type === 'card') {
          this.state.pending = {
            kind: 'pickTarget', by: playerId, rodId: '1-1', cardId: pend.cardId, context: answer.cardId,
            targets: this.state.players.filter((x) => x.id !== playerId).map((x) => x.id),
            prompt: '选择混入哪名对手的手牌',
          };
          return;
        }
        if (pend.kind === 'pickTarget' && answer.type === 'target' && pend.context) {
          const src = this.getHandCard(pend.context);
          const dst = this.getPlayer(answer.targetId);
          if (src && dst) {
            this.removeFromHand(src.player, src.index);
            dst.hand.push({ card: src.card.card, faceUp: false, voided: false });
          }
        }
        break;
      }
      case '1-2': {
        if (pend.kind === 'rollDice' && pend.lucky) {
          this.state.pending = { kind: 'pickNumber', by: playerId, rodId: '1-2', cardId: pend.cardId, options: [6, 7], prompt: '两次均为 10 或 20，可在 6/7 内调整' };
          return;
        }
        if (pend.kind === 'pickNumber' && answer.type === 'number') {
          this.setRodValue(playerId, pend.cardId, answer.value);
          this.logOnly(playerId, '1-2', pend.cardId, `${p.name} 将【火柴女】调整为 ${answer.value}`);
        }
        break;
      }
      case '1-3': {
        if (answer.type === 'number') {
          this.setRodValue(playerId, pend.cardId, answer.value);
          this.logOnly(playerId, '1-3', pend.cardId, `${p.name} 将【马克九号】调整为 ${answer.value}`);
        }
        break;
      }
      case '1-4': {
        if (pend.kind === 'pickTarget' && answer.type === 'target') {
          this.state.pending = {
            kind: 'guessNumber', by: playerId, rodId: '1-4', cardId: pend.cardId, targetId: answer.targetId,
            prompt: '猜测该对手暗牌数字（1~13）',
          };
          return;
        }
        if (pend.kind === 'guessNumber' && answer.type === 'guess') {
          p.rod.guesses.push({ targetId: pend.targetId, value: answer.value });
        }
        if (pend.kind === 'confirm' && answer.type === 'confirm' && answer.value && pend.context) {
          const t = this.getPlayer(pend.context);
          if (t) t.rod.settlementBonus += 1;
        }
        break;
      }
      case '1-5': {
        if (answer.type === 'number') {
          this.setRodValue(playerId, pend.cardId, answer.value);
          this.logOnly(playerId, '1-5', pend.cardId, `${p.name} 将【银月】调整为 ${answer.value}`);
        }
        break;
      }
      case '1-6': {
        if (pend.kind === 'rollDice') {
          const result = pend.results[0];
          if (result <= 10) {
            this.setRodValue(playerId, pend.cardId, 22);
            this.logOnly(playerId, '1-6', pend.cardId, `${p.name} 的【维克托】点数强制调整为 22`);
          } else {
            this.state.pending = {
              kind: 'pickNumber', by: playerId, rodId: '1-6', cardId: pend.cardId, options: [13, 1],
              prompt: 'd20 > 10，可将维克托在 13/1 内调整',
            };
            return;
          }
        }
        if (pend.kind === 'pickNumber' && answer.type === 'number') {
          this.setRodValue(playerId, pend.cardId, answer.value);
          this.logOnly(playerId, '1-6', pend.cardId, `${p.name} 将【维克托】调整为 ${answer.value}`);
        }
        break;
      }
      case '1-9': {
        if (pend.kind === 'pickTarget' && answer.type === 'target') {
          const t = this.getPlayer(answer.targetId);
          if (t) t.rod.forcedDrawRounds += 1;
        }
        if (pend.kind === 'pickFromHand' && answer.type === 'card') {
          const src = this.getHandCard(answer.cardId);
          if (src) this.discardCard(src.player, src.index);
          this.forcedTwoIds = this.forcedTwoIds.filter((id) => id !== playerId);
        }
        break;
      }
      case '1-10': {
        if (pend.kind === 'pickTarget' && answer.type === 'target') {
          const t = this.getPlayer(answer.targetId);
          const selfCard = this.getHandCard(pend.cardId);
          const tHoleIdx = t ? t.hand.findIndex((h) => !h.faceUp) : -1;
          if (selfCard && t && tHoleIdx >= 0) {
            // 互换：本牌（明）与对方暗牌
            const mine = selfCard.card.card;
            const theirs = t.hand[tHoleIdx].card;
            this.removeFromHand(selfCard.player, selfCard.index);
            t.hand[tHoleIdx].card = mine;
            t.hand[tHoleIdx].faceUp = true;
            // 国王密令·替身为一次性效果：仅首次抽到者能发动，换给目标后不再触发
            t.hand[tHoleIdx].rodTriggered = true;
            p.hand.push({ card: theirs, faceUp: false, voided: false });
            p.rod.cantStand = true;
          }
        }
        break;
      }
      case '1-12': {
        if (pend.kind === 'rollDice' && pend.lucky) {
          p.rod.settlementMinus1 = true;
          this.logOnly(playerId, '1-12', pend.cardId, `${p.name} 的【纺织女郎】获得结算时可 -1 的标记`);
        }
        if (pend.kind === 'confirm' && answer.type === 'confirm') {
          p.rod.settlementMinus1 = false;
          if (answer.value) {
            p.rod.settlementBonus -= 1;
            this.logOnly(playerId, '1-12', pend.cardId, `${p.name} 使用【纺织女郎】将总点数 -1`);
          }
          this.finalizeSettle();
          return;
        }
        break;
      }
      case '1-13': {
        if (pend.kind === 'pickTarget' && answer.type === 'target') {
          const t = this.getPlayer(answer.targetId);
          const hidden = t ? t.hand.find((h) => !h.faceUp) : null;
          if (hidden) p.rod.peeks.push(hidden.card.id);
        }
        break;
      }
      case '1-14': {
        if (answer.type === 'number') {
          this.setRodValue(playerId, pend.cardId, answer.value);
          this.logOnly(playerId, '1-14', pend.cardId, `${p.name} 将【弗莱彻】调整为 ${answer.value}`);
        }
        break;
      }
      case '1-18': {
        if (pend.kind === 'rollDice' && pend.lucky) {
          p.rod.auto21 = true;
          this.logOnly(playerId, '1-18', pend.cardId, `${p.name} 的【蛇心医院】三次 20，本局点数视为 21 点！`);
        }
        break;
      }
      // ============ 牌组 2 ============
      case '2-1': {
        if (answer.type === 'number') {
          this.setRodValue(playerId, pend.cardId, answer.value);
          this.logOnly(playerId, '2-1', pend.cardId, `${p.name} 将【鲁格左轮】调整为 ${answer.value}`);
        }
        break;
      }
      case '2-2': {
        if (pend.kind === 'pickTarget' && answer.type === 'target') {
          const t = this.getPlayer(answer.targetId);
          if (t) {
            for (const h of t.hand) if (h.card.kind === 'special' && !h.voided) h.voided = true;
            this.logOnly(playerId, '2-2', pend.cardId, `${t.name} 的国王/皇后被【花店姑娘】作废`);
          }
        }
        break;
      }
      case '2-3': {
        if (pend.kind === 'pickTarget' && answer.type === 'target') {
          this.state.pending = {
            kind: 'guessSuit', by: playerId, rodId: '2-3', cardId: pend.cardId, context: answer.targetId,
            options: SUITS, prompt: '猜测该对手暗牌的花色',
          };
          return;
        }
        if (pend.kind === 'guessSuit' && answer.type === 'suit' && pend.context) {
          const t = this.getPlayer(pend.context);
          const hidden = t ? t.hand.find((h) => !h.faceUp) : null;
          const suit = hidden && hidden.card.kind !== 'special' ? hidden.card.suit : null;
          if (suit && suit === answer.suit) {
            t!.rod.adjustBlocked = true;
            this.logOnly(playerId, '2-3', pend.cardId, `${p.name} 猜中 ${t!.name} 的暗牌花色，禁止其下一张调整数字的牌生效`);
          } else {
            this.logOnly(playerId, '2-3', pend.cardId, `${p.name} 未猜中暗牌花色`);
          }
        }
        break;
      }
      case '2-4': {
        if (answer.type === 'number') {
          this.setRodValue(playerId, pend.cardId, answer.value);
          this.logOnly(playerId, '2-4', pend.cardId, `${p.name} 将【沃土葡萄园】调整为 ${answer.value}`);
        }
        break;
      }
      case '2-5': {
        if (pend.kind === 'pickFromDiscard' && answer.type === 'card') {
          const idx = this.state.discardPile.findIndex((c) => c.id === answer.cardId);
          if (idx >= 0) {
            const chosen = this.state.discardPile.splice(idx, 1)[0];
            const selfIdx = p.hand.findIndex((h) => h.card.id === pend.cardId);
            if (selfIdx >= 0) {
              const death = p.hand.splice(selfIdx, 1)[0];
              this.state.discardPile.push(death.card);
              p.hand.push({ card: this.neutralizeCard(chosen), faceUp: true, voided: false });
              this.logOnly(playerId, '2-5', pend.cardId, `${p.name} 用【创始·死亡】换取了弃牌堆中的一张牌`);
            }
          }
        }
        break;
      }
      case '2-6': {
        if (pend.kind === 'rollDice' && pend.lucky) {
          this.state.pending = { kind: 'pickNumber', by: playerId, rodId: '2-6', cardId: pend.cardId, options: [4, 5], prompt: '两次均为 10 或 20，可在 4/5 内调整' };
          return;
        }
        if (pend.kind === 'pickNumber' && answer.type === 'number') {
          this.setRodValue(playerId, pend.cardId, answer.value);
          this.logOnly(playerId, '2-6', pend.cardId, `${p.name} 将【沉眠公主】调整为 ${answer.value}`);
        }
        break;
      }
      case '2-7': {
        if (pend.kind === 'pickTarget' && answer.type === 'target') {
          const t = this.getPlayer(answer.targetId);
          if (t) {
            t.rod.settlementBonus -= 1;
            this.logOnly(playerId, '2-7', pend.cardId, `${t.name} 的最终总点数 -1（无头骑士）`);
          }
        }
        break;
      }
      case '2-8': {
        if (pend.kind === 'rollDice' && pend.lucky) {
          this.state.pending = { kind: 'pickNumber', by: playerId, rodId: '2-8', cardId: pend.cardId, options: [6, 7], prompt: 'd20 为 1 或 20，可在 6/7 内调整' };
          return;
        }
        if (pend.kind === 'pickNumber' && answer.type === 'number') {
          this.setRodValue(playerId, pend.cardId, answer.value);
          this.logOnly(playerId, '2-8', pend.cardId, `${p.name} 将【酒馆姑娘】调整为 ${answer.value}`);
        }
        break;
      }
      case '2-9': {
        if (pend.kind === 'rollDice' && pend.lucky) {
          this.state.pending = { kind: 'pickNumber', by: playerId, rodId: '2-9', cardId: pend.cardId, options: [4, 5], prompt: '两次相差 ≤2，可在 4/5 内调整' };
          return;
        }
        if (pend.kind === 'pickNumber' && answer.type === 'number') {
          this.setRodValue(playerId, pend.cardId, answer.value);
          this.logOnly(playerId, '2-9', pend.cardId, `${p.name} 将【婚礼】调整为 ${answer.value}`);
        }
        break;
      }
      case '2-10': {
        if (pend.kind === 'rollDice' && pend.lucky) {
          this.state.pending = { kind: 'pickNumber', by: playerId, rodId: '2-10', cardId: pend.cardId, options: [7, 11], prompt: '两次完全相同，可在 7/11 内调整' };
          return;
        }
        if (pend.kind === 'pickNumber' && answer.type === 'number') {
          this.setRodValue(playerId, pend.cardId, answer.value);
          this.logOnly(playerId, '2-10', pend.cardId, `${p.name} 将【王尔德式摔跤】调整为 ${answer.value}`);
        }
        break;
      }
      case '2-11': {
        if (pend.kind === 'pickTarget' && answer.type === 'target') {
          const t = this.getPlayer(answer.targetId);
          if (t) {
            t.rod.heartContract = true;
            this.logOnly(playerId, '2-11', pend.cardId, `${t.name} 被施加心脏契约`);
          }
        }
        break;
      }
      case '2-12': {
        if (answer.type === 'number') {
          this.setRodValue(playerId, pend.cardId, answer.value);
          this.logOnly(playerId, '2-12', pend.cardId, `${p.name} 将【卡维尔宝石矿】调整为 ${answer.value}`);
        }
        break;
      }
      case '2-13': {
        if (pend.kind === 'guessSuit' && answer.type === 'suit') {
          const top = this.deck[0];
          const suit = top && top.kind !== 'special' ? top.suit : null;
          if (suit && suit === answer.suit) {
            p.rod.gakielWin = true;
            this.logOnly(playerId, '2-13', pend.cardId, `${p.name} 猜中牌库顶花色，免于爆牌获胜！`);
          } else {
            this.logOnly(playerId, '2-13', pend.cardId, `${p.name} 未猜中花色`);
          }
          this.finalizeSettle();
          return;
        }
        break;
      }
      case '2-14': {
        if (pend.kind === 'multiSelect' && answer.type === 'multiSelect') {
          p.rod.timeUsed = true;
          for (const id of answer.targetIds) {
            const t = this.getPlayer(id);
            if (!t) continue;
            const count = t.hand.length;
            this.discardHand(t);
            for (let k = 0; k < count; k++) {
              const card = this.tryDraw();
              if (!card) break;
              t.hand.push({ card, faceUp: k !== 0, voided: false });
            }
          }
          this.logOnly(playerId, '2-14', pend.cardId, `${p.name} 发动【创始·时间】，重置了 ${answer.targetIds.length} 名玩家的手牌`);
          for (const id of answer.targetIds) {
            if (this.triggerNewRodCards(id)) return;
          }
        }
        break;
      }
      case '2-15': {
        if (pend.kind === 'rollDice' && pend.lucky) {
          for (const q of this.state.players) {
            const hole = q.hand[0];
            if (hole && !hole.faceUp) hole.faceUp = true;
          }
          this.logOnly(playerId, '2-15', pend.cardId, `【煤气路灯】生效：所有玩家翻开首张暗牌`);
        }
        break;
      }
      case '2-16': {
        if (pend.kind === 'rollDice') {
          const dir = pend.results[0] <= 10 ? 'min' : 'max';
          const targets = this.state.players.filter((x) => x.id !== playerId).map((x) => x.id);
          if (targets.length > 0) {
            this.state.pending = {
              kind: 'pickTarget', by: playerId, rodId: '2-16', cardId: pend.cardId, context: dir, targets,
              prompt: dir === 'min' ? '选择目标，丢弃其点数最小的牌' : '选择目标，丢弃其点数最大的牌',
            };
            return;
          }
        }
        if (pend.kind === 'pickTarget' && answer.type === 'target' && pend.context) {
          const t = this.getPlayer(answer.targetId);
          if (t) {
            const dir = pend.context as 'min' | 'max';
            const values: number[] = [];
            for (const h of t.hand) if (h.card.kind !== 'special') values.push(h.card.value);
            if (values.length > 0) {
              const targetValue = dir === 'min' ? Math.min(...values) : Math.max(...values);
              const matches = t.hand.filter((h) => h.card.kind !== 'special' && h.card.value === targetValue);
              if (matches.length === 1) {
                this.discardCard(t, t.hand.indexOf(matches[0]));
                this.logOnly(playerId, '2-16', pend.cardId, `${t.name} 丢弃了一张 ${targetValue} 点牌（割鼻）`);
              } else {
                this.logOnly(playerId, '2-16', pend.cardId, `【割鼻】无效：目标有多张同点牌`);
              }
            }
          }
        }
        break;
      }
      case '2-17':
        break;
      case '2-18': {
        if (pend.kind === 'rollDice' && pend.lucky) {
          const self = this.getHandCard(pend.cardId);
          const selfValue = self && self.card.card.kind === 'rod' ? self.card.card.value : 0;
          const rest = normalSum(p.hand) - selfValue;
          const options: number[] = [];
          for (let v = 3; v <= 9; v++) {
            const total = rest + v;
            if (total !== 20 && total !== 21) options.push(v);
          }
          if (options.length > 0) {
            this.state.pending = { kind: 'pickNumber', by: playerId, rodId: '2-18', cardId: pend.cardId, options, prompt: 'd20 为 9，可在 3~9 内调整（不能使总点数成为 20/21）' };
            return;
          }
        }
        if (pend.kind === 'pickNumber' && answer.type === 'number') {
          this.setRodValue(playerId, pend.cardId, answer.value);
          p.rod.disableOthers = true;
          this.logOnly(playerId, '2-18', pend.cardId, `${p.name} 将【白雪公主】调整为 ${answer.value}，本轮其他罗德牌不生效`);
        }
        break;
      }
    }

    this.advance();
  }

  private setRodValue(playerId: string, cardId: string, value: number): void {
    const found = this.getHandCard(cardId);
    if (!found || found.card.card.kind !== 'rod') return;
    const p = this.getPlayer(playerId);
    const series = ROD_BY_ID[found.card.card.rodId].series;
    if (p && p.rod.adjustBlocked && series !== 'origin') {
      p.rod.adjustBlocked = false;
      this.logOnly(playerId, found.card.card.rodId, cardId, `${p.name} 的数字调整被【汽笛声中的站台】禁止`);
      return;
    }
    found.card.card.value = value;
  }

  /** 将弃牌堆选出的牌中性化（罗德牌只取其基础点数，转为普通牌） */
  private neutralizeCard(card: Card): Card {
    if (card.kind !== 'rod') return card;
    const def = ROD_BY_ID[card.rodId];
    const labels = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
    const rank = labels[Math.min(13, Math.max(1, def.baseValue)) - 1] as import('./types.ts').RankLabel;
    return { id: card.id, kind: 'normal', suit: def.suit, rank, value: def.baseValue as import('./types.ts').RankValue };
  }

  // ============ 结算 ============

  /** 结算（两段式：先处理纺织女郎 -1 选择，再最终判定） */
  private settle(): void {
    this.applyHeartContracts();
    for (const p of this.state.players) {
      if (p.rod.settlementMinus1) {
        this.state.phase = 'settled';
        this.state.pending = {
          kind: 'confirm', by: p.id, rodId: '1-12', cardId: '',
          prompt: '放工的纺织女郎：是否在最终结算时将自己的总点数 -1？',
        };
        return;
      }
    }
    this.finalizeSettle();
  }

  /** 人类器官·心脏契约：结算时按对手总点数奇偶 ±2 */
  private applyHeartContracts(): void {
    for (const p of this.state.players) {
      if (!p.rod.heartContract) continue;
      const base = normalSum(p.hand) + p.rod.settlementBonus;
      const even = base % 2 === 0;
      p.rod.settlementBonus += even ? -2 : 2;
      p.rod.heartContract = false;
      this.logOnly(p.id, '2-11', '', `${p.name} 的心脏契约生效：总点数为${even ? '偶数，-2' : '奇数，+2'}`);
    }
  }

  private finalizeSettle(): void {
    for (const p of this.state.players) revealAll(p);

    // 黑暗首张暗牌：直接获胜
    const instant = this.state.players.filter((p) => p.rod.instantWin);
    let resultMap: Record<string, GameResult> = {};
    let winners: string[] = [];
    this.state.allBustDraw = false;

    if (instant.length > 0) {
      for (const w of instant) {
        this.logOnly(w.id, '1-11', '', `${w.name} 的【创始·黑暗】为开局首张暗牌，直接获胜！`);
      }
      for (const p of this.state.players) {
        resultMap[p.id] = instant.some((w) => w.id === p.id) ? 'win' : 'lose';
      }
      winners = instant.map((p) => p.id);
    } else {
      const scoreOf = (p: PlayerState): Score =>
        p.rod.gakielWin ? { kind: 'normal', value: 1 } : computeHandScore(p.hand, p.rod);
      const scores = this.state.players.map((p) => ({
        playerId: p.id,
        score: scoreOf(p),
      }));

      const nonBust = scores.filter((s) => s.score.kind !== 'bust');
      if (nonBust.length === 0) {
        // 迦凯尔(2-13)：全场爆牌且爆牌点数差距 ≤2 → 持有者可猜花色
        const holder = this.state.players.find(
          (p) => hasRodCard(p.hand, '2-13') && !p.rod.declined.includes('2-13') && !p.rod.gakielResolved,
        );
        if (holder) {
          const totals = this.state.players.map((p) => normalSum(p.hand) + p.rod.settlementBonus);
          const gap = Math.max(...totals) - Math.min(...totals);
          if (gap <= 2) {
            holder.rod.gakielResolved = true;
            this.state.phase = 'settled';
            this.state.pending = {
              kind: 'guessSuit', by: holder.id, rodId: '2-13', cardId: '', options: SUITS,
              prompt: '全场均爆牌且差距 ≤2：猜测牌库顶下一张牌的花色，猜中免于爆牌获胜',
            };
            return;
          }
        }
        this.state.allBustDraw = true;
        for (const s of scores) resultMap[s.playerId] = 'draw';
      } else {
        let best: Score = nonBust[0].score;
        for (const s of nonBust) {
          if (compareScore(s.score, best) > 0) best = s.score;
        }
        winners = nonBust.filter((s) => compareScore(s.score, best) === 0).map((s) => s.playerId);
        if (winners.length === 1) {
          for (const s of scores) {
            resultMap[s.playerId] = s.playerId === winners[0] ? 'win' : 'lose';
          }
        } else {
          for (const s of scores) {
            resultMap[s.playerId] = winners.includes(s.playerId) ? 'draw' : 'lose';
          }
        }
      }
    }

    const settlement: SettlementEntry[] = this.state.players.map((p) => ({
      playerId: p.id,
      score: p.rod.gakielWin ? { kind: 'normal', value: 1 } : computeHandScore(p.hand, p.rod),
      result: resultMap[p.id],
    }));

    this.state.settlement = settlement;
    this.state.winners = winners;
    this.state.pending = null;
    this.state.phase = 'settled';
  }

  // ============ 视图 ============

  /** 返回权威完整状态（深拷贝，含所有暗牌真实信息） */
  getState(): GameState {
    this.state.deckSize = this.deck.length;
    return structuredClone(this.state);
  }

  /** 返回面向某玩家的视图：隐藏其他玩家未翻开暗牌的真实花色与点数 */
  getView(viewerId: string): PublicGameView {
    const state = this.getState();
    return buildPublicView(state, viewerId);
  }

  /** 是否有未完成选择的 AI 玩家（联机服务端据此驱动补位 AI） */
  pendingAIPlayers(): string[] {
    if (this.state.phase !== 'choosing' || this.state.pending) return [];
    return this.state.players
      .filter((p) => p.isAI && p.status === 'playing' && !p.hasChosen)
      .map((p) => p.id);
  }

  /** 当前是否等待某 AI 玩家回应交互（播报不由 AI 自动关闭，由观察者横幅处理） */
  pendingAIInteraction(): string | null {
    const pend = this.state.pending;
    if (!pend || pend.kind === 'announce') return null;
    const p = this.getPlayer(pend.by);
    return p?.isAI ? p.id : null;
  }

  // ============ 序列化（供服务端持久化到数据库并跨请求重载） ============

  /** 生成可持久化的完整快照（含牌堆、状态与续接交互） */
  snapshot(): EngineSnapshot {
    this.state.deckSize = this.deck.length;
    return {
      deck: [...this.deck],
      state: structuredClone(this.state),
      dealtThisRound: this.dealtThisRound,
      forcedTwoIds: [...this.forcedTwoIds],
      nextPending: this.nextPending ? structuredClone(this.nextPending) : null,
    };
  }

  /** 从快照恢复引擎（不重新发牌；rng 仅用于后续新掷骰） */
  static restore(snap: EngineSnapshot, options: { rng?: () => number } = {}): GameEngine {
    const engine = Object.create(GameEngine.prototype) as GameEngine;
    engine.deck = [...snap.deck];
    engine.state = structuredClone(snap.state);
    engine.rng = options.rng ?? Math.random;
    engine.dealtThisRound = snap.dealtThisRound;
    engine.forcedTwoIds = [...snap.forcedTwoIds];
    engine.nextPending = snap.nextPending ? structuredClone(snap.nextPending) : null;
    return engine;
  }
}

/** 引擎持久化快照（可 JSON 序列化，不含闭包） */
export interface EngineSnapshot {
  deck: Card[];
  state: GameState;
  dealtThisRound: boolean;
  forcedTwoIds: string[];
  nextPending: PendingInteraction | null;
}

/** 纯函数：根据权威状态构建面向观察者的视图（暗牌隔离） */
export function buildPublicView(state: GameState, viewerId: string): PublicGameView {
  const settled = state.phase === 'settled';
  const viewer = state.players.find((p) => p.id === viewerId);
  const viewerPeeks = viewer?.rod.peeks ?? [];
  return {
    phase: state.phase,
    round: state.round,
    turnOrder: state.turnOrder,
    deckSize: state.deckSize,
    winners: state.winners,
    allBustDraw: state.allBustDraw,
    rodActive: state.rodActive,
    pending:
      state.pending && (state.pending.kind === 'announce' || state.pending.by === viewerId)
        ? state.pending
        : null,
    log: state.log,
    discardPile: state.discardPile,
    players: state.players.map((p) => {
      const isOwner = p.id === viewerId;
      const revealed = settled || p.status === 'busted';
      const visibleCards = revealed || isOwner
        ? p.hand
        : p.hand.filter((h) => h.faceUp || viewerPeeks.includes(h.card.id));
      return {
        id: p.id,
        name: p.name,
        isAI: p.isAI,
        status: p.status,
        hasChosen: p.hasChosen,
        lastAction: p.lastAction,
        rod: isOwner ? p.rod : { ...p.rod, peeks: [], guesses: [] },
        hasUnvoidedSpecial: hasUnvoidedSpecial(visibleCards),
        displayTotal: revealed || isOwner ? displayTotal(p.hand, p.rod) : displayTotal(visibleCards, p.rod),
        hand: p.hand.map((h) => {
          const visible = isOwner || h.faceUp || settled || viewerPeeks.includes(h.card.id);
          return {
            card: visible ? h.card : null,
            faceUp: h.faceUp,
            voided: visible ? h.voided : false,
            rodTriggered: h.rodTriggered,
          };
        }),
      };
    }),
    settlement: state.settlement
      ? state.settlement.map((s) => {
          const p = state.players.find((pp) => pp.id === s.playerId)!;
          return {
            ...s,
            name: p.name,
            isAI: p.isAI,
            revealedHand: p.hand,
          };
        })
      : null,
  };
}
