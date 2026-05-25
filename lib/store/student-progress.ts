/**
 * Student Progress Store
 *
 * Tracks running quiz scores across scenes to enable adaptive difficulty.
 * Persisted to localStorage so it survives page refreshes.
 */
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface SceneScore {
  sceneId: string;
  correct: number;
  total: number;
  pct: number; // 0-100
  timestamp: number;
}

interface StudentProgressState {
  scores: SceneScore[];
  /** Running average across all graded quizzes in this session */
  runningAvgPct: number;
  /** Difficulty level derived from running average */
  difficultyLevel: 'easy' | 'standard' | 'advanced';

  recordScore: (sceneId: string, correct: number, total: number) => void;
  clearProgress: () => void;
}

function computeDifficulty(avg: number): 'easy' | 'standard' | 'advanced' {
  if (avg < 50) return 'easy';
  if (avg >= 80) return 'advanced';
  return 'standard';
}

export const useStudentProgressStore = create<StudentProgressState>()(
  persist(
    (set, get) => ({
      scores: [],
      runningAvgPct: 0,
      difficultyLevel: 'standard',

      recordScore: (sceneId, correct, total) => {
        if (total === 0) return;
        const pct = Math.round((correct / total) * 100);
        const existing = get().scores.filter((s) => s.sceneId !== sceneId);
        const updated: SceneScore[] = [
          ...existing,
          { sceneId, correct, total, pct, timestamp: Date.now() },
        ];
        const avg = Math.round(updated.reduce((sum, s) => sum + s.pct, 0) / updated.length);
        set({
          scores: updated,
          runningAvgPct: avg,
          difficultyLevel: computeDifficulty(avg),
        });
      },

      clearProgress: () => set({ scores: [], runningAvgPct: 0, difficultyLevel: 'standard' }),
    }),
    { name: 'student-progress' },
  ),
);

/** Returns a human-readable directive for the LLM based on current difficulty */
export function getDifficultyDirective(level: 'easy' | 'standard' | 'advanced'): string {
  switch (level) {
    case 'easy':
      return 'The student is struggling (quiz score below 50%). Simplify explanations, use more analogies, reduce jargon, and add extra worked examples.';
    case 'advanced':
      return 'The student is excelling (quiz score above 80%). Increase depth, add challenge questions, include derivations, and introduce edge cases.';
    default:
      return '';
  }
}
