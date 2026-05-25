'use client';

import { useState, useEffect, useMemo, useRef, useDeferredValue } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'motion/react';
import {
  ChevronDown, Clock, Copy, ImagePlus, Pencil, Trash2,
  Search, Settings, Sun, Moon, Monitor, Compass, Upload,
  Atom, X, ArrowRight,
} from 'lucide-react';
import { useI18n } from '@/lib/hooks/use-i18n';
import { createLogger } from '@/lib/logger';
import { Button } from '@/components/ui/button';
import { InputGroup, InputGroupInput, InputGroupButton } from '@/components/ui/input-group';
import { Textarea as UITextarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import { SettingsDialog } from '@/components/settings';
import { AgentBar } from '@/components/agent/agent-bar';
import { useTheme } from '@/lib/hooks/use-theme';
import { useUserProfileStore, AVATAR_OPTIONS } from '@/lib/store/user-profile';
import {
  StageListItem, listStages, deleteStageData, renameStage, getFirstSlideByStages,
} from '@/lib/utils/stage-storage';
import { ThumbnailSlide } from '@/components/slide-renderer/components/ThumbnailSlide';
import type { Slide } from '@/lib/types/slides';
import { useMediaGenerationStore } from '@/lib/store/media-generation';
import { toast } from 'sonner';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { useDraftCache } from '@/lib/hooks/use-draft-cache';
import { useImportClassroom } from '@/lib/import/use-import-classroom';
import { GuidedTour, type GuidedTourStep } from '@/components/guided-tour';
import { saveForm, loadForm, defaultForm, type TeachingMode, type ExamPreset } from '@/lib/store/configure-form';
import { WizardShell, WIZARD_STEPS } from '@/components/configure/wizard-shell';

const log = createLogger('Home');
const RECENT_OPEN_STORAGE_KEY = 'recentClassroomsOpen';

const TEACHING_MODE_OPTIONS: Array<{ value: TeachingMode; label: string; desc: string }> = [
  { value: 'explain', label: 'Explain', desc: 'Clear conceptual teaching with analogies' },
  { value: 'drill', label: 'Drill', desc: 'Short bursts + immediate practice checks' },
  { value: 'viva', label: 'Viva', desc: 'Oral-style probing questions' },
  { value: 'revision-sprint', label: 'Revision Sprint', desc: 'High-yield exam recap & mnemonics' },
];

const EXAM_PRESET_OPTIONS: Array<{ value: ExamPreset; label: string; accent: string; description: string }> = [
  { value: 'cbse', label: 'CBSE', accent: 'from-sky-500 to-blue-600', description: 'Board-style questions, NCERT-first explanation.' },
  { value: 'jee', label: 'JEE', accent: 'from-violet-500 to-fuchsia-600', description: 'High-difficulty problem solving, derivations.' },
  { value: 'neet', label: 'NEET', accent: 'from-emerald-500 to-teal-600', description: 'Concept clarity, biology-heavy recall.' },
  { value: 'upsc', label: 'UPSC', accent: 'from-amber-500 to-orange-600', description: 'Analytical depth, structured answers.' },
];

const HOME_TOUR_STEPS: GuidedTourStep[] = [
  { id: 'home-requirement', title: 'Describe What You Want To Learn', description: 'Type a topic, chapter, or exam goal.' },
  { id: 'home-teaching-mode', title: 'Choose A Teaching Mode', description: 'Explain, Drill, Viva, or Revision Sprint.' },
  { id: 'home-exam-presets', title: 'Pick An Exam Preset', description: 'CBSE, JEE, NEET, or UPSC.' },
  { id: 'home-weak-topics', title: 'Add Weak Topics', description: 'List weak areas for targeted drills.' },
];

function HomePage() {
  const { t } = useI18n();
  const { theme, setTheme } = useTheme();
  const router = useRouter();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [tourRestartSignal, setTourRestartSignal] = useState(0);
  const [settingsSection, setSettingsSection] = useState<import('@/lib/types/settings').SettingsSection | undefined>(undefined);
  const { cachedValue: cachedRequirement, updateCache: updateRequirementCache } = useDraftCache<string>({ key: 'requirementDraft' });
  const [recentOpen, setRecentOpen] = useState(true);
  const [themeOpen, setThemeOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [classrooms, setClassrooms] = useState<StageListItem[]>([]);
  const [thumbnails, setThumbnails] = useState<Record<string, Slide>>({});
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const searchInputRef = useRef<HTMLInputElement>(null);
  const searchButtonRef = useRef<HTMLButtonElement>(null);
  const toolbarRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Form state — synced to shared store
  // Initialize with defaultForm to avoid SSR/client mismatch, then hydrate from localStorage
  const [form, setFormState] = useState(defaultForm);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setFormState(loadForm());
    setMounted(true);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const updateForm = <K extends keyof typeof form>(field: K, value: (typeof form)[K]) => {
    const next = { ...form, [field]: value };
    setFormState(next);
    saveForm({ [field]: value });
    if (field === 'requirement') updateRequirementCache(value as string);
  };

  const persistRecentOpen = (next: boolean) => {
    setRecentOpen(next);
    try { localStorage.setItem(RECENT_OPEN_STORAGE_KEY, String(next)); } catch { /* ignore */ }
  };

  useEffect(() => {
    try {
      const saved = localStorage.getItem(RECENT_OPEN_STORAGE_KEY);
      if (saved !== null) setRecentOpen(saved !== 'false');
    } catch { /* ignore */ }
    if (cachedRequirement && !form.requirement) {
      setFormState(prev => ({ ...prev, requirement: cachedRequirement }));
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!themeOpen) return;
    const handler = (e: MouseEvent) => {
      if (toolbarRef.current && !toolbarRef.current.contains(e.target as Node)) setThemeOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [themeOpen]);

  const loadClassrooms = async () => {
    try {
      const list = await listStages();
      setClassrooms(list);
      if (list.length > 0) {
        const slides = await getFirstSlideByStages(list.map(c => c.id));
        setThumbnails(slides);
      }
    } catch (err) { log.error('Failed to load classrooms:', err); }
  };

  const { importing, fileInputRef, triggerFileSelect, handleFileChange } = useImportClassroom(() => loadClassrooms());

  useEffect(() => {
    useMediaGenerationStore.getState().revokeObjectUrls();
    useMediaGenerationStore.setState({ tasks: {} });
    loadClassrooms();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handleDelete = (id: string, e: React.MouseEvent) => { e.stopPropagation(); setPendingDeleteId(id); };
  const confirmDelete = async (id: string) => {
    setPendingDeleteId(null);
    try { await deleteStageData(id); await loadClassrooms(); }
    catch (err) { log.error('Failed to delete classroom:', err); toast.error('Failed to delete classroom'); }
  };
  const handleRename = async (id: string, newName: string) => {
    try { await renameStage(id, newName); setClassrooms(prev => prev.map(c => c.id === id ? { ...c, name: newName } : c)); }
    catch (err) { log.error('Failed to rename classroom:', err); toast.error(t('classroom.renameFailed')); }
  };

  const deferredSearchQuery = useDeferredValue(searchQuery);
  const filteredClassrooms = useMemo(() => {
    const q = deferredSearchQuery.trim().toLowerCase();
    if (!q) return classrooms;
    return classrooms.filter(c => (c.name?.toLowerCase() ?? '').includes(q) || (c.description?.toLowerCase() ?? '').includes(q));
  }, [classrooms, deferredSearchQuery]);

  const weakTopicCount = useMemo(() =>
    form.examFocus.split(/[;,\n]/).map(t => t.trim()).filter(Boolean).length,
    [form.examFocus]);

  const canGoNext = mounted && !!form.requirement.trim();

  const handleNext = () => {
    if (!form.requirement.trim()) { setError(t('upload.requirementRequired')); return; }
    setError(null);
    router.push(WIZARD_STEPS[1].href);
  };

  const formatDate = (timestamp: number) => {
    const date = new Date(timestamp);
    const diffDays = Math.floor(Math.abs(Date.now() - date.getTime()) / 86400000);
    if (diffDays === 0) return t('classroom.today');
    if (diffDays === 1) return t('classroom.yesterday');
    if (diffDays < 7) return `${diffDays} ${t('classroom.daysAgo')}`;
    return date.toLocaleDateString();
  };

  return (
    <div className="min-h-[100dvh] w-full bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 flex flex-col items-center px-4 pt-14 pb-8 overflow-x-hidden">
      <input ref={fileInputRef} type="file" accept=".zip" onChange={handleFileChange} className="hidden" />

      {/* Top-right toolbar */}
      <div ref={toolbarRef} className="fixed top-4 right-4 z-50 flex items-center gap-1 bg-white/8 backdrop-blur-xl px-2 py-1.5 rounded-full border border-white/10 shadow-lg shadow-black/20">
        <div className="relative">
          <button onClick={() => setThemeOpen(!themeOpen)} className="p-2 rounded-full text-white/50 hover:bg-white/10 hover:text-white transition-all">
            {theme === 'light' && <Sun className="w-4 h-4" />}
            {theme === 'dark' && <Moon className="w-4 h-4" />}
            {theme === 'system' && <Monitor className="w-4 h-4" />}
          </button>
          {themeOpen && (
            <div className="absolute top-full mt-2 right-0 bg-slate-900/95 border border-white/10 rounded-xl shadow-2xl overflow-hidden z-50 min-w-[140px] backdrop-blur-xl">
              {(['light','dark','system'] as const).map(t => (
                <button key={t} onClick={() => { setTheme(t); setThemeOpen(false); }}
                  className={cn('w-full px-4 py-2.5 text-left text-sm flex items-center gap-2 text-white/70 hover:text-white hover:bg-white/8 transition-colors capitalize', theme === t && 'text-violet-400 bg-violet-500/10')}>
                  {t === 'light' ? <Sun className="w-4 h-4" /> : t === 'dark' ? <Moon className="w-4 h-4" /> : <Monitor className="w-4 h-4" />}
                  {t}
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="w-px h-4 bg-white/10" />
        <button onClick={() => setTourRestartSignal(p => p + 1)} className="p-2 rounded-full text-white/50 hover:bg-white/10 hover:text-cyan-400 transition-all" title="Replay tour">
          <Compass className="w-4 h-4" />
        </button>
        <div className="w-px h-4 bg-white/10" />
        <button onClick={() => setSettingsOpen(true)} className="p-2 rounded-full text-white/50 hover:bg-white/10 hover:text-white transition-all group">
          <Settings className="w-4 h-4 group-hover:rotate-90 transition-transform duration-500" />
        </button>
      </div>

      <SettingsDialog open={settingsOpen} onOpenChange={open => { setSettingsOpen(open); if (!open) setSettingsSection(undefined); }} initialSection={settingsSection} />
      <GuidedTour steps={HOME_TOUR_STEPS} storageKey="homeGuidedTourSeenV1" restartSignal={tourRestartSignal} />

      {/* Background orbs */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-32 -left-16 w-[50rem] h-[50rem] bg-violet-600/[0.12] rounded-full blur-3xl" style={{ animation: 'float-y 9s ease-in-out infinite' }} />
        <div className="absolute top-[30%] -right-20 w-[40rem] h-[40rem] bg-cyan-500/[0.08] rounded-full blur-3xl" style={{ animation: 'float-y 11s ease-in-out infinite reverse' }} />
        <div className="absolute inset-0 opacity-[0.03] [background-image:linear-gradient(rgba(255,255,255,0.5)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.5)_1px,transparent_1px)] [background-size:60px_60px]" />
      </div>

      {/* Hero */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}
        className={cn('relative z-20 w-full max-w-5xl flex flex-col items-center', classrooms.length === 0 ? 'justify-center min-h-[calc(100dvh-8rem)]' : 'mt-[6vh]')}>

        <motion.img src="/logo-ai-prof.svg" alt="AI Prof" initial={{ opacity: 0, scale: 0.85 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.05, type: 'spring', stiffness: 260, damping: 18 }}
          className="h-14 md:h-16 mb-3 drop-shadow-[0_0_24px_rgba(139,92,246,0.5)]" />
        <motion.h1 initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}
          className="text-3xl md:text-4xl font-extrabold tracking-tight mb-1 bg-gradient-to-r from-violet-400 via-cyan-300 to-violet-400 bg-[length:200%_auto] bg-clip-text text-transparent"
          style={{ animation: 'text-shimmer 4s linear infinite' }}>
          Your AI Professor
        </motion.h1>
        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.25 }} className="text-sm text-white/40 mb-5">
          {t('home.slogan')}
        </motion.p>

        {/* Step indicator */}
        <div className="flex items-center gap-2 mb-6">
          {WIZARD_STEPS.map((s, i) => (
            <div key={s.href} className={cn('flex items-center gap-2', i < WIZARD_STEPS.length - 1 && 'after:content-[""] after:w-8 after:h-px after:bg-white/15')}>
              <div className={cn('size-6 rounded-full flex items-center justify-center text-[10px] font-bold border transition-all', i === 0 ? 'bg-violet-600 border-violet-500 text-white shadow-[0_0_12px_rgba(139,92,246,0.5)]' : 'bg-white/5 border-white/10 text-white/30')}>
                {i + 1}
              </div>
            </div>
          ))}
        </div>

        {/* Main card */}
        <motion.div initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.35 }} className="w-full">
          <div className="w-full rounded-3xl border border-white/[0.08] bg-white/[0.04] backdrop-blur-2xl shadow-2xl shadow-black/40 transition-all duration-300 focus-within:shadow-[0_8px_64px_rgba(139,92,246,0.2)] focus-within:border-violet-500/30">

            {/* Greeting + Agents */}
            <div className="relative z-20 flex items-start justify-between">
              <GreetingBar />
              <div className="pr-3 pt-3.5 shrink-0"><AgentBar /></div>
            </div>

            {/* Textarea */}
            <textarea data-tour-id="home-requirement" ref={textareaRef}
              placeholder={t('upload.requirementPlaceholder')}
              className="w-full resize-none border-0 bg-transparent px-5 pt-1 pb-2 text-[13px] leading-relaxed text-white/90 placeholder:text-white/25 focus:outline-none min-h-[120px] max-h-[260px]"
              value={form.requirement} onChange={e => updateForm('requirement', e.target.value)}
              onKeyDown={e => { if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && canGoNext) handleNext(); }}
              rows={4} />

            {/* Teaching mode */}
            <div data-tour-id="home-teaching-mode" className="px-4 pb-3">
              <p className="text-[10px] font-semibold text-white/35 uppercase tracking-widest mb-2">Teaching Mode</p>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                {TEACHING_MODE_OPTIONS.map(opt => (
                  <button key={opt.value} onClick={() => updateForm('teachingMode', opt.value)}
                    className={cn('px-3 py-2 rounded-xl text-left border transition-all duration-200',
                      form.teachingMode === opt.value
                        ? 'bg-violet-600/20 border-violet-500/50 shadow-[0_0_14px_rgba(139,92,246,0.2)]'
                        : 'bg-white/[0.03] border-white/8 hover:border-white/20')}>
                    <p className={cn('text-[12px] font-semibold', form.teachingMode === opt.value ? 'text-violet-300' : 'text-white/70')}>{opt.label}</p>
                    <p className="text-[10px] text-white/30 mt-0.5 leading-tight">{opt.desc}</p>
                  </button>
                ))}
              </div>
            </div>

            {/* Exam preset */}
            <div data-tour-id="home-exam-presets" className="px-4 pb-3">
              <p className="text-[10px] font-semibold text-white/35 uppercase tracking-widest mb-2">Indian Exam Presets</p>
              <div className="flex flex-wrap gap-2">
                <button onClick={() => updateForm('examPreset', 'none')}
                  className={cn('h-8 px-4 rounded-full text-[12px] font-medium border transition-all',
                    form.examPreset === 'none' ? 'bg-white text-slate-950 border-white/80' : 'bg-white/5 text-white/50 border-white/10 hover:border-white/30')}>
                  General
                </button>
                {EXAM_PRESET_OPTIONS.map(opt => (
                  <button key={opt.value} onClick={() => updateForm('examPreset', opt.value)} title={opt.description}
                    className={cn('relative h-8 px-4 rounded-full text-[12px] font-medium border overflow-hidden transition-all',
                      form.examPreset === opt.value ? `bg-gradient-to-r ${opt.accent} text-white border-transparent shadow-[0_0_16px_rgba(59,130,246,0.3)]` : 'bg-white/5 text-white/50 border-white/10 hover:border-violet-400/60 hover:text-violet-300')}>
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Weak topics */}
            <div data-tour-id="home-weak-topics" className="px-4 pb-4">
              <div className="rounded-2xl border border-violet-500/20 bg-violet-500/5 p-3">
                <div className="flex items-center justify-between mb-2">
                  <div>
                    <p className="text-[11px] font-semibold text-violet-400 uppercase tracking-widest">Weak Topic Focus</p>
                    <p className="text-[11px] text-white/30 mt-0.5">Add weak areas to trigger targeted drills and revision cues.</p>
                  </div>
                  {form.examFocus.trim() && (
                    <span className="rounded-full px-2 py-0.5 text-[10px] font-medium bg-violet-600 text-white">{weakTopicCount} {weakTopicCount === 1 ? 'Topic' : 'Topics'}</span>
                  )}
                </div>
                <input value={form.examFocus} onChange={e => updateForm('examFocus', e.target.value)}
                  placeholder="E.g. Electrostatics, p-block chemistry, modern history"
                  className="w-full h-8 rounded-xl border border-violet-500/20 bg-white/5 px-3 text-[12px] text-white/80 placeholder:text-white/25 focus:outline-none focus:ring-2 focus:ring-violet-500/30" />
              </div>
            </div>

            {/* Bottom toolbar + Next */}
            <div className="px-4 pb-4 flex items-center justify-between gap-3 border-t border-white/[0.06] pt-3">
              <div className="text-[11px] text-white/30">Step 1 of {WIZARD_STEPS.length} — Topic & Mode</div>
              <motion.button onClick={handleNext} disabled={!canGoNext} whileHover={canGoNext ? { scale: 1.03 } : {}} whileTap={canGoNext ? { scale: 0.97 } : {}}
                className={cn('flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold transition-all',
                  canGoNext ? 'bg-violet-600 text-white hover:bg-violet-500 shadow-[0_0_20px_rgba(139,92,246,0.35)]' : 'bg-white/5 text-white/20 cursor-not-allowed')}>
                Next <ArrowRight className="size-4" />
              </motion.button>
            </div>
          </div>
        </motion.div>

        {/* Error */}
        <AnimatePresence>
          {error && (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="mt-3 w-full p-3 bg-red-500/10 border border-red-500/20 rounded-xl">
              <p className="text-sm text-red-400">{error}</p>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Feature strip */}
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }} className="mt-5 w-full grid grid-cols-1 md:grid-cols-3 gap-2">
          {[
            { title: 'Indian English Mentor', desc: 'Professor voice and examples tuned for Indian classroom context.', accent: 'from-violet-400 to-purple-500', dot: 'bg-violet-400' },
            { title: 'Exam-Ready Mode', desc: 'Automatic MCQ checkpoints plus revision cheatsheet at lesson end.', accent: 'from-amber-400 to-orange-500', dot: 'bg-amber-400' },
            { title: 'Live Doubt Friendly', desc: 'Students can ask doubts during class from the Chat tab anytime.', accent: 'from-cyan-400 to-teal-500', dot: 'bg-cyan-400' },
          ].map((item, idx) => (
            <motion.div key={item.title} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.56 + idx * 0.08 }} whileHover={{ y: -2 }}
              className="rounded-xl border border-white/[0.06] bg-white/[0.04] backdrop-blur-md px-3.5 py-2.5 cursor-default transition-all">
              <div className="flex items-center gap-2 mb-1">
                <span className={cn('size-2 rounded-full shrink-0', item.dot)} />
                <p className={cn('text-xs font-bold bg-gradient-to-r bg-clip-text text-transparent', item.accent)}>{item.title}</p>
              </div>
              <p className="text-[11px] text-white/40 leading-relaxed">{item.desc}</p>
            </motion.div>
          ))}
        </motion.div>

        {classrooms.length === 0 && (
          <button onClick={triggerFileSelect} disabled={importing} className="mt-4 flex items-center gap-1.5 text-[12px] text-white/25 hover:text-white/50 transition-colors">
            <Upload className="size-3.5" /><span>{t('import.classroom')}</span>
          </button>
        )}
      </motion.div>

      {/* Recent classrooms */}
      {classrooms.length > 0 && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }} className="relative z-10 mt-10 w-full max-w-5xl flex flex-col items-center">
          <div className="group w-full flex items-center gap-4 py-2">
            <div className="flex-1 h-px bg-white/10 group-hover:bg-white/20 transition-colors" />
            <div className="shrink-0 flex items-center gap-3 text-[13px] text-white/40 select-none">
              <button onClick={() => persistRecentOpen(!recentOpen)} className="flex items-center gap-2 hover:text-white/70 transition-colors cursor-pointer">
                <Clock className="size-3.5" />
                {t('classroom.recentClassrooms')}
                <span className="text-[11px] tabular-nums opacity-60">{classrooms.length}</span>
                <motion.div animate={{ rotate: recentOpen ? 180 : 0 }} transition={{ duration: 0.3 }}>
                  <ChevronDown className="size-3.5" />
                </motion.div>
              </button>
              <AnimatePresence initial={false}>
                {!searchOpen ? (
                  <motion.button key="si" ref={searchButtonRef} type="button" onClick={() => { setSearchOpen(true); if (!recentOpen) persistRecentOpen(true); requestAnimationFrame(() => searchInputRef.current?.focus()); }}
                    initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                    className="flex items-center justify-center size-6 rounded-full text-white/30 hover:text-white/60 hover:bg-white/10 transition-colors cursor-pointer">
                    <Search className="size-3.5" />
                  </motion.button>
                ) : (
                  <motion.div key="si2" initial={{ opacity: 0, width: 0 }} animate={{ opacity: 1, width: 200 }} exit={{ opacity: 0, width: 0 }} className="overflow-hidden">
                    <InputGroup className="h-7 text-[12px] rounded-full bg-white/8 border-white/10 shadow-none text-white hover:bg-white/12">
                      <InputGroupInput ref={searchInputRef} value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
                        onKeyDown={e => { if (e.key === 'Escape') { e.preventDefault(); if (searchQuery) setSearchQuery(''); else { setSearchOpen(false); requestAnimationFrame(() => searchButtonRef.current?.focus()); } } }}
                        onBlur={() => { if (!searchQuery) setSearchOpen(false); }}
                        placeholder={t('classroom.searchPlaceholder')} className="h-7 pl-3 placeholder:text-white/25 text-white/80" />
                      {searchQuery && (
                        <InputGroupButton size="icon-xs" onMouseDown={e => e.preventDefault()} onClick={() => { setSearchQuery(''); searchInputRef.current?.focus(); }}>
                          <X />
                        </InputGroupButton>
                      )}
                    </InputGroup>
                  </motion.div>
                )}
              </AnimatePresence>
              <button onClick={triggerFileSelect} disabled={importing} className="group/import grid grid-cols-[auto_0fr] hover:grid-cols-[auto_1fr] items-center gap-1 rounded-full px-1.5 py-0.5 text-[12px] text-white/25 hover:text-white/50 hover:bg-white/8 transition-all duration-200 cursor-pointer">
                <Upload className="size-3" />
                <span className="overflow-hidden opacity-0 group-hover/import:opacity-100 transition-opacity duration-200 whitespace-nowrap">{t('import.classroom')}</span>
              </button>
            </div>
            <div className="flex-1 h-px bg-white/10 group-hover:bg-white/20 transition-colors" />
          </div>
          <AnimatePresence>
            {recentOpen && (
              <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.4 }} className="w-full overflow-hidden">
                {searchQuery.trim() && filteredClassrooms.length === 0 ? (
                  <div className="pt-8 pb-2 text-center text-[13px] text-white/40">{t('classroom.searchEmpty')}</div>
                ) : (
                  <div className="pt-8 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-5 gap-y-8">
                    {filteredClassrooms.map((classroom, i) => (
                      <motion.div key={classroom.id} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
                        <ClassroomCard classroom={classroom} slide={thumbnails[classroom.id]} formatDate={formatDate}
                          onDelete={handleDelete} onRename={handleRename}
                          confirmingDelete={pendingDeleteId === classroom.id}
                          onConfirmDelete={() => confirmDelete(classroom.id)}
                          onCancelDelete={() => setPendingDeleteId(null)}
                          onClick={() => router.push(`/classroom/${classroom.id}`)} />
                      </motion.div>
                    ))}
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      )}

      <div className="mt-auto pt-12 pb-4 text-center text-xs text-white/20">AI Prof — Your Intelligent Classroom</div>
    </div>
  );
}

// ─── Greeting Bar ────────────────────────────────────────────────────────────
const MAX_AVATAR_SIZE = 5 * 1024 * 1024;
function isCustomAvatar(src: string) { return src.startsWith('data:'); }

function GreetingBar() {
  const { t } = useI18n();
  const avatar = useUserProfileStore(s => s.avatar);
  const nickname = useUserProfileStore(s => s.nickname);
  const bio = useUserProfileStore(s => s.bio);
  const setAvatar = useUserProfileStore(s => s.setAvatar);
  const setNickname = useUserProfileStore(s => s.setNickname);
  const setBio = useUserProfileStore(s => s.setBio);
  const [open, setOpen] = useState(false);
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState('');
  const [avatarPickerOpen, setAvatarPickerOpen] = useState(false);
  const nameInputRef = useRef<HTMLInputElement>(null);
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const displayName = nickname || t('profile.defaultNickname');

  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => { if (containerRef.current && !containerRef.current.contains(e.target as Node)) { setOpen(false); setEditingName(false); setAvatarPickerOpen(false); } };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  const startEditName = () => { setNameDraft(nickname); setEditingName(true); setTimeout(() => nameInputRef.current?.focus(), 50); };
  const commitName = () => { setNickname(nameDraft.trim()); setEditingName(false); };
  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > MAX_AVATAR_SIZE) { toast.error(t('profile.fileTooLarge')); return; }
    if (!file.type.startsWith('image/')) { toast.error(t('profile.invalidFileType')); return; }
    const reader = new FileReader();
    reader.onload = () => {
      const img = new window.Image();
      img.onload = () => {
        const canvas = document.createElement('canvas'); canvas.width = 128; canvas.height = 128;
        const ctx = canvas.getContext('2d')!;
        const scale = Math.max(128 / img.width, 128 / img.height);
        ctx.drawImage(img, (128 - img.width * scale) / 2, (128 - img.height * scale) / 2, img.width * scale, img.height * scale);
        setAvatar(canvas.toDataURL('image/jpeg', 0.85));
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  return (
    <div ref={containerRef} className="relative pl-4 pr-2 pt-3.5 pb-1 w-auto">
      <input ref={avatarInputRef} type="file" accept="image/*" className="hidden" onChange={handleAvatarUpload} />
      {!open && (
        <div className="flex items-center gap-2.5 cursor-pointer group rounded-full px-2.5 py-1.5 border border-white/10 text-white/50 hover:text-white/80 hover:bg-white/8 active:scale-[0.97] transition-all" onClick={() => setOpen(true)}>
          <div className="shrink-0 relative">
            <div className="size-8 rounded-full overflow-hidden ring-[1.5px] ring-white/20 group-hover:ring-violet-400/60 transition-all">
              <img src={avatar} alt="" className="size-full object-cover" />
            </div>
            <div className="absolute -bottom-0.5 -right-0.5 size-3.5 rounded-full bg-slate-900 border border-white/20 flex items-center justify-center opacity-60 group-hover:opacity-100 transition-opacity">
              <Pencil className="size-[7px] text-white/70" />
            </div>
          </div>
          <span className="text-[13px] font-semibold text-white/80 group-hover:text-white transition-colors">{t('home.greetingWithName', { name: displayName })}</span>
          <ChevronDown className="size-3 text-white/30 group-hover:text-white/60 transition-colors shrink-0" />
        </div>
      )}
      <AnimatePresence>
        {open && (
          <motion.div initial={{ opacity: 0, y: -4, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -4, scale: 0.97 }} transition={{ duration: 0.2 }} className="absolute left-4 top-3.5 z-50 w-64">
            <div className="rounded-2xl bg-slate-900/95 backdrop-blur-sm ring-1 ring-white/[0.08] shadow-2xl shadow-black/40 px-2.5 py-2">
              <div className="flex items-center gap-2.5 cursor-pointer" onClick={() => { setOpen(false); setEditingName(false); setAvatarPickerOpen(false); }}>
                <div className="shrink-0 relative cursor-pointer" onClick={e => { e.stopPropagation(); setAvatarPickerOpen(!avatarPickerOpen); }}>
                  <div className="size-8 rounded-full overflow-hidden ring-[1.5px] ring-violet-400/60 transition-all">
                    <img src={avatar} alt="" className="size-full object-cover" />
                  </div>
                  <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} className="absolute -bottom-0.5 -right-0.5 size-3.5 rounded-full bg-slate-900 border border-white/20 flex items-center justify-center">
                    <ChevronDown className={cn('size-2 text-white/70 transition-transform duration-200', avatarPickerOpen && 'rotate-180')} />
                  </motion.div>
                </div>
                <div className="flex-1 min-w-0">
                  {editingName ? (
                    <div className="flex items-center gap-1.5" onClick={e => e.stopPropagation()}>
                      <input ref={nameInputRef} value={nameDraft} onChange={e => setNameDraft(e.target.value)}
                        onKeyDown={e => { if (e.key === 'Enter') commitName(); if (e.key === 'Escape') setEditingName(false); }}
                        onBlur={commitName} maxLength={20} placeholder={t('profile.defaultNickname')}
                        className="flex-1 min-w-0 h-6 bg-transparent border-b border-white/30 text-[13px] font-semibold text-white outline-none placeholder:text-white/30" />
                    </div>
                  ) : (
                    <span onClick={e => { e.stopPropagation(); startEditName(); }} className="group/name inline-flex items-center gap-1 cursor-pointer">
                      <span className="text-[13px] font-semibold text-white/80 group-hover/name:text-white transition-colors">{displayName}</span>
                      <Pencil className="size-2.5 text-white/30 opacity-0 group-hover/name:opacity-100 transition-opacity" />
                    </span>
                  )}
                </div>
              </div>
              <div className="pt-2" onClick={e => e.stopPropagation()}>
                <AnimatePresence>
                  {avatarPickerOpen && (
                    <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.15 }} className="overflow-hidden">
                      <div className="p-1 pb-2.5 flex items-center gap-1.5 flex-wrap">
                        {AVATAR_OPTIONS.map(url => (
                          <button key={url} onClick={() => setAvatar(url)} className={cn('size-7 rounded-full overflow-hidden cursor-pointer transition-all hover:scale-110 active:scale-95', avatar === url ? 'ring-2 ring-violet-400 ring-offset-0' : 'hover:ring-1 hover:ring-white/30')}>
                            <img src={url} alt="" className="size-full" />
                          </button>
                        ))}
                        <label className={cn('size-7 rounded-full flex items-center justify-center cursor-pointer transition-all hover:scale-110 active:scale-95 border border-dashed', isCustomAvatar(avatar) ? 'ring-2 ring-violet-400 border-violet-400/60 bg-violet-900/30' : 'border-white/30 text-white/50 hover:border-white/50')} onClick={() => avatarInputRef.current?.click()} title={t('profile.uploadAvatar')}>
                          <ImagePlus className="size-3" />
                        </label>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
                <UITextarea value={bio} onChange={e => setBio(e.target.value)} placeholder={t('profile.bioPlaceholder')} maxLength={200} rows={2}
                  className="resize-none border-white/10 bg-white/5 text-white/80 placeholder:text-white/25 min-h-[72px] !text-[13px] !leading-relaxed placeholder:!text-[11px] focus-visible:ring-1 focus-visible:ring-white/20" />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ─── Classroom Card ───────────────────────────────────────────────────────────
function ClassroomCard({ classroom, slide, formatDate, onDelete, onRename, confirmingDelete, onConfirmDelete, onCancelDelete, onClick }: {
  classroom: StageListItem; slide?: Slide; formatDate: (ts: number) => string;
  onDelete: (id: string, e: React.MouseEvent) => void; onRename: (id: string, newName: string) => void;
  confirmingDelete: boolean; onConfirmDelete: () => void; onCancelDelete: () => void; onClick: () => void;
}) {
  const { t } = useI18n();
  const thumbRef = useRef<HTMLDivElement>(null);
  const [thumbWidth, setThumbWidth] = useState(0);
  const [editing, setEditing] = useState(false);
  const [nameDraft, setNameDraft] = useState('');
  const nameInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const el = thumbRef.current; if (!el) return;
    const ro = new ResizeObserver(([entry]) => setThumbWidth(Math.round(entry.contentRect.width)));
    ro.observe(el); return () => ro.disconnect();
  }, []);
  useEffect(() => { if (editing) nameInputRef.current?.focus(); }, [editing]);

  const startRename = (e: React.MouseEvent) => { e.stopPropagation(); setNameDraft(classroom.name); setEditing(true); };
  const commitRename = () => { if (!editing) return; const trimmed = nameDraft.trim(); if (trimmed && trimmed !== classroom.name) onRename(classroom.id, trimmed); setEditing(false); };

  return (
    <div className="group cursor-pointer" onClick={confirmingDelete ? undefined : onClick}>
      <div ref={thumbRef} className="relative w-full aspect-[16/9] rounded-2xl bg-slate-800/80 overflow-hidden transition-transform duration-200 group-hover:scale-[1.02]">
        {slide && thumbWidth > 0 ? (
          <ThumbnailSlide slide={slide} size={thumbWidth} viewportSize={slide.viewportSize ?? 1000} viewportRatio={slide.viewportRatio ?? 0.5625} />
        ) : !slide ? (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="size-12 rounded-2xl bg-gradient-to-br from-violet-900/30 to-blue-900/30 flex items-center justify-center">
              <span className="text-xl opacity-50">📄</span>
            </div>
          </div>
        ) : null}
        {classroom.interactiveMode && (
          <Tooltip>
            <TooltipTrigger asChild>
              <span onClick={e => e.stopPropagation()} className="absolute bottom-2 left-2 inline-flex items-center justify-center size-5 rounded-full bg-slate-900/60 text-cyan-300 backdrop-blur-sm shadow-sm ring-1 ring-cyan-500/30 z-10">
                <Atom className="size-3" />
              </span>
            </TooltipTrigger>
            <TooltipContent side="top" align="start" sideOffset={-4} collisionPadding={0} className="text-xs">{t('toolbar.interactiveModeLabel')}</TooltipContent>
          </Tooltip>
        )}
        <AnimatePresence>
          {!confirmingDelete && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }}>
              <Button size="icon" variant="ghost" className="absolute top-2 right-2 size-7 opacity-0 group-hover:opacity-100 transition-opacity bg-black/30 hover:bg-destructive/80 text-white hover:text-white backdrop-blur-sm rounded-full" onClick={e => { e.stopPropagation(); onDelete(classroom.id, e); }}>
                <Trash2 className="size-3.5" />
              </Button>
              <Button size="icon" variant="ghost" className="absolute top-2 right-11 size-7 opacity-0 group-hover:opacity-100 transition-opacity bg-black/30 hover:bg-black/50 text-white hover:text-white backdrop-blur-sm rounded-full" onClick={startRename}>
                <Pencil className="size-3.5" />
              </Button>
            </motion.div>
          )}
        </AnimatePresence>
        <AnimatePresence>
          {confirmingDelete && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }}
              className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-black/50 backdrop-blur-[6px]" onClick={e => e.stopPropagation()}>
              <span className="text-[13px] font-medium text-white/90">{t('classroom.deleteConfirmTitle')}?</span>
              <div className="flex gap-2">
                <button className="px-3.5 py-1 rounded-lg text-[12px] font-medium bg-white/15 text-white/80 hover:bg-white/25 transition-colors" onClick={onCancelDelete}>{t('common.cancel')}</button>
                <button className="px-3.5 py-1 rounded-lg text-[12px] font-medium bg-red-500/90 text-white hover:bg-red-500 transition-colors" onClick={onConfirmDelete}>{t('classroom.delete')}</button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      <div className="mt-2.5 px-1 flex items-center gap-2">
        <span className="shrink-0 inline-flex items-center rounded-full bg-white/8 border border-white/10 px-2 py-0.5 text-[11px] font-medium text-white/50">
          {classroom.sceneCount} {t('classroom.slides')} · {formatDate(classroom.updatedAt)}
        </span>
        {editing ? (
          <div className="flex-1 min-w-0" onClick={e => e.stopPropagation()}>
            <input ref={nameInputRef} value={nameDraft} onChange={e => setNameDraft(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') commitRename(); if (e.key === 'Escape') setEditing(false); }}
              onBlur={commitRename} maxLength={100} placeholder={t('classroom.renamePlaceholder')}
              className="w-full bg-transparent border-b border-violet-400/60 text-[15px] font-medium text-white/90 outline-none placeholder:text-white/30" />
          </div>
        ) : (
          <Tooltip>
            <TooltipTrigger asChild>
              <p className="font-medium text-[15px] truncate text-white/80 min-w-0 cursor-text" onDoubleClick={startRename}>{classroom.name}</p>
            </TooltipTrigger>
            <TooltipContent side="bottom" sideOffset={4} className="!max-w-[min(90vw,32rem)] break-words whitespace-normal">
              <div className="flex items-center gap-1.5">
                <span className="break-all">{classroom.name}</span>
                <button className="shrink-0 p-0.5 rounded hover:bg-foreground/10 transition-colors" onClick={e => { e.stopPropagation(); navigator.clipboard.writeText(classroom.name); toast.success(t('classroom.nameCopied')); }}>
                  <Copy className="size-3 opacity-60" />
                </button>
              </div>
            </TooltipContent>
          </Tooltip>
        )}
      </div>
    </div>
  );
}

export default function Page() { return <HomePage />; }
