'use client';

import { useEffect, useRef } from 'react';
import { BookOpen, MessageSquare, Flashlight, MousePointer2, Play, Download } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useI18n } from '@/lib/hooks/use-i18n';
import type { LectureNoteEntry } from '@/lib/types/chat';

const ACTION_ICON_ONLY: Record<string, { Icon: typeof Flashlight; style: string }> = {
  spotlight: {
    Icon: Flashlight,
    style:
      'bg-yellow-50 dark:bg-yellow-500/15 border-yellow-300/40 dark:border-yellow-500/30 text-yellow-700 dark:text-yellow-300',
  },
  laser: {
    Icon: MousePointer2,
    style:
      'bg-red-50 dark:bg-red-500/15 border-red-300/40 dark:border-red-500/30 text-red-600 dark:text-red-300',
  },
  play_video: {
    Icon: Play,
    style:
      'bg-yellow-50 dark:bg-yellow-500/15 border-yellow-300/40 dark:border-yellow-500/30 text-yellow-700 dark:text-yellow-300',
  },
};

interface LectureNotesViewProps {
  notes: LectureNoteEntry[];
  currentSceneId?: string | null;
}

export function LectureNotesView({ notes, currentSceneId }: LectureNotesViewProps) {
  const { t } = useI18n();
  const containerRef = useRef<HTMLDivElement>(null);

  const downloadMarkdown = (filename: string, lines: string[]) => {
    const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const downloadCheatsheet = () => {
    const lines: string[] = ['# AI Prof Exam Cheatsheet', ''];
    notes.forEach((note, index) => {
      lines.push(`## ${index + 1}. ${note.sceneTitle}`);
      note.items.forEach((item) => {
        if (item.kind === 'speech') {
          lines.push(`- ${item.text}`);
        }
      });
      lines.push('');
    });
    downloadMarkdown('ai-prof-exam-cheatsheet.md', lines);
  };

  const downloadCrashPlan = () => {
    const lines: string[] = [
      '# AI Prof 24-Hour Crash Plan',
      '',
      '## Priority Sequence',
      '',
    ];

    notes.slice(0, 8).forEach((note, index) => {
      lines.push(`### Block ${index + 1}: ${note.sceneTitle}`);
      lines.push('- Goal: Learn the core concept and one exam-useful pattern.');
      const keyPoint = note.items.find((item) => item.kind === 'speech');
      if (keyPoint && keyPoint.kind === 'speech') {
        lines.push(`- Key Recall: ${keyPoint.text}`);
      }
      lines.push('- Drill: Solve 5 rapid MCQs from this block before moving on.');
      lines.push('- Revision trigger: Re-explain this topic in 2 minutes without notes.');
      lines.push('');
    });

    lines.push('## Final 30-Minute Sprint');
    lines.push('- Revisit only mistakes and weak-topic flags.');
    lines.push('- Attempt one mixed timed set.');
    lines.push('- End with a 1-page formula + facts pass.');
    lines.push('');

    downloadMarkdown('ai-prof-crash-plan.md', lines);
  };

  const downloadAnswerTemplate = () => {
    const lines: string[] = [
      '# AI Prof Answer-Writing Templates',
      '',
      '## 1) 3-Step Concept Answer',
      '1. Define the concept in one clean line.',
      '2. Explain mechanism/logic in 2-3 bullet points.',
      '3. Add one example or exam-level application.',
      '',
      '## 2) Numerical / Problem-Solving Template',
      '- Given data:',
      '- Formula(s):',
      '- Substitution:',
      '- Final answer with unit:',
      '- Common trap avoided:',
      '',
      '## 3) Long Answer (UPSC/Board Style)',
      '- Intro (2 lines): context + scope',
      '- Body: 3-5 headed points with evidence/examples',
      '- Conclusion: implication + forward path',
      '',
      '## Topic-Specific Prompts From This Lesson',
      '',
    ];

    notes.slice(0, 6).forEach((note, index) => {
      lines.push(`${index + 1}. Explain ${note.sceneTitle} with one diagram/table if possible.`);
    });
    lines.push('');

    downloadMarkdown('ai-prof-answer-template.md', lines);
  };

  const downloadWeeklyReport = () => {
    const lines: string[] = [
      '# AI Prof Weekly Mentor Report',
      '',
      '## Snapshot',
      `- Total lesson blocks covered: ${notes.length}`,
      `- Core focus areas captured: ${notes.slice(0, 5).map((n) => n.sceneTitle).join(', ') || 'N/A'}`,
      '',
      '## Strength Indicators',
      '- Engagement with multi-modal explanations (speech + visual actions).',
      '- Progress in structured revision workflows.',
      '',
      '## Weak-Topic Alerts',
      '- Review sections where recall confidence drops or mistakes repeat.',
      '- Add targeted drills for problem-heavy concepts.',
      '',
      '## Suggested Mentor Intervention',
      '- Conduct one 10-minute viva on weak concepts this week.',
      '- Recheck solved examples before timed practice.',
      '',
    ];
    downloadMarkdown('ai-prof-weekly-mentor-report.md', lines);
  };

  const downloadNextWeekPlan = () => {
    const lines: string[] = [
      '# AI Prof Next-Week Action Plan',
      '',
      '## Weekly Rhythm',
      '- Day 1-2: Concept reinforcement + 20 MCQs',
      '- Day 3-4: Problem drills + spot-the-error challenge',
      '- Day 5: Timed viva + recap cheatsheet pass',
      '- Day 6: Mixed revision set',
      '- Day 7: Reflection + weak-topic refresh',
      '',
      '## Topic Queue',
    ];

    notes.slice(0, 7).forEach((note, i) => {
      lines.push(`- ${i + 1}. ${note.sceneTitle}`);
    });

    lines.push('');
    lines.push('## Success Criteria');
    lines.push('- >= 80% accuracy in mixed MCQ sets');
    lines.push('- Can explain each weak topic in under 2 minutes');
    lines.push('- Completes one timed assessment without skipping');
    lines.push('');

    downloadMarkdown('ai-prof-next-week-plan.md', lines);
  };

  // Auto-scroll to the current scene note
  useEffect(() => {
    if (!currentSceneId || !containerRef.current) return;
    const el = containerRef.current.querySelector(`[data-scene-id="${currentSceneId}"]`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [currentSceneId]);

  // Empty state
  if (notes.length === 0) {
    return (
      <div className="h-full flex flex-col items-center justify-center text-center p-6">
        <div className="w-12 h-12 bg-purple-50 dark:bg-purple-900/20 rounded-2xl flex items-center justify-center mb-3 text-purple-300 dark:text-purple-600 ring-1 ring-purple-100 dark:ring-purple-800/30">
          <BookOpen className="w-6 h-6" />
        </div>
        <p className="text-xs font-medium text-gray-500 dark:text-gray-400">
          {t('chat.lectureNotes.empty')}
        </p>
        <p className="text-[10px] text-gray-400 dark:text-gray-500 mt-1">
          {t('chat.lectureNotes.emptyHint')}
        </p>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="flex-1 overflow-y-auto overflow-x-hidden px-3 py-2 scrollbar-hide"
    >
      <div className="sticky top-0 z-20 pb-2 pt-1 bg-white/90 dark:bg-gray-900/90 backdrop-blur supports-[backdrop-filter]:bg-white/70 dark:supports-[backdrop-filter]:bg-gray-900/70">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-1.5">
          <button
            onClick={downloadCheatsheet}
            className="rounded-lg border border-emerald-200/70 dark:border-emerald-700/40 bg-emerald-50 dark:bg-emerald-900/15 text-emerald-700 dark:text-emerald-300 text-xs font-medium px-3 py-2 hover:bg-emerald-100 dark:hover:bg-emerald-900/25 transition-colors inline-flex items-center justify-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" />
            Cheatsheet
          </button>
          <button
            onClick={downloadCrashPlan}
            className="rounded-lg border border-violet-200/70 dark:border-violet-700/40 bg-violet-50 dark:bg-violet-900/15 text-violet-700 dark:text-violet-300 text-xs font-medium px-3 py-2 hover:bg-violet-100 dark:hover:bg-violet-900/25 transition-colors inline-flex items-center justify-center gap-1.5"
          >
            <BookOpen className="w-3.5 h-3.5" />
            Crash Plan
          </button>
          <button
            onClick={downloadAnswerTemplate}
            className="rounded-lg border border-cyan-200/70 dark:border-cyan-700/40 bg-cyan-50 dark:bg-cyan-900/15 text-cyan-700 dark:text-cyan-300 text-xs font-medium px-3 py-2 hover:bg-cyan-100 dark:hover:bg-cyan-900/25 transition-colors inline-flex items-center justify-center gap-1.5"
          >
            <MessageSquare className="w-3.5 h-3.5" />
            Answer Template
          </button>
          <button
            onClick={downloadWeeklyReport}
            className="rounded-lg border border-blue-200/70 dark:border-blue-700/40 bg-blue-50 dark:bg-blue-900/15 text-blue-700 dark:text-blue-300 text-xs font-medium px-3 py-2 hover:bg-blue-100 dark:hover:bg-blue-900/25 transition-colors inline-flex items-center justify-center gap-1.5"
          >
            <BookOpen className="w-3.5 h-3.5" />
            Weekly Report
          </button>
          <button
            onClick={downloadNextWeekPlan}
            className="rounded-lg border border-indigo-200/70 dark:border-indigo-700/40 bg-indigo-50 dark:bg-indigo-900/15 text-indigo-700 dark:text-indigo-300 text-xs font-medium px-3 py-2 hover:bg-indigo-100 dark:hover:bg-indigo-900/25 transition-colors inline-flex items-center justify-center gap-1.5"
          >
            <MessageSquare className="w-3.5 h-3.5" />
            Next-Week Plan
          </button>
        </div>
      </div>

      {notes.map((note, index) => {
        const isCurrent = note.sceneId === currentSceneId;
        const pageNum = index + 1;
        const pageLabel = t('chat.lectureNotes.pageLabel', { n: pageNum });

        return (
          <div
            key={note.sceneId}
            data-scene-id={note.sceneId}
            className={cn(
              'relative mb-3 last:mb-0 rounded-lg px-3 py-2.5 transition-colors duration-200',
              isCurrent
                ? 'bg-purple-50/80 dark:bg-purple-950/25 ring-1 ring-purple-200/60 dark:ring-purple-700/30'
                : 'bg-gray-50/50 dark:bg-gray-800/30',
            )}
          >
            {/* Page label row */}
            <div className="flex items-center gap-2 mb-1.5">
              {/* Timeline dot */}
              <div
                className={cn(
                  'w-2 h-2 rounded-full shrink-0',
                  isCurrent
                    ? 'bg-purple-500 dark:bg-purple-400 shadow-sm shadow-purple-400/40'
                    : 'bg-gray-300 dark:bg-gray-600',
                )}
              />
              <span
                className={cn(
                  'text-[10px] font-semibold tracking-wide',
                  isCurrent
                    ? 'text-purple-600 dark:text-purple-400'
                    : 'text-gray-400 dark:text-gray-500',
                )}
              >
                {pageLabel}
              </span>
              {isCurrent && (
                <span className="text-[9px] font-bold px-1.5 py-px rounded-full bg-purple-100 dark:bg-purple-900/40 text-purple-600 dark:text-purple-300">
                  {t('chat.lectureNotes.currentPage')}
                </span>
              )}
            </div>

            {/* Scene title */}
            <h4 className="text-[13px] font-bold text-gray-800 dark:text-gray-100 mb-1.5 leading-snug pl-4">
              {note.sceneTitle}
            </h4>

            {/* Ordered items: spotlight/laser inline at sentence start, discussion as card */}
            <div className="pl-4 space-y-1">
              {(() => {
                // Build render rows: group inline actions (spotlight/laser) with next speech,
                // but render discussion as its own block
                type Row =
                  | { kind: 'speech'; inlineActions: string[]; text: string }
                  | { kind: 'discussion'; label?: string }
                  | { kind: 'trailing'; inlineActions: string[] };
                const rows: Row[] = [];
                let pendingInline: string[] = [];
                for (const item of note.items) {
                  if (item.kind === 'action' && item.type === 'discussion') {
                    // Flush pending inline actions as trailing if any
                    if (pendingInline.length > 0) {
                      rows.push({
                        kind: 'trailing',
                        inlineActions: pendingInline,
                      });
                      pendingInline = [];
                    }
                    rows.push({ kind: 'discussion', label: item.label });
                  } else if (item.kind === 'action') {
                    pendingInline.push(item.type);
                  } else {
                    rows.push({
                      kind: 'speech',
                      inlineActions: pendingInline,
                      text: item.text,
                    });
                    pendingInline = [];
                  }
                }
                if (pendingInline.length > 0) {
                  rows.push({ kind: 'trailing', inlineActions: pendingInline });
                }
                return rows.map((row, i) => {
                  if (row.kind === 'discussion') {
                    return (
                      <div
                        key={i}
                        className="my-1.5 flex items-start gap-1.5 rounded-md border border-amber-200/60 dark:border-amber-700/30 bg-amber-50/60 dark:bg-amber-900/10 px-2 py-1.5"
                      >
                        <MessageSquare className="w-3 h-3 text-amber-500 dark:text-amber-400 shrink-0 mt-0.5" />
                        <span className="text-[11px] leading-snug text-amber-800 dark:text-amber-300">
                          {row.label}
                        </span>
                      </div>
                    );
                  }
                  const actions = row.kind === 'trailing' ? row.inlineActions : row.inlineActions;
                  return (
                    <p
                      key={i}
                      className="text-[12px] leading-[1.8] text-gray-700 dark:text-gray-300"
                    >
                      {actions.map((a, j) => {
                        const cfg = ACTION_ICON_ONLY[a];
                        if (!cfg) return null;
                        const { Icon, style } = cfg;
                        return (
                          <span
                            key={j}
                            className={cn(
                              'inline-flex items-center justify-center w-4 h-4 rounded-full border align-middle mr-0.5',
                              style,
                            )}
                          >
                            <Icon className="w-2.5 h-2.5" />
                          </span>
                        );
                      })}
                      {row.kind === 'speech' ? row.text : null}
                    </p>
                  );
                });
              })()}
            </div>
          </div>
        );
      })}
    </div>
  );
}
