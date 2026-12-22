"use client";

/**
 * FitnessDisplay — large fitness readout.
 *
 *   Renders the current best fitness value as a big number, an
 *   animated arc, and the per-generation delta. When fitness
 *   improves the value briefly glows; the animation respects
 *   prefers-reduced-motion.
 */

import * as React from "react";

interface FitnessDisplayProps {
  /** Current best fitness (0..1). */
  fitness: number;
  /** Previous generation's best fitness. */
  previous?: number | null;
  /** Optional label override. */
  label?: string;
}

export function FitnessDisplay({ fitness, previous, label = "Fitness" }: FitnessDisplayProps) {
  const pct = Math.max(0, Math.min(1, fitness)) * 100;
  const delta = previous != null ? fitness - previous : 0;
  const deltaPct = delta * 100;

  const improved = delta > 0.001;
  const [pulseKey, setPulseKey] = React.useState(0);
  React.useEffect(() => {
    if (improved) setPulseKey((k) => k + 1);
  }, [improved, fitness]);

  return (
    <div className="relative overflow-hidden rounded-xl border border-grow-border bg-grow-card p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="text-[10px] font-medium uppercase tracking-wider text-grow-fg-dim">
            {label}
          </div>
          <div
            key={pulseKey}
            className="mt-2 font-display text-5xl font-medium leading-none tracking-tight text-grow-fg"
            style={
              improved
                ? { animation: "grow-pulse 0.8s ease-out 1" }
                : undefined
            }
          >
            {pct.toFixed(1)}
            <span className="ml-1 text-2xl text-grow-fg-dim">%</span>
          </div>
          <div className="mt-2 flex items-center gap-2 font-mono text-xs text-grow-fg-soft">
            {previous != null && (
              <span
                className={
                  improved
                    ? "text-grow-bio"
                    : delta < -0.001
                      ? "text-grow-mutation"
                      : "text-grow-fg-dim"
                }
              >
                {improved ? "▲" : delta < -0.001 ? "▼" : "·"}{" "}
                {Math.abs(deltaPct).toFixed(1)}%
              </span>
            )}
            <span className="text-grow-fg-dim">· accuracy on the test set</span>
          </div>
        </div>

        <FitnessArc value={fitness} />
      </div>

      <div className="mt-4 h-1 w-full overflow-hidden rounded-full bg-grow-border">
        <div
          className="h-full rounded-full bg-grow-bio transition-[width] duration-700"
          style={{ width: `${pct}%` }}
          aria-hidden
        />
      </div>
    </div>
  );
}

function FitnessArc({ value }: { value: number }) {
  const r = 28;
  const c = 2 * Math.PI * r;
  const dash = c * Math.max(0, Math.min(1, value));
  return (
    <svg width="80" height="80" viewBox="0 0 80 80" aria-hidden>
      <circle
        cx="40"
        cy="40"
        r={r}
        fill="none"
        stroke="hsl(var(--grow-border))"
        strokeWidth="6"
      />
      <circle
        cx="40"
        cy="40"
        r={r}
        fill="none"
        stroke="hsl(var(--grow-bio))"
        strokeWidth="6"
        strokeLinecap="round"
        strokeDasharray={`${dash} ${c}`}
        transform="rotate(-90 40 40)"
        style={{ transition: "stroke-dasharray 0.7s ease-out" }}
      />
    </svg>
  );
}
