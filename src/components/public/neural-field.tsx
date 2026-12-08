import type { CSSProperties, ReactNode } from "react";

/* ---------------------------------------------------------------------------
 * Convolutional network, drawn as the architecture diagram everyone who has
 * read a vision paper recognises: an input raster, three stacks of feature
 * maps that shrink as they deepen, the receptive-field cones between them,
 * then flatten, dense and output columns.
 *
 * All of it is derived at module scope from fixed constants and one seeded
 * generator - never Math.random - because the server and the client must
 * produce byte-identical markup or React tears the tree apart on hydration.
 * ------------------------------------------------------------------------- */

/*
 * Proportioned for a band, not for a background. The diagram is a figure in
 * its own strip at the foot of the hero now, so it has to be wide and shallow
 * - roughly 5:1 - or it becomes a slab that pushes everything else off the
 * screen. Everything below is sized to keep the tallest element (the flatten
 * vector) inside that band with room for the stage labels underneath.
 */
const HEIGHT = 270;
const LABEL_Y = 248;
/* The drawing runs from the input raster's left edge to past the softmax
   label; the viewBox is cropped to exactly that, with a hair of margin
   either side, so none of the width is spent on empty canvas. */
const VIEW_X = 56;
const VIEW_W = 1300;
const MID = HEIGHT / 2;
const SEED = 20261208;

function makeRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

const random = makeRandom(SEED);

type Rect = { x: number; y: number; size: number };
type Point = { x: number; y: number };

/** The input raster: one square, ruled into cells. */
const INPUT_SIZE = 104;
const INPUT: Rect = { x: 74, y: MID - INPUT_SIZE / 2, size: INPUT_SIZE };
const INPUT_CELLS = 6;

/**
 * The feature-map stacks. `count` slabs, each offset up and to the right of
 * the one in front of it, which is how a 3D volume has been drawn flat since
 * LeNet. Maps shrink and stacks deepen as you go right: resolution traded
 * for channels, the one idea the whole diagram exists to show.
 */
const STACK_SPECS = [
  { key: "c1", x: 306, size: 94, count: 4, step: 12, label: "CONV 3×3" },
  { key: "c2", x: 590, size: 72, count: 6, step: 9, label: "CONV · POOL" },
  { key: "c3", x: 824, size: 52, count: 8, step: 7, label: "CONV · POOL" },
];

type Stack = { key: string; label: string; front: Rect; slabs: Rect[] };

const STACKS: Stack[] = STACK_SPECS.map(({ key, x, size, count, step, label }) => {
  // Deeper slabs travel up, so the front slab drops to keep the whole volume
  // centred on the mid-line rather than drifting above it.
  const y = MID - size / 2 + ((count - 1) * step) / 2;
  const slabs: Rect[] = [];
  // Back to front, so the painter's order is the stacking order.
  for (let depth = count - 1; depth >= 0; depth--) {
    slabs.push({ x: x + depth * step, y: y - depth * step, size });
  }
  return { key, label, front: { x, y, size }, slabs };
});

/** A patch on one map, and the single cell it produces on the next. */
function patchOf(rect: Rect, fx: number, fy: number, fraction: number): Rect {
  const size = rect.size * fraction;
  return { x: rect.x + rect.size * fx, y: rect.y + rect.size * fy, size };
}

const KERNELS = [
  { source: patchOf(INPUT, 0.17, 0.3, 2 / INPUT_CELLS), target: patchOf(STACKS[0]!.front, 0.2, 0.34, 0.11) },
  { source: patchOf(STACKS[0]!.front, 0.54, 0.2, 0.16), target: patchOf(STACKS[1]!.front, 0.56, 0.24, 0.12) },
  { source: patchOf(STACKS[1]!.front, 0.26, 0.58, 0.17), target: patchOf(STACKS[2]!.front, 0.28, 0.6, 0.13) },
];

/** The four lines joining a patch's corners to its target cell's corners. */
function coneLines(source: Rect, target: Rect) {
  const corners = (r: Rect): Point[] => [
    { x: r.x, y: r.y },
    { x: r.x + r.size, y: r.y },
    { x: r.x + r.size, y: r.y + r.size },
    { x: r.x, y: r.y + r.size },
  ];
  const a = corners(source);
  const b = corners(target);
  return a.map((p, i) => ({ d: `M ${p.x.toFixed(1)} ${p.y.toFixed(1)} L ${b[i]!.x.toFixed(1)} ${b[i]!.y.toFixed(1)}` }));
}

const CONES = KERNELS.flatMap((k, i) =>
  coneLines(k.source, k.target).map((line, j) => ({ key: `cone-${i}-${j}`, d: line.d })),
);

/** The three fully-connected columns. */
function column(x: number, count: number, spread: number, radius: number) {
  return Array.from({ length: count }, (_, index) => ({
    x,
    y: MID - spread / 2 + (count === 1 ? spread / 2 : (index * spread) / (count - 1)),
    r: radius,
    index,
  }));
}

const FLATTEN = column(1000, 14, 186, 3);
const DENSE = column(1142, 8, 142, 3.8);
const OUTPUT = column(1292, 4, 92, 4.8);

/** A cubic from a to b that leaves and enters horizontally. */
function link(a: Point, b: Point): string {
  const dx = (b.x - a.x) * 0.5;
  return `M ${a.x.toFixed(1)} ${a.y.toFixed(1)} C ${(a.x + dx).toFixed(1)} ${a.y.toFixed(1)}, ${(b.x - dx).toFixed(1)} ${b.y.toFixed(1)}, ${b.x.toFixed(1)} ${b.y.toFixed(1)}`;
}

/** Flatten: the last volume fanning out into a vector. */
const FAN = (() => {
  const last = STACKS[2]!.front;
  const origin = { x: last.x + last.size, y: last.y + last.size / 2 };
  return FLATTEN.map((node, i) => ({ key: `fan-${i}`, d: link(origin, node) }));
})();

/** Each node reaching the two nearest in the next column, plus the odd longer one. */
function connect(from: typeof FLATTEN, to: typeof DENSE, prefix: string) {
  const edges: { key: string; d: string }[] = [];
  for (const a of from) {
    const ranked = [...to].sort((p, q) => Math.abs(p.y - a.y) - Math.abs(q.y - a.y));
    const reach = ranked.slice(0, 2);
    const extra = ranked[2 + Math.floor(random() * Math.max(1, ranked.length - 2))];
    if (extra && random() < 0.4) reach.push(extra);
    for (const b of reach) edges.push({ key: `${prefix}-${a.index}-${b.index}`, d: link(a, b) });
  }
  return edges;
}

const DENSE_EDGES = [...connect(FLATTEN, DENSE, "fd"), ...connect(DENSE, OUTPUT, "do")];

/**
 * The paths that carry a travelling activation. Cones first, so the signal
 * reads as entering the network at the image, then a scattering of the dense
 * edges. A sixth of the graph, so the diagram is alive rather than busy.
 */
const SIGNALS = [
  ...CONES.filter((_, i) => i % 3 === 0),
  ...FAN.filter((_, i) => i % 4 === 1),
  ...DENSE_EDGES.filter((_, i) => i % 5 === 2),
].map((edge) => ({ ...edge, duration: 2.8 + random() * 2.6, delay: random() * 6.5 }));

const LIVE_NODES = new Set(
  [...FLATTEN, ...DENSE, ...OUTPUT].filter(() => random() < 0.34).map((n) => `${n.x}-${n.y}`),
);

const LABELS = [
  { x: INPUT.x + INPUT.size / 2, text: "INPUT" },
  ...STACKS.map((s) => ({ x: s.front.x + s.front.size / 2, text: s.label })),
  { x: FLATTEN[0]!.x, text: "FLATTEN" },
  { x: DENSE[0]!.x, text: "DENSE" },
  { x: OUTPUT[0]!.x, text: "SOFTMAX" },
];

/** The input raster's rules, as one path. */
const INPUT_GRID = (() => {
  const step = INPUT.size / INPUT_CELLS;
  let d = "";
  for (let i = 1; i < INPUT_CELLS; i++) {
    const offset = i * step;
    d += `M ${INPUT.x + offset} ${INPUT.y} V ${INPUT.y + INPUT.size} `;
    d += `M ${INPUT.x} ${INPUT.y + offset} H ${INPUT.x + INPUT.size} `;
  }
  return d.trim();
})();

function Slab({ rect, front }: { rect: Rect; front: boolean }): ReactNode {
  return (
    <rect
      x={rect.x}
      y={rect.y}
      width={rect.size}
      height={rect.size}
      rx={3}
      className={front ? "neural-map neural-map-front" : "neural-map"}
    />
  );
}

/**
 * Neural field.
 *
 * The hero's signature, and a figure rather than a background. It sat behind
 * the type for two passes and lost both ways: dark enough to read and it
 * fought the headline, faint enough to stay out of the way and half of it
 * was invisible. In its own band at the foot of the hero nothing overlaps
 * it, so it can be drawn at full strength and seen end to end - and the
 * content above keeps a clean canvas.
 *
 * It is sized by width alone: `width: 100%`, `height: auto`, and the viewBox
 * supplies the aspect ratio. No `preserveAspectRatio` games, so the drawing
 * can be neither cropped nor letterboxed at any viewport.
 *
 * Every stroke is `--phase-accent` at one of four strengths, so the figure
 * re-tints itself across all five time-of-day themes and both schemes without
 * a single hard-coded colour. Pure SVG and CSS: no canvas, no client
 * component, no JavaScript shipped, and it stops completely under
 * `prefers-reduced-motion: reduce`.
 */
export function NeuralField({ className }: { className?: string }) {
  return (
    <div aria-hidden className={className}>
      <svg
        viewBox={`${VIEW_X} 0 ${VIEW_W} ${HEIGHT}`}
        focusable="false"
        className="neural h-auto w-full"
      >
        {/* Receptive-field cones sit behind the volumes they join. */}
        <g className="neural-edges">
          {CONES.map((cone) => (
            <path key={cone.key} d={cone.d} />
          ))}
          {FAN.map((edge) => (
            <path key={edge.key} d={edge.d} />
          ))}
          {DENSE_EDGES.map((edge) => (
            <path key={edge.key} d={edge.d} />
          ))}
        </g>

        {/* Input raster. */}
        <g>
          <rect
            x={INPUT.x}
            y={INPUT.y}
            width={INPUT.size}
            height={INPUT.size}
            rx={4}
            className="neural-map neural-map-front"
          />
          <path d={INPUT_GRID} className="neural-grid" />
        </g>

        {/* Feature-map volumes, back slab to front slab. */}
        {STACKS.map((stack) => (
          <g key={stack.key}>
            {stack.slabs.map((slab, i) => (
              <Slab key={`${stack.key}-${i}`} rect={slab} front={i === stack.slabs.length - 1} />
            ))}
          </g>
        ))}

        {/* The patch and the cell it convolves to. These are the brightest
            marks in the diagram, because they are the thing being explained. */}
        {KERNELS.map((kernel, i) => (
          <g key={`kernel-${i}`} className="neural-kernel-pair" style={{ "--node-delay": `${i * 1.3}s` } as CSSProperties}>
            <rect
              x={kernel.source.x}
              y={kernel.source.y}
              width={kernel.source.size}
              height={kernel.source.size}
              className="neural-kernel"
            />
            <rect
              x={kernel.target.x}
              y={kernel.target.y}
              width={kernel.target.size}
              height={kernel.target.size}
              className="neural-kernel"
            />
          </g>
        ))}

        <g className="neural-signals">
          {SIGNALS.map((signal) => (
            <path
              key={`signal-${signal.key}`}
              d={signal.d}
              /* Normalises every path to 100 units, so one keyframe sends a
                 dash the full length of a short cone line and a long dense
                 edge alike. */
              pathLength={100}
              style={
                {
                  "--signal-duration": `${signal.duration.toFixed(2)}s`,
                  "--signal-delay": `${signal.delay.toFixed(2)}s`,
                } as CSSProperties
              }
            />
          ))}
        </g>

        <g className="neural-nodes">
          {[...FLATTEN, ...DENSE, ...OUTPUT].map((node, i) => {
            const live = LIVE_NODES.has(`${node.x}-${node.y}`);
            return (
              <circle
                key={`node-${i}`}
                cx={node.x}
                cy={node.y}
                r={node.r}
                className={live ? "neural-node neural-node-live" : "neural-node"}
                style={{ "--node-delay": `${(i % 9) * 0.42}s` } as CSSProperties}
              />
            );
          })}
        </g>

        {/* Stage names. Small, quiet, and the reason the shape reads as a
            convolutional network rather than as decoration. */}
        <g className="neural-labels">
          {LABELS.map((label) => (
            <text key={label.text + label.x} x={label.x} y={LABEL_Y} textAnchor="middle">
              {label.text}
            </text>
          ))}
        </g>
      </svg>
    </div>
  );
}
