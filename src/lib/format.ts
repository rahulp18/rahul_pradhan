const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "2023-01-15" / "2023-04" -> "Jan 2023" (no Date object, so no timezone shifts; fixed en-US). */
export function formatMonth(iso: string | null | undefined): string {
  if (!iso) return "";
  const [y, m] = iso.split("-");
  const month = MONTHS[Number(m) - 1];
  return month ? `${month} ${y}` : (y ?? "");
}

export const formatMonthYear = formatMonth;

export function formatRange(start: string | null | undefined, end: string | null | undefined): string {
  const s = formatMonth(start);
  const e = end ? formatMonth(end) : "Present";
  return s ? `${s} – ${e}` : "";
}

function monthIndex(iso: string): number | null {
  const [y, m] = iso.split("-");
  const year = Number(y);
  const month = Number(m);
  if (!Number.isFinite(year) || !Number.isFinite(month) || month < 1 || month > 12) return null;
  return year * 12 + (month - 1);
}

/**
 * "1 yr 2 mos". A null `end` means "until `reference`" (pass the cache's `generatedAt`,
 * never `new Date()`: pages using this are cached).
 */
export function durationLabel(
  start: string | null | undefined,
  end: string | null | undefined,
  reference?: string,
): string {
  if (!start) return "";
  const a = monthIndex(start);
  const b = end ? monthIndex(end) : reference ? monthIndex(reference.slice(0, 10)) : null;
  if (a === null || b === null || b < a) return "";
  const total = b - a + 1; // inclusive of both months
  const years = Math.floor(total / 12);
  const months = total % 12;
  const parts: string[] = [];
  if (years) parts.push(`${years} ${years === 1 ? "yr" : "yrs"}`);
  if (months) parts.push(`${months} ${months === 1 ? "mo" : "mos"}`);
  return parts.join(" ") || "1 mo";
}
