import type { Server, Socket } from 'socket.io';
import {
  GameEngine,
  decideAIAction,
  MAX_PLAYERS,
  MIN_PLAYERS,
  ROUND_DURATION_MS,
  type LobbyPlayer,
  type PlayerAction,
  type RoomPhase,
  type RoomState,
} from '@card21/shared';

export interface Seat {
  id: string;
  name: string;
  isAI: boolean;
  ready: boolean;
  isHost: boolean;
  socketId: string | null;
}

/**
 * 服务端权威房间：
 * - 大厅阶段：管理席位、准备、AI 补位
 * - 对局阶段：持有 GameEngine，向每位玩家下发个性化视图（暗牌隔离）
 * - 回合倒计时：超时自动停牌
 */
export class Room {
  readonly code: string;
  private io: Server;
  seats: Seat[] = [];
  phase: RoomPhase = 'lobby';
  engine: GameEngine | null = null;
  deadline: number | null = null;

  private deadlineRound = 0;
  private timer: ReturnType<typeof setInterval> | null = null;
  private scheduledAI = new Set<string>();

  constructor(code: string, io: Server) {
    this.code = code;
    this.io = io;
  }

  get hostId(): string | null {
    return this.seats.find((s) => s.isHost)?.id ?? null;
  }

  isHost(socketId: string): boolean {
    return this.seats.find((s) => s.socketId === socketId)?.isHost ?? false;
  }

  get size(): number {
    return this.seats.length;
  }

  addHuman(socket: Socket, name: string): boolean {
    if (this.phase !== 'lobby') return false;
    if (this.seats.length >= MAX_PLAYERS) return false;
    const isHost = this.seats.length === 0;
    this.seats.push({ id: socket.id, name, isAI: false, ready: false, isHost, socketId: socket.id });
    void socket.join(this.code);
    return true;
  }

  addAI(): boolean {
    if (this.phase !== 'lobby') return false;
    if (this.seats.length >= MAX_PLAYERS) return false;
    const n = this.seats.filter((s) => s.isAI).length + 1;
    this.seats.push({
      id: `ai-${n}-${Math.random().toString(36).slice(2, 7)}`,
      name: `AI · ${n}`,
      isAI: true,
      ready: true,
      isHost: false,
      socketId: null,
    });
    return true;
  }

  removeAI(): boolean {
    if (this.phase !== 'lobby') return false;
    const idx = this.seats.findIndex((s) => s.isAI);
    if (idx === -1) return false;
    this.seats.splice(idx, 1);
    return true;
  }

  toggleReady(socketId: string): void {
    const s = this.seats.find((x) => x.socketId === socketId);
    if (s && !s.isAI) s.ready = !s.ready;
  }

  private canStart(): boolean {
    return this.seats.length >= MIN_PLAYERS && this.seats.every((s) => s.ready);
  }

  startGame(): boolean {
    if (this.seats.length < MIN_PLAYERS || this.seats.length > MAX_PLAYERS) return false;
    if (this.phase === 'lobby' && !this.canStart()) return false;

    this.engine = new GameEngine(
      this.seats.map((s) => ({ id: s.id, name: s.name, isAI: s.isAI })),
    );
    this.phase = 'playing';
    this.deadline = null;
    this.deadlineRound = 0;
    this.scheduledAI.clear();
    this.startTimer();
    this.broadcast();
    this.scheduleAI();
    return true;
  }

  gameAction(socketId: string, action: PlayerAction): void {
    if (this.phase !== 'playing' || !this.engine) return;
    try {
      this.engine.chooseAction(socketId, action);
    } catch {
      return;
    }
    this.broadcast();
    this.scheduleAI();
  }

  backToLobby(): void {
    this.stopTimer();
    this.engine = null;
    this.phase = 'lobby';
    this.deadline = null;
    this.scheduledAI.clear();
    for (const s of this.seats) s.ready = s.isAI;
    this.broadcast();
  }

  /** 移除一名真人；返回 true 表示房间已空，可销毁 */
  removeHuman(socketId: string): boolean {
    const idx = this.seats.findIndex((s) => s.socketId === socketId);
    if (idx === -1) return false;
    const wasHost = this.seats[idx].isHost;
    const seatId = this.seats[idx].id;

    // 对局中离开：自动停牌以免阻塞本轮
    if (this.phase === 'playing' && this.engine) {
      try {
        const st = this.engine.getState();
        const p = st.players.find((pp) => pp.id === seatId);
        if (p && p.status === 'playing' && !p.hasChosen) this.engine.chooseAction(seatId, 'stand');
      } catch {
        /* ignore */
      }
    }

    this.seats.splice(idx, 1);
    if (this.seats.length === 0) return true;

    if (wasHost) {
      for (const s of this.seats) s.isHost = false;
      const nextHost = this.seats.find((s) => !s.isAI);
      if (nextHost) nextHost.isHost = true;
    }
    this.broadcast();
    this.scheduleAI();
    return false;
  }

  dispose(): void {
    this.stopTimer();
  }

  broadcast(): void {
    for (const s of this.seats) {
      if (!s.socketId) continue;
      const state: RoomState = {
        code: this.code,
        phase: this.phase,
        viewerId: s.id,
        players: this.lobbyPlayers(),
        game: this.engine ? this.engine.getView(s.id) : null,
        deadline: this.deadline,
      };
      this.io.to(s.socketId).emit('roomState', state);
    }
  }

  private lobbyPlayers(): LobbyPlayer[] {
    return this.seats.map((s) => ({
      id: s.id,
      name: s.name,
      isAI: s.isAI,
      ready: s.ready,
      isHost: s.isHost,
    }));
  }

  private startTimer(): void {
    this.stopTimer();
    this.timer = setInterval(() => this.tick(), 500);
  }

  private stopTimer(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  private tick(): void {
    if (this.phase !== 'playing' || !this.engine) return;
    const state = this.engine.getState();

    if (state.phase === 'choosing') {
      if (this.deadline == null || state.round !== this.deadlineRound) {
        this.deadlineRound = state.round;
        this.deadline = Date.now() + ROUND_DURATION_MS;
        this.broadcast();
      }
      if (Date.now() >= this.deadline) {
        let changed = false;
        for (const s of this.seats) {
          if (s.isAI) continue;
          const p = state.players.find((pp) => pp.id === s.id);
          if (p && p.status === 'playing' && !p.hasChosen) {
            try {
              this.engine.chooseAction(s.id, 'stand');
              changed = true;
            } catch {
              /* ignore */
            }
          }
        }
        if (changed) {
          this.deadline = null;
          this.broadcast();
          this.scheduleAI();
        }
      }
    } else {
      this.deadline = null;
    }
  }

  private scheduleAI(): void {
    if (this.phase !== 'playing' || !this.engine) return;
    const pending = this.engine.pendingAIPlayers();
    for (const id of pending) {
      if (this.scheduledAI.has(id)) continue;
      this.scheduledAI.add(id);
      const delay = 600 + Math.floor(Math.random() * 900);
      setTimeout(() => {
        this.scheduledAI.delete(id);
        if (this.phase !== 'playing' || !this.engine) return;
        const st = this.engine.getState();
        const p = st.players.find((pp) => pp.id === id);
        if (!p || p.status !== 'playing' || p.hasChosen) return;
        try {
          this.engine.chooseAction(id, decideAIAction(p.hand));
        } catch {
          /* ignore */
        }
        this.broadcast();
        this.scheduleAI();
      }, delay);
    }
  }
}
