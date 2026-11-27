import type { ActivationEvent, RodId } from '@card21/shared';
import { ROD_BY_ID } from '@card21/shared';

interface BattleLogProps {
  log: ActivationEvent[];
  onOpenDetail: (rodId: RodId) => void;
}

function renderText(text: string, rodId: RodId, onOpen: (id: RodId) => void) {
  const name = ROD_BY_ID[rodId].name;
  const idx = text.indexOf(name);
  if (idx < 0) return <span>{text}</span>;
  return (
    <>
      <span>{text.slice(0, idx)}</span>
      <button className="text-amber-300 font-bold hover:underline" onClick={() => onOpen(rodId)}>
        {name}
      </button>
      <span>{text.slice(idx + name.length)}</span>
    </>
  );
}

/** 桌面战报日志：历史技能发动简报，牌名可点击查看详情 */
export function BattleLog({ log, onOpenDetail }: BattleLogProps) {
  if (log.length === 0) return null;
  return (
    <div className="absolute left-3 top-24 z-20 w-56 max-h-48 overflow-y-auto rounded-2xl glass p-2 flex flex-col gap-1">
      <div className="text-[10px] text-white/40 tracking-widest px-1">战 报 日 志</div>
      {log.map((e, i) => (
        <div key={i} className="text-[11px] text-white/75 leading-snug px-1 py-0.5 rounded-lg bg-black/20">
          {renderText(e.text, e.rodId, onOpenDetail)}
        </div>
      ))}
    </div>
  );
}
