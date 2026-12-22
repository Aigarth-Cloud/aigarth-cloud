"use client";

/**
 * GrowPrompt — the natural-language creation surface.
 *
 *   A single input + a "Grow" button. Below the input is a
 *   horizontal strip of clickable example prompts that fill the
 *   textarea when clicked. Above the input is the question.
 *
 *   The component is the only thing on /grow/new. Everything else
 *   on the page is decorative or supportive.
 *
 *   Accessibility:
 *     - The textarea is the first focusable element on the page.
 *     - Examples are <button>s so they're keyboard-reachable.
 *     - Submit fires on Cmd/Ctrl+Enter in addition to the button.
 */

import * as React from "react";
import Link from "next/link";
import { ArrowRight, Sparkles, Sprout, Shuffle, Shapes, Vote, Atom, Compass } from "lucide-react";
import { Button } from "@aigarth/ui";
import { EXPERIMENT_RECIPES, getRecipe } from "@/lib/grow/experiments";
import { logEvent } from "@/lib/grow/observability";

const ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  sparkles: Sparkles,
  shapes: Shapes,
  vote: Vote,
  atom: Atom,
  compass: Compass,
  shuffle: Shuffle,
  sprout: Sprout,
};

interface GrowPromptProps {
  onSubmit: (prompt: string, recipeId: string, name: string) => void;
}

export function GrowPrompt({ onSubmit }: GrowPromptProps) {
  const [prompt, setPrompt] = React.useState("");
  const [recipeId, setRecipeId] = React.useState<string>(EXPERIMENT_RECIPES[0]!.id);
  const textareaRef = React.useRef<HTMLTextAreaElement | null>(null);

  React.useEffect(() => {
    textareaRef.current?.focus();
  }, []);

  const submit = () => {
    const final = prompt.trim();
    if (!final) {
      textareaRef.current?.focus();
      return;
    }
    const recipe = getRecipe(recipeId);
    const name = deriveName(final, recipe.label);
    logEvent("experiment_started", { recipeId, name });
    onSubmit(final, recipeId, name);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
      e.preventDefault();
      submit();
    }
  };

  const fillFromExample = (example: string, id: string) => {
    setPrompt(example);
    setRecipeId(id);
    textareaRef.current?.focus();
  };

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <div className="inline-flex items-center gap-2 rounded-full border border-grow-border bg-grow-card px-3 py-1 text-[10px] font-mono uppercase tracking-wider text-grow-fg-soft">
          <Sprout className="h-3 w-3 text-grow-bio" />
          Grow mode
        </div>
        <h1 className="font-display text-3xl font-medium leading-tight tracking-tight text-grow-fg sm:text-4xl">
          What do you want to explore?
        </h1>
        <p className="max-w-2xl text-base text-grow-fg-soft">
          Tell Aigarth what you want to grow in plain English. It will pick a small
          experiment, design a fitness function, and evolve an organism to solve it.
        </p>
      </header>

      <div className="rounded-xl border border-grow-border bg-grow-card p-4 sm:p-6">
        <label htmlFor="grow-prompt" className="sr-only">
          What do you want to explore?
        </label>
        <textarea
          id="grow-prompt"
          ref={textareaRef}
          rows={3}
          placeholder="Tell Aigarth what you want to grow…"
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          onKeyDown={onKeyDown}
          className="block w-full resize-none rounded-lg border border-grow-border bg-grow-substrate px-4 py-3 text-base text-grow-fg placeholder:text-grow-fg-dim focus:border-grow-bio focus:outline-none focus:ring-2 focus:ring-grow-bio/30"
        />

        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <p className="font-mono text-[10px] uppercase tracking-wider text-grow-fg-dim">
            ⌘/Ctrl + Enter to grow
          </p>
          <Button onClick={submit} size="lg" className="gap-2">
            Grow
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div>
        <h2 className="mb-3 text-[10px] font-medium uppercase tracking-wider text-grow-fg-dim">
          Or start from an example
        </h2>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {EXPERIMENT_RECIPES.map((recipe) => {
            const Icon = ICONS[recipe.icon] ?? Sparkles;
            const active = recipeId === recipe.id;
            return (
              <li key={recipe.id}>
                <button
                  type="button"
                  onClick={() => fillFromExample(recipe.examplePrompt, recipe.id)}
                  className={`flex h-full w-full flex-col gap-2 rounded-xl border p-4 text-left transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-grow-bio ${
                    active
                      ? "border-grow-bio bg-grow-bio/10"
                      : "border-grow-border bg-grow-card hover:border-grow-bio/40"
                  }`}
                >
                  <span className="flex items-center gap-2 text-sm font-medium text-grow-fg">
                    <Icon className="h-4 w-4 text-grow-bio" />
                    {recipe.label}
                  </span>
                  <span className="text-[11px] text-grow-fg-soft">{recipe.tagline}</span>
                  <span className="mt-1 line-clamp-3 text-xs italic text-grow-fg-dim">
                    &quot;{recipe.examplePrompt}&quot;
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="flex items-center justify-between border-t border-grow-border pt-4 text-[11px] text-grow-fg-dim">
        <span>
          Or <Link href="/grow/explore" className="text-grow-bio hover:underline">explore</Link> what others have grown.
        </span>
        <Link href="/grow/settings" className="hover:text-grow-fg-soft">
          Grow settings
        </Link>
      </div>
    </div>
  );
}

/** Best-effort name from the prompt. Short, sentence-case. */
function deriveName(prompt: string, fallback: string): string {
  const trimmed = prompt.trim().split(/[.!?\n]/)[0] ?? "";
  if (!trimmed) return fallback;
  const capped = trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
  return capped.length > 60 ? capped.slice(0, 57) + "…" : capped;
}
