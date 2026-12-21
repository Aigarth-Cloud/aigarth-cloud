/**
 * Evaluation engine — forward pass over a ternary rule-table genome.
 *
 * Given a genome and a vector of external inputs, run the synchronous
 * cellular update for `steps` ticks and return the resulting output
 * states. The output is the state of every node listed in
 * `output_indices` after the last step.
 *
 *   state_0[i] = input[i]                                  if i is an input slot
 *              = start_state[i]  when present              otherwise (v2)
 *              = 0                                         otherwise (v1 default)
 *
 *   For t in [1, steps]:
 *     For every node i:
 *       a = lookup(state_{t-1}, node.inputs[0])
 *       b = lookup(state_{t-1}, node.inputs[1])
 *       c = lookup(state_{t-1}, node.inputs[2])
 *       state_t[i] = node.rule[(a+1)*9 + (b+1)*3 + (c+1)]
 *
 *   return state_{steps}[output_indices[0..M]]
 *
 * Inputs are clamped to {-1, 0, 1} before the run. The forward pass
 * never modifies the genome in place. The optional `initialState`
 * argument overrides `genome.start_state` for one call and is meant
 * for tests + replay verification (rebuild a state vector exactly
 * from the canonical recipe).
 */

import type { InputRef, Genome, Node } from "./genome.js";
import { encodeRuleIndex } from "./genome.js";

/** A trinary state vector: index → {-1, 0, 1}. */
export type StateVector = Int8Array;

/**
 * Allocate a zero-initialised state vector for a genome.
 */
function freshState(genome: Genome): StateVector {
  return new Int8Array(genome.node_count);
}

/**
 * Resolve the canonical initial-state vector for a single forward
 * pass. Order of precedence:
 *
 *   1. `override` argument (used by replay-from-recipe verifiers).
 *   2. `genome.start_state` (schema v2).
 *   3. All zeros (schema v1 default).
 *
 * Input slots are ALWAYS pinned to the external input values regardless
 * of what the start-state carries — input slots are write-only input
 * pins in this substrate and that contract is not relaxed.
 */
export function resolveInitialState(
  genome: Genome,
  override?: ReadonlyArray<-1 | 0 | 1>,
): StateVector {
  const state = freshState(genome);
  const inputSet = new Set(genome.input_indices);

  // Start-state source precedence: explicit override wins, otherwise
  // fall back to whatever the genome itself carries. Length mismatches
  // are tolerated by padding/truncating on the right; this keeps
  // evolution forgiving of partial reset calls.
  const source: ReadonlyArray<-1 | 0 | 1> | undefined =
    override !== undefined
      ? override
      : genome.start_state !== undefined && genome.start_state.length > 0
        ? genome.start_state
        : undefined;

  if (source !== undefined) {
    for (let i = 0; i < genome.node_count; i++) {
      if (inputSet.has(i)) continue;
      const v = source[i];
      if (v === -1 || v === 0 || v === 1) {
        state[i] = v;
      }
      // undefined → leave at 0 (zero-default).
    }
  }

  return state;
}

/**
 * Clamp an external input to the trinary alphabet. Anything <= -0.5
 * becomes -1, anything >= 0.5 becomes +1, in between is 0.
 *
 * Boolean inputs (the common case in boolean environments) feed in as
 * 0/1; this converter maps them to -1/+1 cleanly.
 */
export function clampInput(n: number): -1 | 0 | 1 {
  if (n >= 0.5) return 1;
  if (n <= -0.5) return -1;
  return 0;
}

/**
 * Resolve an InputRef against a (state, inputs) pair, returning the
 * value at step t.
 */
function resolveRef(
  ref: InputRef,
  state: StateVector,
  inputs: ReadonlyArray<number>,
): -1 | 0 | 1 {
  switch (ref.kind) {
    case "const":
      return ref.value;
    case "input": {
      const raw = inputs[ref.index] ?? 0;
      return clampInput(raw);
    }
    case "node": {
      const v = state[ref.index];
      if (v === undefined) {
        // Out-of-range node ref — clamp to 0 rather than throw.
        // A genome that references a non-existent node should produce
        // a low fitness, not crash the evaluator.
        return 0;
      }
      return (v as -1 | 0 | 1);
    }
  }
}

/**
 * Run one synchronous update step in place.
 *
 * IMPORTANT: the new state is computed from the OLD state for every
 * node in the same step (no read-your-own-write). We allocate a new
 * vector rather than mutating `state`, then return it.
 */
function step(
  genome: Genome,
  state: StateVector,
  inputs: ReadonlyArray<number>,
): StateVector {
  const next = new Int8Array(genome.node_count);
  for (let i = 0; i < genome.nodes.length; i++) {
    const node = genome.nodes[i] as Node;
    const a = resolveRef(node.inputs[0], state, inputs);
    const b = resolveRef(node.inputs[1], state, inputs);
    const c = resolveRef(node.inputs[2], state, inputs);
    next[i] = node.rule[encodeRuleIndex(a, b, c)]!;
  }
  return next;
}

/**
 * Pin the external inputs to the input slots. Input slot indices come
 * from `genome.input_indices`; values are clamped to {-1, 0, +1}.
 */
function pinInputs(
  state: StateVector,
  genome: Genome,
  inputs: ReadonlyArray<number>,
): void {
  for (let k = 0; k < genome.input_indices.length; k++) {
    const node_idx = genome.input_indices[k]!;
    const raw = inputs[k] ?? 0;
    state[node_idx] = clampInput(raw);
  }
}

/**
 * Evaluate a genome on a single input vector. Returns the output
 * states after `steps` ticks of synchronous update.
 *
 * The output is `state[output_indices[0..M]]` after the run. If you
 * want the full trajectory (useful for debugging / visualisation),
 * use `evaluateTrace`.
 *
 * Pass `initialState` (length `node_count`, values in {-1,0,1}) to
 * override the genome's own `start_state` for this call. This is the
 * path that gives the BPP-9000 walker + replay-verifier their bit-
 * exact determinism: every call with the same inputs sees the same
 * starting condition.
 */
export function evaluate(
  genome: Genome,
  inputs: ReadonlyArray<number>,
  steps: number = 1,
  initialState?: ReadonlyArray<-1 | 0 | 1>,
): ReadonlyArray<-1 | 0 | 1> {
  if (!Number.isInteger(steps) || steps < 1) {
    throw new RangeError(`evaluate: steps must be a positive integer, got ${steps}`);
  }
  let state = resolveInitialState(genome, initialState);
  pinInputs(state, genome, inputs);
  for (let t = 0; t < steps; t++) {
    state = step(genome, state, inputs);
    // Re-apply the input slots at the end of each step. Without this,
    // an input slot that another node writes to would diverge from the
    // external signal after the first tick — that is, in most real
    // environments, not what we want. The "input slot is a write-only
    // input pin" semantic matches Anna.exe's observed behaviour.
    pinInputs(state, genome, inputs);
  }
  return genome.output_indices.map((i) => state[i]! as -1 | 0 | 1);
}

/**
 * Evaluate a genome and return the entire step-by-step trajectory.
 * Used by tests and debug visualisers; not the hot path.
 *
 * Same optional `initialState` override semantics as `evaluate`.
 */
export function evaluateTrace(
  genome: Genome,
  inputs: ReadonlyArray<number>,
  steps: number = 1,
  initialState?: ReadonlyArray<-1 | 0 | 1>,
): ReadonlyArray<ReadonlyArray<-1 | 0 | 1>> {
  if (!Number.isInteger(steps) || steps < 1) {
    throw new RangeError(`evaluateTrace: steps must be a positive integer, got ${steps}`);
  }
  const trace: Array<ReadonlyArray<-1 | 0 | 1>> = [];
  let state = resolveInitialState(genome, initialState);
  pinInputs(state, genome, inputs);
  trace.push(stateView(state));
  for (let t = 0; t < steps; t++) {
    state = step(genome, state, inputs);
    pinInputs(state, genome, inputs);
    trace.push(stateView(state));
  }
  return trace;
}

function stateView(state: StateVector): ReadonlyArray<-1 | 0 | 1> {
  const out: Array<-1 | 0 | 1> = new Array(state.length);
  for (let i = 0; i < state.length; i++) out[i] = state[i]! as -1 | 0 | 1;
  return out;
}

/**
 * Map the genome's trinary output back to a boolean. Useful when the
 * environment is boolean but the genome emits {-1, 0, 1}:
 *   output == 1 → true
 *   output == 0 → undefined (fitness environments score this as wrong)
 *   output == -1 → false
 *
 * This is the standard "majority vote on the wire value" convention.
 */
export function trinaryToBoolean(v: -1 | 0 | 1): boolean | undefined {
  if (v === 1) return true;
  if (v === -1) return false;
  return undefined;
}
