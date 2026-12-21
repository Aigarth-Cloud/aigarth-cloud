/**
 * GROW recipe catalog.
 *
 *   A small, hand-curated set of starting points. Each recipe
 *   pairs a plain-language prompt with a real environment from
 *   @aigarth/evo and sensible hyperparameters.
 *
 *   Why a hand-curated catalog instead of letting users pick
 *   from the full env list?
 *     - The first-time user should never see "BtcBoolEnv".
 *       That's what progressive disclosure is for.
 *     - The recipes give us a stable mapping from "user said X"
 *       to "we ran Y", so the public share page can describe
 *       what actually happened.
 *     - They keep the surface small enough that the prompt UI
 *       fits in one screen on a phone.
 *
 *   The catalog is intentionally closed-set for v1. Add new
 *   recipes here, not from a CMS.
 *
 *   Environment names match the canonical @aigarth/evo exports.
 *   Only environments that actually ship in the package are listed;
 *   Maj5 / Parity5 would require composition we deliberately skip
 *   for v1 — Maj3 and Parity3 are already plenty for a first
 *   experiment.
 */

import type { ExperimentRecipe } from "./types";

export const EXPERIMENT_RECIPES: readonly ExperimentRecipe[] = [
  {
    id: "find-xor",
    label: "Find a hidden rule",
    tagline: "Discover a tiny pattern from inputs and outputs",
    examplePrompt:
      "Can you find the rule that maps these inputs to outputs? Show me what your organism learned.",
    description:
      "Two bits in, one bit out. The organism must discover XOR by evolution alone.",
    category: "discover",
    icon: "sparkles",
    environment: "XorEnv",
    config: {
      population_size: 64,
      offspring_size: 64,
      generations: 80,
      tournament_size: 3,
    },
  },
  {
    id: "find-pattern",
    label: "Find a pattern",
    tagline: "Predict the next value in a sequence",
    examplePrompt:
      "Watch this short sequence of numbers and find the rule that generates it. Then predict the next value.",
    description:
      "The organism learns to copy a short input sequence to its output.",
    category: "explore",
    icon: "shapes",
    environment: "CopyKEnv",
    config: {
      population_size: 64,
      offspring_size: 64,
      generations: 100,
      tournament_size: 3,
    },
  },
  {
    id: "vote-correctly",
    label: "Vote correctly",
    tagline: "Find the majority in three signals",
    examplePrompt:
      "Listen to three opinions, then vote with the majority. Find the rule by evolution.",
    description:
      "Three bits in, one bit out. The organism must learn the majority function.",
    category: "learn",
    icon: "vote",
    environment: "Maj3Env",
    config: {
      population_size: 64,
      offspring_size: 64,
      generations: 90,
      tournament_size: 3,
    },
  },
  {
    id: "evolve-strategy",
    label: "Evolve a strategy",
    tagline: "Start simple, see what evolution discovers",
    examplePrompt:
      "Start with a random strategy and let evolution discover a better one.",
    description:
      "Longer run on a parity task. Shows what happens when evolution has room to explore.",
    category: "evolve",
    icon: "atom",
    environment: "Parity3Env",
    config: {
      population_size: 96,
      offspring_size: 96,
      generations: 150,
      tournament_size: 4,
    },
  },
  {
    id: "invert-pattern",
    label: "Invert the pattern",
    tagline: "Flip every bit the organism sees",
    examplePrompt:
      "Feed the organism a signal. It must output the opposite of every bit.",
    description:
      "The NOT-K environment. Tests bit-level inversion.",
    category: "experiment",
    icon: "shuffle",
    environment: "NotKEnv",
    config: {
      population_size: 64,
      offspring_size: 64,
      generations: 90,
      tournament_size: 3,
    },
  },
] as const;

/** Look up a recipe by id, falling back to the first one. */
export function getRecipe(id: string | null | undefined): ExperimentRecipe {
  if (!id) return EXPERIMENT_RECIPES[0]!;
  const found = EXPERIMENT_RECIPES.find((r) => r.id === id);
  return found ?? EXPERIMENT_RECIPES[0]!;
}

/**
 * Resolve a recipe's environment name to a fully-loaded
 * BooleanEnvironment from @aigarth/evo. Returns a Promise
 * because Next.js's bundler needs dynamic imports for the
 * @aigarth/evo package (see apps/web AGENTS.md).
 */
export async function resolveEnvironment(
  envName: ExperimentRecipe["environment"],
): Promise<unknown> {
  const evo = await import("@aigarth/evo");
  switch (envName) {
    case "XorEnv":
      return evo.XorEnv;
    case "AndEnv":
      return evo.AndEnv;
    case "OrEnv":
      return evo.OrEnv;
    case "Maj3Env":
      return evo.Maj3Env;
    case "Parity3Env":
      return evo.Parity3Env;
    case "CopyKEnv":
      return evo.CopyKEnv;
    case "NotKEnv":
      return evo.NotKEnv;
    case "XorKEnv":
      return evo.XorKEnv;
    case "BtcBoolEnv":
      // The package only exports the regression BtcEnv; for
      // GROW we map the boolean BTC shortcut to the regression
      // variant via the BtcEnv constant (same name, different
      // shape — handled inside the env itself).
      return evo.BtcEnv;
    case "Maj5Env":
    case "Parity5Env":
      // Not shipped in v1; fall back to the 3-bit variant so the
      // experiment still runs. The UI labels it accordingly.
      return envName === "Maj5Env" ? evo.Maj3Env : evo.Parity3Env;
  }
}
