import type { AnalysisGoal, CompletionEstimatePlan, OverviewResult } from '@melvor-idle-mods/estimator-core';
import { SearchBudgetExceeded } from '../../../estimator-core/src/search-budget.ts';
import { analysisGoalKey } from '../worker/protocol.ts';
import { focus, outcome, type Focus } from './focus.ts';
import type { Claim, Observation, Phase, Variant } from './model.ts';
import { identify, loadCatalog, reconstructScenario, scenarios, type Trial } from './scenarios.ts';

export interface Measurement extends Observation {
  scenario: number;
  limits: string[];
  goals: string[];
  lost?: string;
}

export interface Audit {
  results: Map<Variant, Measurement>;
  states: string[];
}

function finite(value: number) {
  if (!Number.isFinite(value)) throw Error(`Nonfinite measurement: ${value}`);
  return Number(value.toFixed(3));
}

/** Describe a pet estimate without treating a blocked row as a zero-hour result. */
export function petEstimate(row: NonNullable<CompletionEstimatePlan['petRows']>[number] | undefined, basis: 'active' | 'wall' | 'expected'): string {
  if (!row) return 'not present';
  if (row.expectedHours === undefined) return `unavailable: ${row.blocker}`;
  const hours = basis === 'wall' ? row.wallHours ?? row.expectedHours : row.expectedHours;
  return `${hours.toFixed(2)} h ${basis === 'expected' ? 'expected' : 'on average'}`;
}

export function summary(plan: Partial<CompletionEstimatePlan>) {
  const gp = plan.gpComparison?.active;
  const pet = plan.petFarms?.active;
  const max = plan.skillcapes?.max;
  const blocked = Boolean(plan.blockers?.length);
  const pending = Boolean(plan.capePending);
  const complete = !blocked && !pending && plan.totalExpectedHours !== undefined &&
    plan.totalActiveHours !== undefined && plan.totalConcurrentWallHours !== undefined;
  return [
    complete ? `Cape ${finite(plan.totalExpectedHours!)} h average elapsed, ${finite(plan.totalActiveHours!)} h active` : 'Cape average unavailable',
    blocked && `Cape blocked: ${plan.blockers!.join('; ')}`,
    pending && 'Cape calculation pending',
    !complete && !blocked && !pending && 'Cape aggregate not returned',
    complete && plan.unlockRoadmap && `unlock order: ${plan.unlockRoadmap.map(step => step.name).join(' → ') || 'none returned'}`,
    gp && `${gp.name} ${finite(gp.gpPerHour)} GP/h active${plan.gpComparison?.searchStopped ? ' (partial scan, not a winner)' : ''}`,
    pet && `${pet.petName} via ${pet.method}, ${finite(pet.expectedHours)} h average${plan.petFarms?.searchStopped ? ' (partial scan, not a winner)' : ''}`,
    max && `Max: ${max.searchStopped === 'safe' ? 'safe route stopped, prefix only' : max.route.blockedBy ?? `${finite(max.route.elapsedHours)} h elapsed`}${max.searchStopped === 'manual' ? ', manual comparison stopped' : ''}; first action: ${max.route.steps[0]?.action ?? 'none'}`,
  ].filter(Boolean).join('; ');
}

function statuses(values: Record<string, string>) {
  return Object.entries(values).map(([phase, value]) => `${phase} ${value}`).join(', ');
}

function describeState({ timed, snapshot, bank, focused, focusedBank, focusedSkills }: NonNullable<Focus['context']>, status: Focus['status']) {
  const skillCount = (skills: OverviewResult['skills']) => skills.reduce((n, s) => n + (s.locked || s.reached ? 2 : s.targets.length), 0);
  return [
    `${snapshot.gamemodeName}, ${snapshot.gp} GP. **Timed:** ${statuses(timed.phases)}. ${summary(timed.plan)}; bank: ${bank.recommended.label}; ${skillCount(timed.skills)}/${timed.skills.length * 2} stock targets settled, locked or reached.`,
    `**Separate jobs:** ${statuses(status)}. ${summary(focused)}${focusedBank ? `; bank: ${focusedBank.recommended.label}` : ''}${focusedSkills ? `; ${skillCount(focusedSkills)} stock targets evaluated, locked or reached` : ''}`,
  ].join('\n\n');
}

function limitFor(phase: Phase, timed: OverviewResult, focused: Focus) {
  const state = phase === 'bank' ? timed.phases.roadmap : phase === 'max' ? 'notRun' : timed.phases[phase];
  if (state === 'running' || state === 'pending') return `${phase} pending`;
  const stopped = (phase === 'gp' || phase === 'routes') && (timed.phases.gp !== 'complete' || timed.plan.gpComparison?.searchStopped)
    || phase === 'pets' && timed.plan.petFarms?.searchStopped;
  const { basis } = outcome(stopped ? 'partial' : state, focused.status[phase]);
  return basis === 'inconclusive' ? `${phase} cutoff or not run` : undefined;
}

function measure(trial: Trial, scenario: number, focused: Focus, lost?: string): Measurement {
  const { variant, claim } = trial;
  const context = focused.context;
  if (!context) return {
    scenario, goals: [], lost, limits: ['methods'], issue: 'inconclusive',
    result: 'Direct comparison unavailable.', planner: 'See the timed result; no independent ranking.',
    reason: 'The separate method index did not finish. Do not consume an incomplete candidate set.',
  };
  const goals: string[] = [];
  const limits: string[] = [];
  const analysis = (goal: AnalysisGoal) => {
    const answer = context.analysis(goal);
    const key = analysisGoalKey(goal);
    goals.push(`${key} ${answer ? 'complete' : 'inconclusive'}`);
    if (!answer) limits.push(key);
    return answer;
  };
  let observation: Observation;
  try {
    observation = variant.measure({ ...context, adapterLoss: lost, analysis });
  } catch (error) {
    if (!(error instanceof SearchBudgetExceeded)) throw error;
    return {
      scenario, goals, lost, limits: [...limits, 'supply'], issue: 'inconclusive',
      planner: 'See the recorded overview; the separate supply frontier did not settle.',
      result: 'Supply search reached the independent work limit.',
      reason: 'No supplier ranking or self-sourced comparison is established.',
    };
  }
  if (!observation.result?.trim() || !observation.planner?.trim()) throw Error('Missing measurement or planner disposition');
  for (const text of Object.values(observation)) {
    if (typeof text === 'string' && /\b(?:NaN|Infinity)\b|∞/.test(text)) throw Error(`Nonfinite measured quantity: ${text}`);
  }
  for (const phase of claim.phases) {
    const limit = limitFor(phase, context.timed, focused);
    if (limit) limits.push(limit);
  }
  if (claim.phases.includes('roadmap')) {
    const plan = context.timed.plan;
    if (plan.blockers?.length) limits.push(`Cape blocked: ${plan.blockers.join('; ')}`);
    if (plan.capePending) limits.push('Cape calculation pending');
    if (!plan.blockers?.length && !plan.capePending &&
        (plan.totalExpectedHours === undefined || plan.totalActiveHours === undefined || plan.totalConcurrentWallHours === undefined))
      limits.push('Cape aggregate unavailable');
  }
  return { ...observation, scenario, lost, goals, limits };
}

export function runClaims(claims: Claim[]): Audit {
  const states: string[] = [];
  const results = new Map<Variant, Measurement>();
  if (!claims.some(c => c.variants.length)) return { states, results };
  const catalog = loadCatalog();
  const groups = scenarios(claims, catalog);
  for (const group of groups) {
    const { trials, save, config } = group;
    const first = trials[0]!;
    const number = states.length + 1;
    console.error(`State ${number}/${groups.length}: ${first.claim.id} [${first.variant.label}], ${trials.length} comparisons`);
    const { snapshot, job, timed } = identify(first, () => reconstructScenario(group, catalog));
    const losses = trials.map(trial => identify(trial, () => trial.variant.state.verify?.(snapshot, save) || undefined));
    const needed = new Set(trials.flatMap(trial => trial.claim.phases));
    const focused = identify(first, () => focus({ save, config, snapshot, catalog, timed }, job, needed));
    states.push(identify(first, () => focused.context ? describeState(focused.context, focused.status) :
      `Timed: ${statuses(timed.phases)}. ${summary(timed.plan)}. Focused method index partial; dependent work notRun.`));
    trials.forEach((trial, i) => {
      results.set(trial.variant, identify(trial, () => measure(trial, number, focused, losses[i])));
    });
  }
  const expected = claims.reduce((sum, c) => sum + c.variants.length, 0);
  if (expected !== results.size) throw Error(`Expected ${expected} distinct executed variants, measured ${results.size}`);
  return { states, results };
}
