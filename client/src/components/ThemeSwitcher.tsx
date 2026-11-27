import { useState } from 'react';
import { soundEngine } from '../utils/soundEngine';
import { THEMES, useTheme, type ThemeId } from '../utils/themeManager';

interface ThemeSwitcherProps {
  /** 对局内顶栏使用紧凑图标按钮 */
  compact?: boolean;
}

/** 牌桌皮肤切换器：按钮 + 三套主题预览浮层 */
export function ThemeSwitcher({ compact = false }: ThemeSwitcherProps) {
  const { theme, setTheme } = useTheme();
  const [open, setOpen] = useState(false);

  const pick = (id: ThemeId) => {
    setTheme(id);
    setOpen(false);
    soundEngine.playClick();
  };

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        title="牌桌皮肤"
        className={
          compact
            ? 'w-8 h-8 flex items-center justify-center rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-base transition'
            : 'flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-amber-100/90 text-sm font-bold transition'
        }
      >
        <span>🎨</span>
        {!compact && <span>牌桌皮肤</span>}
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute right-0 top-full mt-2 z-50 w-64 glass rounded-2xl p-2 space-y-1.5 shadow-2xl">
            {THEMES.map((t) => (
              <button
                key={t.id}
                onClick={() => pick(t.id)}
                className={`w-full flex items-center gap-3 p-2 rounded-xl text-left transition border ${
                  theme === t.id ? 'border-amber-300/50 bg-white/10' : 'border-transparent hover:bg-white/5'
                }`}
              >
                <span
                  className="w-9 h-9 rounded-full shrink-0 border border-white/25 shadow-inner"
                  style={{ background: t.swatch }}
                />
                <span className="min-w-0">
                  <span className="block text-sm font-bold text-amber-100/95">{t.name}</span>
                  <span className="block text-[11px] text-white/45 leading-tight">{t.desc}</span>
                </span>
                {theme === t.id && <span className="ml-auto text-amber-300 font-black">✓</span>}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
