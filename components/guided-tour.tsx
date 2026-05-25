'use client';

import { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';

export type GuidedTourStep = {
  id: string;
  title: string;
  description: string;
};

type HighlightRect = {
  left: number;
  top: number;
  width: number;
  height: number;
};

type GuidedTourProps = {
  steps: GuidedTourStep[];
  storageKey: string;
  restartSignal?: number;
};

function getHighlightRect(stepId: string): HighlightRect | null {
  const element = document.querySelector<HTMLElement>(`[data-tour-id="${stepId}"]`);
  if (!element) return null;

  const rect = element.getBoundingClientRect();
  const padding = 8;
  return {
    left: Math.max(8, rect.left - padding),
    top: Math.max(8, rect.top - padding),
    width: rect.width + padding * 2,
    height: rect.height + padding * 2,
  };
}

export function GuidedTour({ steps, storageKey, restartSignal }: GuidedTourProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);
  const [highlightRect, setHighlightRect] = useState<HighlightRect | null>(null);

  const currentStep = steps[stepIndex];

  const progress = useMemo(() => {
    if (steps.length === 0) return 0;
    return ((stepIndex + 1) / steps.length) * 100;
  }, [stepIndex, steps.length]);

  useEffect(() => {
    if (steps.length === 0) return;
    try {
      const seen = localStorage.getItem(storageKey) === 'done';
      if (!seen) {
        setTimeout(() => {
          setStepIndex(0);
          setIsOpen(true);
        }, 450);
      }
    } catch {
      setTimeout(() => {
        setStepIndex(0);
        setIsOpen(true);
      }, 450);
    }
  }, [steps.length, storageKey]);

  useEffect(() => {
    if (restartSignal === undefined || steps.length === 0) return;
    setStepIndex(0);
    setIsOpen(true);
  }, [restartSignal, steps.length]);

  useEffect(() => {
    if (!isOpen || !currentStep) return;

    const target = document.querySelector<HTMLElement>(`[data-tour-id="${currentStep.id}"]`);
    target?.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'smooth' });

    const update = () => {
      setHighlightRect(getHighlightRect(currentStep.id));
    };

    update();
    const timer = setTimeout(update, 240);

    window.addEventListener('resize', update);
    window.addEventListener('scroll', update, true);

    return () => {
      clearTimeout(timer);
      window.removeEventListener('resize', update);
      window.removeEventListener('scroll', update, true);
    };
  }, [currentStep, isOpen]);

  const closeAndRemember = () => {
    try {
      localStorage.setItem(storageKey, 'done');
    } catch {
      // ignore persistence failures
    }
    setIsOpen(false);
  };

  const handleNext = () => {
    if (stepIndex >= steps.length - 1) {
      closeAndRemember();
      return;
    }
    setStepIndex((prev) => prev + 1);
  };

  if (!isOpen || !currentStep) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[120]"
      >
        <div className="absolute inset-0 bg-slate-950/60" />

        {highlightRect && (
          <motion.div
            key={currentStep.id}
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ type: 'spring', stiffness: 240, damping: 24 }}
            className="absolute rounded-xl border-2 border-cyan-300 shadow-[0_0_0_200vmax_rgba(2,6,23,0.62),0_0_32px_rgba(34,211,238,0.45)] pointer-events-none"
            style={{
              left: highlightRect.left,
              top: highlightRect.top,
              width: highlightRect.width,
              height: highlightRect.height,
            }}
          />
        )}

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 12 }}
          className="absolute bottom-6 left-1/2 -translate-x-1/2 w-[min(92vw,420px)] rounded-2xl border border-cyan-300/35 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl shadow-2xl p-4"
        >
          <div className="flex items-center justify-between gap-3 mb-1">
            <p className="text-xs font-semibold tracking-widest uppercase text-cyan-600 dark:text-cyan-300">
              Guided Tour
            </p>
            <p className="text-xs text-muted-foreground">
              {stepIndex + 1} / {steps.length}
            </p>
          </div>

          <h3 className="text-base font-semibold text-foreground">{currentStep.title}</h3>
          <p className="text-sm text-muted-foreground mt-1 leading-relaxed">{currentStep.description}</p>

          <div className="mt-3 h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-cyan-500 to-violet-500 transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>

          <div className="mt-4 flex items-center justify-between gap-2">
            <button
              onClick={closeAndRemember}
              className="h-8 px-3 rounded-lg text-xs font-medium border border-border text-muted-foreground hover:text-foreground hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              Skip tour
            </button>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setStepIndex((prev) => Math.max(0, prev - 1))}
                disabled={stepIndex === 0}
                className="h-8 px-3 rounded-lg text-xs font-medium border border-border text-foreground disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                Back
              </button>
              <button
                onClick={handleNext}
                className="h-8 px-3 rounded-lg text-xs font-semibold text-white bg-gradient-to-r from-violet-600 to-cyan-500 hover:from-violet-500 hover:to-cyan-400 transition-colors"
              >
                {stepIndex === steps.length - 1 ? 'Done' : 'Next'}
              </button>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
