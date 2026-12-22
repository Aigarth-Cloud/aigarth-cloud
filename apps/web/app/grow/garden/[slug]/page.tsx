"use client";

/**
 * /grow/garden/[slug] — organism detail.
 *
 *   Loads the experiment from localStorage and shows the full
 *   record: visualizer, fitness display, curve, timeline, and
 *   the technical disclosure. Action bar offers Fork + Share +
 *   Try It.
 */

import * as React from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, GitBranch, Play, Share2 } from "lucide-react";
import { Button } from "@aigarth/ui";
import { OrganismVisualizer } from "@/components/grow/OrganismVisualizer";
import { FitnessDisplay } from "@/components/grow/FitnessDisplay";
import { FitnessCurve } from "@/components/grow/FitnessCurve";
import { EvolutionTimeline } from "@/components/grow/EvolutionTimeline";
import { TechnicalDetails } from "@/components/grow/TechnicalDetails";
import { ExecutionBadge } from "@/components/grow/ExecutionBadge";
import { SaveToAigarth } from "@/components/grow/SaveToAigarth";
import { ServerHydration } from "@/components/grow/ServerHydration";
import { getExperiment } from "@/lib/grow/storage";
import { replayTicks } from "@/lib/grow/engine";
import type { ExperimentRecord } from "@/lib/grow/types";

export default function OrganismDetailPage() {
  const params = useParams<{ slug: string }>();
  const [mounted, setMounted] = React.useState(false);
  const [record, setRecord] = React.useState<ExperimentRecord | null>(null);

  React.useEffect(() => {
    setMounted(true);
    const found = getExperiment(params.slug);
    setRecord(found);
  }, [params.slug]);

  if (!mounted) {
    return <div className="grow-pulse text-sm text-grow-fg-dim">Loading…</div>;
  }
  if (!record) {
    return (
      <div className="space-y-4">
        <Link
          href="/grow/garden"
          className="inline-flex items-center gap-1 text-xs text-grow-fg-soft hover:text-grow-fg"
        >
          <ArrowLeft className="h-3 w-3" /> Back to Garden
        </Link>
        <p className="text-sm text-grow-fg-dim">
          That intelligence isn&#39;t in your garden. It might be on someone else&#39;s.
        </p>
        <Link
          href="/grow/explore"
          className="inline-flex items-center gap-1 text-sm font-medium text-grow-bio hover:underline"
        >
          Explore public intelligences →
        </Link>
      </div>
    );
  }

  const ticks = replayTicks(record);
  const previousFitness =
    record.generations.length > 1
      ? record.generations[record.generations.length - 2]!.best_fitness
      : null;

  return (
    <div className="space-y-8">
      <Link
        href="/grow/garden"
        className="inline-flex items-center gap-1 text-xs text-grow-fg-soft hover:text-grow-fg"
      >
        <ArrowLeft className="h-3 w-3" /> Back to Garden
      </Link>

      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-grow-border pb-6">
        <div>
          <div className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-wider text-grow-fg-dim">
            <span>{record.recipeId}</span>
            <span aria-hidden>·</span>
            <ExecutionBadge mode={record.executionMode} />
            <span aria-hidden>·</span>
            <span>{record.status}</span>
          </div>
          <h1 className="mt-2 font-display text-3xl font-medium leading-tight tracking-tight text-grow-fg">
            {record.name}
          </h1>
          {record.description && (
            <p className="mt-2 max-w-2xl text-sm text-grow-fg-soft">{record.description}</p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <SaveToAigarth record={record} compact />
          {record.organismSlug && (
            <Button asChild size="sm" variant="outline" className="gap-1.5">
              <Link href={`/dashboard/garden/organism/${record.organismSlug}`}>
                <ArrowLeft className="h-3.5 w-3.5" /> Open in Dashboard
              </Link>
            </Button>
          )}
          <Button asChild size="sm" variant="outline" className="gap-1.5">
            <Link href={`/grow/run/${record.id}`}>
              <Play className="h-3.5 w-3.5" /> Replay
            </Link>
          </Button>
          <Button asChild size="sm" variant="outline" className="gap-1.5">
            <Link href={`/grow/garden/${record.id}/fork`}>
              <GitBranch className="h-3.5 w-3.5" /> Fork
            </Link>
          </Button>
          <Button asChild size="sm" variant="outline" className="gap-1.5">
            <Link href={`/grow/share/${record.id}`}>
              <Share2 className="h-3.5 w-3.5" /> Share
            </Link>
          </Button>
        </div>
      </header>

      <section className="grid gap-4 lg:grid-cols-[1fr_minmax(0,300px)]">
        <OrganismVisualizer
          hash={record.bestGenomeHash || record.id}
          generation={record.generation}
          fitness={record.bestFitness}
          paused
        />
        <FitnessDisplay fitness={record.bestFitness} previous={previousFitness} />
      </section>

      <FitnessCurve data={record.generations} />

      <section className="grid gap-6 lg:grid-cols-2">
        <div>
          <h3 className="mb-3 text-sm font-medium text-grow-fg">What happened</h3>
          <EvolutionTimeline events={record.activity} />
        </div>
        <div>
          <h3 className="mb-3 text-sm font-medium text-grow-fg">Original prompt</h3>
          <blockquote className="rounded-xl border border-grow-border bg-grow-card p-4 text-sm italic text-grow-fg-soft">
            {record.prompt}
          </blockquote>
        </div>
      </section>

      <TechnicalDetails record={record} />

      <ServerHydration slug={record.organismSlug} />

      <p className="text-[11px] text-grow-fg-dim">
        {ticks.length} generations · {record.mutationsEvaluated.toLocaleString("en-US")} mutations tested · started{" "}
        {new Date(record.createdAt).toLocaleString()}
      </p>
    </div>
  );
}
