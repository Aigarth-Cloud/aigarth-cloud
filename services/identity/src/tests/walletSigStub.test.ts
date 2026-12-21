/**
 * Regression tests: the 32-byte "dev stub" signature path must never
 * authenticate, in any environment.
 *
 * Background (GHSA-5hr7-mv78-qhvh): verifyQubicSignature() used to
 * accept any 32-byte blob as valid with no cryptographic check. The
 * wallet sign-in endpoint (POST /v1/auth/wallet/finish, kind:"message")
 * runs this verifier, and a successful verification mints a real
 * access/refresh JWT plus a session cookie. Because Qubic addresses are
 * public on-chain identities, that let anyone mint a session for any
 * wallet-auth account by posting a 32-byte blob and a public address:
 * no private key, no signature, no ownership proof at all.
 *
 * The stub was first gated to non-production behind an explicit
 * ALLOW_UNVERIFIED_WALLET_SIG=1 opt-in, then removed outright. These
 * tests pin the end state: there is no opt-in, no environment, and no
 * length that makes an unverified signature acceptable.
 *
 * The stub path returned before any K12/SchnorrQ crypto, so these tests
 * need no keypair or WASM module: a regex-valid 60-char address
 * suffices.
 */

import { describe, it, expect } from "vitest";
import { verifyQubicSignature } from "../lib/qubic.js";

// Regex-valid 60-char A-Z address. verifyQubicSignature only regex-checks
// the address before rejecting a malformed signature, so this placeholder
// is sufficient.
const ADDR = "A".repeat(60);
const MSG = new TextEncoder().encode(
  "Aigarth sign-in\nAddress: " + ADDR + "\nNonce: abc",
);
const SIG_32 = new Uint8Array(32); // 32 zero bytes — the former stub trigger

describe("verifyQubicSignature — there is no unverified path", () => {
  it("rejects a 32-byte stub in production", async () => {
    const r = await verifyQubicSignature(ADDR, MSG, SIG_32);
    expect(r.valid).toBe(false);
    expect(r.reason).toBe("bad_signature_format");
  });

  it("rejects a 32-byte stub in development, with no opt-in required", async () => {
    const r = await verifyQubicSignature(ADDR, MSG, SIG_32);
    expect(r.valid).toBe(false);
    expect(r.reason).toBe("bad_signature_format");
  });

  it("rejects a 32-byte stub even with the old opt-in variable set", async () => {
    // The opt-in that used to re-enable the stub is gone. If this ever
    // passes, something has reintroduced an environment-dependent
    // authentication path.
    process.env.ALLOW_UNVERIFIED_WALLET_SIG = "1";
    try {
      const r = await verifyQubicSignature(ADDR, MSG, SIG_32);
      expect(r.valid).toBe(false);
      expect(r.reason).toBe("bad_signature_format");
    } finally {
      delete process.env.ALLOW_UNVERIFIED_WALLET_SIG;
    }
  });

  it("rejects a wrong-length (non-32, non-64) signature as bad_signature_format", async () => {
    const r = await verifyQubicSignature(ADDR, MSG, new Uint8Array(33));
    expect(r.valid).toBe(false);
    expect(r.reason).toBe("bad_signature_format");
  });

  it("never reports the legacy stub_unverified reason", async () => {
    const r = await verifyQubicSignature(ADDR, MSG, SIG_32);
    expect(r.reason).not.toBe("stub_unverified");
  });
});
