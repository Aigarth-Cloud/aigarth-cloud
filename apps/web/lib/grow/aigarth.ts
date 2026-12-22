/**
 * GROW → Aigarth bridge.
 *
 *   Conversion from a local ExperimentRecord into the
 *   CreateOrganismInput shape that /v1/organisms expects, plus
 *   helpers for fetching the public listing, fitness history,
 *   and lineage from the ANN service.
 *
 *   Why this lives here instead of in services/ann or in the
 *   SDK: the GROW side picks a `kind` from the recipe, mints a
 *   deterministic slug, and packs the trace metadata into the
 *   genome + environment JSONB columns. The ANN service treats
 *   those JSONs as opaque, which keeps the GROW schema
 *   independent of any server-side evolution work that may
 *   happen later.
 *
 *   "Real" vs "Simulation" semantics: when an experiment is
 *   successfully POSTed, we set `organismSlug` on the local
 *   record and the ExecutionBadge flips to "Aigarth". The
 *   underlying evolutionary numbers are still the ones the
 *   browser produced — the server only persists the result, it
 *   does not re-run the evolution.
 */

import type { ExperimentRecord } from "./types";
import { getRecipe } from "./experiments";

/** Shape accepted by POST /v1/organisms (services/ann). */
export interface CreateOrganismBody {
  slug: string;
  name: string;
  description?: string;
  kind: "researcher" | "optimizer" | "predictor" | "synthetist" | "custom";
  genome: Record<string, unknown>;
  environment: Record<string, unknown>;
  objective: Record<string, unknown>;
  visibility: "public" | "unlisted" | "private";
}

/** The SLUG_REGEX used by services/ann: 3–63 chars, [a-z0-9-], alphanumeric start/end. */
const SLUG_REGEX = /^[a-z0-9](?:[a-z0-9-]{1,61}[a-z0-9])?$/;

/**
 * Build a stable, slug-safe identifier from the experiment id.
 * Falls back to "grow-<timestamp>" if the id somehow contains
 * nothing alphanumeric.
 */
export function buildOrganismSlug(experimentId: string): string {
  const cleaned = experimentId.toLowerCase().replace(/[^a-z0-9]/g, "");
  const base = cleaned.length >= 3 ? cleaned.slice(0, 61) : `grow-${Date.now().toString(36)}`;
  return SLUG_REGEX.test(base) ? base : `grow-${Date.now().toString(36)}`;
}

/**
 * Map a recipe id to one of the five OrganismKind values
 * accepted by /v1/organisms. The mapping is intentionally
 * narrow — "predictor" covers any task that maps inputs to a
 * classification; "synthetist" covers sequence/transform tasks.
 */
function pickKind(recipeId: string): CreateOrganismBody["kind"] {
  if (recipeId === "invert-pattern") return "synthetist";
  if (recipeId === "find-pattern") return "synthetist";
  return "predictor";
}

/**
 * Convert a finished ExperimentRecord into the CreateOrganismBody
 * shape. The genome / environment / objective JSONs are the
 * "GROW envelope" — the ANN service treats them as opaque, so
 * we can keep adding fields without a service change.
 */
export function experimentToCreateBody(
  record: ExperimentRecord,
): CreateOrganismBody {
  const recipe = getRecipe(record.recipeId);
  const slug = buildOrganismSlug(record.id);
  const lastGen = record.generations[record.generations.length - 1];
  return {
    slug,
    name: record.name,
    description: record.prompt.slice(0, 500),
    kind: pickKind(record.recipeId),
    genome: {
      // The GROW envelope. ANN service treats this as opaque
      // JSON; we keep the trace metadata here so the detail page
      // can hydrate from a server-side record later.
      best_genome_hash: record.bestGenomeHash,
      best_version: lastGen?.best_version ?? 0,
      seed: record.seed,
      environment: record.environment,
      recipe_id: record.recipeId,
      recipe_label: recipe.label,
      best_fitness: record.bestFitness,
      generation_count: record.generation,
      mutation_count: record.mutationsEvaluated,
    },
    environment: {
      type: record.environment,
      config: {
        recipe_id: record.recipeId,
        recipe_label: recipe.label,
        population_size: recipe.config.population_size,
        offspring_size: recipe.config.offspring_size,
        generations: recipe.config.generations,
      },
    },
    objective: {
      fitness_function: record.environment,
      weights: { accuracy: 1.0 },
      thresholds: { min_fitness: record.bestFitness },
    },
    visibility: record.visibility === "public" ? "public" : "private",
  };
}

/** Server-side organism summary returned by /v1/organisms. */
export interface ServerOrganismSummary {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  status: string;
  visibility: string;
  kind: string;
  fitness: number | null;
  generation: number;
  creator_id: string;
  parent_id: string | null;
  root_id: string;
  parent_slug?: string | null;
  root_slug?: string | null;
  created_at: string;
  updated_at: string;
}

/** Per-generation fitness row from /v1/organisms/:slug/fitness. */
export interface ServerFitnessPoint {
  generation: number;
  fitness: number;
  recorded_at: string;
  components: Record<string, number>;
}

/** Node in the lineage tree from /v1/organisms/:slug/lineage. */
export interface ServerLineageNode {
  id: string;
  slug: string;
  name: string;
  generation: number;
  parent_id: string | null;
  children: ServerLineageNode[];
}
