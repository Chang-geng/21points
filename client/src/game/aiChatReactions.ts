import { useEffect, useRef, type MutableRefObject } from 'react';
import { computeHandScore, newChatId, type ChatMessage, type GameEngine } from '@card21/shared';

const IDLE_HINT_MS = 12_000;

/**
 * 人机对战 AI 自动互动气泡：
 * - AI 自己爆牌 → 💀 / 「失算了，居然爆了……」
 * - 人类抽到国王/皇后或 21 点 → 😱
 * - 人类决策阶段停留超过 12 秒未操作 → 「在算概率吗？快决定吧~」
 */
export function useAIChatReactions(
  engineRef: MutableRefObject<GameEngine | null>,
  localId: string,
  myTurn: boolean,
  push: (m: ChatMessage) => void,
  tick: number,
): void {
  const prevStatusRef = useRef<Record<string, string>>({});
  const royalSeenRef = useRef(false);
  const firstRef = useRef(true);
  const idleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // 事件触发（AI 爆牌 / 人类王后 21）
  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;
    const st = engine.getState();
    const human = st.players.find((p) => p.id === localId);

    for (const p of st.players) {
      if (!p.isAI) continue;
      const prev = prevStatusRef.current[p.id];
      if (prev !== undefined && prev !== 'busted' && p.status === 'busted') {
        const emoji = Math.random() < 0.5;
        push({
          id: newChatId(),
          senderId: p.id,
          senderName: p.name,
          type: emoji ? 'emoji' : 'text',
          content: emoji ? '💀' : '失算了，居然爆了……',
          timestamp: Date.now(),
        });
      }
      prevStatusRef.current[p.id] = p.status;
    }

    if (human) {
      const score = computeHandScore(human.hand, human.rod);
      const royal21 = score.kind === 'twentyone' || score.kind === 'king20' || score.kind === 'queen20';
      if (firstRef.current) {
        royalSeenRef.current = royal21;
        firstRef.current = false;
      } else if (royal21 && !royalSeenRef.current) {
        royalSeenRef.current = true;
        const ai = st.players.find((p) => p.isAI);
        if (ai) {
          push({
            id: newChatId(),
            senderId: ai.id,
            senderName: ai.name,
            type: 'emoji',
            content: '😱',
            timestamp: Date.now(),
          });
        }
      } else if (!royal21) {
        royalSeenRef.current = false;
      }
    }
  }, [tick, engineRef, localId, push]);

  // 决策超时催促（myTurn 变为 true 起算 12 秒）
  useEffect(() => {
    if (myTurn) {
      if (!idleTimerRef.current) {
        idleTimerRef.current = setTimeout(() => {
          idleTimerRef.current = null;
          const engine = engineRef.current;
          if (!engine) return;
          const ai = engine.getState().players.find((p) => p.isAI);
          if (ai) {
            push({
              id: newChatId(),
              senderId: ai.id,
              senderName: ai.name,
              type: 'text',
              content: '在算概率吗？快决定吧~',
              timestamp: Date.now(),
            });
          }
        }, IDLE_HINT_MS);
      }
    } else if (idleTimerRef.current) {
      clearTimeout(idleTimerRef.current);
      idleTimerRef.current = null;
    }
    return () => {
      if (idleTimerRef.current) {
        clearTimeout(idleTimerRef.current);
        idleTimerRef.current = null;
      }
    };
  }, [myTurn, engineRef, push]);
}
