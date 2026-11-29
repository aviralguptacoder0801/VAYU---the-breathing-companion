import { CheckCircle2 } from 'lucide-react';
import type { AiGeneratedPlan } from '../types';

interface GeneratedPlanDetailsProps {
  plan: AiGeneratedPlan;
  planAppliedNotice: boolean;
  onApplyPlan: () => void;
}

/** Displays the structured AI daily smog action plan, tailored routines, indoor priorities, and community action. */
export function GeneratedPlanDetails({
  plan,
  planAppliedNotice,
  onApplyPlan,
}: GeneratedPlanDetailsProps) {
  return (
    <div className="space-y-5 pt-4 border-t border-slate-200">
      <div>
        <p className="text-sm font-medium text-slate-900 leading-relaxed">{plan.summary}</p>
        <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">{plan.smogRiskExplanation}</p>
      </div>

      <div>
        <div className="flex items-center justify-between gap-2 mb-2.5">
          <h3 className="text-xs font-semibold text-slate-900">
            Tailored Routines ({plan.routines.length})
          </h3>
          <button
            type="button"
            onClick={onApplyPlan}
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
          {plan.routines.map((r) => (
            <li key={`${r.period}-${r.title}-${r.timeWindow}`} className="p-3 text-xs space-y-1">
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
          {plan.indoorPriorityHacks.map((h) => (
            <li key={`${h.room}-${h.title}`} className="leading-relaxed">
              <strong className="text-slate-900">{h.title}</strong> ({h.room}) — {h.whyItMatters}
            </li>
          ))}
        </ul>
      </div>

      <div className="pt-3 border-t border-slate-200">
        <h3 className="text-xs font-semibold text-slate-900">Neighborhood Action This Week</h3>
        <p className="mt-1 text-xs font-medium text-slate-800">{plan.communityAction.title}</p>
        <p className="mt-0.5 text-xs text-slate-600 leading-relaxed">
          {plan.communityAction.action}
        </p>
        <p className="mt-1 text-xs text-teal-800 leading-relaxed">
          <strong>Collective impact:</strong> {plan.communityAction.collectiveImpact}
        </p>
      </div>
    </div>
  );
}
