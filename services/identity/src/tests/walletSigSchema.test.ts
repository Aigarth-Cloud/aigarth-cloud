/**
 * Message-signature schema floor — follow-up to GHSA-5hr7-mv78-qhvh.
 *
 * In production a kind:"message" signature must be the real 64-byte SchnorrQ
 * length (~86 base64url chars), so a short blob is rejected at the schema boundary
 * before it ever reaches the verifier. Outside production the floor stays permissive
 * so non-production test fixtures are not over-constrained. (The unverified "dev
 * stub" path itself was removed in #21.)
 */

import { describe, it, expect } from "vitest";
import { messageSigMinChars } from "../services/walletAuth.js";

describe("messageSigMinChars", () => {
  it("requires the real 64-byte signature length in production", () => {
    expect(messageSigMinChars("production")).toBe(86);
  });

  it("stays permissive outside production for test fixtures", () => {
    expect(messageSigMinChars("development")).toBe(32);
    expect(messageSigMinChars("test")).toBe(32);
    expect(messageSigMinChars(undefined)).toBe(32);
  });
});
