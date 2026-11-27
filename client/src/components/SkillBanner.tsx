import { useEffect } from 'react';
import type { PendingInteraction } from '@card21/shared';
import { ROD_BY_ID } from '@card21/shared';
import { RodFace } from '../rod/faces';
import { soundEngine } from '../utils/soundEngine';

interface SkillBannerProps {
  announce: PendingInteraction;
  actorName: string;
  onDismiss: () => void;
}

/** 中央技能发动横幅：停留 2 秒（可点击提前跳过），播放秘仪触发铃音 */
export function SkillBanner({ announce, actorName, onDismiss }: SkillBannerProps) {
  useEffect(() => {
    soundEngine.playSkill();
    const t = setTimeout(onDismiss, 2000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      className="absolute left-1/2 top-6 -translate-x-1/2 z-40 flex items-center gap-3 px-4 py-3 rounded-2xl cursor-pointer animate-banner-in banner-glow"
      onClick={onDismiss}
    >
      <div className="flex items-center gap-2">
        <div className="w-9 h-9 rounded-full shrink-0 flex items-center justify-center text-base font-black bg-gradient-to-br from-amber-300 to-yellow-600 text-amber-950 ring-1 ring-white/30">
          {actorName.slice(0, 1)}
        </div>
        <div className="w-9 aspect-[3/4] shrink-0 rounded overflow-hidden">
          <RodFace rodId={announce.rodId} />
        </div>
      </div>
      <div className="min-w-0">
        <div className="serif-gold text-base font-bold leading-tight">{ROD_BY_ID[announce.rodId].name}</div>
        <div className="text-xs text-amber-100/90 leading-snug max-w-xs">{announce.prompt}</div>
      </div>
    </div>
  );
}
