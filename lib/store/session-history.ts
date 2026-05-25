/**
 * Session History Store
 * Tracks completed classroom sessions for the parent dashboard.
 * Persisted to localStorage.
 */
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface SessionRecord {
  id: string;
  stageId: string;
  stageName: string;
  topic: string;
  date: number;           // timestamp
  durationMs: number;
  quizScore: number;      // 0-100 percentage
  quizTotal: number;      // total questions attempted
  weakTopics: string[];   // topics where score < 60%
  difficultyLevel: 'easy' | 'standard' | 'advanced';
}

interface SessionHistoryState {
  sessions: SessionRecord[];
  recordSession: (record: Omit<SessionRecord, 'id'>) => void;
  clearHistory: () => void;
}

export const useSessionHistoryStore = create<SessionHistoryState>()(
  persist(
    (set) => ({
      sessions: [],
      recordSession: (record) =>
        set((s) => ({
          sessions: [
            { ...record, id: `sess_${Date.now()}` },
            ...s.sessions.slice(0, 49), // keep last 50
          ],
        })),
      clearHistory: () => set({ sessions: [] }),
    }),
    { name: 'session-history' },
  ),
);
