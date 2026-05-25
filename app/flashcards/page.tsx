'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowLeft, Layers, Trash2, Play, Download, RotateCcw } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useFlashcardStore, type Flashcard, type SRSRating } from '@/lib/store/flashcards';
import { ThemeProvider } from '@/lib/hooks/use-theme';

export default function FlashcardsPage() {
  return (
    <ThemeProvider>
      <FlashcardsContent />
    </ThemeProvider>
  );
}

function FlashcardsContent() {
  const router = useRouter();
  const { decks, deleteDeck, rateCard } = useFlashcardStore();
  const [activeDeck, setActiveDeck] = useState<string | null>(null);
  const [cardIdx, setCardIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);

  const deck = decks.find((d) => d.stageId === activeDeck);
  const dueCards = deck?.cards.filter((c) => c.dueDate <= Date.now()) ?? [];
  const reviewCards = dueCards.length > 0 ? dueCards : deck?.cards ?? [];
  const card = reviewCards[cardIdx];

  const handleRate = (rating: SRSRating) => {
    if (!activeDeck || !card) return;
    rateCard(activeDeck, card.id, rating);
    setFlipped(false);
    if (cardIdx < reviewCards.length - 1) {
      setCardIdx((i) => i + 1);
    } else {
      setCardIdx(0);
      setActiveDeck(null);
    }
  };

  const exportCSV = (d: typeof deck) => {
    if (!d) return;
    const rows = ['Front,Back,Topic', ...d.cards.map((c) => `"${c.front.replace(/"/g, '""')}","${c.back.replace(/"/g, '""')}","${c.topic}"`)];
    const blob = new Blob([rows.join('\n')], { type: 'text/csv' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${d.stageName}.csv`;
    a.click();
  };

  return (
    <div className="min-h-[100dvh] bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 text-white">
      {/* Header */}
      <div className="sticky top-0 z-10 flex items-center gap-3 px-6 py-4 bg-slate-950/80 backdrop-blur-xl border-b border-white/[0.06]">
        <button onClick={() => activeDeck ? setActiveDeck(null) : router.back()}
          className="p-2 rounded-lg text-white/50 hover:bg-white/8 hover:text-white transition-all">
          <ArrowLeft className="size-4" />
        </button>
        <div className="flex items-center gap-2">
          <Layers className="size-4 text-violet-400" />
          <h1 className="text-base font-bold">{activeDeck && deck ? deck.stageName : 'My Flashcards'}</h1>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 py-8">
        <AnimatePresence mode="wait">
          {!activeDeck ? (
            /* ── Deck list ── */
            <motion.div key="list" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -16 }}>
              {decks.length === 0 ? (
                <div className="text-center py-20">
                  <Layers className="size-12 text-white/20 mx-auto mb-4" />
                  <p className="text-white/40 text-sm">No flashcard decks yet.</p>
                  <p className="text-white/25 text-xs mt-1">Open a classroom and click Export → Flashcards.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {decks.map((d) => {
                    const due = d.cards.filter((c) => c.dueDate <= Date.now()).length;
                    return (
                      <motion.div key={d.stageId} whileHover={{ y: -1 }}
                        className="rounded-2xl border border-white/[0.08] bg-white/[0.04] p-4 flex items-center gap-4">
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-white/90 truncate">{d.stageName}</p>
                          <p className="text-xs text-white/40 mt-0.5">
                            {d.cards.length} cards · {due > 0 ? <span className="text-amber-400">{due} due</span> : 'all reviewed'}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button onClick={() => exportCSV(d)} title="Export CSV"
                            className="p-2 rounded-lg text-white/40 hover:bg-white/8 hover:text-white transition-all">
                            <Download className="size-3.5" />
                          </button>
                          <button onClick={() => deleteDeck(d.stageId)} title="Delete deck"
                            className="p-2 rounded-lg text-white/40 hover:bg-red-500/20 hover:text-red-400 transition-all">
                            <Trash2 className="size-3.5" />
                          </button>
                          <button onClick={() => { setActiveDeck(d.stageId); setCardIdx(0); setFlipped(false); }}
                            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold transition-all">
                            <Play className="size-3" />
                            Review
                          </button>
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              )}
            </motion.div>
          ) : (
            /* ── Review mode ── */
            <motion.div key="review" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -16 }} className="space-y-6">
              {/* Progress bar */}
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs text-white/40">
                  <span>{cardIdx + 1} / {reviewCards.length}</span>
                  <span>{dueCards.length > 0 ? `${dueCards.length} due` : 'Full review'}</span>
                </div>
                <div className="h-1 rounded-full bg-white/10 overflow-hidden">
                  <motion.div className="h-full rounded-full bg-violet-500"
                    animate={{ width: `${((cardIdx + 1) / reviewCards.length) * 100}%` }}
                    transition={{ duration: 0.3 }} />
                </div>
              </div>

              {/* Card */}
              {card && (
                <div className="relative h-56 cursor-pointer" onClick={() => setFlipped((f) => !f)} style={{ perspective: 900 }}>
                  <AnimatePresence mode="wait">
                    <motion.div key={flipped ? 'back' : 'front'}
                      initial={{ rotateY: flipped ? -90 : 90, opacity: 0 }}
                      animate={{ rotateY: 0, opacity: 1 }}
                      exit={{ rotateY: flipped ? 90 : -90, opacity: 0 }}
                      transition={{ duration: 0.22 }}
                      className={cn('absolute inset-0 rounded-3xl border-2 flex flex-col items-center justify-center p-8 text-center',
                        flipped ? 'bg-violet-600/15 border-violet-500/40' : 'bg-white/[0.05] border-white/10')}>
                      <p className="text-[10px] font-bold uppercase tracking-widest text-white/30 mb-4">
                        {flipped ? 'Answer' : 'Question'}
                      </p>
                      <p className={cn('font-semibold leading-relaxed', flipped ? 'text-violet-200 text-base' : 'text-white text-lg')}>
                        {flipped ? card.back : card.front}
                      </p>
                      {!flipped && <p className="text-[10px] text-white/20 mt-6">Tap to reveal answer</p>}
                    </motion.div>
                  </AnimatePresence>
                </div>
              )}

              {/* Rating */}
              {flipped && card && (
                <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="grid grid-cols-4 gap-2">
                  {(['again', 'hard', 'good', 'easy'] as SRSRating[]).map((r) => {
                    const cfg = {
                      again: { label: 'Again', cls: 'bg-red-500/15 border-red-500/30 text-red-300 hover:bg-red-500/25' },
                      hard: { label: 'Hard', cls: 'bg-amber-500/15 border-amber-500/30 text-amber-300 hover:bg-amber-500/25' },
                      good: { label: 'Good', cls: 'bg-blue-500/15 border-blue-500/30 text-blue-300 hover:bg-blue-500/25' },
                      easy: { label: 'Easy', cls: 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300 hover:bg-emerald-500/25' },
                    };
                    return (
                      <button key={r} onClick={() => handleRate(r)}
                        className={cn('py-3 rounded-2xl border text-sm font-semibold transition-all', cfg[r].cls)}>
                        {cfg[r].label}
                      </button>
                    );
                  })}
                </motion.div>
              )}

              {/* Topic badge */}
              {card && (
                <p className="text-center text-xs text-white/25">{card.topic}</p>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
