import { useCallback, useEffect, useRef, useState } from 'react';
import {
  GameEngine,
  decideAIAction,
  applyRound,
  championIds,
  emptySeries,
  isSeriesDone,
  newChatId,
  scoreRound,
  type ChatMessage,
  type ChatType,
  type PlayerAction,
  type PublicGameView,
  type SeriesFormat,
  type SeriesState,
} from '@card21/shared';
import { useAIChatReactions } from './aiChatReactions';

const LOCAL_ID = 'you';

function buildPlayers(aiCount: number) {
  const players = [{ id: LOCAL_ID, name: '你', isAI: false }];
  for (let i = 1; i <= aiCount; i++) {
    players.push({ id: `ai-${i}`, name: `AI · ${i}`, isAI: true });
  }
  return players;
}

export interface LocalGameApi {
  view: PublicGameView;
  localId: string;
  act: (action: PlayerAction) => void;
  myTurn: boolean;
  seriesFormat: SeriesFormat;
  series: SeriesState;
  roundPoints: Record<string, number>;
  isFinal: boolean;
  champions: string[];
  nextRound: () => void;
  chatMessages: ChatMessage[];
  sendChat: (type: ChatType, content: string) => void;
}

export function useLocalGame(aiCount: number, seriesFormat: SeriesFormat = 'BO1'): LocalGameApi {
  const playersRef = useRef(buildPlayers(aiCount));
  const seriesRef = useRef<SeriesState>(emptySeries(seriesFormat));
  const engineRef = useRef<GameEngine | null>(null);
  if (!engineRef.current) {
    engineRef.current = new GameEngine(playersRef.current);
  }
  const [tick, setTick] = useState(0);
  const refresh = useCallback(() => setTick((t) => t + 1), []);
  const [chat, setChat] = useState<ChatMessage[]>([]);

  const pushChat = useCallback((m: ChatMessage) => {
    setChat((prev) => [...prev.slice(-19), m]);
  }, []);

  const sendChat = useCallback(
    (type: ChatType, content: string) => {
      pushChat({
        id: newChatId(),
        senderId: LOCAL_ID,
        senderName: '你',
        type,
        content,
        timestamp: Date.now(),
      });
    },
    [pushChat],
  );

  // 驱动 AI 在每轮“同时”做出选择（带轻微错峰延迟）。
  useEffect(() => {
    const engine = engineRef.current!;
    const pending = engine.pendingAIPlayers();
    if (pending.length === 0) return;
    const timers = pending.map((id, i) =>
      setTimeout(() => {
        const p = engine.getState().players.find((pp) => pp.id === id);
        if (!p || p.status !== 'playing' || p.hasChosen) return;
        try {
          engine.chooseAction(id, decideAIAction(p.hand));
        } catch {
          /* ignore */
        }
        refresh();
      }, 500 + i * 450),
    );
    return () => timers.forEach(clearTimeout);
  }, [tick, refresh]);

  const act = useCallback(
    (action: PlayerAction) => {
      const engine = engineRef.current!;
      const p = engine.getState().players.find((pp) => pp.id === LOCAL_ID);
      if (!p || p.status !== 'playing' || p.hasChosen) return;
      engine.chooseAction(LOCAL_ID, action);
      refresh();
    },
    [refresh],
  );

  const engine = engineRef.current;
  const state = engine.getState();
  const me = state.players.find((p) => p.id === LOCAL_ID);
  const myTurn = state.phase === 'choosing' && me?.status === 'playing' && !me.hasChosen;

  useAIChatReactions(engineRef, LOCAL_ID, myTurn, pushChat, tick);

  const N = playersRef.current.length;
  const ids = playersRef.current.map((p) => p.id);
  const settlement = state.settlement;
  const settled = settlement != null;
  const roundPoints = settled
    ? scoreRound(settlement.map((s) => ({ playerId: s.playerId, score: s.score })), N)
    : {};
  const series = settled ? applyRound(seriesRef.current, roundPoints) : seriesRef.current;
  const isFinal = settled && isSeriesDone(series);
  const champions = championIds(series, ids);

  const nextRound = useCallback(() => {
    const eng = engineRef.current!;
    const st = eng.getState();
    if (!st.settlement) return;
    const pts = scoreRound(
      st.settlement.map((s) => ({ playerId: s.playerId, score: s.score })),
      playersRef.current.length,
    );
    seriesRef.current = applyRound(seriesRef.current, pts);
    engineRef.current = new GameEngine(playersRef.current);
    refresh();
  }, [refresh]);

  return {
    view: engine.getView(LOCAL_ID),
    localId: LOCAL_ID,
    act,
    myTurn,
    seriesFormat,
    series,
    roundPoints,
    isFinal,
    champions,
    nextRound,
    chatMessages: chat,
    sendChat,
  };
}
