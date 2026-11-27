import { useState } from 'react';
import { ROD_BY_ID, type SeriesFormat } from '@card21/shared';
import { useRodGame } from '../game/useRodGame';
import { useChatBubbles } from '../game/useChatBubbles';
import { GameTable } from '../components/GameTable';
import { RodInteractionOverlay } from '../components/RodInteractionOverlay';
import { SkillBanner } from '../components/SkillBanner';
import { BattleLog } from '../components/BattleLog';
import { ChatPanel } from '../components/ChatPanel';
import { CardDetailModal, type RodDetailData } from '../components/CardDetailModal';

interface RodGameProps {
  aiCount: number;
  rodDeck: 1 | 2;
  seriesFormat: SeriesFormat;
  onExit: () => void;
}

export function RodGame({ aiCount, rodDeck, seriesFormat, onExit }: RodGameProps) {
  const [gameId, setGameId] = useState(0);
  return (
    <RodGameInner
      key={gameId}
      aiCount={aiCount}
      rodDeck={rodDeck}
      seriesFormat={seriesFormat}
      onExit={onExit}
      onRematch={() => setGameId((id) => id + 1)}
    />
  );
}

function RodGameInner({
  aiCount,
  rodDeck,
  seriesFormat,
  onExit,
  onRematch,
}: {
  aiCount: number;
  rodDeck: 1 | 2;
  seriesFormat: SeriesFormat;
  onExit: () => void;
  onRematch: () => void;
}) {
  const api = useRodGame(aiCount, rodDeck, seriesFormat);
  const [detail, setDetail] = useState<RodDetailData | null>(null);
  const chat = useChatBubbles(api.chatMessages, api.localId);

  const announce = api.pending?.kind === 'announce' ? api.pending : null;
  const actor = announce
    ? api.view.players.find((p) => p.id === announce.by)
    : null;

  const pendingDecision = api.pending?.kind === 'confirmActivate' ? api.pending : null;
  const isPendingDetail =
    pendingDecision != null && detail != null && detail.rodId === pendingDecision.rodId;

  const local = api.view.players.find((p) => p.id === api.localId)!;
  const isActiveDetail = detail != null && ROD_BY_ID[detail.rodId].active === true;
  const activeAvailable = local.rod.timeUsed === false && api.myTurn;

  const activate = () => {
    setDetail(null);
    api.resolveInteraction({ type: 'confirm', value: true });
  };
  const decline = () => {
    setDetail(null);
    api.resolveInteraction({ type: 'confirm', value: false });
  };
  const activateActive = () => {
    if (!detail) return;
    const h = local.hand.find((x) => x.card != null && x.card.kind === 'rod' && x.card.rodId === detail.rodId);
    if (h?.card) {
      api.activateCard(h.card.id);
      setDetail(null);
    }
  };

  return (
    <div className="h-full flex flex-col">
      <div className="flex-1 min-h-0 relative flex items-stretch justify-center px-2 sm:px-4 py-3">
        <GameTable
          view={api.view}
          localId={api.localId}
          myTurn={api.myTurn}
          onAction={api.act}
          onRevealHole={api.revealHole}
          pendingTargets={api.pending?.kind === 'pickTarget' ? api.pending.targets : null}
          onPickTarget={(id) => api.resolveInteraction({ type: 'target', targetId: id })}
          onOpenDetail={setDetail}
          onRematch={onRematch}
          onBackToLobby={onExit}
          rodActive
          pendingDecisionCardId={pendingDecision?.cardId ?? null}
          onActivate={pendingDecision ? activate : undefined}
          onDecline={pendingDecision ? decline : undefined}
          series={api.series}
          roundPoints={api.roundPoints}
          isFinal={api.isFinal}
          onNextRound={api.nextRound}
          bubbles={chat.bubbles}
        />

        <BattleLog
          log={api.view.log}
          onOpenDetail={(rodId) => setDetail({ rodId, value: ROD_BY_ID[rodId].baseValue, status: 'triggered' })}
        />

        {pendingDecision && (
          <div className="absolute left-1/2 top-14 md:top-20 -translate-x-1/2 z-30 pointer-events-none w-[92%] md:w-auto md:max-w-xl">
            <div className="mx-auto text-center text-xs whitespace-normal break-words leading-snug py-1 px-2 rounded-lg bg-black/60 border border-amber-300/40 text-amber-100/90">
              抽到
              <b className="text-amber-300">【{ROD_BY_ID[pendingDecision.rodId].name}】</b>
              ，点击卡牌查看详情并决定是否发动
            </div>
          </div>
        )}

        {announce && actor && (
          <SkillBanner announce={announce} actorName={actor.name} onDismiss={api.dismissAnnounce} />
        )}
      </div>

      <RodInteractionOverlay
        view={api.view}
        localId={api.localId}
        pending={api.pending}
        onResolve={api.resolveInteraction}
      />

      <CardDetailModal
        data={detail}
        onClose={() => setDetail(null)}
        onActivate={isPendingDetail ? activate : undefined}
        onDecline={isPendingDetail ? decline : undefined}
        onActivateActive={isActiveDetail && activeAvailable ? activateActive : undefined}
      />

      <div className="pb-4 flex items-center justify-center gap-4">
        <button
          onClick={onExit}
          className="px-4 py-2 rounded-xl text-sm font-bold bg-white/5 hover:bg-white/10 border border-white/10 text-white/70 transition"
        >
          退出对局
        </button>
        <ChatPanel
          messages={api.chatMessages}
          localId={api.localId}
          unread={chat.unread}
          open={chat.open}
          onToggle={chat.togglePanel}
          onSend={api.sendChat}
        />
      </div>
    </div>
  );
}
