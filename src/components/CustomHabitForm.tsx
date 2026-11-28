import { useState } from 'react';
import type { RoutineItem, RoutinePeriod } from '../types';
import type { VentilationWindowAnalysis } from '../utils/airQuality';
import { isRoutinePeriod } from '../utils/serverHelpers';

interface CustomHabitFormProps {
  ventilation: VentilationWindowAnalysis;
  onAdd: (item: RoutineItem) => void;
  onCancel: () => void;
}

export function CustomHabitForm({ ventilation, onAdd, onCancel }: CustomHabitFormProps) {
  const [title, setTitle] = useState('');
  const [period, setPeriod] = useState<RoutinePeriod>('morning');
  const [impactNote, setImpactNote] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedTitle = title.trim();
    if (cleanedTitle.length < 3) {
      setError('Enter a routine title of at least 3 characters.');
      return;
    }

    const timeDefaults: Record<RoutinePeriod, string> = {
      morning: '08:00 – 09:00',
      midday: `${ventilation.bestStartHour} – ${ventilation.bestEndHour}`,
      evening: '18:30 – 20:00',
      night: '21:30 – 06:30',
    };

    onAdd({
      id: `custom-${Date.now()}`,
      period,
      timeWindow: timeDefaults[period],
      title: cleanedTitle,
      action: 'Household-defined low-emission habit added to your daily schedule.',
      category: 'indoor_air',
      directImpact:
        impactNote.trim() ||
        'Reduces daily household exposure and reinforces consistent clean-air routines during winter inversions.',
      exposureReductionPct: 8,
      dailyPm25AvoidedUg: 45,
      dailyCo2SavedKg: 0.5,
      dailyEmissionPm25Grams: 0.4,
    });

    setTitle('');
    setImpactNote('');
    setError(null);
    onCancel();
  };

  return (
    <form
      id="custom-routine-form"
      onSubmit={handleSubmit}
      className="px-6 py-4 bg-slate-50 border-b border-slate-200 space-y-3"
    >
      {error && (
        <p id="custom-routine-error" role="alert" className="text-xs font-medium text-red-700">
          {error}
        </p>
      )}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
        <div className="md:col-span-5">
          <label
            htmlFor="custom-routine-title"
            className="block text-xs font-medium text-slate-700 mb-1"
          >
            Habit title
          </label>
          <input
            id="custom-routine-title"
            type="text"
            value={title}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? 'custom-routine-error' : undefined}
            onChange={(e) => {
              setTitle(e.target.value);
              setError(null);
            }}
            placeholder="e.g., Pack N95 masks in kids' school backpacks"
            className="w-full px-3 py-2 text-xs text-slate-900 bg-white border border-slate-300 rounded-lg"
          />
        </div>
        <div className="md:col-span-2">
          <label
            htmlFor="custom-routine-period"
            className="block text-xs font-medium text-slate-700 mb-1"
          >
            Time of day
          </label>
          <select
            id="custom-routine-period"
            value={period}
            onChange={(e) => {
              if (isRoutinePeriod(e.target.value)) {
                setPeriod(e.target.value);
              }
            }}
            className="w-full px-3 py-2 text-xs text-slate-900 bg-white border border-slate-300 rounded-lg"
          >
            <option value="morning">Morning</option>
            <option value="midday">Midday</option>
            <option value="evening">Evening</option>
            <option value="night">Night</option>
          </select>
        </div>
        <div className="md:col-span-5">
          <label
            htmlFor="custom-routine-impact"
            className="block text-xs font-medium text-slate-700 mb-1"
          >
            Why it helps (optional)
          </label>
          <input
            id="custom-routine-impact"
            type="text"
            value={impactNote}
            onChange={(e) => setImpactNote(e.target.value)}
            placeholder="e.g., Ensures safe breathing during bus wait"
            className="w-full px-3 py-2 text-xs text-slate-900 bg-white border border-slate-300 rounded-lg"
          />
        </div>
      </div>
      <div className="flex items-center justify-end gap-2">
        <button
          type="button"
          onClick={onCancel}
          className="px-3 py-1.5 text-xs font-medium text-slate-700 hover:text-slate-900"
        >
          Cancel
        </button>
        <button
          type="submit"
          className="px-3.5 py-1.5 text-xs font-medium text-white bg-teal-700 rounded-lg hover:bg-teal-800"
        >
          Add to Routine
        </button>
      </div>
    </form>
  );
}
