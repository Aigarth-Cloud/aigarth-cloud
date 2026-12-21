import { defineConfig } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";

/**
 * Root ESLint flat config.
 *
 * Next.js 16 removed `next lint`, so linting now runs through the ESLint
 * CLI. A flat config is required from ESLint 9 onwards, and
 * `eslint-config-next@16` ships its rules in flat-config form.
 *
 * One config at the root covers the whole workspace: ESLint searches
 * ancestor directories for the config file, so `eslint .` inside
 * apps/web and `eslint src` inside packages/* all resolve to this file.
 */
export default defineConfig([
  {
    ignores: [
      "**/node_modules/**",
      "**/.next/**",
      "**/.turbo/**",
      "**/dist/**",
      "**/out/**",
      "**/coverage/**",
      "**/next-env.d.ts",
    ],
  },
  ...nextVitals,
  {
    // The files glob has to match the one eslint-config-next uses to
    // register the react-hooks plugin. A rule override with no `files`
    // key applies to every file, and ESLint rejects a plugin rule in a
    // config object where that plugin is not registered.
    files: ["**/*.{js,jsx,mjs,ts,tsx,mts,cts}"],
    rules: {
      // eslint-config-next@16 pulls in eslint-plugin-react-hooks v7, whose
      // recommended set turns set-state-in-effect into an error. The
      // existing codebase predates that rule, so it stays a warning until
      // the affected components are migrated.
      "react-hooks/set-state-in-effect": "warn",
    },
  },
]);
