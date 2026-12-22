"use client";

/**
 * /grow/experiments — your experiments, every kind, in one place.
 *
 *   Pulls from two sources and merges them:
 *
 *     1. The authenticated server-side API
 *        (/api/grow/experiments) — training jobs, ANNs, tissues,
 *        and organisms owned by the signed-in user.
 *     2. The local browser-side store (lib/grow/storage.ts) —
 *        browser evolutions the user ran on this device.
 *
 *   When the user is not signed in, only the local browser
 *   evolutions show. When they are, the rows are interleaved by
 *   recency so the freshest activity is at the top.
 *
 *   Each row links to the right surface:
 *     - organism  → /grow/share/<slug>
 *     - ann       → /dashboard/anns/<slug>
 *     - tissue    → /dashboard/tissues?focus=<slug>
 *     - training  → /dashboard/training (Phase 19C.3 surface)
 *     - local     → /grow/garden/<id>
 */

import * as React from "react";
import Link from "next/link";
import { ArrowRight, FlaskConical, ExternalLink, Loader2 } from "lucide-react";
import { ExecutionBadge } from "@/components/grow/ExecutionBadge";
import {
  listExperiments,
  toGardenSummary,
} from "@/lib/grow/storage";
import type { ExperimentListItem } from "@/app/api/grow/experiments/route";

type Row =
  | (ExperimentListItem & { source: "server" })
  | {
      kind: "local";
      id: string;
      slug: string;
      name: string;
      description: string | null;
      status: string;
      createdAt: string;
      fitness: number | null;
      generation: number;
      source: "local";
    };

export default function ExperimentsPage() {
  const [mounted, setMounted] = React.useState(false);
  const [server, setServer] = React.useState<ExperimentListItem[]>([]);
  const [serverState, setServerState] = React.useState<
    "loading" | "ok" | "signed_out" | "error"
  >("loading");
  const [localRows, setLocalRows] = React.useState<
    ReturnType<typeof toGardenSummary>[]
  >([]);

  // Pull local browser evolutions on mount.
  React.useEffect(() => {
    setMounted(true);
    setLocalRows(listExperiments().map(toGardenSummary));
  }, []);

  // Pull server-side experiments (training / anns / tissues / organisms).
  React.useEffect(() => {
    let cancelled = false;
    fetch("/api/grow/experiments", { cache: "no-store" })
      .then(async (res) => {
        if (cancelled) return;
        if (res.status === 401) {
          setServerState("signed_out");
          return;
        }
        if (!res.ok) {
          setServerState("error");
          return;
        }
        const body = (await res.json().catch(() => ({}))) as {
          ok: boolean;
          items?: ExperimentListItem[];
        };
        if (!body.ok || !body.items) {
          setServerState("error");
          return;
        }
        setServer(
          body.items.map(
            (i): ExperimentListItem & { source: "server" } => ({
              ...i,
              source: "server" as const,
            }),
          ),
        );
        setServerState("ok");
      })
      .catch(() => {
        if (cancelled) return;
        setServerState("error");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Merge rows. Local rows are converted to the common shape.
  const localAsRows: Row[] = localRows.map((r): Row => ({
    kind: "local",
    id: r.id,
    slug: r.slug,
    name: r.name,
    description: r.description ?? r.prompt,
    status: r.status,
    createdAt: r.createdAt,
    fitness: r.fitness,
    generation: r.generation,
    source: "local",
  }));
  const rows: Row[] = [
    ...server.map((s): Row => ({ ...s, source: "server" })),
    ...localAsRows,
  ].sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-3xl font-medium tracking-tight text-grow-fg">
          Experiments
        </h1>
        <p className="text-sm text-grow-fg-soft">
          Every experiment you&#39;ve run, every ANN and tissue you&#39;ve built,
          every training job in flight. Newest first.
        </p>
      </header>

      {serverState === "loading" && mounted && (
        <p className="inline-flex items-center gap-1.5 text-xs text-grow-fg-dim">
          <Loader2 className="h-3 w-3 animate-spin" />
          Loading server-side records…
        </p>
      )}
      {serverState === "signed_out" && (
        <p className="rounded-lg border border-grow-border bg-grow-card/40 p-3 text-xs text-grow-fg-soft">
          <Link href="/login" className="text-grow-bio hover:underline">
            Sign in
          </Link>{" "}
          to see your training jobs, ANNs, and tissues alongside local
          browser evolutions.
        </p>
      )}

      {rows.length === 0 ? (
        <div className="rounded-xl border border-dashed border-grow-border bg-grow-card/40 p-10 text-center">
          <FlaskConical className="mx-auto h-7 w-7 text-grow-bio" />
          <p className="mt-3 text-sm text-grow-fg-soft">
            No experiments yet.
            <Link href="/grow/new" className="ml-1 text-grow-bio hover:underline">
              Start one →
            </Link>
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-grow-border bg-grow-card">
          <table className="w-full text-left text-sm">
            <thead className="text-[10px] uppercase tracking-wider text-grow-fg-dim">
              <tr className="border-b border-grow-border">
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Kind</th>
                <th className="px-4 py-3">Generation</th>
                <th className="px-4 py-3">Fitness / Accuracy</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Mode</th>
                <th className="px-4 py-3">Started</th>
                <th className="px-4 py-3 text-right">Open</th>
              </tr>
            </thead>
            <tbody className="font-mono text-xs text-grow-fg-soft">
              {rows.map((row) => (
                <RowView key={`${row.source}-${row.kind}-${row.id}`} row={row} />
              ))}
            </tbody>
          </table>
        </div>
      )}

      {rows.length > 0 && (
        <p className="text-[11px] text-grow-fg-dim">
          {server.length} server-side record{server.length === 1 ? "" : "s"} ·{" "}
          {localAsRows.length} browser evolution{localAsRows.length === 1 ? "" : "s"} ·{" "}
          total {rows.length}
        </p>
      )}
    </div>
  );
}

function RowView({ row }: { row: Row }) {
  const label = row.name;
  const kindLabel = kindBadgeLabel(row);
  const fitness = fitnessFor(row);
  const generation = generationFor(row);
  const mode = modeFor(row);
  const href = linkFor(row);

  return (
    <tr className="border-b border-grow-border/40 last:border-0 hover:bg-grow-card-2">
      <td className="px-4 py-3 font-sans text-sm text-grow-fg">{label}</td>
      <td className="px-4 py-3">
        <span className="inline-flex items-center gap-1.5 rounded-md border border-grow-border bg-grow-substrate px-2 py-0.5 text-[10px] uppercase tracking-wider text-grow-fg-soft">
          {kindIcon(row.kind)}
          {kindLabel}
        </span>
      </td>
      <td className="px-4 py-3">{generation ?? "—"}</td>
      <td className="px-4 py-3 text-grow-bio">{fitness ?? "—"}</td>
      <td className="px-4 py-3 font-sans">{row.status}</td>
      <td className="px-4 py-3">
        <ExecutionBadge mode={mode} />
      </td>
      <td className="px-4 py-3">{formatDate(row.createdAt)}</td>
      <td className="px-4 py-3 text-right">
        <Link
          href={href}
          className="inline-flex items-center gap-1 text-grow-bio hover:underline"
        >
          {href.startsWith("/dashboard") ? (
            <>
              <ExternalLink className="h-3 w-3" /> Dashboard
            </>
          ) : (
            <>
              <ArrowRight className="h-3 w-3" /> Open
            </>
          )}
        </Link>
      </td>
    </tr>
  );
}

function kindIcon(kind: Row["kind"]) {
  // We only have a few icons in scope; default to a small dot.
  return <span aria-hidden className="inline-block h-1.5 w-1.5 rounded-full bg-grow-bio" />;
}

function kindBadgeLabel(row: Row) {
  switch (row.kind) {
    case "organism":
      return "Organism";
    case "ann":
      return row.annKind ?? "ANN";
    case "tissue":
      return row.policyKind ?? "Tissue";
    case "training":
      return `Training · ${row.recipeSlug ?? "—"}`;
    case "local":
      return "Local";
  }
}

function fitnessFor(row: Row): string | null {
  if ("fitness" in row && row.fitness != null) {
    return `${(row.fitness * 100).toFixed(1)}%`;
  }
  if (row.kind === "ann") {
    return row.accuracy ?? null;
  }
  return null;
}

function generationFor(row: Row): string | null {
  if (row.kind === "organism" || row.kind === "local") {
    return row.generation ? String(row.generation) : null;
  }
  return null;
}

function modeFor(row: Row): "aigarth" | "simulation" {
  if (row.kind === "local") return "simulation";
  return "aigarth";
}

function linkFor(row: Row): string {
  switch (row.kind) {
    case "ann":
      return `/dashboard/anns/${row.slug}`;
    case "tissue":
      return `/dashboard/tissues?focus=${row.slug}`;
    case "training":
      return "/dashboard/training";
    case "organism":
      return `/grow/share/${row.slug}`;
    case "local":
      return `/grow/garden/${row.slug}`;
  }
}

function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString();
  } catch {
    return iso;
  }
}
