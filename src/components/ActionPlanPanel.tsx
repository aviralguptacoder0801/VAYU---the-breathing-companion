import { AlertCircle, CheckCircle2, Sparkles } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { requestTailoredActionPlan } from '../services/api';
import type { AiGeneratedPlan, AirQualityData, HouseholdProfile, RoutineItem } from '../types';
import { mapPlanToRoutineItems } from '../utils/serverHelpers';

interface ActionPlanPanelProps {
  profile: HouseholdProfile;
  airQuality: AirQualityData;
  generatedPlan: AiGeneratedPlan | null;
  onPlanGenerated: (plan: AiGeneratedPlan) => void;
  onApplyPlanToRoutine: (items: RoutineItem[]) => void;
  autoGenerateSignal: number;
}

export function ActionPlanPanel({
  profile,
  airQuality,
  generatedPlan,
  onPlanGenerated,
  onApplyPlanToRoutine,
  autoGenerateSignal,
}: ActionPlanPanelProps) {
  const [focusNote, setFocusNote] = useState('');
  const [planLoading, setPlanLoading] = useState(false);
  const [planError, setPlanError] = useState<string | null>(null);
  const [planAppliedNotice, setPlanAppliedNotice] = useState(false);

  const lastSignalRef = useRef(autoGenerateSignal);
  const planAbortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      planAbortRef.current?.abort();
    };
  }, []);

  const handleGeneratePlan = useCallback(async () => {
    planAbortRef.current?.abort();
    const controller = new AbortController();
    planAbortRef.current = controller;

    setPlanLoading(true);
    setPlanError(null);
    setPlanAppliedNotice(false);
    try {
      const plan = await requestTailoredActionPlan({
        profile,
        airQuality,
        focusNote: focusNote.trim() || undefined,
        signal: controller.signal,
      });
      if (controller.signal.aborted) return;
      onPlanGenerated(plan);
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      setPlanError(err instanceof Error ? err.message : 'Unable to generate tailored action plan.');
    } finally {
      if (planAbortRef.current === controller) {
        setPlanLoading(false);
      }
    }
  }, [profile, airQuality, focusNote, onPlanGenerated]);

  useEffect(() => {
    if (autoGenerateSignal > lastSignalRef.current) {
      lastSignalRef.current = autoGenerateSignal;
      void handleGeneratePlan();
    }
  }, [autoGenerateSignal, handleGeneratePlan]);

  const handleApplyPlan = () => {
    if (!generatedPlan || generatedPlan.routines.length === 0) return;
    onApplyPlanToRoutine(mapPlanToRoutineItems(generatedPlan));
    setPlanAppliedNotice(true);
  };

  return (
    <section
      aria-labelledby="action-plan-heading"
      className="xl:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-5"
    >
      <div>
        <h2 id="action-plan-heading" className="text-base font-semibold text-slate-900">
          AI Tailored Daily Smog Action Plan
        </h2>
        <p className="text-xs text-slate-600 mt-1">
          Synthesize your live {airQuality.city} air quality, commute, heating, cooking setup, and
          family sensitivities into a custom routine you can load directly into Today&apos;s
          Routine.
        </p>
      </div>

      <div className="space-y-3">
        <div>
          <label
            htmlFor="plan-focus-note"
            className="block text-xs font-medium text-slate-700 mb-1.5"
          >
            Optional household note for today
          </label>
          <input
            id="plan-focus-note"
            type="text"
            value={focusNote}
            onChange={(e) => setFocusNote(e.target.value)}
            placeholder="e.g., Elderly parent visits today; no commercial HEPA yet"
            className="w-full px-3.5 py-2 text-xs text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-teal-700"
          />
        </div>

        <button
          type="button"
          onClick={handleGeneratePlan}
          disabled={planLoading}
          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-medium text-white bg-teal-700 rounded-lg hover:bg-teal-800 transition-colors whitespace-nowrap disabled:opacity-60"
        >
          <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
          {planLoading ? 'Generating Tailored Plan...' : 'Generate Tailored Action Plan'}
        </button>
      </div>

      {planError && (
        <div
          role="alert"
          className="flex items-start justify-between gap-2.5 p-3.5 text-xs text-red-800 bg-red-50 border border-red-200 rounded-lg"
        >
          <div className="flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{planError}</span>
          </div>
          <button
            type="button"
            onClick={handleGeneratePlan}
            className="px-2.5 py-1 text-xs font-medium text-red-900 bg-white border border-red-200 rounded-md hover:bg-red-50 whitespace-nowrap shrink-0"
          >
            Retry
          </button>
        </div>
      )}

      {planLoading && !generatedPlan && (
        <div className="space-y-3 py-4" role="status" aria-label="Generating action plan">
          <div className="h-4 bg-slate-100 rounded w-3/4 animate-pulse" />
          <div className="h-3 bg-slate-100 rounded w-full animate-pulse" />
          <div className="h-3 bg-slate-100 rounded w-5/6 animate-pulse" />
          <div className="h-20 bg-slate-100 rounded-lg w-full animate-pulse" />
        </div>
      )}

      {generatedPlan && (
        <div className="space-y-5 pt-4 border-t border-slate-200">
          <div>
            <p className="text-sm font-medium text-slate-900 leading-relaxed">
              {generatedPlan.summary}
            </p>
            <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
              {generatedPlan.smogRiskExplanation}
            </p>
          </div>

          <div>
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <h3 className="text-xs font-semibold text-slate-900">
                Tailored Routines ({generatedPlan.routines.length})
              </h3>
              <button
                type="button"
                onClick={handleApplyPlan}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-teal-800 bg-teal-50 border border-teal-200 rounded-md hover:bg-teal-100 transition-colors whitespace-nowrap shrink-0"
              >
                <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                Apply to Today&apos;s Routine
              </button>
            </div>

            {planAppliedNotice && (
              <p role="status" className="mb-2.5 text-xs font-medium text-teal-800">
                Applied to Today&apos;s Air &amp; Routine schedule.
              </p>
            )}

            <ul className="divide-y divide-slate-200 border border-slate-200 rounded-lg">
              {generatedPlan.routines.map((r) => (
                <li
                  key={`${r.period}-${r.title}-${r.timeWindow}`}
                  className="p-3 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-slate-900">{r.title}</span>
                    <span className="font-mono tabular-nums text-slate-600 shrink-0">
                      {r.timeWindow}
                    </span>
                  </div>
                  <p className="text-slate-700 leading-relaxed">{r.action}</p>
                  <p className="text-teal-800 leading-relaxed">
                    <strong>Impact:</strong> {r.directImpact}
                  </p>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold text-slate-900 mb-2">Top Indoor Priorities</h3>
            <ul className="space-y-2 text-xs text-slate-700">
              {generatedPlan.indoorPriorityHacks.map((h) => (
                <li key={`${h.room}-${h.title}`} className="leading-relaxed">
                  <strong className="text-slate-900">{h.title}</strong> ({h.room}) —{' '}
                  {h.whyItMatters}
                </li>
              ))}
            </ul>
          </div>

          <div className="pt-3 border-t border-slate-200">
            <h3 className="text-xs font-semibold text-slate-900">Neighborhood Action This Week</h3>
            <p className="mt-1 text-xs font-medium text-slate-800">
              {generatedPlan.communityAction.title}
            </p>
            <p className="mt-0.5 text-xs text-slate-600 leading-relaxed">
              {generatedPlan.communityAction.action}
            </p>
            <p className="mt-1 text-xs text-teal-800 leading-relaxed">
              <strong>Collective impact:</strong> {generatedPlan.communityAction.collectiveImpact}
            </p>
          </div>
        </div>
      )}
    </section>
  );
}
