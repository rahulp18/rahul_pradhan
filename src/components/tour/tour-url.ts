/** Pure URL helpers for `/?station=<id>` deep links (no React, no window). */
import { isStationId, type StationAvailability, type StationId } from "@/store/tour-logic";

export const STATION_PARAM = "station";

export type StationParam =
  | { state: "absent" }
  | { state: "invalid" }
  | { state: "valid"; station: StationId };

/** Reads `station` from a query string: case-insensitive, trimmed, only known AND available ids are valid. */
export function readStationParam(search: string, available: StationAvailability): StationParam {
  const raw = new URLSearchParams(search).get(STATION_PARAM);
  if (raw === null) return { state: "absent" };
  const id = raw.trim().toLowerCase();
  return isStationId(id) && available[id] ? { state: "valid", station: id } : { state: "invalid" };
}

export function parseStationParam(search: string, available: StationAvailability): StationId | null {
  const r = readStationParam(search, available);
  return r.state === "valid" ? r.station : null;
}

/** Sets or removes `station`, keeping every other param and the hash. Returns a same-origin relative URL. */
export function buildTourUrl(href: string, station: StationId | null): string {
  const url = new URL(href, "http://tour.local");
  if (station) url.searchParams.set(STATION_PARAM, station);
  else url.searchParams.delete(STATION_PARAM);
  return `${url.pathname}${url.search}${url.hash}`;
}
