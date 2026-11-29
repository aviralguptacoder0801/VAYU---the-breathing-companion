import { DEFAULT_PROFILE } from '../data/presets.ts';
import type {
  CommuteMode,
  CookingFuel,
  HealthJournalEntry,
  HeatingSource,
  HomeType,
  HouseholdProfile,
  RoutineItem,
  SensitivityGroup,
} from '../types.ts';
import { createUnionGuard, isFiniteNumber, isRecord } from './typeGuards.ts';

/** Runtime guard validating allowed commute mode values. */
export const isCommuteMode = createUnionGuard<readonly CommuteMode[]>([
  'petrol_car',
  'diesel_car',
  'two_wheeler',
  'public_transit',
  'walking_cycling',
  'remote',
]);

/** Runtime guard validating allowed winter heating source values. */
export const isHeatingSource = createUnionGuard<readonly HeatingSource[]>([
  'wood_biomass',
  'gas_furnace',
  'electric_space_heater',
  'heat_pump',
  'minimal_heating',
]);

/** Runtime guard validating allowed kitchen cooking fuel values. */
export const isCookingFuel = createUnionGuard<readonly CookingFuel[]>([
  'gas_stove',
  'biomass_chulha',
  'induction_electric',
  'mixed',
]);

/** Runtime guard validating allowed home envelope types. */
export const isHomeType = createUnionGuard<readonly HomeType[]>([
  'apartment_sealed',
  'older_drafty_home',
  'independent_house',
]);

/** Runtime guard validating allowed household air-sensitivity groups. */
export const isSensitivityGroup = createUnionGuard<readonly SensitivityGroup[]>([
  'children_under_12',
  'older_adults_65',
  'asthma_respiratory',
  'outdoor_commuter',
]);

/**
 * Sanitizes an unknown localStorage value into a valid HouseholdProfile,
 * falling back to DEFAULT_PROFILE fields when any stored value is malformed.
 */
export function sanitizeStoredProfile(raw: unknown): HouseholdProfile {
  if (!isRecord(raw)) return DEFAULT_PROFILE;

  const city =
    typeof raw.city === 'string' && raw.city.trim().length >= 2
      ? raw.city.trim()
      : DEFAULT_PROFILE.city;
  const country = typeof raw.country === 'string' ? raw.country.trim() : DEFAULT_PROFILE.country;
  const householdSize =
    isFiniteNumber(raw.householdSize) && raw.householdSize >= 1 && raw.householdSize <= 20
      ? Math.round(raw.householdSize)
      : DEFAULT_PROFILE.householdSize;

  const sensitivities = Array.isArray(raw.sensitivities)
    ? raw.sensitivities.filter(isSensitivityGroup)
    : DEFAULT_PROFILE.sensitivities;

  return {
    city,
    country,
    latitude: isFiniteNumber(raw.latitude) ? raw.latitude : DEFAULT_PROFILE.latitude,
    longitude: isFiniteNumber(raw.longitude) ? raw.longitude : DEFAULT_PROFILE.longitude,
    householdSize,
    sensitivities,
    commuteMode: isCommuteMode(raw.commuteMode) ? raw.commuteMode : DEFAULT_PROFILE.commuteMode,
    heatingSource: isHeatingSource(raw.heatingSource)
      ? raw.heatingSource
      : DEFAULT_PROFILE.heatingSource,
    cookingFuel: isCookingFuel(raw.cookingFuel) ? raw.cookingFuel : DEFAULT_PROFILE.cookingFuel,
    homeType: isHomeType(raw.homeType) ? raw.homeType : DEFAULT_PROFILE.homeType,
  };
}

/** Filters an unknown stored value into an array of non-empty strings. */
export function sanitizeStringArray(raw: unknown, fallback: string[]): string[] {
  if (!Array.isArray(raw)) return fallback;
  return raw.filter((item): item is string => typeof item === 'string' && item.length > 0);
}

/** Clamps a stored numeric preference into a bounded positive integer range. */
export function sanitizePositiveInteger(
  raw: unknown,
  fallback: number,
  min = 1,
  max = 300
): number {
  if (!isFiniteNumber(raw)) return fallback;
  return Math.max(min, Math.min(max, Math.round(raw)));
}

/** Validates persisted custom routine items and drops malformed entries. */
export function sanitizeStoredRoutines(raw: unknown): RoutineItem[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter((item): item is RoutineItem => {
    if (!isRecord(item)) return false;
    return (
      typeof item.id === 'string' &&
      typeof item.title === 'string' &&
      typeof item.period === 'string' &&
      typeof item.timeWindow === 'string' &&
      isFiniteNumber(item.exposureReductionPct)
    );
  });
}

/** Validates persisted family health journal entries and drops malformed records. */
export function sanitizeStoredJournalEntries(
  raw: unknown,
  fallback: HealthJournalEntry[]
): HealthJournalEntry[] {
  if (!Array.isArray(raw)) return fallback;
  return raw.filter((item): item is HealthJournalEntry => {
    if (!isRecord(item)) return false;
    return (
      typeof item.id === 'string' &&
      typeof item.transcript === 'string' &&
      typeof item.recordedAt === 'string' &&
      Array.isArray(item.detectedSymptoms)
    );
  });
}
