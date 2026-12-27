# Agent Instructions

## Melvor Idle Simulation References

Document every game mechanic the simulation uses, including item and skill rules and progression data, for Melvor Idle v1.3.1. Keep Markdown topic files under `.agents/references/` in git.

### Workflow

1. **Check the references first.** Start with [INDEX.md](.agents/references/INDEX.md). Read only the relevant topic files and reuse applicable rules. Treat a specific point as missing if the documentation is ambiguous, contradicted, or for another version.
2. **Check the wiki for missing details.** Consult the [Melvor Idle Wiki](https://wiki.melvoridle.com/). Before using a verified fact, record it in the relevant topic and cite the wiki page and section or data key.
3. **Test unresolved behavior in game.** If the wiki leaves a question or conflict unresolved, test it with a synthetic save and document the observation in the topic. Type declarations (`node_modules/melvor-idle-mod-dts`), game scripts, and simulator tests can guide the experiment but cannot replace it.
   - Choose a controlled example that distinguishes the competing explanations. Test only with authorization in isolated slot #8 with cloud writes prevented.
   - Re-import the synthetic save and confirm it reproduces the starting conditions. Include that importable save under `fixtures/saves/` in the same PR. If an unchanged tracked fixture reproduces the example exactly, link its path and revision in both the topic and the PR instead of duplicating it. Never commit personal saves, credentials, or identifying data.
   - Link the fixture in the topic. Record the game version, mode, relevant equipment and modifiers, setup, actions, controls, observed values, conclusion, and scope. Distinguish observations from deductions and estimates.
4. **Maintain the index.** Keep topics small and single-purpose. Split distinct mechanics into narrower files and update [INDEX.md](.agents/references/INDEX.md) for every new or split topic.
5. **Link the evidence.** Trace each correction to its wiki citation or recorded experiment. Link the relevant tracked topics and any new evidence in the PR.

## Simulation Accuracy

Apply these rules to every simulation gap you encounter, including pre-existing and unrelated gaps. No repository-wide audit is required. Fix confirmed errors immediately. Keep each unrelated fix in its own commit.

If evidence is insufficient or you cannot test safely, report the exact unresolved question, the missing evidence, and the affected outputs. Block use of those results until the evidence resolves the question. Continue independent work.

- **Deterministic rules.** Model guarantees and deterministic steps exactly, even in random processes. This includes eligibility, caps, per-event rounding, and guaranteed drops. Show each mathematical deduction and cite its verified premises in the topic. Never guess a missing rule. Neither approval of an assumption nor a documented approximation proves it.
- **Random outcomes.** Prefer exact probabilities and expectations. Label approximations, match verified probabilities as closely as possible, and document the method, inputs, accuracy checks, and limitations. Do not assume independence, a distribution, or rounding order without evidence.
- **Variable payouts.** Apply the game's rounding rule to each possible or sampled payout before averaging. Round average inputs instead only if you prove the results are equivalent.
- **Unknown odds.** Estimate probabilities only from repeated controlled in-game trials using the workflow above. Define one trial and record successes, attempts, sampling conditions, the uncertainty interval and how you calculated it, and how the affected result varies across that interval. Never infer impossibility or a guarantee from zero successes or all successes in a finite sample.
- **When to use an estimate.** Require enough precision for the displayed result and a stable recommendation across plausible probabilities. If evidence falls short, uncertainty materially changes the conclusion, or you cannot rule out measurement bias, continue controlled trials or block the affected result.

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
