"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowUpRight, LineChart } from "lucide-react";
import { useLiveCampaign } from "./live-provider";

/**
 * The campaign feed.
 *
 * Pequalnp shows agent messages because its agents post messages. The
 * honest equivalent here is the registry: every entry is a trained
 * network that was published or updated, read live from the Aigarth
 * ANN service. Rows marked as forecasters are the models that read a
 * time series and predict, which is the family BPP-9000 improves.
 */

function relativeTime(iso: string): string {
  const ts = Date.parse(iso);
  if (!Number.isFinite(ts)) return "";
  const diff = Date.now() - ts;
  const mins = Math.round(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.round(hours / 24);
  if (days < 30) return `${days} d ago`;
  return new Date(ts).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export function LiveFeed() {
  const { state } = useLiveCampaign();

  if (state.status !== "live" || state.feed.length === 0) {
    return (
      <div className="rounded-2xl border border-border bg-card p-8 text-center">
        <p className="text-sm text-muted-foreground">
          The registry did not answer, so there is no live feed to show. The
          protocol facts on this page do not depend on it.
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-card">
      {state.feed.map((item, i) => (
        <div
          key={item.id}
          className={`flex flex-col gap-3 p-5 transition-colors hover:bg-muted/40 sm:flex-row sm:items-center ${
            i > 0 ? "border-t border-border" : ""
          }`}
        >
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href={`/anns/${item.slug}`}
                className="group inline-flex items-center gap-1 font-medium tracking-tight text-foreground hover:text-primary"
              >
                {item.name}
                <ArrowUpRight className="h-3.5 w-3.5 opacity-0 transition-opacity group-hover:opacity-100" />
              </Link>
              {item.predictor && (
                <span className="inline-flex items-center gap-1 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-2 py-0.5 text-[10px] font-mono uppercase tracking-wider text-cyan-700 dark:text-[#6FE7F2]">
                  <LineChart className="h-3 w-3" />
                  forecaster
                </span>
              )}
            </div>
            {item.tagline && (
              <p className="mt-1 line-clamp-1 text-sm text-muted-foreground">{item.tagline}</p>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-5 font-mono text-xs text-muted-foreground">
            {item.accuracy !== null && (
              <span className="text-foreground">{item.accuracy.toFixed(1)}%</span>
            )}
            <span>{item.totalCalls.toLocaleString("en-US")} calls</span>
            <span className="min-w-[4.5rem] text-right">{relativeTime(item.updatedAt)}</span>
          </div>
        </div>
      ))}
    </div>
  );
}
