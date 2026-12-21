/**
 * @aigarth/sdk/x402
 *
 * Entry point for the Phase 30 x402 paid-request helper. Re-exports
 * the protocol types and the standalone paid-call dispatcher.
 *
 *   import { payAndCall, QubicSigner, previewChallenge } from "@aigarth/sdk/x402";
 *
 * Stable surface for v1:
 *   - payAndCall()        — the 402 → sign → retry dispatcher
 *   - previewChallenge()  — quote a challenge body without persisting
 *   - QubicSigner         — Phase 30 reference signer (placeholder body;
 *                           Phase 31 swaps the on-chain tx shape)
 *   - X402PaymentSigner   — interface for custom per-chain signers
 *
 * Wire types (Challenge, Receipt, PaymentEnvelope) are exported by
 * name so SDK consumers can `import type { Receipt } from "@aigarth/sdk/x402"`.
 */

export {
  payAndCall,
  previewChallenge,
  encodeX402Header,
  decodeX402Header,
} from "./signer.js";

export { QubicSigner } from "./qubic.js";

export type {
  X402NetworkId,
  X402Asset,
  X402Scheme,
  X402SchemeRequirements,
  X402Challenge,
  X402PaymentEnvelope,
  X402Receipt,
  X402PaymentSigner,
  PayAndCallArgs,
  PayAndCallResult,
} from "./signer.js";
