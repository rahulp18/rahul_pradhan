/** Which chips the guide offers (pure: no React, no three). */
import { STATION_ORDER, type StationAvailability, type StationId } from "@/store/tour-logic";
import type { GuideState } from "./guide-machine";
import type { QuestionKind } from "./guide-copy";

export type Chip =
  | { kind: "station"; id: StationId; label: string; primary?: boolean }
  | { kind: "overview"; primary?: boolean }
  | { kind: "tour" }
  | { kind: "more" };

export type ChipsResult = {
  question: QuestionKind;
  chips: Chip[];
  /** Revealed in place by the "Pick another" chip (`more`). */
  extra: Chip[];
};

function nextAfter(id: StationId, available: StationAvailability): StationId | null {
  const idx = STATION_ORDER.indexOf(id);
  return STATION_ORDER.find((c, i) => i > idx && available[c]) ?? null;
}

/**
 * Chips for the `asking` state.
 * - Home, nothing visited yet (welcome): "Show me around" (primary, first available station) + one chip per
 *   available station.
 * - Home again: the primary is "Continue: <next after lastVisited>" when there is one.
 * - At a station: "Next: <label>" (primary) or "Back to overview" (primary), then "Pick another" (`more`, only
 *   when other stations exist) and "Overview" (unless it is already the primary).
 */
export function chipsFor(
  guide: Pick<GuideState, "location">,
  lastVisited: StationId | null,
  available: StationAvailability,
  labels: Record<StationId, string>,
): ChipsResult {
  const enabled = STATION_ORDER.filter((id) => available[id]);
  const station = (id: StationId, label: string, primary = false): Chip =>
    primary ? { kind: "station", id, label, primary: true } : { kind: "station", id, label };

  if (guide.location === "home") {
    const welcome = lastVisited === null;
    const continueTo = welcome ? null : nextAfter(lastVisited, available);
    const chips: Chip[] = [];
    if (continueTo) {
      chips.push(station(continueTo, `Continue: ${labels[continueTo]}`, true));
      for (const id of enabled) if (id !== continueTo) chips.push(station(id, labels[id]));
    } else {
      if (enabled.length > 0) chips.push({ kind: "tour" });
      for (const id of enabled) chips.push(station(id, labels[id]));
    }
    return { question: welcome ? "welcome" : "home-again", chips, extra: [] };
  }

  const here = guide.location;
  const next = nextAfter(here, available);
  const chips: Chip[] = [];
  chips.push(next ? station(next, `Next: ${labels[next]}`, true) : { kind: "overview", primary: true });
  const others = enabled.filter((id) => id !== here && id !== next);
  if (others.length > 0) chips.push({ kind: "more" });
  if (next) chips.push({ kind: "overview" });
  return { question: "after-station", chips, extra: others.map((id) => station(id, labels[id])) };
}
