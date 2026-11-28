import { FileText, Mic, Square } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useSpeechCapture } from '../hooks/useSpeechCapture';
import type { AirQualityData, HealthJournalEntry } from '../types';
import {
  analyzeSymptomTranscript,
  createHealthJournalEntry,
  validateSymptomTranscript,
} from '../utils/symptomAlert';
import { getAlertTone } from './symptomAlertTone';

const MEMBER_OPTIONS = ['Self', 'Child', 'Older Adult', 'Family Member'];

interface VoiceRecorderCardProps {
  airQuality: AirQualityData;
  onAddEntry: (entry: HealthJournalEntry) => void;
}

export function VoiceRecorderCard({ airQuality, onAddEntry }: VoiceRecorderCardProps) {
  const [memberLabel, setMemberLabel] = useState<string>('Self');
  const [formError, setFormError] = useState<string | null>(null);
  const speech = useSpeechCapture();

  const liveAssessment = useMemo(() => {
    if (speech.combinedText.trim().length < 3) return null;
    return analyzeSymptomTranscript(speech.combinedText, airQuality.usAqi, airQuality.pm25);
  }, [speech.combinedText, airQuality.usAqi, airQuality.pm25]);

  const handleToggleRecording = () => {
    setFormError(null);
    if (speech.isListening) {
      speech.stopRecording();
    } else {
      speech.startRecording();
    }
  };

  const handleLogEntry = (e: React.FormEvent) => {
    e.preventDefault();
    if (speech.isListening) {
      speech.stopRecording();
    }
    const finalTranscript = speech.combinedText.trim();
    const validationError = validateSymptomTranscript(finalTranscript);
    if (validationError) {
      setFormError(validationError);
      return;
    }

    const newEntry = createHealthJournalEntry({
      transcript: finalTranscript,
      memberLabel,
      inputMethod: speech.usedVoice ? 'voice' : 'text',
      city: airQuality.city,
      usAqi: airQuality.usAqi,
      pm25: airQuality.pm25,
    });

    onAddEntry(newEntry);
    speech.resetCapture();
    setFormError(null);
  };

  const liveTone = liveAssessment ? getAlertTone(liveAssessment.alertLevel) : null;
  const LiveIcon = liveTone?.icon ?? FileText;

  return (
    <div className="xl:col-span-5 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
      <form onSubmit={handleLogEntry} className="space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Voice-to-Alert Symptom Logger
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Speak physical symptoms (e.g., coughing, wheezing, burning eyes) to triage smog impact
              and log into your journal.
            </p>
          </div>
          <span className="font-mono tabular-nums text-xs text-slate-600 shrink-0">
            AQI {airQuality.usAqi}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleToggleRecording}
            aria-pressed={speech.isListening}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
              speech.isListening
                ? 'bg-red-700 text-white hover:bg-red-800'
                : 'bg-teal-700 text-white hover:bg-teal-800'
            }`}
          >
            {speech.isListening ? (
              <>
                <Square className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                Stop Recording
              </>
            ) : (
              <>
                <Mic className="w-3.5 h-3.5" aria-hidden="true" />
                Record Symptoms
              </>
            )}
          </button>

          <div className="flex items-center gap-2">
            <label
              htmlFor="journal-member-select"
              className="text-xs text-slate-600 whitespace-nowrap"
            >
              For:
            </label>
            <select
              id="journal-member-select"
              value={memberLabel}
              onChange={(e) => setMemberLabel(e.target.value)}
              className="px-2.5 py-1.5 text-xs text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-teal-700"
            >
              {MEMBER_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>

          {speech.isListening && (
            <span
              role="status"
              aria-live="polite"
              className="text-xs font-medium text-red-700 whitespace-nowrap"
            >
              Listening via microphone...
            </span>
          )}
        </div>

        {!speech.isSupported && !speech.speechNotice && (
          <p className="text-xs text-slate-600">
            Voice capture requires Chrome, Edge, or Safari Web Speech support. Type symptoms below
            to generate alerts.
          </p>
        )}

        {speech.speechNotice && (
          <div
            role="status"
            className="p-3 text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-lg"
          >
            {speech.speechNotice}
          </div>
        )}

        <div>
          <label
            htmlFor="voice-symptom-transcript"
            className="block text-xs font-medium text-slate-700 mb-1.5"
          >
            Recorded symptom transcript
          </label>
          <textarea
            id="voice-symptom-transcript"
            rows={3}
            value={speech.combinedText}
            aria-invalid={Boolean(formError)}
            aria-describedby={formError ? 'voice-symptom-error' : undefined}
            onChange={(e) => {
              speech.setManualText(e.target.value);
              setFormError(null);
            }}
            placeholder='Click "Record Symptoms" and say e.g., "My child has been coughing and wheezing after walking outside"...'
            className="w-full px-3.5 py-2.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-teal-700 resize-none"
          />
        </div>

        {formError && (
          <p id="voice-symptom-error" role="alert" className="text-xs font-medium text-red-700">
            {formError}
          </p>
        )}

        {liveAssessment && liveTone && (
          <div
            role="status"
            aria-live="polite"
            data-testid="live-symptom-alert"
            className={`p-3.5 rounded-lg border space-y-1.5 ${liveTone.surface}`}
          >
            <div className="flex items-center gap-2">
              <LiveIcon className={`w-4 h-4 shrink-0 ${liveTone.labelClass}`} aria-hidden="true" />
              <span className={`text-xs font-semibold ${liveTone.labelClass}`}>
                {liveAssessment.alertTitle}
              </span>
              {liveAssessment.detectedSymptoms.length > 0 && (
                <span className="text-xs text-slate-600 truncate">
                  · {liveAssessment.detectedSymptoms.join(' · ')}
                </span>
              )}
            </div>
            <p className="text-xs text-slate-700 leading-relaxed">
              {liveAssessment.immediateAction}
            </p>
          </div>
        )}

        <div className="flex items-center justify-between gap-3 pt-1">
          <span className="text-[11px] text-slate-600">
            Stamped with {airQuality.city} · PM2.5 {airQuality.pm25} µg/m³
          </span>
          <button
            type="submit"
            className="px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
          >
            Log to Health Journal
          </button>
        </div>
      </form>
    </div>
  );
}
