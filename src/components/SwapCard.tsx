import { ArrowRight, Check } from 'lucide-react';
import type { SustainableSwap } from '../types';

interface SwapCardProps {
  swap: SustainableSwap & { isTailoredMatch: boolean };
  adopted: boolean;
  onToggle: (id: string) => void;
}

function formatMonthlyCostDelta(deltaUsd: number): string {
  if (deltaUsd < 0) return `Saves ~$${Math.abs(deltaUsd)}/mo`;
  if (deltaUsd === 0) return 'Zero added cost';
  return `+$${deltaUsd}/mo`;
}

/** Renders a tailored low-emission lifestyle swap card with cost, emission savings, and adoption toggle. */
export function SwapCard({ swap, adopted, onToggle }: SwapCardProps) {
  const monthlySaveText = formatMonthlyCostDelta(swap.monthlyCostDeltaUsd);

  return (
    <article
      className={`bg-white border rounded-xl p-6 flex flex-col justify-between transition-colors ${
        adopted ? 'border-teal-600 bg-teal-50/20' : 'border-slate-200'
      }`}
    >
      <div>
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-600">
          {swap.isTailoredMatch && (
            <>
              <span className="font-semibold text-teal-800">Recommended for your household</span>
              <span aria-hidden="true">·</span>
            </>
          )}
          <span className="capitalize">{swap.category}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums">{monthlySaveText}</span>
        </div>

        <h3 className="mt-2 text-lg font-semibold text-slate-900 leading-snug">{swap.title}</h3>

        <div className="mt-4 p-3.5 bg-slate-50 border border-slate-200/80 rounded-lg grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] items-center gap-3 text-xs">
          <div>
            <div className="text-slate-600 font-medium">Instead of</div>
            <div className="text-slate-800 mt-0.5 leading-snug">{swap.currentHabit}</div>
          </div>
          <ArrowRight className="w-4 h-4 text-teal-700 hidden sm:block" aria-hidden="true" />
          <div>
            <div className="text-teal-800 font-medium">Switch to</div>
            <div className="text-slate-900 font-medium mt-0.5 leading-snug">
              {swap.sustainableAlternative}
            </div>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-3 py-3 border-y border-slate-200 text-xs">
          <div>
            <div className="text-slate-600">PM2.5 cut</div>
            <div className="font-mono tabular-nums font-semibold text-teal-800 mt-0.5">
              {swap.monthlyPm25PreventedGrams} g/mo
            </div>
          </div>
          <div>
            <div className="text-slate-600">CO₂e saved</div>
            <div className="font-mono tabular-nums font-semibold text-slate-900 mt-0.5">
              {swap.monthlyCo2SavedKg} kg/mo
            </div>
          </div>
          <div>
            <div className="text-slate-600">Exposure</div>
            <div className="font-mono tabular-nums font-semibold text-slate-900 mt-0.5">
              −{swap.exposureReductionPct}%
            </div>
          </div>
        </div>

        <div className="mt-4 space-y-2 text-xs leading-relaxed">
          <p className="text-slate-700">
            <span className="font-semibold text-slate-900">Direct impact: </span>
            {swap.directImpactExplanation}
          </p>
          <p className="text-slate-600">
            <span className="font-semibold text-slate-800">Community ripple: </span>
            {swap.communityRippleNote}
          </p>
        </div>
      </div>

      <div className="mt-5 pt-4 border-t border-slate-200 flex items-center justify-between gap-3">
        <span className="text-xs text-slate-600">
          {adopted ? 'Counted in personal & community totals' : 'Add to household plan'}
        </span>
        <button
          type="button"
          onClick={() => onToggle(swap.id)}
          aria-pressed={adopted}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
            adopted
              ? 'bg-teal-700 text-white hover:bg-teal-800'
              : 'bg-white text-slate-800 border border-slate-200 hover:bg-slate-50 hover:border-slate-300'
          }`}
        >
          {adopted && <Check className="w-3.5 h-3.5" aria-hidden="true" />}
          {adopted ? 'Swap Adopted' : 'Adopt Swap'}
        </button>
      </div>
    </article>
  );
}
