/** Pure tour helpers: no React, no zustand, no three. Unit-testable. */

/** Mirrors the DB `station` enum (re-declared so client code never imports the schema). */
export const STATION_ORDER = [
  "about",
  "experience",
  "education",
  "projects",
  "skills",
  "contact",
] as const;

export type StationId = (typeof STATION_ORDER)[number];

export type StationAvailability = Record<StationId, boolean>;

export function isStationId(value: unknown): value is StationId {
  return typeof value === "string" && (STATION_ORDER as readonly string[]).includes(value);
}

/**
 * Next/prev station, skipping stations with no data.
 * Policy: CLAMPED (no wrap). From the overview (`null`), next goes to the first
 * available station and prev stays on the overview; at either end it returns the same station.
 * (The store turns "prev at the first station" into a move to the overview.)
 */
export function stepStation(
  current: StationId | null,
  delta: 1 | -1,
  available: StationAvailability,
): StationId | null {
  const enabled = STATION_ORDER.filter((id) => available[id]);
  if (enabled.length === 0) return current;
  if (current === null) return delta === 1 ? (enabled[0] ?? null) : null;
  const idx = enabled.indexOf(current);
  if (idx === -1) return enabled[0] ?? null;
  const target = idx + delta;
  if (target < 0 || target >= enabled.length) return current;
  return enabled[target] ?? current;
}

/** 1-based position among all six stations, or 0 for the overview. */
export function stationNumber(id: StationId | null): number {
  return id === null ? 0 : STATION_ORDER.indexOf(id) + 1;
}
