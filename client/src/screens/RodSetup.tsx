import { useState } from 'react';
import type { SeriesFormat } from '@card21/shared';
import { RodGallery } from '../components/RodGallery';
import { SeriesPicker } from '../components/SeriesPicker';
import { StarIcon, MoonIcon } from '../suits';

interface RodSetupProps {
  onStart: (aiCount: number, rodDeck: 1 | 2, seriesFormat: SeriesFormat) => void;
  onBack: () => void;
}

export function RodSetup({ onStart, onBack }: RodSetupProps) {
  const [aiCount, setAiCount] = useState(1);
  const [deck, setDeck] = useState<1 | 2>(1);
  const [seriesFormat, setSeriesFormat] = useState<SeriesFormat>('BO1');
  const [showGallery, setShowGallery] = useState(false);

  return (
    <div className="min-h-full flex flex-col items-center justify-center gap-7 px-4 relative">
      <div className="text-center">
        <div className="flex items-center justify-center gap-2 text-amber-300/60 mb-2">
          <StarIcon className="w-4 h-4" />
          <MoonIcon className="w-4 h-4 text-amber-200/80" />
          <StarIcon className="w-4 h-4" />
        </div>
        <h2 className="serif-gold text-3xl font-bold">罗德秘仪模式</h2>
        <p className="text-white/50 text-sm mt-1.5">十八塔罗 · 命运之掷</p>
      </div>

      {/* 牌组选项卡 */}
      <div className="w-full max-w-md flex flex-col gap-3">
        <div className="text-center text-xs text-white/40 tracking-widest">牌 组 切 换</div>
        <div className="grid grid-cols-2 gap-3">
          <button
            onClick={() => setDeck(1)}
            className={`rounded-2xl border p-4 text-center transition ${
              deck === 1 ? 'border-amber-300 bg-amber-400/10' : 'border-white/10 bg-white/5 hover:border-amber-300/40'
            }`}
          >
            <div className="text-base font-black text-amber-200">牌组 1</div>
            <div className="text-[11px] text-emerald-300 mt-1">创始 · 蒸汽 · 秘仪</div>
          </button>
          <button
            onClick={() => setDeck(2)}
            className={`rounded-2xl border p-4 text-center transition ${
              deck === 2 ? 'border-amber-300 bg-amber-400/10' : 'border-white/10 bg-white/5 hover:border-amber-300/40'
            }`}
          >
            <div className="text-base font-black text-amber-200">牌组 2</div>
            <div className="text-[11px] text-emerald-300 mt-1">枪械 · 童话 · 秘仪</div>
          </button>
        </div>

        <button
          onClick={() => setShowGallery(true)}
          className="px-4 py-2.5 rounded-xl text-sm font-bold bg-white/10 hover:bg-white/15 border border-white/15 text-amber-100/90 transition"
        >
          🃏 秘仪图鉴
        </button>
      </div>

      {/* 对手选择 */}
      <div className="w-full max-w-md">
        <div className="text-center text-xs text-white/40 tracking-widest mb-3">选 择 对 手</div>
        <div className="flex flex-wrap justify-center gap-3">
          {[1, 2, 3].map((n) => {
            const total = n + 1;
            const active = aiCount === n;
            return (
              <button
                key={n}
                onClick={() => setAiCount(n)}
                className={`rounded-2xl border px-8 py-6 text-center transition ${
                  active
                    ? 'border-amber-300 bg-amber-400/10 text-amber-200'
                    : 'glass text-white/70 hover:border-amber-300/40'
                }`}
              >
                <div className="text-3xl font-black">{total}人</div>
                <div className="text-sm mt-1">{n} 名 AI</div>
              </button>
            );
          })}
        </div>
      </div>

      <SeriesPicker value={seriesFormat} onChange={setSeriesFormat} />

      <div className="flex gap-4">
        <button
          onClick={onBack}
          className="px-6 py-3 rounded-2xl font-bold bg-white/10 hover:bg-white/15 border border-white/15 text-white transition"
        >
          返回
        </button>
        <button
          onClick={() => onStart(aiCount, deck, seriesFormat)}
          className="px-8 py-3 rounded-2xl font-black bg-gradient-to-b from-violet-400 to-indigo-600 text-white shadow-lg transition active:scale-95"
        >
          开始对局
        </button>
      </div>

      {showGallery && <RodGallery onClose={() => setShowGallery(false)} />}
    </div>
  );
}
