import { io, type Socket } from 'socket.io-client';

/**
 * 联机服务端地址：
 * - 设置了 VITE_SERVER_URL 则使用它（跨域部署时）
 * - 未设置则回退同源（静态页与后端同域部署，或本地 vite 代理）
 */
const configured = (import.meta.env.VITE_SERVER_URL as string | undefined)?.trim();

export const SERVER_URL: string | undefined = configured || undefined;

export function connectSocket(): Socket {
  return io(SERVER_URL, {
    transports: ['websocket', 'polling'],
    reconnection: true,
  });
}
