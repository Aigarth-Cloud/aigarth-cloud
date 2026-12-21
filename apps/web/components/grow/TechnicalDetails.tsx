"use client";

/**
 * TechnicalDetails — the progressive-disclosure panel.
 *
 *   Two columns by default. Left column: plain English summary
 *   of what happened. Right column (under "Show me what
 *   happened"): the technical record — environment, genome hash,
 *   seed, mutations evaluated, lineage.
 *
 *   Used on the result screen, the organism detail page, and the
 *   public share page (the public version hides the seed; see
 *   <PublicTechnicalDetails/> below).
 */

import * as React from "react";
import { ChevronDown, ChevronUp, Atom, Cpu, GitBranch, Hash, Sprout } from "lucide-react";
import type { ExperimentRecord } from "@/lib/grow/types";
import { getRecipe } from "@/lib/grow/experiments";

interface TechnicalDetailsProps {
  record: ExperimentRecord;
  /** When true, hide the seed (used by the public share page). */
  hideSeed?: boolean;
}

export function TechnicalDetails({ record, hideSeed = false }: TechnicalDetailsProps) {
  const [open, setOpen] = React.useState(false);
  const recipe = getRecipe(record.recipeId);

  return (
    <section className="rounded-xl border border-grow-border bg-grow-card">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between gap-2 px-5 py-4 text-left transition-colors hover:bg-grow-card-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-grow-bio"
        aria-expanded={open}
      >
        <div>
          <div className="flex items-center gap-2 text-sm font-medium text-grow-fg">
            <Atom className="h-4 w-4 text-grow-bio" />
            Show me what happened
          </div>
          <p className="mt-0.5 text-[11px] text-grow-fg-dim">
            Plain English first, then the technical record.
          </p>
        </div>
        {open ? (
          <ChevronUp className="h-4 w-4 text-grow-fg-soft" />
        ) : (
          <ChevronDown className="h-4 w-4 text-grow-fg-soft" />
        )}
      </button>

      {open && (
        <div className="border-t border-grow-border px-5 py-5">
          <div className="grid gap-6 md:grid-cols-2">
            <div className="space-y-3">
              <h4 className="text-[10px] font-medium uppercase tracking-wider text-grow-fg-dim">
                In plain English
              </h4>
              <p className="text-sm leading-relaxed text-grow-fg">{buildPlainSummary(record, recipe.label)}</p>
              <ul className="space-y-1.5 text-sm text-grow-fg-soft">
                <li>
                  <span className="text-grow-fg-dim">Recipe:</span> {recipe.label}
                </li>
                <li>
                  <span className="text-grow-fg-dim">Goal:</span> {recipe.tagline}
                </li>
                <li>
                  <span className="text-grow-fg-dim">Generations:</span> {record.generation}
                </li>
                <li>
                  <span className="text-grow-fg-dim">Best accuracy:</span>{" "}
                  {(record.bestFitness * 100).toFixed(1)}%
                </li>
              </ul>
            </div>

            <div className="space-y-3">
              <h4 className="text-[10px] font-medium uppercase tracking-wider text-grow-fg-dim">
                Technical record
              </h4>
              <dl className="space-y-2 font-mono text-xs text-grow-fg-soft">
                <Row icon={Cpu} label="Environment" value={record.environment} />
                <Row icon={GitBranch} label="Lineage" value={record.organismSlug ?? "local (not persisted)"} />
                <Row
                  icon={Hash}
                  label="Genome hash"
                  value={
                    record.bestGenomeHash
                      ? `${record.bestGenomeHash.slice(0, 16)}…`
                      : "—"
                  }
                />
                <Row
                  icon={Sprout}
                  label="Mutations evaluated"
                  value={record.mutationsEvaluated.toLocaleString("en-US")}
                />
                {!hideSeed && (
                  <Row icon={Hash} label="Seed" value={String(record.seed)} />
                )}
                <Row
                  icon={Hash}
                  label="Status"
                  value={record.status}
                  tone={record.status === "completed" ? "text-grow-bio" : "text-grow-fg"}
                />
              </dl>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

function Row({
  icon: Icon,
  label,
  value,
  tone = "text-grow-fg",
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
  tone?: string;
}) {
  return (
    <div className="flex items-center justify-between gap-2 border-b border-grow-border/40 pb-1.5 last:border-0 last:pb-0">
      <span className="flex items-center gap-1.5 text-grow-fg-dim">
        <Icon className="h-3 w-3" aria-hidden />
        {label}
      </span>
      <span className={`truncate ${tone}`}>{value}</span>
    </div>
  );
}

/**
 * One-paragraph plain-English summary used by both the detail and
 * the result pages. Always anchored to the actual numbers — never
 * claims scientific conclusions the engine didn't reach.
 */
function buildPlainSummary(record: ExperimentRecord, recipeLabel: string): string {
  if (record.status !== "completed") {
    return "This experiment didn't complete. The numbers shown reflect whatever was recorded before it stopped.";
  }
  const accuracyPct = (record.bestFitness * 100).toFixed(1);
  if (record.bestFitness >= 0.999) {
    return `The organism learned the task. Across ${record.generation} generations it converged on ${accuracyPct}% accuracy on the test cases — the same outcome it would reach on a fresh run with the same seed.`;
  }
  if (record.bestFitness >= 0.85) {
    return `The organism made real progress. After ${record.generation} generations its best descendant scored ${accuracyPct}% on the test cases. The recipe (${recipeLabel}) was the goal it was trying to solve.`;
  }
  if (record.bestFitness >= 0.5) {
    return `The organism found something — not the full pattern, but ${accuracyPct}% of it. It had ${record.mutationsEvaluated.toLocaleString("en-US")} attempts and ended higher than it started.`;
  }
  return `The organism struggled. It scored ${accuracyPct}% across ${record.generation} generations. The recipe (${recipeLabel}) may need a larger population or a longer run; try again or pick a different starting point.`;
}
