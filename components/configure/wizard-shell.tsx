'use client';

import { useRouter } from 'next/navigation';
import { motion } from 'motion/react';
import { ArrowLeft, ArrowRight, Settings } from 'lucide-react';
import { cn } from '@/lib/utils';

export const WIZARD_STEPS = [
  { label: 'Topic', href: '/' },
  { label: 'Assessment', href: '/configure/assessment' },
  { label: 'Mastery', href: '/configure/mastery' },
  { label: 'Reports', href: '/configure/reports' },
  { label: 'Study Circle', href: '/configure/circle' },
] as const;

interface WizardShellProps {
  step: number; // 0-indexed, matches WIZARD_STEPS
  title: string;
  subtitle: string;
  children: React.ReactNode;
  onNext?: () => void;
  nextLabel?: string;
  nextDisabled?: boolean;
  onSettingsOpen?: () => void;
}

export function WizardShell({
  step,
  title,
  subtitle,
  children,
  onNext,
  nextLabel,
  nextDisabled,
  onSettingsOpen,
}: WizardShellProps) {
  const router = useRouter();
  const isLast = step === WIZARD_STEPS.length - 1;
  const prevHref = step > 0 ? WIZARD_STEPS[step - 1].href : null;

  return (
    <div className="min-h-[100dvh] flex flex-col">
      {/* Top bar */}
      <div className="fixed top-0 inset-x-0 z-50 flex items-center justify-between px-5 py-3 bg-slate-950/80 backdrop-blur-xl border-b border-white/[0.06]">
        {/* Logo + back */}
        <div className="flex items-center gap-3">
          {prevHref && (
            <button
              onClick={() => router.push(prevHref)}
              className="p-1.5 rounded-lg text-white/40 hover:text-white hover:bg-white/8 transition-all"
            >
              <ArrowLeft className="size-4" />
            </button>
          )}
          <img src="/logo-ai-prof.svg" alt="AI Prof" className="h-7 drop-shadow-[0_0_12px_rgba(139,92,246,0.4)]" />
          <span className="text-[13px] font-semibold text-white/60 hidden sm:block">AI Prof</span>
        </div>

        {/* Step pills */}
        <div className="flex items-center gap-1.5">
          {WIZARD_STEPS.map((s, i) => (
            <button
              key={s.href}
              onClick={() => i < step && router.push(s.href)}
              className={cn(
                'h-1.5 rounded-full transition-all duration-300',
                i === step
                  ? 'w-6 bg-violet-500'
                  : i < step
                    ? 'w-3 bg-violet-500/50 cursor-pointer hover:bg-violet-400/70'
                    : 'w-3 bg-white/15 cursor-default',
              )}
              aria-label={s.label}
            />
          ))}
        </div>

        {/* Settings */}
        {onSettingsOpen && (
          <button
            onClick={onSettingsOpen}
            className="p-2 rounded-full text-white/40 hover:bg-white/8 hover:text-white transition-all group"
          >
            <Settings className="size-4 group-hover:rotate-90 transition-transform duration-500" />
          </button>
        )}
      </div>

      {/* Content */}
      <main className="flex-1 flex flex-col items-center justify-center px-4 pt-20 pb-28">
        <motion.div
          key={step}
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: 'easeOut' }}
          className="w-full max-w-2xl"
        >
          {/* Step label */}
          <p className="text-[11px] font-semibold text-violet-400 uppercase tracking-widest mb-2">
            Step {step + 1} of {WIZARD_STEPS.length} — {WIZARD_STEPS[step].label}
          </p>
          <h1 className="text-2xl md:text-3xl font-extrabold text-white mb-1">{title}</h1>
          <p className="text-sm text-white/40 mb-8">{subtitle}</p>

          {children}
        </motion.div>
      </main>

      {/* Bottom nav */}
      <div className="fixed bottom-0 inset-x-0 z-50 flex items-center justify-between px-5 py-4 bg-slate-950/80 backdrop-blur-xl border-t border-white/[0.06]">
        <div className="text-[12px] text-white/30">
          {step + 1} / {WIZARD_STEPS.length}
        </div>
        <button
          onClick={onNext}
          disabled={nextDisabled}
          className={cn(
            'flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200',
            nextDisabled
              ? 'bg-white/5 text-white/20 cursor-not-allowed'
              : isLast
                ? 'bg-gradient-to-r from-violet-600 to-cyan-500 text-white shadow-[0_0_24px_rgba(139,92,246,0.4)] hover:shadow-[0_0_32px_rgba(139,92,246,0.6)] hover:scale-[1.02]'
                : 'bg-violet-600 text-white hover:bg-violet-500 hover:scale-[1.02]',
          )}
        >
          {nextLabel ?? (isLast ? 'Enter Classroom' : 'Next')}
          <ArrowRight className="size-4" />
        </button>
      </div>
    </div>
  );
}
