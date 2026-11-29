import { lazy, Suspense } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { RoutineView } from './components/RoutineView';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { useWorkspace, WorkspaceProvider } from './context/WorkspaceContext';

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

function WorkspaceShell() {
  const { activeTab, profileModalOpen } = useWorkspace();

  return (
    <div id="top" className="min-h-screen flex bg-slate-50 text-slate-900">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:text-xs focus:font-semibold focus:text-white focus:bg-teal-800 focus:rounded-lg focus:shadow-md"
      >
        Skip to main content
      </a>

      <Sidebar />

      <div className="flex-1 min-w-0 flex flex-col">
        <TopBar />

        <main
          id="main-content"
          tabIndex={-1}
          className="flex-1 w-full max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-7 focus:outline-none"
        >
          {activeTab === 'routine' && <RoutineView />}

          {activeTab === 'indoor' && (
            <Suspense fallback={<ViewFallback />}>
              <IndoorHacksView />
            </Suspense>
          )}

          {activeTab === 'swaps' && (
            <Suspense fallback={<ViewFallback />}>
              <SwapsView />
            </Suspense>
          )}

          {activeTab === 'assistant' && (
            <Suspense fallback={<ViewFallback />}>
              <AssistantView />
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
          <ProfileModal />
        </Suspense>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <WorkspaceProvider>
        <WorkspaceShell />
      </WorkspaceProvider>
    </ErrorBoundary>
  );
}
