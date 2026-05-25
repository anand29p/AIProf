'use client';

import { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'motion/react';
import { cn } from '@/lib/utils';
import { WizardShell, WIZARD_STEPS } from '@/components/configure/wizard-shell';
import { loadForm, defaultForm } from '@/lib/store/configure-form';
import { SettingsDialog } from '@/components/settings';

function getMasteryScore(form) {
  let score = 24;
  if (form.examPreset !== 'none') score += 22;
  if (form.includeMcq) score += 16;
  if (form.includeCheatsheet) score += 12;
  if (form.allowLiveQuestions) score += 10;
  if (form.includeMiniDebate) score += 8;
  if (form.includeTimedViva) score += 8;
  if (form.includeSpotError) score += 6;
  if (form.includeParentReport) score += 4;
  if (form.includeStudyCircle) score += 8;
  if (form.interactiveMode) score += 8;
  if (form.webSearch) score += 4;
  if (form.teachingMode === 'drill') score += 6;
  if (form.teachingMode === 'revision-sprint') score += 7;
  const weakCount = form.examFocus.split(/[;,\n]/).map((t) => t.trim()).filter(Boolean).length;
  if (weakCount > 0) score += Math.min(18, weakCount * 6);
  return Math.min(100, score);
}

export default function MasteryPage() {
  const router = useRouter();
  const [form, setForm] = useState(defaultForm);
  const [settingsOpen, setSettingsOpen] = useState(false);

  useEffect(() => { setForm(loadForm()); }, []);

  const masteryPreview = useMemo(() => getMasteryScore(form), [form]);
  const masteryLevel = masteryPreview >= 85 ? 'Advanced' : masteryPreview >= 70 ? 'Strong' : masteryPreview >= 55 ? 'Developing' : 'Foundational';
  const weakCount = form.examFocus.split(/[;,\n]/).map((t) => t.trim()).filter(Boolean).length;
  const readinessMomentum = weakCount >= 3 && (form.includeTimedViva || form.includeSpotError) ? 'High Momentum' : weakCount >= 1 ? 'Building' : 'Baseline';

  const breakdown = [
    { label: 'Exam Preset', value: form.examPreset !== 'none' ? `+22 (${form.examPreset.toUpperCase()})` : 'Not set', active: form.examPreset !== 'none' },
    { label: 'MCQ Checks', value: form.includeMcq ? '+16' : 'Off', active: form.includeMcq },
    { label: 'Exam Cheatsheet', value: form.includeCheatsheet ? '+12' : 'Off', active: form.includeCheatsheet },
    { label: 'Live Doubts', value: form.allowLiveQuestions ? '+10' : 'Off', active: form.allowLiveQuestions },
    { label: 'Timed Viva', value: form.includeTimedViva ? '+8' : 'Off', active: form.includeTimedViva },
    { label: 'Study Circle', value: form.includeStudyCircle ? '+8' : 'Off', active: form.includeStudyCircle },
    { label: 'Mini Debate', value: form.includeMiniDebate ? '+8' : 'Off', active: form.includeMiniDebate },
    { label: 'Spot-the-Error', value: form.includeSpotError ? '+6' : 'Off', active: form.includeSpotError },
    { label: 'Weak Topics', value: weakCount > 0 ? `+${Math.min(18, weakCount * 6)} (${weakCount})` : 'None', active: weakCount > 0 },
  ];

  return (
    <>
      <SettingsDialog open={settingsOpen} onOpenChange={setSettingsOpen} />
      <WizardShell step={2} title="Mastery Preview" subtitle="See how your configuration affects learning readiness." onNext={() => router.push(WIZARD_STEPS[3].href)} onSettingsOpen={() => setSettingsOpen(true)}>

        <div className="rounded-3xl border border-cyan-500/20 bg-gradient-to-br from-cyan-500/8 via-transparent to-violet-500/8 p-6 mb-6 overflow-hidden relative">
          <div className="absolute inset-0 bg-[linear-gradient(120deg,transparent,rgba(255,255,255,0.03),transparent)] translate-x-[-100%] animate-[shimmer_4s_infinite]" />
          <div className="relative flex items-start justify-between gap-4 mb-5">
            <div>
              <p className="text-[11px] font-semibold text-cyan-400 uppercase tracking-widest mb-1">Readiness Score</p>
              <p className="text-[12px] text-white/40">Based on your current configuration</p>
            </div>
            <div className="text-right">
              <div className="text-5xl font-black text-white tabular-nums">{masteryPreview}<span className="text-2xl text-white/40">%</span></div>
              <div className="text-[11px] text-white/40 uppercase tracking-wider mt-1">Readiness</div>
            </div>
          </div>
          <div className="h-3 rounded-full bg-white/10 overflow-hidden mb-3">
            <motion.div initial={{ width: 0 }} animate={{ width: `${masteryPreview}%` }} transition={{ duration: 1, ease: 'easeOut', delay: 0.3 }} className="h-full rounded-full bg-gradient-to-r from-cyan-500 via-violet-500 to-fuchsia-500" />
          </div>
          <div className="flex items-center justify-between text-[11px] text-white/40 uppercase tracking-widest">
            <span>Level: <span className="text-white/70 font-semibold">{masteryLevel}</span></span>
            <span className={cn('font-semibold', readinessMomentum === 'High Momentum' ? 'text-emerald-400' : readinessMomentum === 'Building' ? 'text-amber-400' : 'text-white/40')}>{readinessMomentum}</span>
          </div>
        </div>

        <div className="rounded-2xl border border-white/[0.06] bg-white/[0.03] p-4">
          <p className="text-[11px] text-white/35 uppercase tracking-widest font-semibold mb-3">Score Breakdown</p>
          <div className="space-y-2">
            {breakdown.map((item) => (
              <div key={item.label} className="flex items-center justify-between">
                <span className={cn('text-[12px]', item.active ? 'text-white/70' : 'text-white/25')}>{item.label}</span>
                <span className={cn('text-[12px] font-semibold tabular-nums', item.active ? 'text-emerald-400' : 'text-white/20')}>{item.value}</span>
              </div>
            ))}
            <div className="border-t border-white/8 pt-2 flex items-center justify-between">
              <span className="text-[12px] font-semibold text-white/60">Base Score</span>
              <span className="text-[12px] font-semibold text-white/60">+24</span>
            </div>
          </div>
        </div>

        {masteryPreview < 60 && (
          <div className="mt-4 rounded-xl border border-amber-500/20 bg-amber-500/8 p-3">
            <p className="text-[12px] text-amber-300">Enable more features on previous steps to boost your readiness score.</p>
          </div>
        )}
      </WizardShell>
    </>
  );
}