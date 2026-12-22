"use client";

/**
 * EvolutionTimeline — the "what just happened?" feed.
 *
 *   A vertical timeline of the meaningful events emitted by the
 *   engine (mutation, improvement, plateau, new_best, pattern,
 *   started). The most recent events appear at the top.
 */

import * as React from "react";
import { Sparkles, TrendingUp, PauseCircle, GitBranch, Zap, PlayCircle } from "lucide-react";
import type { ActivityEvent } from "@/lib/grow/types";

interface EvolutionTimelineProps {
  events: ReadonlyArray<ActivityEvent>;
}

const KIND_META: Record<
  ActivityEvent["kind"],
  { icon: React.ComponentType<{ className?: string }>; tone: string; label: string }
> = {
  started: { icon: PlayCircle, tone: "text-grow-bio", label: "Started" },
  mutation: { icon: Zap, tone: "text-grow-mutation", label: "Mutation" },
  improvement: { icon: TrendingUp, tone: "text-grow-bio", label: "Improvement" },
  plateau: { icon: PauseCircle, tone: "text-grow-fg-dim", label: "Plateau" },
  pattern: { icon: GitBranch, tone: "text-grow-luminous", label: "Pattern" },
  new_best: { icon: Sparkles, tone: "text-grow-bio", label: "New best" },
};

export function EvolutionTimeline({ events }: EvolutionTimelineProps) {
  const sorted = [...events].sort((a, b) => b.generation - a.generation);

  if (sorted.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-grow-border bg-grow-card/40 p-6 text-center text-sm text-grow-fg-dim">
        Evolution events will appear here as the experiment runs.
      </div>
    );
  }

  return (
    <ol className="relative space-y-3 border-l border-grow-border pl-5">
      {sorted.map((event, i) => {
        const meta = KIND_META[event.kind];
        const Icon = meta.icon;
        return (
          <li key={`${event.generation}-${event.kind}-${i}`} className="relative">
            <span
              aria-hidden
              className="absolute -left-[27px] top-1 flex h-4 w-4 items-center justify-center rounded-full border border-grow-border bg-grow-substrate"
            >
              <Icon className={`h-2.5 w-2.5 ${meta.tone}`} />
            </span>
            <div className="flex flex-wrap items-baseline gap-x-2">
              <span className="font-mono text-[10px] uppercase tracking-wider text-grow-fg-dim">
                Generation {event.generation}
              </span>
              <span className={`text-[10px] uppercase tracking-wider ${meta.tone}`}>
                {meta.label}
              </span>
            </div>
            <div className="mt-0.5 text-sm text-grow-fg">
              {event.message}
              {event.delta != null && (
                <span className="ml-2 font-mono text-xs text-grow-fg-soft">
                  {event.delta > 0 ? "+" : ""}
                  {event.delta.toFixed(1)}%
                </span>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
