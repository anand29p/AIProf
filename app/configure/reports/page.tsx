'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { FileText, Calendar, BookMarked, MessageCircleQuestion } from 'lucide-react';
import { cn } from '@/lib/utils';
import { WizardShell, WIZARD_STEPS } from '@/components/configure/wizard-shell';
import { loadForm, saveForm, defaultForm } from '@/lib/store/configure-form';
import { SettingsDialog } from '@/components/settings';

export default function ReportsPage() {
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
    { key: 'includeParentReport', icon: <FileText className="size-4 text-blue-400" />, iconBg: 'bg-blue-500/15 border-blue-500/25', activeColor: 'bg-blue-500', title: 'Weekly Report', desc: 'Concise parent/mentor summary with strengths, weak topics, and measurable progress indicators.' },
    { key: 'includeNextWeekPlan', icon: <Calendar className="size-4 text-indigo-400" />, iconBg: 'bg-indigo-500/15 border-indigo-500/25', activeColor: 'bg-indigo-500', title: 'Next-Week Plan', desc: 'Action plan with daily goals, revision blocks, and mini-assessments for the coming week.' },
    { key: 'includeCheatsheet', icon: <BookMarked className="size-4 text-amber-400" />, iconBg: 'bg-amber-500/15 border-amber-500/25', activeColor: 'bg-amber-500', title: 'Exam Cheatsheet', desc: 'Final revision cheatsheet scene with formulas, definitions, and memory tips.' },
    { key: 'allowLiveQuestions', icon: <MessageCircleQuestion className="size-4 text-emerald-400" />, iconBg: 'bg-emerald-500/15 border-emerald-500/25', activeColor: 'bg-emerald-500', title: 'Live Doubts', desc: 'Lesson pauses for in-between student questions with quick recap responses.' },
  ];

  const activeCount = items.filter((i) => form[i.key]).length;

  return (
    <>
      <SettingsDialog open={settingsOpen} onOpenChange={setSettingsOpen} />
      <WizardShell step={3} title="Reports & Resources" subtitle="Choose what artifacts get generated at the end of the lesson." onNext={() => router.push(WIZARD_STEPS[4].href)} onSettingsOpen={() => setSettingsOpen(true)}>
        <div className="space-y-3">
          {items.map((item) => (
            <div key={item.key} className={cn('flex items-start gap-3 p-4 rounded-2xl border transition-all duration-200 cursor-pointer', form[item.key] ? 'border-white/15 bg-white/[0.05]' : 'border-white/[0.06] bg-white/[0.02] hover:border-white/10')} onClick={() => update(item.key, !form[item.key])}>
              <div className={cn('size-9 rounded-xl border flex items-center justify-center shrink-0 mt-0.5', item.iconBg)}>{item.icon}</div>
              <div className="flex-1 min-w-0">
                <p className={cn('text-[13px] font-semibold mb-0.5', form[item.key] ? 'text-white/90' : 'text-white/50')}>{item.title}</p>
                <p className="text-[11px] text-white/35 leading-relaxed">{item.desc}</p>
              </div>
              <button className={cn('relative inline-flex h-6 w-11 items-center rounded-full transition-colors shrink-0 mt-1', form[item.key] ? item.activeColor : 'bg-white/15')} onClick={(e) => { e.stopPropagation(); update(item.key, !form[item.key]); }}>
                <span className={cn('inline-block size-4 rounded-full bg-white shadow transition-transform', form[item.key] ? 'translate-x-6' : 'translate-x-1')} />
              </button>
            </div>
          ))}
        </div>
        <div className="mt-5 rounded-xl border border-white/[0.06] bg-white/[0.03] px-4 py-3 flex items-center justify-between">
          <span className="text-[12px] text-white/40">Active artifacts</span>
          <span className="text-[13px] font-semibold text-white/70">{activeCount} / {items.length}</span>
        </div>
      </WizardShell>
    </>
  );
}