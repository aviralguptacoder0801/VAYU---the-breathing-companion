import assert from 'node:assert/strict';
import test from 'node:test';
import { clearAirQualityCache, lookupCityAirQuality } from './airQualityService';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function buildMockAirAndWeatherFetch(calls: string[]): typeof fetch {
  return async (input) => {
    const url = String(input);
    calls.push(url);

    if (url.includes('geocoding-api.open-meteo.com')) {
      return jsonResponse({
        results: [
          {
            name: 'Kathmandu',
            country: 'Nepal',
            latitude: 27.7172,
            longitude: 85.324,
          },
        ],
      });
    }

    if (url.includes('air-quality-api.open-meteo.com')) {
      return jsonResponse({
        current: {
          us_aqi: 178,
          pm2_5: 106.4,
          pm10: 152.2,
          nitrogen_dioxide: 41.5,
        },
        hourly: {
          time: ['2026-01-10T06:00', '2026-01-10T14:00'],
          pm2_5: [142.3, 68.1],
          us_aqi: [195, 156],
        },
      });
    }

    return jsonResponse({
      current: {
        temperature_2m: 7.4,
        wind_speed_10m: 4.8,
        relative_humidity_2m: 79.2,
      },
    });
  };
}

test('lookupCityAirQuality fetches live preset telemetry and serves subsequent requests from cache', async () => {
  clearAirQualityCache();
  const calls: string[] = [];
  const mockFetch = buildMockAirAndWeatherFetch(calls);

  const first = await lookupCityAirQuality('New Delhi', { fetchFn: mockFetch });
  assert.equal(first.status, 200);
  assert.equal(first.payload?.city, 'New Delhi');
  assert.equal(first.payload?.source, 'live');
  assert.equal(first.payload?.usAqi, 178);
  assert.equal(first.payload?.pm25, 106.4);
  assert.equal(first.payload?.inversionRisk, 'Severe');
  assert.equal(first.payload?.hourly.length, 2);
  assert.equal(calls.length, 2);

  const second = await lookupCityAirQuality('new delhi', { fetchFn: mockFetch });
  assert.equal(second.status, 200);
  assert.equal(second.payload?.usAqi, 178);
  assert.equal(calls.length, 2);
});

test('lookupCityAirQuality geocodes non-preset cities and combines air and weather telemetry', async () => {
  clearAirQualityCache();
  const calls: string[] = [];
  const mockFetch = buildMockAirAndWeatherFetch(calls);

  const result = await lookupCityAirQuality('Kathmandu', { fetchFn: mockFetch });
  assert.equal(result.status, 200);
  assert.equal(result.payload?.city, 'Kathmandu');
  assert.equal(result.payload?.country, 'Nepal');
  assert.equal(result.payload?.temperatureC, 7);
  assert.equal(result.payload?.windSpeedKmh, 5);
  assert.equal(calls.length, 3);
});

test('lookupCityAirQuality returns 404 when geocoding finds no match or invalid coordinates', async () => {
  clearAirQualityCache();

  const emptyResult = await lookupCityAirQuality('AtlantisNowhere', {
    fetchFn: async () => jsonResponse({ results: [] }),
  });
  assert.equal(emptyResult.status, 404);
  assert.match(emptyResult.error ?? '', /Could not locate/i);

  const badCoordResult = await lookupCityAirQuality('BadCoordCity', {
    fetchFn: async () =>
      jsonResponse({
        results: [{ name: 'BadCoordCity', country: 'Test', latitude: 999, longitude: 10 }],
      }),
  });
  assert.equal(badCoordResult.status, 404);
});

test('lookupCityAirQuality falls back to preset winter model when upstream fails and returns 503 for unknown cities', async () => {
  clearAirQualityCache();
  const failingFetch: typeof fetch = async () => {
    throw new Error('Network unreachable');
  };

  const presetFallback = await lookupCityAirQuality('Lahore', { fetchFn: failingFetch });
  assert.equal(presetFallback.status, 200);
  assert.equal(presetFallback.payload?.city, 'Lahore');
  assert.equal(presetFallback.payload?.source, 'seasonal_model');

  const customFailure = await lookupCityAirQuality('Kathmandu', { fetchFn: failingFetch });
  assert.equal(customFailure.status, 503);
  assert.match(customFailure.error ?? '', /temporarily unavailable/i);
});
