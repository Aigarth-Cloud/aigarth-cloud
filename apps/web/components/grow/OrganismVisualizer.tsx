"use client";

/**
 * OrganismVisualizer — the GROW experience's signature visual.
 *
 *   Renders a procedural node-and-edge graph that *evokes* a
 *   computational organism. The pattern is:
 *
 *     - 7 to 24 nodes (depending on generation count)
 *     - nodes pulse gently; brighter when the generation is recent
 *     - edges fade and reconnect between renders to suggest mutation
 *     - the whole canvas is bordered with a "scan line" sweep that
 *       runs once per generation tick
 *
 *   Art-direction note (see ADR 005 §10): this is decoration,
 *   not a literal view of the genome. We use the genome's
 *   `best_genome_hash` as a deterministic seed so the same
 *   organism looks the same on every render. The mandatory
 *   caption beneath the canvas tells the user this is a
 *   procedural visualisation — same contract as
 *   apps/web/components/organism/LiveNeuralField.tsx.
 *
 *   Reduced-motion:
 *     The pulse animation and the scan-line sweep both fall
 *     back to a static border + opacity 0.85 when the OS
 *     preference `prefers-reduced-motion` is set.
 */

import * as React from "react";

interface OrganismVisualizerProps {
  /** The genome hash — used as a deterministic seed. */
  hash: string;
  /** Generation count — controls node count and complexity. */
  generation: number;
  /** Optional fitness value (0..1) — drives node brightness. */
  fitness?: number | null;
  /** Optional caption override. */
  caption?: string;
  /** Height of the canvas. Defaults to 280. */
  height?: number;
  /** Disable animation entirely. */
  paused?: boolean;
}

function hashSlugToSeed(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t = (t ^ (t + Math.imul(t ^ (t >>> 7), t | 61))) >>> 0;
    t = (t ^ (t >>> 14)) >>> 0;
    return t / 4294967296;
  };
}

interface Node {
  x: number;
  y: number;
  r: number;
  hue: number;
}

interface Edge {
  a: number;
  b: number;
  weight: number;
}

function buildGraph(hash: string, generation: number): { nodes: Node[]; edges: Edge[] } {
  const seed = hashSlugToSeed(hash || "grow-default");
  const rng = mulberry32(seed);
  const n = Math.max(6, Math.min(20, 6 + Math.floor(generation / 6)));
  const cx = 50;
  const cy = 50;
  const radius = 38 + (n > 12 ? 4 : 0);
  const nodes: Node[] = [];
  for (let i = 0; i < n; i++) {
    const angle = (i / n) * Math.PI * 2 + rng() * 0.4;
    const radJitter = radius + (rng() - 0.5) * 12;
    nodes.push({
      x: cx + Math.cos(angle) * radJitter,
      y: cy + Math.sin(angle) * radJitter,
      r: 1.4 + rng() * 1.6,
      hue: Math.floor(rng() * 60) - 30, // small hue variation around the bio green
    });
  }
  // Each node connects to 1-3 nearest neighbours. Some edges are
  // "mutations" with negative weight — these render as fainter
  // lines that fade out as the organism stabilises.
  const edges: Edge[] = [];
  for (let i = 0; i < n; i++) {
    const dists: Array<{ j: number; d: number }> = [];
    for (let j = 0; j < n; j++) {
      if (j === i) continue;
      const dx = nodes[i]!.x - nodes[j]!.x;
      const dy = nodes[i]!.y - nodes[j]!.y;
      dists.push({ j, d: dx * dx + dy * dy });
    }
    dists.sort((a, b) => a.d - b.d);
    const k = 1 + Math.floor(rng() * 3);
    for (let m = 0; m < k && m < dists.length; m++) {
      const j = dists[m]!.j;
      if (j <= i) continue;
      edges.push({
        a: i,
        b: j,
        weight: rng() > 0.85 ? -1 : 1,
      });
    }
  }
  return { nodes, edges };
}

export function OrganismVisualizer({
  hash,
  generation,
  fitness,
  caption,
  height = 280,
  paused = false,
}: OrganismVisualizerProps) {
  // Rebuild the graph when the seed changes (different organism).
  const { nodes, edges } = React.useMemo(
    () => buildGraph(hash, generation),
    [hash, generation],
  );

  // Brightness: brighter when fitness is closer to 1.0.
  const brightness = Math.max(0.3, Math.min(1, (fitness ?? 0) * 1.1 + 0.3));

  return (
    <figure className="relative w-full">
      <div
        className="relative w-full overflow-hidden rounded-xl border border-grow-border bg-grow-card"
        style={{ height }}
        role="img"
        aria-label={`Procedural visualisation of an organism at generation ${generation}`}
      >
        {/* Faint radial backdrop that responds to fitness. */}
        <div
          aria-hidden
          className="absolute inset-0"
          style={{
            background: `radial-gradient(circle at 50% 50%,
              hsl(var(--grow-bio) / ${0.10 + brightness * 0.15}) 0%,
              transparent 65%)`,
          }}
        />

        {/* Subtle scan-line sweep (CSS-only, reduced-motion aware). */}
        {!paused && (
          <div
            aria-hidden
            className="grow-sweep absolute inset-y-0 left-0 w-1/3"
            style={{
              background:
                "linear-gradient(90deg, transparent, hsl(var(--grow-luminous) / 0.06), transparent)",
              animation: "grow-sweep 4s linear infinite",
            }}
          />
        )}

        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="xMidYMid meet"
          className="absolute inset-0 h-full w-full"
        >
          <g>
            {edges.map((e, i) => {
              const a = nodes[e.a]!;
              const b = nodes[e.b]!;
              const stroke = e.weight > 0 ? "hsl(var(--grow-bio))" : "hsl(var(--grow-mutation))";
              const op = e.weight > 0 ? 0.45 + brightness * 0.25 : 0.18;
              return (
                <line
                  key={`${e.a}-${e.b}-${i}`}
                  x1={a.x}
                  y1={a.y}
                  x2={b.x}
                  y2={b.y}
                  stroke={stroke}
                  strokeWidth={0.35}
                  strokeOpacity={op}
                />
              );
            })}
            {nodes.map((n, i) => {
              const hueShift = n.hue;
              const fill = `hsl(calc(var(--grow-bio-h, 152) + ${hueShift}) 50% 60%)`;
              return (
                <g key={i}>
                  <circle
                    cx={n.x}
                    cy={n.y}
                    r={n.r + 1.2}
                    fill={fill}
                    opacity={0.18 * brightness}
                  />
                  <circle
                    cx={n.x}
                    cy={n.y}
                    r={n.r}
                    fill={fill}
                    opacity={0.6 + brightness * 0.4}
                    className={paused ? "" : "grow-pulse"}
                    style={{
                      transformOrigin: `${n.x}px ${n.y}px`,
                      animationDelay: `${i * 0.15}s`,
                    }}
                  />
                </g>
              );
            })}
          </g>
        </svg>

        {/* Generation badge in the corner. */}
        <div className="absolute right-3 top-3 rounded-full border border-grow-border bg-grow-substrate/70 px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-grow-fg-soft backdrop-blur">
          Generation {generation}
        </div>
      </div>

      <figcaption className="mt-2 text-[11px] leading-relaxed text-grow-fg-dim">
        {caption ??
          "An art-directed visualisation. The pattern is generated from the organism's genome hash and the current generation. Real per-experience telemetry is in the fitness curve above."}
      </figcaption>
    </figure>
  );
}
