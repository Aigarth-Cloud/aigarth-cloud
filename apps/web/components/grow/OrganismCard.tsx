"use client";

/**
 * OrganismCard — the Garden's living card.
 *
 *   Renders one stored experiment as a single, dense card. The
 *   card carries: name, generation count, fitness, execution mode,
 *   a tiny lineage strip, and a status pill. Hover/focus reveals
 *   an "Open" affordance.
 *
 *   The lineage strip is a deterministic procedural pattern
 *   seeded by the organism's genome hash. It's decoration, not a
 *   literal rendering of the lineage tree — but it does change
 *   between organisms so each one reads as unique.
 */

import * as React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { OrganismSummary } from "@/lib/grow/types";
import { ExecutionBadge } from "./ExecutionBadge";

interface OrganismCardProps {
  organism: OrganismSummary;
}

const STATUS_TONE: Record<string, string> = {
  active: "text-grow-bio",
  completed: "text-grow-bio",
  paused: "text-grow-fg-soft",
  draft: "text-grow-fg-dim",
  running: "text-grow-mutation grow-pulse",
  failed: "text-grow-mutation",
  cancelled: "text-grow-fg-dim",
};

function formatFitness(f: number | null | undefined): string {
  if (f == null) return "—";
  return `${(f * 100).toFixed(1)}%`;
}

function formatRel(iso: string): string {
  try {
    const d = new Date(iso);
    const ms = Date.now() - d.getTime();
    const m = Math.floor(ms / 60000);
    if (m < 1) return "just now";
    if (m < 60) return `${m}m ago`;
    const h = Math.floor(m / 60);
    if (h < 24) return `${h}h ago`;
    const day = Math.floor(h / 24);
    if (day < 30) return `${day}d ago`;
    return `${Math.floor(day / 30)}mo ago`;
  } catch {
    return iso;
  }
}

export function OrganismCard({ organism }: OrganismCardProps) {
  const status = organism.status;
  const tone = STATUS_TONE[status] ?? "text-grow-fg-dim";
  return (
    <Link
      href={`/grow/garden/${organism.slug}`}
      className="group block focus:outline-none focus-visible:ring-2 focus-visible:ring-grow-bio focus-visible:ring-offset-2 focus-visible:ring-offset-grow-substrate"
    >
      <article className="relative h-full overflow-hidden rounded-xl border border-grow-border bg-grow-card transition-colors group-hover:border-grow-bio/40">
        <LineageStrip hash={organism.id} />

        <div className="space-y-3 p-5">
          <div className="flex items-start justify-between gap-3">
            <h3 className="line-clamp-1 text-base font-medium text-grow-fg">
              {organism.name}
            </h3>
            <ExecutionBadge mode={organism.executionMode} />
          </div>

          {organism.description ? (
            <p className="line-clamp-2 text-xs text-grow-fg-soft">{organism.description}</p>
          ) : (
            <p className="line-clamp-2 text-xs italic text-grow-fg-dim">
              {organism.prompt}
            </p>
          )}

          <dl className="grid grid-cols-3 gap-2 pt-1 font-mono text-xs">
            <Cell label="Generation" value={String(organism.generation)} />
            <Cell label="Fitness" value={formatFitness(organism.fitness)} accent />
            <Cell label="Updated" value={formatRel(organism.createdAt)} />
          </dl>

          <div className="flex items-center justify-between border-t border-grow-border/60 pt-3 text-[11px] text-grow-fg-dim">
            <span className={`inline-flex items-center gap-1.5 ${tone}`}>
              <span className="h-1.5 w-1.5 rounded-full bg-current opacity-70" aria-hidden />
              {status}
            </span>
            <span className="inline-flex items-center gap-1 text-grow-fg-soft transition-colors group-hover:text-grow-bio">
              Open
              <ArrowRight className="h-3 w-3" />
            </span>
          </div>
        </div>
      </article>
    </Link>
  );
}

function Cell({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div>
      <dt className="text-[10px] uppercase tracking-wider text-grow-fg-dim">{label}</dt>
      <dd
        className={`mt-0.5 ${accent ? "text-grow-bio" : "text-grow-fg"}`}
        style={{ fontVariantNumeric: "tabular-nums" }}
      >
        {value}
      </dd>
    </div>
  );
}

/**
 * Tiny deterministic stripe used as the card's "spine". Not a
 * real lineage visualisation — purely art-direction, seeded from
 * the organism id.
 */
function LineageStrip({ hash }: { hash: string }) {
  let h = 2166136261;
  for (let i = 0; i < hash.length; i++) {
    h ^= hash.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const seed = h >>> 0;
  const r = (i: number) => ((Math.imul(seed + i, 2654435761) >>> 0) % 100) / 100;
  const dots = Array.from({ length: 16 }, (_, i) => r(i));
  return (
    <div
      aria-hidden
      className="flex h-12 items-end gap-1 border-b border-grow-border bg-grow-substrate-2 px-3 pb-2"
    >
      {dots.map((d, i) => (
        <span
          key={i}
          className="block w-1.5 rounded-sm"
          style={{
            height: `${20 + d * 70}%`,
            background:
              d > 0.85
                ? "hsl(var(--grow-mutation))"
                : "hsl(var(--grow-bio) / 0.7)",
            opacity: 0.4 + d * 0.5,
          }}
        />
      ))}
    </div>
  );
}
