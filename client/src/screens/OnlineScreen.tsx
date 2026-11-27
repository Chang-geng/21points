import { useEffect, useRef, useState, type ReactNode } from 'react';
import { isSeriesDone, ROD_BY_ID, type ActivationEvent, type SeriesFormat } from '@card21/shared';
import { useOnline } from '../game/useOnline';
import { useChatBubbles } from '../game/useChatBubbles';
import type { OnlineMode, OnlineRoomState } from '../game/onlineHttp';
import { GameTable } from '../components/GameTable';
import { SeriesPicker } from '../components/SeriesPicker';
import { ChatPanel } from '../components/ChatPanel';
import { RodInteractionOverlay } from '../components/RodInteractionOverlay';
import { CardDetailModal, type RodDetailData } from '../components/CardDetailModal';
import { BattleLog } from '../components/BattleLog';
import { AtmosphereBackground } from '../components/AtmosphereBackground';
import { TopToolbar } from '../components/TopToolbar';
import { RulesModal } from '../components/RulesModal';
import { RodFace } from '../rod/faces';
import { soundEngine } from '../utils/soundEngine';

interface OnlineScreenProps {
  onExit: () => void;
  nickname: string;
  onNicknameChange: (name: string) => void;
}

const MODE_LABEL: Record<OnlineMode, string> = {
  CLASSIC: '经典',
  RHODES_1: '罗德 · 牌组 1',
  RHODES_2: '罗德 · 牌组 2',
};

export function OnlineScreen({ onExit, nickname, onNicknameChange }: OnlineScreenProps) {
  const api = useOnline();
  const [code, setCode] = useState('');
  const [mode, setMode] = useState<OnlineMode>('CLASSIC');
  const [seriesFormat, setSeriesFormat] = useState<SeriesFormat>('BO1');

  if (api.phase === 'error' && api.room == null) {
    return (
      <div className="min-h-full flex flex-col items-center justify-center gap-5 px-4">
        <div className="text-center text-white/80 max-w-sm">
          <p className="text-2xl mb-2">⚠️</p>
          <p>{api.error}</p>
        </div>
        <button
          onClick={onExit}
          className="px-6 py-3 rounded-2xl font-bold bg-white/10 hover:bg-white/15 border border-white/15 text-white transition"
        >
          返回
        </button>
      </div>
    );
  }

  const room = api.room;

  if (!room) {
    const displayName = nickname.trim() || '旅者';
    return (
      <LobbyShell nickname={nickname} onNicknameChange={onNicknameChange}>
        <div className="flex-1 flex flex-col items-center justify-center gap-6 px-4 py-12">
          <div className="text-center">
            <h2 className="serif-gold text-3xl font-bold">联机大厅</h2>
            <div className="capsule-gold inline-block text-xs px-3 py-1 rounded-full mt-2.5">以「{displayName}」身份</div>
          </div>
          {api.error && <p className="text-rose-300 text-sm">{api.error}</p>}

          <div className="w-full max-w-sm flex flex-col gap-3 rounded-3xl glass p-6">
            <div className="text-center text-xs text-white/40 tracking-widest">选 择 模 式</div>
            <div className="grid grid-cols-3 gap-2">
              {(['CLASSIC', 'RHODES_1', 'RHODES_2'] as OnlineMode[]).map((m) => (
                <button
                  key={m}
                  onClick={() => setMode(m)}
                  className={`rounded-xl border px-2 py-2 text-sm font-bold transition ${
                    mode === m
                      ? 'border-amber-300 bg-amber-400/15 text-amber-200'
                      : 'border-white/15 bg-white/5 text-white/60 hover:border-amber-300/40'
                  }`}
                >
                  {MODE_LABEL[m]}
                </button>
              ))}
            </div>

            <div className="text-center text-xs text-white/40 tracking-widest mt-2">赛 制</div>
            <SeriesPicker value={seriesFormat} onChange={setSeriesFormat} />

            <button onClick={() => api.createRoom(displayName, mode, seriesFormat)} className="btn3d btn-hit px-4 py-3 text-base">
              创建房间
            </button>
            <div className="flex items-center gap-2 text-white/30 text-xs">
              <span className="flex-1 h-px bg-white/10" />
              或
              <span className="flex-1 h-px bg-white/10" />
            </div>
            <input
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              maxLength={6}
              placeholder="输入房间号"
              className="px-4 py-3 rounded-xl bg-white/5 border border-white/15 text-white uppercase placeholder-white/30 outline-none focus:border-sky-300/60 text-center tracking-widest"
            />
            <button
              disabled={!code.trim()}
              onClick={() => api.joinRoom(code.trim(), displayName)}
              className="btn3d btn-stand px-4 py-3 text-base"
            >
              加入房间
            </button>
          </div>

          <button onClick={onExit} className="text-sm text-white/50 hover:text-white/80 transition">
            返回
          </button>
        </div>
      </LobbyShell>
    );
  }

  if (room.status !== 'WAITING' && room.game) {
    return <OnlineGame room={room} api={api} onExit={onExit} />;
  }

  return (
    <LobbyShell nickname={nickname} onNicknameChange={onNicknameChange}>
      <RoomLobby room={room} api={api} onExit={onExit} />
    </LobbyShell>
  );
}

function LobbyShell({
  nickname,
  onNicknameChange,
  children,
}: {
  nickname: string;
  onNicknameChange: (name: string) => void;
  children: ReactNode;
}) {
  const [showRules, setShowRules] = useState(false);
  return (
    <div className="relative min-h-full flex flex-col overflow-hidden">
      <AtmosphereBackground />
      <TopToolbar nickname={nickname} onNicknameChange={onNicknameChange} onOpenRules={() => setShowRules(true)} />
      <div className="relative z-10 flex-1 flex flex-col">{children}</div>
      {showRules && <RulesModal onClose={() => setShowRules(false)} />}
    </div>
  );
}

function RoomLobby({
  room,
  api,
  onExit,
}: {
  room: OnlineRoomState;
  api: ReturnType<typeof useOnline>;
  onExit: () => void;
}) {
  const self = room.players.find((p) => p.playerId === room.viewerId);
  const isHost = self?.isHost ?? false;
  const canStart = room.players.length >= 2;

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(room.code);
    } catch {
      /* ignore */
    }
  };

  return (
    <div className="flex-1 flex flex-col items-center justify-center gap-6 px-4 py-10">
      <div className="text-center">
        <h2 className="serif-gold text-3xl font-bold">房间大厅</h2>
        <p className="text-white/50 text-sm mt-1.5">把房间号分享给好友</p>
      </div>

      <div className="rounded-3xl glass p-6 w-full max-w-sm flex flex-col gap-5">
        <div className="text-center">
          <div className="text-xs text-white/40 uppercase tracking-widest">房间号</div>
          <div className="text-4xl font-black tracking-[0.3em] text-amber-300 select-all">{room.code}</div>
          <button
            onClick={copyCode}
            className="mt-2 px-4 py-1.5 rounded-full text-xs font-bold bg-white/10 hover:bg-white/15 border border-white/15 text-white/80 transition"
          >
            ⧉ 复制房间号
          </button>
          <div className="mt-2 text-xs text-white/40">
            {MODE_LABEL[room.mode]} · {room.seriesFormat} · {room.players.length}/4 人
          </div>
        </div>

        <div className="flex flex-col gap-2">
          {room.players.map((p) => (
            <div
              key={p.playerId}
              className={`flex items-center gap-3 rounded-xl border px-3 py-2 ${
                p.playerId === room.viewerId ? 'border-amber-300/40 bg-amber-400/5' : 'border-white/10 bg-white/5'
              }`}
            >
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${
                  p.isAI
                    ? 'bg-gradient-to-br from-slate-400 to-slate-600 text-white'
                    : 'bg-gradient-to-br from-indigo-400 to-fuchsia-500 text-white'
                }`}
              >
                {p.isAI ? 'AI' : p.nickname.slice(0, 1)}
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-semibold truncate">
                  {p.nickname}
                  {p.isHost && <span className="text-amber-300 text-xs ml-1">房主</span>}
                  {p.playerId === room.viewerId && <span className="text-white/50 text-xs ml-1">(你)</span>}
                </div>
              </div>
              {!p.isHost && !p.isAI && <span className="text-white/40 text-xs">等待开局</span>}
            </div>
          ))}
          {room.players.length < 4 && (
            <div className="text-center text-white/30 text-sm py-1">等待玩家加入…（{room.players.length}/4）</div>
          )}
        </div>

        {isHost && (
          <div className="flex flex-col gap-2">
            <button
              disabled={room.players.length >= 4}
              onClick={api.addAI}
              className="px-3 py-2 rounded-lg text-sm font-bold bg-white/10 hover:bg-white/15 border border-white/15 text-white disabled:opacity-40 transition"
            >
              + 添加 AI 补位
            </button>
            <button disabled={!canStart} onClick={api.startGame} className="btn3d btn-hit px-4 py-3 text-base">
              开始游戏
            </button>
          </div>
        )}
        {!isHost && <div className="text-center text-white/50 text-sm">等待房主开始游戏…</div>}

        <button
          onClick={() => {
            void api.leave();
            onExit();
          }}
          className="px-4 py-2 rounded-xl text-sm font-bold text-white/60 hover:text-white/90 transition"
        >
          离开房间
        </button>
      </div>
    </div>
  );
}

function OnlineGame({
  room,
  api,
  onExit,
}: {
  room: OnlineRoomState;
  api: ReturnType<typeof useOnline>;
  onExit: () => void;
}) {
  const view = room.game!;
  const localId = room.viewerId;
  const local = view.players.find((p) => p.id === localId)!;
  const isHost = room.players.find((p) => p.playerId === localId)?.isHost ?? false;
  const roundPoints = room.series.history[room.series.played - 1]?.points ?? {};
  const isFinal = isSeriesDone(room.series);
  const [detail, setDetail] = useState<RodDetailData | null>(null);
  const chat = useChatBubbles(room.chat, room.viewerId);

  const myTurn = view.phase === 'choosing' && local.status === 'playing' && !local.hasChosen && !view.pending;
  const pendingDecision = view.pending?.kind === 'confirmActivate' ? view.pending : null;
  const isPendingDetail = pendingDecision != null && detail != null && detail.rodId === pendingDecision.rodId;
  const isActiveDetail = detail != null && ROD_BY_ID[detail.rodId].active === true;
  const activeAvailable = local.rod.timeUsed === false && myTurn;

  // 战报增量 → 技能播报横幅 + 合成音效
  const [banner, setBanner] = useState<ActivationEvent | null>(null);
  const logLenRef = useRef(view.log.length);
  useEffect(() => {
    const len = view.log.length;
    if (len > logLenRef.current) {
      setBanner(view.log[len - 1]);
      logLenRef.current = len;
      soundEngine.playSkill();
      const t = setTimeout(() => setBanner(null), 2600);
      return () => clearTimeout(t);
    }
    logLenRef.current = len;
  }, [view.log]);

  const activate = () => {
    setDetail(null);
    void api.resolveInteraction({ type: 'confirm', value: true });
  };
  const decline = () => {
    setDetail(null);
    void api.resolveInteraction({ type: 'confirm', value: false });
  };
  const activateActive = () => {
    if (!detail) return;
    const h = local.hand.find((x) => x.card != null && x.card.kind === 'rod' && x.card.rodId === detail.rodId);
    if (h?.card) {
      void api.activateCard(h.card.id);
      setDetail(null);
    }
  };

  return (
    <div className="h-full flex flex-col">
      <div className="flex-1 min-h-0 relative flex items-stretch justify-center px-2 sm:px-4 py-3">
        <GameTable
          view={view}
          localId={localId}
          myTurn={myTurn}
          onAction={api.act}
          onRevealHole={api.revealHole}
          pendingTargets={view.pending?.kind === 'pickTarget' ? view.pending.targets : null}
          onPickTarget={(id) => void api.resolveInteraction({ type: 'target', targetId: id })}
          onOpenDetail={setDetail}
          roomCode={room.code}
          onBackToLobby={isHost ? api.backToLobby : undefined}
          rodActive={view.rodActive}
          pendingDecisionCardId={pendingDecision?.cardId ?? null}
          onActivate={pendingDecision ? activate : undefined}
          onDecline={pendingDecision ? decline : undefined}
          series={room.series}
          roundPoints={roundPoints}
          isFinal={isFinal}
          onNextRound={isHost ? () => void api.nextRound() : undefined}
          bubbles={chat.bubbles}
        />

        <BattleLog
          log={view.log}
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

        {banner && (
          <div className="absolute left-1/2 top-6 -translate-x-1/2 z-40 flex items-center gap-3 px-4 py-3 rounded-2xl animate-banner-in banner-glow pointer-events-none">
            <div className="w-9 aspect-[3/4] shrink-0 rounded overflow-hidden">
              <RodFace rodId={banner.rodId} />
            </div>
            <div className="min-w-0">
              <div className="serif-gold text-base font-bold leading-tight">{ROD_BY_ID[banner.rodId].name}</div>
              <div className="text-xs text-amber-100/90 leading-snug max-w-xs">{banner.text}</div>
            </div>
          </div>
        )}
      </div>

      <RodInteractionOverlay
        view={view}
        localId={localId}
        pending={view.pending}
        onResolve={(answer) => void api.resolveInteraction(answer)}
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
          onClick={() => {
            void api.leave();
            onExit();
          }}
          className="px-4 py-2 rounded-xl text-sm font-bold bg-white/5 hover:bg-white/10 border border-white/10 text-white/70 transition"
        >
          退出对局
        </button>
        <ChatPanel
          messages={room.chat}
          localId={room.viewerId}
          unread={chat.unread}
          open={chat.open}
          onToggle={chat.togglePanel}
          onSend={(t, c) => void api.sendChat(t, c)}
        />
      </div>
    </div>
  );
}
