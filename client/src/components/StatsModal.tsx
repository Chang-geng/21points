import { useState } from 'react';
import { StarIcon, MoonIcon } from '../suits';
import { statsManager, type PlayerStats } from '../utils/statsManager';

interface StatsModalProps {
  onClose: () => void;
}

function Divider() {
  return (
    <div className="flex items-center justify-center gap-2 text-amber-300/60">
      <StarIcon className="w-3.5 h-3.5" />
      <span className="h-px w-14 bg-gradient-to-r from-transparent via-amber-300/60 to-amber-300/60" />
      <MoonIcon className="w-3.5 h-3.5 text-amber-200/80" />
      <span className="h-px w-14 bg-gradient-to-l from-transparent via-amber-300/60 to-amber-300/60" />
      <StarIcon className="w-3.5 h-3.5" />
    </div>
  );
}

function StatCard({ label, value, accent }: { label: string; value: string | number; accent?: boolean }) {
  return (
    <div
      className={`rounded-2xl border px-3 py-4 flex flex-col items-center gap-1 ${
        accent ? 'border-amber-300/40 bg-amber-400/10' : 'border-white/10 bg-white/5'
      }`}
    >
      <div
        className={`text-3xl font-black tabular-nums leading-none ${
          accent
            ? 'text-transparent bg-clip-text bg-gradient-to-b from-yellow-100 via-amber-300 to-amber-500'
            : 'text-white/90'
        }`}
      >
        {value}
      </div>
      <div className="text-[11px] text-white/50 tracking-wider">{label}</div>
    </div>
  );
}

/** 星象战绩档案弹窗 */
export function StatsModal({ onClose }: StatsModalProps) {
  const [stats, setStats] = useState<PlayerStats>(() => statsManager.getStats());
  const [confirming, setConfirming] = useState(false);
  const [resetDone, setResetDone] = useState(false);

  const winRate = stats.totalGames > 0 ? Math.round((stats.wins / stats.totalGames) * 100) : 0;

  const handleReset = () => {
    if (!confirming) {
      setConfirming(true);
      return;
    }
    statsManager.resetStats();
    setStats(statsManager.getStats());
    setConfirming(false);
    setResetDone(true);
  };

  return (
    <div
      className="absolute inset-0 z-40 flex items-center justify-center bg-black/80 backdrop-blur-md p-4 animate-pop-in"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-3xl glass p-6 flex flex-col gap-5 max-h-full overflow-y-auto shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="text-center">
          <h2 className="serif-gold text-2xl font-bold">🏆 星象战绩档案</h2>
          <div className="mt-2">
            <Divider />
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <StatCard label="总场次" value={stats.totalGames} />
          <StatCard label="综合胜率" value={`${winRate}%`} />
          <StatCard label="当前连胜" value={stats.currentStreak} accent={stats.currentStreak > 0} />
          <StatCard label="历史最高连胜" value={stats.maxStreak} />
          <StatCard label="完美 21 点" value={stats.perfect21Count} />
          <StatCard label="王牌锁胜" value={stats.royalWinCount} />
          <StatCard label="爆牌次数" value={stats.bustCount} />
          <StatCard label="胜 / 平 / 负" value={`${stats.wins} / ${stats.draws} / ${stats.losses}`} />
        </div>

        <div className="flex items-center justify-center gap-3">
          <button
            onClick={handleReset}
            className={`px-5 py-2.5 rounded-xl font-bold border transition ${
              confirming
                ? 'bg-rose-500/20 hover:bg-rose-500/30 border-rose-400/60 text-rose-200'
                : 'bg-white/10 hover:bg-white/15 border-white/15 text-white'
            }`}
          >
            {resetDone ? '已重置 ✓' : confirming ? '再次点击确认重置' : '重置战绩'}
          </button>
          <button
            onClick={onClose}
            className="btn3d btn-hit px-6 py-2.5"
          >
            关闭
          </button>
        </div>
        {confirming && !resetDone && (
          <p className="text-center text-xs text-rose-300/80 -mt-2">此操作不可撤销，将清空全部战绩数据。</p>
        )}
      </div>
    </div>
  );
}
