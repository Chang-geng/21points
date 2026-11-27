import { useState } from 'react';
import type { SeriesFormat } from '@card21/shared';
import { useLocalGame } from '../game/useLocalGame';
import { useChatBubbles } from '../game/useChatBubbles';
import { GameTable } from '../components/GameTable';
import { ChatPanel } from '../components/ChatPanel';

interface LocalGameProps {
  aiCount: number;
  seriesFormat: SeriesFormat;
  onExit: () => void;
}

export function LocalGame({ aiCount, seriesFormat, onExit }: LocalGameProps) {
  const [gameId, setGameId] = useState(0);
  return (
    <LocalGameInner
      key={gameId}
      aiCount={aiCount}
      seriesFormat={seriesFormat}
      onExit={onExit}
      onRematch={() => setGameId((id) => id + 1)}
    />
  );
}

function LocalGameInner({
  aiCount,
  seriesFormat,
  onExit,
  onRematch,
}: {
  aiCount: number;
  seriesFormat: SeriesFormat;
  onExit: () => void;
  onRematch: () => void;
}) {
  const { view, localId, act, myTurn, series, roundPoints, isFinal, nextRound, chatMessages, sendChat } =
    useLocalGame(aiCount, seriesFormat);
  const chat = useChatBubbles(chatMessages, localId);
  return (
    <div className="h-full flex flex-col">
      <div className="flex-1 min-h-0 flex items-stretch justify-center px-2 sm:px-4 py-3">
        <GameTable
          view={view}
          localId={localId}
          myTurn={myTurn}
          onAction={act}
          onRematch={onRematch}
          onBackToLobby={onExit}
          series={series}
          roundPoints={roundPoints}
          isFinal={isFinal}
          onNextRound={nextRound}
          bubbles={chat.bubbles}
        />
      </div>
      <div className="pb-4 flex items-center justify-center gap-4">
        <button
          onClick={onExit}
          className="px-4 py-2 rounded-xl text-sm font-bold bg-white/5 hover:bg-white/10 border border-white/10 text-white/70 transition"
        >
          退出对局
        </button>
        <ChatPanel
          messages={chatMessages}
          localId={localId}
          unread={chat.unread}
          open={chat.open}
          onToggle={chat.togglePanel}
          onSend={sendChat}
        />
      </div>
    </div>
  );
}
