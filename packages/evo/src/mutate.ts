/**
 * Mutation operators on ternary rule-table genomes.
 *
 * Anna.exe's three observed mutation modes map to:
 *   - point-rule     : flip a single rule entry (-1 <-> 0, 0 <-> +1, +1 <-> -1)
 *   - point-input    : change a node's input reference to another node/input/const
 *   - whole-rule     : replace an entire node's rule table
 *
 * We add a fourth operator — uniform-crossover — for the population
 * driver (tournament selection + crossover + point-mutation is a
 * textbook GA, and beats pure hill-climbing on deceptive fitness
 * landscapes like XOR).
 *
 * Mutation operators always return a NEW genome. They never mutate
 * the input in place; this keeps the audit trail clean (every
 * `version` bump is a fresh object) and makes the operations
 * trivially thread-safe.
 */

import type { Rng } from "./rng.js";
import type { Genome, Node, InputRef } from "./genome.js";
import { RULE_TABLE_SIZE } from "./genome.js";

/** Pick a uniformly random trinary state. */
function tri(rng: Rng): -1 | 0 | 1 {
  return (rng.int(3) - 1) as -1 | 0 | 1;
}

/**
 * Cyclic-flip a trinary state within {-1, 0, 1}.
 *
 *   +1 ↔ -1 (always — they are opposites)
 *    0  → +1 or -1 with a 50/50 split driven by the supplied RNG
 *
 * The +1/-1 ↔ swap is the canonical "flip a trinary bit" operation;
 * the 0 case is split so mutation can move *out* of the neutral basin
 * (the all-zero output is a common local optimum the evolution
 * driver needs to escape).
 */
function flipTri(rng: Rng, v: -1 | 0 | 1): -1 | 0 | 1 {
  if (v === 1) return -1;
  if (v === -1) return 1;
  return rng.next() < 0.5 ? 1 : -1;
}

/**
 * Pick a new input reference of the same kind as `ref`, but with a
 * fresh value drawn from the genome's allowable range.
 */
function mutateInputRef(
  rng: Rng,
  genome: Genome,
  ref: InputRef,
  node_idx: number,
): InputRef {
  switch (ref.kind) {
    case "const":
      // 50% flip value, 50% change kind (to a node ref pointing at
      // a random earlier node).
      if (rng.next() < 0.5) {
        return { kind: "const", value: tri(rng) };
      }
      return { kind: "node", index: rng.int(Math.max(1, node_idx)) };
    case "node": {
      const maxIdx = Math.max(1, genome.node_count);
      return { kind: "node", index: rng.int(maxIdx) };
    }
    case "input": {
      if (genome.input_count === 0) {
        // No inputs to reference; fall back to const.
        return { kind: "const", value: tri(rng) };
      }
      return { kind: "input", index: rng.int(genome.input_count) };
    }
  }
}

/**
 * Replace a single rule entry with a fresh trinary value.
 *
 * This is the most local mutation: it changes one cell of the
 * 27-entry table. At a per-bit mutation rate of ~1/RULE_TABLE_SIZE,
 * one point-rule flip per generation is the expected load.
 */
export function pointRuleMutation(rng: Rng, genome: Genome): Genome {
  const target = rng.int(genome.nodes.length);
  const idx = rng.int(RULE_TABLE_SIZE);
  const node = genome.nodes[target]!;
  const newRule: Array<-1 | 0 | 1> = [...node.rule];
  newRule[idx] = flipTri(rng, newRule[idx]!);
  const newNodes = genome.nodes.map((n, i) =>
    i === target ? { inputs: n.inputs, rule: newRule as Node["rule"] } : n,
  );
  return { ...genome, nodes: newNodes, version: genome.version + 1 };
}

/**
 * Change one input reference on one node.
 */
export function pointInputMutation(rng: Rng, genome: Genome): Genome {
  const target = rng.int(genome.nodes.length);
  const which = rng.int(3);
  const node = genome.nodes[target]!;
  const newInputs: [InputRef, InputRef, InputRef] = [...node.inputs] as [
    InputRef,
    InputRef,
    InputRef,
  ];
  newInputs[which] = mutateInputRef(rng, genome, newInputs[which]!, target);
  const newNodes = genome.nodes.map((n, i) =>
    i === target ? { inputs: newInputs, rule: n.rule } : n,
  );
  return { ...genome, nodes: newNodes, version: genome.version + 1 };
}

/**
 * Replace an entire rule table with a fresh random one.
 *
 * Higher-variance operator; useful for escaping local optima but
 * destructive when applied too often. Default per-call probability
 * is low in the evolution driver (~5%).
 */
export function wholeRuleMutation(rng: Rng, genome: Genome): Genome {
  const target = rng.int(genome.nodes.length);
  const freshRule: Array<-1 | 0 | 1> = new Array(RULE_TABLE_SIZE);
  for (let i = 0; i < RULE_TABLE_SIZE; i++) freshRule[i] = tri(rng);
  const newNodes = genome.nodes.map((n, i) =>
    i === target ? { inputs: n.inputs, rule: freshRule as Node["rule"] } : n,
  );
  return { ...genome, nodes: newNodes, version: genome.version + 1 };
}

/**
 * Flip a single entry of the per-neuron start-state vector. The
 * third mutation dimension (per the BPP-9000 substrate): a neuron's
 * starting value can be {-1, 0, +1}, and operators flip one cell
 * via the cyclic `flipTri` rule.
 *
 * If the genome has no `start_state` yet, one is allocated (filled
 * with the parent's current state — typically zeros — before the
 * targeted flip). Input slots are protected: their start state is
 * the external input, never a free mutation target.
 */
export function pointStartStateMutation(rng: Rng, genome: Genome): Genome {
  const inputSet = new Set(genome.input_indices);
  // Build the list of free (non-input) node indices, then pick a
  // single element. Single Rng draw keeps replay deterministic.
  const free: number[] = [];
  for (let i = 0; i < genome.node_count; i++) {
    if (!inputSet.has(i)) free.push(i);
  }
  if (free.length === 0) {
    // Edge case: every node is an input slot — nothing to mutate.
    return { ...genome, version: genome.version + 1 };
  }
  const target = free[rng.int(free.length)]!;
  const base =
    genome.start_state !== undefined && genome.start_state.length === genome.node_count
      ? genome.start_state
      : new Array<-1 | 0 | 1>(genome.node_count).fill(0);
  const next = base.slice() as Array<-1 | 0 | 1>;
  next[target] = flipTri(rng, next[target]!);
  return { ...genome, start_state: next, version: genome.version + 1 };
}

/**
 * Uniform crossover: pick a random node index; take nodes [0, idx)
 * from `a` and [idx, N) from `b`. Both parents must share a shape.
 *
 * If the parents have different shapes (different node counts),
 * we fall back to copying `a` verbatim and returning it; this
 * matches the "don't crash on a malformed population" convention
 * used elsewhere in the engine.
 */
export function crossover(rng: Rng, a: Genome, b: Genome): Genome {
  if (a.node_count !== b.node_count) {
    return { ...a, version: a.version + 1 };
  }
  const cut = rng.int(a.nodes.length + 1); // 0..N inclusive
  const newNodes: Node[] = [];
  for (let i = 0; i < a.nodes.length; i++) {
    newNodes.push(i < cut ? a.nodes[i]! : b.nodes[i]!);
  }
  return {
    ...a,
    nodes: newNodes,
    version: a.version + 1,
  };
}

/**
 * Apply one of {pointRule, pointInput, wholeRule, pointStartState}
 * according to a weighted distribution. The default weights match the
 * Anna.exe heuristic for the rule/wire dimensions:
 *
 *   - point_rule         0.7  (cheap local change)
 *   - point_input        0.25 (wire-level structural change)
 *   - whole_rule         0.05 (rare wholesale node replacement)
 *   - point_start_state  0.0  (off by default; BPP-9000 walkers opt in)
 *
 * Three of these (point_rule, point_input, point_start_state) are the
 * three BPP-9000 mutation dimensions; `whole_rule` is retained as a
 * high-variance escape hatch.
 */
export interface MutationWeights {
  point_rule: number;
  point_input: number;
  whole_rule: number;
  point_start_state: number;
}

export const DEFAULT_MUTATION_WEIGHTS: MutationWeights = {
  point_rule: 0.7,
  point_input: 0.25,
  whole_rule: 0.05,
  point_start_state: 0.0,
};

export function mutate(
  rng: Rng,
  genome: Genome,
  weights: Partial<MutationWeights> = {},
): Genome {
  const w: MutationWeights = { ...DEFAULT_MUTATION_WEIGHTS, ...weights };
  const total = w.point_rule + w.point_input + w.whole_rule + w.point_start_state;
  if (total <= 0) {
    throw new RangeError(`mutate: weights must sum to a positive number, got ${total}`);
  }
  const roll = rng.next() * total;
  if (roll < w.point_rule) return pointRuleMutation(rng, genome);
  if (roll < w.point_rule + w.point_input) return pointInputMutation(rng, genome);
  if (roll < w.point_rule + w.point_input + w.whole_rule) return wholeRuleMutation(rng, genome);
  return pointStartStateMutation(rng, genome);
}
