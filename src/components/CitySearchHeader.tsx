import { Check, Copy, RefreshCw, Search } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { CITY_PRESETS } from '../data/presets';
import type { AirQualityData } from '../types';

type BriefCopyStatus = 'idle' | 'copied' | 'error';

const BRIEF_BUTTON_LABELS: Record<BriefCopyStatus, string> = {
  idle: 'Copy Family Brief',
  copied: 'Brief Copied',
  error: 'Copy Unavailable',
};

interface CitySearchHeaderProps {
  airQuality: AirQualityData;
  shortGuidance: string;
  loadingAir: boolean;
  onSelectCity: (city: string) => void;
  onRefreshAir: () => void;
  onBuildShareableBrief: () => string;
}

export function CitySearchHeader({
  airQuality,
  shortGuidance,
  loadingAir,
  onSelectCity,
  onRefreshAir,
  onBuildShareableBrief,
}: CitySearchHeaderProps) {
  const [cityInput, setCityInput] = useState('');
  const [briefStatus, setBriefStatus] = useState<BriefCopyStatus>('idle');
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const handleCitySearch = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = cityInput.trim();
    if (!cleaned) return;
    onSelectCity(cleaned);
    setCityInput('');
  };

  const handleCopyBrief = async () => {
    const brief = onBuildShareableBrief();
    let copied = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(brief);
        copied = true;
      }
    } catch {
      copied = false;
    }

    setBriefStatus(copied ? 'copied' : 'error');
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = window.setTimeout(() => {
      setBriefStatus('idle');
      copyTimerRef.current = null;
    }, 2600);
  };

  return (
    <>
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            {airQuality.city}
            {airQuality.country ? `, ${airQuality.country}` : ''}
          </h1>
          <p className="text-sm text-slate-600 mt-1 max-w-2xl">{shortGuidance}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <form onSubmit={handleCitySearch} className="flex items-center gap-2">
            <label htmlFor="city-quick-search" className="sr-only">
              Check another city air quality
            </label>
            <div className="relative">
              <Search
                className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="city-quick-search"
                type="text"
                value={cityInput}
                onChange={(e) => setCityInput(e.target.value)}
                placeholder="Search any city..."
                className="w-44 sm:w-52 pl-9 pr-3 py-2 text-xs text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-teal-700"
              />
            </div>
            <button
              type="submit"
              disabled={loadingAir}
              className="px-3.5 py-2 text-xs font-medium text-slate-800 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
            >
              Check Air
            </button>
          </form>

          <button
            type="button"
            onClick={() => void handleCopyBrief()}
            aria-live="polite"
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
          >
            {briefStatus === 'copied' ? (
              <Check className="w-3.5 h-3.5 text-teal-700" aria-hidden="true" />
            ) : (
              <Copy className="w-3.5 h-3.5 text-slate-600" aria-hidden="true" />
            )}
            {BRIEF_BUTTON_LABELS[briefStatus]}
          </button>

          <button
            type="button"
            onClick={onRefreshAir}
            disabled={loadingAir}
            aria-busy={loadingAir}
            aria-label="Refresh air quality readings"
            className="p-2 text-slate-600 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors shrink-0 disabled:opacity-60"
          >
            <RefreshCw
              className={`w-4 h-4 ${loadingAir ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs border-b border-slate-200 pb-2.5">
        <span className="text-slate-600 font-medium">Winter smog watch cities:</span>
        {CITY_PRESETS.map((preset) => {
          const active = preset.city.toLowerCase() === airQuality.city.toLowerCase();
          return (
            <button
              key={preset.city}
              type="button"
              aria-pressed={active}
              onClick={() => onSelectCity(preset.city)}
              className={`py-1.5 px-1 transition-colors whitespace-nowrap shrink-0 ${
                active
                  ? 'text-teal-800 font-semibold underline underline-offset-4 decoration-teal-700'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {preset.city}
            </button>
          );
        })}
        <span className="ml-auto text-slate-600 hidden sm:inline">
          {airQuality.source === 'live'
            ? 'Live Open-Meteo telemetry'
            : 'Winter inversion baseline model'}
        </span>
      </div>
    </>
  );
}
