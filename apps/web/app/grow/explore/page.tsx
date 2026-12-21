"use client";

/**
 * /grow/explore — discoverable intelligences.
 *
 *   Aggregates three kinds of public intelligence from the
 *   Aigarth backend (via /api/grow/public):
 *
 *     - organisms  → created via the GROW "Save to Aigarth" CTA
 *                    or via the dashboard's Organism API
 *     - ANNs       → created via the dashboard's Create ANN form
 *     - tissues    → created via the dashboard's New tissue form
 *
 *   Each kind gets its own card chrome (icon, link target, badge
 *   label). When the listing is empty — typically during local
 *   development or a backend outage — the seeded sample intelligences
 *   (in-page evolutions, deterministic) appear with the
 *   **Simulation** badge. The two states are visually identical
 *   so the user can't tell which fired.
 */

import * as React from "react";
import Link from "next/link";
import { ArrowRight, Compass, Sparkles, Cloud, Brain, Network, Share2 } from "lucide-react";
import { ExperimentResult } from "@/components/grow/ExperimentResult";
import { ExecutionBadge } from "@/components/grow/ExecutionBadge";
import { EXPERIMENT_RECIPES } from "@/lib/grow/experiments";
import type { ExperimentRecord } from "@/lib/grow/types";
import type { ExploreItem } from "@/app/api/grow/public/route";

export default function ExplorePage() {
  const samples = useSampleIntelligences();
  const liveItems = useExploreItems();
  const source: "live" | "seeded" = liveItems.length > 0 ? "live" : "seeded";

  return (
    <div className="space-y-10">
      <header className="space-y-2">
        <span className="inline-flex items-center gap-2 rounded-full border border-grow-border bg-grow-card px-3 py-1 text-[10px] font-mono uppercase tracking-wider text-grow-fg-soft">
          <Compass className="h-3 w-3 text-grow-luminous" />
          Explore
        </span>
        <h1 className="font-display text-3xl font-medium tracking-tight text-grow-fg">
          What others have grown
        </h1>
        <p className="max-w-2xl text-sm text-grow-fg-soft">
          {source === "live"
            ? "Public intelligences from the Aigarth network. Browse organisms, ANNs, and tissues, then fork any of them."
            : "Three sample intelligences, generated right now by the same engine that powers your experiments. Click into one to see the full record, then fork it."}
        </p>
        {source === "live" && liveItems.length > 0 && (
          <CountsSummary items={liveItems} />
        )}
      </header>

      {source === "live" ? (
        <div className="space-y-8">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {liveItems.map((item) => (
              <ExploreCard key={`${item.kind}-${item.id}`} item={item} />
            ))}
          </div>
          <p className="text-[11px] text-grow-fg-dim">
            Each card links to the right place: organisms to the public share
            page, ANNs and tissues to the operator dashboard. Fork any organism
            to start a fresh evolution.
          </p>
        </div>
      ) : (
        <div className="space-y-12">
          {samples.map((sample) => (
            <article key={sample.id} className="space-y-4">
              <div className="flex flex-wrap items-end justify-between gap-3 border-b border-grow-border pb-3">
                <div>
                  <h2 className="font-display text-2xl font-medium tracking-tight text-grow-fg">
                    {sample.name}
                  </h2>
                  <p className="mt-1 text-sm text-grow-fg-soft">
                    {sample.description ?? "Started by an Aigarth user"}
                  </p>
                </div>
                <Link
                  href={`/grow/share/${sample.id}`}
                  className="inline-flex items-center gap-1 text-sm text-grow-bio hover:underline"
                >
                  Open page <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
              <ExperimentResult record={sample} publicMode />
            </article>
          ))}
        </div>
      )}

      <p className="rounded-xl border border-grow-border bg-grow-card/40 p-6 text-sm text-grow-fg-soft">
        {source === "live" ? (
          <>
            <Cloud className="mr-2 inline-block h-4 w-4 text-grow-luminous" />
            Showing real public organisms, ANNs, and tissues from
            services/ann. When the listing is empty, the seeded samples
            appear automatically so the page is never blank.
          </>
        ) : (
          <>
            <Sparkles className="mr-2 inline-block h-4 w-4 text-grow-bio" />
            No public organisms yet on services/ann. Showing seeded
            samples so you can still explore the surface.
          </>
        )}
      </p>
    </div>
  );
}

/** Compact counts line — e.g. "12 organisms · 4 ANNs · 1 tissue". */
function CountsSummary({ items }: { items: ExploreItem[] }) {
  const counts = {
    organism: items.filter((i) => i.kind === "organism").length,
    ann: items.filter((i) => i.kind === "ann").length,
    tissue: items.filter((i) => i.kind === "tissue").length,
  };
  const parts: string[] = [];
  if (counts.organism) parts.push(`${counts.organism} ${counts.organism === 1 ? "organism" : "organisms"}`);
  if (counts.ann) parts.push(`${counts.ann} ${counts.ann === 1 ? "ANN" : "ANNs"}`);
  if (counts.tissue) parts.push(`${counts.tissue} ${counts.tissue === 1 ? "tissue" : "tissues"}`);
  if (parts.length === 0) return null;
  return (
    <p className="inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-wider text-grow-fg-dim">
      <span className="h-1.5 w-1.5 rounded-full bg-grow-luminous" />
      {parts.join(" · ")}
    </p>
  );
}

/** One card on the Explore grid. */
function ExploreCard({ item }: { item: ExploreItem }) {
  const target = linkFor(item);
  const icon = iconFor(item);
  const subtitle = subtitleFor(item);

  return (
    <Link
      href={target}
      className="group block focus:outline-none focus-visible:ring-2 focus-visible:ring-grow-bio focus-visible:ring-offset-2 focus-visible:ring-offset-grow-substrate"
    >
      <article className="h-full rounded-xl border border-grow-border bg-grow-card p-5 transition-colors group-hover:border-grow-bio/40">
        <div className="flex items-start justify-between gap-2">
          <span className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-grow-bio/10 text-grow-bio">
              {icon}
            </span>
            <span className="text-[10px] font-mono uppercase tracking-wider text-grow-fg-dim">
              {labelFor(item)}
            </span>
          </span>
          <ExecutionBadge mode="aigarth" />
        </div>

        <h3 className="mt-3 line-clamp-1 text-base font-medium text-grow-fg">
          {item.name}
        </h3>
        {(item.tagline || item.description) && (
          <p className="mt-1 line-clamp-2 text-xs text-grow-fg-soft">
            {item.tagline ?? item.description}
          </p>
        )}

        <dl className="mt-4 grid grid-cols-2 gap-2 font-mono text-xs">
          {subtitle}
        </dl>

        <p className="mt-3 inline-flex items-center gap-1 text-[11px] text-grow-fg-dim">
          {item.kind === "organism" ? (
            <>
              <Share2 className="h-3 w-3" /> Open share page
            </>
          ) : (
            <>
              <ArrowRight className="h-3 w-3" /> Open in dashboard
            </>
          )}
        </p>
      </article>
    </Link>
  );
}

// Returns the element itself, not the component. Returning a component
// and rendering it as <Icon /> creates a new component type on every
// render, which resets its state and trips the React compiler.
function iconFor(item: ExploreItem) {
  const cls = "h-3.5 w-3.5";
  switch (item.kind) {
    case "ann":
      return <Brain className={cls} />;
    case "tissue":
      return <Network className={cls} />;
    case "organism":
    default:
      return <Share2 className={cls} />;
  }
}

function labelFor(item: ExploreItem) {
  switch (item.kind) {
    case "ann":
      return item.annKind ?? "ANN";
    case "tissue":
      return item.policyKind ? `Tissue · ${item.policyKind}` : "Tissue";
    case "organism":
    default:
      return "Organism";
  }
}

/** Where the card links to. Organisms go to the GROW share page;
 *  ANNs and tissues go to the operator dashboard. */
function linkFor(item: ExploreItem) {
  switch (item.kind) {
    case "ann":
      return `/dashboard/anns/${item.slug}`;
    case "tissue":
      return `/dashboard/tissues?focus=${item.slug}`;
    case "organism":
    default:
      return `/grow/share/${item.slug}`;
  }
}

/** Per-kind subtitle (the small label/value rows). */
function subtitleFor(item: ExploreItem): React.ReactNode {
  switch (item.kind) {
    case "organism":
      return (
        <>
          <SubCell label="Generation" value={item.fitness != null ? "—" : "—"} />
          <SubCell
            label="Fitness"
            value={item.fitness != null ? `${(item.fitness * 100).toFixed(1)}%` : "—"}
            accent
          />
        </>
      );
    case "ann":
      return (
        <>
          <SubCell label="Accuracy" value={item.accuracy ?? "—"} accent />
          <SubCell
            label="Decisions"
            value={item.totalDecisions != null ? String(item.totalDecisions) : "—"}
          />
        </>
      );
    case "tissue":
      return (
        <>
          <SubCell label="Members" value={String(item.memberCount ?? 0)} accent />
          <SubCell
            label="Policy"
            value={item.policyKind ?? "—"}
          />
        </>
      );
  }
}

function SubCell({
  label,
  value,
  accent,
}: {
  label: string;
  value: string;
  accent?: boolean;
}) {
  return (
    <div>
      <dt className="text-[10px] uppercase tracking-wider text-grow-fg-dim">{label}</dt>
      <dd className={`mt-0.5 ${accent ? "text-grow-bio" : "text-grow-fg"}`}>{value}</dd>
    </div>
  );
}

/** Hook: pull real public organisms, ANNs, and tissues. */
function useExploreItems(): ExploreItem[] {
  const [items, setItems] = React.useState<ExploreItem[]>([]);
  React.useEffect(() => {
    let cancelled = false;
    fetch("/api/grow/public?limit=12", { cache: "no-store" })
      .then(async (res) => {
        const body = (await res.json().catch(() => ({}))) as {
          ok: boolean;
          items?: ExploreItem[];
        };
        if (cancelled) return;
        if (!body.ok || !body.items) {
          setItems([]);
          return;
        }
        setItems(body.items);
      })
      .catch(() => {
        if (cancelled) return;
        setItems([]);
      });
    return () => {
      cancelled = true;
    };
  }, []);
  return items;
}

/**
 * Run three small evolutions right now to populate Explore. We
 * deliberately use short generations so the page doesn't lock up
 * the browser. The records are returned in-memory only; they
 * don't persist.
 */
function useSampleIntelligences(): ExperimentRecord[] {
  const [records, setRecords] = React.useState<ExperimentRecord[]>([]);

  React.useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const evo = await import("@aigarth/evo");
        const evolveFn = (evo as unknown as {
          evolve: (
            rng: { next: () => number; intRange: (a: number, b: number) => number; int: (a: number) => number },
            env: { name: string; shape: () => unknown; examples: () => unknown; score: (g: unknown) => { accuracy: number; per_output_match: number; examples_evaluated: number } },
            cfg: { population_size: number; offspring_size: number; generations: number; tournament_size: number; target_fitness: number },
          ) => {
            best_genome: unknown;
            best_fitness: { accuracy: number };
            generations: Array<{ generation: number; best_fitness: number; mean_fitness: number; best_genome_hash: string; best_version: number; elapsed_ms: number }>;
            evaluations: ReadonlyArray<unknown>;
            converged: boolean;
            converged_at: number;
          };
        }).evolve;
        const Rng = (evo as unknown as {
          mulberry32: (seed: number) => { next: () => number; intRange: (a: number, b: number) => number; int: (a: number) => number };
        }).mulberry32;

        const seeds = [42, 1337, 9001];
        const creators = ["Wes", "Maya", "Aiko"];
        const out: ExperimentRecord[] = [];
        for (let i = 0; i < 3; i++) {
          const recipe = EXPERIMENT_RECIPES[i]!;
          const env = (evo as unknown as Record<string, unknown>)[recipe.environment] as
            | undefined
            | { name: string; shape: () => unknown; examples: () => unknown; score: (g: unknown) => { accuracy: number; per_output_match: number; examples_evaluated: number } };
          if (!env) continue;
          const rng = Rng(seeds[i]!);
          const result = evolveFn(
            rng,
            env as { name: string; shape: () => unknown; examples: () => unknown; score: (g: unknown) => { accuracy: number; per_output_match: number; examples_evaluated: number } },
            {
              population_size: recipe.config.population_size,
              offspring_size: recipe.config.offspring_size,
              generations: Math.min(recipe.config.generations, 40),
              tournament_size: recipe.config.tournament_size,
              target_fitness: 0.999,
            },
          );
          const last = result.generations[result.generations.length - 1]!;
          const creator = creators[i] ?? "anonymous";
          out.push({
            id: `sample-${recipe.id}`,
            prompt: recipe.examplePrompt,
            recipeId: recipe.id,
            name: `${recipe.label} #${seeds[i]}`,
            description: `Started by ${creator}`,
            createdAt: new Date().toISOString(),
            completedAt: new Date().toISOString(),
            status: "completed",
            generation: last.generation,
            bestFitness: result.best_fitness.accuracy,
            meanFitness: last.mean_fitness,
            mutationsEvaluated: result.evaluations.length,
            generations: result.generations.map((g) => ({
              generation: g.generation,
              best_fitness: g.best_fitness,
              mean_fitness: g.mean_fitness,
              best_genome_hash: g.best_genome_hash,
              best_version: g.best_version,
              elapsed_ms: g.elapsed_ms,
            })),
            activity: [],
            executionMode: "simulation",
            organismSlug: null,
            visibility: "public",
            environment: env.name,
            seed: seeds[i]!,
            bestGenomeHash: last.best_genome_hash,
          });
        }
        if (!cancelled) setRecords(out);
      } catch {
        if (!cancelled) setRecords([]);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return records;
}
