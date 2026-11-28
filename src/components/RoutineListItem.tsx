import { Check, Trash2 } from 'lucide-react';
import type { RoutineItem } from '../types';

interface RoutineListItemProps {
  item: RoutineItem;
  checked: boolean;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
}

const CATEGORY_LABELS: Record<RoutineItem['category'], string> = {
  commute: 'Commute',
  ventilation: 'Ventilation',
  indoor_air: 'Indoor air',
  cooking: 'Cooking',
  community: 'Community',
};

export function RoutineListItem({ item, checked, onToggle, onDelete }: RoutineListItemProps) {
  const isCustom = item.id.startsWith('custom-');

  return (
    <li
      className={`p-5 sm:px-6 transition-colors ${
        checked ? 'bg-teal-50/30' : 'hover:bg-slate-50/60'
      }`}
    >
      <div className="flex items-start gap-3.5">
        <label className="relative inline-flex items-center justify-center w-7 h-7 shrink-0 cursor-pointer">
          <input
            type="checkbox"
            checked={checked}
            aria-label={`Mark "${item.title}" ${checked ? 'incomplete' : 'completed'}`}
            onChange={() => onToggle(item.id)}
            className="sr-only peer"
          />
          <span
            aria-hidden="true"
            className={`w-7 h-7 rounded-md border flex items-center justify-center transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-teal-700 ${
              checked
                ? 'bg-teal-700 border-teal-700 text-white'
                : 'bg-white border-slate-300 text-transparent hover:border-teal-700'
            }`}
          >
            <Check className="w-4 h-4" strokeWidth={2.5} />
          </span>
        </label>

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-600">
              <span className="font-mono tabular-nums text-slate-800 font-medium">
                {item.timeWindow}
              </span>
              <span aria-hidden="true">·</span>
              <span>{CATEGORY_LABELS[item.category]}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums text-teal-800 font-medium">
                −{item.exposureReductionPct}% exposure
              </span>
              {item.dailyCo2SavedKg > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{item.dailyCo2SavedKg} kg CO₂e/day</span>
                </>
              )}
              {item.isAiGenerated && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-teal-800 font-medium">AI tailored</span>
                </>
              )}
              {isCustom && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-slate-700 font-medium">Custom habit</span>
                </>
              )}
            </div>

            {isCustom && (
              <button
                type="button"
                onClick={() => onDelete(item.id)}
                aria-label={`Delete custom habit "${item.title}"`}
                className="min-w-8 min-h-8 inline-flex items-center justify-center text-slate-600 hover:text-red-700 hover:bg-red-50 rounded-md transition-colors shrink-0"
              >
                <Trash2 className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
          </div>

          <h3
            className={`mt-1 text-base font-semibold leading-snug ${
              checked ? 'text-slate-600 line-through' : 'text-slate-900'
            }`}
          >
            {item.title}
          </h3>

          <p className="mt-1 text-sm text-slate-700 leading-relaxed max-w-3xl">{item.action}</p>

          <p className="mt-2.5 text-xs text-slate-600 leading-relaxed max-w-3xl">
            <span className="font-semibold text-slate-900">Direct impact: </span>
            {item.directImpact}
          </p>
        </div>
      </div>
    </li>
  );
}
