"use client";

/**
 * /grow/garden/[slug]/fork — the fork flow.
 *
 *   Lets the user take an existing organism and grow a new
 *   descendant. They can either keep the same recipe (in which
 *   case the new organism will be a fresh evolution with a new
 *   seed) or swap the recipe.
 *
 *   The fork creates a new experiment record (new id, new seed,
 *   fresh evolution) — it does NOT mutate the parent. The parent
 *   keeps its lineage intact.
 */

import * as React from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, ArrowRight, GitBranch } from "lucide-react";
import { Button } from "@aigarth/ui";
import { EXPERIMENT_RECIPES, getRecipe } from "@/lib/grow/experiments";
import { getExperiment, saveExperiment } from "@/lib/grow/storage";
import { newExperimentId } from "@/lib/grow/id";
import { writePending } from "@/lib/grow/pending";
import { logEvent } from "@/lib/grow/observability";
import type { ExperimentRecord } from "@/lib/grow/types";

export default function ForkPage() {
  const params = useParams<{ slug: string }>();
  const router = useRouter();
  const [parent, setParent] = React.useState<ExperimentRecord | null>(null);
  const [recipeId, setRecipeId] = React.useState<string>("");
  const [name, setName] = React.useState<string>("");
  const [prompt, setPrompt] = React.useState<string>("");

  React.useEffect(() => {
    const found = getExperiment(params.slug);
    if (found) {
      setParent(found);
      setRecipeId(found.recipeId);
      setName(`${found.name} (fork)`);
      setPrompt(
        `Forked from "${found.name}". I want to see whether a fresh evolution can reach a higher score.`,
      );
    }
  }, [params.slug]);

  if (!parent) {
    return (
      <div className="space-y-4">
        <Link
          href="/grow/garden"
          className="inline-flex items-center gap-1 text-xs text-grow-fg-soft hover:text-grow-fg"
        >
          <ArrowLeft className="h-3 w-3" /> Back
        </Link>
        <p className="text-sm text-grow-fg-dim">Parent organism not found.</p>
      </div>
    );
  }

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const id = newExperimentId();
    const recipe = getRecipe(recipeId);
    writePending(id, {
      prompt,
      recipeId,
      name: name || recipe.label,
      createdAt: new Date().toISOString(),
    });
    logEvent("fork", { parentId: parent.id, newRecipeId: recipeId });
    router.push(`/grow/run/${id}`);
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <Link
        href={`/grow/garden/${parent.id}`}
        className="inline-flex items-center gap-1 text-xs text-grow-fg-soft hover:text-grow-fg"
      >
        <ArrowLeft className="h-3 w-3" /> Back to {parent.name}
      </Link>

      <header className="space-y-2">
        <span className="inline-flex items-center gap-2 rounded-full border border-grow-bio/40 bg-grow-bio/10 px-3 py-1 text-[10px] font-mono uppercase tracking-wider text-grow-bio">
          <GitBranch className="h-3 w-3" /> Fork
        </span>
        <h1 className="font-display text-3xl font-medium leading-tight tracking-tight text-grow-fg">
          Grow a descendant
        </h1>
        <p className="text-sm text-grow-fg-soft">
          &quot;{parent.name}&quot; reached {(parent.bestFitness * 100).toFixed(1)}% on{" "}
          {parent.recipeId}. A fresh evolution with a new seed might do better — or
          pick a different recipe to try a different goal.
        </p>
      </header>

      <form onSubmit={onSubmit} className="space-y-5 rounded-xl border border-grow-border bg-grow-card p-5">
        <div>
          <label className="mb-1 block text-[10px] font-medium uppercase tracking-wider text-grow-fg-dim">
            Name
          </label>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="My descendant"
            className="block w-full rounded-lg border border-grow-border bg-grow-substrate px-3 py-2 text-base text-grow-fg placeholder:text-grow-fg-dim focus:border-grow-bio focus:outline-none focus:ring-2 focus:ring-grow-bio/30"
          />
        </div>

        <div>
          <label className="mb-1 block text-[10px] font-medium uppercase tracking-wider text-grow-fg-dim">
            Recipe
          </label>
          <div className="grid gap-2 sm:grid-cols-2">
            {EXPERIMENT_RECIPES.map((recipe) => {
              const active = recipeId === recipe.id;
              return (
                <button
                  type="button"
                  key={recipe.id}
                  onClick={() => setRecipeId(recipe.id)}
                  className={`rounded-lg border p-3 text-left transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-grow-bio ${
                    active
                      ? "border-grow-bio bg-grow-bio/10"
                      : "border-grow-border bg-grow-substrate hover:border-grow-bio/40"
                  }`}
                >
                  <div className="text-sm font-medium text-grow-fg">{recipe.label}</div>
                  <div className="mt-0.5 text-[11px] text-grow-fg-soft">{recipe.tagline}</div>
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label className="mb-1 block text-[10px] font-medium uppercase tracking-wider text-grow-fg-dim">
            What do you want to try?
          </label>
          <textarea
            rows={3}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            className="block w-full resize-none rounded-lg border border-grow-border bg-grow-substrate px-3 py-2 text-base text-grow-fg placeholder:text-grow-fg-dim focus:border-grow-bio focus:outline-none focus:ring-2 focus:ring-grow-bio/30"
          />
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-grow-border pt-4">
          <Link
            href={`/grow/garden/${parent.id}`}
            className="text-sm text-grow-fg-soft hover:text-grow-fg"
          >
            Cancel
          </Link>
          <Button type="submit" className="gap-2">
            <GitBranch className="h-4 w-4" />
            Grow descendant
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </form>

      <p className="text-[11px] text-grow-fg-dim">
        The original organism stays in your Garden untouched. Lineage is preserved.
      </p>
    </div>
  );
}
