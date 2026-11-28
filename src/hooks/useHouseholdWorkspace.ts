import { useCallback, useMemo, useState } from 'react';
import { DEFAULT_PROFILE, INDOOR_HACKS, SUSTAINABLE_SWAPS } from '../data/presets';
import type { AirQualityData, HouseholdProfile, ImpactSummary, RoutineItem } from '../types';
import { buildTailoredRoutine, calculateImpactSummary } from '../utils/airQuality';
import {
  sanitizePositiveInteger,
  sanitizeStoredProfile,
  sanitizeStoredRoutines,
  sanitizeStringArray,
} from '../utils/storage';
import type { ResolvedCityMetadata } from './useAirQuality';
import { useLocalStorage } from './useLocalStorage';

const STORAGE_KEYS = {
  profile: 'vayu_profile_v1',
  completedRoutines: 'vayu_completed_routines_v1',
  appliedHacks: 'vayu_applied_hacks_v1',
  adoptedSwaps: 'vayu_adopted_swaps_v1',
  customRoutines: 'vayu_custom_routines_v1',
  communityHouseholds: 'vayu_community_households_v1',
} as const;

export interface HouseholdWorkspaceState {
  profile: HouseholdProfile;
  completedRoutineIds: string[];
  appliedHackIds: string[];
  adoptedSwapIds: string[];
  communityHouseholds: number;
  hasAiOverrides: boolean;
  setProfile: (value: HouseholdProfile | ((prev: HouseholdProfile) => HouseholdProfile)) => void;
  setCommunityHouseholds: (value: number) => void;
  setAiRoutineOverrides: (items: RoutineItem[] | null) => void;
  syncResolvedLocation: (location: ResolvedCityMetadata) => void;
  toggleRoutine: (id: string) => void;
  addCustomRoutine: (item: RoutineItem) => void;
  deleteCustomRoutine: (id: string) => void;
  toggleHack: (id: string) => void;
  toggleSwap: (id: string) => void;
  getDerivedWorkspace: (airQuality: AirQualityData) => {
    routines: RoutineItem[];
    impact: ImpactSummary;
  };
}

/**
 * Persists and coordinates household profile settings, daily routine progress,
 * applied indoor air hacks, adopted swaps, and community scale preferences.
 */
export function useHouseholdWorkspace(): HouseholdWorkspaceState {
  const [profile, setProfile] = useLocalStorage<HouseholdProfile>(
    STORAGE_KEYS.profile,
    DEFAULT_PROFILE,
    (parsed) => sanitizeStoredProfile(parsed)
  );
  const [completedRoutineIds, setCompletedRoutineIds] = useLocalStorage<string[]>(
    STORAGE_KEYS.completedRoutines,
    ['r-night-sanctuary'],
    sanitizeStringArray
  );
  const [appliedHackIds, setAppliedHackIds] = useLocalStorage<string[]>(
    STORAGE_KEYS.appliedHacks,
    ['hack-back-burner'],
    sanitizeStringArray
  );
  const [adoptedSwapIds, setAdoptedSwapIds] = useLocalStorage<string[]>(
    STORAGE_KEYS.adoptedSwaps,
    ['swap-school-carpool'],
    sanitizeStringArray
  );
  const [customRoutines, setCustomRoutines] = useLocalStorage<RoutineItem[]>(
    STORAGE_KEYS.customRoutines,
    [],
    (parsed) => sanitizeStoredRoutines(parsed)
  );
  const [communityHouseholds, setCommunityHouseholds] = useLocalStorage<number>(
    STORAGE_KEYS.communityHouseholds,
    25,
    (parsed, fallback) => sanitizePositiveInteger(parsed, fallback, 1, 300)
  );
  const [aiRoutineOverrides, setAiRoutineOverrides] = useState<RoutineItem[] | null>(null);

  const syncResolvedLocation = useCallback(
    (location: ResolvedCityMetadata) => {
      setProfile((prev) => ({
        ...prev,
        city: location.city,
        country: location.country || prev.country,
        latitude: location.latitude ?? prev.latitude,
        longitude: location.longitude ?? prev.longitude,
      }));
    },
    [setProfile]
  );

  const toggleRoutine = useCallback(
    (id: string) => {
      setCompletedRoutineIds((prev) =>
        prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
      );
    },
    [setCompletedRoutineIds]
  );

  const addCustomRoutine = useCallback(
    (item: RoutineItem) => {
      setCustomRoutines((prev) => [...prev, item]);
    },
    [setCustomRoutines]
  );

  const deleteCustomRoutine = useCallback(
    (id: string) => {
      setCustomRoutines((prev) => prev.filter((item) => item.id !== id));
      setCompletedRoutineIds((prev) => prev.filter((x) => x !== id));
    },
    [setCustomRoutines, setCompletedRoutineIds]
  );

  const toggleHack = useCallback(
    (id: string) => {
      setAppliedHackIds((prev) =>
        prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
      );
    },
    [setAppliedHackIds]
  );

  const toggleSwap = useCallback(
    (id: string) => {
      setAdoptedSwapIds((prev) =>
        prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
      );
    },
    [setAdoptedSwapIds]
  );

  const getDerivedWorkspace = useCallback(
    (airQuality: AirQualityData) => {
      const base = aiRoutineOverrides ?? buildTailoredRoutine(profile, airQuality);
      const routines = [...base, ...customRoutines];
      const completedRoutines = routines.filter((r) => completedRoutineIds.includes(r.id));
      const appliedHacks = INDOOR_HACKS.filter((h) => appliedHackIds.includes(h.id));
      const adoptedSwaps = SUSTAINABLE_SWAPS.filter((s) => adoptedSwapIds.includes(s.id));
      const impact = calculateImpactSummary(
        completedRoutines,
        adoptedSwaps,
        appliedHacks,
        communityHouseholds
      );
      return { routines, impact };
    },
    [
      aiRoutineOverrides,
      profile,
      customRoutines,
      completedRoutineIds,
      appliedHackIds,
      adoptedSwapIds,
      communityHouseholds,
    ]
  );

  return useMemo(
    () => ({
      profile,
      completedRoutineIds,
      appliedHackIds,
      adoptedSwapIds,
      communityHouseholds,
      hasAiOverrides: aiRoutineOverrides !== null,
      setProfile,
      setCommunityHouseholds,
      setAiRoutineOverrides,
      syncResolvedLocation,
      toggleRoutine,
      addCustomRoutine,
      deleteCustomRoutine,
      toggleHack,
      toggleSwap,
      getDerivedWorkspace,
    }),
    [
      profile,
      completedRoutineIds,
      appliedHackIds,
      adoptedSwapIds,
      communityHouseholds,
      aiRoutineOverrides,
      setProfile,
      setCommunityHouseholds,
      syncResolvedLocation,
      toggleRoutine,
      addCustomRoutine,
      deleteCustomRoutine,
      toggleHack,
      toggleSwap,
      getDerivedWorkspace,
    ]
  );
}
