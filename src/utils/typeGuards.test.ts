import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createUnionGuard,
  isFiniteNumber,
  isNonEmptyString,
  isRecord,
  readFiniteNumber,
  readTrimmedString,
} from './typeGuards';

test('isRecord distinguishes plain objects from primitives, null, and arrays', () => {
  assert.equal(isRecord({ a: 1 }), true);
  assert.equal(isRecord(null), false);
  assert.equal(isRecord([]), false);
  assert.equal(isRecord('text'), false);
  assert.equal(isRecord(42), false);
});

test('isNonEmptyString and isFiniteNumber narrow valid values cleanly', () => {
  assert.equal(isNonEmptyString('Delhi'), true);
  assert.equal(isNonEmptyString('   '), false);
  assert.equal(isNonEmptyString(123), false);

  assert.equal(isFiniteNumber(0), true);
  assert.equal(isFiniteNumber(Number.NaN), false);
  assert.equal(isFiniteNumber(Infinity), false);
  assert.equal(isFiniteNumber('10'), false);
});

test('createUnionGuard validates membership against a literal tuple', () => {
  const isPeriod = createUnionGuard(['morning', 'midday', 'evening', 'night'] as const);
  assert.equal(isPeriod('morning'), true);
  assert.equal(isPeriod('midnight'), false);
  assert.equal(isPeriod(null), false);
});

test('readFiniteNumber and readTrimmedString fall back safely on missing keys', () => {
  const rec: Record<string, unknown> = { aqi: 180, bad: 'x', city: '  Krakow  ', blank: '  ' };
  assert.equal(readFiniteNumber(rec, 'aqi', 50), 180);
  assert.equal(readFiniteNumber(rec, 'bad', 50), 50);
  assert.equal(readFiniteNumber(null, 'aqi', 50), 50);

  assert.equal(readTrimmedString(rec, 'city', 'Default'), 'Krakow');
  assert.equal(readTrimmedString(rec, 'blank', 'Default'), 'Default');
  assert.equal(readTrimmedString(null, 'city', 'Default'), 'Default');
});
