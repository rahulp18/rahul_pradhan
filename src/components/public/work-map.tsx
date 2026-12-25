"use client";

import { useMemo, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import Link from "next/link";
import { cn } from "cn";
import type { FrameName, WorkMapData, WorkNode } from "@/lib/work-map";

/**
 * The interactive map. Positions arrive finished from the server (see
 * `@/lib/work-map`); this component only decides what is lit.
 *
 * Three things can light it, in order: the word under the pointer or focus,
 * the word that was clicked, and `lit`, which the chat page uses to show what
 * an answer is about. With none of them, everything is at full strength.
 *
 * The words are one tab stop with arrow keys inside, so a keyboard user is not
 * made to tab through every skill to reach the rest of the page.
 */

const FRAME_NAMES: readonly FrameName[] = ["small", "tall", "wide"];
const KIND_LABEL: Record<WorkNode["kind"], string> = { project: "Project", job: "Job", skill: "Skill" };

/** Drawn at every size, so it can always take focus. */
const everywhere = (node: WorkNode) => FRAME_NAMES.every((frame) => node.at[frame]);

function placement(node: WorkNode): CSSProperties {
  const style: Record<string, number | string> = { "--from-x": node.from.x, "--from-y": node.from.y };
  for (const frame of FRAME_NAMES) {
    const at = node.at[frame];
    style[`--${frame}-show`] = at ? "block" : "none";
    if (!at) continue;
    style[`--${frame}-x`] = at.x;
    style[`--${frame}-y`] = at.y;
    style[`--${frame}-size`] = at.size;
  }
  return style as CSSProperties;
}

function Legend() {
  return (
    <ul className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-muted-foreground" aria-label="Key">
      <li className="flex items-center gap-2">
        <span aria-hidden className="h-3 w-4 rounded-[3px] bg-phase-accent" />
        Projects
      </li>
      <li className="flex items-center gap-2">
        <span aria-hidden className="h-3 w-4 rounded-full bg-phase-second" />
        Jobs
      </li>
      <li className="flex items-center gap-2">
        <span aria-hidden className="text-sm leading-none font-bold text-foreground">
          Aa
        </span>
        Skills
      </li>
    </ul>
  );
}

export function WorkMap({
  data,
  hint,
  lit = [],
  onAsk,
  className,
  fieldClassName,
}: {
  data: WorkMapData;
  /** Shown in the caption until something is pointed at. */
  hint: string;
  /** Ids to light when the visitor is not pointing at anything. */
  lit?: readonly string[];
  /** When given, clicking a word asks about it instead of pinning it. */
  onAsk?: (question: string) => void;
  className?: string;
  /** Sizes the drawing area. The caption sits below it. */
  fieldClassName?: string;
}) {
  const [hovered, setHovered] = useState<string | null>(null);
  const [pinned, setPinned] = useState<string | null>(null);
  // The one word Tab reaches. A crowded map leaves words out at small sizes, so
  // the resting stop has to be one that is never left out.
  const home = (data.nodes.find(everywhere) ?? data.nodes[0])?.id ?? null;
  const [tabStop, setTabStop] = useState(home);
  const listRef = useRef<HTMLUListElement>(null);

  const byId = useMemo(() => new Map(data.nodes.map((node) => [node.id, node])), [data.nodes]);
  const current = byId.get(hovered ?? pinned ?? "") ?? null;
  const litIds = useMemo(
    () => (current ? new Set([current.id, ...current.links]) : lit.length > 0 ? new Set(lit) : null),
    [current, lit],
  );

  if (data.nodes.length === 0) return null;

  function moveFocus(event: KeyboardEvent<HTMLUListElement>) {
    if (event.key === "Escape") {
      setPinned(null);
      return;
    }
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
    if (!step) return;
    const buttons = [...(listRef.current?.querySelectorAll<HTMLButtonElement>("button") ?? [])].filter(
      (button) => button.offsetParent !== null,
    );
    const at = buttons.indexOf(document.activeElement as HTMLButtonElement);
    if (at === -1) return;
    event.preventDefault();
    buttons[(at + step + buttons.length) % buttons.length]?.focus();
  }

  /** An edge is lit when it touches the current word, or joins two lit ones. */
  const edgeLit = (a: WorkNode, b: WorkNode) =>
    current ? a.id === current.id || b.id === current.id : Boolean(litIds?.has(a.id) && litIds.has(b.id));

  return (
    <div className={cn("flex min-h-0 flex-col", className)}>
      <div className={cn("work-map", fieldClassName)} data-focus={litIds ? "" : undefined}>
        {FRAME_NAMES.map((frame) => (
          <svg key={frame} aria-hidden focusable="false" className={`work-map-lines work-map-lines-${frame}`}>
            {data.edges.map(([i, n]) => {
              const a = data.nodes[i]!;
              const b = data.nodes[n]!;
              const from = a.at[frame];
              const to = b.at[frame];
              if (!from || !to) return null;
              return (
                <line
                  key={`${i}-${n}`}
                  x1={`${from.x}%`}
                  y1={`${from.y}%`}
                  x2={`${to.x}%`}
                  y2={`${to.y}%`}
                  data-lit={edgeLit(a, b) ? "" : undefined}
                />
              );
            })}
          </svg>
        ))}

        <ul ref={listRef} aria-label="Projects, jobs and skills, placed by what they share" onKeyDown={moveFocus}>
          {data.nodes.map((node) => (
            <li key={node.id} className="work-map-node" style={placement(node)}>
              <button
                type="button"
                data-kind={node.kind}
                data-lit={litIds?.has(node.id) ? "" : undefined}
                data-current={current?.id === node.id ? "" : undefined}
                tabIndex={node.id === tabStop ? 0 : -1}
                aria-label={`${node.label}. ${KIND_LABEL[node.kind]}. ${node.sentence}`}
                aria-pressed={onAsk ? undefined : pinned === node.id}
                onPointerEnter={(event) => {
                  // Touch has no hover to leave, so there a tap is the click alone.
                  if (event.pointerType === "mouse") setHovered(node.id);
                }}
                onPointerLeave={() => setHovered(null)}
                onFocus={(event) => {
                  setTabStop(node.id);
                  if (event.currentTarget.matches(":focus-visible")) setHovered(node.id);
                }}
                onBlur={() => {
                  setHovered(null);
                  if (!everywhere(node)) setTabStop(home);
                }}
                onClick={() => {
                  if (onAsk) onAsk(node.question);
                  else setPinned((was) => (was === node.id ? null : node.id));
                }}
              >
                {node.short}
              </button>
            </li>
          ))}
        </ul>
      </div>

      {/* Room is kept for a long sentence, so choosing a word hardly moves the page below. */}
      <div className="mt-5 flex flex-col-reverse justify-between gap-3 sm:flex-row sm:items-start sm:gap-8">
        <p className="min-h-24 max-w-[75ch] text-[0.9375rem]/6 text-pretty sm:min-h-18">
          {current ? (
            <>
              <strong className="font-bold">{current.label}.</strong> {current.sentence}{" "}
              {pinned === current.id && !onAsk ? (
                <Link href={current.href} className="text-link">
                  {current.linkLabel}
                </Link>
              ) : null}
            </>
          ) : (
            <span className="text-muted-foreground">{hint}</span>
          )}
        </p>
        <div className="shrink-0">
          <Legend />
        </div>
      </div>
    </div>
  );
}
