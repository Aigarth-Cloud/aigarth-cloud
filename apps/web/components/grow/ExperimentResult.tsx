"use client";

/**
 * ExperimentResult — the final-result screen.
 *
 *   Shown after an experiment completes. The headline copy is
 *   deliberately restrained: "It grew." is the only claim we make.
 *   Below the headline are the headline numbers, then the action
 *   bar (try it, evolve further, fork, share, see how it worked).
 *
 *   The component is also reused on the public share page (with
 *   the action bar trimmed).
 */

import * as React from "react";
import Link from "next/link";
import { ArrowRight, GitBranch, Play, Share2, Sparkles, Sprout } from "lucide-react";
import { Button } from "@aigarth/ui";
import type { ExperimentRecord } from "@/lib/grow/types";
import { OrganismVisualizer } from "./OrganismVisualizer";
import { ExecutionBadge } from "./ExecutionBadge";

interface ExperimentResultProps {
  record: ExperimentRecord;
  /** Show the action bar (try/fork/share). */
  showActions?: boolean;
  /** Public share mode hides the seed and the "see how it worked" link. */
  publicMode?: boolean;
}

export function ExperimentResult({
  record,
  showActions = true,
  publicMode = false,
}: ExperimentResultProps) {
  const accuracy = (record.bestFitness * 100).toFixed(1);

  return (
    <section className="space-y-8">
      <header className="space-y-3 text-center">
        <span aria-hidden className="inline-block text-grow-luminous">
          <Sparkles className="mx-auto h-6 w-6" />
        </span>
        <h1 className="font-display text-4xl font-medium leading-tight tracking-tight text-grow-fg sm:text-5xl">
          It grew.
        </h1>
        <p className="mx-auto max-w-xl text-base text-grow-fg-soft">
          <span className="font-medium text-grow-fg">{record.name}</span> reached{" "}
          <span className="font-mono text-grow-bio">{accuracy}%</span> accuracy across{" "}
          <span className="font-mono">{record.generation}</span> generations.
        </p>
      </header>

      <div className="mx-auto max-w-2xl">
        <OrganismVisualizer
          hash={record.bestGenomeHash || record.id}
          generation={record.generation}
          fitness={record.bestFitness}
          paused
        />
      </div>

      <dl className="mx-auto grid max-w-3xl gap-4 rounded-xl border border-grow-border bg-grow-card p-6 sm:grid-cols-4">
        <Stat label="Generation" value={String(record.generation)} />
        <Stat label="Fitness" value={`${accuracy}%`} accent />
        <Stat label="Mutations tested" value={record.mutationsEvaluated.toLocaleString("en-US")} />
        <Stat
          label="Mode"
          value={<ExecutionBadge mode={record.executionMode} />}
          isComponent
        />
      </dl>

      {showActions && (
        <div className="mx-auto flex max-w-2xl flex-col items-center justify-center gap-3 sm:flex-row">
          <Button asChild size="lg" className="w-full gap-2 sm:w-auto">
            <Link href={`/grow/run/${record.id}`}>
              <Play className="h-4 w-4" />
              Try it
            </Link>
          </Button>
          <Button asChild size="lg" variant="outline" className="w-full gap-2 sm:w-auto">
            <Link href={`/grow/new?from=${record.id}`}>
              <Sprout className="h-4 w-4" />
              Evolve further
            </Link>
          </Button>
          {!publicMode && (
            <Button asChild size="lg" variant="outline" className="w-full gap-2 sm:w-auto">
              <Link href={`/grow/garden/${record.id}/fork`}>
                <GitBranch className="h-4 w-4" />
                Fork
              </Link>
            </Button>
          )}
          {!publicMode && (
            <Button asChild size="lg" variant="outline" className="w-full gap-2 sm:w-auto">
              <Link href={`/grow/share/${record.id}`}>
                <Share2 className="h-4 w-4" />
                Share
              </Link>
            </Button>
          )}
        </div>
      )}

      {!publicMode && (
        <p className="text-center text-[11px] text-grow-fg-dim">
          <Link
            href={`/grow/run/${record.id}#technical`}
            className="inline-flex items-center gap-1 text-grow-bio hover:underline"
          >
            See how it worked <ArrowRight className="h-3 w-3" />
          </Link>
        </p>
      )}
    </section>
  );
}

function Stat({
  label,
  value,
  accent,
  isComponent,
}: {
  label: string;
  value: React.ReactNode;
  accent?: boolean;
  isComponent?: boolean;
}) {
  return (
    <div>
      <dt className="text-[10px] font-medium uppercase tracking-wider text-grow-fg-dim">
        {label}
      </dt>
      <dd
        className={`mt-1 ${isComponent ? "" : "font-display text-2xl font-medium "} ${
          accent ? "text-grow-bio" : "text-grow-fg"
        }`}
      >
        {value}
      </dd>
    </div>
  );
}
