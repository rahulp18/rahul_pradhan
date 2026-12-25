import type { WorkNode } from "@/lib/work-map";

/**
 * Ids of the map nodes a piece of text names. Client-safe: it lives apart from
 * `work-map.ts` so the browser never downloads the layout code.
 *
 * Case-sensitive and bounded on both sides, never a substring test: "Go" must
 * not light up for "good", nor "React" for "reaction".
 */
export function nodesMentioned(nodes: readonly WorkNode[], text: string): string[] {
  if (!text) return [];
  return nodes.filter((node) => names(text, node.label)).map((node) => node.id);
}

function names(text: string, label: string): boolean {
  if (!label) return false;
  for (let at = text.indexOf(label); at !== -1; at = text.indexOf(label, at + 1)) {
    const before = text[at - 1] ?? " ";
    const after = text[at + label.length] ?? " ";
    if (!/[\p{L}\p{N}]/u.test(before) && !/[\p{L}\p{N}+#]/u.test(after)) return true;
  }
  return false;
}
