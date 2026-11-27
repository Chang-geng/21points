import { useCallback, useEffect, useRef, useState } from 'react';
import type { ChatMessage } from '@card21/shared';
import { soundEngine } from '../utils/soundEngine';

export interface ChatBubblesState {
  /** 各玩家当前活跃气泡（按 senderId 索引） */
  bubbles: Record<string, ChatMessage>;
  /** 未读新消息数（面板关闭时累计） */
  unread: number;
  open: boolean;
  openPanel: () => void;
  closePanel: () => void;
  togglePanel: () => void;
}

const BUBBLE_MS = 3500;

/** 追踪最新消息 → 弹出对应玩家头像气泡 + 播放 Pop 音效 + 统计未读 */
export function useChatBubbles(messages: ChatMessage[], localId: string): ChatBubblesState {
  const [bubbles, setBubbles] = useState<Record<string, ChatMessage>>({});
  const [unread, setUnread] = useState(0);
  const [open, setOpen] = useState(false);
  const openRef = useRef(false);
  const lastIdRef = useRef<string | null>(null);

  useEffect(() => {
    const last = messages.length > 0 ? messages[messages.length - 1] : null;
    if (!last || last.id === lastIdRef.current) return;
    lastIdRef.current = last.id;

    setBubbles((prev) => ({ ...prev, [last.senderId]: last }));
    if (last.content.includes('😭')) soundEngine.playCustomAudio('/sounds/cry.mp3');
    else if (last.content.includes('🎉')) soundEngine.playCustomAudio('/sounds/laugh.mp3');
    else soundEngine.playPop();
    if (last.senderId !== localId && !openRef.current) {
      setUnread((u) => u + 1);
    }

    const t = setTimeout(() => {
      setBubbles((prev) => {
        if (prev[last.senderId]?.id !== last.id) return prev;
        const next = { ...prev };
        delete next[last.senderId];
        return next;
      });
    }, BUBBLE_MS);
    return () => clearTimeout(t);
  }, [messages, localId]);

  const openPanel = useCallback(() => {
    openRef.current = true;
    setOpen(true);
    setUnread(0);
  }, []);
  const closePanel = useCallback(() => {
    openRef.current = false;
    setOpen(false);
  }, []);
  const togglePanel = useCallback(() => {
    if (openRef.current) closePanel();
    else openPanel();
  }, [openPanel, closePanel]);

  return { bubbles, unread, open, openPanel, closePanel, togglePanel };
}
