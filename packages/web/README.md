# Cape of Completion Estimator Web App

Import an exported Melvor Idle v1.3.1 save to check your Base Game Cape of Completion progress and compare bank-slot upgrades. The app runs entirely in your browser. Your save stays on your device, and you do not need to sign in.

## Reading the estimate

- Times are averages, not guarantees. **Pending** means the route is still being calculated. **Unavailable** means a required step lacks a verified method, cost, or outcome. The app lists the blockers instead of showing a subtotal as the time to finish.
- A verified next stretch can appear without a total. Check the setup, supplies, and stopping condition before starting. Repeated combat requires an idle-safe setup. Expansion rewards can shorten a route, but expansion completion does not count toward the Base Game goal.
- You can analyze a skill or find supplies while other searches are running. **Best route found so far** can change as the search continues. A route that stops changing is not necessarily the fastest possible route.
- **Pause** keeps the current search. **Resume** continues it. Switching browser tabs pauses background work without undoing a manual pause. Running a new estimate replaces the previous search.

## Commands

```bash
npm install
npm run -w @melvor-idle-mods/web dev     # local dev server
npm run build:web                        # emits static packages/web/dist/
npm run -w @melvor-idle-mods/web preview # preview the production build locally
```

## GitHub Pages Deployment

The Vite configuration in `packages/web/vite.config.ts` uses `base: "./"`, bundles the simulation pipeline into a module Web Worker, aliases `node:zlib` to a bounded `fflate` shim (16 MB decompression limit), and inflates `packages/web/static/catalog.json.gz.b64` into a content-hashed `dist/assets/catalog-<hash>.json` asset.

Automated verification and deployment are split across two workflows:

- `.github/workflows/ci.yml` runs on pushes, pull requests, and merge groups. After `npm ci`, it runs `npm run ci` to type-check, run tests, build and audit the web app, and build the separate checkpoint capture bundle. The checkpoint bundle is not deployed to Pages.
- `.github/workflows/pages.yml` runs on pushes to `main` and manual `workflow_dispatch`, builds and audits `packages/web/dist`, and deploys it through `actions/deploy-pages`.
- Enable **Settings -> Pages -> Build and deployment -> Source: GitHub Actions** once in the repository settings so the `deploy` job can publish.

## Static Catalog (`packages/web/static/catalog.json.gz.b64`)

The committed catalog (`format: "cape-catalog-v2"`) is a frozen Melvor Idle v1.3.1 artifact with no mod data and no character state, stored as gzipped base64 text (~303 KB) to keep the repository lightweight. During `vite build`, a plugin inflates the archive into `dist/assets/catalog-<hash>.json` (3.28 MB minified, about 237 KB gzipped over HTTP), preventing stale-cache mismatches if the catalog schema is extended later.

Regenerate `packages/web/static/catalog.json.gz.b64` from a logged-in Melvor Idle session:

1. Run `npm run -w @melvor-idle-mods/web build:catalog-capture` to emit `packages/web/dist-catalog-capture/catalog-capture.js`.
2. Paste that bundle into the Melvor Idle page DevTools console.
3. Run `CapeCatalogCapture.captureCapeCatalog()` to download `catalog.json`.
4. Minify, gzip, and base64-encode it into `packages/web/static/catalog.json.gz.b64` and commit the updated file.

Capture the `data` registries on Character Select (with no character loaded) so shop purchase state stays static, and merge the extra modifier and equipment templates from a loaded save with expansions active.

## Architecture and Layout

- `packages/save-parser/` (`@melvor-idle-mods/save-parser`) holds the shared browser-safe binary save decoder and `estimateBankCapacity` math used by `packages/web`.
- `src/save/decode.ts` enforces input size bounds and delegates decoding to `@melvor-idle-mods/save-parser`.
- `src/save/modifiers.ts` aggregates scoped active modifiers (equipment, conditional item charges, prayers, active potions with remaining charges, Agility courses, pets, shop upgrades, mastery bonuses, Astrology, verified Summoning synergies, Township seasons, and active Cartography POIs).
- `src/save/game-adapter.ts` reconstructs a Game-like adapter (including Into the Mist passive-slot unlock detection and Passive-slot item checks) and calls the shared `captureCompletionSnapshot` from `@melvor-idle-mods/estimator-core`.
- `src/advice/bank-slot.ts` lists bank-space sources and their requirements. It ranks immediate claims and supported purchases separately from sources with unknown acquisition times.
- `src/worker/sim.worker.ts` executes decoding, snapshot building, bank-slot analysis, and chunked unlock-roadmap simulation off the main thread with retryable catalog loading and schema validation.
- `src/ui/` renders the pinned 5-category Summary panel, unsupported-mode warnings, accessible breakaway tabs, client-side table search filters, and automatic `prefers-color-scheme` dark mode using safe DOM APIs.
- `src/shims/` maps `node:zlib` to a bounded streaming `fflate` shim and blocks accidental `node:fs` or `node:path` imports in browser builds.
