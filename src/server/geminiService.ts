import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import type { AirQualityData, HouseholdProfile } from '../types.ts';
import type { ValidatedChatPayload, ValidatedPlanPayload } from '../utils/serverHelpers.ts';

const PLAN_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    summary: { type: Type.STRING },
    smogRiskExplanation: { type: Type.STRING },
    routines: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          period: { type: Type.STRING },
          timeWindow: { type: Type.STRING },
          title: { type: Type.STRING },
          action: { type: Type.STRING },
          category: { type: Type.STRING },
          directImpact: { type: Type.STRING },
          exposureReductionPct: { type: Type.NUMBER },
          dailyCo2SavedKg: { type: Type.NUMBER },
        },
        required: [
          'period',
          'timeWindow',
          'title',
          'action',
          'category',
          'directImpact',
          'exposureReductionPct',
          'dailyCo2SavedKg',
        ],
      },
    },
    indoorPriorityHacks: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          room: { type: Type.STRING },
          whyItMatters: { type: Type.STRING },
        },
        required: ['title', 'room', 'whyItMatters'],
      },
    },
    sustainableSwaps: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          insteadOf: { type: Type.STRING },
          switchTo: { type: Type.STRING },
          directImpact: { type: Type.STRING },
        },
        required: ['title', 'insteadOf', 'switchTo', 'directImpact'],
      },
    },
    communityAction: {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING },
        action: { type: Type.STRING },
        collectiveImpact: { type: Type.STRING },
      },
      required: ['title', 'action', 'collectiveImpact'],
    },
  },
  required: [
    'summary',
    'smogRiskExplanation',
    'routines',
    'indoorPriorityHacks',
    'sustainableSwaps',
    'communityAction',
  ],
};

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error(
      'GEMINI_API_KEY is not configured. Please check your API key in the Settings > Secrets panel.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function generateWithRetry(
  ai: GoogleGenAI,
  params: {
    contents: string;
    systemInstruction: string;
    responseMimeType?: string;
    responseSchema?: unknown;
  }
) {
  const models: Array<{ name: string; useThinking: boolean }> = [
    { name: 'gemini-4-hydrogen', useThinking: true },
    { name: 'gemini-4-hydrogen', useThinking: true },
    { name: 'gemini-3.1-flash-lite', useThinking: false },
  ];

  let lastError: unknown;
  for (let i = 0; i < models.length; i++) {
    const attempt = models[i];
    try {
      const config: Record<string, unknown> = {
        systemInstruction: params.systemInstruction,
      };
      if (attempt.useThinking) {
        config.thinkingConfig = { thinkingLevel: ThinkingLevel.LOW };
      }
      if (params.responseMimeType) {
        config.responseMimeType = params.responseMimeType;
      }
      if (params.responseSchema) {
        config.responseSchema = params.responseSchema;
      }

      return await ai.models.generateContent({
        model: attempt.name,
        contents: params.contents,
        config,
      });
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : '';
      const isTransient =
        msg.includes('503') ||
        msg.includes('UNAVAILABLE') ||
        msg.includes('high demand') ||
        msg.includes('429');
      if (!isTransient || i === models.length - 1) {
        throw err;
      }
      await new Promise((resolve) => setTimeout(resolve, 900 * (i + 1)));
    }
  }
  throw lastError;
}

function buildChatSystemInstruction(
  profile?: Partial<HouseholdProfile>,
  aq?: Partial<AirQualityData>
): string {
  return `You are Vayu, a calm, scientifically accurate, empathetic civic clean-air assistant helping families and communities navigate severe winter smog and urban air pollution.

Current household & local context:
- City: ${aq?.city ?? profile?.city ?? 'Unknown'} (${aq?.country ?? profile?.country ?? ''})
- Current Air Quality: US AQI ${aq?.usAqi ?? 'N/A'}, PM2.5 ${aq?.pm25 ?? 'N/A'} µg/m³, PM10 ${aq?.pm10 ?? 'N/A'} µg/m³, NO₂ ${aq?.no2 ?? 'N/A'} µg/m³, Wind ${aq?.windSpeedKmh ?? 'N/A'} km/h, Temp ${aq?.temperatureC ?? 'N/A'}°C, Inversion Risk: ${aq?.inversionRisk ?? 'Unknown'}
- Household size: ${profile?.householdSize ?? 3}
- Sensitivities: ${profile?.sensitivities?.join(', ') || 'None specified'}
- Primary commute: ${profile?.commuteMode ?? 'Not specified'}
- Home heating: ${profile?.heatingSource ?? 'Not specified'}
- Cooking fuel: ${profile?.cookingFuel ?? 'Not specified'}
- Home type: ${profile?.homeType ?? 'Not specified'}

Guidelines:
1. Give practical, low-emission daily routines, affordable indoor air quality hacks, and realistic sustainable alternatives tailored specifically to their city and household setup.
2. Always include a brief "Direct Impact" explanation quantifying or clearly explaining how each recommendation reduces personal PM2.5 inhalation or neighborhood emissions.
3. Keep responses well-structured, concise (140–240 words), warm, and actionable—use short headings or bullet points, never fear-monger, and never give clinical diagnoses (remind users with severe asthma flare-ups to consult a physician).`;
}

/** Generates a tailored conversational clean-air response grounded in household and local smog telemetry. */
export async function generateChatReply(payload: ValidatedChatPayload): Promise<string> {
  const ai = getGeminiClient();
  const historyText = payload.messages
    .slice(-6)
    .map((m) => `${m.role === 'user' ? 'Family' : 'Vayu'}: ${m.content}`)
    .join('\n\n');

  const response = await generateWithRetry(ai, {
    contents: historyText,
    systemInstruction: buildChatSystemInstruction(payload.profile, payload.airQuality),
  });

  return (response.text ?? '').trim();
}

/** Generates a structured JSON winter smog action plan tailored to household profile and air quality. */
export async function generateRawActionPlan(payload: ValidatedPlanPayload): Promise<string> {
  const ai = getGeminiClient();
  const { profile, airQuality, focusNote } = payload;

  const prompt = `Generate a deeply personalized winter smog & clean-air action plan for this household:
- Location: ${airQuality.city}, ${airQuality.country}
- Live Air Telemetry: US AQI ${airQuality.usAqi}, PM2.5 ${airQuality.pm25} µg/m³, NO₂ ${airQuality.no2} µg/m³, Wind ${airQuality.windSpeedKmh} km/h, Temp ${airQuality.temperatureC}°C, Inversion Risk: ${airQuality.inversionRisk}
- Household size: ${profile.householdSize}
- Vulnerable / Sensitive groups: ${profile.sensitivities.join(', ') || 'General family'}
- Primary commute: ${profile.commuteMode}
- Heating source: ${profile.heatingSource}
- Cooking fuel: ${profile.cookingFuel}
- Home type: ${profile.homeType}
${focusNote ? `- Special household note: ${focusNote}` : ''}

Produce:
1. A 2-sentence executive summary and clear smog risk explanation specific to ${airQuality.city}.
2. Exactly 4 low-emission daily routine actions covering morning, midday, evening, and night, each with a crystal-clear directImpact explanation and realistic exposureReductionPct (5-35) and dailyCo2SavedKg (0.1-4.5).
3. Exactly 3 priority indoor air quality hacks suited to their home type and cooking fuel.
4. Exactly 3 sustainable lifestyle swaps suited to their commute/heating/cooking setup with clear before->after framing and directImpact.
5. One realistic community/neighborhood action they can initiate this week with collectiveImpact.`;

  const response = await generateWithRetry(ai, {
    contents: prompt,
    systemInstruction:
      'You are Vayu, an expert environmental health and low-emission urban living advisor. Return strictly valid JSON matching the requested schema. Ground all numbers in realistic environmental engineering estimates.',
    responseMimeType: 'application/json',
    responseSchema: PLAN_RESPONSE_SCHEMA,
  });

  return (response.text ?? '').trim();
}
