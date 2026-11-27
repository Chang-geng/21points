import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

export type ThemeId = 'starlight' | 'steampunk' | 'crimson';

export interface ThemeConfig {
  id: ThemeId;
  name: string;
  desc: string;
  /** 预览球配色（CSS 渐变） */
  swatch: string;
}

export const THEMES: ThemeConfig[] = [
  {
    id: 'starlight',
    name: '午夜星象蓝',
    desc: '深邃午夜靛蓝丝绒 · 暗金描边 · 星月主色',
    swatch: 'radial-gradient(circle at 35% 30%, #2a3b66, #0d1730 70%)',
  },
  {
    id: 'steampunk',
    name: '维多利亚黄铜蒸汽',
    desc: '深棕古铜皮革 · 铆钉黄铜边框 · 暖琥珀机械',
    swatch: 'radial-gradient(circle at 35% 30%, #6a4a24, #241407 72%)',
  },
  {
    id: 'crimson',
    name: '绯红皇家天鹅绒',
    desc: '浓郁酒红丝绒 · 鎏金双线边框 · 玫瑰金皇家',
    swatch: 'radial-gradient(circle at 35% 30%, #7a2337, #2a0a14 72%)',
  },
];

const KEY = 'card21.theme';

function readStored(): ThemeId {
  try {
    const v = localStorage.getItem(KEY);
    if (v === 'starlight' || v === 'steampunk' || v === 'crimson') return v;
  } catch {
    /* ignore */
  }
  return 'starlight';
}

function applyDom(id: ThemeId): void {
  if (typeof document !== 'undefined') document.documentElement.dataset.theme = id;
}

/** 应用已存储主题（在 React 挂载前调用，避免闪烁） */
export function initTheme(): void {
  applyDom(readStored());
}

interface ThemeContextValue {
  theme: ThemeId;
  setTheme: (t: ThemeId) => void;
}

const ThemeContext = createContext<ThemeContextValue>({ theme: 'starlight', setTheme: () => {} });

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<ThemeId>(readStored);

  useEffect(() => {
    applyDom(theme);
  }, [theme]);

  const setTheme = (t: ThemeId) => {
    setThemeState(t);
    applyDom(t);
    try {
      localStorage.setItem(KEY, t);
    } catch {
      /* ignore */
    }
  };

  return <ThemeContext.Provider value={{ theme, setTheme }}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  return useContext(ThemeContext);
}
