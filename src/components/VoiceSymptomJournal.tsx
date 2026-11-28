import { useCallback, useState } from 'react';
import { useLocalStorage } from '../hooks/useLocalStorage';
import type { AirQualityData, HealthJournalEntry, SymptomAlertLevel } from '../types';
import { sanitizeStoredJournalEntries } from '../utils/storage';
import { createHealthJournalEntry } from '../utils/symptomAlert';
import { HealthJournalList } from './HealthJournalList';
import { VoiceRecorderCard } from './VoiceRecorderCard';

interface VoiceSymptomJournalProps {
  airQuality: AirQualityData;
  onAskAssistantAboutEntry: (entry: HealthJournalEntry) => void;
}

const STORAGE_KEY = 'vayu_health_journal_v1';

function getDefaultSeedEntries(airQuality: AirQualityData): HealthJournalEntry[] {
  return [
    createHealthJournalEntry({
      transcript: 'Dry coughing and scratchy throat after walking outside during morning haze.',
      memberLabel: 'Child',
      inputMethod: 'voice',
      city: airQuality.city,
      usAqi: Math.max(155, airQuality.usAqi),
      pm25: Math.max(72, airQuality.pm25),
      recordedAt: new Date(Date.now() - 1000 * 60 * 95).toISOString(),
    }),
  ];
}

export function VoiceSymptomJournal({
  airQuality,
  onAskAssistantAboutEntry,
}: VoiceSymptomJournalProps) {
  const [entries, setEntries] = useLocalStorage<HealthJournalEntry[]>(
    STORAGE_KEY,
    () => getDefaultSeedEntries(airQuality),
    sanitizeStoredJournalEntries
  );
  const [filter, setFilter] = useState<'all' | SymptomAlertLevel>('all');

  const handleAddEntry = useCallback(
    (entry: HealthJournalEntry) => {
      setEntries((prev) => [entry, ...prev]);
    },
    [setEntries]
  );

  const handleDeleteEntry = useCallback(
    (id: string) => {
      setEntries((prev) => prev.filter((item) => item.id !== id));
    },
    [setEntries]
  );

  const visibleEntries =
    filter === 'all' ? entries : entries.filter((item) => item.alertLevel === filter);

  return (
    <section
      aria-label="Voice-to-Alert symptom recorder and health journal"
      className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch"
    >
      <VoiceRecorderCard airQuality={airQuality} onAddEntry={handleAddEntry} />

      <HealthJournalList
        entries={entries}
        visibleEntries={visibleEntries}
        filter={filter}
        onFilterChange={setFilter}
        onDeleteEntry={handleDeleteEntry}
        onAskAssistantAboutEntry={onAskAssistantAboutEntry}
      />
    </section>
  );
}
