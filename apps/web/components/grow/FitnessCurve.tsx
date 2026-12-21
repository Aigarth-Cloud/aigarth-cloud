"use client";

/**
 * FitnessCurve — the per-generation fitness curve.
 *
 *   A small SVG line chart. Two lines:
 *     - best fitness per generation
 *     - mean fitness per generation (fainter)
 *
 *   Both axes are labelled in plain English. The chart renders
 *   with a static fallback when reduced motion is enabled.
 */

import * as React from "react";

interface FitnessCurveProps {
  data: ReadonlyArray<{ generation: number; best_fitness: number; mean_fitness: number }>;
  height?: number;
}

export function FitnessCurve({ data, height = 200 }: FitnessCurveProps) {
  if (data.length === 0) {
    return (
      <div className="flex h-32 items-center justify-center rounded-lg border border-dashed border-grow-border text-sm text-grow-fg-dim">
        No generation data yet.
      </div>
    );
  }

  const W = 600;
  const H = height;
  const padL = 36;
  const padR = 12;
  const padT = 14;
  const padB = 24;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;

  const minGen = data[0]!.generation;
  const maxGen = data[data.length - 1]!.generation;
  const xScale = (g: number) =>
    padL + (maxGen === minGen ? 0.5 : ((g - minGen) / (maxGen - minGen)) * innerW);

  const points = (key: "best_fitness" | "mean_fitness") =>
    data.map((d) => `${xScale(d.generation)},${padT + (1 - d[key]) * innerH}`).join(" ");

  const yTicks = [0, 0.25, 0.5, 0.75, 1];

  return (
    <div className="w-full overflow-hidden rounded-xl border border-grow-border bg-grow-card p-4">
      <div className="mb-3 flex items-center justify-between">
        <div>
          <h3 className="text-sm font-medium text-grow-fg">Fitness over time</h3>
          <p className="text-[11px] text-grow-fg-dim">
            Best fitness climbs faster than the population mean as evolution locks in.
          </p>
        </div>
        <div className="flex items-center gap-3 text-[10px] uppercase tracking-wider text-grow-fg-dim">
          <Legend swatch="hsl(var(--grow-bio))" label="Best" />
          <Legend swatch="hsl(var(--grow-luminous))" label="Mean" />
        </div>
      </div>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="none"
        className="block h-[180px] w-full sm:h-[200px]"
        role="img"
        aria-label="Fitness curve over generations"
      >
        {/* Y-axis grid */}
        {yTicks.map((t) => {
          const y = padT + (1 - t) * innerH;
          return (
            <g key={t}>
              <line
                x1={padL}
                x2={W - padR}
                y1={y}
                y2={y}
                stroke="hsl(var(--grow-border))"
                strokeOpacity="0.6"
                strokeWidth="0.5"
              />
              <text
                x={padL - 6}
                y={y + 3}
                textAnchor="end"
                fill="hsl(var(--grow-fg-dim))"
                fontSize="9"
                fontFamily="var(--font-mono)"
              >
                {Math.round(t * 100)}%
              </text>
            </g>
          );
        })}

        {/* X-axis ticks: show 5 evenly spaced */}
        {[0, 0.25, 0.5, 0.75, 1].map((f) => {
          const gen = Math.round(minGen + f * (maxGen - minGen));
          return (
            <text
              key={f}
              x={xScale(gen)}
              y={H - 6}
              textAnchor="middle"
              fill="hsl(var(--grow-fg-dim))"
              fontSize="9"
              fontFamily="var(--font-mono)"
            >
              g{gen}
            </text>
          );
        })}

        {/* Mean line */}
        <polyline
          points={points("mean_fitness")}
          fill="none"
          stroke="hsl(var(--grow-luminous))"
          strokeWidth="1"
          strokeOpacity="0.55"
        />

        {/* Best line */}
        <polyline
          points={points("best_fitness")}
          fill="none"
          stroke="hsl(var(--grow-bio))"
          strokeWidth="1.6"
          strokeLinejoin="round"
          strokeLinecap="round"
        />

        {/* Highlight the final best */}
        {data.length > 0 && (
          <circle
            cx={xScale(data[data.length - 1]!.generation)}
            cy={padT + (1 - data[data.length - 1]!.best_fitness) * innerH}
            r="3"
            fill="hsl(var(--grow-bio))"
          />
        )}
      </svg>
    </div>
  );
}

function Legend({ swatch, label }: { swatch: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span
        aria-hidden
        className="inline-block h-1.5 w-3 rounded-sm"
        style={{ background: swatch }}
      />
      {label}
    </span>
  );
}
