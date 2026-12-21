/**
 * Regression tests: the 32-byte "dev stub" signature path in
 * verifyQubicSignature() must NOT authenticate in production, and must
 * be opt-in only in non-production.
 *
 * Background: the wallet sign-in endpoint (POST /v1/auth/wallet/finish,
 * kind:"message") runs this verifier. An ungated 32-byte stub that
 * returns { valid: true } is an authentication bypass — Qubic addresses
 * are public, so anyone could mint a session for any wallet-auth account
 * by sending a 32-byte blob plus the public address (no private key, no
 * signature). These tests pin the gate shut by default.
 *
 * The stub path returns before any K12/SchnorrQ crypto, so these tests
 * need no keypair or WASM module: a regex-valid 60-char address suffices.
 */

import { describe, it, expect, afterEach } from "vitest";
import { verifyQubicSignature } from "../lib/qubic.js";

// Regex-valid 60-char A-Z address. verifyQubicSignature only regex-checks
// the address before the stub branch, so this placeholder is sufficient.
const ADDR = "A".repeat(60);
const MSG = new TextEncoder().encode(
  "Aigarth sign-in\nAddress: " + ADDR + "\nNonce: abc",
);
const SIG_32 = new Uint8Array(32); // 32 zero bytes — the stub trigger

const PREV_ENV = process.env.NODE_ENV;
const PREV_OPT = process.env.ALLOW_UNVERIFIED_WALLET_SIG;

afterEach(() => {
  // Restore env so test order can't leak the gate open.
  if (PREV_ENV === undefined) delete process.env.NODE_ENV;
  else process.env.NODE_ENV = PREV_ENV;
  if (PREV_OPT === undefined) delete process.env.ALLOW_UNVERIFIED_WALLET_SIG;
  else process.env.ALLOW_UNVERIFIED_WALLET_SIG = PREV_OPT;
});

describe("verifyQubicSignature — 32-byte dev-stub gate", () => {
  it("rejects a 32-byte stub by default (no opt-in), not production", async () => {
    delete process.env.ALLOW_UNVERIFIED_WALLET_SIG;
    process.env.NODE_ENV = "development";
    const r = await verifyQubicSignature(ADDR, MSG, SIG_32);
    expect(r.valid).toBe(false);
    expect(r.reason).toBe("bad_signature_format");
  });

  it("rejects a 32-byte stub in production even WITH the opt-in set", async () => {
    process.env.NODE_ENV = "production";
    process.env.ALLOW_UNVERIFIED_WALLET_SIG = "1";
    const r = await verifyQubicSignature(ADDR, MSG, SIG_32);
    expect(r.valid).toBe(false);
    expect(r.reason).toBe("bad_signature_format");
  });

  it("accepts a 32-byte stub ONLY in non-production WITH the explicit opt-in", async () => {
    process.env.NODE_ENV = "development";
    process.env.ALLOW_UNVERIFIED_WALLET_SIG = "1";
    const r = await verifyQubicSignature(ADDR, MSG, SIG_32);
    expect(r.valid).toBe(true);
    expect(r.reason).toBe("stub_unverified");
  });

  it("rejects a 32-byte stub in test env without the opt-in", async () => {
    process.env.NODE_ENV = "test";
    delete process.env.ALLOW_UNVERIFIED_WALLET_SIG;
    const r = await verifyQubicSignature(ADDR, MSG, SIG_32);
    expect(r.valid).toBe(false);
    expect(r.reason).toBe("bad_signature_format");
  });

  it("still rejects a wrong-length (non-32, non-64) signature as bad_signature_format", async () => {
    process.env.NODE_ENV = "development";
    process.env.ALLOW_UNVERIFIED_WALLET_SIG = "1";
    const r = await verifyQubicSignature(ADDR, MSG, new Uint8Array(33));
    expect(r.valid).toBe(false);
    expect(r.reason).toBe("bad_signature_format");
  });
});
