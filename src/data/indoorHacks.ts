import type { IndoorHack } from '../types';

export const INDOOR_HACKS: IndoorHack[] = [
  {
    id: 'hack-cr-box',
    title: 'Build a 4-Filter Corsi-Rosenthal Box Fan Purifier',
    category: 'filtration',
    costTier: 'DIY build ($60–$85)',
    roomScope: 'Living room or shared family space (up to 45 m²)',
    indoorPm25DropPct: 68,
    setupMinutes: 25,
    steps: [
      'Arrange four 20×20-inch MERV-13 pleated HVAC filters into a square cube with airflow arrows pointing inward.',
      'Tape the four filter corners and the cardboard bottom base tightly using duct tape so air cannot bypass the filter media.',
      'Place a standard 20-inch box fan facing upward on top, tape the perimeter, and cut a 15-inch circular cardboard shroud over the fan corners to stop backflow.',
    ],
    directImpactExplanation:
      'Delivers ~500 m³/h of Clean Air Delivery Rate (rivaling $400 commercial purifiers) for ~$70, dropping indoor PM2.5 by 60–75% within 30 minutes.',
    scienceNote:
      'Tested by UC Davis and EPA researchers: four MERV-13 filters drastically lower pressure drop so a box fan moves high airflow safely and quietly on medium speed.',
  },
  {
    id: 'hack-back-burner',
    title: 'Back-Burner Exhaust & Covered Simmer Protocol',
    category: 'cooking',
    costTier: 'Zero cost',
    roomScope: 'Kitchen & adjacent dining area',
    indoorPm25DropPct: 48,
    setupMinutes: 2,
    steps: [
      'Always cook on the rear burners closest to the wall and switch your range hood on 2 minutes before lighting the burner.',
      'Keep lids on pots, favor pressure-cooking or steaming over high-smoke searing on smog-alert nights, and leave the exhaust fan running 10 minutes after cooking.',
      'Close interior bedroom doors while cooking so cooking aerosols do not drift into sleeping areas.',
    ],
    directImpactExplanation:
      'High-heat cooking on front gas burners releases both PM2.5 oil droplets and NO₂ gas. Rear-burner hood capture removes ~75% of fumes before they enter your lungs.',
    scienceNote:
      'Lawrence Berkeley National Lab studies show rear burners improve capture efficiency from ~40% to over 75% on standard residential hoods.',
  },
  {
    id: 'hack-draft-seal',
    title: 'Silicone Weatherstripping & Entryway Threshold Seal',
    category: 'sealing',
    costTier: 'Low cost ($10–$30)',
    roomScope: 'Exterior windows & main door',
    indoorPm25DropPct: 32,
    setupMinutes: 30,
    steps: [
      'Run a hand along window sashes and exterior door bottoms on a breezy evening to feel cold infiltration drafts.',
      'Apply adhesive EPDM/silicone V-seal tape around leaky window frames and slide a foam draft stopper beneath the front door.',
      'In an emergency severe-smog night, press a lightly damp rolled towel across the gap of bedroom window tracks.',
    ],
    directImpactExplanation:
      'Slows outdoor-to-indoor smog infiltration (I/O ratio) by up to 40%, allowing your purifier to hold clean indoor air at a lower fan speed and cutting heating loss.',
    scienceNote:
      'In leaky urban apartments, outdoor PM2.5 enters mainly through perimeter cracks—reducing air leakage rate halves the particle load purifiers must fight.',
  },
  {
    id: 'hack-damp-clean',
    title: 'Damp Microfiber Wiping & Shoes-Off Entry Zone',
    category: 'sealing',
    costTier: 'Zero cost',
    roomScope: 'Whole home',
    indoorPm25DropPct: 22,
    setupMinutes: 10,
    steps: [
      'Place a dedicated shoe rack and washable mat right inside the door so outdoor soot, road dust, and tire particles stay out of bedrooms.',
      'Replace dry broom sweeping and feather dusting with a damp microfiber mop or cloth during winter smog months.',
      'If vacuuming, use only a sealed HEPA-filter vacuum and run room air filtration for 20 minutes afterward.',
    ],
    directImpactExplanation:
      'Prevents re-aerosolizing settled black carbon and heavy-metal street dust—especially vital for toddlers crawling and playing near floor level.',
    scienceNote:
      'Indoor particle sensors routinely record 3x–5x PM2.5 spikes for over 90 minutes after dry sweeping or unsealed vacuuming.',
  },
  {
    id: 'hack-inversion-vent',
    title: 'Midday Mixing-Layer Purge Ventilation',
    category: 'ventilation',
    costTier: 'Zero cost',
    roomScope: 'Whole home',
    indoorPm25DropPct: 26,
    setupMinutes: 10,
    steps: [
      'Never open windows at dawn (06:00–09:30) or late evening (19:00–23:00), when winter temperature inversions pin smoke near ground level.',
      'Check the Vayu hourly curve for the afternoon trough (typically 13:00–15:30) when sunlight warms the ground and dilutes smog.',
      'If trough PM2.5 drops below 95 µg/m³, open opposite windows for 8–10 minutes to clear stale CO₂, then close and run filtration on high for 15 minutes.',
    ],
    directImpactExplanation:
      'Balances fresh oxygen / low CO₂ (which prevents afternoon fatigue and headaches) while avoiding the 2x–3x higher smog load of morning and evening hours.',
    scienceNote:
      'Sealed bedrooms can exceed 1,800 ppm CO₂ overnight; timed short purges refresh oxygen rapidly without cooling interior thermal mass.',
  },
  {
    id: 'hack-bedroom-sanctuary',
    title: 'Dedicated Clean-Air Bedroom Sanctuary Sizing',
    category: 'filtration',
    costTier: 'Equipment ($120+)',
    roomScope: 'Primary or children’s bedroom',
    indoorPm25DropPct: 72,
    setupMinutes: 15,
    steps: [
      'Rather than trying to filter an entire open apartment with one undersized purifier, concentrate filtration in the closed bedroom where your family sleeps 8–9 hours.',
      'Position the purifier at least 30 cm away from walls and curtains, aiming clean airflow gently across the sleeping zone.',
      'Keep it on continuous Medium/Quiet mode all night so lungs get 8 full hours of recovery below 12 µg/m³.',
    ],
    directImpactExplanation:
      'Eight hours of clean overnight breathing cuts total 24-hour respiratory PM2.5 dose by 35–45% and measurably reduces morning coughing and wheezing.',
    scienceNote:
      'Clinical intervention studies in polluted winter cities link overnight bedroom HEPA filtration to lower systolic blood pressure and improved pediatric airway markers.',
  },
];
