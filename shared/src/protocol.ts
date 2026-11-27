import type { PublicGameView } from './types';

/** 联机大厅中的一名玩家/席位 */
export interface LobbyPlayer {
  id: string;
  name: string;
  isAI: boolean;
  ready: boolean;
  isHost: boolean;
}

export type RoomPhase = 'lobby' | 'playing';

/** 服务端下发给单个 socket 的房间状态（游戏视图已按观察者个性化） */
export interface RoomState {
  code: string;
  phase: RoomPhase;
  viewerId: string;
  players: LobbyPlayer[];
  /** 进行中的游戏视图（phase === 'playing' 时存在，已做暗牌隔离） */
  game: PublicGameView | null;
  /** 本轮思考截止时间（epoch ms），无倒计时时为 null */
  deadline: number | null;
}

/** 客户端 → 服务端 */
export type ClientEvent =
  | { t: 'createRoom'; name: string }
  | { t: 'joinRoom'; code: string; name: string }
  | { t: 'addAI' }
  | { t: 'removeAI' }
  | { t: 'toggleReady' }
  | { t: 'startGame' }
  | { t: 'backToLobby' }
  | { t: 'gameAction'; action: 'hit' | 'stand' }
  | { t: 'leaveRoom' };

/** 服务端 → 客户端 */
export type ServerEvent =
  | { t: 'roomState'; state: RoomState }
  | { t: 'error'; message: string }
  | { t: 'kicked'; message: string };

export const ROUND_DURATION_MS = 20_000;
export const MAX_PLAYERS = 4;
export const MIN_PLAYERS = 2;
