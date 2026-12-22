/**
 * GROW experience — shared types.
 *
 *   The Grow experience is a thin layer over:
 *     - the existing Aigarth Organism API (services/ann /v1/organisms)
 *     - the in-browser evolution substrate (packages/evo)
 *     - a small client-side store (localStorage)
 *
 *   These types are the contract between the GROW UI and the
 *   underlying engine. They deliberately don't expose every
 *   internal field of a real Aigarth organism. The GROW surface
 *   speaks in plain language: an intelligence, a goal, a generation
 *   count, a fitness score.
 *
 *   See lib/grow/engine.ts for the engine that produces these.
 *   See lib/grow/storage.ts for the local persistence layer.
 *   See lib/grow/experiments.ts for the recipe catalog.
 *
 *   "Real" vs "Simulated":
 *     The same engine runs in both modes. "Simulation" means the
 *     evolution ran entirely in the user's browser. "Aigarth"
 *     means we attempted to persist the resulting organism on the
 *     ANN service. "Qubic" is reserved for a future on-chain
 *     execution path and is not active in this build.
 */

export type ExecutionMode = "simulation" | "aigarth" | "qubic";

/** How a recipe should be classified for the user. */
export type RecipeCategory =
  | "explore"
  | "navigate"
  | "discover"
  | "learn"
  | "evolve"
  | "experiment";

/**
 * A recipe is a pre-built experiment shape. It maps a user
 * intent (natural-language prompt) to:
 *   - a label & tagline for the gallery
 *   - a fitness environment (XOR, sequence, BTC, etc.)
 *   - evolution hyperparameters
 *
 * Recipes are local-only — no API call. The user can edit
 * any of them in Advanced mode.
 */
export interface ExperimentRecipe {
  /** Stable id used as the recipe key. */
  id: string;
  /** Short label shown in the prompt tile. */
  label: string;
  /** One-line tagline shown under the label. */
  tagline: string;
  /** The example prompt that fills the textarea when clicked. */
  examplePrompt: string;
  /** Plain-language description for the gallery. */
  description: string;
  /** What kind of intelligence the recipe teaches. */
  category: RecipeCategory;
  /** Icon name (lucide-react). */
  icon: string;
  /** Environment name from @aigarth/evo. */
  environment:
    | "XorEnv"
    | "AndEnv"
    | "OrEnv"
    | "Maj3Env"
    | "Parity3Env"
    | "CopyKEnv"
    | "NotKEnv"
    | "XorKEnv"
    | "BtcBoolEnv"
    | "Maj5Env"
    | "Parity5Env";
  /** Evolution hyperparameters. */
  config: {
    population_size: number;
    offspring_size: number;
    generations: number;
    tournament_size: number;
  };
}

/** A single generation record, normalized for the UI. */
export interface GenerationTrace {
  generation: number;
  best_fitness: number;
  mean_fitness: number;
  best_genome_hash: string;
  best_version: number;
  elapsed_ms: number;
}

/** An event worth surfacing in the timeline. */
export type ActivityKind =
  | "mutation"
  | "improvement"
  | "plateau"
  | "pattern"
  | "new_best"
  | "started";

export interface ActivityEvent {
  /** Generation the event happened at. */
  generation: number;
  /** Event kind. */
  kind: ActivityKind;
  /** Plain-English one-liner for the timeline. */
  message: string;
  /** Optional percentage change (e.g. +4.2). */
  delta?: number;
}

/**
 * The persistent record of one experiment. Stored in localStorage
 * so the user can return to it; also the payload we POST to the
 * Organism API when "saving to the cloud".
 */
export interface ExperimentRecord {
  /** Stable local id (uuid). */
  id: string;
  /** Original user prompt. */
  prompt: string;
  /** Resolved recipe id, or "custom" for advanced users. */
  recipeId: string;
  /** The display name the user (or recipe) gave the organism. */
  name: string;
  /** Optional one-line description. */
  description: string | null;
  /** When the experiment started. */
  createdAt: string;
  /** When it reached terminal state. */
  completedAt: string | null;
  /** Terminal status. "running" while evolution is in progress. */
  status: "running" | "completed" | "failed" | "cancelled";
  /** Generation count when terminal, or current generation while running. */
  generation: number;
  /** Best fitness seen. 0..1. */
  bestFitness: number;
  /** Mean fitness of the final generation, 0..1. */
  meanFitness: number;
  /** Number of distinct mutations evaluated. */
  mutationsEvaluated: number;
  /** Per-generation trace. */
  generations: GenerationTrace[];
  /** Activity events for the timeline. */
  activity: ActivityEvent[];
  /** Execution mode at completion. */
  executionMode: ExecutionMode;
  /** If persisted to Aigarth, the slug. Null if not persisted. */
  organismSlug: string | null;
  /** Visibility hint ("private" | "public"). */
  visibility: "private" | "unlisted" | "public";
  /** The recipe's environment name (for the public page). */
  environment: string;
  /** RNG seed for replay. */
  seed: number;
  /** Final genome hash (best_genome_hash of last generation). */
  bestGenomeHash: string;
}

/** The minimum summary needed to render a Garden card. */
export interface OrganismSummary {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  status: string;
  generation: number;
  fitness: number | null;
  recipeId: string;
  executionMode: ExecutionMode;
  createdAt: string;
  prompt: string;
}

/** What the in-progress evolution reports on each tick. */
export interface EvolutionTick {
  generation: number;
  bestFitness: number;
  meanFitness: number;
  bestGenomeHash: string;
  bestVersion: number;
  elapsedMs: number;
  done: boolean;
  finalGeneration: number;
}

/** Return shape for the engine's `startEvolution` callback. */
export interface EvolutionHandle {
  /** Cancel the run. */
  cancel: () => void;
  /** Resolves when the evolution completes (or is cancelled). */
  done: Promise<ExperimentRecord>;
}
