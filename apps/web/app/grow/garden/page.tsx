"use client";

/**
 * /grow/garden — your garden.
 *
 *   The list view of everything you've grown. Reads from
 *   localStorage (lib/grow/storage.ts). Each card links to the
 *   organism detail page.
 *
 *   Note: this is *not* the operator dashboard Garden
 *   (/dashboard/garden). They serve different mental models.
 *   The operator dashboard Garden surfaces ANNs, tissues, and
 *   marketplace revenue. This Garden surfaces the things you've
 *   grown.
 */

import * as React from "react";
import Link from "next/link";
import { Sprout, ArrowRight } from "lucide-react";
import { OrganismCard } from "@/components/grow/OrganismCard";
import { listExperiments, toGardenSummary } from "@/lib/grow/storage";

export default function GardenPage() {
  const [mounted, setMounted] = React.useState(false);
  const items = React.useMemo(() => {
    if (typeof window === "undefined") return [];
    return listExperiments().map(toGardenSummary);
  }, []);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return <div className="grow-pulse text-sm text-grow-fg-dim">Loading your garden…</div>;
  }

  if (items.length === 0) {
    return (
      <div className="space-y-6">
        <header className="space-y-2">
          <h1 className="font-display text-3xl font-medium tracking-tight text-grow-fg">
            Your Garden
          </h1>
          <p className="text-sm text-grow-fg-soft">
            The intelligences you&#39;ve grown. They live here until you delete them.
          </p>
        </header>

        <div className="rounded-xl border border-dashed border-grow-border bg-grow-card/40 p-10 text-center">
          <Sprout className="mx-auto h-7 w-7 text-grow-bio" />
          <h2 className="mt-4 font-display text-lg font-medium text-grow-fg">
            Nothing growing here yet
          </h2>
          <p className="mx-auto mt-2 max-w-sm text-sm text-grow-fg-soft">
            Start with one prompt. We&#39;ll design a small experiment, evolve an
            organism, and bring it back here.
          </p>
          <Link
            href="/grow/new"
            className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-grow-bio hover:underline"
          >
            Start Growing <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <header className="flex items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-medium tracking-tight text-grow-fg">
            Your Garden
          </h1>
          <p className="text-sm text-grow-fg-soft">
            {items.length} {items.length === 1 ? "intelligence" : "intelligences"} you&#39;ve grown.
          </p>
        </div>
        <Link
          href="/grow/new"
          className="inline-flex items-center gap-1.5 rounded-lg border border-grow-border bg-grow-card px-3 py-1.5 text-sm font-medium text-grow-fg hover:border-grow-bio/40"
        >
          <Sprout className="h-3.5 w-3.5 text-grow-bio" /> Grow another
        </Link>
      </header>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((o) => (
          <OrganismCard key={o.id} organism={o} />
        ))}
      </div>
    </div>
  );
}
