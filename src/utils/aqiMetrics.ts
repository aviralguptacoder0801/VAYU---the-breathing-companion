import type { HourlyAirPoint, HouseholdProfile } from '../types';

export interface AqiClassification {
  level: 'good' | 'moderate' | 'sensitive' | 'unhealthy' | 'very_unhealthy' | 'hazardous';
  label: string;
  shortGuidance: string;
  maskAdvice: string;
  outdoorLimit: string;
  textClass: string;
  surfaceClass: string;
  barColor: string;
}

export interface VentilationWindowAnalysis {
  bestStartHour: string;
  bestEndHour: string;
  bestAveragePm25: number;
  peakStartHour: string;
  peakEndHour: string;
  peakAveragePm25: number;
  shouldVentilateBriefly: boolean;
  advice: string;
}

export interface CadrRecommendation {
  roomVolumeM3: number;
  targetAch: number;
  requiredCadrM3h: number;
  requiredCadrCfm: number;
  corsiRosenthalCovers: boolean;
  corsiRosenthalBoxesNeeded: number;
  estimatedMinutesToClearHalf: number;
}

export interface SmogTrend {
  direction: 'Clearing' | 'Rising' | 'Steady';
  deltaPm25: number;
  summary: string;
}

const WHO_VENTILATION_PM25_THRESHOLD = 95;
const CR_BOX_CADR_M3H = 500;
const M3H_TO_CFM = 0.5886;
const BERKELEY_EARTH_PM25_PER_CIGARETTE = 22;
const AQI_SCALE_MAX = 350;
const TREND_DELTA_THRESHOLD = 12;

const AQI_BANDS: ReadonlyArray<{ maxAqi: number; classification: AqiClassification }> = [
  {
    maxAqi: 50,
    classification: {
      level: 'good',
      label: 'Good',
      shortGuidance: 'Air quality is clean. Standard ventilation and outdoor play are safe.',
      maskAdvice: 'No mask required',
      outdoorLimit: 'Unrestricted',
      textClass: 'text-emerald-700',
      surfaceClass: 'bg-emerald-50 border-emerald-200',
      barColor: '#15803D',
    },
  },
  {
    maxAqi: 100,
    classification: {
      level: 'moderate',
      label: 'Moderate',
      shortGuidance:
        'Acceptable for most people; sensitive children or elders should avoid roadside idling zones.',
      maskAdvice: 'Optional for sensitive lungs near traffic',
      outdoorLimit: 'Normal activity; avoid peak rush hour',
      textClass: 'text-amber-700',
      surfaceClass: 'bg-amber-50 border-amber-200',
      barColor: '#A16207',
    },
  },
  {
    maxAqi: 150,
    classification: {
      level: 'sensitive',
      label: 'Unhealthy for Sensitive Groups',
      shortGuidance:
        'Winter inversion is trapping fine particles. Shift strenuous play indoors and ventilate only at midday.',
      maskAdvice: 'Well-fitted N95/KF94 for children, seniors & asthma',
      outdoorLimit: 'Short trips only for sensitive groups',
      textClass: 'text-orange-700',
      surfaceClass: 'bg-orange-50 border-orange-200',
      barColor: '#C2410C',
    },
  },
  {
    maxAqi: 200,
    classification: {
      level: 'unhealthy',
      label: 'Unhealthy',
      shortGuidance:
        'Everyone breathes elevated PM2.5 outdoors. Keep windows sealed during morning/evening peaks and run HEPA filtration.',
      maskAdvice: 'N95 / FFP2 strongly recommended outdoors',
      outdoorLimit: 'Move exercise indoors; brief errands only',
      textClass: 'text-red-700',
      surfaceClass: 'bg-red-50 border-red-200',
      barColor: '#DC2626',
    },
  },
  {
    maxAqi: 300,
    classification: {
      level: 'very_unhealthy',
      label: 'Very Unhealthy',
      shortGuidance:
        'Severe winter smog episode. Seal exterior drafts, avoid gas/fry smoke indoors, and use continuous filtration in bedrooms.',
      maskAdvice: 'Fitted N95 / FFP2 required for any outdoor trip',
      outdoorLimit: 'Avoid outdoor exertion; consolidate essential trips',
      textClass: 'text-rose-800',
      surfaceClass: 'bg-rose-50 border-rose-200',
      barColor: '#991B1B',
    },
  },
  {
    maxAqi: Number.POSITIVE_INFINITY,
    classification: {
      level: 'hazardous',
      label: 'Hazardous',
      shortGuidance:
        'Emergency smog conditions. Create a dedicated clean-air bedroom, run purifiers on high, and avoid all non-essential vehicle trips.',
      maskAdvice: 'Tight-seal N95/P100 mandatory outdoors',
      outdoorLimit: 'Stay indoors; postpone outdoor school sports',
      textClass: 'text-purple-900',
      surfaceClass: 'bg-purple-50 border-purple-200',
      barColor: '#6B21A8',
    },
  },
];

/** Maps a US EPA AQI score to plain-language guidance and visual status tokens. */
export function classifyAqi(aqi: number): AqiClassification {
  const safeAqi = Math.max(0, Math.round(aqi));
  const match = AQI_BANDS.find((band) => safeAqi <= band.maxAqi);
  return (match ?? AQI_BANDS[AQI_BANDS.length - 1]).classification;
}

/** Finds the 3-hour lowest-PM2.5 ventilation trough and peak smog window. */
export function findBestVentilationWindows(hourly: HourlyAirPoint[]): VentilationWindowAnalysis {
  if (!hourly || hourly.length === 0) {
    return {
      bestStartHour: '13:00',
      bestEndHour: '15:00',
      bestAveragePm25: 55,
      peakStartHour: '07:00',
      peakEndHour: '10:00',
      peakAveragePm25: 140,
      shouldVentilateBriefly: true,
      advice:
        'Mid-afternoon typically offers the deepest thermal mixing layer for brief 10-minute cross-ventilation.',
    };
  }

  const windowSize = Math.min(3, hourly.length);
  let bestIdx = 0;
  let bestAvg = Number.POSITIVE_INFINITY;
  let peakIdx = 0;
  let peakAvg = -1;

  for (let i = 0; i <= hourly.length - windowSize; i++) {
    let sum = 0;
    for (let j = 0; j < windowSize; j++) {
      sum += hourly[i + j].pm25;
    }
    const avg = sum / windowSize;
    if (avg < bestAvg) {
      bestAvg = avg;
      bestIdx = i;
    }
    if (avg > peakAvg) {
      peakAvg = avg;
      peakIdx = i;
    }
  }

  const bestStart = hourly[bestIdx].hourLabel;
  const bestEnd = hourly[Math.min(hourly.length - 1, bestIdx + windowSize - 1)].hourLabel;
  const peakStart = hourly[peakIdx].hourLabel;
  const peakEnd = hourly[Math.min(hourly.length - 1, peakIdx + windowSize - 1)].hourLabel;
  const roundedBest = Math.round(bestAvg);
  const roundedPeak = Math.round(peakAvg);
  const shouldVentilateBriefly = roundedBest < WHO_VENTILATION_PM25_THRESHOLD;

  const advice = shouldVentilateBriefly
    ? `Open opposite windows for 8–10 minutes between ${bestStart} and ${bestEnd} (PM2.5 dips to ~${roundedBest} µg/m³) to flush indoor CO₂ without pulling in peak smog.`
    : `Outdoor PM2.5 stays elevated even at its ${bestStart}–${bestEnd} trough (~${roundedBest} µg/m³). Keep windows sealed and rely on HEPA/MERV-13 recirculation; crack a window for 3 minutes only if CO₂ feels stuffy.`;

  return {
    bestStartHour: bestStart,
    bestEndHour: bestEnd,
    bestAveragePm25: roundedBest,
    peakStartHour: peakStart,
    peakEndHour: peakEnd,
    peakAveragePm25: roundedPeak,
    shouldVentilateBriefly,
    advice,
  };
}

/** Calculates required purifier CADR and DIY Corsi-Rosenthal box sizing for a room. */
export function calculateCadrRecommendation(
  areaSqm: number,
  ceilingHeightM: number,
  outdoorAqi: number
): CadrRecommendation {
  const safeArea = Math.max(6, Math.min(200, areaSqm));
  const safeHeight = Math.max(2.0, Math.min(5.0, ceilingHeightM));
  const volume = safeArea * safeHeight;

  const targetAch = outdoorAqi > 200 ? 6 : outdoorAqi > 120 ? 5 : 4;
  const requiredCadrM3h = Math.round(volume * targetAch);
  const requiredCadrCfm = Math.round(requiredCadrM3h * M3H_TO_CFM);
  const corsiRosenthalBoxesNeeded = Math.max(1, Math.ceil(requiredCadrM3h / CR_BOX_CADR_M3H));
  const corsiRosenthalCovers = requiredCadrM3h <= CR_BOX_CADR_M3H;
  const estimatedMinutesToClearHalf = Math.max(5, Math.round((Math.log(2) / targetAch) * 60));

  return {
    roomVolumeM3: Math.round(volume),
    targetAch,
    requiredCadrM3h,
    requiredCadrCfm,
    corsiRosenthalCovers,
    corsiRosenthalBoxesNeeded,
    estimatedMinutesToClearHalf,
  };
}

/** Validates household profile form input before saving. */
export function validateProfile(profile: HouseholdProfile): string | null {
  if (!profile.city || profile.city.trim().length < 2) {
    return 'Please enter a valid city name (at least 2 characters).';
  }
  if (
    !Number.isFinite(profile.householdSize) ||
    profile.householdSize < 1 ||
    profile.householdSize > 20
  ) {
    return 'Household size must be between 1 and 20 people.';
  }
  return null;
}

/** Maps AQI to a clamped 0–100 percentage for scale indicators. */
export function getAqiScalePercent(aqi: number): number {
  const clamped = Math.max(0, Math.min(AQI_SCALE_MAX, aqi));
  return Math.round((clamped / AQI_SCALE_MAX) * 100);
}

/** Estimates 24-hour cigarette-equivalent exposure using Berkeley Earth's ~22 µg/m³ rule. */
export function calculateCigaretteEquivalence(pm25: number): number {
  if (!Number.isFinite(pm25) || pm25 < 5) return 0;
  return Math.round((pm25 / BERKELEY_EARTH_PM25_PER_CIGARETTE) * 10) / 10;
}

/** Computes the 3-hour PM2.5 trend direction with late-evening boundary handling. */
export function getSmogTrend(hourly: HourlyAirPoint[], currentHourIndex?: number): SmogTrend {
  if (!hourly || hourly.length < 4) {
    return {
      direction: 'Steady',
      deltaPm25: 0,
      summary: 'Stable levels expected over the next few hours.',
    };
  }

  const nowIdx =
    currentHourIndex !== undefined
      ? Math.max(0, Math.min(hourly.length - 1, currentHourIndex))
      : Math.min(hourly.length - 1, new Date().getHours());

  const hasForwardWindow = nowIdx + 3 < hourly.length;
  const startIdx = hasForwardWindow ? nowIdx : Math.max(0, hourly.length - 4);
  const endIdx = hasForwardWindow ? nowIdx + 3 : hourly.length - 1;

  const startVal = hourly[startIdx]?.pm25 ?? hourly[0].pm25;
  const endVal = hourly[endIdx]?.pm25 ?? startVal;
  const delta = Math.round(endVal - startVal);
  const horizonLabel = hasForwardWindow ? 'over the next 3 hours' : 'into late evening';

  if (delta <= -TREND_DELTA_THRESHOLD) {
    return {
      direction: 'Clearing',
      deltaPm25: delta,
      summary: `Expected to dip by ~${Math.abs(delta)} µg/m³ ${horizonLabel}.`,
    };
  }
  if (delta >= TREND_DELTA_THRESHOLD) {
    return {
      direction: 'Rising',
      deltaPm25: delta,
      summary: `Expected to climb by ~${delta} µg/m³ ${horizonLabel}.`,
    };
  }
  return {
    direction: 'Steady',
    deltaPm25: delta,
    summary: `PM2.5 expected to stay near current levels ${horizonLabel}.`,
  };
}
