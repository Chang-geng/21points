import { useState } from 'react';
import { soundEngine } from '../utils/soundEngine';

interface SoundToggleProps {
  /** 移动端纯图标小按钮 */
  compact?: boolean;
}

/** 全局静音开关（状态持久化到 localStorage） */
export function SoundToggle({ compact = false }: SoundToggleProps) {
  const [muted, setMuted] = useState(soundEngine.isMuted());

  const toggle = () => {
    const next = !soundEngine.isMuted();
    soundEngine.setMuted(next);
    setMuted(next);
    if (!next) soundEngine.playClick();
  };

  return (
    <button
      onClick={toggle}
      title={muted ? '开启音效' : '静音'}
      className={
        compact
          ? 'w-8 h-8 flex items-center justify-center rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-base transition'
          : 'flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-amber-100/90 text-sm font-bold transition'
      }
    >
      {muted ? '🔇' : '🔊'}
      {!compact && (muted ? ' 静音' : ' 音效开')}
    </button>
  );
}
