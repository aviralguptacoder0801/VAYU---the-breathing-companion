import assert from 'node:assert/strict';
import test from 'node:test';
import { CITY_PRESETS, DEFAULT_PROFILE } from '../data/presets';
import { fetchAirQualityByCity, requestTailoredActionPlan, sendAssistantChatMessage } from './api';

async function withMockFetch(handler: typeof fetch, fn: () => Promise<void>): Promise<void> {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = handler;
  try {
    await fn();
  } finally {
    globalThis.fetch = originalFetch;
  }
}

test('fetchAirQualityByCity returns validated telemetry and rejects malformed payloads', async () => {
  await withMockFetch(
    async () =>
      new Response(JSON.stringify(CITY_PRESETS[0].fallbackAir), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    async () => {
      const data = await fetchAirQualityByCity('New Delhi');
      assert.equal(data.city, 'New Delhi');
      assert.equal(typeof data.usAqi, 'number');
    }
  );

  await withMockFetch(
    async () =>
      new Response(JSON.stringify({ city: 'New Delhi' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    async () => {
      await assert.rejects(
        () => fetchAirQualityByCity('New Delhi'),
        /incomplete air quality data/i
      );
    }
  );

  await withMockFetch(
    async () =>
      new Response(JSON.stringify({ error: 'City not found' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' },
      }),
    async () => {
      await assert.rejects(() => fetchAirQualityByCity('Atlantis'), /City not found/);
    }
  );
});

test('sendAssistantChatMessage extracts reply or surfaces server error message', async () => {
  await withMockFetch(
    async () =>
      new Response(JSON.stringify({ reply: 'Use N95 masks outdoors.' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    async () => {
      const reply = await sendAssistantChatMessage({
        messages: [{ role: 'user', content: 'Mask advice?' }],
        profile: DEFAULT_PROFILE,
        airQuality: CITY_PRESETS[0].fallbackAir,
      });
      assert.equal(reply, 'Use N95 masks outdoors.');
    }
  );

  await withMockFetch(
    async () =>
      new Response(JSON.stringify({ error: 'Rate limit exceeded' }), {
        status: 429,
        headers: { 'Content-Type': 'application/json' },
      }),
    async () => {
      await assert.rejects(
        () =>
          sendAssistantChatMessage({
            messages: [{ role: 'user', content: 'Mask advice?' }],
            profile: DEFAULT_PROFILE,
            airQuality: CITY_PRESETS[0].fallbackAir,
          }),
        /Rate limit exceeded/
      );
    }
  );
});

test('requestTailoredActionPlan extracts plan or rejects incomplete responses', async () => {
  const samplePlan = {
    summary: 'Seal home during morning inversion.',
    smogRiskExplanation: 'High winter PM2.5.',
    routines: [],
    indoorPriorityHacks: [],
    communityAction: { title: 'Pledge', action: 'Act', collectiveImpact: 'Cleaner street' },
  };

  await withMockFetch(
    async () =>
      new Response(JSON.stringify({ plan: samplePlan }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    async () => {
      const plan = await requestTailoredActionPlan({
        profile: DEFAULT_PROFILE,
        airQuality: CITY_PRESETS[0].fallbackAir,
      });
      assert.equal(plan.summary, samplePlan.summary);
    }
  );

  await withMockFetch(
    async () =>
      new Response(JSON.stringify({}), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    async () => {
      await assert.rejects(
        () =>
          requestTailoredActionPlan({
            profile: DEFAULT_PROFILE,
            airQuality: CITY_PRESETS[0].fallbackAir,
          }),
        /incomplete action plan/i
      );
    }
  );
});
