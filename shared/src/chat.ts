/**
 * 局内互动聊天的共享类型与工具（联机后端与前端共用）。
 */

export type ChatType = 'emoji' | 'text';

export interface ChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  type: ChatType;
  /** emoji 类型为单个表情字符；text 类型为短语或自定义文字 */
  content: string;
  timestamp: number;
}

/** 仅保留最近的聊天记录条数 */
export const MAX_CHAT_MESSAGES = 20;

/** 生成全局唯一的消息 id（浏览器与 Deno 均可） */
export function newChatId(): string {
  try {
    const c = globalThis.crypto;
    if (c && typeof c.randomUUID === 'function') return c.randomUUID();
  } catch {
    /* ignore */
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

/** 是否为纯单个 emoji 表情（用于放大弹跳展示） */
export function isSingleEmoji(content: string): boolean {
  const s = content.trim();
  if (!s) return false;
  const pictographic = s.match(/\p{Extended_Pictographic}/gu);
  if (!pictographic || pictographic.length !== 1) return false;
  // 除变体选择符/ZWJ 外不允许普通字符，确保是「纯单个表情」而非文字夹杂
  return /^[\p{Extended_Pictographic}\uFE0F\u200D]+$/u.test(s);
}
