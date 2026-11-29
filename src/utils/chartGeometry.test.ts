import assert from 'node:assert/strict';
import test from 'node:test';
import type { HourlyAirPoint } from '../types';
import { findBestVentilationWindows } from './aqiMetrics';
import { buildHourlyChartGeometry, CHART_LAYOUT, mapPointerToHourIndex } from './chartGeometry';

const SAMPLE_HOURLY: HourlyAirPoint[] = [
  { hourLabel: '00:00', hourIndex: 0, pm25: 120, usAqi: 185 },
  { hourLabel: '06:00', hourIndex: 6, pm25: 145, usAqi: 198 },
  { hourLabel: '12:00', hourIndex: 12, pm25: 55, usAqi: 149 },
  { hourLabel: '14:00', hourIndex: 14, pm25: 42, usAqi: 117 },
  { hourLabel: '16:00', hourIndex: 16, pm25: 60, usAqi: 153 },
  { hourLabel: '22:00', hourIndex: 22, pm25: 130, usAqi: 190 },
];

test('buildHourlyChartGeometry produces bounded paths, ticks, and WHO guideline', () => {
  const ventilation = findBestVentilationWindows(SAMPLE_HOURLY);
  const geom = buildHourlyChartGeometry(SAMPLE_HOURLY, ventilation);

  assert.equal(geom.points.length, SAMPLE_HOURLY.length);
  assert.ok(geom.linePath.startsWith('M '));
  assert.ok(geom.areaPath.endsWith(' Z'));
  assert.equal(geom.yTicks.length, 4);
  assert.ok(geom.whoLimitY !== null);
  assert.ok(geom.ventX2 >= geom.ventX1 + 24);
  assert.equal(geom.points[0].showLabel, true);
  assert.equal(geom.points[SAMPLE_HOURLY.length - 1].showLabel, true);
});

test('mapPointerToHourIndex maps horizontal pointer coordinates within valid index bounds', () => {
  const width = CHART_LAYOUT.width;
  assert.equal(mapPointerToHourIndex(CHART_LAYOUT.padLeft, width, 24), 0);
  assert.equal(mapPointerToHourIndex(width - CHART_LAYOUT.padRight, width, 24), 23);
  assert.equal(mapPointerToHourIndex(-100, width, 24), null);
  assert.equal(mapPointerToHourIndex(100, 0, 24), null);
  assert.equal(mapPointerToHourIndex(100, width, 0), null);
});
