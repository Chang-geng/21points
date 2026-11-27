import type { ReactNode } from 'react';
import { StarIcon, MoonIcon, SunIcon, KingIcon, QueenIcon } from '../suits';

interface RulesModalProps {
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

function Section({ icon, title, children }: { icon: ReactNode; title: string; children: ReactNode }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
      <div className="flex items-center gap-2.5 mb-2">
        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-300/20 to-amber-600/5 border border-amber-300/25 flex items-center justify-center shrink-0">
          {icon}
        </div>
        <h3 className="serif-cn text-base font-bold text-amber-100">{title}</h3>
      </div>
      <div className="text-sm text-white/70 leading-relaxed">{children}</div>
    </div>
  );
}

/** 规则图鉴弹窗（图文并茂） */
export function RulesModal({ onClose }: RulesModalProps) {
  return (
    <div
      className="absolute inset-0 z-40 flex items-center justify-center bg-black/80 backdrop-blur-md p-4 animate-pop-in"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-3xl glass p-6 flex flex-col gap-4 max-h-full overflow-y-auto shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="text-center">
          <h2 className="serif-gold text-2xl font-bold">规则图鉴</h2>
          <div className="mt-2">
            <Divider />
          </div>
        </div>

        <Section
          icon={<StarIcon className="w-5 h-5 text-amber-300" />}
          title="同步要牌 · 统一爆牌判定"
        >
          每轮由所有未爆牌、未停牌的玩家<b className="text-amber-200">同时盲选</b>【要牌】或【停牌】；全员选定后，向所有“要牌”玩家
          <b className="text-amber-200">统一各发一张明牌</b>，发牌完成后立刻进行爆牌判定，本轮爆牌的玩家
          <b className="text-rose-300">同时出局</b>（强制翻开暗牌）。
        </Section>

        <Section
          icon={
            <span className="flex -space-x-2">
              <KingIcon className="w-5 h-5 text-amber-300" />
              <QueenIcon className="w-5 h-5 text-rose-300" />
            </span>
          }
          title="国王 / 皇后锁定 20 点"
        >
          任何时候抽到未作废的国王或皇后，点数<b className="text-amber-200">锁定 20 点</b>（双王共存按国王结算）。
          若继续要牌，则该王牌<b className="text-rose-300">作废为 0 点</b>（贪心作废），只按其余普通牌计点；
          之后再抽到新的王牌仍会重新生效并锁定 20 点。
        </Section>

        <Section
          icon={<SunIcon className="w-5 h-5 text-orange-400" />}
          title="点数优先级排行"
        >
          <ol className="flex flex-col gap-1.5 mt-1">
            {[
              ['21点', '普通牌恰好凑齐 21', 'text-yellow-200'],
              ['国王 20', '未作废国王（或双王共存）', 'text-amber-200'],
              ['皇后 20', '未作废皇后', 'text-rose-200'],
              ['普通 20', '纯普通牌凑齐 20', 'text-emerald-200'],
              ['19 ~ 1', '正常普通点数，大者胜', 'text-sky-200'],
              ['爆牌 / 作废', '0 点，直接出局', 'text-white/50'],
            ].map(([rank, desc, cls], i) => (
              <li key={rank} className="flex items-center gap-2.5">
                <span className="w-6 h-6 rounded-full bg-black/25 border border-amber-300/30 flex items-center justify-center text-[11px] font-bold text-amber-200/80 shrink-0">
                  {i + 1}
                </span>
                <span className={`text-sm font-bold ${cls} w-20 shrink-0`}>{rank}</span>
                <span className="text-xs text-white/55">{desc}</span>
              </li>
            ))}
          </ol>
        </Section>

        <button onClick={onClose} className="btn3d btn-hit self-center px-9 py-2.5">
          我知道了
        </button>
      </div>
    </div>
  );
}
