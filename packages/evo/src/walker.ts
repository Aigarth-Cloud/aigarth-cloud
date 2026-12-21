/**
 * BPP-9000 (1+1) walker — the substrate's "useful proof of work".
 *
 * What this file does
 * ────────────────────
 * The walker is a two-phase stochastic search over ternary rule-table
 * genomes that follows the BPP-9000 shape described in Qubic's
 * "BPP-9000 mining algorithm explained" article:
 *
 *   Phase 1 — Wandering (anti-attractor)
 *     Apply one mutation at a time. Accept it iff the child's score
 *     is NOT strictly better than the parent's (i.e., equal-or-worse).
 *     Strictly improving children are *rolled back*. The point is to
 *     leave the parent's basin deliberately — a strong parent sits
 *     where easy improvements are already taken, so a small push in a
 *     random direction is exactly what gives the later climb somewhere
 *     new to climb *from*.
 *
 *   Phase 2 — Climbing
 *     From the wander-endpoint, apply one mutation at a time. Accept
 *     any change that does not strictly reduce the score. Track the
 *     best genome seen during the climb.
 *
 *   Gate — Strict beats parent
 *     The climb's best is only published as the candidate iff its
 *     score is STRICTLY greater than the parent's. Ties are
 *     rejected. This matches the article's "A tie is rejected" rule.
 *
 * Determinism + replay
 * ────────────────────
 * Every mutation is captured as a structured `RecipeStep`. The set
 * of adopted steps is the recipe. Given the parent + recipe, any
 * node on the network can rebuild the candidate byte-for-byte by
 * reapplying each step in order via `replayFromRecipe`. This is the
 * mechanism BPP-9000 uses to make submissions verifiable: a miner
 * publishes the recipe, and any other node replays it to obtain the
 * same score — no parallel scoring needed.
 *
 * Scope note
 * ──────────
 * The article caps each walk at 100,000 cellular *ticks* (the
 * network's internal step counter, not env-score evaluations).
 * Our substrate's environments report scoring cost in
 * `evaluations` (one env.score() call) rather than cellular ticks,
 * because each env bundles its own internal step count. The
 * `tickBudget` here counts evaluations; environments that want the
 * stricter cellular-tick cap should thread a `maxTicksPerEval`
 * guard into their own `score()` implementation and let the
 * walker see a high error rate as "this candidate timed out,
 * throw it away."
 */

import type { Rng } from "./rng.js";
import type { Genome, GenomeShape, InputRef, Node } from "./genome.js";
import { RULE_TABLE_SIZE, validateGenome } from "./genome.js";
import { wholeRuleMutation } from "./mutate.js";
import {
  DEFAULT_MUTATION_WEIGHTS,
  type MutationWeights,
} from "./mutate.js";

/**
 * Minimal contract the walker needs from a fitness environment.
 *
 * Mirrors `@aigarth/evo/environments/types.ts::BooleanEnvironment`
 * without depending on the type directly so the walker is decoupled
 * from the boolean/regression split.
 */
export interface Scoreable {
  readonly name: string;
  shape(): GenomeShape;
  score(genome: Genome): {
    accuracy: number;
    per_output_match?: number;
    examples_evaluated?: number;
    extra?: Record<string, unknown>;
  };
}

/**
 * Configuration for a single walker run. All fields are optional and
 * carry the BPP-9000 defaults when omitted.
 */
export interface WalkerConfig {
  /** Max number of env.score() calls across wander + climb. Default 100,000. */
  tickBudget: number;
  /** How many mutations to attempt in the wander phase. Default: 25% of the budget. */
  wanderSteps: number;
  /** How many mutations to attempt in the climb phase. Default: 75% of the budget. */
  climbSteps: number;
  /** Tolerance for floating-point score comparisons. Default 1e-9. */
  epsilon: number;
  /** Operator weights per mutation step. Defaults bias toward the rule dimension. */
  weights: MutationWeights;
}

export const DEFAULT_WALKER_CONFIG: WalkerConfig = {
  tickBudget: 100_000,
  wanderSteps: 25_000,
  climbSteps: 75_000,
  epsilon: 1e-9,
  weights: {
    ...DEFAULT_MUTATION_WEIGHTS,
    // BPP-9000 walkers lean on the three mutation dimensions roughly
    // equally. Rule is the cheap workhorse, input and start_state share
    // the rest, whole-rule is rare. Bump point_start_state from 0 to a
    // noticeable share so walks actually exercise the new dimension.
    point_rule: 0.6,
    point_input: 0.2,
    whole_rule: 0.05,
    point_start_state: 0.15,
  },
};

// ----- Recipe -------------------------------------------------------------

/**
 * A single mutation captured as a structured record. Replaying
 * `parent` against a sequence of these (in order) reconstructs the
 * candidate exactly, regardless of whether the walk accepted or
 * rejected the step.
 */
export type RecipeStep =
  | {
      op: "point-rule";
      node: number;
      cell: number;
      before: -1 | 0 | 1;
      after: -1 | 0 | 1;
    }
  | {
      op: "point-input";
      node: number;
      slot: number;
      before: InputRef;
      after: InputRef;
    }
  | {
      op: "whole-rule";
      node: number;
      /** Full replacement rule table; replay copies this verbatim. */
      rule: ReadonlyArray<-1 | 0 | 1>;
    }
  | {
      op: "point-start-state";
      node: number;
      before: -1 | 0 | 1;
      after: -1 | 0 | 1;
    };

/**
 * Apply a recipe step to a working genome. Pure function: no Rng
 * involved. Every variant carries the data the replay needs to
 * reconstruct the walk exactly.
 */
function applyMutation(genome: Genome, step: RecipeStep): Genome {
  switch (step.op) {
    case "point-rule": {
      const newNodes = genome.nodes.map((n, i) => {
        if (i !== step.node) return n;
        const rule = n.rule.slice() as Array<-1 | 0 | 1>;
        rule[step.cell] = step.after;
        return { inputs: n.inputs, rule: rule as Node["rule"] };
      });
      return { ...genome, nodes: newNodes, version: genome.version + 1 };
    }
    case "point-input": {
      const newNodes = genome.nodes.map((n, i) => {
        if (i !== step.node) return n;
        const inputs: [InputRef, InputRef, InputRef] = [...n.inputs] as [
          InputRef,
          InputRef,
          InputRef,
        ];
        inputs[step.slot] = step.after;
        return { inputs, rule: n.rule };
      });
      return { ...genome, nodes: newNodes, version: genome.version + 1 };
    }
    case "whole-rule": {
      // Carry the full rule in the recipe step; replay uses step.rule
      // verbatim. This guarantees that a whole-rule mutation is
      // reconstructible end-to-end (no RNG needed, no guessing).
      const replaced = step.rule as Node["rule"];
      const newNodes = genome.nodes.map((n, i) =>
        i === step.node ? { inputs: n.inputs, rule: replaced } : n,
      );
      return { ...genome, nodes: newNodes, version: genome.version + 1 };
    }
    case "point-start-state": {
      const base =
        genome.start_state !== undefined &&
        genome.start_state.length === genome.node_count
          ? genome.start_state.slice()
          : (new Array<-1 | 0 | 1>(genome.node_count).fill(0) as Array<
              -1 | 0 | 1
            >);
      base[step.node] = step.after;
      return { ...genome, start_state: base, version: genome.version + 1 };
    }
  }
}

/**
 * Pick a single mutation operator and emit a structured step record
 * describing the change that *was applied*. Mirrors mutate.ts's
 * weighted dispatcher exactly so the underlying operator behaves the
 * same as in the population driver.
 */
function mutateAndRecord(
  rng: Rng,
  genome: Genome,
  w: MutationWeights,
): { child: Genome; step: RecipeStep } {
  const total =
    w.point_rule + w.point_input + w.whole_rule + w.point_start_state;
  if (total <= 0) {
    throw new RangeError(
      `mutateAndRecord: weights must sum to a positive number, got ${total}`,
    );
  }
  const roll = rng.next() * total;
  if (roll < w.point_rule) {
    const target = rng.int(genome.nodes.length);
    const idx = rng.int(RULE_TABLE_SIZE);
    const node = genome.nodes[target]!;
    const before = node.rule[idx]!;
    const after: -1 | 0 | 1 =
      before === 1
        ? -1
        : before === -1
          ? 1
          : rng.next() < 0.5
            ? 1
            : -1;
    const newRule: Array<-1 | 0 | 1> = [...node.rule];
    newRule[idx] = after;
    const newNodes = genome.nodes.map((n, i) =>
      i === target ? { inputs: n.inputs, rule: newRule as Node["rule"] } : n,
    );
    const child: Genome = {
      ...genome,
      nodes: newNodes,
      version: genome.version + 1,
    };
    return {
      child,
      step: { op: "point-rule", node: target, cell: idx, before, after },
    };
  }
  if (roll < w.point_rule + w.point_input) {
    const target = rng.int(genome.nodes.length);
    const which = rng.int(3);
    const node = genome.nodes[target]!;
    const before = node.inputs[which]!;
    const after = pickRefMutation(rng, genome, before, target);
    const newInputs: [InputRef, InputRef, InputRef] = [...node.inputs] as [
      InputRef,
      InputRef,
      InputRef,
    ];
    newInputs[which] = after;
    const newNodes = genome.nodes.map((n, i) =>
      i === target ? { inputs: newInputs, rule: n.rule } : n,
    );
    const child: Genome = {
      ...genome,
      nodes: newNodes,
      version: genome.version + 1,
    };
    return {
      child,
      step: { op: "point-input", node: target, slot: which, before, after },
    };
  }
  if (roll < w.point_rule + w.point_input + w.whole_rule) {
    // Whole-rule replaces ONE node's table with a fresh random one.
    // `wholeRuleMutation` doesn't surface the target index or the new
    // rule, so we mirror its RNG consumption here and capture both
    // for the recipe. Single-Rng-draw-per-cell matches
    // `wholeRuleMutation`'s implementation in mutate.ts.
    const target = rng.int(genome.nodes.length);
    const freshRule: Array<-1 | 0 | 1> = new Array(RULE_TABLE_SIZE);
    for (let i = 0; i < RULE_TABLE_SIZE; i++) {
      freshRule[i] = (rng.int(3) - 1) as -1 | 0 | 1;
    }
    const newNodes = genome.nodes.map((n, i) =>
      i === target
        ? { inputs: n.inputs, rule: freshRule as Node["rule"] }
        : n,
    );
    const child: Genome = {
      ...genome,
      nodes: newNodes,
      version: genome.version + 1,
    };
    void wholeRuleMutation; // mutation library kept in sync via this mirror
    return {
      child,
      step: { op: "whole-rule", node: target, rule: freshRule },
    };
  }
  // point-start-state
  const inputSet = new Set(genome.input_indices);
  const free: number[] = [];
  for (let i = 0; i < genome.node_count; i++) {
    if (!inputSet.has(i)) free.push(i);
  }
  if (free.length === 0) {
    return {
      child: { ...genome, version: genome.version + 1 },
      step: { op: "point-start-state", node: -1, before: 0, after: 0 },
    };
  }
  const target = free[rng.int(free.length)]!;
  const base =
    genome.start_state !== undefined &&
    genome.start_state.length === genome.node_count
      ? genome.start_state
      : new Array<-1 | 0 | 1>(genome.node_count).fill(0);
  const before = base[target]!;
  const after: -1 | 0 | 1 =
    before === 1
      ? -1
      : before === -1
        ? 1
        : rng.next() < 0.5
          ? 1
          : -1;
  const next = base.slice() as Array<-1 | 0 | 1>;
  next[target] = after;
  const child: Genome = {
    ...genome,
    start_state: next,
    version: genome.version + 1,
  };
  return { child, step: { op: "point-start-state", node: target, before, after } };
}

/**
 * Mirrors `mutateInputRef` inside mutate.ts. The walker needs the
 * BEFORE/AFTER ref pair to emit a recipe step, so this is a thin
 * copy that returns the AFTER ref rather than mutating in place.
 */
function pickRefMutation(
  rng: Rng,
  genome: Genome,
  ref: InputRef,
  node_idx: number,
): InputRef {
  switch (ref.kind) {
    case "const": {
      if (rng.next() < 0.5) {
        const v = (rng.int(3) - 1) as -1 | 0 | 1;
        return { kind: "const", value: v };
      }
      return { kind: "node", index: rng.int(Math.max(1, node_idx)) };
    }
    case "node": {
      const maxIdx = Math.max(1, genome.node_count);
      return { kind: "node", index: rng.int(maxIdx) };
    }
    case "input": {
      if (genome.input_count === 0) {
        return { kind: "const", value: (rng.int(3) - 1) as -1 | 0 | 1 };
      }
      return { kind: "input", index: rng.int(genome.input_count) };
    }
  }
}

// ----- Replay -------------------------------------------------------------

/**
 * Result of one recipe replay — same shape whether the verifier or
 * the walker runs it. Hash for quick equality checks across nodes.
 *
 * The recipe replay is fully deterministic; the same parent +
 * recipe always produces the same candidate.
 */
export interface ReplayResult {
  candidate: Genome;
  recipe_length: number;
}

/**
 * Replay a recorded recipe against the parent and return the
 * candidate genome. No Rng needed; every step is data. This is the
 * function any verifier uses to confirm a miner's submission: it
 * applies each step and the resulting candidate, re-scored
 * independently, must match the claimed score. If it does, the
 * network agrees.
 *
 * Returns the candidate genome plus the recipe length for callers
 * that want a hash-friendly summary.
 */
export function replayFromRecipe(
  parent: Genome,
  recipe: ReadonlyArray<RecipeStep>,
): ReplayResult {
  let cur = parent;
  for (const step of recipe) {
    cur = applyMutation(cur, step);
  }
  return { candidate: cur, recipe_length: recipe.length };
}

/**
 * Convenience: same as `replayFromRecipe` but returns just the genome.
 */
export function candidateFromRecipe(
  parent: Genome,
  recipe: ReadonlyArray<RecipeStep>,
): Genome {
  return replayFromRecipe(parent, recipe).candidate;
}

// ----- Walker run ---------------------------------------------------------

/**
 * Result of a single walker run.
 *
 * Important: `candidate` (when non-null) is the final lineage state
 * produced by the walk — the same genome you'd get by replaying
 * `parent` against `recipe`. Earlier versions of this code returned
 * the "best-during-climb" snapshot, which made recipe replay produce
 * a different genome than the candidate. That broke BPP-9000's
 * verifier contract: the network must agree byte-for-byte on the
 * candidate when replaying the recipe. This version guarantees it.
 */
export interface WalkerResult {
  parent: Genome;
  parent_score: number;
  /** null when no candidate strictly beat the parent (BPP-9000 ties-rejected rule). */
  candidate: Genome | null;
  candidate_score: number | null;
  /** Recipe of all *adopted* mutations. Replay against parent to rebuild the candidate byte-for-byte. */
  recipe: RecipeStep[];
  /** Every mutation tried (adopted + rejected). Audit-only; not needed for replay. */
  tried: ReadonlyArray<{ step: RecipeStep; accepted: boolean; score: number }>;
  stats: {
    evaluations: number;
    wander_steps_run: number;
    climb_steps_run: number;
    tick_budget: number;
    timed_out: boolean;
    /** Max working_score observed during climb (within epsilon of the final working_score in practice). */
    best_climb_score: number;
  };
}

/**
 * Run a (1+1) BPP-9000 walker from `parent` against `env`. Returns
 * the candidate (or null if no strict improvement was found).
 */
export function walkBpp9000(input: {
  parent: Genome;
  env: Scoreable;
  rng: Rng;
  config?: Partial<WalkerConfig>;
}): WalkerResult {
  validateGenome(input.parent);

  const cfg: WalkerConfig = { ...DEFAULT_WALKER_CONFIG, ...input.config };
  // If the caller didn't override wanderSteps / climbSteps explicitly,
  // derive them from tickBudget via the default 25/75 split.
  const baseBudget = cfg.tickBudget;
  const explicitWander = input.config?.wanderSteps !== undefined;
  const explicitClimb = input.config?.climbSteps !== undefined;
  if (!explicitWander && !explicitClimb) {
    cfg.wanderSteps = Math.floor(baseBudget * 0.25);
    cfg.climbSteps = baseBudget - cfg.wanderSteps;
  } else if (!explicitWander) {
    cfg.wanderSteps = Math.max(0, baseBudget - cfg.climbSteps);
  } else if (!explicitClimb) {
    cfg.climbSteps = Math.max(0, baseBudget - cfg.wanderSteps);
  }

  const epsilon = cfg.epsilon;
  const tick_budget = cfg.wanderSteps + cfg.climbSteps;
  const parent_score = input.env.score(input.parent).accuracy;
  let working: Genome = input.parent;
  let working_score = parent_score;
  const recipe: RecipeStep[] = [];
  const tried: Array<{ step: RecipeStep; accepted: boolean; score: number }> = [];
  let evaluations = 0;
  let timed_out = false;
  let best_climb_score = working_score;

  // ----- Phase 1: Wandering (anti-attractor) ---------------------------
  let wander_steps_run = 0;
  for (let i = 0; i < cfg.wanderSteps; i++) {
    const { child, step } = mutateAndRecord(input.rng, working, cfg.weights);
    const child_score = input.env.score(child).accuracy;
    evaluations += 1;
    wander_steps_run = i + 1;
    // Accept iff NOT strictly better. Equal-or-worse (within epsilon).
    // Anti-attractor: we deliberately keep losing moves.
    const accepted = child_score <= working_score + epsilon;
    tried.push({ step, accepted, score: child_score });
    if (accepted) {
      recipe.push(step);
      working = child;
      working_score = child_score;
    }
  }

  // ----- Phase 2: Climbing ---------------------------------------------
  let climb_steps_run = 0;
  for (let i = 0; i < cfg.climbSteps; i++) {
    const { child, step } = mutateAndRecord(input.rng, working, cfg.weights);
    const child_score = input.env.score(child).accuracy;
    evaluations += 1;
    climb_steps_run = i + 1;
    // Accept iff NOT strictly worse.
    const accepted = child_score >= working_score - epsilon;
    tried.push({ step, accepted, score: child_score });
    if (accepted) {
      recipe.push(step);
      working = child;
      working_score = child_score;
      if (working_score > best_climb_score) best_climb_score = working_score;
    }
  }

  if (evaluations >= tick_budget) {
    timed_out = true;
  }

  // ----- Gate: Strict beats parent ------------------------------------
  // Ties are explicitly rejected per BPP-9000's spec. The candidate
  // is the final lineage state `working`, which matches
  // `replayFromRecipe(parent, recipe)` byte-for-byte.
  if (working_score > parent_score + epsilon) {
    return {
      parent: input.parent,
      parent_score,
      candidate: working,
      candidate_score: working_score,
      recipe,
      tried,
      stats: {
        evaluations,
        wander_steps_run,
        climb_steps_run,
        tick_budget,
        timed_out,
        best_climb_score,
      },
    };
  }

  // No candidate strictly beat parent — typical during early epochs.
  return {
    parent: input.parent,
    parent_score,
    candidate: null,
    candidate_score: null,
    recipe,
    tried,
    stats: {
      evaluations,
      wander_steps_run,
      climb_steps_run,
      tick_budget,
      timed_out,
      best_climb_score,
    },
  };
}
