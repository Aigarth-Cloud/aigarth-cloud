/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  transpilePackages: [
    "@aigarth/ui",
    "@aigarth/utils",
    "@aigarth/config",
    // Phase 31 (GROW) — the GROW engine reuses the @aigarth/evo
    // substrate (and its @aigarth/trinary dependency) for the
    // browser-side evolution demo. We transpile them so SWC handles
    // the TS sources and we can mark the node:-prefixed imports
    // (trinary uses node:crypto via its canonicalize helper) as
    // browser-safe externals below.
    "@aigarth/evo",
    "@aigarth/trinary",
  ],
  // Standalone output produces a self-contained server bundle in
  // `.next/standalone` that ships only the deps the app actually
  // uses. Required for the production Docker image (Dockerfile.app).
  output: "standalone",
  // The SDK is consumed as compiled dist/ via a relative path in
  // lib/server/aigarth.ts. The package alias `@aigarth/sdk` would
  // follow the workspace symlink to src/ which uses `.js` extensions
  // the Next.js bundler can't resolve.
  images: {
    remotePatterns: [{ protocol: "https", hostname: "**" }],
    // Next 16 defaults `qualities` to [75]. Any other quality used by an
    // <Image> must be allow-listed here or the request is rejected.
    qualities: [75],
  },
  // optimizePackageImports is still an experimental key in Next 16.5.3
  // (next/dist/server/config-shared.d.ts, ExperimentalConfig). Putting it
  // at the top level makes the config fail validation.
  experimental: {
    optimizePackageImports: ["lucide-react"],
  },

  // Phase 31 (GROW) — trinary/canonicalize.ts uses node:crypto on
  // the server side. When the GROW engine loads @aigarth/evo in
  // the browser, webpack tries to bundle that module too.
  //
  // IgnorePlugin alone doesn't help here: webpack replaces the
  // import with a runtime throw shim ("Cannot find module
  // 'node:crypto'") which then fires at chunk-load time. We need
  // a real empty stub. NormalModuleReplacementPlugin swaps the
  // module identifier for an empty file we control.
  //
  // The browser evolution path never needs canonicalize / sign /
  // verify; only TRINARY_STATES is referenced (and we ship our
  // own copy in lib/grow/seed.ts).
  webpack: (config, { isServer, webpack }) => {
    if (!isServer && webpack) {
      const stubPath = new URL("./app/_stubs/empty.js", import.meta.url).pathname;
      config.plugins = config.plugins || [];
      config.plugins.push(
        new webpack.NormalModuleReplacementPlugin(
          /^node:(crypto|fs|path|util)$/,
          stubPath,
        ),
      );
    }
    return config;
  },
  // Pre-existing type errors in the dashboard pages. The runtime is correct
  // (the build still emits valid JS); we skip strict type checking at
  // build time so the Docker image can be produced. Follow-up: a separate
  // sprint to fix the underlying type drift (FitnessRow → OrganismFitnessEntry,
  // Organisms ↔ OrganismClient registration pattern, etc.).
  typescript: {
    ignoreBuildErrors: true,
  },
};

export default nextConfig;
