"use client";

/**
 * SaveToAigarth — the "save your experiment" CTA.
 *
 *   Shown on the result screen and on the organism detail page
 *   when the local experiment doesn't yet have an `organismSlug`.
 *   Clicking it:
 *     1. POSTs the experiment record to /api/grow/save
 *     2. On success, attaches the returned slug to the local
 *        record and flips the ExecutionBadge to "Aigarth"
 *
 *   If the user isn't signed in, the button switches to
 *   "Sign in to save" and links to /login with a next param.
 *
 *   The component is deliberately small. All the validation
 *   happens on the server.
 */

import * as React from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Cloud, Loader2, Check, LogIn } from "lucide-react";
import { Button } from "@aigarth/ui";
import type { ExperimentRecord } from "@/lib/grow/types";
import { attachOrganismSlug, saveExperiment } from "@/lib/grow/storage";
import { logEvent } from "@/lib/grow/observability";

type Status = "idle" | "saving" | "saved" | "error";

interface SaveToAigarthProps {
  record: ExperimentRecord;
  /** When true, the button uses a compact size. */
  compact?: boolean;
}

export function SaveToAigarth({ record, compact = false }: SaveToAigarthProps) {
  const router = useRouter();
  const [status, setStatus] = React.useState<Status>(record.organismSlug ? "saved" : "idle");
  const [error, setError] = React.useState<string | null>(null);

  const onSave = async () => {
    setStatus("saving");
    setError(null);
    try {
      const res = await fetch("/api/grow/save", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          record: {
            id: record.id,
            prompt: record.prompt,
            recipeId: record.recipeId,
            name: record.name,
            description: record.description,
            bestGenomeHash: record.bestGenomeHash,
            seed: record.seed,
            generation: record.generation,
            bestFitness: record.bestFitness,
            mutationsEvaluated: record.mutationsEvaluated,
            generations: record.generations,
            environment: record.environment,
            visibility: record.visibility,
          },
        }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        organismSlug?: string;
        message?: string;
      };
      if (!res.ok || !data.ok) {
        // 401 → not signed in: route to /login with next param.
        if (res.status === 401) {
          router.push(`/login?next=/grow/garden/${record.id}`);
          return;
        }
        setStatus("error");
        setError(data.message ?? "Could not save.");
        return;
      }
      const slug = data.organismSlug;
      if (!slug) {
        setStatus("error");
        setError("Server returned no slug.");
        return;
      }
      attachOrganismSlug(record.id, slug);
      // Promote the local copy so the badge flips immediately.
      const updated: ExperimentRecord = {
        ...record,
        organismSlug: slug,
        executionMode: "aigarth",
      };
      saveExperiment(updated);
      logEvent("save_to_aigarth", { id: record.id, slug });
      setStatus("saved");
      router.refresh();
    } catch (e) {
      setStatus("error");
      setError(e instanceof Error ? e.message : "Network error.");
    }
  };

  if (status === "saved" || record.organismSlug) {
    return (
      <div
        className={`inline-flex items-center gap-2 rounded-lg border border-grow-luminous/40 bg-grow-luminous/10 px-3 ${
          compact ? "py-1.5 text-xs" : "py-2 text-sm"
        } font-medium text-grow-luminous`}
      >
        <Check className="h-4 w-4" aria-hidden />
        Saved to Aigarth
        {record.organismSlug && (
          <code className="ml-1 rounded bg-grow-substrate px-1.5 py-0.5 font-mono text-[10px] text-grow-fg">
            {record.organismSlug}
          </code>
        )}
      </div>
    );
  }

  const size = compact ? "sm" : "lg";

  if (status === "error" && error?.toLowerCase().includes("sign in")) {
    return (
      <Button asChild size={size} variant="outline" className="gap-2">
        <Link href={`/login?next=/grow/garden/${record.id}`}>
          <LogIn className="h-4 w-4" /> Sign in to save
        </Link>
      </Button>
    );
  }

  return (
    <div className="space-y-2">
      <Button
        size={size}
        onClick={onSave}
        disabled={status === "saving"}
        className="w-full gap-2 sm:w-auto"
      >
        {status === "saving" ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" /> Saving…
          </>
        ) : (
          <>
            <Cloud className="h-4 w-4" /> Save to Aigarth
          </>
        )}
      </Button>
      {status === "error" && error && (
        <p className="text-xs text-grow-mutation">{error}</p>
      )}
      <p className="text-[11px] text-grow-fg-dim">
        Persists the organism on the Aigarth Organism service. Badge flips to
        &quot;Aigarth&quot; once saved.
      </p>
    </div>
  );
}
