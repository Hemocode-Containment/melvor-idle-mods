import { expect, it } from 'vitest';
import { readCheckpoint } from '../save/checkpoints/read.ts';
import { decodeSave } from '../save/decode.ts';
import { buildSnapshotFromSave } from '../save/game-adapter.ts';
import { SIMULATION_WORK_LIMIT_MS } from '../worker/protocol.ts';
import type { DetailedMonsterFightResult } from '../../../estimator-core/src/combat-sim.ts';
import { formatFight } from './early.ts';
import { focus, outcome } from './focus.ts';
import { petEstimate, summary } from './measure.ts';
import { inventory } from './inventory.ts';
import { loadCatalog, overview, webConfig } from './scenarios.ts';
import { notes as training } from './training.ts';

it('reconstructs the supplied combat controls at the advertised unlock levels', () => {
  const catalog = loadCatalog();
  const supply = training.flatMap(note => note.claims).find(claim => claim.id === 'combat-guide:supply')!;
  for (const [index, combat, hp] of [[0, 30, 35], [2, 85, 80]] as const) {
    const state = supply.variants[index]!.state;
    const save = decodeSave(readCheckpoint(state.base));
    state.prepare!(save, catalog);
    const { skills } = buildSnapshotFromSave(save, catalog);
    expect(skills['melvorD:Slayer']?.level).toBe(combat);
    expect(skills['melvorD:Hitpoints']?.level).toBe(hp);
    expect(skills['melvorD:Prayer']?.level).toBe(95);
    expect(skills['melvorD:Runecrafting']?.level).toBe(85);
  }
});

it('retains unrun web advice when a separate GP calculation finds a method', () => {
  const catalog = loadCatalog();
  const save = decodeSave(readCheckpoint('fresh'));
  let clock = 0;
  const { snapshot, job, timed } = overview(() => {
    const snapshot = buildSnapshotFromSave(save, catalog);
    clock = SIMULATION_WORK_LIMIT_MS;
    return snapshot;
  }, webConfig, () => clock);
  const { status, context } = focus({ catalog, save, snapshot, timed, config: webConfig }, job, new Set(['gp']));
  expect(timed.phases.gp).toBe('notRun');
  expect(timed.plan.gpComparison).toBeUndefined();
  expect(context?.focused.gpComparison?.active?.gpPerHour).toBeGreaterThan(0);
  expect(outcome('notRun', status.gp)).toEqual({ timed: 'notRun', focused: 'complete', basis: 'focused' });
});

it('does not rank unfinished comparisons', () => {
  expect(outcome('partial', 'partial').basis).toBe('inconclusive');
  expect(outcome('notRun', 'partial').basis).toBe('inconclusive');
});

it('distinguishes blocked, pending, missing and genuinely completed Cape totals', () => {
  expect(summary({ blockers: ['Farming needs seed replacement'] })).toContain('Cape blocked: Farming needs seed replacement');
  expect(summary({ capePending: true })).toContain('Cape calculation pending');
  expect(summary({})).toContain('Cape aggregate not returned');
  expect(summary({ totalExpectedHours: 0, totalActiveHours: 0, totalConcurrentWallHours: 0 })).toContain('Cape 0 h average elapsed');
  expect(summary({ totalExpectedHours: 0, totalActiveHours: 0 })).not.toContain('Cape 0 h');
  expect(summary({ totalExpectedHours: 0, totalActiveHours: 0, totalConcurrentWallHours: 0, blockers: ['unknown'] })).not.toContain('Cape 0 h');
});

it('distinguishes unavailable pet estimates from missing rows and genuine zero hours', () => {
  const identity = { petId: 'pet', petName: 'Pet', sourceKind: 'dungeon' };
  const blocked = { ...identity, blocker: 'No safe clear.' };
  const priced = { ...identity, expectedHours: 0, wallHours: 120 };
  expect(petEstimate(undefined, 'active')).toBe('not present');
  for (const basis of ['active', 'wall', 'expected'] as const) {
    expect(petEstimate(blocked, basis)).toBe('unavailable: No safe clear.');
  }
  expect(petEstimate(priced, 'active')).toBe('0.00 h on average');
  expect(petEstimate(priced, 'wall')).toBe('120.00 h on average');
  expect(petEstimate(priced, 'expected')).toBe('0.00 h expected');
  expect(petEstimate({ ...identity, expectedHours: 2 }, 'wall')).toBe('2.00 h on average');
});

it('does not turn unresolved or manual-first-clear fights into repeat-farming rates', () => {
  for (const eligibility of ['unresolved', 'unsafe', 'manual-first-clear'] as const) {
    const text = formatFight({ eligibility, safetyReason: 'verification missing', isIdleSafe: true, isViable: true, secondsPerKill: 1 } as DetailedMonsterFightResult);
    expect(text).toContain(`eligibility ${eligibility}: verification missing`);
    expect(text).toContain('repeat-farm rate unavailable');
    expect(text).not.toContain('s/kill');
  }
});

it('rejects a missing second note even when the canonical source is present', () => {
  const split = '| FAQ | Various | [Combat](./faq-combat.md); [Bank](./faq-skilling-and-bank.md) | [86183](https://wiki.melvoridle.com/index.php?title=FAQ&oldid=86183) |';
  expect(() => inventory([{ stem: 'faq-combat', claims: [], exclusions: [{ section: 'Controls', reason: 'Not an estimate' }] }], split))
    .toThrow(/unaccounted note faq-skilling-and-bank/);
});
