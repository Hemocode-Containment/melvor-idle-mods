# Agent Instructions

## Melvor Idle Wiki References

Store static Melvor Idle v1.3.1 game mechanics, item/skill rules, and progression data retrieved from the Melvor Idle Wiki in granular, topic-scoped Markdown files under `.agents/references/` (committed to git), indexed in [INDEX.md](.agents/references/INDEX.md).

### Workflow

1. **Reference-first**: Check [INDEX.md](.agents/references/INDEX.md) (and `node_modules/melvor-idle-mod-dts` for TypeScript game APIs) before querying the Melvor Idle Wiki (`wiki.melvoridle.com`) or searching the web.
2. **Progressive disclosure**: Read only the specific `.agents/references/<topic>.md` file(s) needed for the current task.
3. **Wiki-to-reference capture**: Whenever a task requires looking up Melvor Idle v1.3.1 facts from the wiki that are missing locally, query the wiki as needed and record the concise, verified facts under `.agents/references/`.
4. **Granularity & normalization**: Keep reference files small and single-purpose. If a file grows large or spans multiple distinct mechanics, break it out and normalize it into narrower topic files, and keep [INDEX.md](.agents/references/INDEX.md) updated as the canonical lookup map.

## Simulation Accuracy

Fix every bug or gap in the simulation as soon as you find it, even when it is unrelated to the current task. Do not defer it or only report it. Keep an unrelated fix in its own commit.

## Testing Standards

1. Every unit test and hook must finish in under 1 minute (`testTimeout: 60_000` and `hookTimeout: 60_000` in [vitest.config.ts](vitest.config.ts)).
2. A timeout is a test failure; never suppress timeouts, retry away hangs, or raise a unit test timeout past 60 seconds.
3. If a test legitimately cannot finish in under 1 minute, simplify it, refactor it, or move it out of the unit test suite into an integration test.
4. Never skip tests (no `.skip`, `.skipIf`, or `.todo`). Remove tests that are no longer needed, or move tests that depend on external or untracked fixtures into `*.integration.test.ts` (run via `npm run test:integration`).
5. Default Vitest tests to `environment: "node"`; add `// @vitest-environment happy-dom` only in test files that require DOM globals.

## Git Commits and Pull Requests (HemoBot)

Use the host `hemobot` CLI (backed by the `hemobot-agent` GitHub App) for publishing commits and opening pull requests in `Hemocode-Containment/melvor-idle-mods`:

1. Keep local commit signing disabled in this repository (`git config --local commit.gpgsign false`); never SSH/GPG-sign local commits when using HemoBot.
2. Work on a `feature/*` branch (specifically `feature/hemobot-<task-slug>` when using `hemobot commit <task-slug> "<message>"`).
3. Commit verified changes locally, then run `hemobot sync` followed by `hemobot publish`.
4. Open or update the pull request with `hemobot open-pr "<title>" "<body>"` (plain, unsectioned PR body).
5. Never bypass HemoBot, read `~/.config/hemobot/` credentials directly, or force-push protected branches.
