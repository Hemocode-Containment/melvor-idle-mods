import type { AnalysisGoal, AnalysisResult, CompletionEstimatePlan, OverviewJob, OverviewResult } from '@melvor-idle-mods/estimator-core';
import { createCurrentMethodsJob, type CurrentMethods } from '../../../estimator-core/src/current-methods.ts';
import { createSearchBudget, runSearchBudget } from '../../../estimator-core/src/search-budget.ts';
import { createGpComparisonJob, type CurrentGpResult } from '../../../estimator-core/src/current-gp-comparison.ts';
import { createPetFarmJob } from '../../../estimator-core/src/pets-sim.ts';
import { createCompletionProjectionJob } from '../../../estimator-core/src/planner.ts';
import { createSkillcapeAdviceSession, type SkillcapeAdviceSession } from '../../../estimator-core/src/skillcape-routes.ts';
import { computeBankSlotAdvice } from '../advice/bank-slot.ts';
import { analysisGoalKey, SIMULATION_WORK_LIMIT_MS as limit } from '../worker/protocol.ts';
import type { Context, Phase } from './model.ts';
import { now } from './scenarios.ts';

type Inputs = Pick<Context, 'catalog' | 'config' | 'save' | 'snapshot' | 'timed'>;
type Status = 'complete' | 'partial' | 'notRun';
export interface Focus {
  context?: Context;
  status: Partial<Record<Phase, Status>>;
  analyses: Map<string, AnalysisResult | undefined>;
}

/** Do not drain an unfinished generator via finalize(). */
function finish(job: { stepBatch(ms: number): boolean }, deadline = now() + limit) {
  for (;;) {
    const remaining = deadline - now();
    if (remaining <= 0) return false;
    if (job.stepBatch(Math.min(12, remaining))) return true;
  }
}

function analyze(work: Generator<AnalysisResult | undefined, AnalysisResult>) {
  const deadline = now() + limit;
  while (now() < deadline) {
    const end = Math.min(deadline, now() + 12);
    do {
      const next = work.next();
      if (next.done) return next.value;
      if (next.value) break;
    } while (now() < end);
  }
  return undefined;
}

export function bankFor({ save, snapshot, catalog }: Omit<Inputs, 'timed'>, plan: CompletionEstimatePlan) {
  return computeBankSlotAdvice(save, {
    nextShopSlotCostGp: snapshot.shopCatalog?.find(entry => entry.id === 'melvorD:Extra_Bank_Slot')?.gpCost,
    activeGpPerHour: plan.gpComparison?.searchStopped ? undefined : plan.gpComparison?.active?.gpPerHour,
    currentGp: snapshot.gp,
    cartographyPois: catalog.cartographyPois,
  });
}

/** Preserve the web pass verbatim. A projection and a recurring GP ranking are different inputs. */
export function focus(inputs: Inputs, overviewJob: OverviewJob, needed: Set<Phase>): Focus {
  const { snapshot, config, timed } = inputs;
  const { phases, plan } = timed;
  const status: Focus['status'] = {};
  const analyses: Focus['analyses'] = new Map();
  const focused: Partial<CompletionEstimatePlan> = {};
  const bank = bankFor(inputs, plan);
  let focusedBank;
  if (phases.roadmap !== 'complete' && (needed.has('roadmap') || needed.has('bank'))) {
    const deadline = now() + limit;
    const projection = createCompletionProjectionJob(snapshot, config);
    const done = finish(projection, deadline) && !projection.searchStopped;
    status.roadmap = done ? 'complete' : 'partial';
    const result = projection.snapshot();
    if (done) {
      Object.assign(focused, result);
      if (needed.has('bank')) focusedBank = bankFor(inputs, result);
    }
  }
  // The worker retains its own private index. Direct probes need the same production index, not UI rows.
  const index = createCurrentMethodsJob(snapshot, config);
  if (!finish(index)) return { status: { ...status, methods: 'partial' }, analyses };
  const methods = index.methods;
  status.methods = 'complete';
  const gpIncomplete = phases.gp !== 'complete' || Boolean(plan.gpComparison?.searchStopped);
  const needRoutes = needed.has('routes') && (phases.routes !== 'complete' || gpIncomplete);
  const needMax = needed.has('max'); // No Max summary is run by the current web overview.
  let gp: CurrentGpResult | undefined;
  if (needRoutes || needMax || (gpIncomplete && (needed.has('gp') || needed.has('bank')))) {
    const job = createGpComparisonJob(snapshot, methods, config);
    if (finish(job)) {
      const result = job.finalize();
      if (!result.comparison.searchStopped) {
        gp = result;
        focused.gpComparison = result.comparison;
      }
    }
    status.gp = gp ? 'complete' : 'partial';
  }
  if (needed.has('bank') && (gpIncomplete || status.roadmap)) {
    // withCurrentAdvice adds currentGpMethod but does not replace the projection's active/passive rates.
    if (status.roadmap !== 'partial' && status.gp !== 'partial') {
      focusedBank ??= bankFor(inputs, plan);
      status.bank = 'complete';
    } else status.bank = 'notRun';
  }
  if (needed.has('pets') && (phases.pets !== 'complete' || plan.petFarms?.searchStopped)) {
    const job = createPetFarmJob(snapshot, methods, config);
    if (finish(job)) {
      const result = job.finalize();
      if (!result.searchStopped) focused.petFarms = result;
    }
    status.pets = focused.petFarms ? 'complete' : 'partial';
  }
  let session: SkillcapeAdviceSession | undefined;
  let focusedSkills: OverviewResult['skills'] | undefined;
  if (gp && (needRoutes || needMax)) {
    session = createSkillcapeAdviceSession(snapshot, methods, { ...config, routeDetours: false }, gp);
    if (needRoutes) {
      const job = session.searchRoutes(limit);
      if (finish(job)) {
        const result = job.finalize();
        focusedSkills = result.skills;
        status.routes = result.timing.stopped ? 'partial' : 'complete';
      } else status.routes = 'partial';
    }
    if (needMax) {
      const job = session.searchMax(limit);
      if (finish(job)) {
        const result = job.finalize();
        focused.skillcapes = { skills: focusedSkills ?? timed.skills, max: result.max };
        status.max = result.timing.stopped || result.max.searchStopped ? 'partial' : 'complete';
      } else status.max = 'partial';
    }
  } else {
    if (needRoutes) status.routes = 'notRun';
    if (needMax) status.max = 'notRun';
  }
  function analysis(goal: AnalysisGoal) {
    const key = analysisGoalKey(goal);
    if (!analyses.has(key)) {
      const source = phases.methods === 'complete' && !gpIncomplete ? overviewJob : session;
      analyses.set(key, source && analyze(source.analysis(goal)));
    }
    return analyses.get(key);
  }
  // Cap direct supply probes too. An interrupted frontier is not an empty frontier.
  const probes: CurrentMethods = {
    ...methods,
    solve(method, options) {
      return runSearchBudget(createSearchBudget(limit), methods.solve(method, options));
    },
  };
  return { status, analyses, context: { ...inputs, methods: probes, focused, bank, focusedBank, focusedSkills, analysis } };
}

/** A focused completion never changes the observed cutoff or turns two cutoffs into a choice. */
export function outcome(timed: Status, focused?: Status) {
  return {
    timed, focused,
    basis: timed === 'complete' ? 'overview' : focused === 'complete' ? 'focused' : 'inconclusive',
  } as const;
}
