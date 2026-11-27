import { useEffect, useRef } from 'react';
import type { PlayerStatus, PublicGameView } from '@card21/shared';
import { soundEngine } from '../utils/soundEngine';

interface PlayerSnap {
  handSize: number;
  visibleRoyal: boolean;
  voidedRoyals: number;
  status: PlayerStatus;
}
type Snapshot = {
  phase: string;
  players: Record<string, PlayerSnap>;
};

function snapOf(view: PublicGameView): Snapshot {
  const players: Record<string, PlayerSnap> = {};
  for (const p of view.players) {
    const visible = p.hand.filter((h) => h.card !== null);
    players[p.id] = {
      handSize: p.hand.length,
      visibleRoyal: visible.some((h) => h.card?.kind === 'special' && !h.voided),
      voidedRoyals: visible.filter((h) => h.card?.kind === 'special' && h.voided).length,
      status: p.status,
    };
  }
  return { phase: view.phase, players };
}

/**
 * 通过 diff 对局视图触发程序化音效（本地与联机共用）。
 * - 发牌 / 开局发牌 → playDeal（多张错开 90ms）
 * - 抽到未作废王牌 → 延迟 150ms playRoyalLock
 * - 王牌作废 → playRoyalVoid
 * - 爆牌 → playBust + playFlip（翻开暗牌）
 * - 结算 → playFlip（逐张翻开）+ playWin / playDraw
 */
export function useGameSounds(view: PublicGameView, localId: string): void {
  const prevRef = useRef<Snapshot | null>(null);

  useEffect(() => {
    const prev = prevRef.current;
    const snap = snapOf(view);
    prevRef.current = snap;

    if (!prev) {
      // 开局发牌
      const initial = view.players.reduce((acc, p) => acc + p.hand.length, 0);
      for (let i = 0; i < initial; i++) {
        setTimeout(() => soundEngine.playDeal(), i * 90);
      }
      // 初始可见王牌 → 锁定音
      view.players.forEach((p, idx) => {
        if (snap.players[p.id].visibleRoyal) {
          setTimeout(() => soundEngine.playRoyalLock(), 150 + idx * 200);
        }
      });
      return;
    }

    // 本轮/后续发牌
    let newCards = 0;
    for (const p of view.players) {
      const b = prev.players[p.id];
      if (b) newCards += Math.max(0, p.hand.length - b.handSize);
    }
    for (let i = 0; i < newCards; i++) {
      setTimeout(() => soundEngine.playDeal(), i * 90);
    }

    // 王牌锁定 / 作废
    for (const p of view.players) {
      const b = prev.players[p.id];
      if (!b) continue;
      const s = snap.players[p.id];
      if (!b.visibleRoyal && s.visibleRoyal) {
        setTimeout(() => soundEngine.playRoyalLock(), 150);
      }
      if (s.voidedRoyals > b.voidedRoyals) {
        soundEngine.playRoyalVoid();
      }
    }

    // 爆牌
    for (const p of view.players) {
      const b = prev.players[p.id];
      if (b && b.status !== 'busted' && p.status === 'busted') {
        soundEngine.playBust();
        setTimeout(() => soundEngine.playFlip(), 120);
      }
    }

    // 结算
    if (prev.phase !== 'settled' && view.phase === 'settled') {
      const count = view.players.length;
      for (let i = 0; i < count; i++) {
        setTimeout(() => soundEngine.playFlip(), 60 + i * 100);
      }
      const me = view.settlement?.find((s) => s.playerId === localId);
      setTimeout(
        () => {
          if (me?.result === 'win') soundEngine.playWin();
          else soundEngine.playDraw();
        },
        60 + count * 100 + 120,
      );
    }
  }, [view, localId]);
}
