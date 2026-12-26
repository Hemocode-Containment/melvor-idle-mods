# Cape of Completion Estimator Web App

This standalone, client-side web app estimates Base Game Cape of Completion time and ranks bank-slot upgrades for exported Melvor Idle v1.3.1 saves. All decoding, snapshot reconstruction, and simulations run locally inside a browser Web Worker, so save files never leave the visitor's device and the site requires no sign-in or server runtime.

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

- `.github/workflows/ci.yml` runs on pushes, pull requests, and merge groups, executing `npm ci`, `npm run typecheck`, `npm test`, `npm run build:web`, and a bundle audit verifying `dist/index.html`, a content-hashed minified catalog (`dist/assets/catalog-*.json`), no unhashed `dist/catalog.json`, and zero `node:*` imports.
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
- `src/advice/bank-slot.ts` ranks all Melvor Idle v1.3.1 bank-space paths (unclaimed bank tokens, GP and Into the Abyss AP shop slots, Agility Pillars, Astrology `Rosaniya`, Archaeology Museum milestones, Cartography Hex Mastery bonuses, save-aware Township tasks, and Elemental God Dungeon chests).
- `src/worker/sim.worker.ts` executes decoding, snapshot building, bank-slot analysis, and chunked unlock-roadmap simulation off the main thread with retryable catalog loading and schema validation.
- `src/ui/` renders the pinned 5-category Summary panel, unsupported-mode warnings, accessible breakaway tabs, client-side table search filters, and automatic `prefers-color-scheme` dark mode using safe DOM APIs.
- `src/shims/` maps `node:zlib` to a bounded streaming `fflate` shim and blocks accidental `node:fs` or `node:path` imports in browser builds.
