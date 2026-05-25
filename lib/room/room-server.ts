/**
 * In-memory room registry for collaborative study sessions.
 * Runs server-side only — shared across WebSocket connections via module singleton.
 */

export interface ServerParticipant {
  id: string;
  nickname: string;
  avatar: string;
  isHost: boolean;
  ws: import('ws').WebSocket;
}

export interface ServerRoom {
  code: string;
  stageId: string;
  currentSceneId: string;
  participants: Map<string, ServerParticipant>;
  createdAt: number;
}

// Module-level singleton — persists across requests in the same Node.js process
const rooms = new Map<string, ServerRoom>();

export function getOrCreateRoom(code: string, stageId: string): ServerRoom {
  if (!rooms.has(code)) {
    rooms.set(code, {
      code,
      stageId,
      currentSceneId: '',
      participants: new Map(),
      createdAt: Date.now(),
    });
  }
  return rooms.get(code)!;
}

export function getRoom(code: string): ServerRoom | undefined {
  return rooms.get(code);
}

export function deleteRoom(code: string): void {
  rooms.delete(code);
}

export function broadcast(room: ServerRoom, message: object, excludeId?: string): void {
  const data = JSON.stringify(message);
  for (const [id, p] of room.participants) {
    if (id !== excludeId && p.ws.readyState === 1 /* OPEN */) {
      p.ws.send(data);
    }
  }
}

export function broadcastAll(room: ServerRoom, message: object): void {
  broadcast(room, message, undefined);
}

// Clean up stale rooms older than 4 hours
setInterval(() => {
  const cutoff = Date.now() - 4 * 60 * 60 * 1000;
  for (const [code, room] of rooms) {
    if (room.createdAt < cutoff && room.participants.size === 0) {
      rooms.delete(code);
    }
  }
}, 30 * 60 * 1000);
