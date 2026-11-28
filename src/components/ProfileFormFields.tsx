import type { RefObject } from 'react';
import { CITY_PRESETS } from '../data/presets';
import type { HouseholdProfile, SensitivityGroup } from '../types';
import { isCommuteMode, isCookingFuel, isHeatingSource, isHomeType } from '../utils/storage';

const SENSITIVITY_OPTIONS: Array<{ id: SensitivityGroup; label: string }> = [
  { id: 'children_under_12', label: 'Children under 12' },
  { id: 'older_adults_65', label: 'Older adults (65+)' },
  { id: 'asthma_respiratory', label: 'Asthma or respiratory sensitivity' },
  { id: 'outdoor_commuter', label: 'Daily outdoor commuter / worker' },
];

interface ProfileFormFieldsProps {
  draft: HouseholdProfile;
  sizeInput: string;
  error: string | null;
  cityInputRef: RefObject<HTMLInputElement | null>;
  onUpdateDraft: (updater: (prev: HouseholdProfile) => HouseholdProfile) => void;
  onChangeSizeInput: (value: string) => void;
  onSelectPresetCity: (cityName: string) => void;
  onClearError: () => void;
}

export function ProfileFormFields({
  draft,
  sizeInput,
  error,
  cityInputRef,
  onUpdateDraft,
  onChangeSizeInput,
  onSelectPresetCity,
  onClearError,
}: ProfileFormFieldsProps) {
  const toggleSensitivity = (id: SensitivityGroup) => {
    onUpdateDraft((prev) => ({
      ...prev,
      sensitivities: prev.sensitivities.includes(id)
        ? prev.sensitivities.filter((s) => s !== id)
        : [...prev.sensitivities, id],
    }));
  };

  return (
    <>
      <div>
        <label htmlFor="profile-city" className="block text-xs font-medium text-slate-700 mb-1.5">
          City or urban area
        </label>
        <input
          ref={cityInputRef}
          id="profile-city"
          type="text"
          value={draft.city}
          aria-invalid={Boolean(error?.toLowerCase().includes('city'))}
          aria-describedby={error ? 'profile-form-error' : undefined}
          onChange={(e) => {
            onUpdateDraft((prev) => ({ ...prev, city: e.target.value, country: '' }));
            onClearError();
          }}
          placeholder="e.g., New Delhi, Salt Lake City, Krakow, Milan"
          className="w-full px-3.5 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700/20 focus:border-teal-700"
        />
        <div className="mt-2 flex flex-wrap gap-1.5">
          {CITY_PRESETS.map((preset) => (
            <button
              key={preset.city}
              type="button"
              aria-pressed={draft.city.toLowerCase() === preset.city.toLowerCase()}
              onClick={() => onSelectPresetCity(preset.city)}
              className={`px-2.5 py-1 text-xs rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                draft.city.toLowerCase() === preset.city.toLowerCase()
                  ? 'bg-teal-50 border-teal-700 text-teal-900 font-medium'
                  : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              {preset.city}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="profile-size" className="block text-xs font-medium text-slate-700 mb-1.5">
            Household members
          </label>
          <input
            id="profile-size"
            type="number"
            min={1}
            max={20}
            value={sizeInput}
            aria-invalid={Boolean(error?.toLowerCase().includes('household'))}
            aria-describedby={error ? 'profile-form-error' : undefined}
            onChange={(e) => {
              onChangeSizeInput(e.target.value);
              onClearError();
            }}
            className="w-full px-3.5 py-2 text-sm font-mono tabular-nums text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700/20 focus:border-teal-700"
          />
        </div>

        <div>
          <label htmlFor="profile-home" className="block text-xs font-medium text-slate-700 mb-1.5">
            Home envelope
          </label>
          <select
            id="profile-home"
            value={draft.homeType}
            onChange={(e) => {
              const next = e.target.value;
              if (isHomeType(next)) {
                onUpdateDraft((prev) => ({ ...prev, homeType: next }));
              }
            }}
            className="w-full px-3.5 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700/20 focus:border-teal-700"
          >
            <option value="apartment_sealed">Modern / sealed apartment</option>
            <option value="older_drafty_home">Older / drafty apartment or house</option>
            <option value="independent_house">Independent house with yard</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <label
            htmlFor="profile-commute"
            className="block text-xs font-medium text-slate-700 mb-1.5"
          >
            Primary commute
          </label>
          <select
            id="profile-commute"
            value={draft.commuteMode}
            onChange={(e) => {
              const next = e.target.value;
              if (isCommuteMode(next)) {
                onUpdateDraft((prev) => ({ ...prev, commuteMode: next }));
              }
            }}
            className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700/20 focus:border-teal-700"
          >
            <option value="petrol_car">Petrol car</option>
            <option value="diesel_car">Diesel car</option>
            <option value="two_wheeler">Two-wheeler / scooter</option>
            <option value="public_transit">Metro / bus / rail</option>
            <option value="walking_cycling">Walking / cycling</option>
            <option value="remote">Work from home</option>
          </select>
        </div>

        <div>
          <label
            htmlFor="profile-heating"
            className="block text-xs font-medium text-slate-700 mb-1.5"
          >
            Winter heating
          </label>
          <select
            id="profile-heating"
            value={draft.heatingSource}
            onChange={(e) => {
              const next = e.target.value;
              if (isHeatingSource(next)) {
                onUpdateDraft((prev) => ({ ...prev, heatingSource: next }));
              }
            }}
            className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700/20 focus:border-teal-700"
          >
            <option value="wood_biomass">Wood stove / biomass</option>
            <option value="gas_furnace">Gas furnace / boiler</option>
            <option value="electric_space_heater">Electric space heater</option>
            <option value="heat_pump">Heat pump / district heat</option>
            <option value="minimal_heating">Minimal heating</option>
          </select>
        </div>

        <div>
          <label
            htmlFor="profile-cooking"
            className="block text-xs font-medium text-slate-700 mb-1.5"
          >
            Cooking setup
          </label>
          <select
            id="profile-cooking"
            value={draft.cookingFuel}
            onChange={(e) => {
              const next = e.target.value;
              if (isCookingFuel(next)) {
                onUpdateDraft((prev) => ({ ...prev, cookingFuel: next }));
              }
            }}
            className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700/20 focus:border-teal-700"
          >
            <option value="gas_stove">Gas / LPG stove</option>
            <option value="biomass_chulha">Biomass / solid fuel</option>
            <option value="induction_electric">Induction / electric</option>
            <option value="mixed">Mixed gas &amp; electric</option>
          </select>
        </div>
      </div>

      <fieldset>
        <legend className="text-xs font-medium text-slate-700 mb-2">
          Household air-sensitivity priorities
        </legend>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {SENSITIVITY_OPTIONS.map((opt) => {
            const checked = draft.sensitivities.includes(opt.id);
            return (
              <label
                key={opt.id}
                className={`flex items-center gap-2.5 px-3 py-2.5 rounded-lg border text-xs cursor-pointer transition-colors ${
                  checked
                    ? 'bg-teal-50/70 border-teal-700 text-teal-950 font-medium'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => toggleSensitivity(opt.id)}
                  className="rounded border-slate-300 text-teal-700 focus:ring-teal-700"
                />
                <span>{opt.label}</span>
              </label>
            );
          })}
        </div>
      </fieldset>
    </>
  );
}
