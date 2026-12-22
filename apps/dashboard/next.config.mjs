/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  transpilePackages: [
    "@aigarth/ui",
    "@aigarth/utils",
    "@aigarth/config",
    "@aigarth/sdk",
  ],
  // Standalone output for the production Docker image.
  output: "standalone",
  // Next 16 promoted serverComponentsExternalPackages out of `experimental`
  // and renamed it to serverExternalPackages.
  serverExternalPackages: ["better-sqlite3"],
  // See apps/web/next.config.mjs for the rationale.
  typescript: {
    ignoreBuildErrors: true,
  },
};

export default nextConfig;
