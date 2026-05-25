'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'motion/react';
import { Users, BotOff, Settings } from 'lucide-react';
import { cn } from '@/lib/utils';
import { WizardShell } from '@/components/configure/wizard-shell';
import { loadForm, saveForm, defaultForm } from '@/lib/store/configure-form';
import { SettingsDialog } from '@/components/settings';
import { useSettingsStore } from '@/lib/store/settings';
import { useUserProfileStore } from '@/lib/store/user-profile';
import { nanoid } from 'nanoid';
import { toast } from 'sonner';
import { createLogger } from '@/lib/logger';

const log = createLogger('CirclePage');

const ROLES = [
  { key: 'captain', label: 'Captain', desc: 'Coordinates approach and leads recap', activeText: 'text-fuchsia-300', activeBg: 'bg-fuchsia-500', activeBorder: 'border-fuchsia-500/40 bg-fuchsia-500/10' },
  { key: 'challenger', label: 'Challenger', desc: 'Questions assumptions and probes edge-cases', activeText: 'text-violet-300', activeBg: 'bg-violet-500', activeBorder: 'border-violet-500/40 bg-violet-500/10' },
  { key: 'solver', label: 'Solver', desc: 'Focuses on step-by-step resolution and accuracy', activeText: 'text-cyan-300', activeBg: 'bg-cyan-500', activeBorder: 'border-cyan-500/40 bg-cyan-500/10' },
];

export default function CirclePage() {
  const router = useRouter();
  const [form, setFormState] = useState(defaultForm);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [generating, setGenerating] = useState(false);
  const currentModelId = useSettingsStore((s) => s.modelId);

  useEffect(() => { setFormState(loadForm()); }, []);

  const update = (field, value) => {
    const next = { ...form, [field]: value };
    setFormState(next);
    saveForm({ [field]: value });
  };

  const handleGenerate = async () => {
    if (!currentModelId) {
      toast.custom((id) => (
        <div className="w-[340px] rounded-xl border border-amber-500/30 bg-slate-900/95 p-4 flex items-start gap-3 cursor-pointer" onClick={() => { toast.dismiss(id); setSettingsOpen(true); }}>
          <BotOff className="size-5 text-amber-400 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-semibold text-amber-300">No model configured</p>
            <p className="text-xs text-white/40 mt-0.5">Click to open Settings and configure a model.</p>
          </div>
          <Settings className="size-4 text-amber-500/60 shrink-0 mt-0.5 animate-[spin_3s_linear_infinite]" />
        </div>
      ), { duration: 4000 });
      setSettingsOpen(true);
      return;
    }
    setGenerating(true);
    try {
      const f = loadForm();
      const userProfile = useUserProfileStore.getState();
      const instructions = [];
      if (f.includeMcq) instructions.push('Include MCQ checkpoints after every major concept (with answer keys and short explanation).');
      if (f.includeCheatsheet) instructions.push('Include a final exam revision cheatsheet scene with formulas, definitions, and memory tips.');
      if (f.allowLiveQuestions) instructions.push('Design the lesson to pause for in-between student questions with quick recap responses.');
      if (f.includeMiniDebate) instructions.push('Include one short challenger-vs-explainer mini debate after a core concept to surface common misconceptions and resolve them clearly.');
      if (f.includeTimedViva) instructions.push(`Include a timed viva checkpoint (${f.assessmentMinutes} minutes) with rapid follow-up questions and instant correction.`);
      if (f.includeSpotError) instructions.push('Include spot-the-error challenges where students identify and fix flawed steps, statements, or equations.');
      if (f.includeParentReport) instructions.push('Include a concise parent/mentor weekly report summary with strengths, weak topics, and measurable progress indicators.');
      if (f.includeNextWeekPlan) instructions.push('Include a next-week action plan with daily goals, revision blocks, and mini-assessments.');
      if (f.includeStudyCircle) {
        const roleMap = { captain: 'study-circle captain who coordinates approach and recap', challenger: 'challenger who questions assumptions and probes edge-cases', solver: 'solver who focuses on step-by-step resolution and final accuracy' };
        instructions.push(`Include study-circle collaboration rounds with role-based peer challenges. Student role focus: ${roleMap[f.studyCircleRole]}.`);
      }
      const modeMap = { drill: 'Teaching mode: Drill. Use short concept bursts followed by immediate practice checks.', viva: 'Teaching mode: Viva. Ask oral-style probing questions and include follow-up why/how prompts.', 'revision-sprint': 'Teaching mode: Revision Sprint. Focus on high-yield exam recap, fast mnemonics, and time-boxed recall rounds.', explain: 'Teaching mode: Explain. Prioritize clear conceptual teaching with simple analogies.' };
      instructions.push(modeMap[f.teachingMode] || modeMap.explain);
      if (f.examPreset !== 'none') {
        const presetMap = { cbse: 'Exam preset: CBSE. Prefer NCERT-aligned explanations, board-style questions, and simple answer structures.', jee: 'Exam preset: JEE. Prefer tough problem-solving, formula derivations, and fast elimination strategies.', neet: 'Exam preset: NEET. Prefer concept clarity, biology-first recall, and MCQ elimination strategies.', upsc: 'Exam preset: UPSC. Prefer analytical depth, structured answers, current-affairs framing, and long-form recall.' };
        if (presetMap[f.examPreset]) instructions.push(presetMap[f.examPreset]);
      }
      if (f.examFocus.trim()) instructions.push(`Exam performance focus: prioritize the following weak topics and generate extra targeted MCQs, recap cues, and revision prompts around them: ${f.examFocus.trim()}.`);
      const requirementWithOptions = instructions.length > 0 ? `${f.requirement.trim()}\n\nClassroom requirements:\n${instructions.map((i) => `- ${i}`).join('\n')}` : f.requirement.trim();
      const requirements = { requirement: requirementWithOptions, userNickname: userProfile.nickname || undefined, userBio: userProfile.bio || undefined, webSearch: f.webSearch || undefined, interactiveMode: f.interactiveMode };
      const settings = useSettingsStore.getState();
      let pdfProviderId = settings.pdfProviderId;
      let pdfProviderConfig;
      const providerCfg = settings.pdfProvidersConfig?.[settings.pdfProviderId];
      if (providerCfg) pdfProviderConfig = { apiKey: providerCfg.apiKey, baseUrl: providerCfg.baseUrl };
      const sessionState = { sessionId: nanoid(), requirements, pdfText: '', pdfImages: [], imageStorageIds: [], pdfStorageKey: undefined, pdfFileName: undefined, pdfProviderId, pdfProviderConfig, sceneOutlines: null, currentStep: 'generating' };
      sessionStorage.setItem('generationSession', JSON.stringify(sessionState));
      router.push('/generation-preview');
    } catch (err) {
      log.error('Error preparing generation:', err);
      toast.error('Failed to start generation. Please try again.');
      setGenerating(false);
    }
  };

  return (
    <>
      <SettingsDialog open={settingsOpen} onOpenChange={setSettingsOpen} />
      <WizardShell step={4} title="Study Circle" subtitle="Enable peer collaboration and choose your role in the learning circle." onNext={handleGenerate} nextLabel={generating ? 'Preparing…' : 'Enter Classroom'} nextDisabled={generating} onSettingsOpen={() => setSettingsOpen(true)}>

        <div className={cn('flex items-center gap-3 p-4 rounded-2xl border transition-all duration-200 cursor-pointer mb-4', form.includeStudyCircle ? 'border-fuchsia-500/25 bg-fuchsia-500/8' : 'border-white/[0.06] bg-white/[0.02] hover:border-white/10')} onClick={() => update('includeStudyCircle', !form.includeStudyCircle)}>
          <div className="size-9 rounded-xl bg-fuchsia-500/15 border border-fuchsia-500/25 flex items-center justify-center">
            <Users className="size-4 text-fuchsia-400" />
          </div>
          <div className="flex-1">
            <p className={cn('text-[13px] font-semibold', form.includeStudyCircle ? 'text-white/90' : 'text-white/50')}>Peer Challenge Rooms</p>
            <p className="text-[11px] text-white/35">Role-based collaborative learning rounds</p>
          </div>
          <button className={cn('relative inline-flex h-6 w-11 items-center rounded-full transition-colors shrink-0', form.includeStudyCircle ? 'bg-fuchsia-500' : 'bg-white/15')} onClick={(e) => { e.stopPropagation(); update('includeStudyCircle', !form.includeStudyCircle); }}>
            <span className={cn('inline-block size-4 rounded-full bg-white shadow transition-transform', form.includeStudyCircle ? 'translate-x-6' : 'translate-x-1')} />
          </button>
        </div>

        {form.includeStudyCircle && (
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mb-6">
            <p className="text-[11px] text-white/35 uppercase tracking-widest font-semibold mb-3">Your Role</p>
            <div className="grid grid-cols-1 gap-2">
              {ROLES.map((role) => (
                <button key={role.key} onClick={() => update('studyCircleRole', role.key)} className={cn('flex items-center gap-3 p-4 rounded-2xl border text-left transition-all duration-200', form.studyCircleRole === role.key ? role.activeBorder : 'border-white/[0.06] bg-white/[0.02] hover:border-white/15')}>
                  <div className={cn('size-4 rounded-full border-2 flex items-center justify-center shrink-0 transition-all', form.studyCircleRole === role.key ? `${role.activeBg} border-transparent` : 'border-white/20')}>
                    {form.studyCircleRole === role.key && <div className="size-1.5 rounded-full bg-white" />}
                  </div>
                  <div>
                    <p className={cn('text-[13px] font-semibold', form.studyCircleRole === role.key ? role.activeText : 'text-white/60')}>{role.label}</p>
                    <p className="text-[11px] text-white/35">{role.desc}</p>
                  </div>
                </button>
              ))}
            </div>
          </motion.div>
        )}

        <div className="rounded-2xl border border-white/[0.06] bg-white/[0.03] p-4">
          <p className="text-[11px] text-white/35 uppercase tracking-widest font-semibold mb-3">Configuration Summary</p>
          <div className="space-y-1.5 text-[12px]">
            <div className="flex justify-between"><span className="text-white/40">Topic</span><span className="text-white/70 truncate max-w-[60%] text-right">{form.requirement.slice(0, 50) || '—'}{form.requirement.length > 50 ? '…' : ''}</span></div>
            <div className="flex justify-between"><span className="text-white/40">Mode</span><span className="text-white/70 capitalize">{form.teachingMode.replace('-', ' ')}</span></div>
            <div className="flex justify-between"><span className="text-white/40">Exam Preset</span><span className="text-white/70 uppercase">{form.examPreset === 'none' ? 'General' : form.examPreset}</span></div>
            <div className="flex justify-between"><span className="text-white/40">Assessments</span><span className="text-white/70">{[form.includeTimedViva && 'Viva', form.includeSpotError && 'Spot Error', form.includeMcq && 'MCQ'].filter(Boolean).join(', ') || 'None'}</span></div>
            <div className="flex justify-between"><span className="text-white/40">Study Circle</span><span className="text-white/70">{form.includeStudyCircle ? `Yes · ${form.studyCircleRole}` : 'Off'}</span></div>
          </div>
        </div>
      </WizardShell>
    </>
  );
}