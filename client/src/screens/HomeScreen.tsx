import { useState, type ReactNode } from 'react';
import { StarIcon, MoonIcon, SunIcon } from '../suits';
import { AtmosphereBackground } from '../components/AtmosphereBackground';
import { TopToolbar } from '../components/TopToolbar';
import { RulesModal } from '../components/RulesModal';
import { StatsModal } from '../components/StatsModal';

interface HomeScreenProps {
  onLocal: () => void;
  onOnline: () => void;
  onRod: () => void;
  nickname: string;
  onNicknameChange: (name: string) => void;
}

function Divider() {
  return (
    <div className="flex items-center gap-2 text-amber-300/60">
      <StarIcon className="w-4 h-4" />
      <span className="h-px w-16 bg-gradient-to-r from-transparent via-amber-300/60 to-amber-300/60" />
      <MoonIcon className="w-4 h-4 text-amber-200/80" />
      <span className="h-px w-16 bg-gradient-to-l from-transparent via-amber-300/60 to-amber-300/60" />
      <StarIcon className="w-4 h-4" />
    </div>
  );
}

interface ModeCardProps {
  numeral: string;
  tag: string;
  totem: ReactNode;
  title: string;
  desc: string;
  onClick: () => void;
}

function ModeCard({ numeral, tag, totem, title, desc, onClick }: ModeCardProps) {
  return (
    <button
      onClick={onClick}
      className="tarot-card group relative w-full max-w-[240px] aspect-[3/4] rounded-2xl text-left
        bg-gradient-to-b from-[#15203e] via-[#101a34] to-[#0a1226]
        border border-amber-300/25 p-4"
    >
      {/* 暗金双线内边框 */}
      <div className="absolute inset-[7px] rounded-xl border border-amber-300/15 pointer-events-none" />
      <div className="absolute inset-[11px] rounded-lg border border-amber-300/10 pointer-events-none" />

      <div className="relative flex flex-col h-full">
        <div className="flex items-center justify-between text-amber-200/60 text-[11px] tracking-[0.3em] font-semibold">
          <span>{numeral}</span>
          <span>{tag}</span>
        </div>

        <div className="flex-1 flex items-center justify-center">{totem}</div>

        <div>
          <div className="serif-gold text-[26px] leading-tight font-bold">{title}</div>
          <p className="text-[13px] text-white/55 mt-2 leading-relaxed">{desc}</p>
        </div>

        <div className="mt-4">
          <span className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-bold text-amber-950
            bg-gradient-to-b from-amber-300 to-amber-500 shadow-[0_5px_0_#8a5a08,0_10px_22px_rgba(0,0,0,0.45)]
            group-hover:from-amber-200 group-hover:to-amber-400 transition-colors">
            立即开局
            <span className="transition-transform duration-200 group-hover:translate-x-0.5">→</span>
          </span>
        </div>
      </div>
    </button>
  );
}

export function HomeScreen({ onLocal, onOnline, onRod, nickname, onNicknameChange }: HomeScreenProps) {
  const [showRules, setShowRules] = useState(false);
  const [showStats, setShowStats] = useState(false);

  return (
    <div className="relative min-h-full flex flex-col overflow-hidden">
      <AtmosphereBackground />
      <TopToolbar
        nickname={nickname}
        onNicknameChange={onNicknameChange}
        onOpenRules={() => setShowRules(true)}
        onOpenStats={() => setShowStats(true)}
      />

      <div className="relative z-10 flex-1 flex flex-col items-center justify-center gap-9 px-4 py-12">
        <div className="text-center">
          <div className="flex justify-center mb-3">
            <Divider />
          </div>
          <h1 className="serif-gold text-6xl sm:text-7xl font-bold leading-none">21 点</h1>
          <div className="flex justify-center mt-3">
            <Divider />
          </div>
          <p className="mt-3 text-white/50 text-sm tracking-[0.35em]">星辰 · 月亮 · 太阳 · 花朵 的牌局</p>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-6 w-full max-w-4xl">
          <ModeCard
            numeral="I"
            tag="SOLO"
            title="人机对战"
            desc="无需后端，选择 1~3 名 AI 对手，即刻开局。"
            onClick={onLocal}
            totem={
              <SunIcon className="w-24 h-24 text-orange-400 drop-shadow-[0_0_26px_rgba(251,146,60,0.45)]" />
            }
          />
          <ModeCard
            numeral="II"
            tag="ONLINE"
            title="联机对战"
            desc="创建房间或输入房间号，与好友实时对决。"
            onClick={onOnline}
            totem={
              <div className="flex -space-x-5">
                <MoonIcon className="w-20 h-20 text-sky-200 drop-shadow-[0_0_22px_rgba(125,211,252,0.4)]" />
                <MoonIcon className="w-20 h-20 text-indigo-200 drop-shadow-[0_0_22px_rgba(165,180,252,0.4)]" />
              </div>
            }
          />
          <ModeCard
            numeral="III"
            tag="ROD"
            title="罗德秘仪"
            desc="十八塔罗牌组，掷骰与命运交织的秘仪对局。"
            onClick={onRod}
            totem={
              <div className="flex -space-x-4">
                <StarIcon className="w-20 h-20 text-violet-300 drop-shadow-[0_0_22px_rgba(167,139,250,0.4)]" />
                <MoonIcon className="w-20 h-20 text-indigo-200 drop-shadow-[0_0_22px_rgba(129,140,248,0.4)]" />
              </div>
            }
          />
        </div>
      </div>

      {showRules && <RulesModal onClose={() => setShowRules(false)} />}
      {showStats && <StatsModal onClose={() => setShowStats(false)} />}
    </div>
  );
}
