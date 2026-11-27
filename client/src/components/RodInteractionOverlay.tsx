import { useState, type ReactNode } from 'react';
import type { InteractionAnswer, PendingInteraction, PublicGameView } from '@card21/shared';
import { DiceRoller } from './DiceRoller';
import { CardView } from './CardView';

interface RodInteractionOverlayProps {
  view: PublicGameView;
  localId: string;
  pending: PendingInteraction | null;
  onResolve: (answer: InteractionAnswer) => void;
}

/** 罗德交互浮层：掷骰 / 数字选择 / 猜数 / 选牌 / 确认（目标选择由牌桌座位高亮完成） */
export function RodInteractionOverlay({ view, localId, pending, onResolve }: RodInteractionOverlayProps) {
  if (!pending) return null;

  if (pending.kind === 'rollDice') {
    return (
      <DiceRoller
        dice={pending.dice}
        count={pending.count}
        results={pending.results}
        lucky={pending.lucky}
        onComplete={() => onResolve({ type: 'roll' })}
      />
    );
  }

  if (pending.kind === 'pickNumber' || pending.kind === 'guessNumber') {
    const options = pending.kind === 'pickNumber' ? pending.options : Array.from({ length: 13 }, (_, i) => i + 1);
    return (
      <Shell title={pending.prompt}>
        <div className="flex flex-wrap justify-center gap-2">
          {options.map((n) => (
            <button
              key={n}
              onClick={() => onResolve(pending.kind === 'guessNumber' ? { type: 'guess', value: n } : { type: 'number', value: n })}
              className="w-12 h-12 rounded-xl font-black text-lg bg-gradient-to-b from-amber-300 to-amber-500 text-amber-950 shadow-[0_4px_0_#8a5a08] hover:brightness-105 active:translate-y-0.5 transition"
            >
              {n}
            </button>
          ))}
        </div>
      </Shell>
    );
  }

  if (pending.kind === 'pickFromHand') {
    const me = view.players.find((p) => p.id === localId);
    const cards = me ? me.hand.filter((h) => h.card && pending.options.includes(h.card.id)) : [];
    return (
      <Shell title={pending.prompt}>
        <div className="flex flex-wrap justify-center gap-2">
          {cards.map((h) => (
            <button key={h.card!.id} onClick={() => onResolve({ type: 'card', cardId: h.card!.id })} className="hover:scale-105 transition">
              <CardView card={h.card} voided={h.voided} size="sm" />
            </button>
          ))}
        </div>
        <div className="flex justify-center">
          <button onClick={() => onResolve({ type: 'decline' })} className="px-5 py-2 rounded-xl text-sm font-bold bg-white/10 hover:bg-white/15 border border-white/15 text-white/80 transition">
            放弃
          </button>
        </div>
      </Shell>
    );
  }

  if (pending.kind === 'confirm') {
    return (
      <Shell title={pending.prompt}>
        <div className="flex justify-center gap-3">
          <button onClick={() => onResolve({ type: 'confirm', value: true })} className="btn3d btn-hit px-8 py-2.5">
            是
          </button>
          <button onClick={() => onResolve({ type: 'confirm', value: false })} className="btn3d btn-stand px-8 py-2.5">
            否
          </button>
        </div>
      </Shell>
    );
  }

  if (pending.kind === 'guessSuit') {
    const labels: Record<string, string> = { star: '星辰', moon: '月亮', sun: '太阳', flower: '花朵' };
    const cls: Record<string, string> = {
      star: 'text-sky-200 border-sky-300/40 bg-sky-500/15',
      moon: 'text-slate-100 border-slate-300/40 bg-slate-500/15',
      sun: 'text-amber-200 border-amber-300/40 bg-amber-500/15',
      flower: 'text-rose-200 border-rose-300/40 bg-rose-500/15',
    };
    return (
      <Shell title={pending.prompt}>
        <div className="flex flex-wrap justify-center gap-2">
          {pending.options.map((suit) => (
            <button
              key={suit}
              onClick={() => onResolve({ type: 'suit', suit })}
              className={`px-5 py-3 rounded-xl font-black text-base border ${cls[suit]} hover:brightness-110 active:translate-y-0.5 transition`}
            >
              {labels[suit]}
            </button>
          ))}
        </div>
      </Shell>
    );
  }

  if (pending.kind === 'pickFromDiscard') {
    const cards = view.discardPile.filter((c) => pending.options.includes(c.id));
    return (
      <Shell title={pending.prompt}>
        <div className="flex flex-wrap justify-center gap-2">
          {cards.map((c) => (
            <button key={c.id} onClick={() => onResolve({ type: 'card', cardId: c.id })} className="hover:scale-105 transition">
              <CardView card={c} size="sm" />
            </button>
          ))}
        </div>
      </Shell>
    );
  }

  if (pending.kind === 'multiSelect') {
    return <MultiSelectShell view={view} pending={pending} onResolve={onResolve} />;
  }

  return null;
}

function MultiSelectShell({
  view,
  pending,
  onResolve,
}: {
  view: PublicGameView;
  pending: PendingInteraction & { kind: 'multiSelect' };
  onResolve: (answer: InteractionAnswer) => void;
}) {
  const [selected, setSelected] = useState<string[]>([]);
  const toggle = (id: string) =>
    setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  return (
    <Shell title={pending.prompt}>
      <div className="flex flex-wrap justify-center gap-2">
        {pending.targets.map((id) => {
          const p = view.players.find((x) => x.id === id);
          const on = selected.includes(id);
          return (
            <button
              key={id}
              onClick={() => toggle(id)}
              className={`px-5 py-3 rounded-xl font-black text-base border transition ${
                on
                  ? 'border-amber-300 bg-amber-400/20 text-amber-200'
                  : 'border-white/15 bg-white/5 text-white/70 hover:border-amber-300/40'
              }`}
            >
              {p?.name ?? id}
            </button>
          );
        })}
      </div>
      <button
        onClick={() => onResolve({ type: 'multiSelect', targetIds: selected })}
        disabled={selected.length === 0}
        className="btn3d btn-hit px-8 py-2.5 disabled:opacity-40 disabled:pointer-events-none"
      >
        确认重置
      </button>
    </Shell>
  );
}

function Shell({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-md p-4">
      <div className="rounded-3xl glass p-6 flex flex-col items-center gap-5 max-w-md w-full animate-pop-in">
        <p className="text-center text-sm text-amber-100/90 font-semibold leading-relaxed">{title}</p>
        {children}
      </div>
    </div>
  );
}
