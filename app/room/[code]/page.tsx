'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'motion/react';
import {
  Users, Hand, Send, X, Wifi, WifiOff, Crown, MessageSquare,
  ArrowLeft, Loader2,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useRoomStore, type RoomParticipant } from '@/lib/store/room';
import { useUserProfileStore } from '@/lib/store/user-profile';
import { ThemeProvider } from '@/lib/hooks/use-theme';
import { nanoid } from 'nanoid';
import { toast } from 'sonner';

export default function RoomPage() {
  return (
    <ThemeProvider>
      <RoomContent />
    </ThemeProvider>
  );
}

type ConnectionStatus = 'connecting' | 'connected' | 'disconnected' | 'error';

function RoomContent() {
  const params = useParams();
  const router = useRouter();
  const code = (params?.code as string ?? '').toUpperCase();

  const nickname = useUserProfileStore((s) => s.nickname) || 'Student';
  const avatar = useUserProfileStore((s) => s.avatar) || '/avatars/curious.png';
  const participantId = useRef(nanoid(8));

  const {
    participants, chatMessages, raisedHands, currentSceneId,
    setRoom, setWs, addParticipant, removeParticipant, setParticipants,
    setCurrentScene, addChatMessage, addRaisedHand, removeRaisedHand,
    sendMessage, clearRoom,
  } = useRoomStore();

  const [status, setStatus] = useState<ConnectionStatus>('connecting');
  const [chatInput, setChatInput] = useState('');
  const [showChat, setShowChat] = useState(false);
  const chatBottomRef = useRef<HTMLDivElement>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const pingRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const connect = useCallback(() => {
    setStatus('connecting');
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const url = `${protocol}//${window.location.host}/api/room/${code}?participantId=${participantId.current}&nickname=${encodeURIComponent(nickname)}&avatar=${encodeURIComponent(avatar)}&isHost=false`;

    const ws = new WebSocket(url);
    wsRef.current = ws;
    setWs(ws);

    ws.onopen = () => {
      setStatus('connected');
      setRoom(code, false);
      // Keepalive ping every 25s
      pingRef.current = setInterval(() => {
        if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ type: 'ping' }));
      }, 25000);
    };

    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data as string) as { type: string; [key: string]: unknown };
        switch (msg.type) {
          case 'sync_state':
            setParticipants((msg.participants as RoomParticipant[]) ?? []);
            if (msg.sceneId) setCurrentScene(msg.sceneId as string);
            break;
          case 'join':
            addParticipant(msg.participant as RoomParticipant);
            toast(`${(msg.participant as RoomParticipant).nickname} joined`);
            break;
          case 'leave':
            removeParticipant(msg.participantId as string);
            break;
          case 'scene_change':
            setCurrentScene(msg.sceneId as string);
            toast.info(`Scene: ${msg.sceneTitle as string}`);
            break;
          case 'chat':
            addChatMessage({
              participantId: msg.participantId as string,
              nickname: msg.nickname as string,
              text: msg.text as string,
              timestamp: msg.timestamp as number,
            });
            break;
          case 'raise_hand':
            addRaisedHand(msg.participantId as string);
            toast(`${msg.nickname as string} raised their hand`);
            setTimeout(() => removeRaisedHand(msg.participantId as string), 10000);
            break;
        }
      } catch { /* ignore */ }
    };

    ws.onclose = () => {
      setStatus('disconnected');
      clearInterval(pingRef.current!);
    };

    ws.onerror = () => {
      setStatus('error');
    };
  }, [code, nickname, avatar, setRoom, setWs, setParticipants, setCurrentScene, addParticipant, removeParticipant, addChatMessage, addRaisedHand, removeRaisedHand]);

  useEffect(() => {
    connect();
    return () => {
      wsRef.current?.close();
      clearInterval(pingRef.current!);
      clearRoom();
    };
  }, [connect, clearRoom]);

  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  const sendChat = () => {
    if (!chatInput.trim()) return;
    sendMessage({ type: 'chat', nickname, text: chatInput.trim(), timestamp: Date.now() });
    addChatMessage({ participantId: participantId.current, nickname, text: chatInput.trim(), timestamp: Date.now() });
    setChatInput('');
  };

  const raiseHand = () => {
    sendMessage({ type: 'raise_hand', nickname });
    addRaisedHand(participantId.current);
    toast.success('Hand raised! The host will be notified.');
    setTimeout(() => removeRaisedHand(participantId.current), 10000);
  };

  const statusConfig = {
    connecting: { icon: <Loader2 className="size-3 animate-spin" />, label: 'Connecting…', color: 'text-amber-400' },
    connected: { icon: <Wifi className="size-3" />, label: 'Live', color: 'text-emerald-400' },
    disconnected: { icon: <WifiOff className="size-3" />, label: 'Disconnected', color: 'text-red-400' },
    error: { icon: <WifiOff className="size-3" />, label: 'Connection error', color: 'text-red-400' },
  };
  const sc = statusConfig[status];

  return (
    <div className="min-h-[100dvh] bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 text-white flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-3 bg-slate-950/80 backdrop-blur-xl border-b border-white/[0.06] sticky top-0 z-20">
        <div className="flex items-center gap-3">
          <button onClick={() => router.back()} className="p-1.5 rounded-lg text-white/40 hover:bg-white/8 hover:text-white transition-all">
            <ArrowLeft className="size-4" />
          </button>
          <div>
            <p className="text-sm font-bold">Room <span className="font-mono text-violet-400">{code}</span></p>
            <div className={cn('flex items-center gap-1 text-[10px] font-medium', sc.color)}>
              {sc.icon} {sc.label}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Raised hands indicator */}
          {raisedHands.length > 0 && (
            <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }}
              className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-500/20 border border-amber-500/30 text-amber-300 text-xs font-medium">
              <Hand className="size-3" /> {raisedHands.length}
            </motion.div>
          )}

          {/* Chat toggle */}
          <button onClick={() => setShowChat((v) => !v)}
            className={cn('relative p-2 rounded-lg transition-all', showChat ? 'bg-violet-600 text-white' : 'text-white/40 hover:bg-white/8 hover:text-white')}>
            <MessageSquare className="size-4" />
            {chatMessages.length > 0 && !showChat && (
              <span className="absolute -top-0.5 -right-0.5 size-2 rounded-full bg-violet-500" />
            )}
          </button>
        </div>
      </div>

      <div className="flex-1 flex overflow-hidden">
        {/* Main area */}
        <div className="flex-1 flex flex-col items-center justify-center p-6">
          {/* Current scene */}
          {currentSceneId ? (
            <div className="text-center mb-8">
              <p className="text-[10px] text-white/30 uppercase tracking-widest mb-1">Currently viewing</p>
              <p className="text-lg font-semibold text-white/80">{currentSceneId}</p>
            </div>
          ) : (
            <div className="text-center mb-8">
              <p className="text-white/30 text-sm">Waiting for host to start the lesson…</p>
            </div>
          )}

          {/* Participants grid */}
          <div className="w-full max-w-lg">
            <p className="text-[10px] text-white/30 uppercase tracking-widest mb-3 text-center">
              {participants.length} participant{participants.length !== 1 ? 's' : ''}
            </p>
            <div className="flex flex-wrap gap-3 justify-center">
              {participants.map((p) => (
                <motion.div key={p.id} initial={{ scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
                  className="flex flex-col items-center gap-1.5">
                  <div className="relative">
                    <div className={cn('size-12 rounded-full overflow-hidden ring-2', p.isHost ? 'ring-amber-400' : 'ring-white/20')}>
                      <img src={p.avatar} alt={p.nickname} className="size-full object-cover" />
                    </div>
                    {p.isHost && (
                      <div className="absolute -top-1 -right-1 size-4 rounded-full bg-amber-500 flex items-center justify-center">
                        <Crown className="size-2.5 text-white" />
                      </div>
                    )}
                    {raisedHands.includes(p.id) && (
                      <motion.div animate={{ y: [0, -4, 0] }} transition={{ duration: 0.5, repeat: Infinity }}
                        className="absolute -bottom-1 -right-1 size-5 rounded-full bg-amber-400 flex items-center justify-center text-xs">
                        ✋
                      </motion.div>
                    )}
                  </div>
                  <p className="text-[10px] text-white/60 max-w-[60px] truncate text-center">{p.nickname}</p>
                </motion.div>
              ))}
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex gap-3 mt-10">
            <button onClick={raiseHand}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl border border-amber-500/30 bg-amber-500/10 text-amber-300 hover:bg-amber-500/20 transition-all text-sm font-medium">
              <Hand className="size-4" /> Raise Hand
            </button>
            <button onClick={() => setShowChat((v) => !v)}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl border border-violet-500/30 bg-violet-500/10 text-violet-300 hover:bg-violet-500/20 transition-all text-sm font-medium">
              <MessageSquare className="size-4" /> Chat
            </button>
          </div>

          {status === 'disconnected' || status === 'error' ? (
            <button onClick={connect} className="mt-6 px-5 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-sm font-semibold transition-all">
              Reconnect
            </button>
          ) : null}
        </div>

        {/* Chat sidebar */}
        <AnimatePresence>
          {showChat && (
            <motion.div initial={{ width: 0, opacity: 0 }} animate={{ width: 300, opacity: 1 }} exit={{ width: 0, opacity: 0 }} transition={{ duration: 0.25 }}
              className="border-l border-white/[0.06] bg-slate-900/60 backdrop-blur-sm flex flex-col overflow-hidden">
              <div className="flex items-center justify-between px-4 py-3 border-b border-white/[0.06]">
                <p className="text-sm font-semibold">Room Chat</p>
                <button onClick={() => setShowChat(false)} className="p-1 rounded text-white/40 hover:text-white transition-colors">
                  <X className="size-3.5" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-3 space-y-2">
                {chatMessages.length === 0 && (
                  <p className="text-center text-white/25 text-xs py-8">No messages yet</p>
                )}
                {chatMessages.map((msg) => (
                  <div key={msg.id} className={cn('flex gap-2', msg.participantId === participantId.current && 'flex-row-reverse')}>
                    <div className={cn('max-w-[80%] rounded-2xl px-3 py-2 text-xs',
                      msg.participantId === participantId.current
                        ? 'bg-violet-600 text-white rounded-tr-sm'
                        : 'bg-white/8 text-white/80 rounded-tl-sm')}>
                      {msg.participantId !== participantId.current && (
                        <p className="text-[9px] text-white/40 mb-0.5 font-medium">{msg.nickname}</p>
                      )}
                      <p>{msg.text}</p>
                    </div>
                  </div>
                ))}
                <div ref={chatBottomRef} />
              </div>

              <div className="p-3 border-t border-white/[0.06] flex gap-2">
                <input
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendChat(); } }}
                  placeholder="Type a message…"
                  className="flex-1 bg-white/8 border border-white/10 rounded-xl px-3 py-2 text-xs text-white placeholder:text-white/25 focus:outline-none focus:border-violet-500/40"
                />
                <button onClick={sendChat} disabled={!chatInput.trim()}
                  className="p-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white disabled:opacity-30 transition-all">
                  <Send className="size-3.5" />
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
