import type { ImpactSummary } from '../types';

interface ImpactLedgerCardProps {
  impact: ImpactSummary;
}

export function ImpactLedgerCard({ impact }: ImpactLedgerCardProps) {
  return (
    <section
      aria-labelledby="impact-ledger-heading"
      data-testid="impact-ledger"
      className="xl:col-span-4 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between"
    >
      <div>
        <h2 id="impact-ledger-heading" className="text-base font-semibold text-slate-900">
          Direct Impact of Your Choices
        </h2>
        <p className="text-xs text-slate-600 mt-1">
          Updates live as you complete daily routines, apply indoor hacks, and adopt low-emission
          swaps.
        </p>

        <dl aria-live="polite" className="mt-5 divide-y divide-slate-200">
          <div className="py-3 flex items-baseline justify-between gap-4">
            <dt className="text-xs text-slate-600">Personal PM2.5 exposure cut</dt>
            <dd
              data-testid="impact-exposure-pct"
              className="font-mono tabular-nums text-lg font-semibold text-teal-800"
            >
              −{impact.dailyExposureReductionPct}%
            </dd>
          </div>
          <div className="py-3 flex items-baseline justify-between gap-4">
            <dt className="text-xs text-slate-600">Lung PM2.5 dose avoided</dt>
            <dd className="font-mono tabular-nums text-base font-semibold text-slate-900">
              {impact.dailyPm25InhalationAvoidedUg} µg/day
            </dd>
          </div>
          <div className="py-3 flex items-baseline justify-between gap-4">
            <dt className="text-xs text-slate-600">Outdoor PM2.5 prevented</dt>
            <dd className="font-mono tabular-nums text-base font-semibold text-slate-900">
              {impact.monthlyPm25EmissionsPreventedGrams} g/mo
            </dd>
          </div>
          <div className="py-3 flex items-baseline justify-between gap-4">
            <dt className="text-xs text-slate-600">Household CO₂e avoided</dt>
            <dd className="font-mono tabular-nums text-base font-semibold text-slate-900">
              {impact.monthlyCo2SavedKg} kg/mo
            </dd>
          </div>
        </dl>
      </div>

      <div className="pt-4 border-t border-slate-200 text-xs text-slate-600">
        Active commitments:{' '}
        <strong className="text-slate-900">{impact.completedRoutineCount}</strong> routines ·{' '}
        <strong className="text-slate-900">{impact.appliedHacksCount}</strong> indoor hacks ·{' '}
        <strong className="text-slate-900">{impact.adoptedSwapsCount}</strong> swaps
      </div>
    </section>
  );
}
