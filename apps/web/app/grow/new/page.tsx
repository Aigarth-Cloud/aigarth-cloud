"use client";

/**
 * /grow/new — the natural-language creation surface.
 *
 *   Just renders the GrowPrompt component. On submit we store the
 *   pending experiment in localStorage (so the URL stays clean —
 *   see lib/grow/pending.ts) and route to /grow/run/[id].
 *
 *   Why no URL params:
 *     - Natural-language prompts are long; they balloon the path
 *       and break referrer / share-link hygiene.
 *     - The URL is the canonical handle for the run; the
 *       configuration lives next to the engine that consumes it.
 *     - Two users can't accidentally collide on a URL because the
 *       experiment id is a fresh UUID per submit.
 */

import { useRouter } from "next/navigation";
import { GrowPrompt } from "@/components/grow/GrowPrompt";
import { newExperimentId } from "@/lib/grow/id";
import { writePending, deriveName } from "@/lib/grow/pending";

export default function NewExperimentPage() {
  const router = useRouter();
  return (
    <GrowPrompt
      onSubmit={(prompt, recipeId, recipeLabel) => {
        const id = newExperimentId();
        const name = deriveName(prompt, recipeLabel);
        writePending(id, {
          prompt,
          recipeId,
          name,
          createdAt: new Date().toISOString(),
        });
        router.push(`/grow/run/${id}`);
      }}
    />
  );
}
