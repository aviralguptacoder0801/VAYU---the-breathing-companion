import { lazy, Suspense, useCallback, useMemo, useState } from 'react';
import { RoutineView } from './components/RoutineView';
import { Sidebar, type WorkspaceTab } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { useAirQuality } from './hooks/useAirQuality';
import { useHouseholdWorkspace } from './hooks/useHouseholdWorkspace';
import type { AiGeneratedPlan, HouseholdProfile, RoutineItem } from './types';

const IndoorHacksView = lazy(() =>
  import('./components/IndoorHacksView').then((m) => ({ default: m.IndoorHacksView }))
);
const SwapsView = lazy(() =>
  import('./components/SwapsView').then((m) => ({ default: m.SwapsView }))
);
const AssistantView = lazy(() =>
  import('./components/AssistantView').then((m) => ({ default: m.AssistantView }))
);
const ProfileModal = lazy(() =>
  import('./components/ProfileModal').then((m) => ({ default: m.ProfileModal }))
);

function ViewFallback() {
  return (
    <div role="status" aria-live="polite" className="py-16 text-center text-sm text-slate-600">
      Loading workspace view…
    </div>
  );
}

export default function App() {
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

  const handleSaveProfile = useCallback(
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

  const handleSelectCity = useCallback(
    (cityName: string) => {
      workspace.setAiRoutineOverrides(null);
      setGeneratedPlan(null);
      void fetchCityAirQuality(cityName);
    },
    [workspace, fetchCityAirQuality]
  );

  const handleTriggerAiPlan = useCallback(() => {
    setActiveTab('assistant');
    setAutoGenerateSignal((s) => s + 1);
  }, []);

  const handleApplyAiRoutines = useCallback(
    (items: RoutineItem[]) => {
      workspace.setAiRoutineOverrides(items);
      setActiveTab('routine');
    },
    [workspace]
  );

  return (
    <div id="top" className="min-h-screen flex bg-slate-50 text-slate-900">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:text-xs focus:font-semibold focus:text-white focus:bg-teal-800 focus:rounded-lg focus:shadow-md"
      >
        Skip to main content
      </a>

      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        profile={workspace.profile}
        impact={impact}
        onOpenProfile={() => setProfileModalOpen(true)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <TopBar
          activeTab={activeTab}
          city={airQuality.city}
          mobileMenuOpen={mobileMenuOpen}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onOpenProfile={() => setProfileModalOpen(true)}
          onTriggerAiPlan={handleTriggerAiPlan}
        />

        <main
          id="main-content"
          tabIndex={-1}
          className="flex-1 w-full max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-7 focus:outline-none"
        >
          {activeTab === 'routine' && (
            <RoutineView
              profile={workspace.profile}
              airQuality={airQuality}
              loadingAir={loadingAir}
              airError={airError}
              routines={routines}
              completedIds={workspace.completedRoutineIds}
              hasAiOverrides={workspace.hasAiOverrides}
              impact={impact}
              onToggleRoutine={workspace.toggleRoutine}
              onAddCustomRoutine={workspace.addCustomRoutine}
              onDeleteCustomRoutine={workspace.deleteCustomRoutine}
              onResetAiRoutines={() => workspace.setAiRoutineOverrides(null)}
              onSelectCity={handleSelectCity}
              onRefreshAir={() => void fetchCityAirQuality(airQuality.city)}
              onGoToAssistantPlan={handleTriggerAiPlan}
            />
          )}

          {activeTab === 'indoor' && (
            <Suspense fallback={<ViewFallback />}>
              <IndoorHacksView
                airQuality={airQuality}
                appliedHackIds={workspace.appliedHackIds}
                onToggleHack={workspace.toggleHack}
              />
            </Suspense>
          )}

          {activeTab === 'swaps' && (
            <Suspense fallback={<ViewFallback />}>
              <SwapsView
                profile={workspace.profile}
                adoptedSwapIds={workspace.adoptedSwapIds}
                communityHouseholds={workspace.communityHouseholds}
                impact={impact}
                onToggleSwap={workspace.toggleSwap}
                onChangeCommunityHouseholds={workspace.setCommunityHouseholds}
              />
            </Suspense>
          )}

          {activeTab === 'assistant' && (
            <Suspense fallback={<ViewFallback />}>
              <AssistantView
                profile={workspace.profile}
                airQuality={airQuality}
                generatedPlan={generatedPlan}
                onPlanGenerated={setGeneratedPlan}
                onApplyPlanToRoutine={handleApplyAiRoutines}
                autoGenerateSignal={autoGenerateSignal}
              />
            </Suspense>
          )}
        </main>

        <footer className="border-t border-slate-200 bg-white px-4 sm:px-6 lg:px-8 py-4 text-xs text-slate-600 flex flex-wrap items-center justify-between gap-2">
          <span>Vayu · Family &amp; Community Winter Clean-Air Assistant</span>
          <span>
            Guidance is informational; consult a healthcare professional for acute respiratory
            symptoms.
          </span>
        </footer>
      </div>

      {profileModalOpen && (
        <Suspense fallback={null}>
          <ProfileModal
            open={profileModalOpen}
            profile={workspace.profile}
            onClose={() => setProfileModalOpen(false)}
            onSave={handleSaveProfile}
          />
        </Suspense>
      )}
    </div>
  );
}
