'use client';

import { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Users, Copy, Check, X, QrCode } from 'lucide-react';
import { cn } from '@/lib/utils';
import { generateRoomCode, useRoomStore } from '@/lib/store/room';
import { useStageStore } from '@/lib/store/stage';
import { useUserProfileStore } from '@/lib/store/user-profile';
import { nanoid } from 'nanoid';
import { toast } from 'sonner';

export function ShareRoomButton() {
  const [open, setOpen] = useState(false);
  const [roomCode, setRoomCode] = useState('');
  const [copied, setCopied] = useState(false);
  const [wsConnected, setWsConnected] = useState(false);

  const stageId = useStageStore((s) => s.stage?.id ?? '');
  const nickname = useUserProfileStore((s) => s.nickname) || 'Host';
  const avatar = useUserProfileStore((s) => s.avatar) || '/avatars/teacher.png';
  const { setRoom, setWs, addParticipant, removeParticipant, setParticipants,
    setCurrentScene, addChatMessage, addRaisedHand, sendMessage, clearRoom } = useRoomStore();

  const hostParticipantId = `host_${nanoid(6)}`;

  const startRoom = useCallback(() => {
    const code = generateRoomCode();
    setRoomCode(code);

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const url = `${protocol}//${window.location.host}/api/room/${code}?stageId=${stageId}&participantId=${hostParticipantId}&nickname=${encodeURIComponent(nickname)}&avatar=${encodeURIComponent(avatar)}&isHost=true`;

    const ws = new WebSocket(url);
    setWs(ws);

    ws.onopen = () => {
      setWsConnected(true);
      setRoom(code, true);
      toast.success(`Room ${code} is live!`);
    };

    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data as string) as { type: string; [key: string]: unknown };
        if (msg.type === 'join') addParticipant(msg.participant as Parameters<typeof addParticipant>[0]);
        if (msg.type === 'leave') removeParticipant(msg.participantId as string);
        if (msg.type === 'sync_state') setParticipants((msg.participants as Parameters<typeof setParticipants>[0]) ?? []);
        if (msg.type === 'chat') addChatMessage({ participantId: msg.participantId as string, nickname: msg.nickname as string, text: msg.text as string, timestamp: msg.timestamp as number });
        if (msg.type === 'raise_hand') { addRaisedHand(msg.participantId as string); toast(`${msg.nickname as string} raised their hand`); }
      } catch { /* ignore */ }
    };

    ws.onclose = () => { setWsConnected(false); };
  }, [stageId, nickname, avatar, hostParticipantId, setRoom, setWs, addParticipant, removeParticipant, setParticipants, addChatMessage, addRaisedHand]);

  const participants = useRoomStore((s) => s.participants);

  const joinUrl = typeof window !== 'undefined' && roomCode
    ? `${window.location.origin}/room/${roomCode}`
    : '';

  const copyLink = () => {
    navigator.clipboard.writeText(joinUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    toast.success('Room link copied!');
  };

  const closeRoom = () => {
    clearRoom();
    setRoomCode('');
    setWsConnected(false);
    setOpen(false);
  };

  return (
    <div className="relative">
      <button
        onClick={() => { setOpen((v) => !v); if (!roomCode) startRoom(); }}
        className={cn(
          'flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-all border',
          wsConnected
            ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300 hover:bg-emerald-500/25'
            : 'bg-white/8 border-white/15 text-white/60 hover:bg-white/15 hover:text-white',
        )}
      >
        <Users className="size-3.5" />
        {wsConnected ? `${participants.length + 1} in room` : 'Share Room'}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.97 }}
            transition={{ duration: 0.18 }}
            className="absolute top-full mt-2 right-0 w-72 rounded-2xl border border-white/10 bg-slate-900/95 backdrop-blur-xl shadow-2xl shadow-black/40 p-4 z-50"
          >
            <div className="flex items-center justify-between mb-3">
              <p className="text-sm font-bold text-white">Study Room</p>
              <button onClick={closeRoom} className="p-1 rounded text-white/40 hover:text-white transition-colors">
                <X className="size-3.5" />
              </button>
            </div>

            {/* Room code */}
            <div className="rounded-xl border border-white/10 bg-white/5 p-3 mb-3 text-center">
              <p className="text-[10px] text-white/40 uppercase tracking-widest mb-1">Room Code</p>
              <p className="text-3xl font-black font-mono text-violet-300 tracking-widest">{roomCode}</p>
              <div className={cn('flex items-center justify-center gap-1 mt-1 text-[10px]', wsConnected ? 'text-emerald-400' : 'text-amber-400')}>
                <span className={cn('size-1.5 rounded-full', wsConnected ? 'bg-emerald-400' : 'bg-amber-400')} />
                {wsConnected ? 'Live' : 'Connecting…'}
              </div>
            </div>

            {/* Join link */}
            <div className="flex gap-2 mb-3">
              <input readOnly value={joinUrl} className="flex-1 bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-xs text-white/60 focus:outline-none" />
              <button onClick={copyLink} className={cn('p-2 rounded-xl border transition-all', copied ? 'bg-emerald-500/20 border-emerald-500/30 text-emerald-300' : 'bg-white/8 border-white/10 text-white/50 hover:text-white')}>
                {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
              </button>
            </div>

            {/* Participants */}
            <div>
              <p className="text-[10px] text-white/35 uppercase tracking-widest mb-2">
                Participants ({participants.length + 1})
              </p>
              <div className="flex flex-wrap gap-2">
                {/* Host */}
                <div className="flex items-center gap-1.5 px-2 py-1 rounded-full bg-amber-500/15 border border-amber-500/25">
                  <img src={avatar} alt="" className="size-4 rounded-full" />
                  <span className="text-[10px] text-amber-300 font-medium">{nickname} (you)</span>
                </div>
                {participants.map((p) => (
                  <div key={p.id} className="flex items-center gap-1.5 px-2 py-1 rounded-full bg-white/8 border border-white/10">
                    <img src={p.avatar} alt="" className="size-4 rounded-full" />
                    <span className="text-[10px] text-white/60">{p.nickname}</span>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
