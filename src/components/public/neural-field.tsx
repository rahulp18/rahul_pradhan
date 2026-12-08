import type { CSSProperties } from "react";

/* ---------------------------------------------------------------------------
 * Network geometry.
 *
 * Built once at module scope from a seeded generator, never from Math.random:
 * the server and the client must lay out the identical graph or React tears
 * the markup apart on hydration. The seed is a constant, so the network is
 * the same on every render and on every machine.
 * ------------------------------------------------------------------------- */

const WIDTH = 1200;
const HEIGHT = 640;
/** A feed-forward stack: input, two hidden layers, a narrowing head, outputs. */
const LAYER_SIZES = [5, 8, 8, 6, 4];
const PAD_X = 95;
const PAD_Y = 64;
const SEED = 20261208;

type Node = { x: number; y: number; layer: number; index: number; live: boolean };
type Edge = { key: string; d: string };
type Signal = Edge & { duration: number; delay: number };

/** Linear congruential generator. Deterministic, and three lines long. */
function makeRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

function buildNetwork() {
  const random = makeRandom(SEED);

  // Layers are evenly spaced, then jittered. A perfect lattice reads as graph
  // paper; a jittered one reads as a network that was fitted to something.
  const layers: Node[][] = LAYER_SIZES.map((count, layer) => {
    const x = PAD_X + (layer * (WIDTH - PAD_X * 2)) / (LAYER_SIZES.length - 1);
    const span = HEIGHT - PAD_Y * 2;
    return Array.from({ length: count }, (_, index) => {
      const t = count === 1 ? 0.5 : index / (count - 1);
      return {
        layer,
        index,
        x: x + (random() - 0.5) * 46,
        y: PAD_Y + t * span + (random() - 0.5) * 36,
        live: false,
      };
    });
  });

  // Every node reaches the two nodes nearest it in the next layer, plus a
  // sometimes-longer reach. Fully connecting the layers would be ~190 edges
  // and would paint as a solid wash rather than as a graph.
  const edges: Edge[] = [];
  for (let layer = 0; layer < layers.length - 1; layer++) {
    const from = layers[layer] ?? [];
    const to = layers[layer + 1] ?? [];
    for (const a of from) {
      const ranked = [...to].sort((p, q) => Math.abs(p.y - a.y) - Math.abs(q.y - a.y));
      const reach = ranked.slice(0, 2);
      const extra = ranked[2 + Math.floor(random() * Math.max(1, ranked.length - 2))];
      if (extra && random() < 0.42) reach.push(extra);
      for (const b of reach) {
        // Cubic, not a straight line: the horizontal control points make the
        // edges leave and enter each node level, which is what makes a stack
        // of layers read as a network instead of a string figure.
        const dx = (b.x - a.x) * 0.46;
        edges.push({
          key: `${layer}-${a.index}-${b.index}`,
          d: `M ${a.x} ${a.y} C ${a.x + dx} ${a.y}, ${b.x - dx} ${b.y}, ${b.x} ${b.y}`,
        });
      }
    }
  }

  // The edges that carry a travelling activation. A sixth of them, so the
  // field reads as *alive* rather than as busy.
  const signals: Signal[] = [];
  for (const edge of edges) {
    if (signals.length >= 18) break;
    if (random() > 0.17) continue;
    signals.push({ ...edge, duration: 2.6 + random() * 2.8, delay: random() * 6 });
  }

  const nodes = layers.flat().map((node) => ({ ...node, live: random() < 0.3 }));

  return { nodes, edges, signals };
}

const NETWORK = buildNetwork();

/**
 * Neural field.
 *
 * The hero's signature: a feed-forward network drawn behind the fold, with
 * activations travelling left to right along a handful of its edges. It says
 * what the page is about before a word of it is read, which is the one job a
 * hero background has.
 *
 * Every stroke is `--phase-accent` at some strength, so the field re-tints
 * itself across all five time-of-day themes and both light and dark without a
 * single hard-coded colour. The mask does the rest of the work: the graph is
 * densest on the right, around the portrait, and has dissolved to nothing by
 * the time it reaches the headline, so it never competes with type.
 *
 * Pure SVG and CSS - no canvas, no client component, no JavaScript shipped.
 * The whole thing stops under `prefers-reduced-motion: reduce`.
 */
export function NeuralField({ className }: { className?: string }) {
  return (
    <div aria-hidden className={className}>
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        preserveAspectRatio="xMidYMid slice"
        focusable="false"
        className="neural size-full"
      >
        <g className="neural-edges">
          {NETWORK.edges.map((edge) => (
            <path key={edge.key} d={edge.d} />
          ))}
        </g>

        <g className="neural-signals">
          {NETWORK.signals.map((signal) => (
            <path
              key={signal.key}
              d={signal.d}
              /* Normalises every edge to 100 units, so one keyframe sends a
                 dash the full length of a short edge and a long one alike. */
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
          {NETWORK.nodes.map((node) => (
            <circle
              key={`${node.layer}-${node.index}`}
              cx={node.x}
              cy={node.y}
              r={node.live ? 4 : 2.75}
              className={node.live ? "neural-node neural-node-live" : "neural-node"}
              style={{ "--node-delay": `${((node.layer * 3 + node.index) % 9) * 0.42}s` } as CSSProperties}
            />
          ))}
        </g>
      </svg>
    </div>
  );
}
