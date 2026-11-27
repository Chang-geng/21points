import type { ChatMessage, ChatType, PublicGameView, SeriesFormat, SeriesState } from '@card21/shared';

/** 联机模式：经典 / 罗德牌组1 / 罗德牌组2 */
export type OnlineMode = 'CLASSIC' | 'RHODES_1' | 'RHODES_2';

export type OnlineStatus = 'WAITING' | 'DECISION' | 'INTERACTION' | 'SETTLEMENT';

export interface OnlineSeat {
  playerId: string;
  nickname: string;
  isAI: boolean;
  isHost: boolean;
}

/** 服务端下发给某观察者的房间状态（游戏视图已按观察者做暗牌隔离） */
export interface OnlineRoomState {
  code: string;
  mode: OnlineMode;
  status: OnlineStatus;
  viewerId: string;
  version: number;
  players: OnlineSeat[];
  seriesFormat: SeriesFormat;
  series: SeriesState;
  chat: ChatMessage[];
  game: PublicGameView | null;
}

const API_BASE = '/functions/v1/app/api/room';
const PLAYER_KEY = 'card21.playerId';

function uuid(): string {
  try {
    if (crypto.randomUUID) return crypto.randomUUID();
  } catch {
    /* ignore */
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

/** 持久化的本机玩家标识（刷新页面/断线重连保持一致） */
export function getPlayerId(): string {
  try {
    let id = localStorage.getItem(PLAYER_KEY);
    if (!id) {
      id = uuid();
      localStorage.setItem(PLAYER_KEY, id);
    }
    return id;
  } catch {
    return uuid();
  }
}

interface ApiEnvelope {
  roomCode?: string;
  playerId?: string;
  state: OnlineRoomState;
}

async function requestJson<T = ApiEnvelope>(path: string, init?: RequestInit): Promise<T> {
  let resp: Response;
  try {
    resp = await fetch(`${API_BASE}${path}`, {
      ...init,
      headers: { 'content-type': 'application/json', ...(init?.headers ?? {}) },
      credentials: 'same-origin',
    });
  } catch {
    throw new Error('无法连接联机服务，请稍后重试');
  }
  if (resp.status === 401) throw new Error('需要登录后才能联机');
  if (!resp.ok) {
    let code = '请求失败';
    try {
      const body = await resp.json();
      if (body && typeof body.error === 'string') code = body.error;
    } catch {
      /* ignore */
    }
    throw new Error(codeOf(code));
  }
  const data = (await resp.json()) as T;
  if (!data || typeof data !== 'object') throw new Error('联机服务返回了无效数据');
  return data;
}

function codeOf(code: string): string {
  const map: Record<string, string> = {
    not_found: '房间不存在',
    room_full: '房间已满',
    game_started: '该房间已开始游戏，无法加入',
    not_host: '只有房主可以执行此操作',
    not_waiting: '当前状态无法执行此操作',
    need_more_players: '至少需要 2 名玩家才能开始',
    invalid_mode: '无效的游戏模式',
    invalid_player: '玩家标识无效',
    not_in_room: '你不在该房间中',
    not_started: '游戏尚未开始',
    write_conflict: '操作冲突，请重试',
  };
  return map[code] ?? '操作失败，请重试';
}

const post = (path: string, body: unknown) =>
  requestJson<ApiEnvelope>(path, { method: 'POST', body: JSON.stringify(body) });

export const onlineHttp = {
  createRoom(nickname: string, mode: OnlineMode, seriesFormat: SeriesFormat, playerId: string) {
    return post('/create', { nickname, mode, seriesFormat, playerId });
  },
  joinRoom(roomCode: string, nickname: string, playerId: string) {
    return post('/join', { roomCode, nickname, playerId });
  },
  addAI(roomCode: string, playerId: string) {
    return post('/add-ai', { roomCode, playerId });
  },
  start(roomCode: string, playerId: string) {
    return post('/start', { roomCode, playerId });
  },
  nextRound(roomCode: string, playerId: string) {
    return post('/next-round', { roomCode, playerId });
  },
  chat(roomCode: string, playerId: string, type: ChatType, content: string) {
    return post('/chat', { roomCode, playerId, type, content });
  },
  action(roomCode: string, playerId: string, payload: { type: string; answer?: unknown; cardId?: string }) {
    return post('/action', { roomCode, playerId, ...payload });
  },
  backToLobby(roomCode: string, playerId: string) {
    return post('/back-to-lobby', { roomCode, playerId });
  },
  leave(roomCode: string, playerId: string) {
    return post('/leave', { roomCode, playerId });
  },
  state(roomCode: string, playerId: string) {
    return requestJson<ApiEnvelope>(
      `/state?roomCode=${encodeURIComponent(roomCode)}&playerId=${encodeURIComponent(playerId)}`,
    );
  },
};
