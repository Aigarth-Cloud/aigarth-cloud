"use client";

/**
 * /grow/share/[slug] — the public share page.
 *
 *   Anyone with the link can view the result. No login required,
 *   but the public view hides the seed and the "fork" CTA is
 *   the only way to take the intelligence further.
 *
 *   For sample intelligences (id starting with "sample-"), we
 *   fall back to the in-memory records from /grow/explore. For
 *   real local experiments, we read from localStorage.
 */

import * as React from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Copy, Check, GitBranch, Share2 } from "lucide-react";
import { Button } from "@aigarth/ui";
import { ExperimentResult } from "@/components/grow/ExperimentResult";
import { TechnicalDetails } from "@/components/grow/TechnicalDetails";
import { OrganismVisualizer } from "@/components/grow/OrganismVisualizer";
import { ExecutionBadge } from "@/components/grow/ExecutionBadge";
import { FitnessCurve } from "@/components/grow/FitnessCurve";
import { EvolutionTimeline } from "@/components/grow/EvolutionTimeline";
import { getExperiment } from "@/lib/grow/storage";
import { logEvent } from "@/lib/grow/observability";
import type { ExperimentRecord } from "@/lib/grow/types";

export default function SharePage() {
  const params = useParams<{ slug: string }>();
  const [mounted, setMounted] = React.useState(false);
  const [record, setRecord] = React.useState<ExperimentRecord | null>(null);
  const [copied, setCopied] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
    const found = getExperiment(params.slug);
    setRecord(found);
  }, [params.slug]);

  const onCopy = async () => {
    if (typeof navigator === "undefined") return;
    const url = window.location.href;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      logEvent("share_link_copied", { id: params.slug });
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard blocked */
    }
  };

  if (!mounted) {
    return <div className="grow-pulse text-sm text-grow-fg-dim">Loading…</div>;
  }

  if (!record) {
    return (
      <div className="space-y-4">
        <Link
          href="/grow"
          className="inline-flex items-center gap-1 text-xs text-grow-fg-soft hover:text-grow-fg"
        >
          <ArrowLeft className="h-3 w-3" /> Back to Grow home
        </Link>
        <p className="text-sm text-grow-fg-dim">
          That share link doesn&#39;t resolve to an intelligence in this browser. The
          intelligence might be on someone else&#39;s device.
        </p>
      </div>
    );
  }

  const accuracy = (record.bestFitness * 100).toFixed(1);

  return (
    <div className="space-y-10">
      <Link
        href="/grow"
        className="inline-flex items-center gap-1 text-xs text-grow-fg-soft hover:text-grow-fg"
      >
        <ArrowLeft className="h-3 w-3" /> Back to Grow home
      </Link>

      <header className="space-y-3 text-center">
        <span className="inline-flex items-center gap-2 rounded-full border border-grow-border bg-grow-card px-3 py-1 text-[10px] font-mono uppercase tracking-wider text-grow-fg-soft">
          <span>Aigarth</span>
          <span aria-hidden>·</span>
          <ExecutionBadge mode={record.executionMode} />
        </span>
        <h1 className="font-display text-4xl font-medium leading-tight tracking-tight text-grow-fg sm:text-5xl">
          {record.name}
        </h1>
        <p className="mx-auto max-w-xl text-base text-grow-fg-soft">
          Reached <span className="font-mono text-grow-bio">{accuracy}%</span>{" "}
          across {record.generation} generations and{" "}
          {record.mutationsEvaluated.toLocaleString("en-US")} mutations tested.
        </p>
      </header>

      <ExperimentResult record={record} publicMode />

      <section className="mx-auto grid max-w-4xl gap-6 rounded-xl border border-grow-border bg-grow-card p-6 sm:grid-cols-2">
        <div>
          <h3 className="mb-2 text-[10px] font-medium uppercase tracking-wider text-grow-fg-dim">
            Original prompt
          </h3>
          <blockquote className="text-sm italic text-grow-fg-soft">
            &quot;{record.prompt}&quot;
          </blockquote>
        </div>
        <div>
          <h3 className="mb-2 text-[10px] font-medium uppercase tracking-wider text-grow-fg-dim">
            Visual snapshot
          </h3>
          <OrganismVisualizer
            hash={record.bestGenomeHash || record.id}
            generation={record.generation}
            fitness={record.bestFitness}
            paused
            height={180}
          />
        </div>
      </section>

      <section className="mx-auto max-w-4xl space-y-6">
        <FitnessCurve data={record.generations} />
        <EvolutionTimeline events={record.activity} />
      </section>

      <div className="mx-auto max-w-3xl">
        <TechnicalDetails record={record} hideSeed />
      </div>

      <div className="mx-auto flex max-w-2xl flex-col items-center justify-center gap-3 border-t border-grow-border pt-6 sm:flex-row">
        <Button asChild size="lg" className="w-full gap-2 sm:w-auto">
          <Link href={`/grow/run/${record.id}`}>
            <GitBranch className="h-4 w-4" />
            Fork this intelligence
          </Link>
        </Button>
        <Button size="lg" variant="outline" onClick={onCopy} className="w-full gap-2 sm:w-auto">
          {copied ? (
            <>
              <Check className="h-4 w-4 text-grow-bio" />
              Link copied
            </>
          ) : (
            <>
              <Copy className="h-4 w-4" />
              Copy link
            </>
          )}
        </Button>
        <Button asChild size="lg" variant="ghost" className="w-full gap-2 sm:w-auto">
          <Link href="/grow">
            <Share2 className="h-4 w-4" />
            Grow your own
          </Link>
        </Button>
      </div>

      <p className="text-center text-[11px] text-grow-fg-dim">
        Public link · no login required · seed is hidden to keep the experiment reproducible by its owner.
      </p>
    </div>
  );
}
