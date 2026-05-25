'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'motion/react';
import { ArrowLeft, Download, Loader2, TrendingUp, BookOpen, Target, Clock, Bell } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useSessionHistoryStore } from '@/lib/store/session-history';
import { ThemeProvider } from '@/lib/hooks/use-theme';
import { toast } from 'sonner';
import { getCurrentModelConfig } from '@/lib/utils/model-config';

export default function DashboardPage() {
  return (
    <ThemeProvider>
      <DashboardContent />
    </ThemeProvider>
  );
}

function DashboardContent() {
  const router = useRouter();
  const { sessions } = useSessionHistoryStore();
  const [generatingReport, setGeneratingReport] = useState(false);

  // Aggregate stats
  const totalSessions = sessions.length;
  const avgScore = totalSessions > 0
    ? Math.round(sessions.reduce((s, r) => s + r.quizScore, 0) / totalSessions)
    : 0;
  const totalMinutes = Math.round(sessions.reduce((s, r) => s + r.durationMs, 0) / 60000);
  const allWeakTopics = sessions.flatMap((s) => s.weakTopics);
  const weakTopicCounts = allWeakTopics.reduce<Record<string, number>>((acc, t) => {
    acc[t] = (acc[t] ?? 0) + 1;
    return acc;
  }, {});
  const topWeakTopics = Object.entries(weakTopicCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([topic]) => topic);

  const generateReport = async () => {
    if (sessions.length === 0) {
      toast.error('No sessions to report on yet.');
      return;
    }
    setGeneratingReport(true);
    const toastId = toast.loading('Generating parent report…');
    try {
      const modelConfig = getCurrentModelConfig();
      const res = await fetch('/api/generate/parent-report', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-model': modelConfig.modelString,
          'x-api-key': modelConfig.apiKey,
          'x-base-url': modelConfig.baseUrl,
          'x-provider-type': modelConfig.providerType ?? '',
        },
        body: JSON.stringify({ sessions: sessions.slice(0, 10) }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json() as { success: boolean; data: { report: string } };
      if (!data.success) throw new Error('Report generation failed');

      // Download as text file
      const blob = new Blob([data.data.report], { type: 'text/plain' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `ai-prof-report-${new Date().toISOString().slice(0, 10)}.txt`;
      a.click();
      toast.success('Report downloaded!', { id: toastId });
    } catch (err) {
      toast.error('Failed to generate report.', { id: toastId });
    } finally {
      setGeneratingReport(false);
    }
  };

  const statCards = [
    { label: 'Sessions', value: totalSessions, icon: BookOpen, color: 'text-violet-400', bg: 'bg-violet-500/10 border-violet-500/20' },
    { label: 'Avg Score', value: `${avgScore}%`, icon: Target, color: 'text-emerald-400', bg: 'bg-emerald-500/10 border-emerald-500/20' },
    { label: 'Study Time', value: `${totalMinutes}m`, icon: Clock, color: 'text-cyan-400', bg: 'bg-cyan-500/10 border-cyan-500/20' },
    { label: 'Trend', value: sessions.length >= 2 ? (sessions[0].quizScore >= sessions[1].quizScore ? 'Up' : 'Down') : '—', icon: TrendingUp, color: 'text-amber-400', bg: 'bg-amber-500/10 border-amber-500/20' },
  ];

  return (
    <div className="min-h-[100dvh] bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 text-white">
      {/* Header */}
      <div className="sticky top-0 z-10 flex items-center justify-between px-6 py-4 bg-slate-950/80 backdrop-blur-xl border-b border-white/[0.06]">
        <div className="flex items-center gap-3">
          <button onClick={() => router.back()} className="p-2 rounded-lg text-white/50 hover:bg-white/8 hover:text-white transition-all">
            <ArrowLeft className="size-4" />
          </button>
          <h1 className="text-base font-bold">Parent Dashboard</h1>
        </div>
        <button
          onClick={generateReport}
          disabled={generatingReport || sessions.length === 0}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-sm font-semibold transition-all disabled:opacity-40"
        >
          {generatingReport ? <Loader2 className="size-3.5 animate-spin" /> : <Download className="size-3.5" />}
          Weekly Report
        </button>
        <WeeklyReminderButton />      </div>

      <div className="max-w-3xl mx-auto px-4 py-8 space-y-8">
        {/* Stat cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {statCards.map((s, i) => (
            <motion.div key={s.label} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.07 }}
              className={cn('rounded-2xl border p-4', s.bg)}>
              <s.icon className={cn('size-5 mb-2', s.color)} />
              <p className="text-xl font-black text-white">{s.value}</p>
              <p className="text-xs text-white/40 mt-0.5">{s.label}</p>
            </motion.div>
          ))}
        </div>

        {/* Weak topics */}
        {topWeakTopics.length > 0 && (
          <div className="rounded-2xl border border-amber-500/20 bg-amber-500/5 p-5">
            <p className="text-[11px] font-semibold text-amber-400 uppercase tracking-widest mb-3">Needs Attention</p>
            <div className="flex flex-wrap gap-2">
              {topWeakTopics.map((t) => (
                <span key={t} className="px-3 py-1 rounded-full bg-amber-500/15 border border-amber-500/25 text-amber-300 text-xs font-medium">{t}</span>
              ))}
            </div>
          </div>
        )}

        {/* Session history */}
        <div>
          <p className="text-[11px] font-semibold text-white/35 uppercase tracking-widest mb-3">Recent Sessions</p>
          {sessions.length === 0 ? (
            <div className="text-center py-12 text-white/25 text-sm">
              No sessions yet. Complete a classroom to see progress here.
            </div>
          ) : (
            <div className="space-y-2">
              {sessions.slice(0, 20).map((s, i) => (
                <motion.div key={s.id} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.04 }}
                  className="flex items-center gap-4 p-4 rounded-2xl border border-white/[0.06] bg-white/[0.03]">
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-white/90 text-sm truncate">{s.stageName}</p>
                    <p className="text-xs text-white/35 mt-0.5">{new Date(s.date).toLocaleDateString()} · {Math.round(s.durationMs / 60000)}m</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className={cn('text-sm font-bold', s.quizScore >= 80 ? 'text-emerald-400' : s.quizScore >= 50 ? 'text-amber-400' : 'text-red-400')}>
                      {s.quizScore}%
                    </p>
                    <p className="text-[10px] text-white/30 capitalize">{s.difficultyLevel}</p>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Weekly Reminder Button ───────────────────────────────────────────────────
function WeeklyReminderButton() {
  const [enabled, setEnabled] = useState(() => {
    if (typeof window === 'undefined') return false;
    return localStorage.getItem('weeklyReminderEnabled') === 'true';
  });

  const toggle = async () => {
    if (!('Notification' in window)) {
      toast.error('Notifications not supported in this browser.');
      return;
    }
    if (!enabled) {
      const perm = await Notification.requestPermission();
      if (perm !== 'granted') { toast.error('Notification permission denied.'); return; }
      localStorage.setItem('weeklyReminderEnabled', 'true');
      setEnabled(true);
      toast.success('Weekly report reminders enabled!');
      // Demo notification
      setTimeout(() => new Notification('AI Prof — Weekly Report Ready', {
        body: 'Your weekly progress report is ready. Open the dashboard to download it.',
        icon: '/logo-ai-prof.svg',
      }), 3000);
    } else {
      localStorage.removeItem('weeklyReminderEnabled');
      setEnabled(false);
      toast.success('Weekly reminders disabled.');
    }
  };

  return (
    <button
      onClick={toggle}
      className={cn(
        'flex items-center gap-2 px-3 py-2 rounded-xl border text-sm font-medium transition-all',
        enabled
          ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300 hover:bg-emerald-500/25'
          : 'bg-white/8 border-white/15 text-white/50 hover:bg-white/15 hover:text-white',
      )}
      title={enabled ? 'Disable weekly reminders' : 'Enable weekly reminders'}
    >
      <Bell className="size-3.5" />
      {enabled ? 'Reminders On' : 'Remind Me'}
    </button>
  );
}
