'use client';

import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '@/lib/utils';
import type { SceneOutline } from '@/lib/types/generation';

export function StepVisualizer({
  stepId,
  outlines,
  webSearchSources,
}: {
  stepId: string;
  outlines?: SceneOutline[] | null;
  webSearchSources?: Array<{ title: string; url: string }>;
}) {
  switch (stepId) {
    case 'pdf-analysis':
      return <ProfessorWritingVisualizer label="Reading your document..." color="cyan" />;
    case 'web-search':
      return <WebOrbitVisualizer sources={webSearchSources || []} />;
    case 'outline':
      return <OutlineTypewriterVisualizer outlines={outlines || []} />;
    case 'agent-generation':
      return <AgentAssembleVisualizer />;
    case 'slide-content':
      return <SlideBuilderVisualizer />;
    case 'actions':
      return <ProfessorWritingVisualizer label="Rehearsing the lecture..." color="violet" />;
    default:
      return null;
  }
}

// ─── Shared: floating particle field ────────────────────────────────────────
function Particles({ color = 'violet', count = 12 }: { color?: string; count?: number }) {
  const particles = Array.from({ length: count }, (_, i) => ({
    id: i,
    x: Math.random() * 200 - 100,
    y: Math.random() * 200 - 100,
    size: Math.random() * 3 + 1,
    delay: Math.random() * 2,
    duration: Math.random() * 3 + 2,
  }));

  const colorMap: Record<string, string> = {
    violet: 'bg-violet-400',
    cyan: 'bg-cyan-400',
    emerald: 'bg-emerald-400',
    amber: 'bg-amber-400',
    fuchsia: 'bg-fuchsia-400',
  };

  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      {particles.map((p) => (
        <motion.div
          key={p.id}
          className={cn('absolute rounded-full opacity-0', colorMap[color] ?? 'bg-violet-400')}
          style={{ width: p.size, height: p.size, left: `calc(50% + ${p.x}px)`, top: `calc(50% + ${p.y}px)` }}
          animate={{ opacity: [0, 0.7, 0], scale: [0.5, 1.2, 0.5], y: [0, -20, 0] }}
          transition={{ duration: p.duration, delay: p.delay, repeat: Infinity, ease: 'easeInOut' }}
        />
      ))}
    </div>
  );
}

// ─── 1. Professor writing on a glowing board ────────────────────────────────
function ProfessorWritingVisualizer({ label, color }: { label: string; color: string }) {
  const lines = [
    { w: '75%', delay: 0 },
    { w: '55%', delay: 0.3 },
    { w: '85%', delay: 0.6 },
    { w: '40%', delay: 0.9 },
    { w: '65%', delay: 1.2 },
  ];

  const colorMap: Record<string, { glow: string; line: string; cursor: string }> = {
    cyan: { glow: 'from-cyan-500/20 to-transparent', line: 'bg-cyan-400/70', cursor: 'bg-cyan-400' },
    violet: { glow: 'from-violet-500/20 to-transparent', line: 'bg-violet-400/70', cursor: 'bg-violet-400' },
  };
  const c = colorMap[color] ?? colorMap.violet;

  return (
    <div className="relative w-64 h-44 flex items-center justify-center">
      <Particles color={color} count={10} />

      {/* Board */}
      <div className="relative w-56 h-36 rounded-2xl border border-white/10 bg-white/[0.04] backdrop-blur-sm overflow-hidden shadow-2xl">
        {/* Glow sweep */}
        <motion.div
          className={cn('absolute inset-0 bg-gradient-to-r opacity-30', c.glow)}
          animate={{ x: ['-100%', '200%'] }}
          transition={{ duration: 3, repeat: Infinity, ease: 'linear', repeatDelay: 1 }}
        />

        <div className="p-4 space-y-3">
          {lines.map((line, i) => (
            <div key={i} className="flex items-center gap-2">
              <motion.div
                className={cn('h-1.5 rounded-full', c.line)}
                initial={{ width: 0 }}
                animate={{ width: line.w }}
                transition={{ duration: 0.8, delay: line.delay, ease: 'easeOut', repeat: Infinity, repeatDelay: 3 }}
              />
              {i === lines.length - 1 && (
                <motion.div
                  className={cn('w-0.5 h-3 rounded-full', c.cursor)}
                  animate={{ opacity: [1, 0, 1] }}
                  transition={{ duration: 0.7, repeat: Infinity }}
                />
              )}
            </div>
          ))}
        </div>

        {/* Corner dot */}
        <motion.div
          className={cn('absolute bottom-3 right-3 size-2 rounded-full', c.cursor)}
          animate={{ scale: [1, 1.5, 1], opacity: [0.5, 1, 0.5] }}
          transition={{ duration: 1.5, repeat: Infinity }}
        />
      </div>
    </div>
  );
}

// ─── 2. Web search: orbiting source nodes ───────────────────────────────────
function WebOrbitVisualizer({ sources }: { sources: Array<{ title: string; url: string }> }) {
  const orbitCount = 6;
  return (
    <div className="relative w-52 h-52 flex items-center justify-center">
      <Particles color="cyan" count={8} />

      {/* Center node */}
      <motion.div
        className="absolute size-10 rounded-full bg-gradient-to-br from-cyan-500 to-teal-600 shadow-[0_0_24px_rgba(6,182,212,0.5)] flex items-center justify-center z-10"
        animate={{ scale: [1, 1.08, 1] }}
        transition={{ duration: 2, repeat: Infinity }}
      >
        <svg className="size-5 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
          <circle cx="11" cy="11" r="8" /><path d="m21 21-4.35-4.35" />
        </svg>
      </motion.div>

      {/* Orbit ring */}
      <motion.div
        className="absolute size-36 rounded-full border border-cyan-500/20"
        animate={{ rotate: 360 }}
        transition={{ duration: 12, repeat: Infinity, ease: 'linear' }}
      />
      <motion.div
        className="absolute size-48 rounded-full border border-teal-500/10"
        animate={{ rotate: -360 }}
        transition={{ duration: 20, repeat: Infinity, ease: 'linear' }}
      />

      {/* Orbiting nodes */}
      {Array.from({ length: orbitCount }).map((_, i) => {
        const angle = (i / orbitCount) * 360;
        const radius = 68;
        const rad = (angle * Math.PI) / 180;
        const x = Math.cos(rad) * radius;
        const y = Math.sin(rad) * radius;
        const hasSource = sources[i];
        return (
          <motion.div
            key={i}
            className={cn(
              'absolute size-5 rounded-full border flex items-center justify-center text-[8px] font-bold',
              hasSource
                ? 'bg-cyan-500/20 border-cyan-400/50 text-cyan-300'
                : 'bg-white/5 border-white/10 text-white/20',
            )}
            style={{ left: `calc(50% + ${x}px - 10px)`, top: `calc(50% + ${y}px - 10px)` }}
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: i * 0.15, type: 'spring', stiffness: 300 }}
          >
            {hasSource ? '✓' : '·'}
          </motion.div>
        );
      })}

      {/* Source count */}
      {sources.length > 0 && (
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          className="absolute -top-1 -right-1 h-6 px-2 rounded-full bg-cyan-500 text-white text-[10px] font-bold flex items-center shadow-lg shadow-cyan-500/30"
        >
          {sources.length} found
        </motion.div>
      )}
    </div>
  );
}

// ─── 3. Outline typewriter ───────────────────────────────────────────────────
function OutlineTypewriterVisualizer({ outlines }: { outlines: SceneOutline[] }) {
  const [visibleCount, setVisibleCount] = useState(0);

  const lines: Array<{ text: string; indent: boolean }> = [];
  outlines.forEach((o, i) => {
    lines.push({ text: `${i + 1}. ${o.title}`, indent: false });
    o.keyPoints?.slice(0, 2).forEach((kp) => {
      lines.push({ text: `  • ${kp.length > 22 ? kp.slice(0, 22) + '…' : kp}`, indent: true });
    });
  });

  // Skeleton lines when no outlines yet
  const skeletonLines = [
    { w: '70%', indent: false },
    { w: '50%', indent: true },
    { w: '60%', indent: true },
    { w: '65%', indent: false },
    { w: '45%', indent: true },
  ];

  useEffect(() => {
    if (lines.length === 0) return;
    setVisibleCount(0);
    const timer = setInterval(() => {
      setVisibleCount((prev) => {
        if (prev >= lines.length) { clearInterval(timer); return prev; }
        return prev + 1;
      });
    }, 180);
    return () => clearInterval(timer);
  }, [outlines.length]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="relative w-56 h-48 flex items-center justify-center">
      <Particles color="violet" count={8} />

      <div className="w-full h-full rounded-2xl border border-white/10 bg-white/[0.04] backdrop-blur-sm overflow-hidden shadow-2xl p-4">
        {/* Header bar */}
        <div className="flex items-center gap-1.5 mb-3">
          <div className="size-2 rounded-full bg-red-400/60" />
          <div className="size-2 rounded-full bg-amber-400/60" />
          <div className="size-2 rounded-full bg-emerald-400/60" />
          <div className="flex-1 h-1.5 rounded-full bg-white/10 ml-2" />
        </div>

        <div className="space-y-1.5 font-mono text-[9px]">
          {lines.length === 0
            ? skeletonLines.map((s, i) => (
                <motion.div
                  key={i}
                  className={cn('h-1.5 rounded-full bg-white/15', s.indent && 'ml-3')}
                  style={{ width: s.w }}
                  animate={{ opacity: [0.3, 0.7, 0.3] }}
                  transition={{ duration: 1.4, repeat: Infinity, delay: i * 0.2 }}
                />
              ))
            : lines.slice(0, visibleCount).map((line, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.2 }}
                  className={cn(
                    'truncate leading-tight',
                    line.indent ? 'text-white/40 ml-3' : 'text-violet-300 font-semibold',
                  )}
                >
                  {line.text}
                </motion.div>
              ))}
          {/* Blinking cursor */}
          <motion.div
            className="inline-block w-0.5 h-3 bg-violet-400 rounded-full"
            animate={{ opacity: [1, 0, 1] }}
            transition={{ duration: 0.6, repeat: Infinity }}
          />
        </div>
      </div>
    </div>
  );
}

// ─── 4. Agent cards assembling ───────────────────────────────────────────────
function AgentAssembleVisualizer() {
  const cards = [
    { color: 'from-violet-500 to-purple-600', label: 'Prof', delay: 0 },
    { color: 'from-cyan-500 to-teal-600', label: 'Asst', delay: 0.2 },
    { color: 'from-fuchsia-500 to-pink-600', label: 'Peer', delay: 0.4 },
  ];

  return (
    <div className="relative w-52 h-44 flex items-center justify-center">
      <Particles color="fuchsia" count={12} />

      {/* Glow ring */}
      <motion.div
        className="absolute size-40 rounded-full border border-fuchsia-500/20"
        animate={{ rotate: 360, scale: [1, 1.05, 1] }}
        transition={{ rotate: { duration: 8, repeat: Infinity, ease: 'linear' }, scale: { duration: 3, repeat: Infinity } }}
      />

      <div className="flex items-end gap-3">
        {cards.map((card, i) => (
          <motion.div
            key={i}
            initial={{ y: 40, opacity: 0, rotateZ: (i - 1) * 8 }}
            animate={{ y: 0, opacity: 1, rotateZ: (i - 1) * 4 }}
            transition={{ delay: card.delay, type: 'spring', stiffness: 200, damping: 18 }}
            className={cn(
              'w-14 h-20 rounded-xl bg-gradient-to-br shadow-xl flex flex-col items-center justify-center gap-1',
              card.color,
            )}
          >
            <div className="size-7 rounded-full bg-white/20 flex items-center justify-center">
              <span className="text-white text-[10px] font-bold">{card.label[0]}</span>
            </div>
            <span className="text-white/80 text-[8px] font-semibold">{card.label}</span>
            <motion.div
              className="w-6 h-0.5 rounded-full bg-white/40"
              animate={{ scaleX: [0.5, 1, 0.5] }}
              transition={{ duration: 1.5, repeat: Infinity, delay: i * 0.3 }}
            />
          </motion.div>
        ))}
      </div>

      {/* Connecting lines */}
      <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 208 176">
        <motion.line x1="60" y1="88" x2="104" y2="88" stroke="rgba(217,70,239,0.3)" strokeWidth="1" strokeDasharray="4 3"
          animate={{ strokeDashoffset: [0, -14] }} transition={{ duration: 1, repeat: Infinity, ease: 'linear' }} />
        <motion.line x1="148" y1="88" x2="104" y2="88" stroke="rgba(217,70,239,0.3)" strokeWidth="1" strokeDasharray="4 3"
          animate={{ strokeDashoffset: [0, -14] }} transition={{ duration: 1, repeat: Infinity, ease: 'linear' }} />
      </svg>
    </div>
  );
}

// ─── 5. Slide builder: cards stacking with content ──────────────────────────
function SlideBuilderVisualizer() {
  const [activeSlide, setActiveSlide] = useState(0);
  const slides = [
    { accent: 'border-blue-500/40', bar: 'bg-blue-400', label: 'SLIDE', labelColor: 'text-blue-300' },
    { accent: 'border-violet-500/40', bar: 'bg-violet-400', label: 'QUIZ', labelColor: 'text-violet-300' },
    { accent: 'border-emerald-500/40', bar: 'bg-emerald-400', label: 'INTERACTIVE', labelColor: 'text-emerald-300' },
  ];

  useEffect(() => {
    const t = setInterval(() => setActiveSlide((p) => (p + 1) % slides.length), 2500);
    return () => clearInterval(t);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="relative w-56 h-48 flex items-center justify-center perspective-[600px]">
      <Particles color="amber" count={10} />

      <AnimatePresence mode="popLayout">
        <motion.div
          key={activeSlide}
          initial={{ rotateY: -25, x: 40, opacity: 0, scale: 0.9 }}
          animate={{ rotateY: 0, x: 0, opacity: 1, scale: 1 }}
          exit={{ rotateY: 25, x: -40, opacity: 0, scale: 0.9 }}
          transition={{ type: 'spring', stiffness: 120, damping: 18 }}
          className={cn(
            'w-48 h-32 rounded-2xl border bg-white/[0.05] backdrop-blur-sm shadow-2xl p-4 flex flex-col gap-2',
            slides[activeSlide].accent,
          )}
        >
          {/* Type badge */}
          <div className="flex items-center justify-between">
            <span className={cn('text-[9px] font-bold uppercase tracking-widest', slides[activeSlide].labelColor)}>
              {slides[activeSlide].label}
            </span>
            <motion.div
              className="size-1.5 rounded-full bg-emerald-400"
              animate={{ opacity: [0.4, 1, 0.4] }}
              transition={{ duration: 1, repeat: Infinity }}
            />
          </div>

          {/* Content lines */}
          <div className="space-y-1.5 flex-1">
            {[80, 60, 90, 50].map((w, i) => (
              <motion.div
                key={i}
                className={cn('h-1.5 rounded-full', slides[activeSlide].bar, 'opacity-40')}
                style={{ width: `${w}%` }}
                initial={{ width: 0 }}
                animate={{ width: `${w}%` }}
                transition={{ delay: i * 0.1, duration: 0.5 }}
              />
            ))}
          </div>

          {/* Bottom shimmer */}
          <motion.div
            className="absolute inset-0 rounded-2xl bg-gradient-to-r from-transparent via-white/5 to-transparent -skew-x-12"
            initial={{ left: '-150%' }}
            animate={{ left: '200%' }}
            transition={{ duration: 1.5, repeat: Infinity, repeatDelay: 1, ease: 'linear' }}
          />
        </motion.div>
      </AnimatePresence>

      {/* Slide counter dots */}
      <div className="absolute bottom-2 flex gap-1.5">
        {slides.map((_, i) => (
          <motion.div
            key={i}
            className="rounded-full bg-white/30"
            animate={{ width: i === activeSlide ? 16 : 6, opacity: i === activeSlide ? 1 : 0.3 }}
            style={{ height: 6 }}
            transition={{ duration: 0.3 }}
          />
        ))}
      </div>
    </div>
  );
}
