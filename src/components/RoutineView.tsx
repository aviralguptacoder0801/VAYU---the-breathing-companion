import { useWorkspace } from '../context/WorkspaceContext';
import {
  classifyAqi,
  findBestVentilationWindows,
  formatShareableFamilyBrief,
  getActivityGuidance,
} from '../utils/airQuality';
import { ActivityGuideStrip } from './ActivityGuideStrip';
import { AqiOverviewCard } from './AqiOverviewCard';
import { CitySearchHeader } from './CitySearchHeader';
import { HourlySmogChart } from './HourlySmogChart';
import { ImpactLedgerCard } from './ImpactLedgerCard';
import { RoutineChecklistSection } from './RoutineChecklistSection';

/** Renders the primary Today's Air & Routine dashboard composed of telemetry, guidance, chart, impact, and checklist sections. */
export function RoutineView() {
  const { profile, airQuality, loadingAir, airError, routines, impact, selectCity, refreshAir } =
    useWorkspace();

  const aqiInfo = classifyAqi(airQuality.usAqi);
  const ventilation = findBestVentilationWindows(airQuality.hourly);
  const activityItems = getActivityGuidance(airQuality, profile.sensitivities);

  return (
    <div className="space-y-7">
      <CitySearchHeader
        airQuality={airQuality}
        shortGuidance={aqiInfo.shortGuidance}
        loadingAir={loadingAir}
        onSelectCity={selectCity}
        onRefreshAir={refreshAir}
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

      <RoutineChecklistSection ventilation={ventilation} />
    </div>
  );
}
