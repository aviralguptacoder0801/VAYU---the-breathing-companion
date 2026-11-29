import { X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useWorkspace } from '../context/WorkspaceContext';
import { findCityPreset } from '../data/presets';
import type { HouseholdProfile } from '../types';
import { validateProfile } from '../utils/airQuality';
import { ProfileFormFields } from './ProfileFormFields';

export function ProfileModal() {
  const { profileModalOpen, setProfileModalOpen, profile, saveProfile } = useWorkspace();
  const [draft, setDraft] = useState<HouseholdProfile>(profile);
  const [sizeInput, setSizeInput] = useState<string>(String(profile.householdSize));
  const [error, setError] = useState<string | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const cityInputRef = useRef<HTMLInputElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  const onClose = useCallback(() => {
    setProfileModalOpen(false);
  }, [setProfileModalOpen]);

  useEffect(() => {
    if (!profileModalOpen) return;
    previousFocusRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setDraft(profile);
    setSizeInput(String(profile.householdSize));
    setError(null);

    const frame = window.requestAnimationFrame(() => {
      cityInputRef.current?.focus();
    });

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key === 'Tab' && dialogRef.current) {
        const focusables = dialogRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener('keydown', handleKeyDown);
      previousFocusRef.current?.focus();
    };
  }, [profileModalOpen, profile, onClose]);

  if (!profileModalOpen) return null;

  const handleSelectPresetCity = (cityName: string) => {
    const preset = findCityPreset(cityName);
    if (!preset) return;
    setDraft((prev) => ({
      ...prev,
      city: preset.city,
      country: preset.country,
      latitude: preset.latitude,
      longitude: preset.longitude,
    }));
    setError(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedSize = sizeInput.trim() === '' ? Number.NaN : Number(sizeInput);
    const candidate: HouseholdProfile = {
      ...draft,
      householdSize: parsedSize,
    };
    const validationError = validateProfile(candidate);
    if (validationError) {
      setError(validationError);
      return;
    }
    saveProfile({
      ...candidate,
      city: candidate.city.trim(),
      country: candidate.country.trim(),
      householdSize: Math.round(parsedSize),
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="profile-modal-title"
      aria-describedby="profile-modal-desc"
    >
      <button
        type="button"
        tabIndex={-1}
        aria-hidden="true"
        onClick={onClose}
        className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px] cursor-default"
      />
      <div
        ref={dialogRef}
        className="relative z-10 w-full max-w-xl bg-white border border-slate-200 rounded-xl shadow-lg max-h-[90vh] flex flex-col"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <div>
            <h2 id="profile-modal-title" className="text-lg font-semibold text-slate-900">
              Tailor Your Household Profile
            </h2>
            <p id="profile-modal-desc" className="text-xs text-slate-600 mt-0.5">
              Routines, indoor air hacks, sustainable swaps, and AI advice adapt directly to your
              home and city.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close household profile dialog"
            className="p-2 text-slate-600 hover:text-slate-900 rounded-lg hover:bg-slate-100"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto px-6 py-5 space-y-5">
          {error && (
            <div
              id="profile-form-error"
              role="alert"
              className="p-3 text-xs font-medium text-red-800 bg-red-50 border border-red-200 rounded-lg"
            >
              {error}
            </div>
          )}

          <ProfileFormFields
            draft={draft}
            sizeInput={sizeInput}
            error={error}
            cityInputRef={cityInputRef}
            onUpdateDraft={setDraft}
            onChangeSizeInput={setSizeInput}
            onSelectPresetCity={handleSelectPresetCity}
            onClearError={() => setError(null)}
          />

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-medium text-white bg-teal-700 rounded-lg hover:bg-teal-800 whitespace-nowrap shrink-0"
            >
              Save Household Profile
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
