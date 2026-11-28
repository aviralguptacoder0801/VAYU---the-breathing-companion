import type { Express, NextFunction, Request, Response } from 'express';
import express from 'express';
import {
  formatGeminiError,
  sanitizeAiPlan,
  validateChatPayload,
  validateCityQuery,
  validatePlanPayload,
} from '../utils/serverHelpers.ts';
import { lookupCityAirQuality } from './airQualityService.ts';
import { generateChatReply, generateRawActionPlan } from './geminiService.ts';

interface RateLimitBucket {
  count: number;
  resetAt: number;
}

export interface CreateAppOptions {
  assistantRateLimitPerMinute?: number;
  airQualityRateLimitPerMinute?: number;
  lookupAirQuality?: typeof lookupCityAirQuality;
  generateChat?: typeof generateChatReply;
  generatePlan?: typeof generateRawActionPlan;
}

const MAX_RATE_LIMIT_BUCKETS = 1000;

function createRateLimiter(maxPerMinute: number, errorMessage: string) {
  const buckets = new Map<string, RateLimitBucket>();

  return (req: Request, res: Response, next: NextFunction) => {
    const now = Date.now();
    if (buckets.size > MAX_RATE_LIMIT_BUCKETS) {
      for (const [k, v] of buckets) {
        if (now >= v.resetAt) buckets.delete(k);
      }
    }

    const key = req.ip || 'local';
    const current = buckets.get(key);

    if (!current || now >= current.resetAt) {
      buckets.set(key, { count: 1, resetAt: now + 60_000 });
      next();
      return;
    }

    if (current.count >= maxPerMinute) {
      res.status(429).json({ error: errorMessage });
      return;
    }

    current.count += 1;
    next();
  };
}

/** Creates the configured Express application with security headers, validation, rate limiting, and API routes. */
export function createApp(options: CreateAppOptions = {}): Express {
  const app = express();
  const assistantLimiter = createRateLimiter(
    options.assistantRateLimitPerMinute ?? 30,
    'Too many assistant requests in a short period. Please wait a moment and try again.'
  );
  const airQualityLimiter = createRateLimiter(
    options.airQualityRateLimitPerMinute ?? 60,
    'Too many air-quality lookups in a short period. Please wait a moment and try again.'
  );
  const resolveAirQuality = options.lookupAirQuality ?? lookupCityAirQuality;
  const runChat = options.generateChat ?? generateChatReply;
  const runPlan = options.generatePlan ?? generateRawActionPlan;

  app.disable('x-powered-by');
  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'microphone=(self)');
    res.setHeader('X-Permitted-Cross-Domain-Policies', 'none');
    next();
  });

  app.use(express.json({ limit: '512kb' }));
  app.use((err: unknown, _req: Request, res: Response, next: NextFunction) => {
    if (err instanceof SyntaxError && 'status' in err) {
      res.status(400).json({ error: 'Malformed JSON request body.' });
      return;
    }
    next(err);
  });

  app.get('/api/air-quality', airQualityLimiter, async (req: Request, res: Response) => {
    const cityValidation = validateCityQuery(req.query.city);
    if (cityValidation.error || !cityValidation.city) {
      res.status(400).json({ error: cityValidation.error });
      return;
    }

    const result = await resolveAirQuality(cityValidation.city);
    if (result.payload) {
      res.status(result.status).json(result.payload);
      return;
    }
    res.status(result.status).json({ error: result.error });
  });

  app.post('/api/assistant/chat', assistantLimiter, async (req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    try {
      const validated = validateChatPayload(req.body);
      if (validated.error || !validated.data) {
        res.status(400).json({ error: validated.error });
        return;
      }

      const reply = await runChat(validated.data);
      if (!reply) {
        res
          .status(502)
          .json({ error: 'The assistant returned an empty response. Please try again.' });
        return;
      }

      res.json({ reply });
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  app.post('/api/assistant/plan', assistantLimiter, async (req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    try {
      const validated = validatePlanPayload(req.body);
      if (validated.error || !validated.data) {
        res.status(400).json({ error: validated.error });
        return;
      }

      const rawText = await runPlan(validated.data);
      if (!rawText) {
        res.status(502).json({ error: 'Received an empty plan response from Gemini.' });
        return;
      }

      let parsed: unknown;
      try {
        parsed = JSON.parse(rawText);
      } catch {
        res.status(502).json({
          error: 'Received an unreadable plan format from Gemini. Please retry.',
        });
        return;
      }

      const sanitized = sanitizeAiPlan(parsed);
      if (!sanitized) {
        res.status(502).json({ error: 'Generated plan was incomplete. Please click Retry.' });
        return;
      }

      res.json({ plan: sanitized });
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  app.use((_err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    res.status(500).json({ error: 'An unexpected server error occurred.' });
  });

  return app;
}
