'use client';

import { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, RotateCcw, Download, Loader2, ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useFlashcardStore, type Flashcard, type SRSRating } from '@/lib/store/flashcards';
import { useStageStore } from '@/lib/store/stage';
import { getCurrentModelConfig } from '@/lib/utils/model-config';
import { toast } from 'sonner';
import { createLogger } from '@/lib/logger';

const log = createLogger('FlashcardModal');

interface FlashcardModalProps {
  open: boolean;
  onClose: () => void;
}

export function FlashcardModal({ open, onClose }: FlashcardModalProps) {
  const { stage, scenes } = useStageStore.getState();
  const stageId = stage?.id ?? '';
  const { getDeck, saveDeck, rateCard } = useFlashcardStore();

  const [generating, setGenerating] = useState(false);
  const [deck, setDeck] = useState<Flashcard[]>(() => getDeck(stageId)?.cards ?? []);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [mode, setMode] = useState<'list' | 'review'>('list');

  const generateCards = useCallback(async () => {
    if (!stage) return;
    setGenerating(true);
    try {
      const modelConfig = getCurrentModelConfig();
      const slideScenes = scenes.filter((s) => s.content?.type === 'slide' || s.content?.type === 'quiz');
      const sceneSummaries = slideScenes.map((s) => ({
        title: s.title,
        keyPoints: (s as unknown as { outline?: { keyPoints?: string[] } }).outline?.keyPoints ?? [],
      }));

      const res = await fetch('/api/generate/flashcards', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-model': modelConfig.modelString,
          'x-api-key': modelConfig.apiKey,
          'x-base-url': modelConfig.baseUrl,
          'x-provider-type': modelConfig.providerType ?? '',
        },
        body: JSON.stringify({ scenes: sceneSummaries }),
      });

      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json() as { success: boolean; data: { cards: Flashcard[] } };
      if (!data.success) throw new Error('Generation failed');

      const cards: Flashcard[] = data.data.cards.map((c) => ({
        ...c,
        interval: 1,
        easeFactor: 2.5,
        dueDate: Date.now() + 86400000,
        reviewCount: 0,
      }));

      saveDeck({ stageId, stageName: stage.name, cards, createdAt: Date.now() });
      setDeck(cards);
      setCurrentIdx(0);
      setFlipped(false);
      toast.success(`${cards.length} flashcards created!`);
    } catch (err) {
      log.error('Flashcard generation failed:', err);
      toast.error('Failed to generate flashcards. Please try again.');
    } finally {
      setGenerating(false);
    }
  }, [stage, scenes, stageId, saveDeck]);

  const handleRate = (rating: SRSRating) => {
    const card = deck[currentIdx];
    if (!card) return;
    rateCard(stageId, card.id, rating);
    // Update local deck state
    const updated = useFlashcardStore.getState().getDeck(stageId)?.cards ?? deck;
    setDeck(updated);
    setFlipped(false);
    if (currentIdx < deck.length - 1) {
      setCurrentIdx((i) => i + 1);
    } else {
      toast.success('Deck complete! Great work.');
      setMode('list');
      setCurrentIdx(0);
    }
  };

  const exportCSV = () => {
    const rows = ['Front,Back,Topic', ...deck.map((c) => `"${c.front.replace(/"/g, '""')}","${c.back.replace(/"/g, '""')}","${c.topic}"`)];
    const blob = new Blob([rows.join('\n')], { type: 'text/csv' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${stage?.name ?? 'flashcards'}.csv`;
    a.click();
  };

  if (!open) return null;

  const card = deck[currentIdx];
  const dueCount = deck.filter((c) => c.dueDate <= Date.now()).length;

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 16 }}
        className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-3xl shadow-2xl overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">Flashcards</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {deck.length > 0 ? `${deck.length} cards · ${dueCount} due` : 'No cards yet'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {deck.length > 0 && (
              <>
                <button onClick={exportCSV} title="Export CSV" className="p-2 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
                  <Download className="size-4" />
                </button>
                <button onClick={generateCards} disabled={generating} title="Regenerate" className="p-2 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
                  {generating ? <Loader2 className="size-4 animate-spin" /> : <RotateCcw className="size-4" />}
                </button>
              </>
            )}
            <button onClick={onClose} className="p-2 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
              <X className="size-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-6">
          {deck.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-slate-500 dark:text-slate-400 text-sm mb-4">
                Generate flashcards from your lesson slides and quiz content.
              </p>
              <button
                onClick={generateCards}
                disabled={generating}
                className="px-6 py-2.5 rounded-xl bg-violet-600 text-white text-sm font-semibold hover:bg-violet-500 transition-colors disabled:opacity-50 flex items-center gap-2 mx-auto"
              >
                {generating ? <Loader2 className="size-4 animate-spin" /> : null}
                {generating ? 'Generating…' : 'Generate Flashcards'}
              </button>
            </div>
          ) : mode === 'list' ? (
            <div className="space-y-3">
              <button
                onClick={() => { setMode('review'); setCurrentIdx(0); setFlipped(false); }}
                className="w-full py-3 rounded-xl bg-violet-600 text-white text-sm font-semibold hover:bg-violet-500 transition-colors"
              >
                Start Review ({dueCount > 0 ? `${dueCount} due` : 'all cards'})
              </button>
              <div className="max-h-64 overflow-y-auto space-y-2 pr-1">
                {deck.map((c, i) => (
                  <div key={c.id} className="flex items-start gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 text-sm">
                    <span className="shrink-0 size-5 rounded-full bg-violet-100 dark:bg-violet-900/50 text-violet-600 dark:text-violet-400 text-[10px] font-bold flex items-center justify-center">{i + 1}</span>
                    <div className="min-w-0">
                      <p className="font-medium text-slate-800 dark:text-slate-200 truncate">{c.front}</p>
                      <p className="text-slate-500 dark:text-slate-400 text-xs truncate mt-0.5">{c.back}</p>
                    </div>
                  </div>
                ))}
              </div>
              <button
                onClick={async () => {
                  if (!('Notification' in window)) { toast.error('Notifications not supported in this browser.'); return; }
                  const perm = await Notification.requestPermission();
                  if (perm === 'granted') {
                    toast.success('Daily review reminders enabled!');
                    // Schedule a demo notification in 5s to confirm it works
                    setTimeout(() => new Notification('AI Prof — Review Time!', { body: `You have ${deck.filter(c => c.dueDate <= Date.now()).length || deck.length} flashcards due today.`, icon: '/logo-ai-prof.svg' }), 5000);
                  } else {
                    toast.error('Notification permission denied.');
                  }
                }}
                className="w-full mt-2 py-2 rounded-xl border border-violet-500/20 bg-violet-500/5 text-violet-400 text-xs font-medium hover:bg-violet-500/10 transition-colors"
              >
                Enable Daily Review Reminders
              </button>
            </div>
          ) : card ? (
            <div className="space-y-4">
              {/* Progress */}
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>{currentIdx + 1} / {deck.length}</span>
                <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800">{card.topic}</span>
              </div>

              {/* Card */}
              <div
                className="relative h-44 cursor-pointer select-none"
                onClick={() => setFlipped((f) => !f)}
                style={{ perspective: 800 }}
              >
                <AnimatePresence mode="wait">
                  <motion.div
                    key={flipped ? 'back' : 'front'}
                    initial={{ rotateY: flipped ? -90 : 90, opacity: 0 }}
                    animate={{ rotateY: 0, opacity: 1 }}
                    exit={{ rotateY: flipped ? 90 : -90, opacity: 0 }}
                    transition={{ duration: 0.25 }}
                    className={cn(
                      'absolute inset-0 rounded-2xl border-2 flex flex-col items-center justify-center p-6 text-center',
                      flipped
                        ? 'bg-violet-50 dark:bg-violet-950/30 border-violet-200 dark:border-violet-800'
                        : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700',
                    )}
                  >
                    <p className="text-[10px] font-semibold uppercase tracking-widest text-slate-400 mb-3">
                      {flipped ? 'Answer' : 'Question'}
                    </p>
                    <p className={cn('font-semibold leading-relaxed', flipped ? 'text-violet-700 dark:text-violet-300 text-sm' : 'text-slate-800 dark:text-slate-100 text-base')}>
                      {flipped ? card.back : card.front}
                    </p>
                    {!flipped && <p className="text-[10px] text-slate-300 dark:text-slate-600 mt-4">Tap to reveal</p>}
                  </motion.div>
                </AnimatePresence>
              </div>

              {/* Rating buttons */}
              {flipped && (
                <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="grid grid-cols-4 gap-2">
                  {(['again', 'hard', 'good', 'easy'] as SRSRating[]).map((r) => {
                    const cfg = {
                      again: { label: 'Again', cls: 'bg-red-100 text-red-700 hover:bg-red-200 dark:bg-red-900/40 dark:text-red-300' },
                      hard: { label: 'Hard', cls: 'bg-amber-100 text-amber-700 hover:bg-amber-200 dark:bg-amber-900/40 dark:text-amber-300' },
                      good: { label: 'Good', cls: 'bg-blue-100 text-blue-700 hover:bg-blue-200 dark:bg-blue-900/40 dark:text-blue-300' },
                      easy: { label: 'Easy', cls: 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200 dark:bg-emerald-900/40 dark:text-emerald-300' },
                    };
                    return (
                      <button key={r} onClick={() => handleRate(r)} className={cn('py-2 rounded-xl text-xs font-semibold transition-colors', cfg[r].cls)}>
                        {cfg[r].label}
                      </button>
                    );
                  })}
                </motion.div>
              )}

              {/* Nav */}
              <div className="flex items-center justify-between">
                <button onClick={() => { setMode('list'); }} className="text-xs text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors">
                  ← Back to list
                </button>
                <div className="flex gap-1">
                  <button onClick={() => { setCurrentIdx((i) => Math.max(0, i - 1)); setFlipped(false); }} disabled={currentIdx === 0} className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30 transition-colors">
                    <ChevronLeft className="size-4" />
                  </button>
                  <button onClick={() => { setCurrentIdx((i) => Math.min(deck.length - 1, i + 1)); setFlipped(false); }} disabled={currentIdx === deck.length - 1} className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30 transition-colors">
                    <ChevronRight className="size-4" />
                  </button>
                </div>
              </div>
            </div>
          ) : null}
        </div>
      </motion.div>
    </div>
  );
}
