import type { PublicPlayerView } from '@card21/shared';

export type SeatStatus = 'thinking' | 'locked' | 'stood' | 'busted';

export function seatStatus(p: PublicPlayerView): SeatStatus {
  if (p.status === 'busted') return 'busted';
  if (p.status === 'stood') return 'stood';
  if (p.hasChosen) return 'locked';
  return 'thinking';
}

export const STATUS_META: Record<
  SeatStatus,
  { label: string; badge: string; dot: string }
> = {
  thinking: {
    label: '思考中',
    badge: 'bg-sky-500/15 text-sky-300 border-sky-400/40',
    dot: 'bg-sky-400',
  },
  locked: {
    label: '已锁定',
    badge: 'bg-amber-500/15 text-amber-300 border-amber-400/40',
    dot: 'bg-amber-400',
  },
  stood: {
    label: '已停牌',
    badge: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/40',
    dot: 'bg-emerald-400',
  },
  busted: {
    label: '爆牌',
    badge: 'bg-rose-500/15 text-rose-300 border-rose-400/40',
    dot: 'bg-rose-400',
  },
};
