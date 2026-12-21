"use client";

/**
 * ServerHydration — the "From the Aigarth Organism service" panel.
 *
 *   When an experiment has an organismSlug, this component fetches
 *   /api/grow/organism/:slug and renders whatever the ANN service
 *   returned: the server-side lineage tree, the server-side
 *   fitness history, and the summary fields the local record
 *   doesn't have (creator id, root slug, etc.).
 *
 *   If the request fails (e.g. the user isn't signed in to view
 *   a private organism), the component renders nothing — the
 *   page above already shows the local record.
 *
 *   Reduced-motion aware: the lineage tree is plain text + dots,
 *   no animation, so it works regardless of user preference.
 */

import * as React from "react";
import { Cloud, GitBranch, Loader2 } from "lucide-react";
import type { ServerOrganismSummary, ServerFitnessPoint, ServerLineageNode } from "@/lib/grow/aigarth";

interface ServerHydrationProps {
  /** The slug to fetch. Null means no hydration needed. */
  slug: string | null;
}

interface ServerResponse {
  ok: boolean;
  summary?: ServerOrganismSummary;
  fitness?: ServerFitnessPoint[];
  lineage?: ServerLineageNode | null;
  error?: string;
  status?: number;
}

export function ServerHydration({ slug }: ServerHydrationProps) {
  const [state, setState] = React.useState<
    | { status: "loading" }
    | { status: "ok"; data: ServerResponse }
    | { status: "hidden" }
  >({ status: "loading" });

  React.useEffect(() => {
    if (!slug) {
      setState({ status: "hidden" });
      return;
    }
    let cancelled = false;
    fetch(`/api/grow/organism/${encodeURIComponent(slug)}`, { cache: "no-store" })
      .then(async (res) => {
        const body = (await res.json().catch(() => ({}))) as ServerResponse;
        if (cancelled) return;
        setState({ status: "ok", data: body });
      })
      .catch(() => {
        if (cancelled) return;
        setState({ status: "hidden" });
      });
    return () => {
      cancelled = true;
    };
  }, [slug]);

  if (state.status === "hidden" || !slug) return null;

  if (state.status === "loading") {
    return (
      <div className="flex items-center gap-2 rounded-xl border border-grow-border bg-grow-card px-4 py-3 text-xs text-grow-fg-dim">
        <Loader2 className="h-3 w-3 animate-spin" />
        Loading server-side record…
      </div>
    );
  }

  const { data } = state;
  if (!data.ok || !data.summary) return null;

  return (
    <section className="space-y-3 rounded-xl border border-grow-luminous/30 bg-grow-luminous/5 p-5">
      <header className="flex items-center gap-2 text-[10px] font-medium uppercase tracking-wider text-grow-luminous">
        <Cloud className="h-3 w-3" />
        From the Aigarth Organism service
      </header>

      <dl className="grid gap-3 font-mono text-xs sm:grid-cols-3">
        <Field label="Slug" value={data.summary.slug} />
        <Field label="Status" value={data.summary.status} />
        <Field label="Visibility" value={data.summary.visibility} />
        <Field label="Kind" value={data.summary.kind} />
        <Field label="Root" value={data.summary.root_slug ?? data.summary.root_id} />
        <Field label="Created" value={new Date(data.summary.created_at).toLocaleString()} />
      </dl>

      {data.lineage && (
        <LineageTree
          node={data.lineage}
          highlight={data.summary.slug}
          depth={0}
        />
      )}

      {data.fitness && data.fitness.length > 0 && (
        <div>
          <h4 className="mb-2 text-[10px] font-medium uppercase tracking-wider text-grow-fg-dim">
            Server-side fitness history
          </h4>
          <ul className="grid gap-1 sm:grid-cols-2 lg:grid-cols-4">
            {data.fitness.slice(0, 16).map((p) => (
              <li
                key={`${p.generation}-${p.recorded_at}`}
                className="flex items-center justify-between gap-2 rounded border border-grow-border bg-grow-substrate px-2 py-1 text-[11px]"
              >
                <span className="text-grow-fg-dim">g{p.generation}</span>
                <span className="text-grow-fg">{(p.fitness * 100).toFixed(1)}%</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-grow-fg-dim">{label}</dt>
      <dd className="mt-0.5 truncate text-grow-fg">{value}</dd>
    </div>
  );
}

/** Recursive lineage renderer. Highlights the current organism. */
function LineageTree({
  node,
  highlight,
  depth,
}: {
  node: ServerLineageNode;
  highlight: string;
  depth: number;
}) {
  const isHighlighted = node.slug === highlight;
  return (
    <div>
      <div
        className={`flex items-center gap-2 rounded-md px-2 py-1 text-xs ${
          isHighlighted ? "bg-grow-bio/15 text-grow-bio" : "text-grow-fg-soft"
        }`}
        style={{ paddingLeft: `${depth * 14 + 8}px` }}
      >
        <GitBranch className="h-3 w-3 shrink-0" />
        <span className="font-mono">{node.slug}</span>
        <span className="text-grow-fg-dim">· g{node.generation}</span>
        {isHighlighted && (
          <span className="rounded-full bg-grow-bio/20 px-1.5 py-0.5 text-[10px] uppercase tracking-wider">
            this
          </span>
        )}
      </div>
      {(node.children ?? []).map((child) => (
        <LineageTree
          key={child.id}
          node={child}
          highlight={highlight}
          depth={depth + 1}
        />
      ))}
    </div>
  );
}
