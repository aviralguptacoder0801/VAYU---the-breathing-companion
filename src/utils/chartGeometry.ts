import type { HourlyAirPoint } from '../types';
import type { VentilationWindowAnalysis } from './aqiMetrics';

export const CHART_LAYOUT = {
  width: 680,
  height: 210,
  padLeft: 42,
  padRight: 14,
  padTop: 18,
  padBottom: 30,
  chartW: 680 - 42 - 14,
  chartH: 210 - 18 - 30,
} as const;

export interface ChartPointCoord {
  index: number;
  x: number;
  y: number;
  point: HourlyAirPoint;
  showLabel: boolean;
}

export interface HourlyChartGeometry {
  maxPm25: number;
  linePath: string;
  areaPath: string;
  bestStartIdx: number;
  ventX1: number;
  ventX2: number;
  yTicks: Array<{ value: number; y: number }>;
  whoLimitY: number | null;
  points: ChartPointCoord[];
}

/** Computes SVG path coordinates, ticks, WHO guideline height, and ventilation window bounds. */
export function buildHourlyChartGeometry(
  hourly: HourlyAirPoint[],
  ventilation: VentilationWindowAnalysis
): HourlyChartGeometry {
  const { padLeft, padTop, chartW, chartH } = CHART_LAYOUT;
  const maxPm25 = Math.max(60, ...hourly.map((h) => h.pm25)) * 1.15;

  const getX = (idx: number) => padLeft + (idx / Math.max(1, hourly.length - 1)) * chartW;
  const getY = (val: number) => padTop + chartH - (Math.max(0, val) / maxPm25) * chartH;

  const points: ChartPointCoord[] = hourly.map((point, index) => ({
    index,
    x: getX(index),
    y: getY(point.pm25),
    point,
    showLabel: index % 4 === 0 || index === hourly.length - 1,
  }));

  const linePath = points
    .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
    .join(' ');

  const lastX = points.length > 0 ? points[points.length - 1].x : padLeft;
  const areaPath = `${linePath} L ${lastX.toFixed(1)} ${(padTop + chartH).toFixed(1)} L ${padLeft} ${(padTop + chartH).toFixed(1)} Z`;

  const bestStartIdx = Math.max(
    0,
    hourly.findIndex((h) => h.hourLabel === ventilation.bestStartHour)
  );
  const bestEndIdx = Math.max(
    bestStartIdx,
    hourly.findIndex((h) => h.hourLabel === ventilation.bestEndHour)
  );

  const ventX1 = getX(bestStartIdx);
  const ventX2 = Math.max(ventX1 + 24, getX(bestEndIdx));

  const tickValues = [
    0,
    Math.round(maxPm25 * 0.35),
    Math.round(maxPm25 * 0.7),
    Math.round(maxPm25),
  ];
  const yTicks = tickValues.map((value) => ({ value, y: getY(value) }));

  return {
    maxPm25,
    linePath,
    areaPath,
    bestStartIdx,
    ventX1,
    ventX2,
    yTicks,
    whoLimitY: 15 < maxPm25 ? getY(15) : null,
    points,
  };
}

/** Maps a horizontal pointer offset across the chart container into a bounded hourly index. */
export function mapPointerToHourIndex(
  offsetX: number,
  containerWidth: number,
  pointCount: number
): number | null {
  if (containerWidth <= 0 || pointCount <= 0) return null;
  const svgX = (offsetX / containerWidth) * CHART_LAYOUT.width;
  const normalized = (svgX - CHART_LAYOUT.padLeft) / Math.max(1, CHART_LAYOUT.chartW);
  const idx = Math.round(normalized * Math.max(0, pointCount - 1));
  if (idx < 0 || idx >= pointCount) return null;
  return idx;
}
