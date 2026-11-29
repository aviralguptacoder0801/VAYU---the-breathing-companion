# Vayu — Winter Smog & Clean-Air Assistant

Vayu is a full-stack React, TypeScript, and Express application that helps families and communities navigate severe winter smog and urban air pollution. It combines live Open-Meteo air-quality telemetry with tailored low-emission daily routines, indoor filtration calculators, sustainable lifestyle swaps, a Voice-to-Alert symptom journal, and Gemini-powered clean-air guidance.

## Key Capabilities

- **Today's Air & Routine**: Live US AQI, PM2.5, NO2, 3-hour inversion trend, safest afternoon ventilation window, plain-language family activity guide, interactive 24-hour inversion chart, custom habits, and copyable family briefs.
- **Indoor Air Hacks & CADR Calculator**: Room-volume CADR and DIY Corsi-Rosenthal sizing calibrated to current smog severity, plus filterable home protocols.
- **Sustainable Swaps & Community Ripple**: Lifestyle-prioritized low-emission alternatives with a community multiplier scaling PM2.5 and CO2e prevented across buildings, blocks, or schools.
- **GenAI Clean-Air Assistant & Voice-to-Alert Journal**: Web Speech API symptom capture with real-time triage alerts, persistent family health journal, conversational Gemini advisor, and structured daily action plans.

## Project Architecture

```text
server.ts                     # Express + Vite dev/production entry point
src/
  App.tsx                     # Root workspace shell and tab routing
  types.ts                    # Shared domain types
  components/                 # Focused, accessible UI components
  context/                    # Unified WorkspaceContext provider & state hook
  data/                       # City presets, indoor hacks, and sustainable swaps
  hooks/                      # State persistence, telemetry, chat, action-plan & speech hooks
  server/                     # Express app factory, Open-Meteo client, Gemini service
  services/                   # Typed frontend API client with runtime validation
  utils/                      # Pure air-quality, chart, routine, impact, triage & guard modules
```

## Environment Variables

Copy `.env.example` and configure runtime secrets:

- `GEMINI_API_KEY`: Server-side Gemini API key used by `/api/assistant/chat` and `/api/assistant/plan`.
- `APP_URL`: Public application URL when deployed.

## Scripts

- `npm run dev` — Start the Express + Vite development server on port 3000.
- `npm run build` — Build the production frontend bundle into `dist/`.
- `npm run lint` — Run strict TypeScript type-checking (`tsc --noEmit`) and Biome static analysis (including accessibility and React hooks rules).
- `npm run format:check` — Verify formatting and lint rules with Biome (`biome check .`).
- `npm test` — Run all unit and Express API integration tests via Node's test runner (`tsx --test`).
