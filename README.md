# Melvor Idle Mods

This monorepo hosts a standalone, client-side Cape of Completion estimator for Melvor Idle v1.3.1, plus the shared packages that power it. The web app runs entirely in the browser, so exported save strings never leave the visitor's device.

## Repository layout

```text
melvor-idle-mods/
├── .agents/references/    # Melvor Idle v1.3.1 mechanics references
├── .github/workflows/     # CI and GitHub Pages deployment
└── packages/
    ├── estimator-core/    # Shared Base Game Cape of Completion simulation engine
    ├── save-parser/       # Browser-safe save decoder and bank capacity math
    └── web/               # Static GitHub Pages web app (Vite, Web Worker)
```

## Commands

Run these from the repository root:

```bash
npm install
npm run typecheck
npm test
npm run test:integration   # requires untracked local example_save.txt
npm run build:web
npm run audit:web
npm run ci
npm run -w @melvor-idle-mods/web dev
npm run -w @melvor-idle-mods/web preview
```

Enable the repository-local pre-commit hook (which runs `npm run ci` to mirror GitHub Actions) once per clone:

```bash
git config core.hooksPath .githooks
```

GitHub Actions required checks remain the merge gate, because contributors can opt out of or skip local hooks.

See [packages/web/README.md](packages/web/README.md) for the catalog format and web app architecture.

## Testing

Every unit test and lifecycle hook must finish in under one minute. `vitest.config.ts` enforces this limit with `testTimeout: 60_000` and `hookTimeout: 60_000`, and Vitest fails any test that hits the timeout. Do not override a unit test timeout above 60 seconds. If a test legitimately takes too long to finish in under one minute, simplify it, refactor it, or move it to an integration test (`*.integration.test.ts`).

Do not skip tests (no `.skip`, `.skipIf`, or `.todo`). Remove unnecessary tests, or move tests that depend on external or untracked local fixtures into `*.integration.test.ts` and run them with `npm run test:integration` (`vitest.integration.config.ts`). Unit tests default to `environment: "node"`; add `// @vitest-environment happy-dom` only in files that use DOM globals.

## GitHub Pages

The `Deploy Web App to GitHub Pages` workflow publishes `packages/web/dist` on every push to `main`. Enable it once under `Settings -> Pages -> Build and deployment -> Source: GitHub Actions` so the deploy job has permission to publish.

## License

This repository is licensed under the GNU General Public License v3.0. See [LICENSE](LICENSE) for the full text.
