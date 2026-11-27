import { useRef, useState } from 'react';
import { isSingleEmoji, type ChatMessage, type ChatType } from '@card21/shared';

const EMOJIS = ['👑', '😈', '😱', '💀', '🤔', '🎉', '😭', '👏'];

const PHRASES = [
  '快点决定呀，等得花都谢了~',
  '劝你见好就收，别贪心把王牌作废咯！',
  '这波罗德秘仪直接逆天改命！',
  '求求了，千万别爆牌……',
  '承让承让，运气也是实力的一部分！',
  '这手牌简直绝了！',
];

type Tab = 'emoji' | 'phrase' | 'chat';

interface ChatPanelProps {
  messages: ChatMessage[];
  localId: string;
  unread: number;
  open: boolean;
  onToggle: () => void;
  onSend: (type: ChatType, content: string) => void;
}

export function ChatPanel({ messages, localId, unread, open, onToggle, onSend }: ChatPanelProps) {
  const [tab, setTab] = useState<Tab>('emoji');
  const [text, setText] = useState('');
  const [cooldown, setCooldown] = useState(false);
  const listRef = useRef<HTMLDivElement | null>(null);

  const sendEmoji = (e: string) => {
    onSend('emoji', e);
    onToggle(); // 点击即刻发送并自动收起
  };
  const sendPhrase = (p: string) => {
    onSend('text', p);
    onToggle();
  };
  const sendText = () => {
    const t = text.trim();
    if (!t || cooldown) return;
    onSend('text', t.slice(0, 30));
    setText('');
    setCooldown(true);
    window.setTimeout(() => setCooldown(false), 2000);
  };

  const TabButton = ({ id, label }: { id: Tab; label: string }) => (
    <button
      onClick={() => setTab(id)}
      className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition ${
        tab === id ? 'bg-amber-400/20 text-amber-200' : 'text-white/50 hover:text-white/80'
      }`}
    >
      {label}
    </button>
  );

  return (
    <div className="relative flex flex-col items-end">
      {open && (
        <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 z-50 w-64 sm:w-72 max-w-[86vw]">
          <div className="rounded-2xl glass p-3 shadow-2xl animate-pop-in flex flex-col gap-2">
            <div className="flex gap-1 bg-black/20 rounded-xl p-1">
              <TabButton id="emoji" label="😀 表情" />
              <TabButton id="phrase" label="💬 短语" />
              <TabButton id="chat" label="🗨 聊天" />
            </div>

            {tab === 'emoji' && (
              <div className="grid grid-cols-4 gap-2">
                {EMOJIS.map((e) => (
                  <button
                    key={e}
                    onClick={() => sendEmoji(e)}
                    className="text-3xl h-14 rounded-xl bg-white/5 hover:bg-amber-400/15 border border-white/10 transition active:scale-90"
                  >
                    {e}
                  </button>
                ))}
              </div>
            )}

            {tab === 'phrase' && (
              <div className="flex flex-col gap-1.5">
                {PHRASES.map((p) => (
                  <button
                    key={p}
                    onClick={() => sendPhrase(p)}
                    className="text-left text-[13px] px-3 py-2 rounded-xl bg-white/5 hover:bg-amber-400/15 border border-white/10 text-white/85 transition"
                  >
                    {p}
                  </button>
                ))}
              </div>
            )}

            {tab === 'chat' && (
              <div className="flex flex-col gap-2">
                <div ref={listRef} className="max-h-44 overflow-y-auto flex flex-col gap-1.5 pr-1">
                  {messages.length === 0 && (
                    <div className="text-center text-xs text-white/35 py-4">还没有聊天记录，说点什么吧~</div>
                  )}
                  {messages.map((m) => {
                    const mine = m.senderId === localId;
                    const emoji = m.type === 'emoji' || isSingleEmoji(m.content);
                    return (
                      <div key={m.id} className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}>
                        {!mine && <span className="text-[10px] text-white/40 pl-1">{m.senderName}</span>}
                        <div
                          className={`px-2.5 py-1 rounded-xl text-[13px] max-w-[85%] ${
                            mine
                              ? 'bg-amber-400/20 text-amber-100 border border-amber-300/30'
                              : 'bg-white/8 text-white/85 border border-white/10'
                          } ${emoji ? 'text-2xl leading-none' : ''}`}
                        >
                          {m.content}
                        </div>
                      </div>
                    );
                  })}
                </div>
                <div className="flex gap-2">
                  <input
                    value={text}
                    onChange={(e) => setText(e.target.value.slice(0, 30))}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') sendText();
                    }}
                    maxLength={30}
                    placeholder="说点什么…（30 字内）"
                    className="flex-1 px-3 py-2 rounded-xl bg-white/5 border border-white/15 text-white placeholder-white/30 outline-none focus:border-amber-300/60 text-sm"
                  />
                  <button
                    onClick={sendText}
                    disabled={!text.trim() || cooldown}
                    className="px-3 py-2 rounded-xl text-sm font-bold bg-amber-400/25 hover:bg-amber-400/35 border border-amber-300/40 text-amber-100 disabled:opacity-40 transition"
                  >
                    {cooldown ? '冷却中' : '发送'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      <button
        onClick={onToggle}
        className="relative w-9 h-9 rounded-full glass flex items-center justify-center text-base shadow-lg transition active:scale-90"
        aria-label="聊天"
      >
        💬
        {unread > 0 && !open && (
          <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-rose-500 text-[10px] font-black text-white flex items-center justify-center shadow-[0_0_10px_rgba(244,63,94,0.8)] animate-pulse">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>
    </div>
  );
}
