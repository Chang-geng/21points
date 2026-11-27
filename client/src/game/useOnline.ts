import { useCallback, useEffect, useRef, useState } from 'react';
import type { ChatType, InteractionAnswer, PlayerAction, SeriesFormat } from '@card21/shared';
import { getPlayerId, onlineHttp, type OnlineMode, type OnlineRoomState } from './onlineHttp';

export type OnlinePhase = 'idle' | 'lobby' | 'playing' | 'error';

export interface OnlineApi {
  phase: OnlinePhase;
  error: string | null;
  room: OnlineRoomState | null;
  playerId: string;
  createRoom: (name: string, mode: OnlineMode, seriesFormat: SeriesFormat) => Promise<void>;
  joinRoom: (code: string, name: string) => Promise<void>;
  addAI: () => Promise<void>;
  startGame: () => Promise<void>;
  nextRound: () => Promise<void>;
  sendChat: (type: ChatType, content: string) => Promise<void>;
  backToLobby: () => Promise<void>;
  act: (action: PlayerAction) => Promise<void>;
  revealHole: () => Promise<void>;
  resolveInteraction: (answer: InteractionAnswer) => Promise<void>;
  activateCard: (cardId: string) => Promise<void>;
  leave: () => Promise<void>;
}

const POLL_MS = 1200;

/** 联机对局：HTTP 轮询同步房间状态（每 1.2s），云端数据库权威结算 */
export function useOnline(): OnlineApi {
  const playerId = useRef(getPlayerId()).current;
  const [session, setSession] = useState<{ code: string } | null>(null);
  const [room, setRoom] = useState<OnlineRoomState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const busyRef = useRef(false);

  useEffect(() => {
    if (!session) return;
    const code = session.code;
    let cancelled = false;
    const poll = async () => {
      if (busyRef.current) return;
      try {
        const res = await onlineHttp.state(code, playerId);
        if (!cancelled) {
          setRoom(res.state);
          setError(null);
        }
      } catch {
        /* 网络瞬断时保留上次状态，不打断界面 */
      }
    };
    poll();
    const iv = setInterval(poll, POLL_MS);
    return () => {
      cancelled = true;
      clearInterval(iv);
    };
  }, [session, playerId]);

  const applyAction = useCallback(
    async (fn: () => Promise<{ state: OnlineRoomState }>) => {
      if (!session || busyRef.current) return;
      busyRef.current = true;
      try {
        const res = await fn();
        setRoom(res.state);
        setError(null);
      } catch (e) {
        setError(e instanceof Error ? e.message : '操作失败');
      } finally {
        busyRef.current = false;
      }
    },
    [session],
  );

  const createRoom = useCallback(
    async (name: string, mode: OnlineMode, seriesFormat: SeriesFormat) => {
      try {
        const res = await onlineHttp.createRoom(name, mode, seriesFormat, playerId);
        setSession({ code: res.state.code });
        setRoom(res.state);
        setError(null);
      } catch (e) {
        setError(e instanceof Error ? e.message : '创建房间失败');
      }
    },
    [playerId],
  );

  const joinRoom = useCallback(
    async (code: string, name: string) => {
      try {
        const res = await onlineHttp.joinRoom(code, name, playerId);
        setSession({ code: res.state.code });
        setRoom(res.state);
        setError(null);
      } catch (e) {
        setError(e instanceof Error ? e.message : '加入房间失败');
      }
    },
    [playerId],
  );

  const addAI = useCallback(
    () => applyAction(() => onlineHttp.addAI(session!.code, playerId)),
    [applyAction, session, playerId],
  );
  const startGame = useCallback(
    () => applyAction(() => onlineHttp.start(session!.code, playerId)),
    [applyAction, session, playerId],
  );
  const nextRound = useCallback(
    () => applyAction(() => onlineHttp.nextRound(session!.code, playerId)),
    [applyAction, session, playerId],
  );
  const sendChat = useCallback(
    (type: ChatType, content: string) =>
      applyAction(() => onlineHttp.chat(session!.code, playerId, type, content)),
    [applyAction, session, playerId],
  );
  const backToLobby = useCallback(
    () => applyAction(() => onlineHttp.backToLobby(session!.code, playerId)),
    [applyAction, session, playerId],
  );
  const act = useCallback(
    (action: PlayerAction) => applyAction(() => onlineHttp.action(session!.code, playerId, { type: action.toUpperCase() })),
    [applyAction, session, playerId],
  );
  const revealHole = useCallback(
    () => applyAction(() => onlineHttp.action(session!.code, playerId, { type: 'REVEAL_HOLE' })),
    [applyAction, session, playerId],
  );
  const resolveInteraction = useCallback(
    (answer: InteractionAnswer) => applyAction(() => onlineHttp.action(session!.code, playerId, { type: 'RESOLVE_SKILL', answer })),
    [applyAction, session, playerId],
  );
  const activateCard = useCallback(
    (cardId: string) => applyAction(() => onlineHttp.action(session!.code, playerId, { type: 'ACTIVATE_CARD', cardId })),
    [applyAction, session, playerId],
  );

  const leave = useCallback(async () => {
    if (session) {
      try {
        await onlineHttp.leave(session.code, playerId);
      } catch {
        /* ignore */
      }
    }
    setSession(null);
    setRoom(null);
    setError(null);
  }, [session, playerId]);

  const phase: OnlinePhase = error && !room ? 'error' : !room ? 'idle' : room.status === 'WAITING' ? 'lobby' : 'playing';

  return {
    phase,
    error,
    room,
    playerId,
    createRoom,
    joinRoom,
    addAI,
    startGame,
    nextRound,
    sendChat,
    backToLobby,
    act,
    revealHole,
    resolveInteraction,
    activateCard,
    leave,
  };
}
