"use client";

/**
 * ExecutionBadge — tells the user what *kind* of execution produced
 * the result. The contract is explicit: simulation, aigarth, or
 * qubic. The badge is shown on every organism card, every detail
 * page header, and every share page. Never remove.
 *
 *   Simulation = ran in the browser. The numbers are real (the
 *   engine used @aigarth/evo to evolve a genome), but no
 *   distributed consensus happened.
 *   Aigarth = a real Organism record on services/ann.
 *   Qubic = reserved for the on-chain execution path (Phase 30+).
 */

import * as React from "react";
import { Cpu, Cloud, Link2 } from "lucide-react";
import type { ExecutionMode } from "@/lib/grow/types";

interface ExecutionBadgeProps {
  mode: ExecutionMode;
  size?: "sm" | "md";
  withTooltip?: boolean;
}

const META: Record<
  ExecutionMode,
  { label: string; tone: string; icon: React.ComponentType<{ className?: string }>; description: string }
> = {
  simulation: {
    label: "Simulation",
    tone: "border-grow-bio/40 bg-grow-bio/10 text-grow-bio",
    icon: Cpu,
    description:
      "Ran in your browser using the @aigarth/evo substrate. Numbers are real; no remote compute happened.",
  },
  aigarth: {
    label: "Aigarth",
    tone: "border-grow-luminous/40 bg-grow-luminous/10 text-grow-luminous",
    icon: Cloud,
    description: "Persisted on the Aigarth Organism service (services/ann).",
  },
  qubic: {
    label: "Qubic",
    tone: "border-grow-mutation/40 bg-grow-mutation/10 text-grow-mutation",
    icon: Link2,
    description: "Executed on Qubic compute (reserved; not active in this build).",
  },
};

export function ExecutionBadge({ mode, size = "sm", withTooltip = true }: ExecutionBadgeProps) {
  const m = META[mode];
  const Icon = m.icon;
  const pad = size === "sm" ? "px-2 py-0.5 text-[10px]" : "px-2.5 py-1 text-xs";
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border font-mono uppercase tracking-wider ${pad} ${m.tone}`}
      title={withTooltip ? m.description : undefined}
    >
      <Icon className="h-3 w-3" aria-hidden />
      {m.label}
    </span>
  );
}
