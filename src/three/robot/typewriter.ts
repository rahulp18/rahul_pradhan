/** Typewriter timing (pure). */

export const CHARS_PER_SECOND = 40;
const CHAR_MS = 1000 / CHARS_PER_SECOND;
const COMMA_PAUSE_MS = 80;
const SENTENCE_PAUSE_MS = 200;

/** Splits into graphemes (emoji-safe) with a fallback for runtimes without Intl.Segmenter. */
export function toGraphemes(text: string): string[] {
  if (typeof Intl !== "undefined" && "Segmenter" in Intl) {
    const seg = new Intl.Segmenter(undefined, { granularity: "grapheme" });
    return Array.from(seg.segment(text), (s) => s.segment);
  }
  return Array.from(text);
}

/** Time (ms) at which each grapheme becomes visible: 40 chars/s plus pauses after , and .!? */
export function buildRevealTimes(graphemes: string[]): number[] {
  const times: number[] = [];
  let t = 0;
  for (const g of graphemes) {
    t += CHAR_MS;
    times.push(t);
    if (g === ",") t += COMMA_PAUSE_MS;
    else if (g === "." || g === "!" || g === "?") t += SENTENCE_PAUSE_MS;
  }
  return times;
}

/** How many graphemes are visible after `elapsedMs`. */
export function revealedCount(times: number[], elapsedMs: number): number {
  let lo = 0;
  let hi = times.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (times[mid]! <= elapsedMs) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

/** Wait after a line is fully shown before auto-advancing. */
export function autoAdvanceDelay(charCount: number): number {
  return Math.min(7000, Math.max(2500, 1200 + 55 * charCount));
}
