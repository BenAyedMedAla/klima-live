import { io, type Socket } from 'socket.io-client';
import type { ClientToServerEvents, ServerToClientEvents } from '@shared/types';

export type KlimaSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

// Même origine : en dev Vite proxifie /socket.io vers le serveur.
export const socket: KlimaSocket = io({
  reconnection: true,
  reconnectionDelay: 500,
  reconnectionDelayMax: 3000,
});

export function emitAck<T>(fn: (ack: (res: T) => void) => void, timeoutMs = 6000): Promise<T> {
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error('timeout')), timeoutMs);
    fn((res) => {
      clearTimeout(t);
      resolve(res);
    });
  });
}
