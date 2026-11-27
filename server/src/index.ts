import express from 'express';
import { createServer } from 'http';
import { existsSync } from 'fs';
import { fileURLToPath } from 'url';
import path from 'path';
import { Server } from 'socket.io';
import { Room } from './room';

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: { origin: '*', methods: ['GET', 'POST'] },
});

app.get('/health', (_req, res) => res.json({ ok: true }));

// 若已构建前端，则同源托管静态产物（便于单域名部署）
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const clientDist = path.resolve(__dirname, '../../client/dist');
if (existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/socket.io')) return next();
    res.sendFile(path.join(clientDist, 'index.html'));
  });
}

const rooms = new Map<string, Room>();
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function genCode(): string {
  let code = '';
  for (let i = 0; i < 5; i++) code += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
  return code;
}

function sanitizeName(raw: unknown): string {
  const s = String(raw ?? '').trim().slice(0, 12);
  return s || '玩家';
}

io.on('connection', (socket) => {
  let currentCode: string | null = null;

  const leaveCurrent = () => {
    if (!currentCode) return;
    const room = rooms.get(currentCode);
    if (room) {
      const empty = room.removeHuman(socket.id);
      if (empty) {
        room.dispose();
        rooms.delete(currentCode);
      }
    }
    currentCode = null;
  };

  const roomOf = (): Room | null => (currentCode ? rooms.get(currentCode) ?? null : null);

  socket.on('createRoom', (payload: { name?: string }) => {
    leaveCurrent();
    let code = genCode();
    while (rooms.has(code)) code = genCode();
    const room = new Room(code, io);
    rooms.set(code, room);
    room.addHuman(socket, sanitizeName(payload?.name));
    currentCode = code;
    room.broadcast();
  });

  socket.on('joinRoom', (payload: { code?: string; name?: string }) => {
    const code = String(payload?.code ?? '').trim().toUpperCase();
    const room = rooms.get(code);
    if (!room) return socket.emit('error', '房间不存在');
    if (room.phase !== 'lobby') return socket.emit('error', '该房间已开始游戏，无法加入');
    if (!room.addHuman(socket, sanitizeName(payload?.name))) return socket.emit('error', '房间已满');
    leaveCurrent();
    currentCode = code;
    room.broadcast();
  });

  socket.on('addAI', () => {
    const room = roomOf();
    if (!room || !room.isHost(socket.id)) return;
    if (!room.addAI()) socket.emit('error', '无法添加 AI');
    room.broadcast();
  });

  socket.on('removeAI', () => {
    const room = roomOf();
    if (!room || !room.isHost(socket.id)) return;
    room.removeAI();
    room.broadcast();
  });

  socket.on('toggleReady', () => {
    const room = roomOf();
    if (!room) return;
    room.toggleReady(socket.id);
    room.broadcast();
  });

  socket.on('startGame', () => {
    const room = roomOf();
    if (!room || !room.isHost(socket.id)) return;
    if (!room.startGame()) socket.emit('error', '人数不足或尚未全员准备');
  });

  socket.on('backToLobby', () => {
    const room = roomOf();
    if (!room || !room.isHost(socket.id)) return;
    room.backToLobby();
  });

  socket.on('gameAction', (payload: { action?: string }) => {
    const room = roomOf();
    if (!room) return;
    if (payload?.action !== 'hit' && payload?.action !== 'stand') return;
    room.gameAction(socket.id, payload.action);
  });

  socket.on('leaveRoom', () => leaveCurrent());

  socket.on('disconnect', () => leaveCurrent());
});

const PORT = Number(process.env.PORT || 3001);
httpServer.listen(PORT, () => {
  console.log(`21点 联机服务端已启动：http://localhost:${PORT}`);
});
