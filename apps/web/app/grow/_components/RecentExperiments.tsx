"use client";

/**
 * RecentExperiments — the home-page recent strip.
 *
 *   Reads the last 3 experiments from localStorage. If none,
 *   shows a friendly empty state. If some, shows 3 cards.
 *
 *   The component renders only on the client (it touches
 *   localStorage). The home page itself is a server component.
 */

import * as React from "react";
import Link from "next/link";
import { ArrowRight, Sprout } from "lucide-react";
import { OrganismCard } from "@/components/grow/OrganismCard";
import { listExperiments, toGardenSummary } from "@/lib/grow/storage";

export function RecentExperiments() {
  const [mounted, setMounted] = React.useState(false);
  const [recent, setRecent] = React.useState(() => {
    if (typeof window === "undefined") return [];
    return listExperiments().slice(0, 3).map(toGardenSummary);
  });

  React.useEffect(() => {
    setRecent(listExperiments().slice(0, 3).map(toGardenSummary));
    setMounted(true);
  }, []);

  if (!mounted) return null;

  if (recent.length === 0) {
    return (
      <section className="rounded-xl border border-dashed border-grow-border bg-grow-card/40 p-8 text-center">
        <Sprout className="mx-auto h-6 w-6 text-grow-bio" />
        <h2 className="mt-3 font-display text-lg font-medium text-grow-fg">
          Nothing growing yet
        </h2>
        <p className="mt-1 text-sm text-grow-fg-soft">
          Start with one prompt. We&#39;ll handle the experiment.
        </p>
        <Link
          href="/grow/new"
          className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-grow-bio hover:underline"
        >
          Start Growing
          <ArrowRight className="h-4 w-4" />
        </Link>
      </section>
    );
  }

  return (
    <section>
      <header className="mb-4 flex items-end justify-between">
        <div>
          <h2 className="font-display text-lg font-medium text-grow-fg">
            Recent experiments
          </h2>
          <p className="text-xs text-grow-fg-dim">
            The last few things you grew. Pick up where you left off.
          </p>
        </div>
        <Link
          href="/grow/experiments"
          className="inline-flex items-center gap-1 text-xs text-grow-bio hover:underline"
        >
          All experiments
          <ArrowRight className="h-3 w-3" />
        </Link>
      </header>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {recent.map((o) => (
          <OrganismCard key={o.id} organism={o} />
        ))}
      </div>
    </section>
  );
}
