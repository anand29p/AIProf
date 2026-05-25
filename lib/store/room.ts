/**
 * Collaborative Room Store
 * Manages real-time room state for collaborative study sessions.
 */
import { create } from 'zustand';

export interface RoomParticipant {
  id: string;
  nickname: string;
  avatar: string;
  joinedAt: number;
  isHost: boolean;
}

export type RoomMessage =
  | { type: 'join'; participant: RoomParticipant }
  | { type: 'leave'; participantId: string }
  | { type: 'scene_change'; sceneId: string; sceneTitle: string }
  | { type: 'quiz_answer'; participantId: string; questionId: string; answer: string | string[] }
  | { type: 'raise_hand'; participantId: string; nickname: string }
  | { type: 'chat'; participantId: string; nickname: string; text: string; timestamp: number }
  | { type: 'sync_state'; sceneId: string; participants: RoomParticipant[] };

interface RoomState {
  roomCode: string | null;
  isHost: boolean;
  participants: RoomParticipant[];
  currentSceneId: string | null;
  chatMessages: Array<{ id: string; participantId: string; nickname: string; text: string; timestamp: number }>;
  raisedHands: string[]; // participant IDs
  quizAnswers: Record<string, Record<string, string | string[]>>; // questionId -> participantId -> answer
  ws: WebSocket | null;

  setRoom: (code: string, isHost: boolean) => void;
  setWs: (ws: WebSocket | null) => void;
  addParticipant: (p: RoomParticipant) => void;
  removeParticipant: (id: string) => void;
  setParticipants: (ps: RoomParticipant[]) => void;
  setCurrentScene: (sceneId: string) => void;
  addChatMessage: (msg: { participantId: string; nickname: string; text: string; timestamp: number }) => void;
  addRaisedHand: (participantId: string) => void;
  removeRaisedHand: (participantId: string) => void;
  recordQuizAnswer: (questionId: string, participantId: string, answer: string | string[]) => void;
  clearRoom: () => void;
  sendMessage: (msg: Omit<RoomMessage, 'type'> & { type: string }) => void;
}

export const useRoomStore = create<RoomState>((set, get) => ({
  roomCode: null,
  isHost: false,
  participants: [],
  currentSceneId: null,
  chatMessages: [],
  raisedHands: [],
  quizAnswers: {},
  ws: null,

  setRoom: (code, isHost) => set({ roomCode: code, isHost }),
  setWs: (ws) => set({ ws }),
  addParticipant: (p) => set((s) => ({ participants: [...s.participants.filter((x) => x.id !== p.id), p] })),
  removeParticipant: (id) => set((s) => ({ participants: s.participants.filter((p) => p.id !== id) })),
  setParticipants: (ps) => set({ participants: ps }),
  setCurrentScene: (sceneId) => set({ currentSceneId: sceneId }),
  addChatMessage: (msg) => set((s) => ({
    chatMessages: [...s.chatMessages, { id: `msg_${Date.now()}`, ...msg }].slice(-100),
  })),
  addRaisedHand: (id) => set((s) => ({ raisedHands: [...new Set([...s.raisedHands, id])] })),
  removeRaisedHand: (id) => set((s) => ({ raisedHands: s.raisedHands.filter((x) => x !== id) })),
  recordQuizAnswer: (questionId, participantId, answer) => set((s) => ({
    quizAnswers: {
      ...s.quizAnswers,
      [questionId]: { ...(s.quizAnswers[questionId] ?? {}), [participantId]: answer },
    },
  })),
  clearRoom: () => set({
    roomCode: null, isHost: false, participants: [], currentSceneId: null,
    chatMessages: [], raisedHands: [], quizAnswers: {}, ws: null,
  }),
  sendMessage: (msg) => {
    const { ws } = get();
    if (ws?.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(msg));
    }
  },
}));

/** Generate a 6-character room code */
export function generateRoomCode(): string {
  return Math.random().toString(36).slice(2, 8).toUpperCase();
}
