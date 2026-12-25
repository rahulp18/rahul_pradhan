import type { PublicEducation, PublicExperience } from "@/db/public-types";
import { formatRange } from "@/lib/format";

/** Months since year 0. String maths, never `Date`, so no timezone can shift it. */
function monthIndex(iso: string): number | null {
  const [y, m] = iso.split("-");
  const year = Number(y);
  const month = Number(m);
  if (!Number.isFinite(year) || !Number.isFinite(month) || month < 1 || month > 12) return null;
  return year * 12 + (month - 1);
}

/**
 * Whole years of work up to `reference`, counting only time actually covered
 * by a role (a career gap should not inflate the number). Overlapping roles
 * are merged, so two concurrent jobs do not count twice.
 */
export function yearsOfExperience(experiences: PublicExperience[], reference: string): number {
  const now = monthIndex(reference.slice(0, 10));
  if (now === null) return 0;

  const spans: [number, number][] = [];
  for (const e of experiences) {
    const start = monthIndex(e.startDate);
    const end = e.endDate ? monthIndex(e.endDate) : now;
    if (start === null || end === null || end < start) continue;
    spans.push([start, Math.min(end, now)]);
  }
  if (spans.length === 0) return 0;

  spans.sort((a, b) => a[0] - b[0]);
  let months = 0;
  let [cursorStart, cursorEnd] = spans[0] as [number, number];
  for (const [start, end] of spans.slice(1)) {
    if (start <= cursorEnd + 1) {
      cursorEnd = Math.max(cursorEnd, end);
    } else {
      months += cursorEnd - cursorStart + 1;
      cursorStart = start;
      cursorEnd = end;
    }
  }
  months += cursorEnd - cursorStart + 1;
  return Math.floor(months / 12);
}

export type CareerSpan = {
  id: string;
  kind: "job" | "study";
  /** Employer or institution. */
  place: string;
  /** Role or degree. */
  title: string;
  range: string;
  current: boolean;
  /** Percent of the axis. */
  start: number;
  end: number;
};

/** `minor` ticks are the ones a narrow screen drops. */
export type CareerTick = { at: number; label: string; minor: boolean };

/**
 * Every job and course as a span on one axis running from the January of the
 * earliest one to `reference`. Oldest first, so the chart reads as steps.
 */
export function careerSpans(
  experiences: PublicExperience[],
  education: PublicEducation[],
  reference: string,
): { spans: CareerSpan[]; ticks: CareerTick[] } {
  const now = monthIndex(reference.slice(0, 10));
  if (now === null) return { spans: [], ticks: [] };

  const entries = [
    ...education.map((e) => ({ kind: "study" as const, place: e.institution, title: e.degree, ...e })),
    ...experiences.map((e) => ({ kind: "job" as const, place: e.company, title: e.role, ...e })),
  ]
    .map((e) => ({ ...e, from: monthIndex(e.startDate), to: e.endDate ? monthIndex(e.endDate) : now }))
    .filter((e): e is typeof e & { from: number; to: number } => e.from !== null && e.to !== null && e.to >= e.from && e.from <= now)
    .sort((a, b) => a.from - b.from || a.to - b.to);
  const first = entries[0];
  if (!first) return { spans: [], ticks: [] };

  const origin = Math.floor(first.from / 12) * 12;
  const length = Math.max(now + 1 - origin, 12);
  const percent = (month: number) => Math.round(((month - origin) / length) * 10000) / 100;

  const spans = entries.map((e): CareerSpan => ({
    id: `${e.kind}-${e.id}`,
    kind: e.kind,
    place: e.place,
    title: e.title,
    range: formatRange(e.startDate, e.endDate),
    current: e.endDate === null,
    start: percent(e.from),
    end: percent(Math.min(e.to, now) + 1),
  }));

  const step = Math.max(1, Math.ceil(length / 12 / 9));
  const ticks: CareerTick[] = [];
  for (let year = origin / 12, i = 0; year * 12 < now; year += step, i++) {
    const at = percent(year * 12);
    // Leaves the right end free for the "Now" label.
    if (at < 92) ticks.push({ at, label: String(year), minor: i % 2 === 1 });
  }
  return { spans, ticks };
}
