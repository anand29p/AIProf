/**
 * Flashcard Generation API
 * Converts scene outlines + slide content into Q&A flashcard pairs.
 */
import { NextRequest } from 'next/server';
import { callLLM } from '@/lib/ai/llm';
import { apiError, apiSuccess } from '@/lib/server/api-response';
import { resolveModelFromRequest } from '@/lib/server/resolve-model';
import { createLogger } from '@/lib/logger';

const log = createLogger('Flashcards API');
export const maxDuration = 120;

export interface Flashcard {
  id: string;
  front: string;
  back: string;
  topic: string;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { scenes, languageDirective } = body as {
      scenes: Array<{ title: string; keyPoints?: string[]; content?: string }>;
      languageDirective?: string;
    };

    if (!scenes || scenes.length === 0) {
      return apiError('MISSING_REQUIRED_FIELD', 400, 'scenes is required');
    }

    const { model, modelInfo, thinkingConfig } = await resolveModelFromRequest(req, body);

    const systemPrompt = `You are an expert educator creating spaced-repetition flashcards.
${languageDirective ?? ''}

Rules:
- Each flashcard has a concise FRONT (question or term) and a clear BACK (answer or definition).
- Front should be a single focused question or term — never more than 20 words.
- Back should be the direct answer — 1-3 sentences max.
- Generate 3-5 cards per topic/scene.
- Return ONLY valid JSON: { "cards": [{ "front": "...", "back": "...", "topic": "..." }] }`;

    const userPrompt = `Create flashcards for these lesson topics:\n\n${scenes
      .map((s) => `## ${s.title}\n${(s.keyPoints ?? []).join('\n')}`)
      .join('\n\n')}`;

    const result = await callLLM(
      {
        model,
        system: systemPrompt,
        prompt: userPrompt,
        maxOutputTokens: modelInfo?.outputWindow ?? 4096,
      },
      'flashcards',
      undefined,
      thinkingConfig,
    );

    // Parse JSON from response
    const jsonMatch = result.text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      return apiError('PARSE_ERROR', 500, 'Failed to parse flashcard JSON');
    }

    const parsed = JSON.parse(jsonMatch[0]) as { cards: Array<{ front: string; back: string; topic: string }> };
    const cards: Flashcard[] = parsed.cards.map((c, i) => ({
      id: `fc_${Date.now()}_${i}`,
      front: c.front,
      back: c.back,
      topic: c.topic,
    }));

    log.info(`Generated ${cards.length} flashcards`);
    return apiSuccess({ cards });
  } catch (err) {
    log.error('Flashcard generation failed:', err);
    return apiError('INTERNAL_ERROR', 500, err instanceof Error ? err.message : String(err));
  }
}
