import { MessageSquare, Trash2 } from 'lucide-react';
import type { HealthJournalEntry, SymptomAlertLevel } from '../types';
import { FilterGroup } from './FilterGroup';
import { getAlertTone } from './symptomAlertTone';

const FILTER_OPTIONS: Array<{ id: 'all' | SymptomAlertLevel; label: string }> = [
  { id: 'all', label: 'All entries' },
  { id: 'urgent', label: 'Urgent' },
  { id: 'elevated', label: 'Elevated' },
  { id: 'routine', label: 'Routine' },
];

interface HealthJournalListProps {
  entries: HealthJournalEntry[];
  visibleEntries: HealthJournalEntry[];
  filter: 'all' | SymptomAlertLevel;
  onFilterChange: (next: 'all' | SymptomAlertLevel) => void;
  onDeleteEntry: (id: string) => void;
  onAskAssistantAboutEntry: (entry: HealthJournalEntry) => void;
}

export function HealthJournalList({
  entries,
  visibleEntries,
  filter,
  onFilterChange,
  onDeleteEntry,
  onAskAssistantAboutEntry,
}: HealthJournalListProps) {
  return (
    <div
      data-testid="health-journal-panel"
      className="xl:col-span-7 bg-white border border-slate-200 rounded-xl flex flex-col"
    >
      <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Family Health Journal</h2>
          <p className="text-xs text-slate-600 mt-0.5">
            Track symptoms alongside live AQI &amp; PM2.5 to spot smog triggers early.
          </p>
        </div>

        <FilterGroup
          label="Filter health journal by alert severity"
          options={FILTER_OPTIONS}
          value={filter}
          onChange={onFilterChange}
          compact
        />
      </div>

      <div className="flex-1 max-h-[340px] overflow-y-auto divide-y divide-slate-200">
        {visibleEntries.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-600">
            {entries.length === 0
              ? 'No symptoms logged yet. Use Record Symptoms on the left to capture voice notes and smog alerts.'
              : 'No journal entries match this alert filter.'}
          </div>
        ) : (
          visibleEntries.map((entry) => {
            const tone = getAlertTone(entry.alertLevel);
            const EntryIcon = tone.icon;
            const formattedTime = new Date(entry.recordedAt).toLocaleString([], {
              month: 'short',
              day: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
            });

            return (
              <article
                key={entry.id}
                data-testid="journal-entry"
                className="p-5 hover:bg-slate-50/60 transition-colors"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                    <EntryIcon
                      className={`w-3.5 h-3.5 shrink-0 ${tone.labelClass}`}
                      aria-hidden="true"
                    />
                    <span className={`font-semibold ${tone.labelClass}`}>{entry.alertTitle}</span>
                    <span className="text-slate-300" aria-hidden="true">
                      ·
                    </span>
                    <span className="font-medium text-slate-800">{entry.memberLabel}</span>
                    <span className="text-slate-300" aria-hidden="true">
                      ·
                    </span>
                    <time
                      dateTime={entry.recordedAt}
                      className="font-mono tabular-nums text-slate-600"
                    >
                      {formattedTime}
                    </time>
                    <span className="text-slate-300" aria-hidden="true">
                      ·
                    </span>
                    <span className="font-mono tabular-nums text-slate-600">
                      {entry.city} AQI {entry.usAqi} ({entry.pm25} µg/m³)
                    </span>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onAskAssistantAboutEntry(entry)}
                      aria-label={`Ask Vayu about ${entry.memberLabel} symptom entry`}
                      className="inline-flex items-center gap-1 min-h-8 px-2.5 py-1 text-xs font-medium text-teal-800 bg-teal-50 border border-teal-200 rounded-md hover:bg-teal-100/70 transition-colors whitespace-nowrap shrink-0"
                    >
                      <MessageSquare className="w-3 h-3" aria-hidden="true" />
                      Ask Vayu
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteEntry(entry.id)}
                      aria-label={`Delete symptom entry "${entry.transcript.slice(0, 32)}"`}
                      className="inline-flex items-center justify-center min-w-8 min-h-8 p-1.5 text-slate-600 hover:text-red-700 hover:bg-red-50 rounded-md transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                <p className="mt-2 text-sm text-slate-900 leading-relaxed">
                  &ldquo;{entry.transcript}&rdquo;
                </p>

                {entry.detectedSymptoms.length > 0 && (
                  <p className="mt-1.5 text-xs text-slate-600">
                    Detected: {entry.detectedSymptoms.join(' · ')}
                    {' · '}
                    {entry.inputMethod === 'voice' ? 'Voice logged' : 'Text logged'}
                  </p>
                )}

                <p className="mt-2 text-xs text-slate-600 leading-relaxed">
                  <span className="font-semibold text-slate-800">Alert guidance: </span>
                  {entry.immediateAction}
                </p>
              </article>
            );
          })
        )}
      </div>
    </div>
  );
}
