import type { AiGeneratedPlan, AirQualityData, HouseholdProfile } from '../types';
import { isFiniteNumber, isNonEmptyString, isRecord } from '../utils/typeGuards';

function extractErrorMessage(payload: unknown, fallback: string): string {
  if (isRecord(payload) && isNonEmptyString(payload.error)) {
    return payload.error.trim();
  }
  return fallback;
}

function isAirQualityData(value: unknown): value is AirQualityData {
  if (!isRecord(value)) return false;
  return (
    typeof value.city === 'string' &&
    isFiniteNumber(value.usAqi) &&
    isFiniteNumber(value.pm25) &&
    Array.isArray(value.hourly)
  );
}

function isAiGeneratedPlan(value: unknown): value is AiGeneratedPlan {
  if (!isRecord(value)) return false;
  return (
    typeof value.summary === 'string' &&
    Array.isArray(value.routines) &&
    Array.isArray(value.indoorPriorityHacks) &&
    isRecord(value.communityAction)
  );
}

/** Fetches live or fallback air-quality telemetry for a city name. */
export async function fetchAirQualityByCity(
  cityName: string,
  signal?: AbortSignal
): Promise<AirQualityData> {
  const res = await fetch(`/api/air-quality?city=${encodeURIComponent(cityName)}`, { signal });
  const payload: unknown = await res.json();
  if (!res.ok) {
    throw new Error(extractErrorMessage(payload, `Could not fetch air quality for ${cityName}.`));
  }
  if (!isAirQualityData(payload)) {
    throw new Error(`Received incomplete air quality data for ${cityName}.`);
  }
  return payload;
}

/** Sends a conversation turn to the Gemini clean-air assistant endpoint. */
export async function sendAssistantChatMessage(params: {
  messages: Array<{ role: 'user' | 'assistant'; content: string }>;
  profile: HouseholdProfile;
  airQuality: AirQualityData;
  signal?: AbortSignal;
}): Promise<string> {
  const res = await fetch('/api/assistant/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal: params.signal,
    body: JSON.stringify({
      messages: params.messages,
      profile: params.profile,
      airQuality: params.airQuality,
    }),
  });
  const payload: unknown = await res.json();
  if (!res.ok) {
    throw new Error(
      extractErrorMessage(payload, 'Unable to get a response from the Clean-Air Assistant.')
    );
  }
  if (!isRecord(payload) || typeof payload.reply !== 'string') {
    throw new Error('The assistant returned an invalid response.');
  }
  return payload.reply;
}

/** Requests a structured daily smog action plan tailored to household profile and telemetry. */
export async function requestTailoredActionPlan(params: {
  profile: HouseholdProfile;
  airQuality: AirQualityData;
  focusNote?: string;
  signal?: AbortSignal;
}): Promise<AiGeneratedPlan> {
  const res = await fetch('/api/assistant/plan', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal: params.signal,
    body: JSON.stringify({
      profile: params.profile,
      airQuality: params.airQuality,
      focusNote: params.focusNote,
    }),
  });
  const payload: unknown = await res.json();
  if (!res.ok) {
    throw new Error(
      extractErrorMessage(payload, 'Could not generate a tailored action plan right now.')
    );
  }
  if (!isRecord(payload) || !isAiGeneratedPlan(payload.plan)) {
    throw new Error('Received an incomplete action plan from the server.');
  }
  return payload.plan;
}
