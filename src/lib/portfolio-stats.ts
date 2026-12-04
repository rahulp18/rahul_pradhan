import type { PublicPortfolio } from "@/db/public-types";

export type HeroStat = { value: string; label: string };

function monthIndex(iso: string): number | null {
  const [y, m] = iso.split("-");
  const year = Number(y);
  const month = Number(m);
  if (!Number.isFinite(year) || !Number.isFinite(month) || month < 1 || month > 12) return null;
  return year * 12 + (month - 1);
}

/**
 * Whole years from the earliest role to `reference`, counting only time that is
 * actually covered by a role (a career gap should not inflate the number).
 * Overlapping roles are merged so two concurrent jobs do not count twice.
 */
function yearsOfExperience(portfolio: PublicPortfolio, reference: string): number {
  const now = monthIndex(reference.slice(0, 10));
  if (now === null) return 0;

  const spans: [number, number][] = [];
  for (const e of portfolio.experiences) {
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

/**
 * The four numbers under the hero. Zero-value entries are dropped rather than
 * shown as "0", so a young portfolio reads as focused instead of empty.
 */
export function heroStats(portfolio: PublicPortfolio): HeroStat[] {
  const years = yearsOfExperience(portfolio, portfolio.generatedAt);
  const tech = new Set<string>();
  for (const e of portfolio.experiences) for (const t of e.techStack) tech.add(t.toLowerCase());
  for (const p of portfolio.projects) for (const t of p.techStack) tech.add(t.toLowerCase());
  const skillCount = portfolio.skillsByCategory.reduce((n, g) => n + g.skills.length, 0);

  const candidates: (HeroStat | null)[] = [
    years >= 1 ? { value: `${years}+`, label: years === 1 ? "Year of experience" : "Years of experience" } : null,
    portfolio.projects.length > 0
      ? {
          value: String(portfolio.projects.length),
          label: portfolio.projects.length === 1 ? "Project shipped" : "Projects shipped",
        }
      : null,
    tech.size > 0 ? { value: `${tech.size}`, label: "Technologies used" } : null,
    portfolio.certifications.length > 0
      ? {
          value: String(portfolio.certifications.length),
          label: portfolio.certifications.length === 1 ? "Certification" : "Certifications",
        }
      : skillCount > 0
        ? { value: String(skillCount), label: "Tracked skills" }
        : null,
  ];

  return candidates.filter((s): s is HeroStat => s !== null);
}
