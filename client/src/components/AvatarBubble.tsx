import { isSingleEmoji, type ChatMessage } from '@card21/shared';

interface AvatarBubbleProps {
  message: ChatMessage;
  /** 相对头像的偏移（向上弹出的距离，像素） */
  offsetY?: number;
}

/** 玩家头像旁的聊天气泡：纯单个表情放大弹跳，文字用暗金半透明气泡 */
export function AvatarBubble({ message, offsetY = 34 }: AvatarBubbleProps) {
  const emoji = message.type === 'emoji' || isSingleEmoji(message.content);
  return (
    <div
      className={`${emoji ? 'chat-bubble-emoji animate-emoji-bounce' : 'chat-bubble animate-bubble-fade'}`}
      style={{ left: '50%', top: -offsetY, pointerEvents: 'none' }}
    >
      {message.content}
    </div>
  );
}
