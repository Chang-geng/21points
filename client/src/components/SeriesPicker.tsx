import type { SeriesFormat } from '@card21/shared';
import { SERIES_FORMATS } from '@card21/shared';

interface SeriesPickerProps {
  value: SeriesFormat;
  onChange: (format: SeriesFormat) => void;
}

const HINT: Record<SeriesFormat, string> = {
  BO1: '一局定胜负',
  BO3: '三局两胜',
  BO5: '五局三胜',
};

export function SeriesPicker({ value, onChange }: SeriesPickerProps) {
  return (
    <div className="w-full max-w-md">
      <div className="text-center text-xs text-white/40 tracking-widest mb-3">赛 制</div>
      <div className="grid grid-cols-3 gap-3">
        {SERIES_FORMATS.map((f) => {
          const active = value === f;
          return (
            <button
              key={f}
              onClick={() => onChange(f)}
              className={`rounded-2xl border px-3 py-3 text-center transition ${
                active
                  ? 'border-amber-300 bg-amber-400/10 text-amber-200'
                  : 'border-white/10 bg-white/5 text-white/60 hover:border-amber-300/40'
              }`}
            >
              <div className="text-lg font-black">{f}</div>
              <div className="text-[11px] mt-0.5 opacity-80">{HINT[f]}</div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
