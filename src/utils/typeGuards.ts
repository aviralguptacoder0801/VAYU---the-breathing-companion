/**
 * Runtime type-narrowing helpers that replace unsafe `as` type assertions
 * across storage sanitization, API payload parsing, and form handlers.
 */

/** Narrows an unknown value to a non-null plain object record. */
export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Narrows an unknown value to a non-empty trimmed string. */
export function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

/** Narrows an unknown value to a finite number. */
export function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

/**
 * Creates a reusable type predicate for a fixed set of string union literals.
 * Avoids `Set.has(val as Union)` casts while guaranteeing runtime membership.
 */
export function createUnionGuard<const T extends readonly string[]>(
  allowed: T
): (value: unknown) => value is T[number] {
  const allowedSet = new Set<string>(allowed);
  return (value: unknown): value is T[number] => typeof value === 'string' && allowedSet.has(value);
}

/** Extracts a finite numeric property from an unknown record with a fallback. */
export function readFiniteNumber(
  record: Record<string, unknown> | null,
  key: string,
  fallback: number
): number {
  if (!record) return fallback;
  const val = record[key];
  return isFiniteNumber(val) ? val : fallback;
}

/** Extracts a trimmed string property from an unknown record with a fallback. */
export function readTrimmedString(
  record: Record<string, unknown> | null,
  key: string,
  fallback: string
): string {
  if (!record) return fallback;
  const val = record[key];
  return typeof val === 'string' && val.trim().length > 0 ? val.trim() : fallback;
}
