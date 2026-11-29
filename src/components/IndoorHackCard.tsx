import { Check } from 'lucide-react';
import type { IndoorHack } from '../types';

interface IndoorHackCardProps {
  hack: IndoorHack;
  applied: boolean;
  onToggle: (id: string) => void;
}

/** Renders an evidence-backed indoor air quality protocol card with steps and home-applied toggle. */
export function IndoorHackCard({ hack, applied, onToggle }: IndoorHackCardProps) {
  return (
    <article
      className={`bg-white border rounded-xl p-6 flex flex-col justify-between transition-colors ${
        applied ? 'border-teal-600 bg-teal-50/20' : 'border-slate-200'
      }`}
    >
      <div>
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-600">
          <span className="font-medium text-slate-700">{hack.costTier}</span>
          <span aria-hidden="true">·</span>
          <span>{hack.setupMinutes} min setup</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums text-teal-800 font-semibold">
            Up to −{hack.indoorPm25DropPct}% indoor PM2.5
          </span>
        </div>

        <h3 className="mt-2 text-lg font-semibold text-slate-900 leading-snug">{hack.title}</h3>
        <p className="mt-0.5 text-xs text-slate-600">{hack.roomScope}</p>

        <ol className="mt-4 space-y-2 text-sm text-slate-700 list-decimal pl-5">
          {hack.steps.map((step) => (
            <li key={step} className="leading-relaxed">
              {step}
            </li>
          ))}
        </ol>

        <div className="mt-4 pt-4 border-t border-slate-200 space-y-1.5 text-xs leading-relaxed">
          <p className="text-slate-700">
            <span className="font-semibold text-slate-900">Direct impact: </span>
            {hack.directImpactExplanation}
          </p>
          <p className="text-slate-600">{hack.scienceNote}</p>
        </div>
      </div>

      <div className="mt-5 pt-4 border-t border-slate-200 flex items-center justify-between gap-3">
        <span className="text-xs text-slate-600">
          {applied ? 'Included in your household impact ledger' : 'Not yet active in your home'}
        </span>
        <button
          type="button"
          onClick={() => onToggle(hack.id)}
          aria-pressed={applied}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
            applied
              ? 'bg-teal-700 text-white hover:bg-teal-800'
              : 'bg-white text-slate-800 border border-slate-200 hover:bg-slate-50 hover:border-slate-300'
          }`}
        >
          {applied && <Check className="w-3.5 h-3.5" aria-hidden="true" />}
          {applied ? 'Applied at Home' : 'Mark Applied'}
        </button>
      </div>
    </article>
  );
}
