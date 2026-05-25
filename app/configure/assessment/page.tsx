'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'motion/react';
import { Clock, Check, Target, Zap, GraduationCap } from 'lucide-react';
import { cn } from '@/lib/utils';
import { WizardShell, WIZARD_STEPS } from '@/components/configure/wizard-shell';
import { loadForm, saveForm, defaultForm } from '@/lib/store/configure-form';
import { SettingsDialog } from '@/components/settings';

export default function AssessmentPage() {
  const router = useRouter();
  const [form, setFormState] = useState(defaultForm);
  const [settingsOpen, setSettingsOpen] = useState(false);

  useEffect(() => { setFormState(loadForm()); }, []);

  const update = (field, value) => {
    const next = { ...form, [field]: value };
    setFormState(next);
    saveForm({ [field]: value });
  };

  const items = [
    { key: 'includeTimedViva', icon: <Clock className="size-4 text-emerald-400" />, iconBg: 'bg-emerald-500/15 border-emerald-500/25', activeColor: 'bg-emerald-500', title: 'Timed Viva', desc: 'Rapid oral-style Q&A with instant correction' },
    { key: 'includeSpotError', icon: <Check className="size-4 text-teal-400" />, iconBg: 'bg-teal-500/15 border-teal-500/25', activeColor: 'bg-teal-500', title: 'Spot-the-Error', desc: 'Students identify and fix flawed steps or equations' },
    { key: 'includeMcq', icon: <Target className="size-4 text-cyan-400" />, iconBg: 'bg-cyan-500/15 border-cyan-500/25', activeColor: 'bg-cyan-500', title: 'MCQ Checkpoints', desc: 'Multiple-choice questions after every major concept' },
    { key: 'includeMiniDebate', icon: <Zap className="size-4 text-violet-400" />, iconBg: 'bg-violet-500/15 border-violet-500/25', activeColor: 'bg-violet-500', title: 'Mini Debate Burst', desc: 'Challenger-vs-explainer debate to surface misconceptions' },
  ];

  return (
    <>
      <SettingsDialog open={settingsOpen} onOpenChange={setSettingsOpen} />
      <WizardShell step={1} title="Interactive Assessment" subtitle="Configure how students are tested during the lesson." onNext={() => router.push(WIZARD_STEPS[2].href)} onSettingsOpen={() => setSettingsOpen(true)}>

        {/* Exam Mode */}
        <div
          className={cn('flex items-center gap-3 p-4 rounded-2xl border transition-all duration-200 cursor-pointer mb-4',
            form.examMode ? 'border-amber-500/30 bg-amber-500/8' : 'border-white/[0.06] bg-white/[0.02] hover:border-white/10')}
          onClick={() => update('examMode', !form.examMode)}
        >
          <div className="size-9 rounded-xl bg-amber-500/15 border border-amber-500/25 flex items-center justify-center shrink-0">
            <GraduationCap className="size-4 text-amber-400" />
          </div>
          <div className="flex-1 min-w-0">
            <p className={cn('text-[13px] font-semibold mb-0.5', form.examMode ? 'text-white/90' : 'text-white/50')}>Exam Simulator Mode</p>
            <p className="text-[11px] text-white/35 leading-relaxed">Full timed mock test with AI grading and mistake analysis</p>
          </div>
          <button className={cn('relative inline-flex h-6 w-11 items-center rounded-full transition-colors shrink-0', form.examMode ? 'bg-amber-500' : 'bg-white/15')}
            onClick={(e) => { e.stopPropagation(); update('examMode', !form.examMode); }}>
            <span className={cn('inline-block size-4 rounded-full bg-white shadow transition-transform', form.examMode ? 'translate-x-6' : 'translate-x-1')} />
          </button>
        </div>

        {form.examMode && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="overflow-hidden mb-4">
            <div className="rounded-2xl border border-amber-500/20 bg-amber-500/5 p-3">
              <p className="text-[10px] text-amber-400 uppercase tracking-widest font-semibold mb-2">Exam Duration</p>
              <div className="grid grid-cols-4 gap-2">
                {[30, 45, 60, 90].map((min) => (
                  <button key={min} onClick={() => update('examDurationMinutes', min)}
                    className={cn('py-2 rounded-xl border text-sm font-semibold transition-all',
                      form.examDurationMinutes === min ? 'bg-amber-500 border-amber-400 text-white' : 'bg-white/5 border-white/10 text-white/50 hover:border-amber-400/40 hover:text-amber-300')}>
                    {min}m
                  </button>
                ))}
              </div>
            </div>
          </motion.div>
        )}

        <div className="space-y-3">
          {items.map((item) => (
            <div key={item.key}>
              <div
                className={cn('flex items-center gap-3 p-4 rounded-2xl border transition-all duration-200 cursor-pointer', form[item.key] ? 'border-white/15 bg-white/[0.05]' : 'border-white/[0.06] bg-white/[0.02] hover:border-white/10')}
                onClick={() => update(item.key, !form[item.key])}
              >
                <div className={cn('size-9 rounded-xl border flex items-center justify-center shrink-0', item.iconBg)}>{item.icon}</div>
                <div className="flex-1 min-w-0">
                  <p className={cn('text-[13px] font-semibold mb-0.5', form[item.key] ? 'text-white/90' : 'text-white/50')}>{item.title}</p>
                  <p className="text-[11px] text-white/35 leading-relaxed">{item.desc}</p>
                </div>
                <button className={cn('relative inline-flex h-6 w-11 items-center rounded-full transition-colors shrink-0', form[item.key] ? item.activeColor : 'bg-white/15')} onClick={(e) => { e.stopPropagation(); update(item.key, !form[item.key]); }}>
                  <span className={cn('inline-block size-4 rounded-full bg-white shadow transition-transform', form[item.key] ? 'translate-x-6' : 'translate-x-1')} />
                </button>
              </div>
              {item.key === 'includeTimedViva' && form.includeTimedViva && (
                <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="overflow-hidden mt-2 ml-12">
                  <p className="text-[10px] text-white/35 uppercase tracking-widest font-semibold mb-2">Duration</p>
                  <div className="flex gap-2">
                    {[5, 10, 15].map((min) => (
                      <button key={min} onClick={() => update('assessmentMinutes', min)} className={cn('flex-1 py-2.5 rounded-xl border text-sm font-semibold transition-all', form.assessmentMinutes === min ? 'bg-emerald-600 border-emerald-500 text-white' : 'bg-white/5 border-white/10 text-white/50 hover:border-emerald-500/40 hover:text-emerald-300')}>
                        {min} min
                      </button>
                    ))}
                  </div>
                </motion.div>
              )}
            </div>
          ))}
        </div>

        <div className="mt-5 rounded-2xl border border-white/[0.06] bg-white/[0.03] p-4">
          <p className="text-[11px] text-white/35 uppercase tracking-widest font-semibold mb-3">Active</p>
          <div className="flex flex-wrap gap-2">
            {form.examMode && <span className="px-3 py-1 rounded-full bg-amber-500/15 border border-amber-500/25 text-amber-300 text-[11px] font-medium">Exam Mode · {form.examDurationMinutes}m</span>}
            {form.includeTimedViva && <span className="px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/25 text-emerald-300 text-[11px] font-medium">Timed Viva · {form.assessmentMinutes}m</span>}
            {form.includeSpotError && <span className="px-3 py-1 rounded-full bg-teal-500/15 border border-teal-500/25 text-teal-300 text-[11px] font-medium">Spot-the-Error</span>}
            {form.includeMcq && <span className="px-3 py-1 rounded-full bg-cyan-500/15 border border-cyan-500/25 text-cyan-300 text-[11px] font-medium">MCQ Checks</span>}
            {form.includeMiniDebate && <span className="px-3 py-1 rounded-full bg-violet-500/15 border border-violet-500/25 text-violet-300 text-[11px] font-medium">Mini Debate</span>}
            {!form.examMode && !form.includeTimedViva && !form.includeSpotError && !form.includeMcq && !form.includeMiniDebate && <span className="text-[12px] text-white/25">No assessments selected.</span>}
          </div>
        </div>
      </WizardShell>
    </>
  );
}