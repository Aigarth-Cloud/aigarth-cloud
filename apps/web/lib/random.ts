/**
 * Deterministic pseudo-random values.
 *
 * `Math.random()` cannot run during render. The server and the browser
 * each produce their own sequence, so the markup that arrives from the
 * server does not match what the client renders on hydration. React
 * reports that as a hydration mismatch and throws away the server
 * markup.
 *
 * These helpers derive a stable value from a numeric seed instead, so
 * the same seed always yields the same number on both sides. Use the
 * item index as the seed: it is stable across renders and identical on
 * the server and the client.
 */

/** Hash a numeric seed into a float in [0, 1). */
export function seededUnit(seed: number): number {
  const x = Math.sin(seed * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}

/** A number in [min, max) derived from the seed. */
export function seededRange(seed: number, min: number, max: number): number {
  return min + seededUnit(seed) * (max - min);
}
