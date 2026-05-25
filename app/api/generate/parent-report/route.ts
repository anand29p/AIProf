/**
 * Parent Report Generation API
 * Generates a weekly narrative summary from session history.
 */
import { NextRequest } from 'next/server';
import { callLLM } from '@/lib/ai/llm';
import { apiError, apiSuccess } from '@/lib/server/api-response';
import { resolveModelFromRequest } from '@/lib/server/resolve-model';
import { createLogger } from '@/lib/logger';
import type { SessionRecord } from '@/lib/store/session-history';

const log = createLogger('ParentReport API');
export const maxDuration = 60;

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { sessions } = body as { sessions: SessionRecord[] };

    if (!sessions || sessions.length === 0) {
      return apiError('MISSING_REQUIRED_FIELD', 400, 'sessions is required');
    }

    const { model, modelInfo, thinkingConfig } = await resolveModelFromRequest(req, body);

    const avgScore = Math.round(sessions.reduce((s, r) => s + r.quizScore, 0) / sessions.length);
    const totalMinutes = Math.round(sessions.reduce((s, r) => s + r.durationMs, 0) / 60000);
    const allWeakTopics = [...new Set(sessions.flatMap((s) => s.weakTopics))];
    const topics = sessions.map((s) => s.stageName).join(', ');

    const systemPrompt = `You are an AI tutor writing a weekly progress report for a student's parent or mentor.
Write in a warm, professional tone. Be specific and actionable. Keep it under 400 words.
Structure: 1) Summary paragraph, 2) Strengths, 3) Areas to improve, 4) Next-week recommendations.`;

    const userPrompt = `Student progress data:
- Sessions completed: ${sessions.length}
- Topics covered: ${topics}
- Average quiz score: ${avgScore}%
- Total study time: ${totalMinutes} minutes
- Weak areas: ${allWeakTopics.length > 0 ? allWeakTopics.join(', ') : 'None identified'}
- Recent difficulty level: ${sessions[0]?.difficultyLevel ?? 'standard'}

Write the weekly parent/mentor report.`;

    const result = await callLLM(
      {
        model,
        system: systemPrompt,
        prompt: userPrompt,
        maxOutputTokens: Math.min(modelInfo?.outputWindow ?? 4096, 1024),
      },
      'parent-report',
      undefined,
      thinkingConfig,
    );

    log.info('Parent report generated');
    return apiSuccess({ report: result.text });
  } catch (err) {
    log.error('Parent report generation failed:', err);
    return apiError('INTERNAL_ERROR', 500, err instanceof Error ? err.message : String(err));
  }
}
