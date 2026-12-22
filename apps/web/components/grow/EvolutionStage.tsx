"use client";

/**
 * EvolutionStage — the live, real-time evolution view.
 *
 *   The visual centerpiece of the GROW experience. While the
 *   engine runs, this component:
 *
 *     1. Renders a per-tick counter (generation, best fitness, mean)
 *     2. Streams the fitness curve in real time
 *     3. Streams the activity timeline (mutations, improvements, etc.)
 *     4. Re-renders the OrganismVisualizer with the latest genome hash
 *     5. Streams "preparing…" / "running" / "converging" status badges
 *
 *   The component is fully controlled by the caller: it takes an
 *   `EvolutionHandle` and a stream of `EvolutionTick`s. It does
 *   not own the engine — the engine lives in lib/grow/engine.ts.
 *
 *   Reduced-motion:
 *     The component itself is layout-stable; only the visualizer's
 *     pulse/sweep are animated, and those fall back to a static
 *     state under prefers-reduced-motion (see OrganismVisualizer).
 */

import * as React from "react";
import { Activity, Loader2, Pause, Play, RotateCcw } from "lucide-react";
import { Button } from "@aigarth/ui";
import type {
  EvolutionHandle,
  EvolutionTick,
  ExperimentRecord,
} from "@/lib/grow/types";
import { OrganismVisualizer } from "./OrganismVisualizer";
import { FitnessDisplay } from "./FitnessDisplay";
import { FitnessCurve } from "./FitnessCurve";
import { EvolutionTimeline } from "./EvolutionTimeline";
import { ExecutionBadge } from "./ExecutionBadge";

interface EvolutionStageProps {
  handle: EvolutionHandle | null;
  /** All ticks streamed so far. */
  ticks: ReadonlyArray<EvolutionTick>;
  /** Current best fitness (computed by parent from ticks). */
  currentFitness: number;
  /** Activity events derived from the ticks. */
  activity: ReadonlyArray<ExperimentRecord["activity"][number]>;
  /** Loading state — true while the engine is preparing. */
  loading: boolean;
  /** Whether the run has terminated. */
  done: boolean;
  /** The full record when done. */
  record: ExperimentRecord | null;
  /** Optional: a callback the user wires to start over. */
  onStartOver?: () => void;
}

export function EvolutionStage({
  handle,
  ticks,
  currentFitness,
  activity,
  loading,
  done,
  record,
  onStartOver,
}: EvolutionStageProps) {
  const previousFitness =
    ticks.length >= 2 ? ticks[ticks.length - 2]!.bestFitness : null;
  const finalGen = record?.generation ?? ticks[ticks.length - 1]?.finalGeneration ?? 0;
  const latestHash = record?.bestGenomeHash ?? ticks[ticks.length - 1]?.bestGenomeHash ?? "growing";

  return (
    <section className="space-y-5">
      {/* Status row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <ExecutionBadge mode={record?.executionMode ?? "simulation"} />
          <StatusBadge loading={loading} done={done} cancelled={handle == null && !loading && !done} />
        </div>
        {handle && !done && (
          <Button
            size="sm"
            variant="outline"
            onClick={() => handle.cancel()}
            className="gap-1.5"
          >
            <Pause className="h-3.5 w-3.5" /> Stop
          </Button>
        )}
        {done && onStartOver && (
          <Button size="sm" variant="outline" onClick={onStartOver} className="gap-1.5">
            <RotateCcw className="h-3.5 w-3.5" /> Grow another
          </Button>
        )}
      </div>

      {/* Visualizer + headline metrics */}
      <div className="grid gap-4 lg:grid-cols-[1fr_minmax(0,300px)]">
        <OrganismVisualizer
          hash={latestHash}
          generation={record?.generation ?? ticks[ticks.length - 1]?.generation ?? 0}
          fitness={currentFitness}
          paused={done || loading === false && ticks.length === 0}
        />

        <div className="space-y-4">
          <GenerationCounter
            generation={record?.generation ?? ticks[ticks.length - 1]?.generation ?? 0}
            total={record?.generations.length ?? ticks.length}
            finalGen={finalGen}
            done={done}
          />
          <FitnessDisplay fitness={currentFitness} previous={previousFitness} />
        </div>
      </div>

      {/* Curve */}
      <FitnessCurve
        data={ticks.map((t) => ({
          generation: t.generation,
          best_fitness: t.bestFitness,
          mean_fitness: t.meanFitness,
        }))}
      />

      {/* Activity */}
      <div>
        <h3 className="mb-3 flex items-center gap-2 text-sm font-medium text-grow-fg">
          <Activity className="h-4 w-4 text-grow-luminous" />
          What&#39;s happening
        </h3>
        <EvolutionTimeline events={activity} />
      </div>
    </section>
  );
}

function StatusBadge({
  loading,
  done,
  cancelled,
}: {
  loading: boolean;
  done: boolean;
  cancelled: boolean;
}) {
  if (loading) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-grow-luminous/40 bg-grow-luminous/10 px-2.5 py-1 text-[10px] font-mono uppercase tracking-wider text-grow-luminous">
        <Loader2 className="h-3 w-3 animate-spin" /> Preparing
      </span>
    );
  }
  if (done) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-grow-bio/40 bg-grow-bio/10 px-2.5 py-1 text-[10px] font-mono uppercase tracking-wider text-grow-bio">
        <Play className="h-3 w-3" /> Complete
      </span>
    );
  }
  if (cancelled) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-grow-mutation/40 bg-grow-mutation/10 px-2.5 py-1 text-[10px] font-mono uppercase tracking-wider text-grow-mutation">
        Stopped
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-grow-bio/40 bg-grow-bio/10 px-2.5 py-1 text-[10px] font-mono uppercase tracking-wider text-grow-bio grow-pulse">
      <Play className="h-3 w-3" /> Evolving
    </span>
  );
}

function GenerationCounter({
  generation,
  total,
  finalGen,
  done,
}: {
  generation: number;
  total: number;
  finalGen: number;
  done: boolean;
}) {
  const pct = finalGen > 0 ? Math.min(100, (generation / finalGen) * 100) : 0;
  return (
    <div className="overflow-hidden rounded-xl border border-grow-border bg-grow-card p-6">
      <div className="text-[10px] font-medium uppercase tracking-wider text-grow-fg-dim">
        Generation
      </div>
      <div className="mt-2 flex items-baseline gap-2 font-display text-5xl font-medium leading-none tracking-tight text-grow-fg">
        <span>{generation.toString().padStart(3, "0")}</span>
        {finalGen > 0 && !done && (
          <span className="text-2xl text-grow-fg-dim">/ {finalGen}</span>
        )}
      </div>
      <div className="mt-3 h-1 w-full overflow-hidden rounded-full bg-grow-border">
        <div
          className="h-full rounded-full bg-grow-luminous transition-[width] duration-500"
          style={{ width: `${pct}%` }}
          aria-hidden
        />
      </div>
      <div className="mt-2 font-mono text-[11px] text-grow-fg-dim">
        {done ? `${total} generations archived` : `${total} generations observed`}
      </div>
    </div>
  );
}
