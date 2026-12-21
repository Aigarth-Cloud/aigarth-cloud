/**
 * Empty stub for node:crypto / node:fs / node:path / node:util.
 *
 *   Phase 31 (GROW) — @aigarth/evo's `genome.ts` re-exports
 *   TRINARY_STATES from @aigarth/trinary, and @aigarth/trinary's
 *   `dist/index.js` re-exports `canonicalize` which imports
 *   `node:crypto` at the top level. Webpack on the client side
 *   can't resolve `node:` URIs, so the build fails.
 *
 *   We don't actually call canonicalize in the browser — the
 *   GROW engine uses the JS evolvers (evolve, mutate, eval, rng,
 *   genome) which never touch the canonicalize path. Stubbing
 *   node:crypto with this empty module makes webpack happy
 *   without changing runtime behaviour on the client.
 *
 *   Server side: webpack keeps the real node:crypto; nothing
 *   changes. The stub only applies to the client bundle.
 *
 *   See apps/web/next.config.mjs webpack config for the alias.
 */

module.exports = {};
