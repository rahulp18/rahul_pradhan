const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "2023-01-15" -> "Jan 2023" (no Date object, so no timezone shifts). */
export function formatMonth(iso: string | null | undefined): string {
  if (!iso) return "";
  const [y, m] = iso.split("-");
  const month = MONTHS[Number(m) - 1];
  return month ? `${month} ${y}` : (y ?? "");
}

export function formatRange(start: string | null | undefined, end: string | null | undefined): string {
  const s = formatMonth(start);
  const e = end ? formatMonth(end) : "Present";
  return s ? `${s} – ${e}` : "";
}
