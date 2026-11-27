import { useCallback, useEffect, useRef, useState } from 'react';
import {
  GameEngine,
  decideAIAction,
  decideAIInteractionAnswer,
  applyRound,
  championIds,
  emptySeries,
  isSeriesDone,
  newChatId,
  scoreRound,
  type ChatMessage,
  type ChatType,
  type InteractionAnswer,
  type PlayerAction,
  type PendingInteraction,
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

export interface RodGameApi {
  view: PublicGameView;
  localId: string;
  act: (action: PlayerAction) => void;
  myTurn: boolean;
  revealHole: () => void;
  resolveInteraction: (answer: InteractionAnswer) => void;
  dismissAnnounce: () => void;
  activateCard: (cardId: string) => void;
  pending: PendingInteraction | null;
  seriesFormat: SeriesFormat;
  series: SeriesState;
  roundPoints: Record<string, number>;
  isFinal: boolean;
  champions: string[];
  nextRound: () => void;
  chatMessages: ChatMessage[];
  sendChat: (type: ChatType, content: string) => void;
}

export function useRodGame(aiCount: number, rodDeck: 1 | 2 = 1, seriesFormat: SeriesFormat = 'BO1'): RodGameApi {
  const playersRef = useRef(buildPlayers(aiCount));
  const seriesRef = useRef<SeriesState>(emptySeries(seriesFormat));
  const engineRef = useRef<GameEngine | null>(null);
  if (!engineRef.current) {
    engineRef.current = new GameEngine(playersRef.current, { rod: true, rodDeck });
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

  // 驱动 AI 每轮同时做出选择
  useEffect(() => {
    const engine = engineRef.current!;
    const pending = engine.pendingAIPlayers();
    if (pending.length === 0) return;
    const timers = pending.map((id, i) =>
      setTimeout(() => {
        const p = engine.getState().players.find((pp) => pp.id === id);
        if (!p || p.status !== 'playing' || p.hasChosen) return;
        try {
          engine.chooseAction(id, p.rod.cantStand ? 'hit' : decideAIAction(p.hand));
        } catch {
          /* ignore */
        }
        refresh();
      }, 600 + i * 500),
    );
    return () => timers.forEach(clearTimeout);
  }, [tick, refresh]);

  // 驱动 AI 自动回应罗德交互
  useEffect(() => {
    const engine = engineRef.current!;
    const aiId = engine.pendingAIInteraction();
    if (!aiId) return;
    const t = setTimeout(() => {
      const pend = engine.getState().pending;
      if (!pend || pend.by !== aiId) return;
      engine.resolveInteraction(aiId, decideAIInteractionAnswer(pend));
      refresh();
    }, 900);
    return () => clearTimeout(t);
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

  const revealHole = useCallback(() => {
    engineRef.current!.revealHole(LOCAL_ID);
    refresh();
  }, [refresh]);

  const resolveInteraction = useCallback(
    (answer: InteractionAnswer) => {
      engineRef.current!.resolveInteraction(LOCAL_ID, answer);
      refresh();
    },
    [refresh],
  );

  const dismissAnnounce = useCallback(() => {
    engineRef.current!.dismissAnnounce();
    refresh();
  }, [refresh]);

  const activateCard = useCallback(
    (cardId: string) => {
      engineRef.current!.activateCard(LOCAL_ID, cardId);
      refresh();
    },
    [refresh],
  );

  const engine = engineRef.current;
  const state = engine.getState();
  const me = state.players.find((p) => p.id === LOCAL_ID);
  const myTurn = state.phase === 'choosing' && me?.status === 'playing' && !me.hasChosen && !state.pending;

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
    engineRef.current = new GameEngine(playersRef.current, { rod: true, rodDeck });
    refresh();
  }, [refresh, rodDeck]);

  return {
    view: engine.getView(LOCAL_ID),
    localId: LOCAL_ID,
    act,
    myTurn,
    revealHole,
    resolveInteraction,
    dismissAnnounce,
    activateCard,
    pending: engine.getView(LOCAL_ID).pending,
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
