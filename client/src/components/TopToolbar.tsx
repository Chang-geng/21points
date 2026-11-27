import { SoundToggle } from './SoundToggle';
import { ThemeSwitcher } from './ThemeSwitcher';

interface TopToolbarProps {
  nickname: string;
  onNicknameChange: (name: string) => void;
  onOpenRules: () => void;
  onOpenStats?: () => void;
}

/** 右上角毛玻璃快捷工具栏：规则图鉴 + 战绩 + 玩家昵称 + 音效开关 */
export function TopToolbar({ nickname, onNicknameChange, onOpenRules, onOpenStats }: TopToolbarProps) {
  return (
    <div className="absolute top-3 right-3 z-30 flex items-center gap-2 glass rounded-2xl px-2.5 py-2">
      <button
        onClick={onOpenRules}
        className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-amber-100/90 text-sm font-bold transition"
      >
        <span>📜</span> 规则图鉴
      </button>
      {onOpenStats && (
        <button
          onClick={onOpenStats}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-amber-100/90 text-sm font-bold transition"
        >
          <span>🏆</span> 战绩
        </button>
      )}
      <div className="flex items-center gap-1.5 px-2 py-1.5 rounded-xl bg-black/25 border border-amber-300/25">
        <span className="text-sm">👤</span>
        <input
          value={nickname}
          onChange={(e) => onNicknameChange(e.target.value.slice(0, 12))}
          placeholder="玩家昵称"
          className="w-20 bg-transparent text-sm text-white/90 outline-none placeholder-white/30"
        />
      </div>
      <SoundToggle />
      <ThemeSwitcher />
    </div>
  );
}
