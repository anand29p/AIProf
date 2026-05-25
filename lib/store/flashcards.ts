/**
 * Flashcard Store
 * Persists flashcard decks per classroom in localStorage.
 */
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type SRSRating = 'again' | 'hard' | 'good' | 'easy';

export interface Flashcard {
  id: string;
  front: string;
  back: string;
  topic: string;
  // SRS fields
  interval: number;    // days until next review
  easeFactor: number;  // SM-2 ease factor (default 2.5)
  dueDate: number;     // timestamp
  reviewCount: number;
}

export interface FlashcardDeck {
  stageId: string;
  stageName: string;
  cards: Flashcard[];
  createdAt: number;
}

interface FlashcardState {
  decks: FlashcardDeck[];
  saveDeck: (deck: FlashcardDeck) => void;
  getDeck: (stageId: string) => FlashcardDeck | undefined;
  rateCard: (stageId: string, cardId: string, rating: SRSRating) => void;
  deleteDeck: (stageId: string) => void;
}

/** SM-2 algorithm: returns new interval and ease factor */
function sm2(card: Flashcard, rating: SRSRating): { interval: number; easeFactor: number } {
  const q = rating === 'easy' ? 5 : rating === 'good' ? 4 : rating === 'hard' ? 2 : 0;
  let ef = card.easeFactor + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02));
  ef = Math.max(1.3, ef);

  let interval: number;
  if (q < 3) {
    interval = 1; // reset
  } else if (card.reviewCount === 0) {
    interval = 1;
  } else if (card.reviewCount === 1) {
    interval = 6;
  } else {
    interval = Math.round(card.interval * ef);
  }

  return { interval, easeFactor: ef };
}

export const useFlashcardStore = create<FlashcardState>()(
  persist(
    (set, get) => ({
      decks: [],

      saveDeck: (deck) => {
        const existing = get().decks.filter((d) => d.stageId !== deck.stageId);
        set({ decks: [...existing, deck] });
      },

      getDeck: (stageId) => get().decks.find((d) => d.stageId === stageId),

      rateCard: (stageId, cardId, rating) => {
        set((state) => ({
          decks: state.decks.map((deck) => {
            if (deck.stageId !== stageId) return deck;
            return {
              ...deck,
              cards: deck.cards.map((card) => {
                if (card.id !== cardId) return card;
                const { interval, easeFactor } = sm2(card, rating);
                return {
                  ...card,
                  interval,
                  easeFactor,
                  dueDate: Date.now() + interval * 86400000,
                  reviewCount: card.reviewCount + 1,
                };
              }),
            };
          }),
        }));
      },

      deleteDeck: (stageId) => {
        set((state) => ({ decks: state.decks.filter((d) => d.stageId !== stageId) }));
      },
    }),
    { name: 'flashcard-decks' },
  ),
);
