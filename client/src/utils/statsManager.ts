/**
 * 本地战绩与连胜统计（localStorage 持久化）。
 * 单例模式；recordMatchResult 通过 matchId 去重，防止组件重渲染导致同一局重复累加。
 */

export type MatchResult = 'win' | 'draw' | 'lose';

/** 获胜牌型（仅胜利时有效） */
export type WinKind = 'twentyone' | 'royal20' | 'normal';

export interface MatchOutcome {
  result: MatchResult;
  /** 获胜牌型：21 点 / 王牌锁定 20 点 / 普通点数 */
  winKind?: WinKind;
  /** 是否因爆牌出局（失败时计入爆牌次数） */
  busted?: boolean;
}

export interface PlayerStats {
  totalGames: number;
  wins: number;
  losses: number;
  draws: number;
  currentStreak: number;
  maxStreak: number;
  perfect21Count: number;
  royalWinCount: number;
  bustCount: number;
}

export interface RecordResult {
  stats: PlayerStats;
  /** 本次胜利是否刷新了历史最高连胜 */
  newRecord: boolean;
}

const STORAGE_KEY = 'star21_player_stats';

const EMPTY: PlayerStats = {
  totalGames: 0,
  wins: 0,
  losses: 0,
  draws: 0,
  currentStreak: 0,
  maxStreak: 0,
  perfect21Count: 0,
  royalWinCount: 0,
  bustCount: 0,
};

/** 生成一个全局唯一的对局标识（用于战绩去重） */
export function newMatchId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

class StatsManager {
  private stats: PlayerStats;
  private recorded = new Set<string>();

  constructor() {
    this.stats = this.load();
  }

  private load(): PlayerStats {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return { ...EMPTY };
      const parsed = JSON.parse(raw) as Partial<PlayerStats>;
      return { ...EMPTY, ...parsed };
    } catch {
      return { ...EMPTY };
    }
  }

  private save(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.stats));
    } catch {
      /* ignore */
    }
  }

  getStats(): PlayerStats {
    return { ...this.stats };
  }

  recordMatchResult(matchId: string, outcome: MatchOutcome): RecordResult {
    if (this.recorded.has(matchId)) {
      return { stats: this.getStats(), newRecord: false };
    }
    this.recorded.add(matchId);

    const s = this.stats;
    const prevMax = s.maxStreak;
    s.totalGames += 1;
    let newRecord = false;

    if (outcome.result === 'win') {
      s.wins += 1;
      s.currentStreak += 1;
      if (s.currentStreak > s.maxStreak) s.maxStreak = s.currentStreak;
      newRecord = s.currentStreak > prevMax;
      if (outcome.winKind === 'twentyone') s.perfect21Count += 1;
      else if (outcome.winKind === 'royal20') s.royalWinCount += 1;
    } else if (outcome.result === 'draw') {
      // 平局保留连胜不中断
      s.draws += 1;
    } else {
      s.losses += 1;
      s.currentStreak = 0;
      if (outcome.busted) s.bustCount += 1;
    }

    this.save();
    return { stats: this.getStats(), newRecord };
  }

  resetStats(): void {
    this.stats = { ...EMPTY };
    this.recorded.clear();
    this.save();
  }
}

export const statsManager = new StatsManager();
