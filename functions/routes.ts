import { GameEngine } from './engine/GameEngine.ts';
import { decideAIAction, decideAIInteractionAnswer } from './engine/ai.ts';
import {
  applyRound,
  emptySeries,
  isSeriesDone,
  scoreRound,
  type SeriesFormat,
  type SeriesState,
} from './engine/series.ts';
import { isSingleEmoji, newChatId, MAX_CHAT_MESSAGES, type ChatMessage } from './engine/chat.ts';
import type { InteractionAnswer, PlayerAction } from './engine/types.ts';

const MODES = ['CLASSIC', 'RHODES_1', 'RHODES_2'];
const SERIES_FORMATS = ['BO1', 'BO3', 'BO5'];
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const MAX_PLAYERS = 4;
const MIN_PLAYERS = 2;
const ID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const COLS = 'room_code,mode,status,round,version,deck_json,players_json,logs_json,series_format,series_json,chat_messages_json,updated_at';

function genCode(): string {
  let code = '';
  for (let i = 0; i < 5; i++) code += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
  return code;
}

function sanitizeName(raw: unknown): string {
  const s = String(raw ?? '').replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, 12);
  return s || '玩家';
}

function sanitizeChat(raw: unknown, type: 'emoji' | 'text'): string {
  const s = String(raw ?? '').replace(/[\u0000-\u001f\u007f]/g, '').trim();
  if (type === 'emoji') return isSingleEmoji(s) ? s : '';
  return s.slice(0, 30);
}

type Seat = { playerId: string; nickname: string; isAI: boolean; isHost: boolean };

/**
 * 权威联机后端：房间 CRUD + 服务端结算 + AI 补位 + 暗牌隔离。
 * 依赖注入 db（函数后端 SDK 客户端）与 BackendError；不含任何平台凭据。
 */
export function application({ db, BackendError }: { db: any; BackendError: any }) {
  const fail = (code: string, status = 400): never => {
    throw new BackendError(code, status);
  };
  const rows = (result: any): any[] => {
    if (result?.error) fail(result.error.code || 'database_error', result.error.status || 503);
    return result?.data ?? [];
  };

  async function input(request: Request): Promise<any> {
    if (!request.headers.get('content-type')?.startsWith('application/json')) fail('invalid_input', 400);
    const reader = request.body?.getReader();
    if (!reader) fail('invalid_input', 400);
    let size = 0;
    const chunks: Uint8Array[] = [];
    try {
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        size += value.length;
        if (size > 65536) {
          await reader.cancel();
          fail('payload_too_large', 413);
        }
        chunks.push(value);
      }
    } finally {
      reader.releaseLock();
    }
    const bytes = new Uint8Array(size);
    let offset = 0;
    for (const c of chunks) {
      bytes.set(c, offset);
      offset += c.length;
    }
    try {
      return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
    } catch {
      fail('invalid_input', 400);
    }
  }

  function engineFromRow(row: any): GameEngine {
    return GameEngine.restore(row.deck_json);
  }

  function deriveStatus(state: any): 'DECISION' | 'INTERACTION' | 'SETTLEMENT' {
    // 结算阶段仍可能出现待回应交互（纺织女郎 confirm / 迦凯尔 guessSuit），需优先判定为交互
    if (state.pending) return 'INTERACTION';
    if (state.phase === 'settled') return 'SETTLEMENT';
    return 'DECISION';
  }

  /** 驱动 AI 补位：自动关闭播报、应答 AI 交互、替 AI 出牌，直到等待真人或对局结束 */
  function advanceEngine(engine: GameEngine): void {
    let guard = 0;
    while (guard++ < 500) {
      const st = engine.getState();
      const pend = st.pending;
      if (pend) {
        if (pend.kind === 'announce') {
          engine.dismissAnnounce();
          continue;
        }
        const p = st.players.find((pp) => pp.id === pend.by);
        if (p && p.isAI) {
          engine.resolveInteraction(pend.by, decideAIInteractionAnswer(pend));
          continue;
        }
        break;
      }
      const aiIds = engine.pendingAIPlayers();
      if (aiIds.length > 0) {
        for (const id of aiIds) {
          const ps = engine.getState().players.find((pp) => pp.id === id);
          if (!ps || ps.status !== 'playing' || ps.hasChosen) continue;
          try {
            engine.chooseAction(id, ps.rod.cantStand ? 'hit' : (decideAIAction(ps.hand) as PlayerAction));
          } catch {
            /* ignore */
          }
        }
        continue;
      }
      break;
    }
  }

  function seriesFormatOf(row: any): SeriesFormat {
    return SERIES_FORMATS.includes(row.series_format) ? row.series_format : 'BO1';
  }

  function seriesOf(row: any): SeriesState {
    return (row.series_json as SeriesState) ?? emptySeries(seriesFormatOf(row));
  }

  /** 结算后计分累加 + 生成 patch。countSettle 仅在「本轮刚进入结算」时为 true，避免重复计分。 */
  function statePatch(row: any, engine: GameEngine, countSettle: boolean): Record<string, unknown> {
    const st = engine.getState();
    const status = deriveStatus(st);
    let series = seriesOf(row);
    if (countSettle && status === 'SETTLEMENT' && st.settlement) {
      const N = st.players.length;
      series = applyRound(
        series,
        scoreRound(st.settlement.map((s) => ({ playerId: s.playerId, score: s.score })), N),
      );
    }
    return {
      status,
      round: st.round,
      deck_json: engine.snapshot(),
      logs_json: st.log,
      series_json: series,
    };
  }

  function publicState(row: any, viewerId: string) {
    if (row.status === 'WAITING') {
      return {
        code: row.room_code,
        mode: row.mode,
        status: 'WAITING',
        viewerId,
        version: row.version,
        players: row.players_json,
        seriesFormat: seriesFormatOf(row),
        series: seriesOf(row),
        chat: row.chat_messages_json ?? [],
        game: null,
      };
    }
    const engine = engineFromRow(row);
    return {
      code: row.room_code,
      mode: row.mode,
      status: row.status,
      viewerId,
      version: row.version,
      players: row.players_json,
      seriesFormat: seriesFormatOf(row),
      series: seriesOf(row),
      chat: row.chat_messages_json ?? [],
      game: engine.getView(viewerId),
    };
  }

  /** 版本 CAS 事务：fn(row) 返回 { patch } 或 null（无变更）。冲突时重读重试。 */
  async function transact(roomCode: string, fn: (row: any) => { patch: Record<string, unknown> } | null): Promise<any> {
    for (let attempt = 0; attempt < 6; attempt++) {
      const found = rows(await db.from('game_rooms').select(COLS).eq('room_code', roomCode).limit(1));
      if (!found.length) fail('not_found', 404);
      const row = found[0];
      const result = fn(row);
      if (result === null) return row;
      const patch = { ...result.patch, version: row.version + 1, updated_at: new Date().toISOString() };
      const updated = rows(await db.from('game_rooms').update(patch).eq('room_code', roomCode).eq('version', row.version).select(COLS));
      if (updated.length) return updated[0];
    }
    fail('write_conflict', 409);
  }

  return async (ctx: { request: Request }) => {
    const request = ctx.request;
    const pathname = new URL(request.url).pathname;
    const match = pathname.match(/^\/(?:functions\/v1\/)?(?:app|app-d[0-9a-f]{32})(\/.*)?$/);
    if (!match) fail('not_found', 404);
    const path = match[1] || '/';

    if (path === '/api/health' && request.method === 'GET') return Response.json({ ok: true });

    if (path === '/api/room/create' && request.method === 'POST') {
      const body = await input(request);
      const nickname = sanitizeName(body?.nickname);
      const playerId = String(body?.playerId ?? '');
      const mode = String(body?.mode ?? '').toUpperCase();
      const seriesFormat: SeriesFormat = SERIES_FORMATS.includes(body?.seriesFormat) ? body?.seriesFormat : 'BO1';
      if (!ID_RE.test(playerId)) fail('invalid_player', 400);
      if (!MODES.includes(mode)) fail('invalid_mode', 400);
      const seat: Seat = { playerId, nickname, isAI: false, isHost: true };
      const roomCode = genCode();
      rows(
        await db.from('game_rooms').insert({
          room_code: roomCode,
          mode,
          status: 'WAITING',
          round: 0,
          version: 1,
          deck_json: null,
          players_json: [seat],
          logs_json: [],
          series_format: seriesFormat,
          series_json: emptySeries(seriesFormat),
          chat_messages_json: [],
          updated_at: new Date().toISOString(),
        }),
      );
      const row = {
        room_code: roomCode,
        mode,
        status: 'WAITING',
        round: 0,
        version: 1,
        deck_json: null,
        players_json: [seat],
        logs_json: [],
        series_format: seriesFormat,
        series_json: emptySeries(seriesFormat),
        chat_messages_json: [],
      };
      return Response.json({ roomCode, playerId, state: publicState(row, playerId) }, { status: 201 });
    }

    if (path === '/api/room/join' && request.method === 'POST') {
      const body = await input(request);
      const roomCode = String(body?.roomCode ?? '').trim().toUpperCase();
      const nickname = sanitizeName(body?.nickname);
      const playerId = String(body?.playerId ?? '');
      if (!roomCode || !ID_RE.test(playerId)) fail('invalid_input', 400);
      const row = await transact(roomCode, (r) => {
        const seats: Seat[] = r.players_json ?? [];
        const existing = seats.find((s) => s.playerId === playerId);
        if (existing) {
          if (existing.nickname !== nickname) {
            return { patch: { players_json: seats.map((s) => (s.playerId === playerId ? { ...s, nickname } : s)) } };
          }
          return null;
        }
        if (r.status !== 'WAITING') fail('game_started', 409);
        if (seats.length >= MAX_PLAYERS) fail('room_full', 409);
        const seat: Seat = { playerId, nickname, isAI: false, isHost: seats.length === 0 };
        return { patch: { players_json: [...seats, seat] } };
      });
      return Response.json({ roomCode, playerId, state: publicState(row, playerId) });
    }

    if (path === '/api/room/add-ai' && request.method === 'POST') {
      const body = await input(request);
      const roomCode = String(body?.roomCode ?? '').trim().toUpperCase();
      const playerId = String(body?.playerId ?? '');
      if (!roomCode || !ID_RE.test(playerId)) fail('invalid_input', 400);
      const row = await transact(roomCode, (r) => {
        const seats: Seat[] = r.players_json ?? [];
        const me = seats.find((s) => s.playerId === playerId);
        if (!me || !me.isHost) fail('not_host', 403);
        if (r.status !== 'WAITING') fail('not_waiting', 409);
        if (seats.length >= MAX_PLAYERS) fail('room_full', 409);
        const n = seats.filter((s) => s.isAI).length + 1;
        const seat: Seat = {
          playerId: `ai-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
          nickname: `AI · ${n}`,
          isAI: true,
          isHost: false,
        };
        return { patch: { players_json: [...seats, seat] } };
      });
      return Response.json({ roomCode, playerId, state: publicState(row, playerId) });
    }

    if (path === '/api/room/start' && request.method === 'POST') {
      const body = await input(request);
      const roomCode = String(body?.roomCode ?? '').trim().toUpperCase();
      const playerId = String(body?.playerId ?? '');
      if (!roomCode || !ID_RE.test(playerId)) fail('invalid_input', 400);
      const row = await transact(roomCode, (r) => {
        const seats: Seat[] = r.players_json ?? [];
        const me = seats.find((s) => s.playerId === playerId);
        if (!me || !me.isHost) fail('not_host', 403);
        if (r.status !== 'WAITING') fail('not_waiting', 409);
        if (seats.length < MIN_PLAYERS) fail('need_more_players', 409);
        const players = seats.map((s) => ({ id: s.playerId, name: s.nickname, isAI: s.isAI }));
        const rod = r.mode !== 'CLASSIC';
        const rodDeck = r.mode === 'RHODES_2' ? 2 : 1;
        const engine = new GameEngine(players, rod ? { rod: true, rodDeck } : {});
        advanceEngine(engine);
        return { patch: statePatch(r, engine, true) };
      });
      return Response.json({ roomCode, playerId, state: publicState(row, playerId) });
    }

    if (path === '/api/room/action' && request.method === 'POST') {
      const body = await input(request);
      const roomCode = String(body?.roomCode ?? '').trim().toUpperCase();
      const playerId = String(body?.playerId ?? '');
      const type = String(body?.type ?? '');
      if (!roomCode || !ID_RE.test(playerId)) fail('invalid_input', 400);
      const row = await transact(roomCode, (r) => {
        const seats: Seat[] = r.players_json ?? [];
        if (!seats.some((s) => s.playerId === playerId)) fail('not_in_room', 403);
        if (r.status === 'WAITING' || !r.deck_json) fail('not_started', 409);
        const engine = engineFromRow(r);
        if (type === 'HIT' || type === 'STAND') {
          try {
            engine.chooseAction(playerId, type.toLowerCase() as PlayerAction);
          } catch {
            // 无效/重复操作视为无操作，返回当前状态（幂等友好，避免 409 打断轮询）
            return null;
          }
        } else if (type === 'REVEAL_HOLE') {
          engine.revealHole(playerId);
        } else if (type === 'RESOLVE_SKILL') {
          const answer: InteractionAnswer = body?.answer;
          if (!answer || typeof answer !== 'object' || typeof answer.type !== 'string') fail('invalid_input', 400);
          engine.resolveInteraction(playerId, answer);
        } else if (type === 'ACTIVATE_CARD') {
          const cardId = String(body?.cardId ?? '');
          engine.activateCard(playerId, cardId);
        } else {
          fail('unknown_action', 400);
        }
        advanceEngine(engine);
        return { patch: statePatch(r, engine, r.status !== 'SETTLEMENT') };
      });
      return Response.json({ roomCode, playerId, state: publicState(row, playerId) });
    }

    if (path === '/api/room/next-round' && request.method === 'POST') {
      const body = await input(request);
      const roomCode = String(body?.roomCode ?? '').trim().toUpperCase();
      const playerId = String(body?.playerId ?? '');
      if (!roomCode || !ID_RE.test(playerId)) fail('invalid_input', 400);
      const row = await transact(roomCode, (r) => {
        const seats: Seat[] = r.players_json ?? [];
        const me = seats.find((s) => s.playerId === playerId);
        if (!me || !me.isHost) fail('not_host', 403);
        if (r.status !== 'SETTLEMENT') fail('not_settled', 409);
        const series = seriesOf(r);
        if (isSeriesDone(series)) fail('series_done', 409);
        const players = seats.map((s) => ({ id: s.playerId, name: s.nickname, isAI: s.isAI }));
        const rod = r.mode !== 'CLASSIC';
        const rodDeck = r.mode === 'RHODES_2' ? 2 : 1;
        const engine = new GameEngine(players, rod ? { rod: true, rodDeck } : {});
        advanceEngine(engine);
        return { patch: statePatch(r, engine, true) };
      });
      return Response.json({ roomCode, playerId, state: publicState(row, playerId) });
    }

    if (path === '/api/room/back-to-lobby' && request.method === 'POST') {
      const body = await input(request);
      const roomCode = String(body?.roomCode ?? '').trim().toUpperCase();
      const playerId = String(body?.playerId ?? '');
      if (!roomCode || !ID_RE.test(playerId)) fail('invalid_input', 400);
      const row = await transact(roomCode, (r) => {
        const seats: Seat[] = r.players_json ?? [];
        const me = seats.find((s) => s.playerId === playerId);
        if (!me || !me.isHost) fail('not_host', 403);
        if (r.status === 'WAITING') return null;
        return {
          patch: {
            status: 'WAITING',
            round: 0,
            deck_json: null,
            logs_json: [],
            series_json: emptySeries(seriesFormatOf(r)),
            chat_messages_json: [],
          },
        };
      });
      return Response.json({ roomCode, playerId, state: publicState(row, playerId) });
    }

    if (path === '/api/room/leave' && request.method === 'POST') {
      const body = await input(request);
      const roomCode = String(body?.roomCode ?? '').trim().toUpperCase();
      const playerId = String(body?.playerId ?? '');
      if (!roomCode || !ID_RE.test(playerId)) fail('invalid_input', 400);
      await transact(roomCode, (r) => {
        const seats: Seat[] = r.players_json ?? [];
        const idx = seats.findIndex((s) => s.playerId === playerId);
        if (idx === -1) return null;
        const wasHost = seats[idx].isHost;
        let next = seats.filter((s) => s.playerId !== playerId);
        if (wasHost && next.length > 0) {
          const firstHuman = next.find((s) => !s.isAI);
          next = next.map((s) => ({
            ...s,
            isHost: firstHuman ? s.playerId === firstHuman.playerId : s.isAI && next.findIndex((x) => !x.isAI) === -1 && next.indexOf(s) === 0,
          }));
        }
        let patch: Record<string, unknown> = { players_json: next };
        if (r.status !== 'WAITING' && r.deck_json) {
          try {
            const engine = engineFromRow(r);
            const st = engine.getState();
            const p = st.players.find((pp) => pp.id === playerId);
            if (p && p.status === 'playing' && !p.hasChosen && !st.pending) {
              engine.chooseAction(playerId, 'stand');
            }
            advanceEngine(engine);
            patch = { ...patch, ...statePatch(r, engine, r.status !== 'SETTLEMENT') };
          } catch {
            /* ignore */
          }
        }
        return { patch };
      });
      return Response.json({ ok: true });
    }

    if (path === '/api/room/chat' && request.method === 'POST') {
      const body = await input(request);
      const roomCode = String(body?.roomCode ?? '').trim().toUpperCase();
      const playerId = String(body?.playerId ?? '');
      const type: 'emoji' | 'text' = body?.type === 'emoji' ? 'emoji' : 'text';
      if (!roomCode || !ID_RE.test(playerId)) fail('invalid_input', 400);
      const content = sanitizeChat(body?.content, type);
      if (!content) fail('invalid_input', 400);
      const row = await transact(roomCode, (r) => {
        const seats: Seat[] = r.players_json ?? [];
        const me = seats.find((s) => s.playerId === playerId);
        if (!me) fail('not_in_room', 403);
        if (r.status === 'WAITING') fail('not_started', 409);
        const messages: ChatMessage[] = (r.chat_messages_json ?? []).slice(-(MAX_CHAT_MESSAGES - 1));
        messages.push({
          id: newChatId(),
          senderId: playerId,
          senderName: me.nickname,
          type,
          content,
          timestamp: Date.now(),
        });
        return { patch: { chat_messages_json: messages } };
      });
      return Response.json({ roomCode, playerId, state: publicState(row, playerId) });
    }

    if (path === '/api/room/state' && request.method === 'GET') {
      const url = new URL(request.url);
      const roomCode = String(url.searchParams.get('roomCode') ?? '').trim().toUpperCase();
      const playerId = String(url.searchParams.get('playerId') ?? '');
      if (!roomCode || !ID_RE.test(playerId)) fail('invalid_input', 400);
      const found = rows(await db.from('game_rooms').select(COLS).eq('room_code', roomCode).limit(1));
      if (!found.length) fail('not_found', 404);
      const row = found[0];
      const seats: Seat[] = row.players_json ?? [];
      if (!seats.some((s) => s.playerId === playerId)) fail('not_in_room', 403);
      return Response.json({ roomCode, playerId, state: publicState(row, playerId) });
    }

    fail('not_found', 404);
  };
}
