import type { AirQualityData, HouseholdProfile, ImpactSummary, RoutineItem } from '../types';
import {
  classifyAqi,
  findBestVentilationWindows,
  type VentilationWindowAnalysis,
} from './aqiMetrics';

function buildMorningRoutine(
  profile: HouseholdProfile,
  airQuality: AirQualityData,
  vent: VentilationWindowAnalysis,
  isSevere: boolean
): RoutineItem {
  if (profile.commuteMode === 'petrol_car' || profile.commuteMode === 'diesel_car') {
    return {
      id: 'r-morning-commute',
      period: 'morning',
      timeWindow: '07:15 – 08:30',
      title: 'Zero-Idle Departure & Cabin Recirculation',
      action:
        'Skip cold-engine warm-up idling, combine errands/school drop-off with one neighbor, and switch cabin HVAC to Recirculate (not Fresh Air) through congested intersections.',
      category: 'commute',
      directImpact:
        'Eliminating 8 minutes of cold winter idling cuts local tailpipe PM2.5 & NO₂ right at street breathing height by ~1.8 g/day and prevents cabin PM2.5 spikes by 65%.',
      exposureReductionPct: isSevere ? 18 : 12,
      dailyPm25AvoidedUg: isSevere ? 110 : 55,
      dailyCo2SavedKg: 1.9,
      dailyEmissionPm25Grams: 1.8,
    };
  }

  if (profile.commuteMode === 'two_wheeler' || profile.commuteMode === 'walking_cycling') {
    return {
      id: 'r-morning-commute',
      period: 'morning',
      timeWindow: '07:30 – 08:45',
      title: 'Side-Street Low-Exposure Route & Fitted N95',
      action: `Shift two blocks off arterial roads during the ${vent.peakStartHour}–${vent.peakEndHour} inversion trap${
        isSevere ? ' and wear a pinch-sealed N95/KF94 mask' : ''
      }.`,
      category: 'commute',
      directImpact:
        'Moving just 100 meters away from stop-and-go diesel corridors drops ultrafine black-carbon inhalation by 35–45%; a snug N95 filters >94% of PM2.5.',
      exposureReductionPct: isSevere ? 28 : 15,
      dailyPm25AvoidedUg: isSevere ? 165 : 65,
      dailyCo2SavedKg: 0.4,
      dailyEmissionPm25Grams: 0.2,
    };
  }

  return {
    id: 'r-morning-commute',
    period: 'morning',
    timeWindow: '07:30 – 09:00',
    title: 'Peak-Inversion Shelter & Transit Timing',
    action: `Avoid outdoor workouts during ${vent.peakStartHour}–${vent.peakEndHour} thermal trapping in ${airQuality.city}; run indoor HEPA/box-fan filtration while morning traffic peaks.`,
    category: 'indoor_air',
    directImpact:
      'Cold ground air traps morning exhaust under a shallow atmospheric lid—shifting exertion indoors cuts fine particle lung deposition by up to 4x compared to jogging in smog.',
    exposureReductionPct: isSevere ? 22 : 14,
    dailyPm25AvoidedUg: isSevere ? 130 : 50,
    dailyCo2SavedKg: 1.4,
    dailyEmissionPm25Grams: 0.6,
  };
}

function buildMiddayRoutine(vent: VentilationWindowAnalysis, isSevere: boolean): RoutineItem {
  return {
    id: 'r-midday-vent',
    period: 'midday',
    timeWindow: `${vent.bestStartHour} – ${vent.bestEndHour}`,
    title: vent.shouldVentilateBriefly
      ? 'Timed 10-Minute Cross-Ventilation Flush'
      : 'Closed-Window Recirculation Check',
    action: vent.advice,
    category: 'ventilation',
    directImpact: vent.shouldVentilateBriefly
      ? `Ventilating strictly during the midday mixing trough (${vent.bestAveragePm25} µg/m³ vs ${vent.peakAveragePm25} µg/m³ peak) flushes stale CO₂ while admitting ~60% fewer outdoor particles.`
      : 'Keeping exterior windows sealed when midday PM2.5 stays above 95 µg/m³ prevents indoor particle levels from equalizing with hazardous outdoor haze.',
    exposureReductionPct: 16,
    dailyPm25AvoidedUg: isSevere ? 95 : 40,
    dailyCo2SavedKg: 0.3,
    dailyEmissionPm25Grams: 0.1,
  };
}

function buildEveningCookingRoutine(profile: HouseholdProfile): RoutineItem {
  if (profile.cookingFuel === 'gas_stove' || profile.cookingFuel === 'biomass_chulha') {
    const isBiomass = profile.cookingFuel === 'biomass_chulha';
    return {
      id: 'r-evening-cook',
      period: 'evening',
      timeWindow: '18:00 – 20:00',
      title: 'Low-Smoke Dinner Prep & Active Exhaust Capture',
      action: isBiomass
        ? 'Use dry seasoned fuel or electric kettle/pressure cooker for boiling and simmering; keep kitchen door closed from sleeping rooms.'
        : 'Cook on back burners under high range-hood exhaust, use lids or a pressure cooker/induction plate, and avoid high-temp oil frying during sealed-window nights.',
      category: 'cooking',
      directImpact:
        'Indoor frying on open gas burners can spike kitchen PM2.5 above 300 µg/m³—worse than outside smog. Back-burner capture + pressure cooking cuts indoor smoke spikes by 70–85%.',
      exposureReductionPct: 24,
      dailyPm25AvoidedUg: 145,
      dailyCo2SavedKg: 0.9,
      dailyEmissionPm25Grams: isBiomass ? 4.5 : 0.7,
    };
  }

  return {
    id: 'r-evening-cook',
    period: 'evening',
    timeWindow: '18:00 – 20:00',
    title: 'Steam/Simmer Dinner & Damp-Cloth Dust Reset',
    action:
      'Favor low-smoke simmering or covered baking on induction, and damp-mop entryways instead of dry sweeping so settled soot is not kicked back into the air.',
    category: 'cooking',
    directImpact:
      'Dry brooms resuspend fine winter soot for 2+ hours; damp microfiber capture removes settled particles permanently and keeps evening indoor PM2.5 under 15 µg/m³.',
    exposureReductionPct: 14,
    dailyPm25AvoidedUg: 75,
    dailyCo2SavedKg: 0.5,
    dailyEmissionPm25Grams: 0.3,
  };
}

function buildEveningCommunityRoutine(
  profile: HouseholdProfile,
  airQuality: AirQualityData
): RoutineItem {
  if (profile.heatingSource === 'wood_biomass') {
    return {
      id: 'r-evening-heat',
      period: 'evening',
      timeWindow: '19:30 – 21:30',
      title: 'No-Burn Inversion Pledge & Layered Warmth',
      action:
        'Skip the wood stove/fireplace on high-inversion evenings; lower thermostat 1–2°C, layer thermal throws, and use an electric oil radiator only in the occupied room.',
      category: 'community',
      directImpact:
        'One evening of residential wood burning emits as much PM2.5 as driving 350+ km in a petrol car. Skipping a single burn prevents ~45 g of neighborhood smoke tonight.',
      exposureReductionPct: 15,
      dailyPm25AvoidedUg: 90,
      dailyCo2SavedKg: 3.4,
      dailyEmissionPm25Grams: 18.0,
    };
  }

  return {
    id: 'r-evening-heat',
    period: 'evening',
    timeWindow: '19:30 – 21:00',
    title: 'Neighborhood Smog Check & No-Burn / No-Idle Alert',
    action: `Share tomorrow's ${airQuality.city} air-window timing in your family or apartment chat and remind neighbors to avoid leaf/trash burning or idling cars during evening fog.`,
    category: 'community',
    directImpact:
      'Local open burning and evening idling account for sharp block-level smog spikes; coordinating just 10 neighbors amplifies clean-air impact by an order of magnitude.',
    exposureReductionPct: 8,
    dailyPm25AvoidedUg: 35,
    dailyCo2SavedKg: 0.8,
    dailyEmissionPm25Grams: 1.2,
  };
}

function buildNightSanctuaryRoutine(profile: HouseholdProfile, isSevere: boolean): RoutineItem {
  const hasKidsOrAsthma =
    profile.sensitivities.includes('children_under_12') ||
    profile.sensitivities.includes('asthma_respiratory');

  return {
    id: 'r-night-sanctuary',
    period: 'night',
    timeWindow: '21:30 – 06:30',
    title: hasKidsOrAsthma
      ? 'Clean-Air Sanctuary Bedroom (Priority Respiratory Recovery)'
      : 'Overnight Bedroom Filtration & Draft Seal',
    action:
      'Close bedroom doors, place a rolled damp towel or weatherstrip along drafty window sills, and run your HEPA purifier or DIY MERV-13 box fan on continuous medium-low overnight.',
    category: 'indoor_air',
    directImpact:
      'Because families spend 8+ continuous hours asleep, dropping bedroom PM2.5 below 12 µg/m³ cuts total 24-hour cumulative lung dose by over a third and lowers overnight airway inflammation.',
    exposureReductionPct: isSevere ? 26 : 18,
    dailyPm25AvoidedUg: isSevere ? 160 : 80,
    dailyCo2SavedKg: 0.1,
    dailyEmissionPm25Grams: 0,
  };
}

/** Builds a 5-step daily low-emission routine tailored to household setup and live air quality. */
export function buildTailoredRoutine(
  profile: HouseholdProfile,
  airQuality: AirQualityData
): RoutineItem[] {
  const vent = findBestVentilationWindows(airQuality.hourly);
  const isSevere = airQuality.usAqi >= 151;

  return [
    buildMorningRoutine(profile, airQuality, vent, isSevere),
    buildMiddayRoutine(vent, isSevere),
    buildEveningCookingRoutine(profile),
    buildEveningCommunityRoutine(profile, airQuality),
    buildNightSanctuaryRoutine(profile, isSevere),
  ];
}

/** Formats a concise plain-text family clean-air brief suitable for messaging apps. */
export function formatShareableFamilyBrief(
  profile: HouseholdProfile,
  airQuality: AirQualityData,
  routines: RoutineItem[],
  impact: ImpactSummary
): string {
  const aqiInfo = classifyAqi(airQuality.usAqi);
  const vent = findBestVentilationWindows(airQuality.hourly);
  const topActions = routines
    .slice(0, 3)
    .map((r) => `- ${r.timeWindow}: ${r.title}`)
    .join('\n');

  return [
    `Vayu Clean-Air Brief — ${airQuality.city}${airQuality.country ? `, ${airQuality.country}` : ''}`,
    `Air Quality: US AQI ${airQuality.usAqi} (${aqiInfo.label}) | PM2.5 ${airQuality.pm25} µg/m³ | Inversion: ${airQuality.inversionRisk}`,
    `Masking: ${aqiInfo.maskAdvice}`,
    `Safest Window: ${vent.bestStartHour}–${vent.bestEndHour} (${
      vent.shouldVentilateBriefly ? 'brief 10-min cross-ventilation' : 'keep windows sealed'
    })`,
    `Top Routine Steps (Family of ${profile.householdSize}):`,
    topActions,
    `Current Household Impact: -${impact.dailyExposureReductionPct}% PM2.5 exposure | ${impact.monthlyPm25EmissionsPreventedGrams} g/mo PM2.5 & ${impact.monthlyCo2SavedKg} kg/mo CO₂e prevented.`,
  ].join('\n');
}
