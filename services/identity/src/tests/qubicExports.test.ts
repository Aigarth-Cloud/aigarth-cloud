/**
 * Regression test: resolveQubicExports() must find the Qubic library's
 * real exports regardless of how many levels of `default` the runtime's
 * CommonJS interop adds.
 *
 * Why this needs its own test:
 *
 * @qubic-lib/qubic-ts-library is CommonJS. Node's ESM interop adds TWO
 * levels of `default` (ns.default.default.QubicHelper); Vite/vitest adds
 * ONE (ns.default.QubicHelper). The identity service runs on Node ESM in
 * production, so a loader that unwraps exactly one level passes every
 * test in this repo and then throws "QubicHelper is not a constructor"
 * the first time a real 64-byte SchnorrQ signature is verified.
 *
 * That is not hypothetical: it is what the deployed service returned on
 * the first live request that reached the real verification path, after
 * the wallet-auth proxy stopped dropping the `kind` field.
 *
 * The runtime shape cannot be reproduced from inside vitest, so the
 * resolution logic is pinned here with synthetic namespaces instead.
 */

import { describe, it, expect } from "vitest";
import { resolveQubicExports } from "../lib/qubic.js";

// Minimal stand-ins for the real exports. Only their presence and
// identity matter here — the resolver looks for QubicHelper and crypto.
const QubicHelper = function QubicHelper() {} as unknown as new () => {
  getIdentityBytes: (identity: string) => Uint8Array;
  getIdentity: (publicKey: Uint8Array, lowerCase?: boolean) => Promise<string>;
};
const crypto = Promise.resolve({
  K12: () => {},
  schnorrq: { verify: () => 0 },
});

describe("resolveQubicExports", () => {
  it("resolves a single default wrapper (Vite / vitest interop)", () => {
    const resolved = resolveQubicExports({ default: { QubicHelper, crypto } });
    expect(resolved.QubicHelper).toBe(QubicHelper);
    expect(resolved.crypto).toBe(crypto);
  });

  it("resolves a double default wrapper (Node ESM interop, production)", () => {
    const resolved = resolveQubicExports({
      default: { default: { QubicHelper, crypto } },
    });
    expect(resolved.QubicHelper).toBe(QubicHelper);
    expect(resolved.crypto).toBe(crypto);
  });

  it("resolves a triple default wrapper without throwing", () => {
    const resolved = resolveQubicExports({
      default: { default: { default: { QubicHelper, crypto } } },
    });
    expect(resolved.QubicHelper).toBe(QubicHelper);
  });

  it("resolves an unwrapped namespace", () => {
    const resolved = resolveQubicExports({ QubicHelper, crypto });
    expect(resolved.QubicHelper).toBe(QubicHelper);
  });

  it("resolves the real library as loaded by this runtime", async () => {
    const mod = await import("@qubic-lib/qubic-ts-library");
    const resolved = resolveQubicExports(mod);
    expect(typeof resolved.QubicHelper).toBe("function");
    expect(resolved.crypto).toBeTruthy();
  });

  it("throws a clear error when the exports are missing", () => {
    expect(() => resolveQubicExports({ default: { nope: true } })).toThrow(
      /QubicHelper is missing/,
    );
  });

  it("does not loop forever on a self-referencing default", () => {
    const cyclic: Record<string, unknown> = {};
    cyclic.default = cyclic;
    expect(() => resolveQubicExports(cyclic)).toThrow(/QubicHelper is missing/);
  });
});
