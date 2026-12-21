/**
 * Seeded RNG helpers for GROW experiments.
 *
 *   The engine seeds each run with a fresh integer so that:
 *     - Two runs of the same recipe produce different curves
 *       (good for the user)
 *     - Replaying a specific experiment by its stored seed
 *       reproduces the same curve byte-for-byte (good for the
 *       share page and for forks)
 *
 *   We use crypto.getRandomValues when available, falling back
 *   to Math.random for environments where it isn't (older
 *   browsers, test harnesses).
 */

export function newSeed(): number {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.getRandomValues === "function"
  ) {
    const buf = new Uint32Array(1);
    crypto.getRandomValues(buf);
    return buf[0]! >>> 0;
  }
  return Math.floor(Math.random() * 0x100000000) >>> 0;
}
