import { useState } from 'react';
import { ROD_CARDS, ROD_CARDS_2, ROD_SERIES_LABEL, type RodId } from '@card21/shared';
import { StarIcon, MoonIcon } from '../suits';
import { RodFace } from '../rod/faces';

interface RodGalleryProps {
  onClose: () => void;
}

const SERIES_TAG_CLS: Record<string, string> = {
  origin: 'text-violet-200 border-violet-300/50 bg-violet-500/15',
  steam: 'text-amber-200 border-amber-300/50 bg-amber-500/10',
  arcana: 'text-sky-200 border-sky-300/40 bg-sky-500/10',
};

/** 秘仪图鉴：浏览牌组 1 / 牌组 2 的罗德塔罗牌，点击放大查看详情 */
export function RodGallery({ onClose }: RodGalleryProps) {
  const [deck, setDeck] = useState<1 | 2>(1);
  const [selected, setSelected] = useState<RodId | null>(null);
  const cards = deck === 1 ? ROD_CARDS : ROD_CARDS_2;
  const def = selected ? cards.find((d) => d.rodId === selected)! : null;

  return (
    <div
      className="absolute inset-0 z-40 flex items-center justify-center bg-black/80 backdrop-blur-md p-4 animate-pop-in"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl rounded-3xl glass p-5 sm:p-6 flex flex-col gap-4 max-h-full overflow-y-auto shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="text-center">
          <h2 className="serif-gold text-2xl font-bold">🃏 秘仪图鉴</h2>
          <p className="text-white/50 text-xs mt-1.5 tracking-widest">罗德秘仪 · 十八塔罗</p>
        </div>

        <div className="flex justify-center gap-2">
          {([1, 2] as const).map((n) => (
            <button
              key={n}
              onClick={() => {
                setDeck(n);
                setSelected(null);
              }}
              className={`px-6 py-2 rounded-xl text-sm font-bold border transition ${
                deck === n
                  ? 'border-amber-300 bg-amber-400/20 text-amber-200'
                  : 'border-white/15 bg-white/5 text-white/60 hover:border-amber-300/40'
              }`}
            >
              牌组 {n}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-3">
          {cards.map((d) => (
            <button
              key={d.rodId}
              onClick={() => setSelected(d.rodId)}
              className="group flex flex-col items-center gap-1.5"
            >
              <div
                className="w-full aspect-[3/4] rounded-lg transition-transform group-hover:scale-105"
                style={{ boxShadow: '0 8px 20px rgba(0,0,0,0.4)' }}
              >
                <RodFace rodId={d.rodId} />
              </div>
              <span className="text-[10px] text-white/60 truncate w-full text-center leading-tight">
                {d.name}
              </span>
            </button>
          ))}
        </div>

        <button onClick={onClose} className="btn3d btn-hit self-center px-8 py-2.5">
          关闭
        </button>
      </div>

      {def && (
        <div
          className="absolute inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          onClick={() => setSelected(null)}
        >
          <div
            className="w-full max-w-sm rounded-3xl glass p-5 flex flex-col items-center gap-4 animate-pop-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className="w-44 aspect-[3/4] rounded-xl"
              style={{ boxShadow: '0 14px 34px rgba(0,0,0,0.55)' }}
            >
              <RodFace rodId={def.rodId} />
            </div>
            <div className="text-center">
              <div className="flex items-center justify-center gap-2">
                <StarIcon className="w-3.5 h-3.5 text-amber-300" />
                <h3 className="serif-gold text-lg font-bold">{def.name}</h3>
                <MoonIcon className="w-3.5 h-3.5 text-amber-200/80" />
              </div>
              <div className="mt-2 flex items-center justify-center gap-2">
                <span className={`text-xs px-2 py-0.5 rounded-full border ${SERIES_TAG_CLS[def.series]}`}>
                  {ROD_SERIES_LABEL[def.series]}
                </span>
                {def.rank && (
                  <span className="text-xs px-2 py-0.5 rounded-full border border-white/15 bg-white/5 text-white/60">
                    {def.suit === 'moon' ? '月亮' : def.suit === 'star' ? '星辰' : def.suit === 'sun' ? '太阳' : '花朵'} {def.rank}
                  </span>
                )}
                {def.replacesQueen && (
                  <span className="text-xs px-2 py-0.5 rounded-full border border-white/15 bg-white/5 text-white/60">皇后</span>
                )}
                {def.replacesKing && (
                  <span className="text-xs px-2 py-0.5 rounded-full border border-white/15 bg-white/5 text-white/60">国王</span>
                )}
              </div>
              <p className="mt-3 text-sm text-white/70 leading-relaxed max-w-xs">{def.rule}</p>
            </div>
            <button onClick={() => setSelected(null)} className="btn3d btn-stand px-6 py-2">
              返回图鉴
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
