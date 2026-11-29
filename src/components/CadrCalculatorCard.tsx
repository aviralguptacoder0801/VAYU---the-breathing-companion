import { Wind } from 'lucide-react';
import { useState } from 'react';
import type { AirQualityData } from '../types';
import { calculateCadrRecommendation } from '../utils/airQuality';

interface CadrCalculatorCardProps {
  airQuality: AirQualityData;
}

export function CadrCalculatorCard({ airQuality }: CadrCalculatorCardProps) {
  const [roomAreaSqm, setRoomAreaSqm] = useState<number>(24);
  const [ceilingHeightM, setCeilingHeightM] = useState<number>(2.8);
  const [imgError, setImgError] = useState(false);

  const cadr = calculateCadrRecommendation(roomAreaSqm, ceilingHeightM, airQuality.usAqi);

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
      <div className="xl:col-span-5 relative overflow-hidden rounded-xl border border-slate-200 bg-slate-100 min-h-[260px]">
        {!imgError ? (
          <img
            src="/src/assets/images/indoor_clean_air_room_1795613594294.jpg"
            alt="Bright winter family living room with sealed double-glazed windows, minimalist HEPA air purifier, and indoor greenery"
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-8 text-slate-600 bg-gradient-to-br from-slate-100 to-teal-50">
            <Wind className="w-10 h-10 text-teal-700 mb-3" aria-hidden="true" />
            <span className="text-sm font-medium text-slate-800">Indoor Clean-Air Sanctuary</span>
          </div>
        )}
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/85 via-slate-950/45 to-transparent p-5 text-white">
          <p className="text-xs font-medium text-teal-200">Clean-air sanctuary principle</p>
          <p className="text-sm font-medium leading-snug mt-1">
            Filtering one closed sleeping room cleanly beats running an undersized purifier in an
            open hallway.
          </p>
        </div>
      </div>

      <section
        aria-label="Room CADR and DIY purifier sizing calculator"
        className="xl:col-span-7 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between"
      >
        <div>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-lg font-semibold text-slate-900">
              Room Purifier &amp; DIY Corsi-Rosenthal Calculator
            </h2>
            <span className="font-mono tabular-nums text-xs text-slate-600">
              Calibrated for {airQuality.city} AQI {airQuality.usAqi} ({cadr.targetAch} ACH)
            </span>
          </div>
          <p className="text-xs text-slate-600 mt-1">
            Calculate the exact Clean Air Delivery Rate (CADR) needed to clear fine particles in
            your bedroom or living space during winter smog.
          </p>

          <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <div className="flex items-center justify-between text-xs mb-1.5">
                <label htmlFor="cadr-room-area" className="font-medium text-slate-700">
                  Room floor area
                </label>
                <span className="font-mono tabular-nums font-semibold text-slate-900">
                  {roomAreaSqm} m² ({Math.round(roomAreaSqm * 10.764)} ft²)
                </span>
              </div>
              <input
                id="cadr-room-area"
                type="range"
                min={10}
                max={85}
                step={1}
                value={roomAreaSqm}
                aria-valuetext={`${roomAreaSqm} square meters`}
                onChange={(e) => setRoomAreaSqm(Number(e.target.value))}
                className="w-full accent-teal-700 cursor-pointer"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-xs mb-1.5">
                <label htmlFor="cadr-ceiling" className="font-medium text-slate-700">
                  Ceiling height
                </label>
                <span className="font-mono tabular-nums font-semibold text-slate-900">
                  {ceilingHeightM.toFixed(1)} m
                </span>
              </div>
              <input
                id="cadr-ceiling"
                type="range"
                min={2.2}
                max={4.0}
                step={0.1}
                value={ceilingHeightM}
                aria-valuetext={`${ceilingHeightM.toFixed(1)} meters`}
                onChange={(e) => setCeilingHeightM(Number(e.target.value))}
                className="w-full accent-teal-700 cursor-pointer"
              />
            </div>
          </div>
        </div>

        <div className="mt-6 pt-5 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <div className="text-xs text-slate-600">Required CADR</div>
            <div
              data-testid="cadr-m3h"
              className="mt-1 font-mono tabular-nums text-xl font-semibold text-teal-800"
            >
              {cadr.requiredCadrM3h} m³/h
            </div>
            <div className="font-mono tabular-nums text-xs text-slate-600">
              {cadr.requiredCadrCfm} CFM · {cadr.roomVolumeM3} m³ volume
            </div>
          </div>

          <div>
            <div className="text-xs text-slate-600">DIY Corsi-Rosenthal fit</div>
            <div className="mt-1 text-sm font-semibold text-slate-900">
              {cadr.corsiRosenthalCovers
                ? '1 DIY box covers room'
                : `${cadr.corsiRosenthalBoxesNeeded} units recommended`}
            </div>
            <div className="text-xs text-slate-600">1 box ≈ 500 m³/h (~$70 build)</div>
          </div>

          <div>
            <div className="text-xs text-slate-600">50% PM2.5 drop time</div>
            <div className="mt-1 font-mono tabular-nums text-xl font-semibold text-slate-900">
              ~{cadr.estimatedMinutesToClearHalf} min
            </div>
            <div className="text-xs text-slate-600">With windows sealed</div>
          </div>
        </div>
      </section>
    </div>
  );
}
