'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'motion/react';
import {
  Clock, ChevronLeft, ChevronRight, CheckCircle2, XCircle,
  AlertTriangle, Loader2, RotateCcw, ArrowLeft, GraduationCap,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { db } from '@/lib/utils/database';
import type { Scene, QuizContent, QuizQuestion } from '@/lib/types/stage';
import { gradeChoiceQuestions } from '@/lib/quiz/grading';
import { getCurrentModelConfig } from '@/lib/utils/model-config';
import { ThemeProvider } from '@/lib/hooks/use-theme';
import { useStudentProgressStore } from '@/lib/store/student-progress';
import { toast } from 'sonner';
import { createLogger } from '@/lib/logger';

const log = createLogger('ExamPage');

interface GradedQuestion {
  question: QuizQuestion;
  userAnswer: string | string[];
  correct: boolean | null;
  earned: number;
  aiComment?: string;
  analysis?: string;
}

export default function ExamPage() {
  return (
    <ThemeProvider>
      <ExamContent />
    </ThemeProvider>
  );
}

function ExamContent() {
  const params = useParams();
  const router = useRouter();
  const stageId = params?.stageId as string;

  const [phase, setPhase] = useState<'loading' | 'intro' | 'exam' | 'grading' | 'results'>('loading');
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [stageName, setStageName] = useState('');
  const [durationMinutes, setDurationMinutes] = useState(45);
  const [answers, setAnswers] = useState<Record<string, string | string[]>>({});
  const [currentIdx, setCurrentIdx] = useState(0);
  const [timeLeft, setTimeLeft] = useState(0);
  const [gradedResults, setGradedResults] = useState<GradedQuestion[]>([]);
  const [weakTopics, setWeakTopics] = useState<string[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Load all quiz questions from the stage
  useEffect(() => {
    if (!stageId) return;
    (async () => {
      try {
        const stage = await db.stages.get(stageId);
        if (!stage) { router.push('/'); return; }
        setStageName(stage.name);

        const scenes: Scene[] = await db.scenes.where('stageId').equals(stageId).sortBy('order');
        const quizScenes = scenes.filter((s) => s.content?.type === 'quiz');
        const allQuestions = quizScenes.flatMap((s) => (s.content as QuizContent).questions);

        if (allQuestions.length === 0) {
          toast.error('No quiz questions found in this classroom.');
          router.back();
          return;
        }

        // Read duration from localStorage (set by configure wizard)
        try {
          const raw = localStorage.getItem('configureForm');
          if (raw) {
            const form = JSON.parse(raw);
            if (form.examDurationMinutes) setDurationMinutes(form.examDurationMinutes);
          }
        } catch { /* ignore */ }

        setQuestions(allQuestions);
        setPhase('intro');
      } catch (err) {
        log.error('Failed to load exam:', err);
        toast.error('Failed to load exam.');
        router.back();
      }
    })();
  }, [stageId, router]);

  const startExam = useCallback(() => {
    setPhase('exam');
    setTimeLeft(durationMinutes * 60);
    setCurrentIdx(0);
    setAnswers({});
  }, [durationMinutes]);

  // Countdown timer
  useEffect(() => {
    if (phase !== 'exam') return;
    timerRef.current = setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          clearInterval(timerRef.current!);
          submitExam();
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => clearInterval(timerRef.current!);
  }, [phase]); // eslint-disable-line react-hooks/exhaustive-deps

  const submitExam = useCallback(async () => {
    clearInterval(timerRef.current!);
    setPhase('grading');

    try {
      const modelConfig = getCurrentModelConfig();
      const headers = {
        'Content-Type': 'application/json',
        'x-model': modelConfig.modelString,
        'x-api-key': modelConfig.apiKey,
        'x-base-url': modelConfig.baseUrl,
        'x-provider-type': modelConfig.providerType ?? '',
      };

      // Grade choice questions locally
      const choiceResults = gradeChoiceQuestions(questions, answers);
      const choiceMap = new Map(choiceResults.map((r) => [r.questionId, r]));

      // Grade short-answer questions via API
      const shortAnswerQs = questions.filter((q) => q.type === 'short_answer');
      const aiResults = await Promise.all(
        shortAnswerQs.map(async (q) => {
          const userAnswer = (answers[q.id] as string) ?? '';
          if (!userAnswer.trim()) {
            return { questionId: q.id, correct: false as const, status: 'incorrect' as const, earned: 0 };
          }
          try {
            const res = await fetch('/api/quiz-grade', {
              method: 'POST',
              headers,
              body: JSON.stringify({ question: q.question, userAnswer, points: q.points ?? 1 }),
            });
            const data = await res.json() as { score: number; comment: string };
            const pts = q.points ?? 1;
            const earned = Math.max(0, Math.min(pts, data.score));
            return { questionId: q.id, correct: earned >= pts * 0.8, status: earned >= pts * 0.8 ? 'correct' as const : 'incorrect' as const, earned, aiComment: data.comment };
          } catch {
            return { questionId: q.id, correct: null, status: 'incorrect' as const, earned: 0 };
          }
        }),
      );

      const allResultsMap = new Map([...choiceResults, ...aiResults].map((r) => [r.questionId, r]));

      const graded: GradedQuestion[] = questions.map((q) => {
        const r = allResultsMap.get(q.id);
        return {
          question: q,
          userAnswer: answers[q.id] ?? '',
          correct: r?.correct ?? null,
          earned: r?.earned ?? 0,
          aiComment: (r as { aiComment?: string })?.aiComment,
          analysis: q.analysis,
        };
      });

      setGradedResults(graded);

      // Identify weak topics (questions answered wrong)
      const wrongQuestions = graded.filter((g) => g.correct === false || g.correct === null);
      const weak = [...new Set(wrongQuestions.map((g) => g.question.question.slice(0, 40)))];
      setWeakTopics(weak);

      // Record score
      const correct = graded.filter((g) => g.correct === true).length;
      useStudentProgressStore.getState().recordScore(`exam_${stageId}`, correct, graded.length);

      setPhase('results');
    } catch (err) {
      log.error('Grading failed:', err);
      toast.error('Grading failed. Showing partial results.');
      setPhase('results');
    }
  }, [questions, answers, stageId]);

  const setAnswer = (qId: string, value: string | string[]) => {
    setAnswers((prev) => ({ ...prev, [qId]: value }));
  };

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60).toString().padStart(2, '0');
    const s = (secs % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  const totalPoints = questions.reduce((s, q) => s + (q.points ?? 1), 0);
  const earnedPoints = gradedResults.reduce((s, g) => s + g.earned, 0);
  const pct = totalPoints > 0 ? Math.round((earnedPoints / totalPoints) * 100) : 0;
  const answeredCount = Object.keys(answers).length;
  const currentQ = questions[currentIdx];

  return (
    <div className="min-h-[100dvh] bg-slate-950 text-white flex flex-col">
      <AnimatePresence mode="wait">

        {/* ── Loading ── */}
        {phase === 'loading' && (
          <motion.div key="loading" className="flex-1 flex items-center justify-center">
            <Loader2 className="size-8 text-white/30 animate-spin" />
          </motion.div>
        )}

        {/* ── Intro ── */}
        {phase === 'intro' && (
          <motion.div key="intro" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
            className="flex-1 flex flex-col items-center justify-center px-4 text-center">
            <div className="size-20 rounded-3xl bg-amber-500/15 border border-amber-500/25 flex items-center justify-center mb-6">
              <GraduationCap className="size-10 text-amber-400" />
            </div>
            <h1 className="text-3xl font-black mb-2">{stageName}</h1>
            <p className="text-white/40 text-sm mb-8">Exam Simulator</p>
            <div className="flex gap-6 mb-10 text-center">
              {[
                { label: 'Questions', value: questions.length },
                { label: 'Duration', value: `${durationMinutes}m` },
                { label: 'Total Points', value: totalPoints },
              ].map((s) => (
                <div key={s.label} className="rounded-2xl border border-white/10 bg-white/5 px-6 py-4 min-w-[100px]">
                  <p className="text-2xl font-black text-white">{s.value}</p>
                  <p className="text-xs text-white/40 mt-1">{s.label}</p>
                </div>
              ))}
            </div>
            <div className="space-y-2 text-sm text-white/40 mb-10 max-w-sm">
              <p>No hints. No pausing. Timer starts when you click Begin.</p>
              <p>Answer all questions before time runs out.</p>
            </div>
            <button onClick={startExam}
              className="px-10 py-4 rounded-2xl bg-amber-500 hover:bg-amber-400 text-white font-bold text-lg transition-all shadow-[0_0_32px_rgba(245,158,11,0.3)] hover:shadow-[0_0_48px_rgba(245,158,11,0.4)] hover:scale-[1.02]">
              Begin Exam
            </button>
            <button onClick={() => router.back()} className="mt-4 text-xs text-white/25 hover:text-white/50 transition-colors">
              ← Back
            </button>
          </motion.div>
        )}

        {/* ── Exam ── */}
        {phase === 'exam' && currentQ && (
          <motion.div key="exam" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex-1 flex flex-col">
            {/* Top bar */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-white/[0.06] bg-slate-950/80 backdrop-blur-xl sticky top-0 z-10">
              <div className="flex items-center gap-3">
                <span className="text-sm text-white/40">{currentIdx + 1} / {questions.length}</span>
                <div className="h-1.5 w-32 rounded-full bg-white/10 overflow-hidden">
                  <div className="h-full rounded-full bg-amber-500 transition-all" style={{ width: `${((currentIdx + 1) / questions.length) * 100}%` }} />
                </div>
              </div>
              <div className={cn('flex items-center gap-2 px-4 py-2 rounded-xl font-mono font-bold text-sm',
                timeLeft < 300 ? 'bg-red-500/20 text-red-300 border border-red-500/30' : 'bg-white/8 text-white/70')}>
                <Clock className="size-4" />
                {formatTime(timeLeft)}
              </div>
              <div className="text-sm text-white/40">{answeredCount}/{questions.length} answered</div>
            </div>

            {/* Question */}
            <div className="flex-1 overflow-y-auto px-4 py-8 max-w-2xl mx-auto w-full">
              <AnimatePresence mode="wait">
                <motion.div key={currentIdx} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} transition={{ duration: 0.2 }}>
                  <div className="mb-6">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-amber-400">
                      {currentQ.type === 'single' ? 'Single Choice' : currentQ.type === 'multiple' ? 'Multiple Choice' : 'Short Answer'} · {currentQ.points ?? 1} pts
                    </span>
                    <p className="text-lg font-semibold text-white mt-2 leading-relaxed">{currentQ.question}</p>
                  </div>

                  {/* Options */}
                  {(currentQ.type === 'single' || currentQ.type === 'multiple') && currentQ.options && (
                    <div className="space-y-2">
                      {currentQ.options.map((opt) => {
                        const isSelected = currentQ.type === 'single'
                          ? answers[currentQ.id] === opt.value
                          : ((answers[currentQ.id] as string[]) ?? []).includes(opt.value);
                        return (
                          <button key={opt.value} onClick={() => {
                            if (currentQ.type === 'single') {
                              setAnswer(currentQ.id, opt.value);
                            } else {
                              const cur = (answers[currentQ.id] as string[]) ?? [];
                              setAnswer(currentQ.id, isSelected ? cur.filter((v) => v !== opt.value) : [...cur, opt.value]);
                            }
                          }}
                            className={cn('w-full flex items-center gap-3 p-4 rounded-2xl border text-left transition-all',
                              isSelected ? 'border-amber-400/60 bg-amber-500/15 text-white' : 'border-white/10 bg-white/[0.03] text-white/70 hover:border-white/20 hover:bg-white/[0.06]')}>
                            <span className={cn('size-7 rounded-lg flex items-center justify-center text-xs font-bold shrink-0',
                              isSelected ? 'bg-amber-500 text-white' : 'bg-white/10 text-white/50')}>
                              {opt.value}
                            </span>
                            <span className="flex-1">{opt.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {currentQ.type === 'short_answer' && (
                    <textarea
                      value={(answers[currentQ.id] as string) ?? ''}
                      onChange={(e) => setAnswer(currentQ.id, e.target.value)}
                      placeholder="Type your answer here..."
                      rows={5}
                      className="w-full rounded-2xl border border-white/10 bg-white/[0.04] text-white placeholder:text-white/25 p-4 text-sm resize-none focus:outline-none focus:border-amber-400/40 focus:ring-2 focus:ring-amber-500/20 transition-all"
                    />
                  )}
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Bottom nav */}
            <div className="sticky bottom-0 flex items-center justify-between px-6 py-4 border-t border-white/[0.06] bg-slate-950/80 backdrop-blur-xl">
              <button onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))} disabled={currentIdx === 0}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-white/10 text-white/50 hover:text-white hover:border-white/20 disabled:opacity-30 transition-all text-sm">
                <ChevronLeft className="size-4" /> Prev
              </button>

              {/* Question navigator dots */}
              <div className="flex gap-1 flex-wrap justify-center max-w-xs">
                {questions.map((q, i) => (
                  <button key={i} onClick={() => setCurrentIdx(i)}
                    className={cn('size-6 rounded-full text-[9px] font-bold transition-all',
                      i === currentIdx ? 'bg-amber-500 text-white' :
                      answers[q.id] ? 'bg-emerald-500/30 text-emerald-300 border border-emerald-500/40' :
                      'bg-white/8 text-white/30 hover:bg-white/15')}>
                    {i + 1}
                  </button>
                ))}
              </div>

              {currentIdx < questions.length - 1 ? (
                <button onClick={() => setCurrentIdx((i) => i + 1)}
                  className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/8 hover:bg-white/15 text-white/70 hover:text-white transition-all text-sm">
                  Next <ChevronRight className="size-4" />
                </button>
              ) : (
                <button onClick={submitExam}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-white font-semibold transition-all text-sm shadow-[0_0_20px_rgba(245,158,11,0.3)]">
                  Submit Exam
                </button>
              )}
            </div>
          </motion.div>
        )}

        {/* ── Grading ── */}
        {phase === 'grading' && (
          <motion.div key="grading" className="flex-1 flex flex-col items-center justify-center gap-4">
            <Loader2 className="size-10 text-amber-400 animate-spin" />
            <p className="text-white/60 text-sm">AI is grading your answers…</p>
            <p className="text-white/30 text-xs">This may take a moment for short-answer questions</p>
          </motion.div>
        )}

        {/* ── Results ── */}
        {phase === 'results' && (
          <motion.div key="results" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex-1 overflow-y-auto">
            {/* Score banner */}
            <div className={cn('px-6 py-10 text-center', pct >= 80 ? 'bg-gradient-to-b from-emerald-950/50' : pct >= 50 ? 'bg-gradient-to-b from-amber-950/50' : 'bg-gradient-to-b from-red-950/50')}>
              <div className="text-6xl font-black mb-2">{pct}%</div>
              <p className={cn('text-lg font-semibold mb-1', pct >= 80 ? 'text-emerald-400' : pct >= 50 ? 'text-amber-400' : 'text-red-400')}>
                {pct >= 80 ? 'Excellent work!' : pct >= 50 ? 'Good effort — keep going!' : 'Needs more practice'}
              </p>
              <p className="text-white/40 text-sm">{earnedPoints} / {totalPoints} points · {gradedResults.filter((g) => g.correct).length}/{questions.length} correct</p>

              <div className="flex gap-3 justify-center mt-6">
                <button onClick={() => router.back()} className="flex items-center gap-2 px-5 py-2.5 rounded-xl border border-white/15 text-white/60 hover:text-white hover:border-white/30 transition-all text-sm">
                  <ArrowLeft className="size-4" /> Back to Classroom
                </button>
                {weakTopics.length > 0 && (
                  <button onClick={() => {
                    // Store weak topics and navigate to home to generate a focused classroom
                    try {
                      const raw = localStorage.getItem('configureForm');
                      const form = raw ? JSON.parse(raw) : {};
                      form.examFocus = weakTopics.slice(0, 5).join(', ');
                      localStorage.setItem('configureForm', JSON.stringify(form));
                    } catch { /* ignore */ }
                    router.push('/');
                    toast.success('Weak topics pre-filled. Generate a new classroom to drill them!');
                  }}
                    className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-semibold transition-all text-sm">
                    <RotateCcw className="size-4" /> Retry Weak Topics
                  </button>
                )}
              </div>
            </div>

            {/* Weak topics */}
            {weakTopics.length > 0 && (
              <div className="px-6 py-4 border-b border-white/[0.06]">
                <p className="text-[11px] font-semibold text-amber-400 uppercase tracking-widest mb-2">Areas to Review</p>
                <div className="flex flex-wrap gap-2">
                  {weakTopics.slice(0, 6).map((t) => (
                    <span key={t} className="px-3 py-1 rounded-full bg-amber-500/15 border border-amber-500/25 text-amber-300 text-xs">{t}…</span>
                  ))}
                </div>
              </div>
            )}

            {/* Per-question breakdown */}
            <div className="px-4 py-6 max-w-2xl mx-auto space-y-4">
              <p className="text-[11px] font-semibold text-white/35 uppercase tracking-widest">Question Breakdown</p>
              {gradedResults.map((g, i) => (
                <div key={g.question.id} className={cn('rounded-2xl border p-4',
                  g.correct === true ? 'border-emerald-500/25 bg-emerald-500/5' :
                  g.correct === false ? 'border-red-500/25 bg-red-500/5' :
                  'border-white/10 bg-white/[0.03]')}>
                  <div className="flex items-start gap-3">
                    <div className={cn('size-6 rounded-full flex items-center justify-center shrink-0 mt-0.5',
                      g.correct === true ? 'bg-emerald-500/20' : g.correct === false ? 'bg-red-500/20' : 'bg-white/10')}>
                      {g.correct === true ? <CheckCircle2 className="size-3.5 text-emerald-400" /> :
                       g.correct === false ? <XCircle className="size-3.5 text-red-400" /> :
                       <AlertTriangle className="size-3.5 text-amber-400" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-white/80 font-medium leading-relaxed">{g.question.question}</p>
                      <div className="mt-2 space-y-1 text-xs">
                        <p className="text-white/40">Your answer: <span className="text-white/60">{Array.isArray(g.userAnswer) ? g.userAnswer.join(', ') : g.userAnswer || '(no answer)'}</span></p>
                        {g.question.answer && g.correct !== true && (
                          <p className="text-emerald-400/80">Correct: {g.question.answer.join(', ')}</p>
                        )}
                        {g.analysis && <p className="text-blue-300/70 mt-1">{g.analysis}</p>}
                        {g.aiComment && <p className="text-violet-300/70 mt-1 italic">{g.aiComment}</p>}
                      </div>
                    </div>
                    <span className={cn('shrink-0 text-sm font-bold', g.correct === true ? 'text-emerald-400' : 'text-red-400')}>
                      {g.earned}/{g.question.points ?? 1}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        )}

      </AnimatePresence>
    </div>
  );
}
