import { createCurrentMethodsJob, type CurrentMethods } from './current-methods.ts';
import { projectCollection } from './items-sim.ts';
import { createSkillcapeAdviceSession, type CapeProgress } from './skillcape-routes.ts';
import { createRoutedUnlockJob, ownedExpansionAlternatives } from './unlocks.ts';
import type { CategoryEstimate, CompletionEstimatePlan, CompletionSnapshot, EstimatorConfig, UnlockRecommendation } from './types.ts';

export interface CompletionEvidence {
  skills: string[];
  mastery: string[];
  items: string[];
  monsters: string[];
  pets: string[];
}

/** The overview can display counts before it has a funded route. Missing time is not zero. */
export function progressCategories(categories: CategoryEstimate[], evidence: CompletionEvidence): CategoryEstimate[] {
  return categories.map(({ key, label, current, maximum }) => {
    const count = { key, label, current, maximum };
    if (current >= maximum) return { ...count, remainingActiveHours: 0, remainingWallHours: 0 };
    const notes = evidence[key][0];
    return notes ? { ...count, notes } : count;
  });
}

function priceRoute(initial: CompletionEstimatePlan, snapshot: CompletionSnapshot, methods: CurrentMethods,
  progress: CapeProgress, scale: number): CompletionEstimatePlan {
  let nextStretch = progress.next;
  const categories = initial.categories.map(category => ({ ...category }));
  const blockers = new Set([
    ...snapshot.expansion?.unavailableBaselineEvidence ?? [],
    ...snapshot.expansion?.unavailableActiveEffects ?? [],
  ]);
  if (!snapshot.isSupportedMode) blockers.add(snapshot.unsupportedReason ?? 'This game mode has no verified completion rules.');
  const counts = snapshot.currentProgress;
  const collection = projectCollection(snapshot, methods, progress, {
    items: counts.itemsMax - counts.itemsCurrent,
    monsters: counts.monstersMax - counts.monstersCurrent,
    pets: counts.petsMax - counts.petsCurrent,
  });
  if (collection.overlapBlocker) blockers.add(collection.overlapBlocker);
  let active = 0;
  for (const row of categories) {
    if (row.current >= row.maximum) continue;
    let work: number | undefined;
    let wall = 0;
    let issue = row.notes;
    switch (row.key) {
      case 'skills':
        work = progress.skillsHours;
        wall = progress.skillsWallHours ?? 0;
        if (work === undefined && issue) blockers.add(issue);
        issue = progress.blocker ?? issue ?? 'Not every remaining skill has a funded path to level 99.';
        break;
      case 'mastery':
        work = progress.masteryHours;
        issue = progress.masteryBlocker ?? issue ?? 'Remaining mastery needs verified pool spending and supplies after training.';
        break;
      case 'items':
      case 'monsters':
      case 'pets': {
        const part = collection[row.key];
        wall = part.wallHours ?? 0;
        nextStretch ??= part.next;
        if (!part.blocker) work = part.hours;
        issue = part.blocker ?? issue;
        break;
      }
    }
    if (work === undefined || !Number.isFinite(work) || !Number.isFinite(wall)) {
      row.notes = issue ?? `${row.label}: remaining time could not be verified.`;
      blockers.add(row.notes);
      continue;
    }
    delete row.notes;
    row.remainingActiveHours = work;
    row.remainingWallHours = wall;
    active += work;
  }
  const result: CompletionEstimatePlan = { ...initial, categories, capePending: false, unlocksPending: false,
    nextStretch: snapshot.isSupportedMode && !snapshot.expansion?.unavailableActiveEffects?.length ? nextStretch : undefined,
    computedAt: initial.computedAt + 1 };
  const purchased = collection.pets.purchasedPetIds;
  if (purchased && initial.petRows) {
    result.petRows = initial.petRows.map(row => purchased.includes(row.petId)
      ? { petId: row.petId, petName: row.petName, sourceKind: row.sourceKind, expectedHours: 0 }
      : row);
  }
  if (blockers.size) result.blockers = [...blockers];
  else {
    delete result.blockers;
    result.totalActiveHours = active;
    const petWait = collection.pets.wallHours ?? 0;
    result.totalConcurrentWallHours = Math.max(progress.concurrentHours ?? 0, petWait);
    result.totalExpectedHours = Math.max(active * scale, progress.skillsWallHours ?? 0, petWait);
  }
  return result;
}

/** Do not expose a ledger's internal void checkpoints as result publications. */
function* advance(work: Generator<void, CapeProgress>): Generator<undefined, CapeProgress> {
  for (;;) {
    const step = work.next();
    if (step.done) return step.value;
    yield;
  }
}

/** Score only complete, funded counterfactuals. Each replay starts at the original save. */
export function* projectCape(initial: CompletionEstimatePlan, snapshot: CompletionSnapshot, config: EstimatorConfig,
  methods: CurrentMethods): Generator<CompletionEstimatePlan | undefined, CompletionEstimatePlan> {
  const scale = 24 / Math.max(1, Math.min(24, config.dailyUptimeHours));
  const session = createSkillcapeAdviceSession(snapshot, methods, config, { comparison: { rows: [] } }, { includeRoutedUnlocks: false });
  const progress = yield* advance(session.capeProgress());
  const baseline = priceRoute(initial, snapshot, methods, progress, scale);
  const before = baseline.totalExpectedHours;
  if (before === undefined || before === 0 || !progress.skillsHours) return baseline;
  yield { ...baseline, unlocksPending: true };
  let winner = baseline;
  const rank = (id: string, name: string, setup: string[], trial: CompletionEstimatePlan) => {
    const after = trial.totalExpectedHours;
    if (after === undefined || !(after < winner.totalExpectedHours!)) return;
    const saved = before - after;
    const rec: UnlockRecommendation = { id, name, category: 'Funded upgrade', acquisitionHours: 0, earlyPenaltyHours: 0,
      grossTimeSavedHours: saved, netTimeSavedHours: saved, prerequisites: setup,
      rationale: 'Faster on the same remaining Base Game goals using only resources available now.',
      navTarget: { kind: 'shop', label: name } };
    winner = { ...trial, bestLongTermUnlock: rec, unlockRoadmap: [{ step: 1, id, name,
      category: rec.category, acquisitionHours: 0, netTimeSavedHours: saved, cumulativeSavedHours: saved,
      projectedTotalHours: after, rationale: rec.rationale, navTarget: rec.navTarget }] };
  };
  if (config.routeDetours !== false) {
    const job = createRoutedUnlockJob(snapshot, config);
    while (!job.stepBatch(0)) yield;
    for (const upgrade of job.finalize()) {
      yield;
      const alternative = yield* advance(session.capeProgress(upgrade));
      if (alternative.blocker || alternative.skillsHours === undefined) continue;
      const trial = priceRoute(initial, snapshot, methods, alternative, scale);
      if (trial.totalExpectedHours === undefined || trial.totalExpectedHours >= winner.totalExpectedHours!) continue;
      const inputs: string[] = [];
      let upfrontGp = 0;
      for (const cost of upgrade.prerequisites) {
        if (cost.kind === 'gp') upfrontGp += cost.quantity;
        if (cost.kind === 'slayerCoins') inputs.push(`${cost.quantity} Slayer Coins`);
        if (cost.kind === 'item') inputs.push(`${cost.quantity} × ${snapshot.items[cost.itemId]?.name ?? cost.itemId}`);
      }
      trial.nextStretch = { action: upgrade.name, quantity: 1, setup: upgrade.setup, inputs, upfrontGp,
        stop: `After unlocking ${upgrade.name}, switch to ${alternative.next?.action ?? 'the remaining Base Game objectives'}.` };
      rank(upgrade.id, upgrade.name, upgrade.setup, trial);
      yield { ...winner, unlocksPending: true };
    }
    // A complete ordinary trial enters the same competition before the paid Superior.
    // A blocked ordinary trial cannot serve as the comparison.
    let ordinaryBlocked = false;
    for (const alternative of ownedExpansionAlternatives(snapshot)) {
      if (alternative.id === 'buy-superior-fishing-cape' && ordinaryBlocked) continue;
      const index = createCurrentMethodsJob(alternative.snapshot, config);
      while (!index.stepBatch(0)) yield;
      const equipped = createSkillcapeAdviceSession(alternative.snapshot, index.methods, config, { comparison: { rows: [] } }, { includeRoutedUnlocks: false });
      const trial = priceRoute(initial, alternative.snapshot, index.methods, yield* advance(equipped.capeProgress()), scale);
      if (alternative.id === 'owned-fishing-cape' || alternative.id === 'buy-fishing-cape') {
        ordinaryBlocked = trial.totalExpectedHours === undefined;
      }
      if (trial.nextStretch) trial.nextStretch = {
        ...trial.nextStretch, setup: [...alternative.setup, ...trial.nextStretch.setup],
        upfrontGp: trial.nextStretch.upfrontGp + (alternative.upfrontGp ?? 0),
      };
      rank(alternative.id, alternative.name, alternative.setup, trial);
      if (winner.bestLongTermUnlock?.id === alternative.id) yield { ...winner, unlocksPending: true };
    }
  }
  return winner;
}
