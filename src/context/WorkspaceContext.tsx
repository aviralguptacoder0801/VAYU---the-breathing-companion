import { createContext, type ReactNode, useCallback, useContext, useMemo, useState } from 'react';
import { useAirQuality } from '../hooks/useAirQuality';
import { useHouseholdWorkspace } from '../hooks/useHouseholdWorkspace';
import type {
  AiGeneratedPlan,
  AirQualityData,
  HouseholdProfile,
  ImpactSummary,
  RoutineItem,
} from '../types';

export type WorkspaceTab = 'routine' | 'indoor' | 'swaps' | 'assistant';

interface WorkspaceContextValue {
  activeTab: WorkspaceTab;
  setActiveTab: (tab: WorkspaceTab) => void;
  mobileMenuOpen: boolean;
  setMobileMenuOpen: (open: boolean) => void;
  profileModalOpen: boolean;
  setProfileModalOpen: (open: boolean) => void;
  profile: HouseholdProfile;
  airQuality: AirQualityData;
  loadingAir: boolean;
  airError: string | null;
  routines: RoutineItem[];
  impact: ImpactSummary;
  completedRoutineIds: string[];
  appliedHackIds: string[];
  adoptedSwapIds: string[];
  communityHouseholds: number;
  hasAiOverrides: boolean;
  generatedPlan: AiGeneratedPlan | null;
  autoGenerateSignal: number;
  setGeneratedPlan: (plan: AiGeneratedPlan | null) => void;
  setCommunityHouseholds: (count: number) => void;
  toggleRoutine: (id: string) => void;
  addCustomRoutine: (item: RoutineItem) => void;
  deleteCustomRoutine: (id: string) => void;
  resetAiRoutines: () => void;
  toggleHack: (id: string) => void;
  toggleSwap: (id: string) => void;
  saveProfile: (updated: HouseholdProfile) => void;
  selectCity: (cityName: string) => void;
  refreshAir: () => void;
  triggerAiPlan: () => void;
  applyAiRoutines: (items: RoutineItem[]) => void;
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

/**
 * Provides unified household preferences, live air-quality telemetry, derived routines,
 * impact metrics, and navigation/modal actions across all Vayu workspace views.
 */
export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('routine');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [generatedPlan, setGeneratedPlan] = useState<AiGeneratedPlan | null>(null);
  const [autoGenerateSignal, setAutoGenerateSignal] = useState(0);

  const workspace = useHouseholdWorkspace();
  const { airQuality, loadingAir, airError, fetchCityAirQuality } = useAirQuality(
    workspace.profile.city,
    workspace.syncResolvedLocation
  );

  const { routines, impact } = useMemo(
    () => workspace.getDerivedWorkspace(airQuality),
    [workspace, airQuality]
  );

  const saveProfile = useCallback(
    (updated: HouseholdProfile) => {
      const cityChanged = updated.city.toLowerCase() !== workspace.profile.city.toLowerCase();
      workspace.setProfile(updated);
      workspace.setAiRoutineOverrides(null);
      if (cityChanged) {
        setGeneratedPlan(null);
        void fetchCityAirQuality(updated.city);
      }
    },
    [workspace, fetchCityAirQuality]
  );

  const selectCity = useCallback(
    (cityName: string) => {
      workspace.setAiRoutineOverrides(null);
      setGeneratedPlan(null);
      void fetchCityAirQuality(cityName);
    },
    [workspace, fetchCityAirQuality]
  );

  const refreshAir = useCallback(() => {
    void fetchCityAirQuality(airQuality.city);
  }, [fetchCityAirQuality, airQuality.city]);

  const resetAiRoutines = useCallback(() => {
    workspace.setAiRoutineOverrides(null);
  }, [workspace]);

  const triggerAiPlan = useCallback(() => {
    setActiveTab('assistant');
    setAutoGenerateSignal((signal) => signal + 1);
  }, []);

  const applyAiRoutines = useCallback(
    (items: RoutineItem[]) => {
      workspace.setAiRoutineOverrides(items);
      setActiveTab('routine');
    },
    [workspace]
  );

  const value = useMemo<WorkspaceContextValue>(
    () => ({
      activeTab,
      setActiveTab,
      mobileMenuOpen,
      setMobileMenuOpen,
      profileModalOpen,
      setProfileModalOpen,
      profile: workspace.profile,
      airQuality,
      loadingAir,
      airError,
      routines,
      impact,
      completedRoutineIds: workspace.completedRoutineIds,
      appliedHackIds: workspace.appliedHackIds,
      adoptedSwapIds: workspace.adoptedSwapIds,
      communityHouseholds: workspace.communityHouseholds,
      hasAiOverrides: workspace.hasAiOverrides,
      generatedPlan,
      autoGenerateSignal,
      setGeneratedPlan,
      setCommunityHouseholds: workspace.setCommunityHouseholds,
      toggleRoutine: workspace.toggleRoutine,
      addCustomRoutine: workspace.addCustomRoutine,
      deleteCustomRoutine: workspace.deleteCustomRoutine,
      resetAiRoutines,
      toggleHack: workspace.toggleHack,
      toggleSwap: workspace.toggleSwap,
      saveProfile,
      selectCity,
      refreshAir,
      triggerAiPlan,
      applyAiRoutines,
    }),
    [
      activeTab,
      mobileMenuOpen,
      profileModalOpen,
      workspace,
      airQuality,
      loadingAir,
      airError,
      routines,
      impact,
      generatedPlan,
      autoGenerateSignal,
      resetAiRoutines,
      saveProfile,
      selectCity,
      refreshAir,
      triggerAiPlan,
      applyAiRoutines,
    ]
  );

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
}

/** Returns the active Vayu workspace state and action handlers. Must be used inside WorkspaceProvider. */
export function useWorkspace(): WorkspaceContextValue {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) {
    throw new Error('useWorkspace must be used within a WorkspaceProvider');
  }
  return ctx;
}
