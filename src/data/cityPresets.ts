import type { AirQualityData, HouseholdProfile } from '../types';

export const DEFAULT_PROFILE: HouseholdProfile = {
  city: 'New Delhi',
  country: 'India',
  latitude: 28.6139,
  longitude: 77.209,
  householdSize: 4,
  sensitivities: ['children_under_12', 'asthma_respiratory'],
  commuteMode: 'petrol_car',
  heatingSource: 'electric_space_heater',
  cookingFuel: 'gas_stove',
  homeType: 'apartment_sealed',
};

export interface CityPreset {
  city: string;
  country: string;
  latitude: number;
  longitude: number;
  winterNote: string;
  fallbackAir: AirQualityData;
}

function pm25ToApproxUsAqi(pm25: number): number {
  if (pm25 <= 12) return Math.round((pm25 / 12) * 50);
  if (pm25 <= 35.4) return Math.round(51 + ((pm25 - 12.1) / 23.3) * 49);
  if (pm25 <= 55.4) return Math.round(101 + ((pm25 - 35.5) / 19.9) * 49);
  if (pm25 <= 150.4) return Math.round(151 + ((pm25 - 55.5) / 94.9) * 49);
  if (pm25 <= 250.4) return Math.round(201 + ((pm25 - 150.5) / 99.9) * 99);
  return Math.min(500, Math.round(301 + ((pm25 - 250.5) / 150) * 199));
}

function buildHourlyCurve(basePm25: number): AirQualityData['hourly'] {
  const multipliers = [
    1.12, 1.16, 1.18, 1.15, 1.18, 1.24, 1.32, 1.36, 1.28, 1.12, 0.92, 0.72, 0.58, 0.52, 0.5, 0.56,
    0.68, 0.88, 1.08, 1.22, 1.28, 1.25, 1.18, 1.14,
  ];
  return multipliers.map((mult, hourIndex) => {
    const pm25 = Math.max(8, Math.round(basePm25 * mult));
    return {
      hourLabel: `${String(hourIndex).padStart(2, '0')}:00`,
      hourIndex,
      pm25,
      usAqi: pm25ToApproxUsAqi(pm25),
    };
  });
}

export const CITY_PRESETS: CityPreset[] = [
  {
    city: 'New Delhi',
    country: 'India',
    latitude: 28.6139,
    longitude: 77.209,
    winterNote: 'Shallow Indo-Gangetic inversion traps traffic, dust, and seasonal biomass smoke.',
    fallbackAir: {
      city: 'New Delhi',
      country: 'India',
      latitude: 28.6139,
      longitude: 77.209,
      usAqi: 268,
      pm25: 192,
      pm10: 298,
      no2: 64,
      temperatureC: 12,
      windSpeedKmh: 5,
      humidityPct: 76,
      inversionRisk: 'Severe',
      updatedAt: new Date().toISOString(),
      source: 'seasonal_model',
      hourly: buildHourlyCurve(178),
    },
  },
  {
    city: 'Lahore',
    country: 'Pakistan',
    latitude: 31.5204,
    longitude: 74.3587,
    winterNote: 'Calm winter winds and high humidity create dense morning smog corridors.',
    fallbackAir: {
      city: 'Lahore',
      country: 'Pakistan',
      latitude: 31.5204,
      longitude: 74.3587,
      usAqi: 294,
      pm25: 224,
      pm10: 326,
      no2: 59,
      temperatureC: 11,
      windSpeedKmh: 4,
      humidityPct: 82,
      inversionRisk: 'Severe',
      updatedAt: new Date().toISOString(),
      source: 'seasonal_model',
      hourly: buildHourlyCurve(204),
    },
  },
  {
    city: 'Salt Lake City',
    country: 'United States',
    latitude: 40.7608,
    longitude: -111.891,
    winterNote: 'Wasatch Basin cold-air pool traps valley vehicle and heating emissions for days.',
    fallbackAir: {
      city: 'Salt Lake City',
      country: 'United States',
      latitude: 40.7608,
      longitude: -111.891,
      usAqi: 158,
      pm25: 68,
      pm10: 84,
      no2: 46,
      temperatureC: -1,
      windSpeedKmh: 6,
      humidityPct: 68,
      inversionRisk: 'High',
      updatedAt: new Date().toISOString(),
      source: 'seasonal_model',
      hourly: buildHourlyCurve(64),
    },
  },
  {
    city: 'Krakow',
    country: 'Poland',
    latitude: 50.0647,
    longitude: 19.945,
    winterNote: 'Vistula valley winter inversion concentrates residential heating particulates.',
    fallbackAir: {
      city: 'Krakow',
      country: 'Poland',
      latitude: 50.0647,
      longitude: 19.945,
      usAqi: 164,
      pm25: 79,
      pm10: 108,
      no2: 41,
      temperatureC: 0,
      windSpeedKmh: 7,
      humidityPct: 81,
      inversionRisk: 'High',
      updatedAt: new Date().toISOString(),
      source: 'seasonal_model',
      hourly: buildHourlyCurve(74),
    },
  },
  {
    city: 'Milan',
    country: 'Italy',
    latitude: 45.4642,
    longitude: 9.19,
    winterNote: 'Po Valley high-pressure winter domes slow air exchange across northern Italy.',
    fallbackAir: {
      city: 'Milan',
      country: 'Italy',
      latitude: 45.4642,
      longitude: 9.19,
      usAqi: 146,
      pm25: 54,
      pm10: 76,
      no2: 52,
      temperatureC: 4,
      windSpeedKmh: 6,
      humidityPct: 79,
      inversionRisk: 'High',
      updatedAt: new Date().toISOString(),
      source: 'seasonal_model',
      hourly: buildHourlyCurve(52),
    },
  },
  {
    city: 'Beijing',
    country: 'China',
    latitude: 39.9042,
    longitude: 116.4074,
    winterNote: 'Regional coal/heating haze builds rapidly when northern winds pause.',
    fallbackAir: {
      city: 'Beijing',
      country: 'China',
      latitude: 39.9042,
      longitude: 116.4074,
      usAqi: 184,
      pm25: 118,
      pm10: 164,
      no2: 54,
      temperatureC: 1,
      windSpeedKmh: 8,
      humidityPct: 58,
      inversionRisk: 'High',
      updatedAt: new Date().toISOString(),
      source: 'seasonal_model',
      hourly: buildHourlyCurve(110),
    },
  },
];

/** Finds a featured winter-smog city preset by case-insensitive city name. */
export function findCityPreset(cityName: string): CityPreset | undefined {
  const normalized = cityName.trim().toLowerCase();
  return CITY_PRESETS.find((preset) => preset.city.toLowerCase() === normalized);
}
