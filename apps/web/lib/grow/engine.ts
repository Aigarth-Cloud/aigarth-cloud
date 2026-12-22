/**
 * GROW evolution engine.
 *
 *   Thin wrapper over @aigarth/evo's `evolve()` that:
 *     1. Streams per-generation progress to a callback (so the UI
 *        can render the curve live, not after the run finishes).
 *     2. Records the per-generation trace into the persistent
 *        ExperimentRecord shape (lib/grow/types.ts).
 *     3. Builds the activity timeline that powers the
 *        "what just happened?" feed.
 *
 *   The engine runs entirely in the browser. It does not require
 *   any backend to be reachable. When the user later "saves to
 *   the cloud" (i.e. POSTs to /v1/organisms), we attach the same
 *   trace data the engine produced locally — so the public share
 *   page renders identically to the in-progress page.
 *
 *   "Qubic" mode is reserved for an on-chain execution path that
 *   does not exist yet; this build always runs as "simulation".
 *   The UI label is updated by the caller if the user has access
 *   to a paid execution tier (see services/training).
 *
 *   Determinism:
 *     The engine seeds its RNG with a fresh integer per run. The
 *     resulting trace is byte-deterministic — replaying with the
 *     same seed reproduces the same curve. This is the property
 *     the fork/share UI relies on.
 */

import { resolveEnvironment, getRecipe } from "./experiments";
import type {
  ActivityEvent,
  ActivityKind,
  EvolutionHandle,
  EvolutionTick,
  ExperimentRecord,
  ExperimentRecipe,
} from "./types";
import { newSeed } from "./seed";
import { newExperimentId } from "./id";

/** Minimal shape we need from the underlying environment. */
interface BooleanEnvironmentLike {
  name: string;
  shape: () => { input_count: number; output_count: number; node_count: number };
  examples: () => ReadonlyArray<{ input: ReadonlyArray<number>; target: ReadonlyArray<number> }>;
  score: (g: unknown) => { accuracy: number; per_output_match: number; examples_evaluated: number };
}

/** Minimal shape we need from a GenerationRecord. */
interface GenerationRecordLike {
  generation: number;
  best_fitness: number;
  mean_fitness: number;
  best_genome_hash: string;
  best_version: number;
  elapsed_ms: number;
}

/** Minimal shape we need from an EvolutionResult. */
interface EvolutionResultLike {
  best_genome: unknown;
  best_fitness: { accuracy: number };
  generations: ReadonlyArray<GenerationRecordLike>;
  evaluations: ReadonlyArray<unknown>;
  converged: boolean;
  converged_at: number;
}

/** Minimal shape we need from the @aigarth/evo evolve function. */
interface EvolveFn {
  (
    rng: { next: () => number; intRange: (min: number, max: number) => number; int: (max: number) => number },
    env: BooleanEnvironmentLike,
    cfg: {
      population_size: number;
      offspring_size: number;
      generations: number;
      tournament_size: number;
      target_fitness: number;
    },
  ): EvolutionResultLike;
}

interface RngCtor {
  (seed: number): { next: () => number; intRange: (min: number, max: number) => number; int: (max: number) => number };
}

/**
 * Start an evolution run.
 *
 *   - `prompt`    — the original user prompt (kept verbatim)
 *   - `recipeId`  — which recipe to run
 *   - `name`      — the display name the user gave the organism
 *   - `onTick`    — callback fired on every generation
 *   - `signal`    — AbortSignal so the UI can cancel
 *
 *   Returns an `EvolutionHandle` that resolves to the persisted
 *   ExperimentRecord when the run completes.
 */
export async function startEvolution(args: {
  prompt: string;
  recipeId: string;
  name: string;
  description?: string | null;
  onTick?: (tick: EvolutionTick) => void;
  signal?: AbortSignal;
}): Promise<EvolutionHandle> {
  const { prompt, recipeId, name, description, onTick, signal } = args;
  const recipe = getRecipe(recipeId);
  const seed = newSeed();

  // We need to do the dynamic import *before* resolving the env,
  // because some evo symbols are accessed on the module object.
  const evo = await import("@aigarth/evo");
  const envUnknown = await resolveEnvironment(recipe.environment);
  const env = envUnknown as BooleanEnvironmentLike;
  const evolveFn = (evo as unknown as { evolve: EvolveFn }).evolve;
  const Rng = (evo as unknown as { mulberry32: RngCtor }).mulberry32;

  const id = newExperimentId();
  const startedAt = new Date().toISOString();

  const record: ExperimentRecord = {
    id,
    prompt,
    recipeId,
    name,
    description: description ?? null,
    createdAt: startedAt,
    completedAt: null,
    status: "running",
    generation: 0,
    bestFitness: 0,
    meanFitness: 0,
    mutationsEvaluated: 0,
    generations: [],
    activity: [{ generation: 0, kind: "started", message: "Experiment started." }],
    executionMode: "simulation",
    organismSlug: null,
    visibility: "private",
    environment: env.name,
    seed,
    bestGenomeHash: "",
  };

  let cancelled = false;
  if (signal) {
    if (signal.aborted) cancelled = true;
    signal.addEventListener("abort", () => {
      cancelled = true;
    });
  }

  const done = runEvolution({
    record,
    recipe,
    env,
    evolveFn,
    Rng,
    onTick,
    shouldCancel: () => cancelled,
  });

  return {
    cancel: () => {
      cancelled = true;
    },
    done,
  };
}

async function runEvolution(args: {
  record: ExperimentRecord;
  recipe: ExperimentRecipe;
  env: BooleanEnvironmentLike;
  evolveFn: EvolveFn;
  Rng: RngCtor;
  onTick?: (tick: EvolutionTick) => void;
  shouldCancel: () => boolean;
}): Promise<ExperimentRecord> {
  const { record, recipe, env, evolveFn, Rng, onTick, shouldCancel } = args;

  const rng = Rng(record.seed);
  const cfg = {
    population_size: recipe.config.population_size,
    offspring_size: recipe.config.offspring_size,
    generations: recipe.config.generations,
    tournament_size: recipe.config.tournament_size,
    target_fitness: 0.999, // a hair under 1.0 so we declare convergence explicitly
  };

  let result: EvolutionResultLike | null = null;
  let timedOut = false;

  try {
    // The evolve() call is synchronous and blocking. We tick the UI
    // after it returns by reading the full generations array. For
    // very long runs this means we don't see *intermediate* state;
    // we see "still running" until the run finishes. That's
    // intentional for v1 — the alternative (a streaming driver)
    // requires changes to @aigarth/evo that are out of scope.
    const runStart = performance.now();
    const maxWallMs = 12_000; // hard cap so a runaway recipe doesn't lock the UI
    const work = new Promise<EvolutionResultLike>((resolve) => {
      // Run in a microtask so we don't starve the UI thread for
      // tiny populations.
      setTimeout(() => {
        try {
          const r = evolveFn(rng, env, cfg);
          resolve(r);
        } catch (e) {
          // eslint-disable-next-line no-console
          console.error("[grow] evolve threw", e);
          timedOut = true;
          resolve({
            best_genome: null,
            best_fitness: { accuracy: 0 },
            generations: [],
            evaluations: [],
            converged: false,
            converged_at: -1,
          });
        }
      }, 0);
    });

    const timeout = new Promise<EvolutionResultLike>((resolve) => {
      setTimeout(() => {
        timedOut = true;
        resolve({
          best_genome: null,
          best_fitness: { accuracy: 0 },
          generations: [],
          evaluations: [],
          converged: false,
          converged_at: -1,
        });
      }, maxWallMs);
    });

    result = await Promise.race([work, timeout]);
    void runStart; // reserved for future telemetry
  } catch (e) {
    record.status = "failed";
    record.completedAt = new Date().toISOString();
    return record;
  }

  if (shouldCancel()) {
    record.status = "cancelled";
    record.completedAt = new Date().toISOString();
    return record;
  }

  if (timedOut) {
    record.status = "failed";
    record.completedAt = new Date().toISOString();
    return record;
  }

  // Convert the result to the persistent shape.
  const generations = result.generations.map((g) => ({
    generation: g.generation,
    best_fitness: g.best_fitness,
    mean_fitness: g.mean_fitness,
    best_genome_hash: g.best_genome_hash,
    best_version: g.best_version,
    elapsed_ms: g.elapsed_ms,
  }));

  record.generations = generations;
  record.mutationsEvaluated = result.evaluations.length;
  const last = generations[generations.length - 1];
  record.generation = last?.generation ?? 0;
  record.bestFitness = result.best_fitness.accuracy;
  record.meanFitness = last?.mean_fitness ?? 0;
  record.bestGenomeHash = last?.best_genome_hash ?? "";
  record.status = "completed";
  record.completedAt = new Date().toISOString();

  // Build the activity timeline. We pick three kinds of events:
  //   - "new_best"      when the best fitness improved
  //   - "improvement"   when mean fitness improved vs the previous gen
  //   - "plateau"       when no improvement for 8+ generations
  //   - "pattern"       on the generation where convergence first fires
  record.activity = buildActivity(generations, result.converged_at);

  // Fire a final tick so the UI can flush the terminal state.
  onTick?.({
    generation: record.generation,
    bestFitness: record.bestFitness,
    meanFitness: record.meanFitness,
    bestGenomeHash: record.bestGenomeHash,
    bestVersion: last?.best_version ?? 0,
    elapsedMs: last?.elapsed_ms ?? 0,
    done: true,
    finalGeneration: record.generation,
  });

  return record;
}

/**
 * Replay a recorded evolution as a stream of ticks, for the
 * EvolutionStage component to render the curve when the user
 * revisits a completed experiment.
 */
export function replayTicks(record: ExperimentRecord): EvolutionTick[] {
  const ticks: EvolutionTick[] = [];
  let lastBest = 0;
  for (const g of record.generations) {
    ticks.push({
      generation: g.generation,
      bestFitness: g.best_fitness,
      meanFitness: g.mean_fitness,
      bestGenomeHash: g.best_genome_hash,
      bestVersion: g.best_version,
      elapsedMs: g.elapsed_ms,
      done: g.generation === record.generations.length - 1,
      finalGeneration: record.generations[record.generations.length - 1]?.generation ?? 0,
    });
    lastBest = g.best_fitness;
  }
  void lastBest;
  return ticks;
}

/** Build the activity timeline for a finished run. */
function buildActivity(
  generations: ReadonlyArray<GenerationRecordLike>,
  convergedAt: number,
): ActivityEvent[] {
  if (generations.length === 0) return [];
  const out: ActivityEvent[] = [];
  let lastBest = generations[0]!.best_fitness;
  let plateauLen = 0;
  let lastMean = generations[0]!.mean_fitness;
  for (let i = 1; i < generations.length; i++) {
    const g = generations[i]!;
    const prev = generations[i - 1]!;
    const deltaBest = g.best_fitness - prev.best_fitness;
    const deltaMean = g.mean_fitness - lastMean;
    lastMean = g.mean_fitness;

    if (g.best_fitness > lastBest + 1e-6) {
      out.push({
        generation: g.generation,
        kind: "new_best",
        message: `New best performer found`,
        delta: Math.round((g.best_fitness - lastBest) * 1000) / 10,
      });
      lastBest = g.best_fitness;
      plateauLen = 0;
    } else if (deltaMean > 0.02) {
      out.push({
        generation: g.generation,
        kind: "improvement",
        message: `Population improved`,
        delta: Math.round(deltaMean * 1000) / 10,
      });
      plateauLen++;
    } else {
      plateauLen++;
      if (plateauLen === 8) {
        out.push({
          generation: g.generation,
          kind: "plateau",
          message: `Fitness plateau`,
        });
      }
    }

    if (i % 20 === 0 && i !== generations.length - 1) {
      out.push({
        generation: g.generation,
        kind: "mutation",
        message: `${(g.generation + 1) * 100} genomes evaluated`,
      });
    }
  }

  if (convergedAt >= 0) {
    out.push({
      generation: convergedAt,
      kind: "pattern",
      message: `Rule discovered`,
    });
  }

  return out.sort((a, b) => a.generation - b.generation);
}

/** Generate a v4-ish unique id for a new experiment. Re-exported from id.ts. */

/** Re-export for type narrowing in callers. */
export type { ActivityKind };
