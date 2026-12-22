"use client";

import * as React from "react";
import { Activity, Radio } from "lucide-react";
import { useLiveCampaign } from "./live-provider";

/**
 * The live counter strip.
 *
 * Every number here is read from the Aigarth registry at request time
 * and re-read every 20 seconds. Nothing on this strip is a build-time
 * constant, and nothing is presented as a Qubic chain total.
 */

function compact(n: number): string {
  if (n >= 1_000_000_000) return `${trim(n / 1_000_000_000)}B`;
  if (n >= 1_000_000) return `${trim(n / 1_000_000)}M`;
  if (n >= 1_000) return `${trim(n / 1_000)}K`;
  return n.toLocaleString("en-US");
}

function trim(n: number): string {
  return n.toFixed(1).replace(/\.0$/, "");
}

function useSecondsAgo(timestamp: number | null): number | null {
  const [now, setNow] = React.useState(() => Date.now());
  React.useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);
  if (!timestamp) return null;
  return Math.max(0, Math.round((now - timestamp) / 1000));
}

export function LiveCounters() {
  const { state, refreshing, lastUpdated } = useLiveCampaign();
  const secondsAgo = useSecondsAgo(lastUpdated);

  const counters = [
    {
      label: "Trained networks",
      value: state.status === "live" ? compact(state.totals.networks) : "—",
      tone: "text-foreground",
    },
    {
      label: "Prediction models",
      value: state.status === "live" ? compact(state.totals.predictors) : "—",
      tone: "text-cyan-700 dark:text-[#6FE7F2]",
    },
    {
      label: "Calls served",
      value: state.status === "live" ? compact(state.totals.calls) : "—",
      tone: "text-foreground",
    },
    {
      label: "Mean accuracy",
      value:
        state.status === "live" && state.totals.meanAccuracy !== null
          ? `${state.totals.meanAccuracy.toFixed(1)}%`
          : "—",
      tone: "text-amber-700 dark:text-[#FFDEA1]",
    },
  ];

  const live = state.status === "live";

  return (
    <section className="relative border-b border-border bg-card/50 backdrop-blur-sm">
      <div className="container-wide py-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-primary" />
            <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-muted-foreground">
              Live from the Aigarth registry
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-mono uppercase tracking-[0.16em] ${
                live
                  ? "border-mint-500/40 bg-mint-500/10 text-mint-700 dark:text-mint-300"
                  : "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300"
              }`}
            >
              {live ? (
                <span className="relative flex h-1.5 w-1.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-mint-500 opacity-70" />
                  <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-mint-500" />
                </span>
              ) : (
                <Radio className="h-3 w-3" />
              )}
              {live ? "Live" : "Registry offline"}
            </span>
            {secondsAgo !== null && (
              <span className="text-[11px] font-mono text-muted-foreground">
                {secondsAgo < 2 ? "just now" : `${secondsAgo}s ago`}
                {refreshing ? " · refreshing" : ""}
              </span>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-x-6 gap-y-6 lg:grid-cols-4">
          {counters.map((c) => (
            <div key={c.label} className="flex flex-col">
              <div className={`font-mono text-3xl font-medium tracking-tight md:text-4xl ${c.tone}`}>
                {c.value}
              </div>
              <div className="mt-2 text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
                {c.label}
              </div>
            </div>
          ))}
        </div>

        <p className="mt-6 text-xs leading-relaxed text-muted-foreground">
          These counters describe the Aigarth platform: networks published to the
          registry and the calls they have served. The BPP-9000 scoring happens on
          the Qubic chain, and its protocol facts are listed below with a source.
        </p>
      </div>
    </section>
  );
}
