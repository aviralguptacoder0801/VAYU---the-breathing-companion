import { AlertCircle, Sparkles } from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { useActionPlan } from '../hooks/useActionPlan';
import { GeneratedPlanDetails } from './GeneratedPlanDetails';

export function ActionPlanPanel() {
  const {
    profile,
    airQuality,
    generatedPlan,
    setGeneratedPlan,
    applyAiRoutines,
    autoGenerateSignal,
  } = useWorkspace();

  const {
    focusNote,
    setFocusNote,
    planLoading,
    planError,
    planAppliedNotice,
    generatePlan,
    applyPlan,
  } = useActionPlan({
    profile,
    airQuality,
    generatedPlan,
    autoGenerateSignal,
    onPlanGenerated: setGeneratedPlan,
    onApplyPlanToRoutine: applyAiRoutines,
  });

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
          onClick={generatePlan}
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
            onClick={generatePlan}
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
        <GeneratedPlanDetails
          plan={generatedPlan}
          planAppliedNotice={planAppliedNotice}
          onApplyPlan={applyPlan}
        />
      )}
    </section>
  );
}
