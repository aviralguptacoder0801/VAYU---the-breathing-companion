import { Plus, RotateCcw, Sparkles } from 'lucide-react';
import { useState } from 'react';
import type {
  AirQualityData,
  HouseholdProfile,
  ImpactSummary,
  RoutineItem,
  RoutinePeriod,
} from '../types';
import {
  classifyAqi,
  findBestVentilationWindows,
  formatShareableFamilyBrief,
  getActivityGuidance,
} from '../utils/airQuality';
import { ActivityGuideStrip } from './ActivityGuideStrip';
import { AqiOverviewCard } from './AqiOverviewCard';
import { CitySearchHeader } from './CitySearchHeader';
import { CustomHabitForm } from './CustomHabitForm';
import { FilterGroup } from './FilterGroup';
import { HourlySmogChart } from './HourlySmogChart';
import { ImpactLedgerCard } from './ImpactLedgerCard';
import { RoutineListItem } from './RoutineListItem';

interface RoutineViewProps {
  profile: HouseholdProfile;
  airQuality: AirQualityData;
  loadingAir: boolean;
  airError: string | null;
  routines: RoutineItem[];
  completedIds: string[];
  hasAiOverrides: boolean;
  impact: ImpactSummary;
  onToggleRoutine: (id: string) => void;
  onAddCustomRoutine: (item: RoutineItem) => void;
  onDeleteCustomRoutine: (id: string) => void;
  onResetAiRoutines: () => void;
  onSelectCity: (city: string) => void;
  onRefreshAir: () => void;
  onGoToAssistantPlan: () => void;
}

const PERIOD_FILTERS: Array<{ id: 'all' | RoutinePeriod; label: string }> = [
  { id: 'all', label: 'All day' },
  { id: 'morning', label: 'Morning' },
  { id: 'midday', label: 'Midday' },
  { id: 'evening', label: 'Evening' },
  { id: 'night', label: 'Night' },
];

export function RoutineView({
  profile,
  airQuality,
  loadingAir,
  airError,
  routines,
  completedIds,
  hasAiOverrides,
  impact,
  onToggleRoutine,
  onAddCustomRoutine,
  onDeleteCustomRoutine,
  onResetAiRoutines,
  onSelectCity,
  onRefreshAir,
  onGoToAssistantPlan,
}: RoutineViewProps) {
  const [periodFilter, setPeriodFilter] = useState<'all' | RoutinePeriod>('all');
  const [showAddForm, setShowAddForm] = useState(false);

  const aqiInfo = classifyAqi(airQuality.usAqi);
  const ventilation = findBestVentilationWindows(airQuality.hourly);
  const activityItems = getActivityGuidance(airQuality, profile.sensitivities);

  const completedVisibleCount = routines.filter((r) => completedIds.includes(r.id)).length;
  const routineProgressPct =
    routines.length > 0 ? Math.round((completedVisibleCount / routines.length) * 100) : 0;

  const visibleRoutines =
    periodFilter === 'all' ? routines : routines.filter((item) => item.period === periodFilter);

  return (
    <div className="space-y-7">
      <CitySearchHeader
        airQuality={airQuality}
        shortGuidance={aqiInfo.shortGuidance}
        loadingAir={loadingAir}
        onSelectCity={onSelectCity}
        onRefreshAir={onRefreshAir}
        onBuildShareableBrief={() =>
          formatShareableFamilyBrief(profile, airQuality, routines, impact)
        }
      />

      {airError && (
        <div
          role="alert"
          className="p-3.5 text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-lg"
        >
          {airError}
        </div>
      )}

      <AqiOverviewCard airQuality={airQuality} ventilation={ventilation} />

      <ActivityGuideStrip items={activityItems} city={airQuality.city} />

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
        <section
          aria-labelledby="hourly-chart-heading"
          className="xl:col-span-8 bg-white border border-slate-200 rounded-xl p-6"
        >
          <HourlySmogChart hourly={airQuality.hourly} ventilation={ventilation} />
        </section>

        <ImpactLedgerCard impact={impact} />
      </div>

      <section
        aria-labelledby="daily-routine-heading"
        className="bg-white border border-slate-200 rounded-xl"
      >
        <div className="p-6 border-b border-slate-200 space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <h2 id="daily-routine-heading" className="text-lg font-semibold text-slate-900">
                Low-Emission Daily Routine
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                Tailored for a household of {profile.householdSize} in {airQuality.city}. Check off
                actions to measure your protection and emissions prevented.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <FilterGroup
                label="Filter routine by time of day"
                options={PERIOD_FILTERS}
                value={periodFilter}
                onChange={setPeriodFilter}
              />

              <button
                type="button"
                aria-expanded={showAddForm}
                aria-controls="custom-routine-form"
                onClick={() => setShowAddForm((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                Add Habit
              </button>

              {hasAiOverrides && (
                <button
                  type="button"
                  onClick={onResetAiRoutines}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 whitespace-nowrap shrink-0"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  Reset Baseline
                </button>
              )}

              <button
                type="button"
                onClick={onGoToAssistantPlan}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-teal-800 bg-teal-50 border border-teal-200 rounded-lg hover:bg-teal-100/70 whitespace-nowrap shrink-0"
              >
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                Refresh with AI
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-600">Today&apos;s routine completion</span>
              <span
                data-testid="routine-progress-label"
                className="font-mono tabular-nums font-medium text-slate-800"
              >
                {completedVisibleCount} of {routines.length} completed ({routineProgressPct}%)
              </span>
            </div>
            <progress
              value={routineProgressPct}
              max={100}
              aria-label="Today's routine completion"
              className="sr-only"
            >
              {routineProgressPct}%
            </progress>
            <svg
              viewBox="0 0 100 2"
              preserveAspectRatio="none"
              aria-hidden="true"
              className="w-full h-1.5 rounded-full overflow-hidden block"
            >
              <rect x="0" y="0" width="100" height="2" fill="#f1f5f9" />
              <rect x="0" y="0" width={routineProgressPct} height="2" fill="#0f766e" />
            </svg>
          </div>
        </div>

        {showAddForm && (
          <CustomHabitForm
            ventilation={ventilation}
            onAdd={onAddCustomRoutine}
            onCancel={() => setShowAddForm(false)}
          />
        )}

        <ul className="divide-y divide-slate-200">
          {visibleRoutines.length === 0 ? (
            <li className="p-8 text-center text-sm text-slate-600">
              No routine actions scheduled for this time window yet. Switch to All day or add a
              custom family habit.
            </li>
          ) : (
            visibleRoutines.map((item) => (
              <RoutineListItem
                key={item.id}
                item={item}
                checked={completedIds.includes(item.id)}
                onToggle={onToggleRoutine}
                onDelete={onDeleteCustomRoutine}
              />
            ))
          )}
        </ul>
      </section>
    </div>
  );
}
