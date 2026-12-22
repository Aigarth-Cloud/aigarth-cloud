/**
 * Message-signature schema floor — follow-up to GHSA-5hr7-mv78-qhvh.
 *
 * A `kind:"message"` signature must be the real 64-byte SchnorrQ length
 * (86 base64url chars). The floor is flat: it does not relax outside
 * production, because there is no legitimate signature shorter than that
 * and a control that weakens in non-production is how the original
 * "dev stub" bypass shipped. The unverified stub path itself was removed
 * entirely in #21, so the 32-char case is now only ever an attack.
 *
 * These tests exercise the schema boundary directly (safeParse), which is
 * where a short blob is rejected before it can reach the verifier.
 */

import { describe, it, expect } from "vitest";
import { WalletFinishSchema, MESSAGE_SIG_MIN_CHARS } from "../services/walletAuth.js";

// Regex-valid 60-char A-Z address.
const ADDR = "A".repeat(60);
const NONCE = "nonce-abcdefgh";

/** 32 bytes base64url — the former "dev stub" length. */
const STUB_SIG = "A".repeat(43);
/** 64 bytes base64url — a real SchnorrQ signature length. */
const REAL_SIG = "A".repeat(86);

const messageBody = (signature: string) => ({
  kind: "message" as const,
  address: ADDR,
  signature,
  nonce: NONCE,
});

describe('WalletFinishSchema — kind:"message" signature floor', () => {
  it("uses the real 64-byte signature length", () => {
    expect(MESSAGE_SIG_MIN_CHARS).toBe(86);
  });

  it("rejects the 32-byte dev-stub length at the schema boundary", () => {
    const r = WalletFinishSchema.safeParse(messageBody(STUB_SIG));
    expect(r.success).toBe(false);
  });

  it("accepts a real 64-byte SchnorrQ signature length", () => {
    const r = WalletFinishSchema.safeParse(messageBody(REAL_SIG));
    expect(r.success).toBe(true);
  });

  it("applies the same floor whatever NODE_ENV is", () => {
    const before = process.env.NODE_ENV;
    try {
      for (const env of ["production", "development", "test", undefined]) {
        if (env === undefined) delete process.env.NODE_ENV;
        else process.env.NODE_ENV = env;
        expect(WalletFinishSchema.safeParse(messageBody(STUB_SIG)).success).toBe(false);
        expect(WalletFinishSchema.safeParse(messageBody(REAL_SIG)).success).toBe(true);
      }
    } finally {
      if (before === undefined) delete process.env.NODE_ENV;
      else process.env.NODE_ENV = before;
    }
  });

  it("leaves the transaction path alone", () => {
    const r = WalletFinishSchema.safeParse({
      kind: "transaction",
      address: ADDR,
      signedTx: "TX".repeat(60),
      nonce: NONCE,
    });
    expect(r.success).toBe(true);
  });
});
