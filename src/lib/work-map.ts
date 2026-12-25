import type { PublicPortfolio } from "@/db/public-types";
import { techNames } from "@/db/dto";
import { formatRange } from "@/lib/format";
import { truncate } from "@/lib/json-ld";

/**
 * The map of the work.
 *
 * Every project, employer and skill in the portfolio becomes one word on a
 * plane, and things that share technology are pulled together. It is the same
 * idea as an embedding plot, except that every connection is a fact from the
 * database: a line exists only because a project or a job lists that skill.
 *
 * All of it is computed here, on the server, and handed to the client as
 * finished percentages. The layout is seeded from the ids, so the same content
 * always produces the same map, and the browser never re-computes a position
 * (which is what keeps hydration exact).
 */

export type WorkNodeKind = "project" | "job" | "skill";

/** Centre of a label, as a percentage of the frame, and its type size in rem. */
export type WorkPlacement = { x: number; y: number; size: number };

export type FrameName = "small" | "tall" | "wide";

export type WorkNode = {
  id: string;
  kind: WorkNodeKind;
  /** The full name. */
  label: string;
  /** What is drawn: the name, cut at a word when it is too long for the map. */
  short: string;
  /** One plain sentence about the node. Doubles as its accessible description. */
  sentence: string;
  /** What clicking the node asks on the chat page. */
  question: string;
  href: string;
  linkLabel: string;
  /** Ids of the nodes this one is connected to. */
  links: string[];
  /** Missing for a frame that has no room for the node. */
  at: Partial<Record<FrameName, WorkPlacement>>;
  /** Where the label starts before the map settles, as an offset in % of the frame. */
  from: { x: number; y: number };
};

export type WorkMapData = {
  nodes: WorkNode[];
  /** Index pairs into `nodes`. */
  edges: [number, number][];
};

/**
 * The three shapes the map is drawn in. Each is laid out at the *smallest*
 * size it will ever be shown at: positions are percentages, so a larger
 * container only adds air, while a smaller one would make labels collide.
 *
 * `type` scales the words. A full portfolio is set smaller, down to
 * `smallestType`, before anything is left out.
 *
 * Keep the widths in step with the container queries in `globals.css`, and no
 * height above the `min-height` of `.work-map` or the field heights its users set.
 */
const FRAMES: Record<FrameName, { width: number; height: number; type: number; smallestType: number }> = {
  small: { width: 320, height: 520, type: 0.9, smallestType: 0.86 },
  tall: { width: 448, height: 500, type: 1, smallestType: 0.84 },
  wide: { width: 912, height: 500, type: 1.28, smallestType: 0.9 },
};

/** How much of a frame labels may cover before the rest are left out. */
const MAX_COVERAGE = 0.32;
/** Spots per label. The spare ones are what lets the search untangle the lines. */
const SLACK = 1.3;
/** Projects and jobs stop here first, so the skills that join them get in too. */
const LANDMARK_SHARE = 0.6;
/** Swaps tried per frame. The search is seeded, so this buys quality, not luck. */
const SWAPS = 16000;
/** Longest caption, so it always fits the room kept for it. */
const MAX_SENTENCE = 120;
/** Longest name drawn on the map. The caption always gives the full one. */
const MAX_LABEL = 20;

type Draft = Omit<WorkNode, "at" | "from" | "links" | "short"> & {
  /** Type size in rem, before the frame's own scale. */
  weight: number;
  group: string;
  links: Set<number>;
};

/* --- Building the graph -------------------------------------------------- */

function shorten(label: string): string {
  if (label.length <= MAX_LABEL) return label;
  const cut = label.slice(0, MAX_LABEL);
  const space = cut.lastIndexOf(" ");
  return `${(space > MAX_LABEL / 2 ? cut.slice(0, space) : cut).trimEnd()}…`;
}

/** Folds case, spaces and punctuation, in any script. "C", "C++" and "C#" stay apart. */
const key = (value: string) => value.toLowerCase().replace(/[^\p{L}\p{M}\p{N}+#]/gu, "") || value;

function joinNames(names: string[]): string {
  if (names.length <= 1) return names[0] ?? "";
  return `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}

function buildGraph(portfolio: PublicPortfolio): Draft[] {
  const drafts: Draft[] = [];

  for (const p of portfolio.projects) {
    drafts.push({
      id: `project-${p.slug}`,
      kind: "project",
      label: p.title,
      sentence: p.summary,
      question: `Tell me about ${p.title}.`,
      href: `/projects/${p.slug}`,
      linkLabel: "Open the project",
      weight: p.featured ? 1.2 : 1.05,
      group: "project",
      links: new Set(),
    });
  }

  // Several roles at one employer are one place on the map.
  const jobs = new Map<string, { index: number; roles: string[] }>();
  for (const e of portfolio.experiences) {
    const role = `${e.role}, ${formatRange(e.startDate, e.endDate)}`;
    const known = jobs.get(key(e.company));
    if (known) {
      known.roles.push(role);
      continue;
    }
    jobs.set(key(e.company), { index: drafts.length, roles: [role] });
    drafts.push({
      id: `job-${e.id}`,
      kind: "job",
      label: e.company,
      sentence: "",
      question: `What was the work at ${e.company}?`,
      href: `/classic#job-${e.id}`,
      linkLabel: "Read about the role",
      weight: 1,
      group: "job",
      links: new Set(),
    });
  }
  for (const { index, roles } of jobs.values()) drafts[index]!.sentence = `${roles.join("; ")}.`;

  const skills = new Map<string, number>();
  const addSkill = (label: string, group: string) => {
    const existing = skills.get(key(label));
    if (existing !== undefined) return existing;
    const index = drafts.length;
    skills.set(key(label), index);
    drafts.push({
      id: `skill-${key(label)}`,
      kind: "skill",
      label,
      sentence: "",
      question: `Where has ${label} been used?`,
      href: "/classic#skills",
      linkLabel: "See all skills",
      weight: 0.86,
      group,
      links: new Set(),
    });
    return index;
  };
  const connect = (a: number, b: number) => {
    drafts[a]!.links.add(b);
    drafts[b]!.links.add(a);
  };

  for (const g of portfolio.skillsByCategory) {
    for (const s of g.skills) {
      const node = drafts[addSkill(s.name, g.label)]!;
      node.sentence = `Listed under ${g.label}.`;
      node.question = `How strong is the ${s.name} experience?`;
      node.weight = s.level >= 4 ? 0.98 : 0.86;
    }
  }
  portfolio.projects.forEach((p, i) => {
    for (const name of techNames(p.techStack, p.skills)) connect(i, addSkill(name, "tag"));
  });
  for (const e of portfolio.experiences) {
    const job = jobs.get(key(e.company))!.index;
    for (const name of techNames(e.techStack, e.skills)) connect(job, addSkill(name, "tag"));
  }

  // A skill's size and sentence come from where it was actually used.
  for (const node of drafts) {
    if (node.kind !== "skill" || node.links.size === 0) continue;
    node.weight += Math.min(node.links.size - 1, 3) * 0.2;
    node.sentence = `Used in ${joinNames([...node.links].map((i) => drafts[i]!.label))}.`;
    node.question = `Where has ${node.label} been used?`;
  }
  return drafts;
}

/* --- Laying it out ------------------------------------------------------- */

/** FNV-1a into a small generator, so a layout depends only on the content. */
function seeded(text: string): () => number {
  let state = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) state = Math.imul(state ^ text.charCodeAt(i), 0x01000193) >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

type Box = { x: number; y: number; w: number; h: number };

/** Estimated label size in px. Generous on purpose: spare room beats a collision. */
function measure(draft: Draft, scale: number): { w: number; h: number; size: number } {
  const size = draft.weight * scale;
  const px = size * 16;
  const perChar = draft.kind === "skill" ? 0.6 : 0.7;
  const padding = draft.kind === "skill" ? 0.6 : 1.6;
  return { w: (shorten(draft.label).length * perChar + padding) * px, h: px * (draft.kind === "skill" ? 1.5 : 1.85), size };
}

/** What the search pays for a line behind a word, and for two lines crossing. */
const BEHIND = 2.4;
const CROSSING = 0.7;

const GAP_X = 12;
const GAP_Y = 10;

/** How far two padded labels sit inside each other, in px. Zero when they are clear. */
function overlap(a: Box, b: Box): number {
  const x = (a.w + b.w) / 2 + GAP_X - Math.abs(a.x - b.x);
  const y = (a.h + b.h) / 2 + GAP_Y - Math.abs(a.y - b.y);
  return x > 0 && y > 0 ? Math.min(x, y) : 0;
}

/** Whether the line from `a` to `b` runs behind the label `box` (separating axes). */
function passesBehind(a: Box, b: Box, box: Box): boolean {
  const halfW = box.w / 2 + 3;
  const halfH = box.h / 2 + 3;
  if (Math.max(a.x, b.x) < box.x - halfW || Math.min(a.x, b.x) > box.x + halfW) return false;
  if (Math.max(a.y, b.y) < box.y - halfH || Math.min(a.y, b.y) > box.y + halfH) return false;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  return Math.abs(dx * (box.y - a.y) - dy * (box.x - a.x)) <= Math.abs(dx) * halfH + Math.abs(dy) * halfW;
}

/** Which side of the line from `p` to `q` the point `r` is on. */
function side(p: Box, q: Box, r: Box): number {
  return (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x);
}

function crosses(a: Box, b: Box, c: Box, d: Box): boolean {
  return side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0;
}

/**
 * Places the labels of one frame.
 *
 * A force simulation is the usual way to draw a graph, but it treats a word as
 * a point: related labels pile into columns and the lines run through them. So
 * this starts from the other end. A loose, staggered grid guarantees an even
 * spread, and a search (simulated annealing over swaps) decides who sits where:
 * short lines, few crossings, and no line behind a word it does not belong to.
 */
function layout(drafts: Draft[], frame: FrameName): Map<number, WorkPlacement> {
  const { width, height, type, smallestType } = FRAMES[frame];

  // Projects and jobs first, then the skills that connect the most.
  const rank = (i: number) => (drafts[i]!.kind === "skill" ? 0 : 100) + drafts[i]!.links.size * 4 + drafts[i]!.weight;
  const order = drafts.map((_, i) => i).sort((a, b) => rank(b) - rank(a) || a - b);

  /** Which labels fit when the words are set at `scale`, and the grid that holds them. */
  const fit = (scale: number) => {
    const sized = drafts.map((draft) => measure(draft, scale));
    const chosen = new Set<number>();
    let covered = 0;
    for (const share of [LANDMARK_SHARE, 1]) {
      for (const i of order) {
        const { w, h } = sized[i]!;
        const room = width * height * MAX_COVERAGE * (drafts[i]!.kind === "skill" ? 1 : share);
        if (chosen.has(i) || w > width * 0.9 || covered + w * h > room) continue;
        covered += w * h;
        chosen.add(i);
      }
    }
    const kept = order.filter((i) => chosen.has(i));
    // Columns from the typical label, rows from how many are needed.
    const mean = kept.reduce((sum, i) => sum + sized[i]!.w, 0) / Math.max(kept.length, 1);
    const tallest = Math.max(1, ...kept.map((i) => sized[i]!.h));
    const columns = Math.max(2, Math.round(width / (mean * 1.3)));
    const maxRows = Math.max(1, Math.floor(height / (tallest + GAP_Y)));
    return { sized, columns, maxRows, kept: kept.slice(0, columns * maxRows) };
  };

  let scale = type;
  let fitted = fit(scale);
  while (fitted.kept.length < drafts.length && scale > smallestType) {
    scale = Math.max(smallestType, scale - 0.06);
    fitted = fit(scale);
  }
  const { sized, columns, maxRows, kept } = fitted;
  if (kept.length === 0) return new Map();

  const rows = Math.min(maxRows, Math.max(2, Math.ceil((kept.length * SLACK) / columns)));
  const cellW = width / columns;
  const cellH = height / rows;

  const random = seeded(`${frame}:${kept.map((i) => drafts[i]!.id).join()}`);
  const spots = Array.from({ length: columns * rows }, (_, n) => {
    const row = Math.floor(n / columns);
    const shift = (row % 2 === 0 ? -0.2 : 0.2) + (random() - 0.5) * 0.22;
    return {
      x: ((n % columns) + 0.5 + shift) * cellW,
      y: (row + 0.5 + (random() - 0.5) * 0.3) * cellH,
    };
  });

  /** Which kept label sits in each spot; -1 is an empty one. */
  const seats = spots.map((_, n) => (n < kept.length ? n : -1));
  for (let n = seats.length - 1; n > 0; n--) {
    const m = Math.floor(random() * (n + 1));
    [seats[n], seats[m]] = [seats[m]!, seats[n]!];
  }
  const boxes: Box[] = kept.map((i) => ({ x: 0, y: 0, w: sized[i]!.w, h: sized[i]!.h }));
  const seat = (n: number) => {
    const box = boxes[seats[n]!];
    if (!box) return;
    box.x = Math.min(Math.max(spots[n]!.x, box.w / 2), width - box.w / 2);
    box.y = Math.min(Math.max(spots[n]!.y, box.h / 2), height - box.h / 2);
  };
  seats.forEach((_, n) => seat(n));

  // Pairs of positions in `kept`, flat: this is read a few million times.
  const place = new Map(kept.map((i, n) => [i, n]));
  const lines: number[] = [];
  const kin: number[] = [];
  kept.forEach((i, n) => {
    for (const other of drafts[i]!.links) {
      const m = place.get(other);
      if (m !== undefined && m > n) lines.push(n, m);
    }
    // Skills nothing here uses yet still sit near their own kind.
    if (drafts[i]!.links.size > 0) return;
    kept.forEach((other, m) => {
      if (m !== n && drafts[other]!.group === drafts[i]!.group) kin.push(n, m);
    });
  });

  const unit = Math.hypot(cellW, cellH);
  const distance = (a: Box, b: Box) => Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2) / unit;

  /** The part of the cost that labels `p` and `q` have a hand in (-1 is an empty spot). */
  const costOf = (p: number, q: number) => {
    let total = 0;
    for (let l = 0; l < lines.length; l += 2) {
      const a = lines[l]!;
      const b = lines[l + 1]!;
      const from = boxes[a]!;
      const to = boxes[b]!;
      if (a !== p && a !== q && b !== p && b !== q) {
        if (p !== -1 && passesBehind(from, to, boxes[p]!)) total += BEHIND;
        if (q !== -1 && passesBehind(from, to, boxes[q]!)) total += BEHIND;
        continue;
      }
      const length = distance(from, to);
      total += length * Math.sqrt(length);
      for (let n = 0; n < boxes.length; n++) {
        if (n !== a && n !== b && passesBehind(from, to, boxes[n]!)) total += BEHIND;
      }
      for (let k = 0; k < lines.length; k += 2) {
        const c = lines[k]!;
        const d = lines[k + 1]!;
        if (a === c || a === d || b === c || b === d) continue;
        // Two lines that both move would otherwise be counted from each side.
        if (k < l && (c === p || c === q || d === p || d === q)) continue;
        if (crosses(from, to, boxes[c]!, boxes[d]!)) total += CROSSING;
      }
    }
    for (let k = 0; k < kin.length; k += 2) {
      const a = kin[k]!;
      const b = kin[k + 1]!;
      if (a === p || a === q || b === p || b === q) total += distance(boxes[a]!, boxes[b]!) * 0.2;
    }
    for (let n = 0; n < boxes.length; n++) {
      if (p !== -1 && n !== p) total += overlap(boxes[p]!, boxes[n]!) * 0.4;
      if (q !== -1 && n !== q && n !== p) total += overlap(boxes[q]!, boxes[n]!) * 0.4;
    }
    return total;
  };

  // Only ever compared with itself, so the search can start counting from zero.
  let score = 0;
  let best = 0;
  let bestSeats = [...seats];
  for (let step = 0; step < SWAPS; step++) {
    const heat = 2.2 * (1 - step / SWAPS) ** 2 + 0.01;
    const n = Math.floor(random() * seats.length);
    const m = Math.floor(random() * seats.length);
    const p = seats[n]!;
    const q = seats[m]!;
    if (n === m || (p === -1 && q === -1)) continue;
    const before = costOf(p, q);
    seats[n] = q;
    seats[m] = p;
    seat(n);
    seat(m);
    const change = costOf(p, q) - before;
    if (change <= 0 || random() < Math.exp(-change / heat)) {
      score += change;
      if (score < best - 1e-9) {
        best = score;
        bestSeats = [...seats];
      }
    } else {
      seats[n] = p;
      seats[m] = q;
      seat(n);
      seat(m);
    }
  }
  bestSeats.forEach((label, n) => {
    seats[n] = label;
    seat(n);
  });

  // `kept` runs most important first, so a label that still touches another
  // gives way to what is already placed. A missing word beats a stacked one.
  const placed = new Map<number, WorkPlacement>();
  const settled: Box[] = [];
  const round = (value: number) => Math.round(value * 100) / 100;
  kept.forEach((i, n) => {
    const box = boxes[n]!;
    if (settled.some((other) => overlap(box, other) > Math.min(GAP_X, GAP_Y))) return;
    settled.push(box);
    placed.set(i, {
      x: round((box.x / width) * 100),
      y: round((box.y / height) * 100),
      size: round(sized[i]!.size),
    });
  });
  return placed;
}

export function buildWorkMap(portfolio: PublicPortfolio): WorkMapData {
  const drafts = buildGraph(portfolio);
  const frames = (Object.keys(FRAMES) as FrameName[]).map((name) => [name, layout(drafts, name)] as const);

  const nodes = drafts.map((draft, i): WorkNode => {
    const at: WorkNode["at"] = {};
    for (const [name, placed] of frames) {
      const spot = placed.get(i);
      if (spot) at[name] = spot;
    }
    const random = seeded(`from:${draft.id}`);
    return {
      id: draft.id,
      kind: draft.kind,
      label: draft.label,
      short: shorten(draft.label),
      sentence: truncate(draft.sentence, MAX_SENTENCE),
      question: draft.question,
      href: draft.href,
      linkLabel: draft.linkLabel,
      links: [...draft.links].map((n) => drafts[n]!.id),
      at,
      from: { x: Math.round((random() - 0.5) * 60), y: Math.round((random() - 0.5) * 60) },
    };
  });

  const edges: [number, number][] = [];
  drafts.forEach((draft, i) => {
    for (const n of draft.links) if (n > i) edges.push([i, n]);
  });
  return { nodes, edges };
}

/**
 * The rest of the portfolio a project touches: one row per technology that is
 * used somewhere else too. Reads the graph only, so no layout is computed.
 */
export function sharedWith(
  portfolio: PublicPortfolio,
  slug: string,
): { skill: string; others: { id: string; label: string; href: string }[] }[] {
  const drafts = buildGraph(portfolio);
  const self = drafts.findIndex((draft) => draft.id === `project-${slug}`);
  if (self === -1) return [];
  return [...drafts[self]!.links].flatMap((skill) => {
    const others = [...drafts[skill]!.links]
      .filter((other) => other !== self)
      .map((other) => ({ id: drafts[other]!.id, label: drafts[other]!.label, href: drafts[other]!.href }));
    return others.length > 0 ? [{ skill: drafts[skill]!.label, others }] : [];
  });
}
