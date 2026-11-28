import type { SustainableSwap } from '../types';

export const SUSTAINABLE_SWAPS: SustainableSwap[] = [
  {
    id: 'swap-school-carpool',
    title: '3-Family School & Commute Carpool Rotation',
    category: 'commute',
    currentHabit: 'Daily solo petrol/diesel car trip during peak morning inversion',
    sustainableAlternative: 'Shared 3-family neighborhood carpool + strict zero-idling drop-off',
    monthlyPm25PreventedGrams: 54,
    monthlyCo2SavedKg: 82,
    exposureReductionPct: 14,
    monthlyCostDeltaUsd: -65,
    directImpactExplanation:
      'Takes 2 cold-start cars off congested neighborhood streets every morning—cold engines emit up to 5x more fine particulates during the first 3 km.',
    communityRippleNote:
      'When 20 school families adopt carpool rotations, morning drop-off gate NO₂ and PM2.5 plumes drop noticeably for every child walking into school.',
    matchingCommutes: ['petrol_car', 'diesel_car'],
  },
  {
    id: 'swap-metro-transit',
    title: 'Shift 3 Workdays/Week to Electric Transit or Rail',
    category: 'commute',
    currentHabit: '5-day private car or petrol two-wheeler commute in stop-and-go traffic',
    sustainableAlternative: 'Electric metro, bus, or commuter rail on heavy-smog weekdays',
    monthlyPm25PreventedGrams: 72,
    monthlyCo2SavedKg: 115,
    exposureReductionPct: 18,
    monthlyCostDeltaUsd: -85,
    directImpactExplanation:
      'Eliminates both tailpipe exhaust and brake/tire wear PM2.5 on high-inversion corridors while shielding riders from open roadside fumes.',
    communityRippleNote:
      'Shifting 50 commuters off arterial roads removes ~5.7 metric tons of CO₂e and 3.6 kg of urban PM2.5 every winter month.',
    matchingCommutes: ['petrol_car', 'diesel_car', 'two_wheeler'],
  },
  {
    id: 'swap-no-wood-heat',
    title: 'Replace Fireplace / Wood Stove Evenings with Zoned Electric Warmth',
    category: 'heating',
    currentHabit: 'Burning firewood, coal, or briquettes during winter evenings',
    sustainableAlternative:
      'Heat-pump / oil-filled electric radiator in occupied room + thermal draft seal',
    monthlyPm25PreventedGrams: 620,
    monthlyCo2SavedKg: 94,
    exposureReductionPct: 24,
    monthlyCostDeltaUsd: -18,
    directImpactExplanation:
      'Residential wood smoke is one of the single highest per-household PM2.5 sources in winter valleys—one fireplace evening equals hundreds of kilometers of car exhaust.',
    communityRippleNote:
      'Just 15 households pausing wood burning on inversion nights eliminates over 9 kg of toxic smoke sitting directly at roof and bedroom window height.',
    matchingHeating: ['wood_biomass'],
  },
  {
    id: 'swap-electric-cook',
    title: 'Single-Burner Induction & Electric Kettle Daily Swap',
    category: 'cooking',
    currentHabit: 'Open gas stove or biomass cooking for daily tea, boiling, and stews',
    sustainableAlternative:
      'Portable $55 countertop induction hob + electric kettle for 70% of meals',
    monthlyPm25PreventedGrams: 88,
    monthlyCo2SavedKg: 38,
    exposureReductionPct: 22,
    monthlyCostDeltaUsd: -14,
    directImpactExplanation:
      'Cuts indoor kitchen NO₂ and combustion particulates at the source without waiting for a full kitchen remodel, while boiling water twice as fast.',
    communityRippleNote:
      'Widespread electric cooking eliminates daily indoor NO₂ peaks linked to childhood asthma flare-ups in tightly sealed winter homes.',
    matchingCooking: ['gas_stove', 'biomass_chulha', 'mixed'],
  },
  {
    id: 'swap-no-burn-compost',
    title: 'Community Dry-Leaf Mulching Instead of Winter Open Burning',
    category: 'community',
    currentHabit: 'Sweeping winter leaves or yard waste into roadside burn piles',
    sustainableAlternative: 'Shared apartment/block compost bin or municipal mulch collection',
    monthlyPm25PreventedGrams: 195,
    monthlyCo2SavedKg: 42,
    exposureReductionPct: 10,
    monthlyCostDeltaUsd: 0,
    directImpactExplanation:
      'Smoldering damp winter leaves burn at low temperatures, releasing dense clouds of PM2.5, PAHs, and carbon monoxide right beside ground-floor windows.',
    communityRippleNote:
      'Organizing a single apartment society or street block to ban leaf burning removes one of the most preventable local smog spikes every evening.',
  },
  {
    id: 'swap-smart-thermostat',
    title: '1.5°C Winter Setback + Draft-Sealed Zone Heating',
    category: 'heating',
    currentHabit: 'Heating unoccupied rooms all day with gas furnace or continuous space heaters',
    sustainableAlternative:
      '1.5°C thermostat setback, closed doors to unused rooms, and warm layers',
    monthlyPm25PreventedGrams: 28,
    monthlyCo2SavedKg: 64,
    exposureReductionPct: 6,
    monthlyCostDeltaUsd: -36,
    directImpactExplanation:
      'Reduces residential boiler NOx and peak winter power-plant demand by ~12–15% immediately with zero comfort loss once drafts are sealed.',
    communityRippleNote:
      'Across 100 neighborhood homes, a modest 1.5°C setback avoids 6.4 tons of CO₂e per winter month and cuts gas heating bills significantly.',
    matchingHeating: ['gas_furnace', 'electric_space_heater'],
  },
];
