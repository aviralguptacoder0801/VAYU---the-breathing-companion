import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import test from 'node:test';
import { CITY_PRESETS } from '../data/presets';
import { type CreateAppOptions, createApp } from './createApp';

async function withServer(
  options: CreateAppOptions,
  fn: (baseUrl: string) => Promise<void>
): Promise<void> {
  const app = createApp(options);
  const server = app.listen(0);
  await new Promise<void>((resolve) => server.once('listening', resolve));
  const { port } = server.address() as AddressInfo;
  try {
    await fn(`http://127.0.0.1:${port}`);
  } finally {
    await new Promise<void>((resolve, reject) =>
      server.close((err) => (err ? reject(err) : resolve()))
    );
  }
}

test('sets security headers and suppresses x-powered-by on API responses', async () => {
  await withServer(
    {
      lookupAirQuality: async () => ({
        status: 200,
        payload: CITY_PRESETS[0].fallbackAir,
      }),
    },
    async (baseUrl) => {
      const res = await fetch(`${baseUrl}/api/air-quality?city=New%20Delhi`);
      assert.equal(res.status, 200);
      assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
      assert.equal(res.headers.get('referrer-policy'), 'strict-origin-when-cross-origin');
      assert.equal(res.headers.get('permissions-policy'), 'microphone=(self)');
      assert.equal(res.headers.get('x-permitted-cross-domain-policies'), 'none');
      assert.equal(res.headers.get('x-powered-by'), null);
      const body = (await res.json()) as { city: string };
      assert.equal(body.city, 'New Delhi');
    }
  );
});

test('GET /api/air-quality enforces rate limiting and unknown /api/* paths return JSON 404', async () => {
  await withServer(
    {
      airQualityRateLimitPerMinute: 1,
      lookupAirQuality: async () => ({
        status: 200,
        payload: CITY_PRESETS[0].fallbackAir,
      }),
    },
    async (baseUrl) => {
      const okRes = await fetch(`${baseUrl}/api/air-quality?city=New%20Delhi`);
      assert.equal(okRes.status, 200);

      const limitedRes = await fetch(`${baseUrl}/api/air-quality?city=Lahore`);
      assert.equal(limitedRes.status, 429);
      const limitedBody = (await limitedRes.json()) as { error: string };
      assert.match(limitedBody.error, /too many air-quality lookups/i);

      const notFoundRes = await fetch(`${baseUrl}/api/does-not-exist`);
      assert.equal(notFoundRes.status, 404);
      const notFoundBody = (await notFoundRes.json()) as { error: string };
      assert.match(notFoundBody.error, /not found/i);
    }
  );
});

test('GET /api/air-quality rejects empty and invalid city queries with 400', async () => {
  await withServer({}, async (baseUrl) => {
    const emptyRes = await fetch(`${baseUrl}/api/air-quality?city=`);
    assert.equal(emptyRes.status, 400);

    const scriptRes = await fetch(
      `${baseUrl}/api/air-quality?city=${encodeURIComponent('Delhi<script>')}`
    );
    assert.equal(scriptRes.status, 400);
    const body = (await scriptRes.json()) as { error: string };
    assert.match(body.error, /invalid characters/i);
  });
});

test('POST /api/assistant/chat returns 400 JSON for malformed JSON and empty messages', async () => {
  await withServer({}, async (baseUrl) => {
    const malformed = await fetch(`${baseUrl}/api/assistant/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{"messages": [',
    });
    assert.equal(malformed.status, 400);
    const malformedBody = (await malformed.json()) as { error: string };
    assert.match(malformedBody.error, /malformed json/i);

    const emptyMsgs = await fetch(`${baseUrl}/api/assistant/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messages: [],
        profile: { city: 'New Delhi' },
        airQuality: { city: 'New Delhi', usAqi: 210, pm25: 130 },
      }),
    });
    assert.equal(emptyMsgs.status, 400);
  });
});

test('POST /api/assistant/chat returns 200 with no-store header and enforces rate limiting', async () => {
  await withServer(
    {
      assistantRateLimitPerMinute: 2,
      generateChat: async () => 'Run a HEPA purifier in the bedroom with windows sealed.',
    },
    async (baseUrl) => {
      const payload = JSON.stringify({
        messages: [{ role: 'user', content: 'How do I protect my bedroom tonight?' }],
        profile: { city: 'New Delhi', householdSize: 4 },
        airQuality: { city: 'New Delhi', usAqi: 245, pm25: 168 },
      });

      const first = await fetch(`${baseUrl}/api/assistant/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: payload,
      });
      assert.equal(first.status, 200);
      assert.equal(first.headers.get('cache-control'), 'no-store');
      const firstBody = (await first.json()) as { reply: string };
      assert.match(firstBody.reply, /HEPA/);

      const second = await fetch(`${baseUrl}/api/assistant/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: payload,
      });
      assert.equal(second.status, 200);

      const third = await fetch(`${baseUrl}/api/assistant/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: payload,
      });
      assert.equal(third.status, 429);
      const limitedBody = (await third.json()) as { error: string };
      assert.match(limitedBody.error, /too many assistant requests/i);
    }
  );
});

test('POST /api/assistant/plan validates input, handles malformed AI output, and sanitizes valid plans', async () => {
  const validPlanJson = JSON.stringify({
    summary: 'Keep bedrooms sealed and run filtration during morning inversion.',
    smogRiskExplanation: 'Cold calm air traps PM2.5 close to street level.',
    routines: [
      {
        period: 'morning',
        timeWindow: '07:00 – 09:00',
        title: 'Wear N95 on school walk',
        action: 'Use fitted N95 respirators during morning peak.',
        directImpact: 'Cuts inhaled fine particulate dose by over 85%.',
      },
    ],
    indoorPriorityHacks: [
      {
        title: 'Seal bedroom door gap',
        room: 'Bedroom',
        whyItMatters: 'Stops corridor smog from entering sleeping space.',
      },
    ],
    communityAction: {
      title: 'School drop-off no-idling pledge',
      action: 'Coordinate 20 families to turn off engines at the gate.',
      collectiveImpact: 'Prevents concentrated diesel PM2.5 plumes where children breathe.',
    },
  });

  await withServer(
    {
      generatePlan: async () => validPlanJson,
    },
    async (baseUrl) => {
      const missingBody = await fetch(`${baseUrl}/api/assistant/plan`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      assert.equal(missingBody.status, 400);

      const okRes = await fetch(`${baseUrl}/api/assistant/plan`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          profile: { city: 'New Delhi', householdSize: 4 },
          airQuality: { city: 'New Delhi', usAqi: 245, pm25: 168 },
        }),
      });
      assert.equal(okRes.status, 200);
      assert.equal(okRes.headers.get('cache-control'), 'no-store');
      const data = (await okRes.json()) as { plan: { routines: unknown[] } };
      assert.equal(data.plan.routines.length, 1);
    }
  );

  await withServer(
    {
      generatePlan: async () => 'not-valid-json',
    },
    async (baseUrl) => {
      const badJsonRes = await fetch(`${baseUrl}/api/assistant/plan`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          profile: { city: 'New Delhi', householdSize: 4 },
          airQuality: { city: 'New Delhi', usAqi: 245, pm25: 168 },
        }),
      });
      assert.equal(badJsonRes.status, 502);
    }
  );
});
