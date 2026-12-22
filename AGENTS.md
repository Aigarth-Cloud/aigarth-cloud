# Aigarth Cloud — Project Agent Notes

These notes apply to this repo only.

## Build & run

- All services run from the repo root via `pnpm dev` (turbo)
- Apps: `apps/web` (port 3003), `apps/dashboard` (port 4000)
- Services: identity (7001), qubic (7002), compute (7003), gateway (7004), billing (7005), ann (7006), marketplace (7007), tissue (7008), dataset (7009), economy (7010), training (7011)
- Infrastructure: postgres 5432, redis 6379, nats 4222, minio 9000, mailhog 1025/8025 — managed by `infrastructure/docker-compose.yml`
- The `aigarth-node-chat` example (`examples/node-chat`) is a standalone demo, not part of `pnpm dev`. Run it separately with `pnpm --filter aigarth-node-chat dev` (or `node server.mjs` directly).
- The dashboard has a live `/services` page that pings all 18 targets in parallel
- `services/training` (port 7011) is the Phase 19C training orchestrator. It auto-bridges to `services/compute` (port 7003) for capacity and `services/ann` (port 7006) for version auto-publish. Mode switch: `TRAINING_COMPUTE_MODE=stub|http`

- **Internal-token pattern (Phase 18 closeout)** — Service-to-service calls on `/v1/internal/*` (e.g. `services/ann` retrain-scan, `services/economy` wallet-by-user) require a bearer token whose value matches `INTERNAL_TOKEN` on the target service. The dev default is `internal_dev_token_change_me`. Both `services/identity` and `services/economy` set it. Rotate before any non-dev environment.

## Toolchain (upgraded 2026-12-21 — everything off EOL)

| What | Was | Now | Notes |
| --- | --- | --- | --- |
| Node | 20 (EOL 2026-04-30) | 26.15.1 (Active LTS) | `node:26-bookworm-slim`, EOL 2029-04-30 |
| npm | 10 (bundled with Node 20) | 11.21.3 (bundled with Node 26) | |
| pnpm | 9.12.3 | 12.30.1 | installed with npm, corepack is gone in Node 25+ |
| Next.js | 14.2.15 (EOL, no security fixes) | 16.5.3 (Active LTS) | |
| React / React DOM | 18.3.1 | 19.3.1 | |
| ESLint | 8.57.1 | 9.39.5 | flat config, see below |
| TypeScript | 5.6.2 | 5.9.3 | pinned by `eslint-config-next@16` (`<6.1.0`) |
| Vitest | 2.1.9 | 5.1.2 | |
| zod | 3.23 / 3.25 | 4.6.7 | every 3.x is inside the unbounded-issues advisory |
| Fastify | 4.29.1 | 5.12.10 | fastify 4 has no patched release for any of its advisories |
| drizzle-orm | 0.42.0 | 0.45.4 | SQL injection via unescaped identifiers |

Rules that come with the upgrade:

- **pnpm 12 reads its settings from `pnpm-workspace.yaml`, not from a `pnpm` field in `package.json`.** `allowBuilds` replaces `onlyBuiltDependencies`, and `overrides` (the advisory pins) live there too.
- **corepack cannot install pnpm 12 anywhere now.** On the Windows dev box it fails with "Cannot find matching keyid" (the bundled corepack carries stale signing keys), and Node 25+ removed the corepack binary from the Node distribution entirely, so a `node:26` image has no corepack at all. Use `npx --yes pnpm@12.30.1` locally and `npm install -g pnpm@12.30.1` in the Dockerfiles, which is what `Dockerfile.app`, `Dockerfile.service` and `Dockerfile.migrate` do now. A `corepack enable && corepack prepare` step in a `node:26` build dies with exit 127.
- **The build stage needs a C/C++ toolchain.** `node:26-bookworm-slim` ships no Python and no compiler, and `better-sqlite3` falls back to node-gyp for the Node 26 ABI, so the builder stage installs `python3 make g++ ca-certificates` before `pnpm install`. Without it the install step dies in node-gyp.
- **Next 16 removed `next lint`.** The apps run `eslint .` against the new root `eslint.config.mjs` flat config. `next build` and `next dev` pass `--webpack`: `apps/web` has a custom webpack config that stubs the `node:(crypto|fs|path|util)` imports for the browser (the GROW engine loads `@aigarth/evo` client-side), and Next 16 fails the build when a webpack config is present without that flag.
- **Next 16 renamed `apps/web/middleware.ts` to `apps/web/proxy.ts`** and the exported function from `middleware` to `proxy`. The async-request migration also applies: `params` and `searchParams` are Promises, `cookies()` and `headers()` are async, and `getSession()` / `setSession()` / `clearSession()` / `getAigarth()` in `apps/web/lib/server/` are async.
- **zod 4 API changes:** `z.record()` needs both a key and a value schema (`z.record(z.string(), z.unknown())`); the `errorMap` option is gone (`z.enum(values, { error: "..." })`); `z.string().uuid()` is now strict about version and variant, so the version-0 identifiers the services use are `z.guid()`.
- **Fastify 5 moved the plugin line with it:** `@fastify/jwt` 10, `@fastify/cookie` 11, `@fastify/cors` 11, `@fastify/helmet` 13, `@fastify/multipart` 10. The `@fastify/jwt` 8 line pulled `fast-jwt` 4.0.5, which carries three critical auth advisories; v10 pulls `fast-jwt` 6.
- **`pnpm audit` must stay at zero.** The advisory pins live in the `overrides` block of `pnpm-workspace.yaml`; each one is commented with the advisory it clears.
- **`better-sqlite3` 13 needs Node-API 10**, so the floor is Node 22.14.0 (the `engines.node` field says so). 11.x could not be used: its C++ source does not compile against Node 26's V8 (`v8::Object::GetPrototype` and `v8::Context::GetIsolate` are gone). A dev box on Node 22.13.0 loads the module and then segfaults the moment it opens a database, so upgrade Node before running the web app locally.

## Production deploy (VPS 187.124.35.93)

The live site is `aigarth.cloud` (marketing + customer dashboard) and `command.aigarth.cloud` (project tracker), served by the host's shared Traefik at `/docker/traefik` via the `traefik.enable=true` docker labels.

- **A stopped `aigarth-web` makes `aigarth.cloud` return 404, not 502.** Traefik still matches the router but has no live backend, so it serves its own 404. Check `docker ps -a --filter name=aigarth` before debugging DNS or TLS.
- **Only these images exist on the VPS:** `aigarth/{web,dashboard,identity,gateway,ann,work,founding}`. The compose file lists 12 services, but `qubic`, `billing`, `marketplace`, `tissue`, `dataset`, `economy`, `compute` and `training` have **no image on the host** — `docker compose up -d` for those fails on image pull.
- **Minimal live set** (enough for the marketing site, dashboard, auth and the ANN pages): `postgres redis identity gateway ann web dashboard`. Measured at ~0% CPU and ~225 MB total.
- **The live set is small on purpose, not by neglect.** Aigarth Cloud is pre-release and still in an early experimental phase: there are no production customers, no SLA, and the host does not have the CPU or memory budget to run the whole stack. `billing`, `marketplace`, `compute`, `dataset`, `tissue`, `economy`, `training`, `work` and `qubic` are built from the same code but are switched off. **A finding in one of those is a defect in the codebase, not a live exposure**, and it still gets fixed before that service ships. A finding in `identity`, `gateway`, `ann`, `web` or `dashboard` is live and is urgent.
- **Leave `aigarth-work` down** unless the work queue is needed: it runs the scheduler + challenger tickers (`SCHEDULER_TICK_MS`, `CHALLENGER_TICK_MS` in `.env.production`) and is the stack's CPU burner. `compute` and `training` are the other heavy pair.
- Bring-up command:
  `cd /opt/aigarth && docker compose --env-file /opt/aigarth/.env.production -f infrastructure/docker-compose.production.yml up -d postgres redis identity gateway ann web dashboard`
- Access: `ssh -i ~/.ssh/aigarth-deploy root@187.124.35.93`. Deploy root is `/opt/aigarth`; the secrets file is `/opt/aigarth/.env.production` (chmod 600). Ship helpers live in `scripts/ship-web-only.ps1` and `scripts/build-web-only.ps1`.
- The deployed `aigarth/web` image was rebuilt on 2026-12-22 from `main` (see the web build context section below). `/` serves the GROW landing (Phase 31) and the operator marketing landing is at `/home`.

## Web image build context (2026-12-21 — the marketing site went dark)

- **The GROW work is committed and merged.** It used to live only in a snapshot (`/opt/aigarth/build/bpp-refresh-20261215`) and in the local working copy, so the web image had to be built from a hand-copied context. Branch `deploy/web-upgrade-2026-12` carried the live web content (the GROW experience, the BPP9000 campaign pages, the newsletter, `packages/evo`, `packages/evo-wasm`) merged with the upgraded toolchain, and it is now in `main` as PR #27. **Build the web image from a clean worktree of `main`**: `git worktree add --detach /opt/aigarth/build/src-web origin/main`.
- **The service images come from `main` too.** The temporary `upgrade/node26-next16-2026-12` branch is gone; `main` carries the upgrade, the GROW content and the security fixes together: `git worktree add --detach /opt/aigarth/build/src-services origin/main`. `/opt/aigarth/build/deploy-identity.sh <tag>` does the fetch, worktree, build, pre-deploy file-set diff, rollback tag and container recreate in one step, and `/opt/aigarth/build/build-web-from-main.sh <tag>` does the same for the web image.
- **Diff the route sets before shipping.** A web deploy that drops a route is a 404 in production, not a build error. Compare the routes in the new image against the running one before recreating the container.
- **Use the `aigarth-builder` buildx instance.** The `default` builder does not share its cache, so a build on the wrong instance is slow but still correct: `docker buildx build --builder aigarth-builder --platform linux/amd64 --build-arg SERVICE=identity -f Dockerfile.service -t aigarth/identity:<tag> --load .`
- **Do not build from `/opt/aigarth-cloud` directly.** That clone carries locally patched Dockerfiles that predate the upgrade. Use a detached worktree of `origin/main` instead.
- **Rollback tags:** the previous image is kept as `aigarth/<app>:rollback-<date>`, so a bad deploy is one `docker tag` plus `docker compose up -d --no-deps --force-recreate <app>` away. That is what the 2026-12-21 rollback used.
- **The upgrade shipped on 2026-12-21, the security rebuild on 2026-12-22.** `aigarth/{web,dashboard,identity,gateway,ann}:latest` point at the Node 26 images: the 2026-12-21 build made `:node26`, and the 2026-12-22 rebuild made `:node26c` for `web` and `identity` from `main`. Rollback tags: `aigarth/<app>:rollback-2026-12-21d` (pre-upgrade) and `aigarth/<app>:rollback-2026-12-22` (post-upgrade, pre-security-rebuild). The deploy command is `docker compose --env-file /opt/aigarth/.env.production -f /opt/aigarth/infrastructure/docker-compose.production.yml up -d --no-deps --force-recreate <app>`. The `ann` image gained the execution router that `main` has and the running image did not, so it was a feature gain, not a regression.
- **Never overwrite the deploy copy of the compose file.** The one on the VPS has drifted from the repo (it carries an extra `hosted-core` service). Back it up, edit the repo copy, and deploy with the repo copy only when the change is compose-wide.

## Doc path convention (important)

When seeding docs into the tracker (`apps/dashboard/src/lib/repo.ts` `upsertDoc`):
- Use `../../docs/...` paths — relative to `apps/dashboard/scripts/`
- The docs detail page (`/docs/[slug]`) and `seed.ts` follow this convention
- The unique constraint is on `path`; mixing `../../docs/PRD.md` with `docs/PRD.md` creates duplicates
- If duplicates appear, run `apps/dashboard/scripts/dedupe-docs.cjs` — it canonicalizes paths, dedupes by title, and renumbers `ord` 0..N-1

## pnpm + workspace packages

- `.npmrc` has `node-linker=isolated` and `shamefully-hoist=false` — strict dep isolation
- Every package that `require`s a module must declare it as a dep, including build-time-only modules (e.g. `tailwindcss-animate` is required by `packages/config/tailwind/preset.cjs`, so it lives in `packages/config/package.json` deps, not just `apps/dashboard`)
- For workspace packages in Next.js, import the SDK via a relative path to the dist (`../../../../packages/sdk/dist/index.js`) instead of the `@aigarth/sdk` alias — the alias follows the workspace symlink to `src/` which has `.js` extensions Next's bundler can't resolve

## apps/web tsconfig: ES2017 target

- `apps/web/tsconfig.json` extends `tsconfig.base.json` but overrides `target: "ES2017"`.
- That means **no BigInt literals** (`0n`, `26n`) in apps/web lib code. Wrap with `BigInt(0)` / `BigInt(26)` instead.
- `packages/sdk`, `services/*`, `packages/aigarthpool` are fine — they target ES2022+.
- Real gotcha hit: `apps/web/lib/wallet/snap.ts` (Phase 21) — `setBigInt64(64, 0n, true)` failed typecheck, had to use `BigInt(0)`.
- `packages/sdk` ships ESM dist with `.js` extensions stripped via `scripts/strip-js-extensions.mjs` (runs in `pnpm build`)

## Service build gotchas (Phase 28 — VPS halving deploy)

Three pre-existing tsconfig / package.json bugs blocked every Node service from booting on first ship. All fixed; do not undo without re-reading this section.

- **`packages/config/tsconfig/node.json` MUST override `noEmit: false`.** It extends `tsconfig/base.json` which sets `noEmit: true` (correct for typecheck, wrong for runtime emit). The override is the line `"noEmit": false` in `compilerOptions` of `node.json`. Without it, every service's `pnpm build` (`tsc`) exits 0 with no output → image has no `dist/index.js` → container fails with `Cannot find module '/app/dist/index.js'`.
- **`packages/utils` MUST have a `build` script and exports that point to `dist/`, not `src/*.ts`.** Node cannot run `.ts` files. The package used to ship `main: "./src/index.ts"` and `exports: { ".": "./src/index.ts" }` — fixed to `dist/index.js` with a `"build": "tsc"` script. If you see `ERR_UNKNOWN_FILE_EXTENSION ".ts" for /app/node_modules/.../@aigarth/utils/src/strings.ts`, this is the cause.
- **Trinary (and SDK) source files MUST use `.js` extensions on relative imports.** The base tsconfig has `module: ESNext` + `moduleResolution: bundler`, so tsc preserves source imports as-written. Trinary's source had `from "./state"` everywhere, producing a dist with no `.js` extensions, which Node ESM cannot resolve (`ERR_MODULE_NOT_FOUND` on `./state`). The fix is in source: 5 files in `packages/trinary/src/` were updated to `from "./state.js"`. The `strip-js-extensions.mjs` post-build step in both `packages/trinary/` and `packages/sdk/` is now a no-op — the rationale (Next.js's bundler used to break on `.js` in workspace packages) is obsolete as of Next.js 14+. If you need to re-introduce the strip for some package, also re-add `.js` to its source so `pnpm deploy` produces an importable dist.

The compose on the VPS ships these fixes. Rebuilding from a fresh local clone without these in place will reproduce the crash-loops.

## Web app build gotchas (2026-11-07 — stale CSS deploy)

- **`Dockerfile.app` MUST NOT reuse the old `next-cache` / `turbo-cache` mount ids.** The 2026-11 deploy shipped an image whose CSS bundle was older than its HTML: the stylesheet had no `.container-wide`, `.justify-self-center` or `.backdrop-blur-xl`, so the header's `grid-cols-[1fr_auto_1fr]` never applied and the logo, nav and "Built on Qubic" badge collapsed on top of each other. The persistent `.next/cache` mount under a fixed id served the old stylesheet. The ids are now `next-cache-v2-${APP}` and `turbo-cache-v2` — do not go back to the v1 ids.
- **A marketing page's chrome lives in `apps/web/app/(marketing)/layout.tsx`.** That layout renders `MarketingNav`, `MarketingFooter`, `ThemeSelector`, `AssistantWidget`, `GoogleAnalytics` and `AlphaDisclaimer`. If a page shows no nav and no footer, the layout was clobbered — not the CSS.
- **Root routing is Phase 31:** `/` redirects to `/grow` (the GROW experience, which brings its own `GrowNav`); the operator marketing landing is at **`/home`**. The old image served the marketing landing at `/`; that ended on 2026-11-07.
- **Deploy path for a web-only change:** build the image on the VPS (the laptop is not the build machine), then `docker tag` + `docker compose up -d --no-deps --force-recreate web`. The previous image is kept as `aigarth/web:rollback-<date>` for one-command rollback.
- **`next build` fails on Windows at the standalone step.** Compilation and route generation succeed, then `writeStandaloneDirectory` dies with `EPERM: operation not permitted, symlink ...` because `output: "standalone"` copies the traced tree using symlinks that Windows blocks without Developer Mode. This is an environment limit, not a code fault: the app still builds on the VPS (Linux). For local verification use `pnpm --filter @aigarth/web dev` and curl the routes.

## Live data on marketing pages (Next fetch cache)

Any page that shows a *live* number reads a service through the SDK. Next 16 caches `fetch` by default, so an SDK read that looks live is actually served from the fetch cache and keeps returning the first response even after the service changes or dies.

- **Live reads MUST set `cache: "no-store"` on the fetch.** The SDK resource methods do not expose that option, so use the escape hatch: `client.request(path, { method: "GET", cache: "no-store" }, client.services.ann)`. `client.services` is public.
- **Segment config alone is not enough.** `export const dynamic = "force-dynamic"` on a route handler does not stop the inner fetch from being cached. Only the per-fetch `cache: "no-store"` does.
- **How to tell a cached read from a real one:** a real failed fetch to a down service takes ~500ms and errors; a cached hit returns in ~5ms. Check `latencyMs` in the response.
- **Separate the two consumers.** A polled API route wants `no-store` (fresh every request). A page render can leave caching on, because Next revalidates it on the same window and the client takes over on hydration.

## BPP-9000 campaign pages

- `/bpp9000` is the campaign landing page; `/bpp9000/contribute` is the "where to contribute compute by mining" guide. Both live under `apps/web/app/(marketing)/bpp9000/`.
- **Protocol facts and platform numbers must stay separate.** Documented chain facts (epoch 224, 676 Computors, the 50/50 split) live in `apps/web/lib/bpp9000/campaign.ts` with a source link on each one. Platform numbers (networks published, calls served) are fetched live in `apps/web/lib/bpp9000/live.ts` and served by `apps/web/app/api/public/bpp9000/route.ts`.
- **Never present a platform number as a chain number.** The counters strip says so in a footnote. A rung on the campaign board is only marked done when a public source says it happened.
- The live layer never throws. When the ANN service is down it returns `status: "offline"` with empty totals and a note, and the page says the registry did not answer instead of showing a stale number.

## Auth flow

- Identity service issues JWTs at `/v1/auth/login` and `/v1/auth/signup`
- Apps/web stores the JWT in an HttpOnly + SameSite=Lax + 7-day-TTL cookie named `aigarth_session`
- Edge middleware (`apps/web/proxy.ts`, renamed from `middleware.ts` in Next 16) guards `/dashboard/*` (redirects to `/login?next=...`) and bounces authed users from `/login` and `/signup` back to `/dashboard`
- All server-side state changes go through API route handlers, NOT server actions — the `next-flight-action-entry-loader` has stricter import rules and the workspace-package + `.js`-extensions combo breaks it
- The `aigarth_session` cookie name matches the identity service's own cookie, so SSO works if both share a domain in production
- **Wallet sign-in accepts only real 64-byte SchnorrQ signatures.** `verifyQubicSignature()` has no unverified path: a signature that is not exactly 64 bytes is rejected in every environment, and there is no opt-in variable and no "paste an address" fallback (GHSA-5hr7-mv78-qhvh). The in-browser vault produces a real signature, so nothing depends on a dev stub.
- **The request schema carries a flat 86-character floor** (`MESSAGE_SIG_MIN_CHARS` in `services/identity/src/services/walletAuth.ts`). 64 bytes is exactly 86 base64url characters, so a shorter signature is refused at the schema with 400 `Invalid input` before it reaches the verifier. The floor is the same in production, staging and preview on purpose: a control that relaxes outside production is the same shape as the bug it replaces.
- **The identity service needs `NODE_ENV: production` in production.** It is pinned in `infrastructure/docker-compose.production.yml`. Anything that keys off `NODE_ENV` in that service assumes production is set explicitly.

## SDK resource module pattern

- Every resource extends `BaseResource(client, baseURL)` which carries a per-service URL
- `client.request<T>(path, init, baseURL?)` is the public escape hatch for unwrapped routes
- Type field names match the server response (snake_case: `total_credit_qubic`, `secret_last4`, `full_key`) — not the OpenAI-style camelCase convention
- QUBIC amounts come as strings; divide by 1_000_000 for display

## Time-to-Ship standard

Every phase delivery report (in `docs/deliveries/phase-N-delivery.md`) must include:
- Active build time
- SP velocity (min/SP)
- Breakdown table
- Comparison to prior phases

## Mojibake + em-dash hygiene

The public site copy is UTF-8, but some files have double-corrupted sequences
from a Latin-1 / Windows-1252 round-trip. Watch for these signatures:
- `â€` (em-dash `—`, en-dash `–`, smart quotes, ellipsis, bullet, arrows)
- `âˆ'` (minus sign `−` — 7 bytes, triple corruption)
- `â‰ˆ` (almost equal `≈`)
- `âŒ˜` (command `⌘` — Windows-1252, 5 bytes)
- `â­` (star `★` — Windows-1252, 5 bytes)
- `Â·` (middle dot `·` — double corruption, 4 bytes)
- `Â°` (degree `°`), `Â±` (plus-minus `±`)

Tooling:
- `apps/web/scripts/scan-mojibake.ps1` — quick scan of `app/(marketing)/*.tsx`
  for the `C3 A2` ("â") prefix
- `apps/web/scripts/fix-mojibake.ps1` — byte-level fix script; covers all
  patterns above. Scans the whole `apps/web` tree (not just marketing).
  Includes the rare 8-byte em-dash-with-trailing-smart-quote pattern.

**Em-dash policy**: copy should be em-dash-free. ` — ` (space em-dash space)
in user-facing strings is replaced with `: ` (colon) by convention, but
manual review is required for the awkward cases:
- `: and|or|but Y` — use `, and|or|but Y` (Oxford comma)
- `X: it/this/there Y` — use `X. It/This/There Y` (period)
- `AIs: List, items: verb` — split the two colons, e.g.
  `AIs, including List, items, all verb-ing`

The 2026-08-05 sweep removed 302 em-dashes + 7 mojibake instances across
66 files. If a future pass surfaces more awkward colons, they came from an
em-dash replacement — fix them with the rules above.

## Blog posts

The public blog lives at `apps/web/app/(marketing)/blog/_posts.tsx`
(source) + `apps/web/app/(marketing)/blog/page.tsx` (index) +
`apps/web/app/(marketing)/blog/[slug]/page.tsx` (route). All three
read from the same `POSTS` array. When you add a new post, add it
to all three (or to a shared `posts.tsx` that the three import).

### Byline (default: "Aigarth Cloud Team")

- New project-level posts (vision, engineering deep-dives, halving
  markers, build-in-public, product launches) **default to
  `author: "Aigarth Cloud Team"`**. The blog reads as a team
  publication, not a personal one.
- Named bylines (`"Marcus Tao"`, `"Sana Okonkwo"`, etc.) are still
  used when the post is genuinely authored by a specific named
  contributor. Reserve for guest posts, partner posts, and
  research write-ups where the individual's name carries the
  signal.
- Do not reintroduce `"Wesley Gervais, founder"` or any variant of
  `"X, founder"` on new or existing posts. The team owns the blog.
- The blog index (`page.tsx`) and the post body (`_posts.tsx`) must
  match. Update both when you change a byline.

### Voice (default: "we", not "I")

- Even Build-in-Public and "how we work" posts run in **plural
  first-person**. The reader sees the byline as the team; the
  body should match.
- "I" is reserved for genuinely personal reflections outside the
  blog (a CV, a personal note, a 1:1 post). On the blog, use
  "we" for the team, "the founder" / "our founder" for the
  single-person role, and "the team" when you want to emphasise
  the collective action over the individuals.
- Common softenings when an "I" sneaks in:
  - `"I want to be honest about how Aigarth is built."`
    → `"We want to be honest about how Aigarth is built."`
  - `"What I actually do"` → `"What we actually do"`
  - `"By myself, that would be 2 to 3 days of coding."`
    → `"By a single developer, that would be 2 to 3 days of coding."`
  - `"I spend maybe 10% of my time typing and 90% reviewing."`
    → `"The founder spends maybe 10% of their time typing and 90% reviewing."`
- Pronouns to check after every post: `I`, `my`, `me`, `myself`,
  `mine`. A grep over the post body for `\b(I|my|me|myself|mine)\b`
  should return zero matches except in quoted reader-address text
  (`"you would actually say"` etc., which is fine).
- Body voice also follows the rest of the brand-voice rules
  (`docs/BRAND-VOICE.md`): em-dashes become colons, no abstract
  nouns, no "Web3" framing, plain English, small uppercase labels
  under plain-English headlines.

### Categories

The `category` enum is locked to:
`"Engineering" | "Product" | "Research" | "Vision" | "Build in public"`.
Use cases and ecosystem posts live on their own pages
(`/use-cases/...`), not on the blog.
