import { type CityPreset, findCityPreset } from '../data/presets.ts';
import type { AirQualityData } from '../types.ts';
import { deriveInversionRisk } from '../utils/serverHelpers.ts';
import {
  isFiniteNumber,
  isRecord,
  readFiniteNumber,
  readTrimmedString,
} from '../utils/typeGuards.ts';

interface AirQualityLookupResult {
  status: number;
  payload?: AirQualityData;
  error?: string;
}

interface ResolvedLocation {
  city: string;
  country: string;
  latitude: number;
  longitude: number;
}

interface AirQualityLookupOptions {
  fetchFn?: typeof fetch;
  bypassCache?: boolean;
}

interface CacheEntry {
  expiresAt: number;
  payload: AirQualityData;
}

const CACHE_TTL_MS = 2 * 60 * 1000;
const MAX_CACHE_ENTRIES = 50;
const airQualityCache = new Map<string, CacheEntry>();

/** Clears the in-memory air-quality telemetry cache (primarily for tests). */
export function clearAirQualityCache(): void {
  airQualityCache.clear();
}

async function fetchJsonWithTimeout(
  url: string,
  fetchFn: typeof fetch,
  timeoutMs = 4500
): Promise<unknown> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetchFn(url, { signal: controller.signal });
    if (!res.ok) {
      throw new Error(`Upstream HTTP ${res.status}`);
    }
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

function isValidCoordinate(lat: number, lon: number): boolean {
  return (
    isFiniteNumber(lat) &&
    isFiniteNumber(lon) &&
    lat >= -90 &&
    lat <= 90 &&
    lon >= -180 &&
    lon <= 180
  );
}

function parseFirstGeocodingMatch(raw: unknown): ResolvedLocation | null {
  if (!isRecord(raw) || !Array.isArray(raw.results) || raw.results.length === 0) {
    return null;
  }
  const first = raw.results[0];
  if (!isRecord(first)) return null;

  const latitude = first.latitude;
  const longitude = first.longitude;
  const city = readTrimmedString(first, 'name', '');
  if (!city || !isFiniteNumber(latitude) || !isFiniteNumber(longitude)) {
    return null;
  }
  if (!isValidCoordinate(latitude, longitude)) return null;

  return {
    city,
    country: readTrimmedString(first, 'country', ''),
    latitude,
    longitude,
  };
}

function readStringArray(record: Record<string, unknown> | null, key: string): string[] {
  if (!record || !Array.isArray(record[key])) return [];
  return record[key].filter((item): item is string => typeof item === 'string');
}

function readNumberArray(record: Record<string, unknown> | null, key: string): number[] {
  if (!record || !Array.isArray(record[key])) return [];
  return record[key].map((item) => (isFiniteNumber(item) ? item : Number.NaN));
}

function writeCache(cacheKey: string, payload: AirQualityData): void {
  if (airQualityCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = airQualityCache.keys().next().value;
    if (oldestKey !== undefined) {
      airQualityCache.delete(oldestKey);
    }
  }
  airQualityCache.set(cacheKey, {
    expiresAt: Date.now() + CACHE_TTL_MS,
    payload,
  });
}

async function resolveCityLocation(
  cityQuery: string,
  matchedPreset: CityPreset | undefined,
  fetchFn: typeof fetch
): Promise<ResolvedLocation | null> {
  if (matchedPreset) {
    return {
      city: matchedPreset.city,
      country: matchedPreset.country,
      latitude: matchedPreset.latitude,
      longitude: matchedPreset.longitude,
    };
  }
  const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
    cityQuery
  )}&count=1&language=en&format=json`;
  const geoRaw = await fetchJsonWithTimeout(geoUrl, fetchFn);
  return parseFirstGeocodingMatch(geoRaw);
}

function normalizeAirQualityPayload(
  location: ResolvedLocation,
  aqRaw: unknown,
  weatherRaw: unknown
): AirQualityData {
  const aqCurrent = isRecord(aqRaw) && isRecord(aqRaw.current) ? aqRaw.current : null;
  const aqHourly = isRecord(aqRaw) && isRecord(aqRaw.hourly) ? aqRaw.hourly : null;
  const weatherCurrent =
    isRecord(weatherRaw) && isRecord(weatherRaw.current) ? weatherRaw.current : null;

  const usAqi = Math.round(readFiniteNumber(aqCurrent, 'us_aqi', 85));
  const pm25 = Math.round(readFiniteNumber(aqCurrent, 'pm2_5', 28) * 10) / 10;
  const pm10 = Math.round(readFiniteNumber(aqCurrent, 'pm10', 45) * 10) / 10;
  const no2 = Math.round(readFiniteNumber(aqCurrent, 'nitrogen_dioxide', 22) * 10) / 10;
  const temperatureC = Math.round(readFiniteNumber(weatherCurrent, 'temperature_2m', 8));
  const windSpeedKmh = Math.round(readFiniteNumber(weatherCurrent, 'wind_speed_10m', 9));
  const humidityPct = Math.round(readFiniteNumber(weatherCurrent, 'relative_humidity_2m', 65));

  const times = readStringArray(aqHourly, 'time');
  const hourlyPm25 = readNumberArray(aqHourly, 'pm2_5');
  const hourlyAqi = readNumberArray(aqHourly, 'us_aqi');

  const hourly = times.slice(0, 24).map((iso, idx) => {
    const pointPm25 = isFiniteNumber(hourlyPm25[idx]) ? hourlyPm25[idx] : pm25;
    const pointAqi = isFiniteNumber(hourlyAqi[idx]) ? hourlyAqi[idx] : usAqi;
    return {
      hourLabel: iso.split('T')[1]?.slice(0, 5) ?? `${String(idx).padStart(2, '0')}:00`,
      hourIndex: idx,
      pm25: Math.round(pointPm25 * 10) / 10,
      usAqi: Math.round(pointAqi),
    };
  });

  return {
    city: location.city,
    country: location.country,
    latitude: location.latitude,
    longitude: location.longitude,
    usAqi,
    pm25,
    pm10,
    no2,
    temperatureC,
    windSpeedKmh,
    humidityPct,
    inversionRisk: deriveInversionRisk(usAqi, windSpeedKmh, temperatureC),
    updatedAt: new Date().toISOString(),
    source: 'live',
    hourly,
  };
}

/** Fetches live Open-Meteo air quality & weather telemetry, falling back to preset winter baselines when offline. */
export async function lookupCityAirQuality(
  cityQuery: string,
  options: AirQualityLookupOptions = {}
): Promise<AirQualityLookupResult> {
  const fetchFn = options.fetchFn ?? fetch;
  const cacheKey = cityQuery.trim().toLowerCase();

  if (!options.bypassCache) {
    const cached = airQualityCache.get(cacheKey);
    if (cached && Date.now() < cached.expiresAt) {
      return { status: 200, payload: cached.payload };
    }
  }

  const matchedPreset = findCityPreset(cityQuery);

  try {
    const location = await resolveCityLocation(cityQuery, matchedPreset, fetchFn);
    if (!location) {
      return {
        status: 404,
        error: `Could not locate "${cityQuery}". Try a major city name such as New Delhi, Lahore, Salt Lake City, Krakow, or Milan.`,
      };
    }

    const aqUrl =
      `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${location.latitude}&longitude=${location.longitude}` +
      `&current=us_aqi,pm2_5,pm10,nitrogen_dioxide&hourly=pm2_5,us_aqi&forecast_days=1&timezone=auto`;
    const weatherUrl =
      `https://api.open-meteo.com/v1/forecast?latitude=${location.latitude}&longitude=${location.longitude}` +
      `&current=temperature_2m,relative_humidity_2m,wind_speed_10m&timezone=auto`;

    const [aqRaw, weatherRaw] = await Promise.all([
      fetchJsonWithTimeout(aqUrl, fetchFn),
      fetchJsonWithTimeout(weatherUrl, fetchFn),
    ]);

    const payload = normalizeAirQualityPayload(location, aqRaw, weatherRaw);
    writeCache(cacheKey, payload);
    return { status: 200, payload };
  } catch {
    if (matchedPreset) {
      return {
        status: 200,
        payload: {
          ...matchedPreset.fallbackAir,
          updatedAt: new Date().toISOString(),
        },
      };
    }
    return {
      status: 503,
      error: `Live air-quality telemetry for "${cityQuery}" is temporarily unavailable. Select a featured winter-smog city or retry shortly.`,
    };
  }
}
