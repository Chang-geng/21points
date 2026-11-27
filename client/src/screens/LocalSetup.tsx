import { useState } from 'react';
import type { SeriesFormat } from '@card21/shared';
import { SeriesPicker } from '../components/SeriesPicker';

interface LocalSetupProps {
  onStart: (aiCount: number, seriesFormat: SeriesFormat) => void;
  onBack: () => void;
}

export function LocalSetup({ onStart, onBack }: LocalSetupProps) {
  const [aiCount, setAiCount] = useState(1);
  const [seriesFormat, setSeriesFormat] = useState<SeriesFormat>('BO1');

  return (
    <div className="min-h-full flex flex-col items-center justify-center gap-8 px-4">
      <h2 className="text-3xl font-black text-white">选择对手</h2>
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
      <SeriesPicker value={seriesFormat} onChange={setSeriesFormat} />
      <div className="flex gap-4">
        <button
          onClick={onBack}
          className="px-6 py-3 rounded-2xl font-bold bg-white/10 hover:bg-white/15 border border-white/15 text-white transition"
        >
          返回
        </button>
        <button
          onClick={() => onStart(aiCount, seriesFormat)}
          className="px-8 py-3 rounded-2xl font-black bg-gradient-to-b from-amber-300 to-amber-500 text-amber-950 shadow-lg transition active:scale-95"
        >
          开始对局
        </button>
      </div>
    </div>
  );
}
