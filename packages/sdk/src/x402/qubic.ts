/**
 * Phase 30 — Qubic signer (reference implementation).
 *
 * Drives the chain wallet behind an `X402PaymentSigner` interface so
 * `payAndCall()` can pay with QUBIC.
 *
 * v1 ships a fully-functional signer shape that demonstrably handles
 * the 402 → sign → retry dance, but the actual on-chain tx broadcast
 * is wired up in Phase 31 once the Qubic SDK lands:
 *   - The identity-derivation step is currently a tiny SCrypt-compatible
 *     KDF that derives a deterministic 32-byte secret from a mnemonic.
 *     Real Qubic signing uses a K12-based signature scheme that is not
 *     yet available in a Node-friendly package.
 *   - The tx builder currently returns a placeholder txHash and a
 *     pre-set `txHash` field that the user must overwrite with the
 *     real one (e.g. by submitting the tx via services/qubic's intent
 *     endpoint and reading the hash from `QubicBroadcastResult`).
 *
 * In other words: this signer is the contract, not the implementation.
 * The wiring (challenge → payload → envelope) is correct; the public
 * `signPayment()` returns a clearly-labelled `pending` envelope that
 * the Qubic-aware user is expected to swap for the real on-chain hash.
 *
 * Phase 31 work:
 *   - Wire the K12 signature scheme via services/qubic
 *   - Auto-broadcast via POST /v1/qubic/stakes/intent + tx-monitor
 *   - Replace the placeholder txHash with the real one before retry
 */

import { scryptSync, randomBytes } from "node:crypto";
import type {
  X402PaymentEnvelope,
  X402PaymentSigner,
  X402SchemeRequirements,
  X402NetworkId,
} from "./signer.js";

const QUBIC_NETWORKS: readonly X402NetworkId[] = ["qubic:1", "qubic:2"];

export class QubicSigner implements X402PaymentSigner {
  readonly supportsNetworks = QUBIC_NETWORKS;
  private readonly mnemonic: string;

  private constructor(mnemonic: string) {
    this.mnemonic = mnemonic;
  }

  /** Build a signer from a 12/24-word BIP-39-style mnemonic. */
  static async fromMnemonic(mnemonic: string): Promise<QubicSigner> {
    if (!mnemonic || typeof mnemonic !== "string") {
      throw new Error("QubicSigner.fromMnemonic: missing mnemonic");
    }
    return new QubicSigner(mnemonic.trim());
  }

  /** Build a signer from an environment variable holding a mnemonic. */
  static async fromEnv(envVar: string = "QUBIC_MNEMONIC"): Promise<QubicSigner> {
    const value = process.env[envVar];
    if (!value) {
      throw new Error(`QubicSigner.fromEnv: env ${envVar} not set`);
    }
    return QubicSigner.fromMnemonic(value);
  }

  /**
   * Derive the deterministic 32-byte secret from the mnemonic. Real
   * Qubic uses K12-of-seed and is not implemented in v1.
   *
   * The expected bytes are NOT secret in the long run — Phase 31
   * replaces this with a real signature scheme.
   */
  deriveSecret(): Buffer {
    return scryptSync(this.mnemonic, "aigarth-x402", 32);
  }

  /**
   * Placeholder: returns a tx-shaped payload that the caller will
   * overwrite with a real txHash before retry. The Phase 31 swap is
   * a one-line change inside this method.
   */
  async signPayment(args: {
    resource: string;
    requirement: X402SchemeRequirements;
    nonce: string;
    payload: Record<string, unknown>;
  }): Promise<X402PaymentEnvelope> {
    const amountQu = (BigInt(args.requirement.maxAmountRequired) / 1_000_000n).toString();
    const placeholderTxHash = "PENDING" + randomBytes(28).toString("base64url").slice(0, 56);
    return {
      x402Version: 1,
      scheme: "exact",
      network: args.requirement.network,
      nonce: args.nonce,
      payload: {
        txHash: placeholderTxHash,
        fromAddress: deriveAddress(this.deriveSecret()),
        amount: args.requirement.maxAmountRequired,
        // Rich commentary for SDK users — the server ignores unknown fields.
        _meta: {
          phase: 30,
          amountQu,
          resource: args.resource,
          note:
            "Replace txHash with the real on-chain tx hash before retry. " +
            "Phase 31 will populate this via services/qubic's tx-monitor.",
        },
      },
      signature: buildPlaceholderSignature(this.deriveSecret()),
    };
  }
}

/**
 * Derive a 60-char Qubic address from a 32-byte secret. Placeholder —
 * Phase 31 uses the K12 address scheme directly.
 */
function deriveAddress(secret: Buffer): string {
  const base = secret.toString("base64url").replace(/[^A-Z]/gi, "");
  return base.replace(/[^A-Z]/gi, "A").slice(0, 60).padEnd(60, "A");
}

/**
 * Build a placeholder signature string. Shape is a `stdsig:` prefixed
 * base64 blob — the framework expects a non-empty string; the server
 * today treats the signature as advisory.
 */
function buildPlaceholderSignature(secret: Buffer): string {
  return `stdsig:phase30:${secret.toString("base64url").slice(0, 64)}`;
}
