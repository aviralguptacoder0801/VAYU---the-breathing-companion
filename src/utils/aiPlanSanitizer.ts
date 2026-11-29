import type { AiGeneratedPlan, RoutineCategory, RoutineItem, RoutinePeriod } from '../types.ts';
import { createUnionGuard, isFiniteNumber, isRecord, readTrimmedString } from './typeGuards.ts';

/** Runtime guard for allowed routine time-of-day periods. */
export const isRoutinePeriod = createUnionGuard<readonly RoutinePeriod[]>([
  'morning',
  'midday',
  'evening',
  'night',
]);

const isRoutineCategory = createUnionGuard<readonly RoutineCategory[]>([
  'commute',
  'ventilation',
  'indoor_air',
  'cooking',
  'community',
]);

/** Maps upstream Gemini SDK exceptions to safe user-friendly HTTP status codes and messages. */
export function formatGeminiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : 'Unable to reach Gemini right now.';
  if (raw.includes('GEMINI_API_KEY')) {
    return { status: 500, message: raw };
  }
  if (raw.includes('PERMISSION_DENIED') || raw.includes('API_KEY_INVALID')) {
    return {
      status: 403,
      message: 'Please check your Gemini API key in the Settings > Secrets panel and try again.',
    };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return {
      status: 429,
      message: 'Gemini quota limit was reached temporarily. Please wait a moment and retry.',
    };
  }
  if (raw.includes('503') || raw.includes('UNAVAILABLE') || raw.includes('high demand')) {
    return {
      status: 503,
      message: 'Gemini is experiencing a brief demand spike. Please click Retry in a few seconds.',
    };
  }
  try {
    const start = raw.indexOf('{');
    if (start !== -1) {
      const parsed: unknown = JSON.parse(raw.slice(start));
      if (isRecord(parsed) && isRecord(parsed.error) && typeof parsed.error.message === 'string') {
        return { status: 502, message: parsed.error.message };
      }
    }
  } catch {
    // Ignore non-JSON error tails and return generic fallback message
  }
  return {
    status: 502,
    message: 'Unable to reach the Clean-Air Assistant right now. Please try again shortly.',
  };
}

/** Sanitizes and normalizes structured JSON returned by Gemini into a complete AiGeneratedPlan. */
export function sanitizeAiPlan(raw: unknown): AiGeneratedPlan | null {
  if (!isRecord(raw)) return null;

  const summary = readTrimmedString(raw, 'summary', '');
  const smogRiskExplanation = readTrimmedString(raw, 'smogRiskExplanation', '');
  if (!summary) return null;

  const routines: AiGeneratedPlan['routines'] = (Array.isArray(raw.routines) ? raw.routines : [])
    .filter(isRecord)
    .map((r) => {
      const periodStr = typeof r.period === 'string' ? r.period.toLowerCase() : '';
      const catStr = typeof r.category === 'string' ? r.category.toLowerCase() : '';
      const exp = Number(r.exposureReductionPct);
      const co2 = Number(r.dailyCo2SavedKg);
      return {
        period: isRoutinePeriod(periodStr) ? periodStr : 'morning',
        timeWindow: readTrimmedString(r, 'timeWindow', '08:00 – 09:00'),
        title: readTrimmedString(r, 'title', 'Clean-Air Action'),
        action: readTrimmedString(r, 'action', ''),
        category: isRoutineCategory(catStr) ? catStr : 'indoor_air',
        directImpact: readTrimmedString(r, 'directImpact', ''),
        exposureReductionPct: isFiniteNumber(exp) ? Math.min(35, Math.max(5, Math.round(exp))) : 15,
        dailyCo2SavedKg: isFiniteNumber(co2) ? Math.max(0.1, Math.round(co2 * 10) / 10) : 0.8,
      };
    });

  const indoorPriorityHacks = (
    Array.isArray(raw.indoorPriorityHacks) ? raw.indoorPriorityHacks : []
  )
    .filter(isRecord)
    .map((h) => ({
      title: readTrimmedString(h, 'title', 'Indoor Priority'),
      room: readTrimmedString(h, 'room', 'Home'),
      whyItMatters: readTrimmedString(h, 'whyItMatters', ''),
    }));

  const sustainableSwaps = (Array.isArray(raw.sustainableSwaps) ? raw.sustainableSwaps : [])
    .filter(isRecord)
    .map((s) => ({
      title: readTrimmedString(s, 'title', 'Sustainable Swap'),
      insteadOf: readTrimmedString(s, 'insteadOf', ''),
      switchTo: readTrimmedString(s, 'switchTo', ''),
      directImpact: readTrimmedString(s, 'directImpact', ''),
    }));

  const rawCommunity = isRecord(raw.communityAction) ? raw.communityAction : null;

  return {
    summary,
    smogRiskExplanation,
    routines,
    indoorPriorityHacks,
    sustainableSwaps,
    communityAction: {
      title: readTrimmedString(rawCommunity, 'title', 'Neighborhood Clean-Air Check'),
      action: readTrimmedString(rawCommunity, 'action', ''),
      collectiveImpact: readTrimmedString(rawCommunity, 'collectiveImpact', ''),
    },
  };
}

/** Converts AI-generated plan routines into checkable RoutineItem records for Today's Routine. */
export function mapPlanToRoutineItems(
  plan: AiGeneratedPlan,
  idPrefix = `ai-plan-${Date.now()}`
): RoutineItem[] {
  return plan.routines.map((r, idx) => {
    const exposureReductionPct = Math.min(
      35,
      Math.max(5, Math.round(r.exposureReductionPct || 15))
    );
    const dailyCo2SavedKg = Math.max(0.1, Math.round((r.dailyCo2SavedKg || 0.8) * 10) / 10);
    return {
      id: `${idPrefix}-${idx}`,
      period: isRoutinePeriod(r.period) ? r.period : 'morning',
      timeWindow: r.timeWindow,
      title: r.title,
      action: r.action,
      category: isRoutineCategory(r.category) ? r.category : 'indoor_air',
      directImpact: r.directImpact,
      exposureReductionPct,
      dailyPm25AvoidedUg: Math.round(exposureReductionPct * 6),
      dailyCo2SavedKg,
      dailyEmissionPm25Grams: Math.round(dailyCo2SavedKg * 1.4 * 10) / 10,
      isAiGenerated: true,
    };
  });
}
