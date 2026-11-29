import { useState } from 'react';
import { useWorkspace } from '../context/WorkspaceContext';
import { INDOOR_HACKS } from '../data/presets';
import type { HackCategory } from '../types';
import { CadrCalculatorCard } from './CadrCalculatorCard';
import { FilterGroup } from './FilterGroup';
import { IndoorHackCard } from './IndoorHackCard';

const FILTER_TABS: Array<{ id: 'all' | HackCategory; label: string }> = [
  { id: 'all', label: 'All hacks' },
  { id: 'filtration', label: 'Filtration' },
  { id: 'cooking', label: 'Kitchen & cooking' },
  { id: 'sealing', label: 'Sealing & dust' },
  { id: 'ventilation', label: 'Ventilation' },
];

export function IndoorHacksView() {
  const { airQuality, appliedHackIds, toggleHack } = useWorkspace();
  const [filter, setFilter] = useState<'all' | HackCategory>('all');

  const visibleHacks =
    filter === 'all' ? INDOOR_HACKS : INDOOR_HACKS.filter((h) => h.category === filter);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
          Indoor Air Quality Hacks
        </h1>
        <p className="text-sm text-slate-600 mt-1 max-w-2xl">
          Practical, evidence-backed filtration, draft-sealing, and low-smoke cooking protocols that
          turn your home into a clean-air refuge during severe winter smog.
        </p>
      </div>

      <CadrCalculatorCard airQuality={airQuality} />

      <section aria-labelledby="indoor-protocols-heading" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <h2 id="indoor-protocols-heading" className="text-base font-semibold text-slate-900">
              Evidence-Backed Home Protocols
            </h2>
            <FilterGroup
              label="Filter indoor air hacks by category"
              options={FILTER_TABS}
              value={filter}
              onChange={setFilter}
            />
          </div>

          <span className="text-xs text-slate-600 font-mono tabular-nums">
            {appliedHackIds.length} of {INDOOR_HACKS.length} applied at home
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {visibleHacks.map((hack) => (
            <IndoorHackCard
              key={hack.id}
              hack={hack}
              applied={appliedHackIds.includes(hack.id)}
              onToggle={toggleHack}
            />
          ))}
        </div>
      </section>
    </div>
  );
}
