import { useEffect, useRef, useState } from 'react';
import type { DiceKind } from '@card21/shared';
import { soundEngine } from '../utils/soundEngine';

interface DiceRollerProps {
  dice: DiceKind;
  count: number;
  /** 引擎预先算好的结果（动画滚到该数字定格） */
  results: number[];
  /** 是否触发幸运点数（金色成功光环） */
  lucky?: boolean;
  onComplete: () => void;
}

/** d6 骰面点数布局（3x3 点阵） */
const D6_PIPS: Record<number, number[]> = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

function D6Face({ value }: { value: number }) {
  return (
    <div className="relative w-full h-full rounded-2xl bg-gradient-to-br from-[#fdf9ef] to-[#e8dcc2] border border-[#b8912a] flex items-center justify-center">
      <div className="grid grid-cols-3 grid-rows-3 w-[70%] h-[70%]">
        {Array.from({ length: 9 }).map((_, i) => (
          <div key={i} className="flex items-center justify-center">
            {D6_PIPS[value].includes(i) && (
              <span className="w-[26%] h-[26%] rounded-full bg-[#3a2c10] shadow-inner" />
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

/** d20 宝石切面（分层 SVG 二十面体剪影） */
function D20Gem({ value }: { value: number }) {
  return (
    <svg viewBox="0 0 120 120" className="w-full h-full drop-shadow-[0_0_12px_rgba(120,190,255,0.45)]">
      <defs>
        <linearGradient id="d20-fill" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#9fd8ff" />
          <stop offset="0.5" stopColor="#3f7fd6" />
          <stop offset="1" stopColor="#1c3a78" />
        </linearGradient>
      </defs>
      {/* 二十面体主体（上三角 + 中段 + 下三角） */}
      <polygon points="60,6 100,34 74,72 46,72 20,34" fill="url(#d20-fill)" stroke="#cfe6ff" strokeWidth="1.6" />
      <polygon points="60,6 46,72 74,72" fill="#6fa8ef" opacity="0.85" />
      <polygon points="20,34 46,72 30,104" fill="#2c5aa8" stroke="#cfe6ff" strokeWidth="1.6" />
      <polygon points="100,34 74,72 90,104" fill="#2c5aa8" stroke="#cfe6ff" strokeWidth="1.6" />
      <polygon points="46,72 74,72 60,112" fill="#1c3a78" stroke="#cfe6ff" strokeWidth="1.6" />
      <polygon points="20,34 46,72 60,60" fill="#8ec1f5" opacity="0.7" />
      <polygon points="100,34 74,72 60,60" fill="#8ec1f5" opacity="0.5" />
      {/* 中心数字 */}
      <text x="60" y="70" textAnchor="middle" fontSize="30" fontWeight="900" fill="#ffffff" stroke="#1c3a78" strokeWidth="1">
        {value}
      </text>
    </svg>
  );
}

/** 纯代码 3D 掷骰器：抛起 → 翻滚数字跳动 → 落地回弹定格，幸运点数金色光环 */
export function DiceRoller({ dice, count, results, lucky = false, onComplete }: DiceRollerProps) {
  const [phase, setPhase] = useState<'rolling' | 'settled'>('rolling');
  const [display, setDisplay] = useState<number[]>(() => Array(count).fill(dice === 'd20' ? 20 : 6));
  const doneRef = useRef(false);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    soundEngine.playDice();
    const t0 = Date.now();
    const iv = setInterval(() => {
      const el = Date.now() - t0;
      if (el >= 850) {
        clearInterval(iv);
        setDisplay(results);
        setPhase('settled');
        if (lucky) setTimeout(() => soundEngine.playLucky(), 180);
      } else {
        setDisplay(
          Array.from({ length: count }, () => 1 + Math.floor(Math.random() * (dice === 'd20' ? 20 : 6))),
        );
      }
    }, 65);
    return () => clearInterval(iv);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (phase !== 'settled' || doneRef.current) return;
    doneRef.current = true;
    const t = setTimeout(() => onCompleteRef.current(), lucky ? 1100 : 800);
    return () => clearTimeout(t);
    // 不依赖 onComplete：父组件轮询重渲染会改变其引用，若把 onComplete 列入依赖，
    // 每次轮询都会触发清理并取消定时器，导致掷骰后卡在定格无法退出。
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, lucky]);

  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-md p-4">
      <div className="rounded-3xl glass p-6 sm:p-8 flex flex-col items-center gap-5">
        <div className="text-center">
          <h3 className="serif-gold text-xl font-bold">{dice === 'd20' ? '二十面骰' : '六面骰'}</h3>
          <p className="text-white/50 text-xs mt-1 tracking-widest">命 运 之 掷</p>
        </div>

        <div className={`dice-tray ${phase === 'rolling' ? 'dice-rolling' : 'dice-settled'} ${lucky && phase === 'settled' ? 'dice-lucky' : ''}`}>
          <div className="flex items-center justify-center gap-6">
            {display.map((v, i) => (
              <div
                key={i}
                className={`die ${dice === 'd20' ? 'die-d20' : 'die-d6'} ${phase === 'rolling' ? 'animate-die-tumble' : 'animate-die-settle'}`}
                style={{ animationDelay: `${i * 0.06}s` }}
              >
                {dice === 'd20' ? <D20Gem value={v} /> : <D6Face value={v} />}
              </div>
            ))}
          </div>
        </div>

        <div className="text-center h-6">
          {phase === 'settled' && (
            <span className={`text-sm font-bold ${lucky ? 'text-amber-200' : 'text-white/70'}`}>
              {lucky ? '✦ 幸运点数！' : '点数已定格'}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
