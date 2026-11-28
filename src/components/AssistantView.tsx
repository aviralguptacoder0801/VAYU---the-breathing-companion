import { useCallback, useState } from 'react';
import type {
  AiGeneratedPlan,
  AirQualityData,
  HealthJournalEntry,
  HouseholdProfile,
  RoutineItem,
} from '../types';
import { ActionPlanPanel } from './ActionPlanPanel';
import { AssistantChatPanel, type ExternalChatPrompt } from './AssistantChatPanel';
import { VoiceSymptomJournal } from './VoiceSymptomJournal';

interface AssistantViewProps {
  profile: HouseholdProfile;
  airQuality: AirQualityData;
  generatedPlan: AiGeneratedPlan | null;
  onPlanGenerated: (plan: AiGeneratedPlan) => void;
  onApplyPlanToRoutine: (items: RoutineItem[]) => void;
  autoGenerateSignal: number;
}

export function AssistantView({
  profile,
  airQuality,
  generatedPlan,
  onPlanGenerated,
  onApplyPlanToRoutine,
  autoGenerateSignal,
}: AssistantViewProps) {
  const [externalPrompt, setExternalPrompt] = useState<ExternalChatPrompt | null>(null);

  const handleAskAboutJournalEntry = useCallback((entry: HealthJournalEntry) => {
    const symptomList =
      entry.detectedSymptoms.length > 0 ? ` (detected: ${entry.detectedSymptoms.join(', ')})` : '';
    const text = `Health journal symptom alert for ${entry.memberLabel} in ${entry.city} at AQI ${entry.usAqi} (PM2.5 ${entry.pm25} µg/m³): "${entry.transcript}"${symptomList}. What immediate indoor air steps and low-emission routine adjustments should we take today?`;
    setExternalPrompt({ id: Date.now(), text });
    const chatEl = document.getElementById('assistant-chat-panel');
    chatEl?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
          GenAI Clean-Air Assistant
        </h1>
        <p className="text-sm text-slate-600 mt-1 max-w-2xl">
          Context-aware guidance powered by Gemini for {airQuality.city} (US AQI {airQuality.usAqi},
          PM2.5 {airQuality.pm25} µg/m³) and your household of {profile.householdSize}.
        </p>
      </div>

      <VoiceSymptomJournal
        airQuality={airQuality}
        onAskAssistantAboutEntry={handleAskAboutJournalEntry}
      />

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <AssistantChatPanel
          profile={profile}
          airQuality={airQuality}
          externalPrompt={externalPrompt}
        />

        <ActionPlanPanel
          profile={profile}
          airQuality={airQuality}
          generatedPlan={generatedPlan}
          onPlanGenerated={onPlanGenerated}
          onApplyPlanToRoutine={onApplyPlanToRoutine}
          autoGenerateSignal={autoGenerateSignal}
        />
      </div>
    </div>
  );
}
