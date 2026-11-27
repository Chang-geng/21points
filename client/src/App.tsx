import { useCallback, useEffect, useState } from 'react';
import type { SeriesFormat } from '@card21/shared';
import { HomeScreen } from './screens/HomeScreen';
import { LocalSetup } from './screens/LocalSetup';
import { LocalGame } from './screens/LocalGame';
import { OnlineScreen } from './screens/OnlineScreen';
import { RodSetup } from './screens/RodSetup';
import { RodGame } from './screens/RodGame';
import { soundEngine } from './utils/soundEngine';

type Screen =
  | { name: 'home' }
  | { name: 'local-setup' }
  | { name: 'local-game'; aiCount: number; seriesFormat: SeriesFormat }
  | { name: 'rod-setup' }
  | { name: 'rod-game'; aiCount: number; rodDeck: 1 | 2; seriesFormat: SeriesFormat }
  | { name: 'online' };

const NICK_KEY = 'card21.nickname';

export default function App() {
  const [screen, setScreen] = useState<Screen>({ name: 'home' });
  const [nickname, setNickname] = useState(() => {
    try {
      return localStorage.getItem(NICK_KEY) || '旅者';
    } catch {
      return '旅者';
    }
  });

  const changeNickname = useCallback((name: string) => {
    setNickname(name);
    try {
      localStorage.setItem(NICK_KEY, name);
    } catch {
      /* ignore */
    }
  }, []);

  // 全局按钮点击音效
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const el = e.target as HTMLElement | null;
      if (el && el.closest('button')) soundEngine.playClick();
    };
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, []);

  return (
    <div className="h-full">
      {screen.name === 'home' && (
        <HomeScreen
          nickname={nickname}
          onNicknameChange={changeNickname}
          onLocal={() => setScreen({ name: 'local-setup' })}
          onOnline={() => setScreen({ name: 'online' })}
          onRod={() => setScreen({ name: 'rod-setup' })}
        />
      )}
      {screen.name === 'local-setup' && (
        <LocalSetup
          onBack={() => setScreen({ name: 'home' })}
          onStart={(aiCount, seriesFormat) => setScreen({ name: 'local-game', aiCount, seriesFormat })}
        />
      )}
      {screen.name === 'local-game' && (
        <LocalGame aiCount={screen.aiCount} seriesFormat={screen.seriesFormat} onExit={() => setScreen({ name: 'home' })} />
      )}
      {screen.name === 'rod-setup' && (
        <RodSetup
          onBack={() => setScreen({ name: 'home' })}
          onStart={(aiCount, rodDeck, seriesFormat) => setScreen({ name: 'rod-game', aiCount, rodDeck, seriesFormat })}
        />
      )}
      {screen.name === 'rod-game' && (
        <RodGame aiCount={screen.aiCount} rodDeck={screen.rodDeck} seriesFormat={screen.seriesFormat} onExit={() => setScreen({ name: 'home' })} />
      )}
      {screen.name === 'online' && (
        <OnlineScreen nickname={nickname} onNicknameChange={changeNickname} onExit={() => setScreen({ name: 'home' })} />
      )}
    </div>
  );
}
