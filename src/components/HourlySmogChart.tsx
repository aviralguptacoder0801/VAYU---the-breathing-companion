import { useMemo, useState } from 'react';
import type { HourlyAirPoint } from '../types';
import type { VentilationWindowAnalysis } from '../utils/airQuality';
import {
  buildHourlyChartGeometry,
  CHART_LAYOUT,
  mapPointerToHourIndex,
} from '../utils/chartGeometry';

interface HourlySmogChartProps {
  hourly: HourlyAirPoint[];
  ventilation: VentilationWindowAnalysis;
}

export function HourlySmogChart({ hourly, ventilation }: HourlySmogChartProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const geometry = useMemo(
    () => (hourly && hourly.length > 0 ? buildHourlyChartGeometry(hourly, ventilation) : null),
    [hourly, ventilation]
  );

  if (!geometry) {
    return (
      <div className="py-10 text-center text-sm text-slate-600">
        Hourly inversion curve is unavailable for this location.
      </div>
    );
  }

  const { width, height, padLeft, padRight, padTop, chartH } = CHART_LAYOUT;
  const activePoint = hoveredIdx !== null ? hourly[hoveredIdx] : null;

  const handlePointerMove = (e: React.MouseEvent<HTMLInputElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nextIdx = mapPointerToHourIndex(e.clientX - rect.left, rect.width, hourly.length);
    if (nextIdx !== null) {
      setHoveredIdx(nextIdx);
    }
  };

  const activeValueText = activePoint
    ? `${activePoint.hourLabel}: PM2.5 ${activePoint.pm25} micrograms per cubic meter, AQI ${activePoint.usAqi}`
    : `Lowest smog window ${ventilation.bestStartHour} to ${ventilation.bestEndHour}`;

  return (
    <div>
      <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
        <div>
          <h2 id="hourly-chart-heading" className="text-sm font-semibold text-slate-900">
            24-Hour Winter Inversion &amp; PM2.5 Curve
          </h2>
          <p className="text-xs text-slate-600 mt-0.5">
            Shaded band highlights the lowest-smog afternoon mixing window (
            {ventilation.bestStartHour}–{ventilation.bestEndHour}). Focus chart and use arrow keys
            or hover to inspect hourly readings.
          </p>
        </div>
        <div aria-live="polite" className="font-mono tabular-nums text-xs text-slate-600">
          {activePoint ? (
            <span>
              {activePoint.hourLabel} · PM2.5{' '}
              <strong className="text-slate-900">{activePoint.pm25} µg/m³</strong> · AQI{' '}
              {activePoint.usAqi}
            </span>
          ) : (
            <span>
              Trough {ventilation.bestAveragePm25} µg/m³ · Peak {ventilation.peakAveragePm25} µg/m³
            </span>
          )}
        </div>
      </div>

      <div className="w-full overflow-x-auto">
        <div className="relative min-w-[460px] rounded-md focus-within:ring-2 focus-within:ring-teal-700 focus-within:ring-offset-2">
          <input
            type="range"
            min={0}
            max={hourly.length - 1}
            step={1}
            value={hoveredIdx ?? geometry.bestStartIdx}
            aria-label="24-hour PM2.5 concentration curve. Use Left and Right arrow keys to inspect hours."
            aria-valuetext={activeValueText}
            onChange={(e) => setHoveredIdx(Number(e.target.value))}
            onFocus={() => setHoveredIdx((prev) => prev ?? geometry.bestStartIdx)}
            onMouseMove={handlePointerMove}
            onMouseLeave={() => setHoveredIdx(null)}
            onBlur={() => setHoveredIdx(null)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') setHoveredIdx(null);
            }}
            className="absolute inset-0 z-10 w-full h-full opacity-0 cursor-crosshair"
          />
          <svg
            viewBox={`0 0 ${width} ${height}`}
            aria-hidden="true"
            className="w-full h-auto select-none block"
          >
            <defs>
              <linearGradient id="pm25Fill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#0f766e" stopOpacity="0.18" />
                <stop offset="100%" stopColor="#0f766e" stopOpacity="0.01" />
              </linearGradient>
            </defs>

            {geometry.yTicks.map((tick) => (
              <g key={tick.value}>
                <line
                  x1={padLeft}
                  y1={tick.y}
                  x2={width - padRight}
                  y2={tick.y}
                  stroke="#e2e8f0"
                  strokeWidth="1"
                />
                <text
                  x={padLeft - 8}
                  y={tick.y + 3.5}
                  textAnchor="end"
                  className="fill-slate-600 font-mono text-[10px]"
                >
                  {tick.value}
                </text>
              </g>
            ))}

            <rect
              x={geometry.ventX1}
              y={padTop}
              width={Math.max(18, geometry.ventX2 - geometry.ventX1)}
              height={chartH}
              fill="#ccfbf1"
              fillOpacity="0.55"
            />
            <text
              x={(geometry.ventX1 + geometry.ventX2) / 2}
              y={padTop + 12}
              textAnchor="middle"
              className="fill-teal-800 text-[10px] font-medium"
            >
              Best window
            </text>

            {geometry.whoLimitY !== null && (
              <g>
                <line
                  x1={padLeft}
                  y1={geometry.whoLimitY}
                  x2={width - padRight}
                  y2={geometry.whoLimitY}
                  stroke="#0f766e"
                  strokeDasharray="3 3"
                  strokeOpacity="0.55"
                  strokeWidth="1"
                />
                <text
                  x={width - padRight - 2}
                  y={geometry.whoLimitY - 4}
                  textAnchor="end"
                  className="fill-teal-700 font-mono text-[9px]"
                >
                  WHO 24h limit (15)
                </text>
              </g>
            )}

            <path d={geometry.areaPath} fill="url(#pm25Fill)" />
            <path
              d={geometry.linePath}
              fill="none"
              stroke="#0f172a"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {geometry.points.map(({ index, x, y, point, showLabel }) => (
              <g key={point.hourLabel}>
                {showLabel && (
                  <text
                    x={x}
                    y={height - 8}
                    textAnchor="middle"
                    className="fill-slate-600 font-mono text-[10px]"
                  >
                    {point.hourLabel}
                  </text>
                )}
                {hoveredIdx === index && (
                  <>
                    <line
                      x1={x}
                      y1={padTop}
                      x2={x}
                      y2={padTop + chartH}
                      stroke="#94a3b8"
                      strokeDasharray="2 2"
                      strokeWidth="1"
                    />
                    <circle cx={x} cy={y} r="4.5" fill="#0f766e" stroke="#ffffff" strokeWidth="2" />
                  </>
                )}
              </g>
            ))}
          </svg>
        </div>
      </div>
    </div>
  );
}
