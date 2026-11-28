import { Users } from 'lucide-react';
import { useState } from 'react';
import type { ImpactSummary } from '../types';

const SCALE_PRESETS = [
  { label: 'My Family (1)', count: 1 },
  { label: 'Building (15)', count: 15 },
  { label: 'Block (50)', count: 50 },
  { label: 'School (200)', count: 200 },
];

function formatMass(grams: number): string {
  if (grams >= 1000) return `${(grams / 1000).toFixed(2)} kg`;
  return `${Math.round(grams)} g`;
}

function formatCo2(kg: number): string {
  if (kg >= 1000) return `${(kg / 1000).toFixed(2)} t`;
  return `${Math.round(kg)} kg`;
}

interface CommunityMultiplierCardProps {
  adoptedSwapCount: number;
  communityHouseholds: number;
  impact: ImpactSummary;
  onChangeCommunityHouseholds: (count: number) => void;
}

export function CommunityMultiplierCard({
  adoptedSwapCount,
  communityHouseholds,
  impact,
  onChangeCommunityHouseholds,
}: CommunityMultiplierCardProps) {
  const [imgError, setImgError] = useState(false);

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
      <div className="xl:col-span-5 relative overflow-hidden rounded-xl border border-slate-200 bg-slate-100 min-h-[260px]">
        {!imgError ? (
          <img
            src="/src/assets/images/winter_clean_commute_1795613597169.jpg"
            alt="Families walking along a crisp winter tree-lined neighborhood street alongside a clean electric streetcar"
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-8 text-slate-600 bg-gradient-to-br from-slate-100 to-teal-50">
            <Users className="w-10 h-10 text-teal-700 mb-3" aria-hidden="true" />
            <span className="text-sm font-medium text-slate-800">Collective Clean-Air Impact</span>
          </div>
        )}
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/85 via-slate-950/45 to-transparent p-5 text-white">
          <p className="text-xs font-medium text-teal-200">Why neighborhood scale matters</p>
          <p className="text-sm font-medium leading-snug mt-1">
            During winter inversions, local street-level emissions stay trapped right in the
            neighborhood where they are created.
          </p>
        </div>
      </div>

      <section
        aria-label="Community impact multiplier"
        className="xl:col-span-7 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between"
      >
        <div>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-lg font-semibold text-slate-900">Community Ripple Calculator</h2>
            <span className="font-mono tabular-nums text-xs text-slate-600">
              {adoptedSwapCount} active household swaps
            </span>
          </div>
          <p className="text-xs text-slate-600 mt-1">
            Scale your adopted low-emission routines and swaps to see the direct monthly emissions
            prevented across your building, block, or school community.
          </p>

          <fieldset className="mt-4 flex flex-wrap gap-2 border-0 p-0 m-0">
            <legend className="sr-only">Community scale presets</legend>
            {SCALE_PRESETS.map((preset) => (
              <button
                key={preset.count}
                type="button"
                aria-pressed={communityHouseholds === preset.count}
                onClick={() => onChangeCommunityHouseholds(preset.count)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                  communityHouseholds === preset.count
                    ? 'bg-teal-50 border-teal-700 text-teal-900'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </fieldset>

          <div className="mt-4">
            <div className="flex items-center justify-between text-xs mb-1.5">
              <label htmlFor="community-households-slider" className="font-medium text-slate-700">
                Participating households
              </label>
              <span
                data-testid="community-household-count"
                className="font-mono tabular-nums font-semibold text-slate-900"
              >
                {communityHouseholds} {communityHouseholds === 1 ? 'household' : 'households'}
              </span>
            </div>
            <input
              id="community-households-slider"
              type="range"
              min={1}
              max={300}
              step={1}
              value={communityHouseholds}
              aria-valuetext={`${communityHouseholds} participating households`}
              onChange={(e) => onChangeCommunityHouseholds(Number(e.target.value))}
              className="w-full accent-teal-700 cursor-pointer"
            />
          </div>
        </div>

        <div className="mt-6 pt-5 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <div className="text-xs text-slate-600">Collective PM2.5 prevented</div>
            <div
              data-testid="community-pm25-prevented"
              className="mt-1 font-mono tabular-nums text-xl font-semibold text-teal-800"
            >
              {formatMass(impact.communityPm25PreventedGrams)}/mo
            </div>
            <div className="text-xs text-slate-600">Direct neighborhood smoke</div>
          </div>

          <div>
            <div className="text-xs text-slate-600">Collective CO₂e avoided</div>
            <div
              data-testid="community-co2-avoided"
              className="mt-1 font-mono tabular-nums text-xl font-semibold text-slate-900"
            >
              {formatCo2(impact.communityCo2SavedKg)}/mo
            </div>
            <div className="text-xs text-slate-600">Winter season emissions</div>
          </div>

          <div>
            <div className="text-xs text-slate-600">Your household savings</div>
            <div className="mt-1 font-mono tabular-nums text-xl font-semibold text-slate-900">
              ${Math.max(0, impact.monthlyCostSavingsUsd)}/mo
            </div>
            <div className="text-xs text-slate-600">Estimated fuel &amp; utility cut</div>
          </div>
        </div>
      </section>
    </div>
  );
}
