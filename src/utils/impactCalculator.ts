import type {
  AirQualityData,
  HouseholdProfile,
  ImpactSummary,
  IndoorHack,
  RoutineItem,
  SustainableSwap,
} from '../types';
import { findBestVentilationWindows, type VentilationWindowAnalysis } from './aqiMetrics';

export interface ActivityGuidanceItem {
  id: 'outdoor_play' | 'windows' | 'commute' | 'filtration';
  activity: string;
  status: 'safe' | 'caution' | 'avoid';
  verdict: string;
  detail: string;
}

const MAX_EXPOSURE_REDUCTION_PCT = 92;
const ROUTINE_MONTHLY_DAYS = 24;

/** Calculates personal and community exposure/emission impact across active commitments. */
export function calculateImpactSummary(
  completedRoutines: RoutineItem[],
  adoptedSwaps: SustainableSwap[],
  appliedHacks: IndoorHack[],
  communityHouseholds: number
): ImpactSummary {
  const safeHouseholds = Math.max(1, Math.round(communityHouseholds));

  let remainingExposureFactor = 1;
  for (const r of completedRoutines) {
    remainingExposureFactor *= 1 - Math.min(0.45, Math.max(0, r.exposureReductionPct) / 100);
  }
  for (const h of appliedHacks) {
    const weightedDrop = (Math.min(75, Math.max(0, h.indoorPm25DropPct)) / 100) * 0.45;
    remainingExposureFactor *= 1 - weightedDrop;
  }
  for (const s of adoptedSwaps) {
    remainingExposureFactor *= 1 - Math.min(0.25, Math.max(0, s.exposureReductionPct) / 100);
  }

  const dailyExposureReductionPct = Math.min(
    MAX_EXPOSURE_REDUCTION_PCT,
    Math.round((1 - remainingExposureFactor) * 100)
  );

  const dailyPm25InhalationAvoidedUg = Math.round(
    completedRoutines.reduce((acc, r) => acc + r.dailyPm25AvoidedUg, 0) +
      appliedHacks.reduce((acc, h) => acc + Math.round(h.indoorPm25DropPct * 2.4), 0)
  );

  const monthlyRoutinePm25Grams = completedRoutines.reduce(
    (acc, r) => acc + r.dailyEmissionPm25Grams * ROUTINE_MONTHLY_DAYS,
    0
  );
  const monthlySwapPm25Grams = adoptedSwaps.reduce(
    (acc, s) => acc + s.monthlyPm25PreventedGrams,
    0
  );
  const monthlyPm25EmissionsPreventedGrams =
    Math.round((monthlyRoutinePm25Grams + monthlySwapPm25Grams) * 10) / 10;

  const monthlyRoutineCo2Kg = completedRoutines.reduce(
    (acc, r) => acc + r.dailyCo2SavedKg * ROUTINE_MONTHLY_DAYS,
    0
  );
  const monthlySwapCo2Kg = adoptedSwaps.reduce((acc, s) => acc + s.monthlyCo2SavedKg, 0);
  const monthlyCo2SavedKg = Math.round((monthlyRoutineCo2Kg + monthlySwapCo2Kg) * 10) / 10;

  const monthlyCostSavingsUsd = Math.round(
    adoptedSwaps.reduce((acc, s) => acc - s.monthlyCostDeltaUsd, 0)
  );

  const communityPm25PreventedGrams =
    Math.round(monthlyPm25EmissionsPreventedGrams * safeHouseholds * 10) / 10;
  const communityCo2SavedKg = Math.round(monthlyCo2SavedKg * safeHouseholds * 10) / 10;

  return {
    dailyExposureReductionPct,
    dailyPm25InhalationAvoidedUg,
    monthlyPm25EmissionsPreventedGrams,
    monthlyCo2SavedKg,
    monthlyCostSavingsUsd,
    communityPm25PreventedGrams,
    communityCo2SavedKg,
    completedRoutineCount: completedRoutines.length,
    appliedHacksCount: appliedHacks.length,
    adoptedSwapsCount: adoptedSwaps.length,
  };
}

/** Sorts sustainable swaps so matches for the user's household profile appear first. */
export function getPrioritizedSwaps(
  profile: HouseholdProfile,
  swaps: SustainableSwap[]
): Array<SustainableSwap & { isTailoredMatch: boolean }> {
  return swaps
    .map((swap) => {
      const commuteMatch = swap.matchingCommutes?.includes(profile.commuteMode) ?? false;
      const heatingMatch = swap.matchingHeating?.includes(profile.heatingSource) ?? false;
      const cookingMatch = swap.matchingCooking?.includes(profile.cookingFuel) ?? false;
      return { ...swap, isTailoredMatch: commuteMatch || heatingMatch || cookingMatch };
    })
    .sort((a, b) => Number(b.isTailoredMatch) - Number(a.isTailoredMatch));
}

function getOutdoorPlayGuidance(aqi: number, hasSensitive: boolean): ActivityGuidanceItem {
  if (aqi <= 50) {
    return {
      id: 'outdoor_play',
      activity: 'Outdoor play & exercise',
      status: 'safe',
      verdict: 'Safe outdoors',
      detail: 'Clean air for parks, school recess, and outdoor sports.',
    };
  }
  if (aqi <= 100) {
    return {
      id: 'outdoor_play',
      activity: 'Outdoor play & exercise',
      status: hasSensitive ? 'caution' : 'safe',
      verdict: hasSensitive ? 'Avoid busy roads' : 'Generally safe',
      detail: hasSensitive
        ? 'Keep children and sensitive adults away from idling traffic.'
        : 'Normal outdoor activity is fine; favor parks over main roads.',
    };
  }
  if (aqi <= 150) {
    return {
      id: 'outdoor_play',
      activity: 'Outdoor play & exercise',
      status: hasSensitive ? 'avoid' : 'caution',
      verdict: hasSensitive ? 'Move indoors' : 'Keep trips brief',
      detail: hasSensitive
        ? 'Shift kids’ sports and vigorous play indoors today.'
        : 'Limit strenuous outdoor workouts to under 25 minutes.',
    };
  }
  return {
    id: 'outdoor_play',
    activity: 'Outdoor play & exercise',
    status: 'avoid',
    verdict: 'Stay indoors',
    detail: 'Skip outdoor running or recess; fine particles penetrate deep lungs.',
  };
}

function getWindowGuidance(aqi: number, vent: VentilationWindowAnalysis): ActivityGuidanceItem {
  if (aqi <= 75) {
    return {
      id: 'windows',
      activity: 'Windows & fresh air',
      status: 'safe',
      verdict: 'Open freely',
      detail: 'Natural cross-ventilation keeps indoor CO₂ and cooking fumes low.',
    };
  }
  if (vent.shouldVentilateBriefly) {
    return {
      id: 'windows',
      activity: 'Windows & fresh air',
      status: 'caution',
      verdict: `Open ${vent.bestStartHour}–${vent.bestEndHour}`,
      detail: `Keep sealed now; flush rooms 10 min during the afternoon dip (~${vent.bestAveragePm25} µg/m³).`,
    };
  }
  return {
    id: 'windows',
    activity: 'Windows & fresh air',
    status: 'avoid',
    verdict: 'Keep sealed',
    detail: 'Outdoor PM2.5 remains high all day—seal drafts and recirculate filtered air.',
  };
}

function getCommuteGuidance(aqi: number, hasSensitive: boolean): ActivityGuidanceItem {
  if (aqi <= 100) {
    return {
      id: 'commute',
      activity: 'Commute & masking',
      status: 'safe',
      verdict: 'No mask needed',
      detail: 'Walk, cycle, or take transit normally; avoid standing by tailpipes.',
    };
  }
  if (aqi <= 150) {
    return {
      id: 'commute',
      activity: 'Commute & masking',
      status: 'caution',
      verdict: hasSensitive ? 'N95 for sensitive' : 'Side-street route',
      detail: 'Use car cabin recirculation and avoid peak arterial traffic lanes.',
    };
  }
  return {
    id: 'commute',
    activity: 'Commute & masking',
    status: 'avoid',
    verdict: 'Wear fitted N95',
    detail: 'Pinch-sealed N95/KF94 outdoors; consolidate errands or share a ride.',
  };
}

function getFiltrationGuidance(aqi: number): ActivityGuidanceItem {
  if (aqi <= 75) {
    return {
      id: 'filtration',
      activity: 'Indoor air filtration',
      status: 'safe',
      verdict: 'Low / standby',
      detail: 'Run kitchen range hood while cooking; purifier optional.',
    };
  }
  if (aqi <= 150) {
    return {
      id: 'filtration',
      activity: 'Indoor air filtration',
      status: 'caution',
      verdict: 'Run on medium',
      detail: 'Filter occupied living areas and bedrooms overnight.',
    };
  }
  return {
    id: 'filtration',
    activity: 'Indoor air filtration',
    status: 'avoid',
    verdict: 'Run on high',
    detail: 'Run HEPA or DIY MERV-13 box continuously in closed sleeping rooms.',
  };
}

/** Generates 4 plain-language family activity verdicts from current AQI and sensitivities. */
export function getActivityGuidance(
  airQuality: AirQualityData,
  sensitivities: HouseholdProfile['sensitivities']
): ActivityGuidanceItem[] {
  const aqi = Math.max(0, Math.round(airQuality.usAqi));
  const vent = findBestVentilationWindows(airQuality.hourly);
  const hasSensitive =
    sensitivities.includes('children_under_12') ||
    sensitivities.includes('older_adults_65') ||
    sensitivities.includes('asthma_respiratory');

  return [
    getOutdoorPlayGuidance(aqi, hasSensitive),
    getWindowGuidance(aqi, vent),
    getCommuteGuidance(aqi, hasSensitive),
    getFiltrationGuidance(aqi),
  ];
}
