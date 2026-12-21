"use client";

/**
 * /grow/run/[id] — the evolution stage.
 *
 *   The user arrived here from /grow/new with ?prompt=...&recipe=...&name=...
 *   in the URL. We:
 *     1. Decode the params (with safe fallbacks).
 *     2. Start the engine on mount.
 *     3. Stream ticks into local state.
 *     4. Render EvolutionStage live.
 *     5. Persist the final record to localStorage on completion.
 *
 *   If the user arrives *without* params (e.g. via a deep link from
 *   the Garden), we look up the experiment in localStorage and
 *   replay its ticks as a "watch this grow" view — the EvolutionStage
 *   component handles the replay via the same engine call path.
 *
 *   Next.js 14 requires useSearchParams to be inside a Suspense
 *   boundary. We split the page into a thin wrapper and an inner
 *   client component to satisfy that.
 */

import * as React from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Sprout } from "lucide-react";
import { EvolutionStage } from "@/components/grow/EvolutionStage";
import { ExperimentResult } from "@/components/grow/ExperimentResult";
import { TechnicalDetails } from "@/components/grow/TechnicalDetails";
import { FitnessCurve } from "@/components/grow/FitnessCurve";
import { EvolutionTimeline } from "@/components/grow/EvolutionTimeline";
import { SaveToAigarth } from "@/components/grow/SaveToAigarth";
import { startEvolution, replayTicks } from "@/lib/grow/engine";
import { getExperiment, saveExperiment } from "@/lib/grow/storage";
import { logEvent } from "@/lib/grow/observability";
import { readPending, clearPending, type PendingExperiment } from "@/lib/grow/pending";
import type { EvolutionHandle, EvolutionTick, ExperimentRecord } from "@/lib/grow/types";

export default function RunExperimentPage() {
  return (
    <React.Suspense
      fallback={
        <div className="flex items-center gap-2 text-sm text-grow-fg-soft">
          <Sprout className="h-4 w-4 grow-pulse text-grow-bio" />
          Preparing…
        </div>
      }
    >
      <RunExperimentPageInner />
    </React.Suspense>
  );
}

function RunExperimentPageInner() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const id = params.id;

  // Pending config lives in localStorage, not the URL. The URL
  // stays clean (just the experiment id) and referrer / share-link
  // hygiene is preserved.
  const [pending, setPending] = React.useState<PendingExperiment | null>(null);
  const [pendingLoaded, setPendingLoaded] = React.useState(false);
  React.useEffect(() => {
    const p = readPending(id);
    setPending(p);
    setPendingLoaded(true);
  }, [id]);

  const prompt = pending?.prompt ?? "";
  const recipeId = pending?.recipeId ?? "";
  const name = pending?.name ?? "New experiment";

  const [ticks, setTicks] = React.useState<EvolutionTick[]>([]);
  const [record, setRecord] = React.useState<ExperimentRecord | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [done, setDone] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const handleRef = React.useRef<EvolutionHandle | null>(null);
  // The ref is for the cleanup path (cancel on unmount). The state mirror
  // is what the render reads: reading handleRef.current during render is
  // a ref access the React compiler rejects.
  const [handle, setHandle] = React.useState<EvolutionHandle | null>(null);

  // Mount: either run or replay.
  React.useEffect(() => {
    let cancelled = false;
    if (!pendingLoaded) return;
    if (prompt && recipeId) {
      setLoading(true);
      startEvolution({
        prompt,
        recipeId,
        name,
        onTick: (tick) => {
          if (cancelled) return;
          setTicks((prev) => [...prev, tick]);
        },
      })
        .then((handle) => {
          if (cancelled) {
            handle.cancel();
            return;
          }
          handleRef.current = handle;
          setHandle(handle);
          handle.done
            .then((rec) => {
              if (cancelled) return;
              setRecord(rec);
              setDone(true);
              setLoading(false);
              saveExperiment(rec);
              // Clear the pending entry now that the run has
              // produced a persisted ExperimentRecord. The run
              // can be replayed via the ExperimentRecord after
              // this point.
              clearPending(id);
              logEvent("experiment_completed", {
                recipeId: rec.recipeId,
                generation: rec.generation,
                fitness: rec.bestFitness,
              });
            })
            .catch((e: unknown) => {
              if (cancelled) return;
              setError(e instanceof Error ? e.message : "Engine failed");
              setLoading(false);
            });
        })
        .catch((e: unknown) => {
          if (cancelled) return;
          setError(e instanceof Error ? e.message : "Could not start evolution");
          setLoading(false);
        });
    } else {
      const existing = id ? getExperiment(id) : null;
      if (existing) {
        setRecord(existing);
        setTicks(replayTicks(existing));
        setDone(true);
        setLoading(false);
      } else {
        setError("No such experiment. Start a new one from the prompt.");
        setLoading(false);
      }
    }

    return () => {
      cancelled = true;
      handleRef.current?.cancel();
    };
  }, [id, prompt, recipeId, name, pendingLoaded]);

  const onStartOver = () => router.push("/grow/new");

  if (error) {
    return (
      <div className="space-y-4">
        <Link
          href="/grow"
          className="inline-flex items-center gap-1 text-xs text-grow-fg-soft hover:text-grow-fg"
        >
          <ArrowLeft className="h-3 w-3" /> Back to Grow home
        </Link>
        <div className="rounded-xl border border-grow-mutation/40 bg-grow-mutation/10 p-6 text-sm text-grow-mutation">
          {error}
        </div>
        <Link
          href="/grow/new"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-grow-bio hover:underline"
        >
          <Sprout className="h-4 w-4" /> Start a new experiment
        </Link>
      </div>
    );
  }

  // Final result.
  if (done && record && ticks.length > 0 && ticks[ticks.length - 1]!.done) {
    return (
      <div className="space-y-10">
        <Link
          href="/grow/garden"
          className="inline-flex items-center gap-1 text-xs text-grow-fg-soft hover:text-grow-fg"
        >
          <ArrowLeft className="h-3 w-3" /> Back to Garden
        </Link>

        <ExperimentResult record={record} />

        <div className="mx-auto max-w-2xl">
          <SaveToAigarth record={record} />
        </div>

        <div id="technical" className="mx-auto max-w-3xl">
          <TechnicalDetails record={record} />
        </div>

        <EvolutionReplay record={record} ticks={ticks} />
      </div>
    );
  }

  // Live evolution.
  const currentFitness = ticks.length > 0 ? ticks[ticks.length - 1]!.bestFitness : 0;
  const activity = record?.activity ?? ticks.map((t) => ({
    generation: t.generation,
    kind: "started" as const,
    message: `Generation ${t.generation} evaluated`,
  }));

  return (
    <div className="space-y-6">
      <Link
        href="/grow/new"
        className="inline-flex items-center gap-1 text-xs text-grow-fg-soft hover:text-grow-fg"
      >
        <ArrowLeft className="h-3 w-3" /> Back
      </Link>
      <EvolutionStage
        handle={handle}
        ticks={ticks}
        currentFitness={currentFitness}
        activity={activity}
        loading={loading}
        done={done}
        record={record}
        onStartOver={onStartOver}
      />
    </div>
  );
}

function EvolutionReplay({
  record,
  ticks,
}: {
  record: ExperimentRecord;
  ticks: ReadonlyArray<EvolutionTick>;
}) {
  return (
    <section className="mx-auto max-w-4xl space-y-6">
      <h2 className="font-display text-lg font-medium text-grow-fg">
        The full evolution
      </h2>
      <FitnessCurve
        data={ticks.map((t) => ({
          generation: t.generation,
          best_fitness: t.bestFitness,
          mean_fitness: t.meanFitness,
        }))}
      />
      <EvolutionTimeline events={record.activity} />
    </section>
  );
}
