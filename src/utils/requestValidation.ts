import type { AirQualityData, HouseholdProfile } from '../types.ts';
import {
  isCommuteMode,
  isCookingFuel,
  isHeatingSource,
  isHomeType,
  isSensitivityGroup,
} from './storage.ts';
import {
  createUnionGuard,
  isFiniteNumber,
  isRecord,
  readFiniteNumber,
  readTrimmedString,
} from './typeGuards.ts';

type InversionRisk = AirQualityData['inversionRisk'];

export interface ValidatedChatPayload {
  messages: Array<{ role: 'user' | 'assistant'; content: string }>;
  profile?: Partial<HouseholdProfile>;
  airQuality?: Partial<AirQualityData>;
}

export interface ValidatedPlanPayload {
  profile: HouseholdProfile;
  airQuality: AirQualityData;
  focusNote?: string;
}

const isChatRole = createUnionGuard(['user', 'assistant'] as const);
const isInversionRisk = createUnionGuard<readonly InversionRisk[]>([
  'Low',
  'Moderate',
  'High',
  'Severe',
]);

/** Classifies winter thermal inversion severity from US AQI, wind speed, and temperature. */
export function deriveInversionRisk(
  usAqi: number,
  windSpeedKmh: number,
  temperatureC: number
): InversionRisk {
  const safeAqi = isFiniteNumber(usAqi) ? usAqi : 0;
  const safeWind = isFiniteNumber(windSpeedKmh) ? windSpeedKmh : 10;
  const safeTemp = isFiniteNumber(temperatureC) ? temperatureC : 15;

  if (safeAqi >= 200 || (safeAqi >= 150 && safeWind <= 6)) return 'Severe';
  if (safeAqi >= 120 || (safeWind <= 8 && safeTemp <= 10)) return 'High';
  if (safeAqi >= 75) return 'Moderate';
  return 'Low';
}

/** Validates and normalizes the `city` query parameter for `/api/air-quality`. */
export function validateCityQuery(raw: unknown): { city?: string; error?: string } {
  const city = typeof raw === 'string' ? raw.trim() : 'New Delhi';
  if (!city || city.length > 80) {
    return { error: 'Please provide a valid city name (1–80 characters).' };
  }
  if (/[\r\n\t<>`{}[\]\\]/.test(city)) {
    return { error: 'City name contains invalid characters.' };
  }
  return { city };
}

function extractBoundedString(
  raw: Record<string, unknown>,
  key: string,
  maxLen = 80
): string | undefined {
  const value = raw[key];
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim().slice(0, maxLen);
  return trimmed.length > 0 ? trimmed : undefined;
}

function extractPartialProfile(raw: unknown): Partial<HouseholdProfile> | undefined {
  if (!isRecord(raw)) return undefined;
  const rawSize = raw.householdSize;
  return {
    city: extractBoundedString(raw, 'city'),
    country: extractBoundedString(raw, 'country'),
    householdSize: isFiniteNumber(rawSize)
      ? Math.max(1, Math.min(20, Math.round(rawSize)))
      : undefined,
    sensitivities: Array.isArray(raw.sensitivities)
      ? raw.sensitivities.filter(isSensitivityGroup)
      : undefined,
    commuteMode: isCommuteMode(raw.commuteMode) ? raw.commuteMode : undefined,
    heatingSource: isHeatingSource(raw.heatingSource) ? raw.heatingSource : undefined,
    cookingFuel: isCookingFuel(raw.cookingFuel) ? raw.cookingFuel : undefined,
    homeType: isHomeType(raw.homeType) ? raw.homeType : undefined,
  };
}

function extractPartialAirQuality(raw: unknown): Partial<AirQualityData> | undefined {
  if (!isRecord(raw)) return undefined;
  return {
    city: extractBoundedString(raw, 'city'),
    country: extractBoundedString(raw, 'country'),
    usAqi: isFiniteNumber(raw.usAqi) ? raw.usAqi : undefined,
    pm25: isFiniteNumber(raw.pm25) ? raw.pm25 : undefined,
    pm10: isFiniteNumber(raw.pm10) ? raw.pm10 : undefined,
    no2: isFiniteNumber(raw.no2) ? raw.no2 : undefined,
    temperatureC: isFiniteNumber(raw.temperatureC) ? raw.temperatureC : undefined,
    windSpeedKmh: isFiniteNumber(raw.windSpeedKmh) ? raw.windSpeedKmh : undefined,
    inversionRisk: isInversionRisk(raw.inversionRisk) ? raw.inversionRisk : undefined,
  };
}

/** Validates and trims incoming chat messages and optional household/air context. */
export function validateChatPayload(body: unknown): {
  data?: ValidatedChatPayload;
  error?: string;
} {
  if (!isRecord(body)) {
    return { error: 'Invalid request payload.' };
  }
  if (!Array.isArray(body.messages)) {
    return { error: 'Please enter a question for the Clean-Air Assistant.' };
  }

  const normalized: Array<{ role: 'user' | 'assistant'; content: string }> = [];
  for (const item of body.messages.slice(-12)) {
    if (!isRecord(item)) continue;
    const role = isChatRole(item.role) ? item.role : null;
    const content = typeof item.content === 'string' ? item.content.trim().slice(0, 2000) : '';
    if (role && content) {
      normalized.push({ role, content });
    }
  }

  if (!normalized.some((m) => m.role === 'user')) {
    return { error: 'Please enter a question for the Clean-Air Assistant.' };
  }

  return {
    data: {
      messages: normalized,
      profile: extractPartialProfile(body.profile),
      airQuality: extractPartialAirQuality(body.airQuality),
    },
  };
}

/** Validates and clamps incoming action-plan requests for `/api/assistant/plan`. */
export function validatePlanPayload(body: unknown): {
  data?: ValidatedPlanPayload;
  error?: string;
} {
  if (!isRecord(body) || !isRecord(body.profile) || !isRecord(body.airQuality)) {
    return { error: 'Household profile and air quality data are required.' };
  }

  const city = readTrimmedString(body.airQuality, 'city', '');
  if (!city) {
    return { error: 'Air quality city information is required.' };
  }

  const rawNote = typeof body.focusNote === 'string' ? body.focusNote.trim() : '';
  const focusNote = rawNote ? rawNote.slice(0, 300) : undefined;
  const rawSize = readFiniteNumber(body.profile, 'householdSize', 3);

  const profile: HouseholdProfile = {
    city: readTrimmedString(body.profile, 'city', city),
    country: readTrimmedString(body.profile, 'country', ''),
    latitude: readFiniteNumber(body.profile, 'latitude', 0),
    longitude: readFiniteNumber(body.profile, 'longitude', 0),
    householdSize: Math.max(1, Math.min(20, Math.round(rawSize))),
    sensitivities: Array.isArray(body.profile.sensitivities)
      ? body.profile.sensitivities.filter(isSensitivityGroup)
      : [],
    commuteMode: isCommuteMode(body.profile.commuteMode) ? body.profile.commuteMode : 'petrol_car',
    heatingSource: isHeatingSource(body.profile.heatingSource)
      ? body.profile.heatingSource
      : 'electric_space_heater',
    cookingFuel: isCookingFuel(body.profile.cookingFuel) ? body.profile.cookingFuel : 'gas_stove',
    homeType: isHomeType(body.profile.homeType) ? body.profile.homeType : 'apartment_sealed',
  };

  const usAqi = readFiniteNumber(body.airQuality, 'usAqi', 120);
  const windSpeedKmh = readFiniteNumber(body.airQuality, 'windSpeedKmh', 8);
  const temperatureC = readFiniteNumber(body.airQuality, 'temperatureC', 8);

  const airQuality: AirQualityData = {
    city,
    country: readTrimmedString(body.airQuality, 'country', ''),
    latitude: readFiniteNumber(body.airQuality, 'latitude', 0),
    longitude: readFiniteNumber(body.airQuality, 'longitude', 0),
    usAqi,
    pm25: readFiniteNumber(body.airQuality, 'pm25', 45),
    pm10: readFiniteNumber(body.airQuality, 'pm10', 70),
    no2: readFiniteNumber(body.airQuality, 'no2', 30),
    temperatureC,
    windSpeedKmh,
    humidityPct: readFiniteNumber(body.airQuality, 'humidityPct', 65),
    inversionRisk: deriveInversionRisk(usAqi, windSpeedKmh, temperatureC),
    updatedAt: readTrimmedString(body.airQuality, 'updatedAt', new Date().toISOString()),
    source: body.airQuality.source === 'live' ? 'live' : 'seasonal_model',
    hourly: Array.isArray(body.airQuality.hourly) ? body.airQuality.hourly : [],
  };

  return { data: { profile, airQuality, focusNote } };
}
