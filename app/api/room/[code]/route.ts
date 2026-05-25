/**
 * Collaborative Room WebSocket API
 *
 * Upgrades HTTP to WebSocket for real-time room sync.
 * URL: /api/room/:code?stageId=...&participantId=...&nickname=...&avatar=...&isHost=true
 */
import { type NextRequest } from 'next/server';
import { getOrCreateRoom, broadcast, broadcastAll, deleteRoom } from '@/lib/room/room-server';
import { createLogger } from '@/lib/logger';

const log = createLogger('RoomWS');

export const dynamic = 'force-dynamic';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function GET(req: NextRequest, { params }: { params: any }) {
  const code = (await params).code as string;
  const { searchParams } = new URL(req.url);
  const stageId = searchParams.get('stageId') ?? '';
  const participantId = searchParams.get('participantId') ?? `p_${Date.now()}`;
  const nickname = searchParams.get('nickname') ?? 'Student';
  const avatar = searchParams.get('avatar') ?? '/avatars/curious.png';
  const isHost = searchParams.get('isHost') === 'true';

  // Check for WebSocket upgrade
  // @ts-expect-error — Next.js 16 exposes socket on the underlying IncomingMessage
  const socket = (req as unknown as { socket?: import('net').Socket }).socket;
  if (!socket) {
    return new Response('WebSocket upgrade required', { status: 426 });
  }

  try {
    const { WebSocketServer } = await import('ws');

    // Create a minimal HTTP server shim for ws to perform the upgrade
    const wss = new WebSocketServer({ noServer: true });

    // Perform the upgrade manually
    await new Promise<void>((resolve, reject) => {
      // @ts-expect-error — accessing raw Node.js request
      const rawReq = req as unknown as import('http').IncomingMessage;
      // @ts-expect-error — accessing raw socket
      const rawSocket = rawReq.socket as import('net').Socket;
      // @ts-expect-error — accessing raw head
      const head = Buffer.alloc(0);

      wss.handleUpgrade(rawReq, rawSocket, head, (ws) => {
        const room = getOrCreateRoom(code, stageId);

        const participant = { id: participantId, nickname, avatar, isHost, ws };
        room.participants.set(participantId, participant);

        log.info(`[Room ${code}] ${nickname} joined (${room.participants.size} total)`);

        // Send current state to the new participant
        ws.send(JSON.stringify({
          type: 'sync_state',
          sceneId: room.currentSceneId,
          participants: [...room.participants.values()].map((p) => ({
            id: p.id, nickname: p.nickname, avatar: p.avatar, isHost: p.isHost, joinedAt: Date.now(),
          })),
        }));

        // Notify others
        broadcast(room, {
          type: 'join',
          participant: { id: participantId, nickname, avatar, isHost, joinedAt: Date.now() },
        }, participantId);

        ws.on('message', (data) => {
          try {
            const msg = JSON.parse(data.toString()) as { type: string; [key: string]: unknown };

            if (msg.type === 'scene_change' && isHost) {
              room.currentSceneId = msg.sceneId as string;
              broadcastAll(room, msg);
            } else if (msg.type === 'chat' || msg.type === 'raise_hand' || msg.type === 'quiz_answer') {
              broadcastAll(room, { ...msg, participantId });
            } else if (msg.type === 'ping') {
              ws.send(JSON.stringify({ type: 'pong' }));
            }
          } catch (err) {
            log.error(`[Room ${code}] Message parse error:`, err);
          }
        });

        ws.on('close', () => {
          room.participants.delete(participantId);
          log.info(`[Room ${code}] ${nickname} left (${room.participants.size} remaining)`);

          broadcast(room, { type: 'leave', participantId }, participantId);

          if (room.participants.size === 0) {
            deleteRoom(code);
            log.info(`[Room ${code}] Deleted (empty)`);
          }
        });

        ws.on('error', (err) => {
          log.error(`[Room ${code}] WS error for ${nickname}:`, err);
        });

        resolve();
      });
    });

    // Return a response that keeps the connection alive (ws handles it)
    return new Response(null, { status: 101 });
  } catch (err) {
    log.error('WebSocket upgrade failed:', err);
    return new Response('WebSocket upgrade failed', { status: 500 });
  }
}
