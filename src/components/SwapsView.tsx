import { useState } from 'react';
import { useWorkspace } from '../context/WorkspaceContext';
import { SUSTAINABLE_SWAPS } from '../data/presets';
import type { SwapCategory } from '../types';
import { getPrioritizedSwaps } from '../utils/airQuality';
import { CommunityMultiplierCard } from './CommunityMultiplierCard';
import { FilterGroup } from './FilterGroup';
import { SwapCard } from './SwapCard';

const SWAP_FILTERS: Array<{ id: 'all' | SwapCategory; label: string }> = [
  { id: 'all', label: 'All swaps' },
  { id: 'commute', label: 'Commute' },
  { id: 'heating', label: 'Heating' },
  { id: 'cooking', label: 'Cooking' },
  { id: 'community', label: 'Community' },
];

export function SwapsView() {
  const {
    profile,
    adoptedSwapIds,
    communityHouseholds,
    impact,
    toggleSwap,
    setCommunityHouseholds,
  } = useWorkspace();
  const [filter, setFilter] = useState<'all' | SwapCategory>('all');

  const prioritized = getPrioritizedSwaps(profile, SUSTAINABLE_SWAPS);
  const visibleSwaps =
    filter === 'all' ? prioritized : prioritized.filter((s) => s.category === filter);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
          Sustainable Alternatives &amp; Community Impact
        </h1>
        <p className="text-sm text-slate-600 mt-1 max-w-2xl">
          Practical low-emission swaps prioritized for your {profile.city} household—showing both
          what changes for your family and what happens when neighbors join in.
        </p>
      </div>

      <CommunityMultiplierCard
        adoptedSwapCount={adoptedSwapIds.length}
        communityHouseholds={communityHouseholds}
        impact={impact}
        onChangeCommunityHouseholds={setCommunityHouseholds}
      />

      <section aria-labelledby="swaps-list-heading" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <h2 id="swaps-list-heading" className="text-base font-semibold text-slate-900">
              Tailored Low-Emission Swaps
            </h2>
            <FilterGroup
              label="Filter sustainable swaps by category"
              options={SWAP_FILTERS}
              value={filter}
              onChange={setFilter}
            />
          </div>

          <span className="text-xs text-slate-600">
            Matches for your household profile appear first
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {visibleSwaps.map((swap) => (
            <SwapCard
              key={swap.id}
              swap={swap}
              adopted={adoptedSwapIds.includes(swap.id)}
              onToggle={toggleSwap}
            />
          ))}
        </div>
      </section>
    </div>
  );
}
