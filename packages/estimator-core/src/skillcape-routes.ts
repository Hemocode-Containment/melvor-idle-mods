import { acceptsAgilityPair } from "./agility.ts";
import { BASE_SKILLS } from "./base-skills.ts";
import type { CurrentGpResult, CurrentGpRoute } from "./current-gp-comparison.ts";
import {
  addQuantities,
  batchCashRequired,
  batchInputRequired,
  isBaseId,
  stockCanRun,
  SUPPLY_EPSILON,
  type CurrentMethod,
  type CurrentSupplyOptions,
  type CurrentSupplyPlan,
  type Quantities,
  type SupplyFrontierStats,
} from "./current-method-model.ts";
import { directStackSaleGp, hasWoodcuttingSaleBonus, indexCurrentMethods, type CurrentMethods } from "./current-methods.ts";
import { emptySimModifiers, type SimModifiers } from "./mastery-sim.ts";
import { awardsToExceed, xpForLevel } from "./rates.ts";
import { passiveStretch, FARMING_PROJECTION_BLOCKER, TOWNSHIP_PROJECTION_BLOCKER } from "./farming-township-sim.ts";
import type { CollectionProgress } from "./items-sim.ts";
import { createSearchBudget, runSearchBudget, SearchBudgetExceeded, type SearchBudget } from "./search-budget.ts";
import {
  advanceClock,
  affordableBatches,
  appendStep,
  BoundedWorkingSet,
  capeLevel,
  COMBAT_SKILL_IDS,
  copyLedger,
  createCapeLedger,
  FARMING,
  itemName,
  nextHarvest,
  passiveGroup,
  routeResult,
  runActive,
  runFreeObstacle,
  schedulePassiveStretch,
  SLAYER_COINS,
  setTownshipClock,
  spendStock,
  startHarvest,
  syncTownshipClock,
  TOWNSHIP,
  townshipTickMethod,
  type CapeLedger,
  type CapeLedgerFactory,
  type RouteUpgrade,
} from "./skillcape-ledger.ts";
import type {
  AnalysisGoal,
  AnalysisResult,
  CapeRoute,
  CapeStep,
  CapeStretch,
  CapeTarget,
  CompletionSnapshot,
  EstimatorConfig,
  PhaseTiming,
  SkillcapeAdvice,
  SkillcapeSkillAdvice,
  TargetAnalysis,
  TrainingStretch,
} from "./types.ts";
import {
  createRoutedUnlockJob,
  type RoutedUnlock,
  type RoutedUnlockEffect,
  type RoutedUnlockJob,
  type RoutedUnlockRequirement,
} from "./unlocks.ts";

interface AdviceJob<T> {
  stepBatch(budgetMs: number): boolean;
  finalize(): T;
}

export type SkillcapeAdviceJob = AdviceJob<SkillcapeAdvice>;

interface SuppliesAdviceResult {
  skills: SkillcapeSkillAdvice[];
  timing: PhaseTiming;
}

interface MaxAdviceResult {
  max: SkillcapeAdvice["max"];
  timing: PhaseTiming;
}

export interface SkillcapeAdviceOptions {
  /** Test / embedding seam; defaults to createRoutedUnlockJob(snapshot, config). */
  unlocks?: readonly RoutedUnlock[];
  /** Set false to avoid computing CapeDetours candidates (defaults true). */
  includeRoutedUnlocks?: boolean;
  /** Test seam for deterministic search cutoffs and resume checks. */
  onStage?: (stage: string, detail?: string | number) => void;
  /** Optional collector for supply work inside dedicated Max continuation forecasts. */
  maxForecastFrontierStats?: SupplyFrontierStats;
  /** Test / embedding seam for search work-time accounting; defaults to performance.now. */
  now?: () => number;
}

const MAX_CAPE_ID = "melvorF:Max_Skillcape";
const MAX_CAPE_FALLBACK_GP = 23_000_000;
const TOWNSHIP_TICK_ID = "skill:melvorD:Township:tick";
const EPS = SUPPLY_EPSILON;
const TIME_EPS = 1e-6;
const REASON_CURRENT_STOCK = "Use the supplies already in your bank.";

type RoutePolicy = "fastest" | "highestXp" | "manual";

interface MaxContinuationCacheEntry {
  durationHours: number;
  blockedBy?: string;
}

interface MaxContinuationOutcome {
  elapsed: number;
  blockedBy?: string;
}

interface MaxContinuationBoundary {
  key: string;
  elapsed: number;
}

const MAX_CONTINUATION_BOUNDARIES = 256;
const ELAPSED_CUTOFF = Symbol("Continuation cannot beat incumbent");

/** Stop before more work whenever even zero remaining time would not beat the incumbent. */
function* continueBeforeElapsed<T>(
  state: CapeLedger,
  cutoff: number,
  work: Generator<void, T>
): Generator<void, T | typeof ELAPSED_CUTOFF> {
  if (cutoff === Infinity) return yield* work;
  try {
    while (state.elapsed < cutoff) {
      const next = work.next();
      if (next.done) return state.elapsed < cutoff ? next.value : ELAPSED_CUTOFF;
      if (state.elapsed >= cutoff) break;
      yield;
    }
    return ELAPSED_CUTOFF;
  } finally {
    work.return(undefined as never);
  }
}

interface MaxRouteBuild {
  route: CapeRoute;
  stopped: boolean;
}

interface MaxRouteRef {
  state: CapeLedger;
}

type MaxTimingRegion = "acquisition" | "refresh" | "forecast";
type MaxTimingStage = (stage: "max-timing-start" | "max-timing-end", region: MaxTimingRegion) => void;

/** Keep the original generator untouched unless diagnostic timing is requested. */
function timeMaxWork<T>(onStage: MaxTimingStage | undefined, region: MaxTimingRegion, work: Generator<void, T>): Generator<void, T> {
  return onStage ? emitMaxTiming(onStage, region, work) : work;
}

/** Close a timed region on completion or generator cancellation. */
function* emitMaxTiming<T>(onStage: MaxTimingStage, region: MaxTimingRegion, work: Generator<void, T>): Generator<void, T> {
  onStage("max-timing-start", region);
  try {
    return yield* work;
  } finally {
    onStage("max-timing-end", region);
  }
}

interface AdviceContext {
  snapshot: CompletionSnapshot;
  config: EstimatorConfig;
  gpResult: CurrentGpResult;
  factory: CapeLedgerFactory;
  activeScale: number;
  solves: BoundedWorkingSet<string, readonly CurrentSupplyPlan[]>;
  closureCache: BoundedWorkingSet<string, ReadonlySet<string>>;
  unlocks: readonly RoutedUnlock[];
  maxContinuations: BoundedWorkingSet<string, MaxContinuationCacheEntry>;
  usefulInputsCache: BoundedWorkingSet<string, ReadonlySet<string>>;
  bestRateCache: BoundedWorkingSet<string, number>;
  methodRateCache: BoundedWorkingSet<string, number>;
  probeCache: BoundedWorkingSet<string, boolean>;
  onStage?: (stage: string, detail?: string | number) => void;
  maxTimingStage?: MaxTimingStage;
  maxForecastFrontierStats?: SupplyFrontierStats;
  frontierStats?: SupplyFrontierStats;
  now: () => number;
}

interface TrainingChoice {
  method: CurrentMethod;
  plan: CurrentSupplyPlan;
  requestedBatches: number;
  reason: string;
}

interface ChoiceSearchResult {
  choice?: TrainingChoice;
  blocker?: string;
  failedMethod?: CurrentMethod;
  needsGp?: number;
  needsGpMethod?: string;
}

interface ExecuteOptions {
  kind: "train" | "supply";
  targetSkill?: string;
  reason: string;
  supplyReason?: string;
  awaitPassiveFinal?: boolean;
  onActiveStep?: (method: CurrentMethod, batches: number) => void;
}

interface ExecuteResult {
  completed: boolean;
  changed: boolean;
  blockedBy?: string;
}

interface FundingResult {
  ok: boolean;
  raised: boolean;
  blockedBy?: string;
}

interface PrerequisiteResult {
  ok: boolean;
  reason?: string;
}

function formatGp(value: number): string {
  return `${Math.ceil(Math.max(0, value)).toLocaleString("en-US")} GP`;
}

function rounded(value: number): number {
  return Math.round(value * 1e6) / 1e6;
}

function fingerprintRecord(record: Readonly<Record<string, number>>): string {
  return Object.keys(record)
    .sort()
    .map((id) => `${id}=${rounded(record[id] ?? 0)}`)
    .join(",");
}

/** State fingerprint used by cycle guards; elapsed time and real state changes count as progress. */
function ledgerFingerprint(state: CapeLedger): string {
  const harvests = [...state.harvests.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([group, harvest]) => [
      group,
      harvest.method.id,
      harvest.batches,
      rounded(harvest.ends),
      harvest.skillId ?? "",
      harvest.training ? 1 : 0,
    ]);
  return JSON.stringify([
    state.rate.key,
    rounded(state.elapsed),
    rounded(state.gp),
    fingerprintRecord(state.xp),
    fingerprintRecord(state.stock),
    fingerprintRecord(state.earned),
    fingerprintRecord(state.kills),
    fingerprintRecord(state.clears),
    fingerprintRecord(state.mastery),
    [...state.upgradedMastery].sort(),
    state.upgrades.map((upgrade) => upgrade.id),
    harvests,
    state.township ? [state.township.method.id, rounded(state.township.next), state.township.asTraining] : null,
    state.purchased ? 1 : 0,
  ]);
}

function skillName(ctx: AdviceContext, skillId: string): string {
  return ctx.snapshot.skills[skillId]?.name ?? BASE_SKILLS.find(([id]) => id === skillId)?.[1] ?? skillId;
}

function roleForPolicy(policy: RoutePolicy, targetLevel: number): string {
  if (policy === "highestXp") return `Highest training XP/h for Level ${targetLevel}.`;
  if (policy === "manual") return `Manual route to Level ${targetLevel} (unsafe methods allowed).`;
  return `Fastest prep-inclusive route to Level ${targetLevel}.`;
}

function planElapsed(plan: CurrentSupplyPlan, activeScale: number): number {
  let hours = 0;
  for (const step of plan.steps) {
    const work = step.method.hours * step.batches;
    hours += step.method.lane === "active" ? work * activeScale : work;
  }
  return hours;
}

function planSignature(plan: CurrentSupplyPlan): string {
  return plan.steps.map((step) => `${step.method.id}:${step.batches}`).join("|");
}

function comparePlans(a: CurrentSupplyPlan, b: CurrentSupplyPlan, activeScale: number): number {
  const diff = planElapsed(a, activeScale) - planElapsed(b, activeScale);
  if (Math.abs(diff) > EPS) return diff;
  if (a.steps.length !== b.steps.length) return a.steps.length - b.steps.length;
  const sig = planSignature(a).localeCompare(planSignature(b));
  if (sig !== 0) return sig;
  if (a.startingGp !== b.startingGp) return a.startingGp - b.startingGp;
  return 0;
}

function methodElapsedPerBatch(method: CurrentMethod, activeScale: number): number {
  return method.lane === "active" ? method.hours * activeScale : method.hours;
}

function methodEffectiveXp(method: CurrentMethod, skillId: string, activeScale: number): number {
  const xp = method.xp[skillId] ?? 0;
  const elapsed = methodElapsedPerBatch(method, activeScale);
  return elapsed > 0 && xp > 0 ? xp / elapsed : 0;
}

function displaySkillForMethod(state: CapeLedger, method: CurrentMethod): string | undefined {
  for (const id of method.leadSkillIds) if (state.rate.snapshot.skills[id]) return id;
  for (const id in method.xp) if (method.xp[id]! > 0 && state.rate.snapshot.skills[id]) return id;
  return method.leadSkillIds[0];
}

function minimumLevelsMet(state: CapeLedger, method: CurrentMethod): boolean {
  for (const [id, level] of Object.entries(method.minimumLevels ?? {})) {
    if (capeLevel(state.xp[id] ?? 0) + EPS < level) return false;
  }
  return true;
}

/** Item inputs that can feed a method, regardless of intervening crafting steps. */
function stockDependencies(
  ctx: AdviceContext, state: CapeLedger, method: CurrentMethod, manual: boolean
): ReadonlySet<string> | undefined {
  const inputIds = [...new Set([...Object.keys(method.inputs), ...Object.keys(method.firstBatchInputs ?? {})])].sort();
  if (inputIds.length === 0) return undefined;
  const cacheKey = `${state.rate.key}|${manual ? 1 : 0}|${inputIds.join("|")}`;
  const cached = ctx.closureCache.get(cacheKey);
  if (cached) return cached;
  const visited = new Set(inputIds);
  const seed = (values: Quantities | undefined) => {
    for (const id in values) if ((values[id] ?? 0) > 0) visited.add(id);
  };
  // New requirements are visited too. Even small positive quantities can
  // become binding when a supplier's batch count is large.
  for (const id of visited) {
    for (const source of state.rate.methods.producing(id)) {
      if (!source.idleSafe && !manual) continue;
      if (!((source.outputs[id] ?? 0) > (source.inputs[id] ?? 0))) continue;
      seed(source.inputs);
      seed(source.firstBatchInputs);
    }
  }
  const deps = new Set([...visited].sort());
  ctx.closureCache.set(cacheKey, deps, 1 + Math.ceil(deps.size / 16));
  return deps;
}

function* solvePlans(
  ctx: AdviceContext,
  state: CapeLedger,
  method: CurrentMethod,
  options: CurrentSupplyOptions,
  methodRateKey = state.rate.key
): Generator<void, readonly CurrentSupplyPlan[]> {
  const batches = options.batches ?? 1;
  if (!method.idleSafe && !options.manual) return [];
  if (options.stock && options.discrete && !options.goals && !options.reserve && !options.economy &&
    stockCanRun(method, state.stock, batches)) {
    const xp: Record<string, number> = {};
    if (!method.xpTransitionBlocker) addQuantities(xp, method.xp, batches);
    const active = method.lane === "active" ? method.hours : (method.activityHours ?? 0);
    const gpCost = method.gpCost * batches;
    const startingGp = method.gpCost * Math.min(1, batches) +
      Math.max(0, method.gpCost - method.gp) * Math.max(0, batches - 1);
    const direct: CurrentSupplyPlan = {
      steps: [{ method, batches }],
      activeHours: active * batches,
      passiveHours: (method.lane === "passive" ? method.hours : 0) * batches,
      batchHours: method.hours * batches,
      gp: method.gp * batches,
      gpCost,
      startingGp,
      stock: {},
      xp,
      idleSafe: method.idleSafe,
    };
    return [direct];
  }
  const stock = options.stock;
  const deps = stock ? stockDependencies(ctx, state, method, Boolean(options.manual)) : undefined;
  const reserve = options.reserve ? [...options.reserve].sort() : null;
  const stockKey: string[] = [];
  if (stock) {
    if (deps) for (const id of deps) stockKey.push(`${id}=${stock[id] ?? 0}`);
    if (reserve) for (const id of reserve) {
      if (!deps?.has(id)) stockKey.push(`${id}=${stock[id] ?? 0}`);
    }
  }
  const key = JSON.stringify([
    state.rate.key,
    // Preparation refreshes suppliers but keeps the original consumer's exact requirements.
    methodRateKey,
    method.id,
    batches,
    options.discrete ? 1 : 0,
    options.manual ? 1 : 0,
    options.economy ? 1 : 0,
    reserve,
    options.goals ? [...options.goals].sort() : null,
    stockKey.join(","),
  ]);
  const hit = ctx.solves.get(key);
  if (hit) return hit;
  let snapshotOptions = options;
  if (stock) {
    // Keep the bank's original ordering but omit unrelated balances: the
    // solver only carries those through to its returned leftover inventory.
    const relevant: Record<string, number> = {};
    if (deps || reserve) for (const id in stock) {
      if (deps?.has(id) || options.reserve?.has(id)) relevant[id] = stock[id]!;
    }
    snapshotOptions = { ...options, stock: relevant };
  }
  if (ctx.frontierStats) {
    if (snapshotOptions === options) snapshotOptions = { ...options };
    snapshotOptions.frontierStats = ctx.frontierStats;
  }
  const search = state.rate.methods.solve(method, snapshotOptions);
  for (;;) {
    const step = search.next();
    if (step.done) {
      // Ledger execution uses its own inventory; dropping solver leftover bank copies keeps
      // route memo entries small and avoids stale unrelated-stock projections on cache hits.
      const compact = step.value.map((plan) => ({ ...plan, stock: {} }));
      const weight = compact.reduce((sum, plan) =>
        sum + 1 + plan.steps.length * 2 + Object.keys(plan.xp).length, 0);
      ctx.solves.set(key, compact, Math.max(1, weight));
      return compact;
    }
    yield;
  }
}

function methodRateSkills(
  ctx: AdviceContext,
  method: CurrentMethod,
  targetSkill?: string
): Set<string> {
  const focus = new Set<string>();
  if (targetSkill && (method.xp[targetSkill] ?? 0) > EPS) focus.add(targetSkill);
  for (const id of method.leadSkillIds) if ((method.xp[id] ?? 0) > EPS) focus.add(id);
  const combat = method.sourceKind === "monster" || method.sourceKind === "dungeon" ||
    method.sourceKind === "stronghold" ||
    method.leadSkillIds.some((id) => Boolean(COMBAT_SKILL_IDS[id] || ctx.snapshot.skills[id]?.isCombat));
  if (combat) {
    for (const id in method.xp) {
      if ((method.xp[id] ?? 0) > EPS && (COMBAT_SKILL_IDS[id] || ctx.snapshot.skills[id]?.isCombat)) focus.add(id);
    }
  }
  if (focus.size === 0) for (const id in method.xp) if ((method.xp[id] ?? 0) > EPS) focus.add(id);
  return focus;
}

/** Cap one active or passive training batch run at the next mechanical rate/unlock boundary. */
function batchesBeforeBoundary(
  state: CapeLedger,
  method: CurrentMethod,
  ctx: AdviceContext,
  focusSkills?: ReadonlySet<string>
): number {
  let cap = Infinity;
  const ids = focusSkills ?? new Set(Object.keys(method.xp));
  for (const id of ids) {
    const per = method.xp[id] ?? 0;
    if (!(per > 0)) continue;
    const current = state.xp[id] ?? 0;
    const next = ctx.factory.nextBoundary(id, current);
    if (!Number.isFinite(next)) continue;
    cap = Math.min(cap, awardsToExceed(current, next, per));
  }
  return cap;
}

function maxBatchesToStop(
  ctx: AdviceContext,
  state: CapeLedger,
  method: CurrentMethod,
  targetSkill: string,
  targetXp: number
): number {
  let cap = Infinity;
  const rateSkills = methodRateSkills(ctx, method, targetSkill);
  for (const id of rateSkills) {
    const per = method.xp[id] ?? 0;
    if (!(per > 0)) continue;
    const current = state.xp[id] ?? 0;
    const next = ctx.factory.nextBoundary(id, current);
    const stopXp = id === targetSkill ? Math.min(targetXp, next) : next;
    if (!Number.isFinite(stopXp) || stopXp < current) continue;
    cap = Math.min(cap, awardsToExceed(current, stopXp, per));
  }
  if (method.lane === "passive" && method.leadSkillIds.includes(FARMING)) cap = Math.min(cap, 1);
  if (!Number.isFinite(cap)) {
    const per = method.xp[targetSkill] ?? 0;
    const current = state.xp[targetSkill] ?? 0;
    cap = per > 0 ? awardsToExceed(current, targetXp, per) : 1;
  }
  return Math.max(1, cap);
}

function isTrainingCandidate(
  state: CapeLedger, method: CurrentMethod, skillId: string, allowManual: boolean, seen: Set<string>
): boolean {
  if (seen.has(method.id) || !((method.xp[skillId] ?? 0) > EPS) || !(method.hours > 0)) return false;
  if (method.id === TOWNSHIP_TICK_ID || (!method.idleSafe && !allowManual) || !minimumLevelsMet(state, method)) return false;
  seen.add(method.id);
  return true;
}

function trainingCandidates(state: CapeLedger, skillId: string, allowManual: boolean): CurrentMethod[] {
  const result: CurrentMethod[] = [];
  const seen = new Set<string>();
  for (const method of state.rate.methods.forSkill(skillId)) {
    if (!method.xpTransitionBlocker && isTrainingCandidate(state, method, skillId, allowManual, seen)) result.push(method);
  }
  return result;
}

function bestEffectiveRate(state: CapeLedger, skillId: string, allowManual: boolean, activeScale: number): number {
  let best = 0;
  for (const method of trainingCandidates(state, skillId, allowManual)) {
    best = Math.max(best, methodEffectiveXp(method, skillId, activeScale));
  }
  return best;
}

/** Candidate rates depend on the rate state, not on route position. */
function cachedMethodRate(
  ctx: AdviceContext,
  state: CapeLedger,
  method: CurrentMethod,
  skillId: string
): number {
  const key = `${state.rate.key}|${skillId}|${method.id}`;
  const cached = ctx.methodRateCache.get(key);
  if (cached !== undefined) return cached;
  const rate = methodEffectiveXp(method, skillId, ctx.activeScale);
  ctx.methodRateCache.set(key, rate, 1);
  return rate;
}

function cachedBestEffectiveRate(
  ctx: AdviceContext,
  state: CapeLedger,
  skillId: string,
  allowManual: boolean
): number {
  const key = `${state.rate.key}|${skillId}|${allowManual ? 1 : 0}`;
  const cached = ctx.bestRateCache.get(key);
  if (cached !== undefined) return cached;
  const rate = bestEffectiveRate(state, skillId, allowManual, ctx.activeScale);
  ctx.bestRateCache.set(key, rate, 1);
  return rate;
}

function townshipWallGpRate(state: CapeLedger): number {
  const tick = state.township?.method;
  if (!tick || !(tick.gp > EPS) || !(tick.hours > EPS)) return 0;
  return tick.gp / tick.hours;
}

interface ResolvedGpSource {
  method: CurrentMethod;
  wallRate: number;
  route?: CurrentGpRoute;
}

function gpRouteWallRate(ctx: AdviceContext, route: CurrentGpRoute): number {
  if (!(route.pick.gpPerHour > EPS)) return 0;
  const elapsed = planElapsed(route.supply, ctx.activeScale);
  const ratio = elapsed > EPS && route.supply.batchHours > EPS ? elapsed / route.supply.batchHours : ctx.activeScale;
  return route.pick.gpPerHour / Math.max(EPS, ratio);
}

/** Current candidates that can pay GP directly from saved stock; never a stale method object. */
function currentDirectGpSources(ctx: AdviceContext, state: CapeLedger, allowManual: boolean): ResolvedGpSource[] {
  const sources: ResolvedGpSource[] = [];
  for (const method of state.rate.methods.candidates) {
    if (method.progressionBlocker || (!method.idleSafe && !allowManual)) continue;
    if (!(method.gp > method.gpCost + EPS) || !(method.hours > 0)) continue;
    if (!stockCanRun(method, state.stock) || state.gp + EPS < method.gpCost) continue;
    const wallRate = (method.gp - method.gpCost) / (method.hours * ctx.activeScale);
    if (wallRate > EPS) sources.push({ method, wallRate });
  }
  return sources;
}

/** Resolve current-eligible GP routes by ID; a missing setup drops the route instead of replaying a stale method. */
function resolvedGpSources(ctx: AdviceContext, state: CapeLedger, allowManual: boolean): ResolvedGpSource[] {
  const sources = new Map<string, ResolvedGpSource>();
  for (const route of [ctx.gpResult.active, allowManual ? ctx.gpResult.manual : undefined]) {
    if (!route || !(route.pick.gpPerHour > EPS)) continue;
    const method = state.rate.methods.candidates.find((candidate) => candidate.id === route.method.id);
    if (!method || method.progressionBlocker) continue;
    if (!method.idleSafe && !allowManual) continue;
    if (!(method.hours > 0)) continue;
    const sale = Object.keys(method.outputs).length > 0 ? state.rate.methods.saleValue(method.outputs, "recurring") : 0;
    if (!(method.gp + sale > method.gpCost + EPS)) continue;
    if (method.gp <= method.gpCost && Object.keys(method.outputs).every((id) =>
      hasWoodcuttingSaleBonus(state.rate.snapshot, id) && !(method.guaranteedOutputs?.[id]! > 0))) continue;
    sources.set(method.id, { method, wallRate: gpRouteWallRate(ctx, route), route });
  }
  for (const source of currentDirectGpSources(ctx, state, allowManual)) {
    if (sources.has(source.method.id)) continue;
    sources.set(source.method.id, source);
  }
  return [...sources.values()].sort((a, b) =>
    b.wallRate - a.wallRate || a.method.id.localeCompare(b.method.id)
  );
}

function gpWallRate(ctx: AdviceContext, state: CapeLedger, allowManual: boolean): number {
  let best = townshipWallGpRate(state);
  for (const source of resolvedGpSources(ctx, state, allowManual)) {
    best = Math.max(best, source.wallRate);
  }
  return best;
}

function planGpShortfallHours(
  state: CapeLedger,
  plan: CurrentSupplyPlan,
  gpWall: number
): number {
  const shortfall = Math.max(0, plan.startingGp - state.gp);
  if (shortfall <= EPS) return 0;
  return gpWall > 0 ? shortfall / gpWall : Infinity;
}

function unmetGpBlocker(state: CapeLedger, method: CurrentMethod): string | undefined {
  if (method.gpCost > state.gp + EPS) return `Need ${formatGp(method.gpCost - state.gp)} for ${method.name}.`;
  return undefined;
}

function unavailableReason(ctx: AdviceContext, state: CapeLedger, method: CurrentMethod, allowManual: boolean): string {
  const first = method.firstBatchInputs ?? method.inputs;
  const needed = new Set<string>([...Object.keys(first), ...Object.keys(method.inputs)]);
  for (const id of needed) {
    const need = Math.max(method.inputs[id] ?? 0, first[id] ?? 0);
    if ((state.stock[id] ?? 0) + EPS >= need) continue;
    const suppliers = state.rate.methods.producing(id).filter((candidate) => {
      if (!candidate.idleSafe && !allowManual) return false;
      return ((candidate.outputs[id] ?? 0) - (candidate.inputs[id] ?? 0)) > EPS;
    });
    if (suppliers.length === 0) {
      return `Missing supply for ${itemName(state, id)} (${id}) needed by ${method.name}; no modeled source.`;
    }
    return `Cannot source ${itemName(state, id)} (${id}) for ${method.name} with current levels and stock.`;
  }
  if (method.gpCost > state.gp + EPS) {
    const gp = unmetGpBlocker(state, method);
    if (gp) return gp;
  }
  return `Cannot run ${method.name} from the current ledger.`;
}

function isFreeTrainingMethod(method: CurrentMethod): boolean {
  return Object.keys(method.inputs).length === 0 &&
    Object.keys(method.firstBatchInputs ?? {}).length === 0 &&
    method.gpCost === 0;
}

function usefulInputsFor(
  ctx: AdviceContext,
  state: CapeLedger,
  goalSkills: ReadonlySet<string>
): ReadonlySet<string> {
  const ids = [...goalSkills].sort();
  const key = `${state.rate.key}|${ids.join(",")}`;
  const cached = ctx.usefulInputsCache.get(key);
  if (cached) return cached;
  const inputs = new Set<string>();
  for (const skillId of ids) {
    for (const method of trainingCandidates(state, skillId, true)) {
      for (const id in method.inputs) if ((method.inputs[id] ?? 0) > EPS) inputs.add(id);
      for (const id in method.firstBatchInputs ?? {}) {
        if ((method.firstBatchInputs?.[id] ?? 0) > EPS) inputs.add(id);
      }
    }
  }
  ctx.usefulInputsCache.set(key, inputs, 1 + Math.ceil(inputs.size / 16));
  return inputs;
}

/** A free method at least as fast dominates input-consuming methods that add no other goal progress. */
function pruneDominatedTrainingMethods(
  ctx: AdviceContext,
  state: CapeLedger,
  skillId: string,
  eligible: readonly CurrentMethod[],
  goalSkills: ReadonlySet<string>
): CurrentMethod[] {
  const free = eligible.filter(isFreeTrainingMethod);
  if (free.length === 0) return [...eligible];
  let bestFreeRate = 0;
  for (const method of free) {
    bestFreeRate = Math.max(bestFreeRate, cachedMethodRate(ctx, state, method, skillId));
  }
  if (!(bestFreeRate > EPS)) return [...eligible];
  const bestFreeOutputs = new Set<string>();
  for (const method of free) {
    if (cachedMethodRate(ctx, state, method, skillId) < bestFreeRate - EPS) continue;
    for (const id in method.outputs) if ((method.outputs[id] ?? 0) > EPS) bestFreeOutputs.add(id);
  }
  const usefulInputs = usefulInputsFor(ctx, state, goalSkills);
  return eligible.filter((method) => {
    const rate = cachedMethodRate(ctx, state, method, skillId);
    const freeMethod = isFreeTrainingMethod(method);
    if (freeMethod) return rate >= bestFreeRate - EPS;
    if (rate > bestFreeRate + EPS) return true;
    for (const id of goalSkills) {
      if (id !== skillId && (method.xp[id] ?? 0) > EPS) return true;
    }
    for (const id in method.outputs) {
      if ((method.outputs[id] ?? 0) > EPS && usefulInputs.has(id) && !bestFreeOutputs.has(id)) return true;
    }
    return false;
  });
}

interface BoundedTrainingMethod {
  method: CurrentMethod;
  desired: number;
  bound: number;
  plans?: readonly CurrentSupplyPlan[];
}

/** End of the contiguous cluster of EPS ties around the fastest measured finish. */
function trainingTieBoundary(times: number[]): number {
  times.sort((a, b) => a - b);
  let last = times[0]!;
  for (let i = 1; i < times.length; i++) {
    const next = times[i]!;
    if (next > last + EPS) break;
    last = next;
  }
  return last + EPS;
}

function* chooseTrainingPlan(
  ctx: AdviceContext,
  state: CapeLedger,
  skillId: string,
  targetXp: number,
  policy: RoutePolicy,
  reason: string,
  goalSkills?: ReadonlySet<string>,
  baseline = false,
): Generator<void, ChoiceSearchResult> {
  const allowManual = policy === "manual";
  const byTrainingRate = baseline || policy === "highestXp";
  const name = skillName(ctx, skillId);
  const levelNow = capeLevel(state.xp[skillId] ?? 0);
  const goals = goalSkills ?? new Set([skillId]);
  const allForSkill = state.rate.methods.forSkill(skillId).filter((method) =>
    (method.xp[skillId] ?? 0) > EPS && method.hours > 0 && method.id !== TOWNSHIP_TICK_ID
  );
  const eligible = pruneDominatedTrainingMethods(
    ctx,
    state,
    skillId,
    allForSkill.filter((method) => !method.xpTransitionBlocker && (method.idleSafe || allowManual) && minimumLevelsMet(state, method)),
    goals
  );
  if (eligible.length === 0) {
    if (allForSkill.length === 0) {
      return { blocker: `No modeled ${name} training method at Level ${levelNow}.` };
    }
    const unresolved = allForSkill.find((method) => method.xpTransitionBlocker);
    if (unresolved) return { blocker: unresolved.xpTransitionBlocker };
    return { blocker: `Only manual ${name} methods are available; manual play is disabled.` };
  }

  let bestChoice: TrainingChoice | undefined;
  let bestPrimary = -Infinity;
  let bestTail = Infinity;
  let bestSignature = "";
  let failedMethod: CurrentMethod | undefined;
  let failedRate = -1;
  let unfundableMethod: CurrentMethod | undefined;
  let unfundablePlan: CurrentSupplyPlan | undefined;
  let sawBusyOnly = false;
  let gpWall: number | undefined;
  const tailRate = cachedBestEffectiveRate(ctx, state, skillId, allowManual);
  const ordered = eligible.sort((a, b) =>
    cachedMethodRate(ctx, state, b, skillId) - cachedMethodRate(ctx, state, a, skillId) ||
    a.id.localeCompare(b.id)
  );
  const currentXp = state.xp[skillId] ?? 0;
  const targetRemaining = targetXp - currentXp;
  const busy = (method: CurrentMethod) => method.lane === "passive" && state.harvests.has(passiveGroup(state, method));
  const requestedBatches = (method: CurrentMethod) => {
    const boundary = maxBatchesToStop(ctx, state, method, skillId, targetXp);
    // Price new supplies only after a funded block exhausts its stock.
    return affordableBatches(state, method, boundary) || boundary;
  };
  const fundingHours = (plan: CurrentSupplyPlan) => plan.startingGp - state.gp > EPS
    ? planGpShortfallHours(state, plan, gpWall ??= gpWallRate(ctx, state, allowManual))
    : 0;
  const tailHours = (plan: CurrentSupplyPlan) => {
    const remaining = Math.max(0, targetXp - (currentXp + (plan.xp[skillId] ?? 0)));
    return remaining > EPS ? (tailRate > 0 ? remaining / tailRate : Infinity) : 0;
  };
  function* solveCandidate(method: CurrentMethod, desired: number): Generator<void, readonly CurrentSupplyPlan[]> {
    const plans = yield* solvePlans(ctx, state, method, {
      stock: state.stock,
      discrete: true,
      manual: allowManual,
      batches: desired,
    });
    ctx.onStage?.("choose-solved", `${skillId}:${method.id}`);
    return plans;
  }

  let bounded: Map<CurrentMethod, BoundedTrainingMethod> | undefined;
  if (!byTrainingRate && tailRate > EPS) {
    bounded = new Map();
    for (const method of ordered) {
      if (busy(method)) continue;
      const desired = requestedBatches(method);
      if (!(desired > 0)) continue;
      const bareXp = (method.xp[skillId] ?? 0) * desired;
      // Prep XP can at best replace the same amount of tail time: prep
      // cannot gain this skill's XP faster than its best effective rate.
      const bound = methodElapsedPerBatch(method, ctx.activeScale) * desired +
        Math.max(0, targetRemaining - bareXp) / tailRate;
      bounded.set(method, { method, desired, bound });
    }
    const ranked = [...bounded.values()].sort((a, b) => a.bound - b.bound);
    const scores: number[] = [];
    let minScore = Infinity;
    let tieBoundary = Infinity;
    let scoredCount = 0;
    for (const candidate of ranked) {
      if (candidate.bound > minScore + EPS) {
        if (scoredCount !== scores.length) {
          tieBoundary = trainingTieBoundary(scores);
          scoredCount = scores.length;
        }
        if (candidate.bound > tieBoundary) break;
      }
      yield;
      ctx.onStage?.("choose-method", `${skillId}:${candidate.method.id}`);
      const plans = yield* solveCandidate(candidate.method, candidate.desired);
      candidate.plans = plans;
      for (const plan of plans) {
        const score = planElapsed(plan, ctx.activeScale) + fundingHours(plan) + tailHours(plan);
        if (!Number.isFinite(score)) continue;
        scores.push(score);
        minScore = Math.min(minScore, score);
      }
    }
  }

  // Preserve the original rate order for the final comparison and blocker
  // selection: EPS ties are not transitive, even with stable signatures.
  for (const method of ordered) {
    if (!bounded) {
      yield;
      ctx.onStage?.("choose-method", `${skillId}:${method.id}`);
    }
    const rate = cachedMethodRate(ctx, state, method, skillId);
    if (byTrainingRate && bestChoice && rate < bestPrimary - EPS) break;
    if (busy(method)) {
      sawBusyOnly = true;
      continue;
    }
    const candidate = bounded?.get(method);
    if (bounded && !candidate?.plans) continue;
    if (bestChoice && candidate && candidate.bound > bestTail + EPS) continue;
    const desired = candidate?.desired ?? requestedBatches(method);
    if (!(desired > 0)) continue;
    const plans = candidate?.plans ?? (yield* solveCandidate(method, desired));
    if (plans.length === 0) {
      if (rate > failedRate + EPS || (!failedMethod && rate > 0)) {
        failedMethod = method;
        failedRate = rate;
      }
      continue;
    }
    for (const plan of plans) {
      const shortfall = plan.startingGp - state.gp;
      const gpHours = fundingHours(plan);
      if (shortfall > EPS && !Number.isFinite(gpHours)) {
        const planTime = planElapsed(plan, ctx.activeScale);
        const priorTime = unfundablePlan ? planElapsed(unfundablePlan, ctx.activeScale) : Infinity;
        if (!unfundablePlan || planTime < priorTime - EPS) {
          unfundableMethod = method;
          unfundablePlan = plan;
        }
        continue;
      }
      const segmentHours = planElapsed(plan, ctx.activeScale) + gpHours;
      const tail = tailHours(plan);
      if (!Number.isFinite(tail) && !byTrainingRate) continue;
      let primary: number;
      let tailCompare: number;
      if (byTrainingRate) {
        primary = rate;
        tailCompare = segmentHours + tail;
      } else {
        primary = -(segmentHours + tail);
        tailCompare = segmentHours + tail;
      }
      const primaryEqual = bestChoice !== undefined && Math.abs(primary - bestPrimary) <= EPS;
      const tailEqual = primaryEqual && Math.abs(tailCompare - bestTail) <= EPS;
      let signature: string | undefined;
      if (tailEqual) signature = `${method.id}|${planSignature(plan)}`;
      const better = !bestChoice ||
        primary > bestPrimary + EPS ||
        (primaryEqual && (
          tailCompare < bestTail - EPS ||
          (tailEqual && signature! < bestSignature)
        ));
      if (better) {
        signature ??= `${method.id}|${planSignature(plan)}`;
        bestChoice = { method, plan, requestedBatches: desired, reason };
        bestPrimary = primary;
        bestTail = tailCompare;
        bestSignature = signature;
      }
    }
  }

  if (bestChoice) {
    // Prefer a fundable plan even when an unfundable higher-rate method was considered.
    return { choice: bestChoice };
  }
  if (unfundableMethod && unfundablePlan) {
    const shortfall = unfundablePlan.startingGp - state.gp;
    return {
      blocker: `Need ${formatGp(shortfall)} upfront for ${unfundableMethod.name}; no modeled GP route.`,
      needsGp: unfundablePlan.startingGp,
      needsGpMethod: unfundableMethod.name,
    };
  }
  if (failedMethod) {
    return { blocker: unavailableReason(ctx, state, failedMethod, allowManual), failedMethod };
  }
  if (sawBusyOnly) return { blocker: undefined };
  return { blocker: `No eligible ${name} training route at Level ${levelNow}.` };
}

function* realizeEarnedGp(
  state: CapeLedger,
  neededGp: number,
  stockBefore: Quantities,
  assuredLogs: Quantities
): Generator<void, void> {
  if (!(neededGp > EPS)) return;
  let remaining = neededGp;
  // Equivalent stock balances must sell the same newly earned outputs, regardless of how the bank was populated.
  const saleIds = Object.keys(state.stock).filter((id) => (state.stock[id] ?? 0) - (stockBefore[id] ?? 0) > EPS).sort();
  for (const id of saleIds) {
    if (remaining <= EPS) break;
    const delta = (state.stock[id] ?? 0) - (stockBefore[id] ?? 0);
    const boosted = hasWoodcuttingSaleBonus(state.rate.snapshot, id);
    const price = state.rate.methods.saleValue({ [id]: 1 }, boosted ? "recurring" : undefined);
    if (!(price > 0)) continue;
    const sell = boosted
      ? Math.min(Math.floor(delta), assuredLogs[id] ?? 0, Math.ceil(Math.ceil(remaining) / price))
      : Math.min(delta, remaining / price);
    if (!(sell > EPS)) continue;
    const proceeds = boosted ? directStackSaleGp(state.rate.snapshot, id, sell) : sell * price;
    addQuantities(state.stock, { [id]: sell }, -1);
    addQuantities(state.earned, { [id]: sell }, -1);
    state.stockVersion += 1;
    state.gp += proceeds;
    remaining -= proceeds;
  }
  yield;
}

/** Raise exactly the missing GP before an upfront purchase; only newly earned outputs are sold. */
function* ensureGp(
  ctx: AdviceContext,
  state: CapeLedger,
  targetGp: number,
  purpose: string,
  allowManual: boolean,
  excludedMethodId?: string
): Generator<void, FundingResult> {
  let raised = false;
  const seen = new Set<string>();
  while (state.gp + EPS < targetGp) {
    const before = ledgerFingerprint(state);
    if (seen.has(before)) {
      return { ok: false, raised, blockedBy: `Need ${formatGp(targetGp - state.gp)} for ${purpose}; GP progress stalled.` };
    }
    seen.add(before);
    yield;
    yield* ctx.factory.refresh(state);
    syncTownshipClock(state);
    const shortfall = targetGp - state.gp;
    let acted = false;
    let progressed = false;

    for (const source of resolvedGpSources(ctx, state, allowManual)) {
      yield;
      const method = source.method;
      if (method.id === excludedMethodId || !(method.hours > 0) || !(source.wallRate > 0)) continue;
      const wallPerBatch = method.lane === "active" ? method.hours * ctx.activeScale : method.hours;
      const batches = Math.max(1, Math.ceil(shortfall / Math.max(EPS, source.wallRate * wallPerBatch) - EPS));
      const plans = yield* solvePlans(ctx, state, method, {
        stock: state.stock,
        discrete: true,
        manual: allowManual,
        batches,
      });
      if (!plans.length) continue;
      const affordable = plans.filter((plan) => plan.startingGp <= state.gp + EPS &&
        (excludedMethodId === undefined || plan.steps.every((step) => step.method.id !== excludedMethodId)));
      if (!affordable.length) continue;
      affordable.sort((a, b) => comparePlans(a, b, ctx.activeScale));
      const plan = affordable[0]!;
      const gpBefore = state.gp;
      const stockBefore = { ...state.stock };
      const assuredLogs: Record<string, number> = {};
      const beforeStep = ledgerFingerprint(state);
      const run = yield* executePlan(ctx, state, plan, {
        kind: "supply",
        reason: state.forecastOnly ? "" : `Earn GP for ${purpose} via ${method.name}.`,
        supplyReason: state.forecastOnly ? undefined : `Earn GP for ${purpose}.`,
        awaitPassiveFinal: true,
        onActiveStep(step, count) {
          for (const [id, amount] of Object.entries(step.inputs)) {
            if (assuredLogs[id]) assuredLogs[id] = Math.max(0, assuredLogs[id]! - Math.ceil(amount * count));
          }
          for (const [id, amount] of Object.entries(step.guaranteedOutputs ?? {})) {
            if (hasWoodcuttingSaleBonus(state.rate.snapshot, id)) {
              assuredLogs[id] = (assuredLogs[id] ?? 0) + Math.floor(amount * count);
            }
          }
        },
      });
      if (run.blockedBy) return { ok: false, raised, blockedBy: run.blockedBy };
      yield* realizeEarnedGp(state, targetGp - state.gp, stockBefore, assuredLogs);
      if (state.gp > gpBefore + EPS) {
        raised = true;
        acted = true;
        progressed = true;
        break;
      }
      if (ledgerFingerprint(state) !== beforeStep) progressed = true;
    }
    if (acted) continue;
    if (progressed) continue;

    const tick = state.township?.method;
    if (tick && tick.id !== excludedMethodId && tick.gp > EPS && tick.hours > 0) {
      const ticks = Math.max(1, Math.ceil(shortfall / tick.gp - EPS));
      const beforeGp = state.gp;
      const beforeElapsed = state.elapsed;
      advanceClock(state, ticks * tick.hours);
      if (state.gp > beforeGp + EPS) {
        raised = true;
        continue;
      }
      if (state.elapsed === beforeElapsed) {
        return { ok: false, raised, blockedBy: `Need ${formatGp(targetGp - state.gp)} for ${purpose}; no modeled GP route.` };
      }
      continue;
    }
    return { ok: false, raised, blockedBy: `Need ${formatGp(targetGp - state.gp)} for ${purpose}; no modeled GP route.` };
  }
  return { ok: true, raised };
}

function* executePlan(
  ctx: AdviceContext,
  state: CapeLedger,
  plan: Pick<CurrentSupplyPlan, "steps">,
  options: ExecuteOptions
): Generator<void, ExecuteResult> {
  for (let i = 0; i < plan.steps.length; i += 1) {
    yield;
    const step = plan.steps[i]!;
    const method = step.method;
    if (method.progressionBlocker) return { completed: false, changed: false, blockedBy: method.progressionBlocker };
    const remaining = step.batches;
    if (!(remaining > 0)) continue;
    const isFinal = i === plan.steps.length - 1;
    const isTargetStep = isFinal && options.targetSkill !== undefined && (method.xp[options.targetSkill] ?? 0) > EPS;
    const stepKind: CapeStep["kind"] = isTargetStep ? options.kind : "supply";
    const stepSkill = isTargetStep
      ? options.targetSkill
      : !state.forecastOnly || method.lane === "passive" ? displaySkillForMethod(state, method) : undefined;
    const reason = isTargetStep ? options.reason : (options.supplyReason ?? options.reason);

    if (method.lane === "passive") {
      if (method.id === TOWNSHIP_TICK_ID) {
        if (!state.township) setTownshipClock(state, method, stepKind === "train");
        advanceClock(state, method.hours * remaining);
        return { completed: false, changed: true };
      }
      const group = passiveGroup(state, method);
      if (state.harvests.has(group)) {
        const current = state.harvests.get(group)!;
        if (current.ends > state.elapsed + EPS) advanceClock(state, current.ends - state.elapsed);
        return { completed: false, changed: true };
      }
      const affordable = affordableBatches(state, method, 1);
      if (affordable < 1) return { completed: false, changed: false, blockedBy: unavailableReason(ctx, state, method, true) };
      const scheduleOnly = isTargetStep && options.kind === "train" && !options.awaitPassiveFinal;
      const started = startHarvest(
        state, method, 1, stepSkill, stepKind === "train", reason, ctx.activeScale
      );
      if (!started) return { completed: false, changed: false, blockedBy: unavailableReason(ctx, state, method, true) };
      if (scheduleOnly) return { completed: true, changed: false };
      const harvest = state.harvests.get(group);
      if (harvest && harvest.ends > state.elapsed + EPS) advanceClock(state, harvest.ends - state.elapsed);
      return { completed: false, changed: true };
    }

    let take = remaining;
    const progressionCap = state.progression ? progressionBoundary(ctx, state, method) : Infinity;
    if (state.progression) {
      take = Math.min(take, progressionCap);
      if (take < 1) return { completed: false, changed: false,
        blockedBy: `${method.name}: mastery or pool checkpoint crossing-action ordering is not verified.` };
    }
    const boundaryFocus = methodRateSkills(ctx, method, isTargetStep ? options.targetSkill : undefined);
    const boundaryCap = batchesBeforeBoundary(state, method, ctx, boundaryFocus);
    if (Number.isFinite(boundaryCap) && take > boundaryCap) take = Math.max(1, Math.floor(boundaryCap + EPS));
    const nextH = nextHarvest(state);
    let harvestEvent = false;
    if (Number.isFinite(nextH) && method.hours > 0) {
      const perBatch = method.hours * ctx.activeScale;
      const timeLeft = nextH - state.elapsed;
      if (perBatch > 0 && timeLeft > EPS) {
        const fit = Math.floor(timeLeft / perBatch + EPS);
        if (fit >= 1 && fit < take) take = fit;
        else if (fit < 1 && take > 1) take = 1;
      }
      if (timeLeft <= EPS) harvestEvent = true;
    }
    const affordable = affordableBatches(state, method, take);
    if (affordable < take) {
      if (affordable <= 0) {
        return { completed: false, changed: false, blockedBy: unavailableReason(ctx, state, method, true) };
      }
      take = affordable;
    }
    if (!(take > 0)) continue;
    const reachedBoundary = Number.isFinite(boundaryCap) && take >= boundaryCap - EPS;
    const ran = runActive(state, method, take, stepKind, stepSkill, reason, ctx.activeScale);
    if (!ran) return { completed: false, changed: false, blockedBy: unavailableReason(ctx, state, method, true) };
    options.onActiveStep?.(method, take);
    if (take >= progressionCap) return { completed: false, changed: true };
    if (harvestEvent || (Number.isFinite(nextH) && nextH <= state.elapsed + EPS)) {
      return { completed: false, changed: true };
    }
    if (reachedBoundary || take + EPS < remaining) return { completed: false, changed: true };
  }
  return { completed: true, changed: false };
}

function ensureBackgroundTownship(ctx: AdviceContext, state: CapeLedger, asTraining: boolean): void {
  if (state.township) {
    if (asTraining && !state.township.asTraining) setTownshipClock(state, state.township.method, true);
    return;
  }
  const tick = townshipTickMethod(state);
  if (tick) setTownshipClock(state, tick, asTraining);
}

function minLevelsMet(state: CapeLedger, requirement: { skillId: string; level: number }): boolean {
  return capeLevel(state.xp[requirement.skillId] ?? 0) + EPS >= requirement.level;
}

function attributeRequirement(state: CapeLedger, requirement: RoutedUnlockRequirement): boolean {
  switch (requirement.kind) {
    case "level":
      return minLevelsMet(state, requirement);
    case "gp":
      return state.gp + EPS >= requirement.quantity;
    case "item":
      return (state.stock[requirement.itemId] ?? 0) + EPS >= requirement.quantity;
    case "slayerCoins":
      return (state.stock[SLAYER_COINS] ?? 0) + EPS >= requirement.quantity;
    case "clear":
      return (state.clears[requirement.dungeonId] ?? 0) + EPS >= requirement.count;
    case "monster":
      return (state.kills[requirement.monsterId] ?? 0) + EPS >= requirement.count;
    case "mastery": {
      const action = state.rate.snapshot.skills[requirement.skillId]?.masteryActions.find((entry) => entry.id === requirement.actionId);
      if (!action) return false;
      const xp = Math.max(action.masteryXp, xpForLevel(action.masteryLevel)) + (state.mastery[requirement.actionId] ?? 0);
      return action.masteryLevel >= requirement.level || xp > xpForLevel(requirement.level);
    }
    case "mark":
      return (state.rate.snapshot.summoningMarkCounts?.[requirement.familiarId] ?? 0) + EPS >= requirement.count;
    case "townshipTasks":
      return state.rate.snapshot.townshipTasksCompleted + EPS >= requirement.count;
    case "townshipBuildings":
      return state.rate.snapshot.townshipBuildingCount + EPS >= requirement.count;
    case "slayerTasks": {
      const snapshot = state.rate.snapshot as CompletionSnapshot & { slayerTasksCompleted?: number };
      return (snapshot.slayerTasksCompleted ?? 0) + EPS >= requirement.count;
    }
    default:
      return false;
  }
}

function isSupportedUnmetRequirement(requirement: RoutedUnlockRequirement): boolean {
  return requirement.kind === "level" || requirement.kind === "gp" || requirement.kind === "item" ||
    requirement.kind === "slayerCoins" || requirement.kind === "clear" || requirement.kind === "monster" ||
    requirement.kind === "mastery";
}

interface PrepContext {
  /** Skill whose training counts as training rather than preparation. Undefined for Max (all goals count). */
  goalSkillId?: string;
  policy: RoutePolicy;
  prepReason: string;
}

function prerequisiteConsumes(requirement: RoutedUnlockRequirement): boolean {
  if (requirement.kind === "gp" || requirement.kind === "slayerCoins") return true;
  return requirement.kind === "item" && requirement.consume !== false;
}

function* acquireCombatCount(
  ctx: AdviceContext,
  state: CapeLedger,
  sourceKind: "monster" | "dungeon",
  sourceId: string,
  count: number,
  prep: PrepContext
): Generator<void, PrerequisiteResult> {
  let lastKey = "";
  while ((sourceKind === "monster" ? state.kills[sourceId] ?? 0 : state.clears[sourceId] ?? 0) + EPS < count) {
    const before = ledgerFingerprint(state);
    if (before === lastKey) {
      return { ok: false, reason: `${sourceKind} progress for ${sourceId} can no longer improve.` };
    }
    lastKey = before;
    yield;
    yield* ctx.factory.refresh(state);
    syncTownshipClock(state);
    const have = sourceKind === "monster" ? state.kills[sourceId] ?? 0 : state.clears[sourceId] ?? 0;
    const needed = Math.max(1, Math.ceil(count - have - EPS));
    const allowManual = prep.policy === "manual";
    const methods = state.rate.methods.candidates.filter((method) =>
      method.sourceId === sourceId &&
      (sourceKind === "dungeon" ? method.sourceKind === "dungeon" : method.sourceKind === "monster") &&
      (method.idleSafe || allowManual)
    );
    let acted = false;
    for (const method of methods) {
      yield;
      const plans = yield* solvePlans(ctx, state, method, { stock: state.stock, discrete: true, manual: allowManual, batches: needed });
      if (!plans.length) continue;
      const fundedPlans = plans.filter((plan) => plan.startingGp <= state.gp + EPS);
      if (!fundedPlans.length) {
        const need = Math.min(...plans.map((plan) => plan.startingGp));
        const funding = yield* ensureGp(ctx, state, need, `${sourceId} ${sourceKind} clear`, allowManual);
        if (!funding.ok) return { ok: false, reason: funding.blockedBy };
        if (funding.raised) { acted = true; break; }
        continue;
      }
      fundedPlans.sort((a, b) => comparePlans(a, b, ctx.activeScale));
      const plan = fundedPlans[0]!;
      const result = yield* executePlan(ctx, state, plan, {
        kind: "supply",
        reason: prep.prepReason,
        supplyReason: prep.prepReason,
        awaitPassiveFinal: true,
      });
      if (result.blockedBy) return { ok: false, reason: result.blockedBy };
      acted = true;
      break;
    }
    if (!acted) return { ok: false, reason: `No idle-safe ${sourceKind} method for ${sourceId}.` };
  }
  return { ok: true };
}

function* acquireItem(
  ctx: AdviceContext,
  state: CapeLedger,
  itemId: string,
  quantity: number,
  prep: PrepContext
): Generator<void, PrerequisiteResult> {
  let lastKey = "";
  while ((state.stock[itemId] ?? 0) + EPS < quantity) {
    const before = ledgerFingerprint(state);
    if (before === lastKey) {
      return { ok: false, reason: `Supply progress for ${itemId} (${itemName(state, itemId)}) can no longer improve.` };
    }
    lastKey = before;
    yield;
    yield* ctx.factory.refresh(state);
    syncTownshipClock(state);
    const missing = quantity - (state.stock[itemId] ?? 0);
    const allowManual = prep.policy === "manual";
    const producers = state.rate.methods.producing(itemId).filter((method) => {
      if (!method.idleSafe && !allowManual) return false;
      return ((method.outputs[itemId] ?? 0) - (method.inputs[itemId] ?? 0)) > EPS;
    });
    if (!producers.length) {
      return { ok: false, reason: `Missing supply for ${itemName(state, itemId)} (${itemId}); no modeled source.` };
    }
    let acted = false;
    for (const method of producers) {
      yield;
      if (method.lane === "passive" && state.harvests.has(passiveGroup(state, method))) continue;
      const rate = (method.outputs[itemId] ?? 0) - (method.inputs[itemId] ?? 0);
      const batches = method.lane === "passive" ? 1 : Math.max(1, Math.ceil(missing / rate - EPS));
      const plans = yield* solvePlans(ctx, state, method, {
        stock: state.stock,
        discrete: true,
        manual: allowManual,
        batches,
      });
      if (!plans.length) continue;
      const affordable = plans.filter((plan) => plan.startingGp <= state.gp + EPS);
      if (!affordable.length) continue;
      affordable.sort((a, b) => comparePlans(a, b, ctx.activeScale));
      const plan = affordable[0]!;
      const result = yield* executePlan(ctx, state, plan, {
        kind: "supply",
        reason: prep.prepReason,
        supplyReason: prep.prepReason,
        awaitPassiveFinal: true,
      });
      if (result.blockedBy) return { ok: false, reason: result.blockedBy };
      acted = true;
      break;
    }
    if (!acted) {
      // Try to fund the best plan if any producer exists but needs upfront GP.
      let bestUpfront: number | undefined;
      for (const method of producers) {
        const plans = yield* solvePlans(ctx, state, method, { stock: state.stock, discrete: true, manual: allowManual, batches: 1 });
        for (const plan of plans) {
          if (plan.startingGp > state.gp + EPS) bestUpfront = Math.min(bestUpfront ?? Infinity, plan.startingGp);
        }
      }
      if (bestUpfront !== undefined) {
        const funding = yield* ensureGp(ctx, state, bestUpfront, `${itemId} supply`, allowManual);
        if (funding.ok && funding.raised) continue;
        if (!funding.ok) return { ok: false, reason: funding.blockedBy };
      }
      return { ok: false, reason: `Cannot source ${missing} × ${itemName(state, itemId)} (${itemId}) with current levels and stock.` };
    }
  }
  return { ok: true };
}

function* acquireLevel(
  ctx: AdviceContext,
  state: CapeLedger,
  skillId: string,
  level: number,
  prep: PrepContext
): Generator<void, PrerequisiteResult> {
  if (capeLevel(state.xp[skillId] ?? 0) + EPS >= level) return { ok: true };
  const checkpoint = ctx.snapshot.skills[skillId];
  if (!checkpoint?.unlocked) return { ok: false, reason: `${skillId} is locked.` };
  const prepOnly = prep.goalSkillId !== undefined && skillId !== prep.goalSkillId;
  const blockedBy = yield* runSkillGoal(ctx, state, {
    skillId,
    targetXp: xpForLevel(level),
    policy: prepOnly ? "fastest" : prep.policy,
    prepOnly,
    reason: `${prep.prepReason} Reach ${skillName(ctx, skillId)} Level ${level}.`,
  });
  if (blockedBy) return { ok: false, reason: blockedBy };
  return capeLevel(state.xp[skillId] ?? 0) + EPS >= level
    ? { ok: true }
    : { ok: false, reason: `Could not reach ${skillName(ctx, skillId)} Level ${level}.` };
}

function* acquireMastery(
  ctx: AdviceContext,
  state: CapeLedger,
  requirement: Extract<RoutedUnlockRequirement, { kind: "mastery" }>,
  prep: PrepContext
): Generator<void, PrerequisiteResult> {
  const skill = state.rate.snapshot.skills[requirement.skillId];
  const action = skill?.masteryActions.find((entry) => entry.id === requirement.actionId);
  if (!action) return { ok: false, reason: `Missing mastery action ${requirement.actionId} in ${requirement.skillId}.` };
  const targetXp = xpForLevel(requirement.level);
  const current = () => Math.max(action.masteryXp, xpForLevel(action.masteryLevel)) + (state.mastery[requirement.actionId] ?? 0);
  let lastKey = "";
  while (current() <= targetXp) {
    const before = ledgerFingerprint(state);
    if (before === lastKey) {
      return { ok: false, reason: `Mastery progress for ${requirement.actionId} can no longer improve.` };
    }
    lastKey = before;
    yield;
    yield* ctx.factory.refresh(state);
    const allowManual = prep.policy === "manual";
    const producers = state.rate.methods.candidates.filter((method) =>
      (method.masteryByAction?.[requirement.actionId] ?? 0) > EPS && (method.idleSafe || allowManual)
    );
    if (!producers.length) return { ok: false, reason: `No modeled mastery source for ${requirement.actionId}.` };
    let acted = false;
    for (const method of producers) {
      yield;
      if (method.lane === "passive" && state.harvests.has(passiveGroup(state, method))) continue;
      const per = method.masteryByAction?.[requirement.actionId] ?? 0;
      const batches = method.lane === "passive" ? 1 : awardsToExceed(current(), targetXp, per);
      const plans = yield* solvePlans(ctx, state, method, { stock: state.stock, discrete: true, manual: allowManual, batches });
      if (!plans.length) continue;
      const affordable = plans.filter((plan) => plan.startingGp <= state.gp + EPS);
      if (!affordable.length) continue;
      affordable.sort((a, b) => comparePlans(a, b, ctx.activeScale));
      const plan = affordable[0]!;
      const result = yield* executePlan(ctx, state, plan, {
        kind: "supply",
        reason: prep.prepReason,
        supplyReason: prep.prepReason,
        awaitPassiveFinal: true,
      });
      if (result.blockedBy) return { ok: false, reason: result.blockedBy };
      acted = true;
      break;
    }
    if (!acted) return { ok: false, reason: `Cannot source ${requirement.actionId} mastery with current levels and stock.` };
  }
  state.upgradedMastery.add(requirement.actionId);
  return { ok: true };
}

function requirementSignature(requirement: RoutedUnlockRequirement): string {
  switch (requirement.kind) {
    case "level": return `level:${requirement.skillId}:${requirement.level}`;
    case "mastery": return `mastery:${requirement.skillId}:${requirement.actionId}:${requirement.level}`;
    case "item": return `item:${requirement.itemId}:${requirement.quantity}:${requirement.consume === false ? 0 : 1}`;
    case "gp": return `gp:${requirement.quantity}`;
    case "slayerCoins": return `slayerCoins:${requirement.quantity}`;
    case "clear": return `clear:${requirement.dungeonId}:${requirement.count}`;
    case "monster": return `monster:${requirement.monsterId}:${requirement.count}`;
    case "mark": return `mark:${requirement.familiarId}:${requirement.count}`;
    case "townshipTasks": return `townshipTasks:${requirement.count}`;
    case "townshipBuildings": return `townshipBuildings:${requirement.count}`;
    case "slayerTasks": return `slayerTasks:${requirement.count}`;
  }
}

function replaceLedger(target: CapeLedger, source: CapeLedger): void {
  target.rate = source.rate;
  target.elapsed = source.elapsed;
  target.gp = source.gp;
  target.xp = source.xp;
  target.stock = source.stock;
  target.stockVersion = source.stockVersion;
  target.earned = source.earned;
  target.kills = source.kills;
  target.clears = source.clears;
  target.mastery = source.mastery;
  target.masteryPossible = source.masteryPossible;
  target.pool = source.pool;
  target.poolPossible = source.poolPossible;
  target.discovered = source.discovered;
  target.upgradedMastery = source.upgradedMastery;
  target.upgrades = source.upgrades;
  target.harvests = source.harvests;
  target.township = source.township;
  target.trainingHours = source.trainingHours;
  target.prepHours = source.prepHours;
  target.manual = source.manual;
  target.purchased = source.purchased;
  target.trail = target.forecastOnly ? undefined : source.trail;
  target.townStart = source.townStart;
  target.townElapsed = source.townElapsed;
  target.townXp = source.townXp;
  target.townGp = source.townGp;
}

function* acquireRequirement(
  ctx: AdviceContext,
  state: CapeLedger,
  requirement: RoutedUnlockRequirement,
  prep: PrepContext
): Generator<void, PrerequisiteResult> {
  switch (requirement.kind) {
    case "level":
      return yield* acquireLevel(ctx, state, requirement.skillId, requirement.level, prep);
    case "gp": {
      const funding = yield* ensureGp(ctx, state, requirement.quantity, "a training detour", prep.policy === "manual");
      if (!funding.ok) return { ok: false, reason: funding.blockedBy };
      spendGp(state, requirement.quantity);
      return { ok: true };
    }
    case "item":
    case "slayerCoins": {
      const itemId = requirement.kind === "item" ? requirement.itemId : SLAYER_COINS;
      const result = yield* acquireItem(ctx, state, itemId, requirement.quantity, prep);
      if (result.ok && prerequisiteConsumes(requirement)) {
        spendStock(state, itemId, requirement.quantity);
      }
      return result;
    }
    case "clear":
      return yield* acquireCombatCount(ctx, state, "dungeon", requirement.dungeonId, requirement.count, prep);
    case "monster":
      return yield* acquireCombatCount(ctx, state, "monster", requirement.monsterId, requirement.count, prep);
    case "mastery":
      return yield* acquireMastery(ctx, state, requirement, prep);
    default:
      return { ok: false, reason: `Unsupported training detour prerequisite: ${requirement.kind}.` };
  }
}

function* acquirePrerequisites(
  ctx: AdviceContext,
  state: CapeLedger,
  unlock: RoutedUnlock,
  prep: PrepContext,
  prefixCache: Map<string, CapeLedger>
): Generator<void, PrerequisiteResult> {
  let prefixKey = "";
  for (const requirement of unlock.prerequisites) {
    yield;
    prefixKey += `${requirementSignature(requirement)}|`;
    const cached = prefixCache.get(prefixKey);
    if (cached) {
      // A completed prefix owns its balances, including costs already paid.
      replaceLedger(state, copyLedger(cached));
      continue;
    }
    const paysCost = prerequisiteConsumes(requirement);
    if (!paysCost && attributeRequirement(state, requirement)) continue;
    const result = yield* acquireRequirement(ctx, state, requirement, prep);
    if (!result.ok) return result;
    if (!paysCost && !attributeRequirement(state, requirement)) {
      return { ok: false, reason: `Prerequisite ${requirement.kind} for ${unlock.name} was not satisfied.` };
    }
    yield* ctx.factory.refresh(state);
    syncTownshipClock(state);
    prefixCache.set(prefixKey, copyLedger(state));
  }
  return { ok: true };
}

function spendGp(state: CapeLedger, quantity: number): void {
  state.gp = Math.max(0, state.gp - quantity);
}

function applyRoutedSnapshotEffects(snapshot: CompletionSnapshot, effects: readonly RoutedUnlockEffect[]): CompletionSnapshot {
  let next = snapshot;
  let obstacles: string[] | undefined;
  let pillar: string | undefined;
  let pillarChanged = false;
  let purchased: string[] | undefined;
  let items = snapshot.items;
  let itemsChanged = false;
  for (const effect of effects) {
    if (effect.kind === "agilityObstacle") {
      obstacles ??= [...(snapshot.agilityBuiltObstacleIds ?? [])];
      obstacles = obstacles.filter((id) => {
        if (effect.replacesId && id === effect.replacesId) return false;
        const category = snapshot.agilityCatalog?.obstacles.find((obstacle) => obstacle.id === id)?.category;
        return category !== effect.category;
      });
      if (!obstacles.includes(effect.obstacleId)) obstacles.push(effect.obstacleId);
    } else if (effect.kind === "agilityPillar") {
      pillar = effect.pillarId;
      pillarChanged = true;
    } else if (effect.kind === "shopPurchase") {
      purchased ??= [...snapshot.shopPurchasedIds];
      if (!purchased.includes(effect.purchaseId)) purchased.push(effect.purchaseId);
    } else if (effect.kind === "ownedItem") {
      const item = items[effect.itemId];
      if (item) {
        if (items === snapshot.items) items = { ...items };
        items[effect.itemId] = { ...item, discovered: true, bankQty: Math.max(1, item.bankQty) };
        itemsChanged = true;
      }
    }
  }
  if (obstacles) next = { ...next, agilityBuiltObstacleIds: obstacles };
  if (pillarChanged) next = { ...next, agilityBuiltPillarId: pillar };
  if (purchased) next = { ...next, shopPurchasedIds: purchased };
  if (itemsChanged) next = { ...next, items };
  return next;
}

function routeUpgradeFor(unlock: RoutedUnlock): RouteUpgrade {
  const effects = unlock.effects;
  return {
    id: unlock.id,
    conflictGroup: unlock.conflictGroup,
    skillIds: unlock.skillIds,
    effects,
    applyModifiers: (mods) => unlock.applyModifiers(mods),
    ...(effects && effects.length > 0
      ? { applySnapshot: (snapshot: CompletionSnapshot) => applyRoutedSnapshotEffects(snapshot, effects) }
      : {}),
  };
}

function conflictingUpgrades(state: CapeLedger, unlock: RoutedUnlock): { replaceable: boolean; removeIds: string[] } {
  const conflicts = state.upgrades.filter((upgrade) => upgrade.conflictGroup === unlock.conflictGroup && upgrade.id !== unlock.id);
  if (conflicts.length === 0) return { replaceable: true, removeIds: [] };
  const newSlot = unlock.effects?.some((effect) => effect.kind === "agilityObstacle" || effect.kind === "agilityPillar") ?? false;
  if (!newSlot) return { replaceable: false, removeIds: [] };
  const replaceable = conflicts.every((upgrade) =>
    upgrade.effects?.some((effect) => effect.kind === "agilityObstacle" || effect.kind === "agilityPillar") ?? false
  );
  return { replaceable, removeIds: conflicts.map((upgrade) => upgrade.id) };
}

function applyUnlockUpgrade(state: CapeLedger, unlock: RoutedUnlock): boolean {
  const conflicts = conflictingUpgrades(state, unlock);
  if (!conflicts.replaceable) return false;
  const mods = emptySimModifiers();
  for (const upgrade of state.upgrades) {
    if (!conflicts.removeIds.includes(upgrade.id)) upgrade.applyModifiers(mods);
  }
  unlock.applyModifiers(mods);
  const fishingExtra = (state.rate.snapshot.skills["melvorD:Fishing"]?.fishingAdditionalPrimaryPct ?? 0) +
    (mods.skillAdditionalProductPct["melvorD:Fishing"] ?? 0);
  if (fishingExtra < 0 || fishingExtra > 100) return false;
  if (conflicts.removeIds.length) {
    state.upgrades = state.upgrades.filter((upgrade) => !conflicts.removeIds.includes(upgrade.id));
  }
  state.upgrades.push(routeUpgradeFor(unlock));
  return true;
}

interface DetourTrial {
  state: CapeLedger;
  unlock: RoutedUnlock;
  finishElapsed: number;
}

function recordDetour(
  trial: DetourTrial,
  startElapsed: number,
  baselineElapsed: number,
  goal: string
): CapeLedger {
  const { state, unlock, finishElapsed } = trial;
  const duration = state.elapsed - startElapsed;
  const formatHours = (value: number) => {
    const rounded = Number(value.toFixed(2));
    return value > 0 && value < 0.01 ? "less than 0.01 h" : `${rounded} h`;
  };
  const gain = Number.isFinite(baselineElapsed)
    ? `saves ${formatHours(baselineElapsed - finishElapsed)} of elapsed time to ${goal}`
    : `makes a previously blocked route to ${goal} possible`;
  appendStep(state, {
    action: unlock.name,
    kind: "unlock",
    hours: 0,
    startsAtHour: state.elapsed,
    supplies: [...unlock.setup],
    reason: `Apply after ${formatHours(duration)} of detour preparation; ${gain}.`,
  });
  return state;
}

function unlockAlreadySatisfied(ctx: AdviceContext, state: CapeLedger, unlock: RoutedUnlock): boolean {
  if (state.upgrades.some((upgrade) => upgrade.id === unlock.id)) return true;
  if (unlock.recurring && (unlock.recurring.items.length > 0 || unlock.recurring.skillIds?.length)) return true;
  for (const effect of unlock.effects ?? []) {
    if (effect.kind === "shopPurchase" && state.rate.snapshot.shopPurchasedIds.includes(effect.purchaseId)) return true;
    if (effect.kind === "ownedItem") {
      const item = state.rate.snapshot.items[effect.itemId];
      if (item && (item.bankQty > 0 || item.equipped || item.discovered)) {
        // Discovered is not ownership for every effect, but an owned item cannot be earned twice.
        if (item.bankQty > 0 || item.equipped) return true;
      }
    }
  }
  return false;
}

const COMBAT_ONLY_MODIFIERS: Record<string, true> = {
  combatDpsBoostPct: true,
  flatAttackIntervalMs: true,
  combatAccuracyPct: true,
  combatMinHitFromMaxPct: true,
  meleeAccuracyPct: true,
  meleeMaxHitPct: true,
  rangedAccuracyPct: true,
  rangedMaxHitPct: true,
  magicAccuracyPct: true,
  magicMaxHitPct: true,
  slayerAreaDamagePct: true,
  combatReflectPct: true,
  flatMeleeStrengthBonus: true,
  flatRangedStrengthBonus: true,
  flatMagicDamageBonus: true,
  damageReductionPct: true,
  monsterRespawnMs: true,
  combatLootDoublingPct: true,
  slayerAreaNegationFlat: true,
  damageDealtToSlayerTasksPct: true,
  attackIntervalPct: true,
  diamondLuckActive: true,
  runePreservationPct: true,
  ammoPreservationPct: true,
  flatPrayerCost: true,
  lifestealPct: true,
  autoEatBonusPct: true,
  hasSlayerBypass: true,
  slayerCoinGainPct: true,
  combatGpGainPct: true,
  prayerPointCostPct: true,
};

const SKILL_RECORD_MODIFIERS = [
  "skillIntervalBonusPct",
  "skillFlatIntervalMs",
  "skillXpBonusPct",
  "skillMasteryBonusPct",
  "skillDoublingBonusPct",
  "skillPreservationBonusPct",
  "skillDoubleItemsFlag",
  "skillAdditionalProductPct",
  "skillFlatBasePrimaryQty",
  "skillFlatAdditionalPrimaryQty",
  "flatHiddenSkillLevel",
  "noMiningNodeDamageBonusByCategory",
];

function modifiersAffectSkill(
  before: SimModifiers,
  after: SimModifiers,
  combatSkill: boolean,
  relatedSkills: ReadonlySet<string>
): boolean {
  const beforeAny = before as unknown as Record<string, unknown>;
  const afterAny = after as unknown as Record<string, unknown>;
  for (const key of Object.keys(afterAny)) {
    const nextValue = afterAny[key];
    const previousValue = beforeAny[key];
    if (key === "unlockedSynergyKeys") {
      const nextSet = after.unlockedSynergyKeys;
      const previousSet = before.unlockedSynergyKeys;
      const nextKeys = nextSet ? [...nextSet].sort().join("|") : "";
      const previousKeys = previousSet ? [...previousSet].sort().join("|") : "";
      if (nextKeys !== previousKeys) return true;
      continue;
    }
    if (SKILL_RECORD_MODIFIERS.includes(key)) {
      const nextRecord = (nextValue ?? {}) as Record<string, unknown>;
      const previousRecord = (previousValue ?? {}) as Record<string, unknown>;
      for (const id of relatedSkills) {
        if (nextRecord[id] !== previousRecord[id]) return true;
      }
      continue;
    }
    if (nextValue !== null && typeof nextValue === "object") {
      if (combatSkill && JSON.stringify(nextValue) !== JSON.stringify(previousValue)) return true;
      continue;
    }
    if (nextValue === previousValue) continue;
    if (!combatSkill && COMBAT_ONLY_MODIFIERS[key]) continue;
    return true;
  }
  return false;
}

/** Cheap pre-filter: skip unlocks whose modifier/effect changes cannot touch the probed skills. */
function modsWithUnlock(state: CapeLedger, unlock: RoutedUnlock): SimModifiers {
  const mods = emptySimModifiers();
  for (const upgrade of state.upgrades) upgrade.applyModifiers(mods);
  unlock.applyModifiers(mods);
  return mods;
}

function stableModifierValue(value: unknown): unknown {
  if (value instanceof Set) return [...value].sort();
  if (value && typeof value === "object") {
    // Modifier records are plain string-keyed maps at runtime.
    const record = value as Record<string, unknown>;
    return Object.keys(record).sort().map((key) => [key, stableModifierValue(record[key])]);
  }
  return value;
}

function modsFingerprint(mods: SimModifiers): string {
  return JSON.stringify(stableModifierValue(mods));
}

function requirementKey(requirement: RoutedUnlockRequirement): string {
  switch (requirement.kind) {
    case "level": return `level:${requirement.skillId}`;
    case "mastery": return `mastery:${requirement.skillId}:${requirement.actionId}`;
    case "item": return `item:${requirement.itemId}`;
    case "clear": return `clear:${requirement.dungeonId}`;
    case "monster": return `monster:${requirement.monsterId}`;
    case "mark": return `mark:${requirement.familiarId}`;
    default: return requirement.kind;
  }
}

function requirementAmount(requirement: RoutedUnlockRequirement): number {
  switch (requirement.kind) {
    case "level":
    case "mastery":
      return requirement.level;
    case "gp":
    case "slayerCoins":
    case "item":
      return requirement.quantity;
    case "clear":
    case "monster":
    case "mark":
    case "townshipTasks":
    case "townshipBuildings":
    case "slayerTasks":
      return requirement.count;
  }
}

function prerequisiteShape(requirements: readonly RoutedUnlockRequirement[]): string {
  return [...new Set(requirements.map(requirementKey))].sort().join("|");
}

function unmetRequirementCosts(
  state: CapeLedger,
  requirements: readonly RoutedUnlockRequirement[]
): Map<string, number> {
  const result = new Map<string, number>();
  for (const requirement of requirements) {
    if (attributeRequirement(state, requirement)) continue;
    const key = requirementKey(requirement);
    const amount = requirementAmount(requirement);
    const previous = result.get(key) ?? 0;
    const additive = requirement.kind !== "level" && requirement.kind !== "mastery";
    result.set(key, additive ? previous + amount : Math.max(previous, amount));
  }
  return result;
}

function prerequisiteCostRelation(
  state: CapeLedger,
  a: RoutedUnlock,
  b: RoutedUnlock
): "less" | "greater" | "equal" | "incomparable" {
  const costA = unmetRequirementCosts(state, a.prerequisites);
  const costB = unmetRequirementCosts(state, b.prerequisites);
  if (costA.size !== costB.size) return "incomparable";
  let aCheaper = false;
  let bCheaper = false;
  for (const [key, amountA] of costA) {
    const amountB = costB.get(key);
    if (amountB === undefined) return "incomparable";
    if (amountA + EPS < amountB) aCheaper = true;
    else if (amountB + EPS < amountA) bCheaper = true;
  }
  if (aCheaper && bCheaper) return "incomparable";
  if (aCheaper) return "less";
  if (bCheaper) return "greater";
  return "equal";
}

/** Drop same-effect unlocks whose unmet prerequisites are at least as expensive as another candidate. */
function selectNondominatedUnlocks(
  ctx: AdviceContext,
  state: CapeLedger,
  unlocks: readonly RoutedUnlock[]
): RoutedUnlock[] {
  const groups = new Map<string, RoutedUnlock[]>();
  for (const unlock of unlocks) {
    const signature = JSON.stringify([
      modsFingerprint(modsWithUnlock(state, unlock)),
      JSON.stringify(unlock.effects ?? []),
      prerequisiteShape(unlock.prerequisites),
    ]);
    const group = groups.get(signature);
    if (group) group.push(unlock);
    else groups.set(signature, [unlock]);
  }
  const kept: RoutedUnlock[] = [];
  for (const group of groups.values()) {
    for (let i = 0; i < group.length; i += 1) {
      const candidate = group[i]!;
      let dominated = false;
      for (let j = 0; j < group.length; j += 1) {
        if (i === j) continue;
        const other = group[j]!;
        const relation = prerequisiteCostRelation(state, candidate, other);
        if (relation === "greater" || relation === "equal" && other.id.localeCompare(candidate.id) < 0) {
          dominated = true;
          break;
        }
      }
      if (!dominated) kept.push(candidate);
    }
  }
  return kept;
}

function unlockMayAffectSkills(
  ctx: AdviceContext,
  state: CapeLedger,
  unlock: RoutedUnlock,
  skills: readonly string[]
): boolean {
  const before = state.rate.mods;
  const after = modsWithUnlock(state, unlock);
  const relatedBase = new Set(unlock.skillIds ?? []);
  for (const skillId of skills) {
    const related = new Set(relatedBase);
    related.add(skillId);
    const combatSkill = Boolean(COMBAT_SKILL_IDS[skillId] || state.rate.snapshot.skills[skillId]?.isCombat);
    if (modifiersAffectSkill(before, after, combatSkill, related)) return true;
  }
  if (!unlock.effects || unlock.effects.length === 0) return false;
  const probed = new Set(skills);
  if (unlock.skillIds && unlock.skillIds.some((id) => probed.has(id))) return true;
  for (const effect of unlock.effects) {
    if (effect.kind !== "agilityObstacle" && effect.kind !== "agilityPillar") continue;
    if (probed.has("melvorD:Agility")) return true;
  }
  return false;
}

function upgradeImprovesTargets(
  ctx: AdviceContext,
  before: CapeLedger,
  after: CapeLedger,
  skills: readonly string[]
): boolean {
  for (const skillId of skills) {
    const beforeRate = cachedBestEffectiveRate(ctx, before, skillId, true);
    const afterRate = cachedBestEffectiveRate(ctx, after, skillId, true);
    if (afterRate > beforeRate + EPS) return true;
    const beforeCount = trainingCandidates(before, skillId, true).length;
    const afterCount = trainingCandidates(after, skillId, true).length;
    if (afterCount !== beforeCount) return true;
  }
  return false;
}

interface SkillGoalOptions {
  skillId: string;
  targetXp: number;
  policy: RoutePolicy;
  prepOnly: boolean;
  reason: string;
}

function* advanceTownshipGoal(
  ctx: AdviceContext,
  state: CapeLedger,
  targetXp: number,
  asTraining: boolean
): Generator<void, string | undefined> {
  while ((state.xp[TOWNSHIP] ?? 0) <= targetXp) {
    const before = ledgerFingerprint(state);
    yield;
    yield* ctx.factory.refresh(state);
    syncTownshipClock(state);
    if (state.rate.snapshot.townshipPopulation === undefined) {
      return "Missing snapshot.townshipPopulation (cannot model Township hourly XP).";
    }
    const tick = state.township?.method ?? townshipTickMethod(state);
    if (!tick) return state.rate.methods.candidates.find((method) => method.id === TOWNSHIP_TICK_ID)?.progressionBlocker ??
      "Missing Township hourly tick method (skill:melvorD:Township:tick).";
    if (!state.township || state.township.asTraining !== asTraining) setTownshipClock(state, tick, asTraining);
    const per = tick.xp[TOWNSHIP] ?? 0;
    if (!(per > 0)) return "snapshot.townshipPopulation yields zero Township XP per hourly tick.";
    const ticks = awardsToExceed(state.xp[TOWNSHIP] ?? 0, targetXp, per);
    advanceClock(state, ticks * tick.hours);
    if (ledgerFingerprint(state) === before) {
      return `Township ticks can no longer improve ${skillName(ctx, TOWNSHIP)} XP.`;
    }
  }
  return undefined;
}

function* runSkillGoal(
  ctx: AdviceContext,
  state: CapeLedger,
  options: SkillGoalOptions
): Generator<void, string | undefined> {
  const { skillId, targetXp, policy, prepOnly, reason } = options;
  const name = skillName(ctx, skillId);
  const skill = ctx.snapshot.skills[skillId];
  if (!skill?.unlocked) return `${name} is locked in this save.`;
  if (skillId === TOWNSHIP) {
    if ((state.xp[skillId] ?? 0) <= targetXp) {
      return yield* advanceTownshipGoal(ctx, state, targetXp, !prepOnly);
    }
    return undefined;
  }

  const allowCombatRefresh = Boolean(skill.isCombat || COMBAT_SKILL_IDS[skillId]);
  let lastKey = "";
  while ((state.xp[skillId] ?? 0) <= targetXp) {
    const before = ledgerFingerprint(state);
    if (before === lastKey) {
      return `No further ${name} progress is possible from the current ledger state.`;
    }
    lastKey = before;
    yield;
    yield* ctx.factory.refresh(state, undefined, allowCombatRefresh);
    syncTownshipClock(state);
    if (skillId !== TOWNSHIP && !state.township) ensureBackgroundTownship(ctx, state, false);
    if ((state.xp[skillId] ?? 0) > targetXp) break;

    const search = yield* chooseTrainingPlan(ctx, state, skillId, targetXp, policy, reason);
    if (!search.choice) {
      if (search.blocker) return search.blocker;
      if (state.harvests.size > 0) {
        const nextH = nextHarvest(state);
        if (Number.isFinite(nextH) && nextH > state.elapsed + EPS) {
          advanceClock(state, nextH - state.elapsed);
          continue;
        }
      }
      return `No eligible ${name} training route at Level ${capeLevel(state.xp[skillId] ?? 0)}.`;
    }
    const choice = search.choice;
    if (choice.plan.startingGp > state.gp + EPS) {
      const funding = yield* ensureGp(ctx, state, choice.plan.startingGp, `supplies for ${choice.method.name}`, policy === "manual");
      if (!funding.ok) return funding.blockedBy;
      if (funding.raised) continue;
    }
    const executed = yield* executePlan(ctx, state, choice.plan, {
      kind: prepOnly ? "supply" : "train",
      targetSkill: skillId,
      reason,
      supplyReason: prepOnly ? reason : `Prepare supplies for ${name}.`,
      awaitPassiveFinal: false,
    });
    if (executed.blockedBy) return executed.blockedBy;
    if (!prepOnly) ctx.onStage?.("progress-segment-done");
  }
  return undefined;
}

function* buildSkillGoalRoute(
  ctx: AdviceContext,
  skillId: string,
  targetLevel: 99 | 120,
  policy: RoutePolicy,
  allowDetours = true
): Generator<void, CapeRoute> {
  let state = ctx.factory.initial();
  const skill = ctx.snapshot.skills[skillId];
  const name = skillName(ctx, skillId);
  if (!skill?.unlocked) return routeResult(state, `${name} is locked in this save.`);
  const targetXp = xpForLevel(targetLevel);
  if ((state.xp[skillId] ?? 0) > targetXp) return routeResult(state);
  if (skillId !== TOWNSHIP) ensureBackgroundTownship(ctx, state, false);
  const options: SkillGoalOptions = {
    skillId, targetXp, policy, prepOnly: false, reason: roleForPolicy(policy, targetLevel),
  };

  if (allowDetours && ctx.unlocks.length > 0) {
    while ((state.xp[skillId] ?? 0) <= targetXp) {
      let baseline: { state: CapeLedger; blockedBy?: string } | undefined;
      let baselineElapsed = Infinity;
      let bestTrial: DetourTrial | undefined;
      const prerequisitePrefixCache = new Map<string, CapeLedger>();
      const relevantUnlocks = selectNondominatedUnlocks(ctx, state, ctx.unlocks.filter((unlock) => {
        if (unlock.skillIds && !unlock.skillIds.includes(skillId)) return false;
        if (unlockAlreadySatisfied(ctx, state, unlock)) return false;
        if (unlock.recurring && unlock.recurring.items.length > 0) return false;
        if (!conflictingUpgrades(state, unlock).replaceable) return false;
        return !unlock.prerequisites.some((requirement) =>
          !attributeRequirement(state, requirement) && !isSupportedUnmetRequirement(requirement)
        );
      }));
      for (let i = 0; i < relevantUnlocks.length; i += 1, ctx.onStage?.("progress-unlock-done")) {
        yield;
        ctx.onStage?.("progress-unlock-start");
        const unlock = relevantUnlocks[i]!;
        const probeSkills = unlock.skillIds && unlock.skillIds.length > 0
          ? [...new Set([skillId, ...unlock.skillIds])]
          : [skillId];
        if (!unlockMayAffectSkills(ctx, state, unlock, probeSkills)) continue;
        const probeKey = JSON.stringify([
          state.rate.key,
          state.upgrades.map((upgrade) => upgrade.id),
          state.stockVersion,
          skillId,
          unlock.id,
          probeSkills,
        ]);
        let improves = ctx.probeCache.get(probeKey);
        if (improves === undefined) {
          ctx.onStage?.("detour-pass", unlock.id);
          const probe = copyLedger(state, "forecast");
          if (!applyUnlockUpgrade(probe, unlock)) continue;
          yield* ctx.factory.refresh(probe, new Set(probeSkills));
          syncTownshipClock(probe);
          improves = upgradeImprovesTargets(ctx, state, probe, probeSkills);
          ctx.probeCache.set(probeKey, improves, 1);
          ctx.onStage?.("detour-probe", unlock.id);
        }
        if (!improves) continue;
        ctx.onStage?.("detour-rate-improves", unlock.id);
        if (!baseline) {
          const continuation = copyLedger(state);
          const blockedBy = yield* runSkillGoal(ctx, continuation, options);
          baseline = { state: continuation, blockedBy };
          if (!blockedBy) baselineElapsed = continuation.elapsed;
        }
        const cutoff = (bestTrial?.finishElapsed ?? baselineElapsed) - TIME_EPS;
        const trial = copyLedger(state);
        const prep: PrepContext = {
          goalSkillId: skillId, policy, prepReason: "Prepare prerequisites for a training detour.",
        };
        const acquired = yield* continueBeforeElapsed(
          trial, cutoff, acquirePrerequisites(ctx, trial, unlock, prep, prerequisitePrefixCache)
        );
        if (acquired === ELAPSED_CUTOFF || !acquired.ok) continue;
        // Compare the unlock's own effect at the same trial levels/snapshot before replaying.
        const beforeEffect = copyLedger(trial, "forecast");
        yield* ctx.factory.refresh(beforeEffect);
        if (!applyUnlockUpgrade(trial, unlock)) continue;
        yield* ctx.factory.refresh(trial);
        syncTownshipClock(trial);
        if (!upgradeImprovesTargets(ctx, beforeEffect, trial, [skillId, ...(unlock.skillIds ?? [])])) continue;
        const replay = copyLedger(trial, "forecast");
        const outcome = yield* continueBeforeElapsed(replay, cutoff, runSkillGoal(ctx, replay, options));
        if (outcome === ELAPSED_CUTOFF) continue;
        ctx.onStage?.("detour-eval", unlock.id);
        if (!outcome) bestTrial = { state: trial, unlock, finishElapsed: replay.elapsed };
      }
      if (!bestTrial) {
        if (baseline) return routeResult(baseline.state, baseline.blockedBy);
        break;
      }
      state = recordDetour(bestTrial, state.elapsed, baselineElapsed, `${name} Level ${targetLevel}`);
    }
    ctx.onStage?.(policy === "highestXp" ? "highest-xp" : policy, `${skillId}:${targetLevel}`);
  }
  const blockedBy = yield* runSkillGoal(ctx, state, options);
  return routeResult(state, blockedBy);
}

function currentStockCandidateDiagnosis(
  ctx: AdviceContext,
  state: CapeLedger,
  skillId: string
): string {
  const name = skillName(ctx, skillId);
  const candidates = trainingCandidates(state, skillId, false);
  if (candidates.length === 0) {
    const unresolved = state.rate.methods.forSkill(skillId).find((method) => method.xpTransitionBlocker);
    return unresolved?.xpTransitionBlocker ?? `No modeled ${name} training method at Level ${capeLevel(state.xp[skillId] ?? 0)}.`;
  }
  candidates.sort((a, b) =>
    cachedMethodRate(ctx, state, b, skillId) - cachedMethodRate(ctx, state, a, skillId) || a.id.localeCompare(b.id)
  );
  const method = candidates[0]!;
  const first = method.firstBatchInputs ?? method.inputs;
  const needed = new Set<string>([...Object.keys(first), ...Object.keys(method.inputs)]);
  for (const id of needed) {
    const need = Math.max(method.inputs[id] ?? 0, first[id] ?? 0);
    const have = state.stock[id] ?? 0;
    if (have + EPS < need) {
      return `Restock ${itemName(state, id)} (${id}): ${Math.ceil(need - have - EPS).toLocaleString("en-US")} more needed for ${method.name}.`;
    }
  }
  if (method.gpCost > state.gp + EPS) {
    return `Restock GP: ${formatGp(method.gpCost - state.gp)} needed for ${method.name}.`;
  }
  return `Restock supplies for ${method.name}.`;
}

/** Simulate training with only saved inventory and GP; no acquisition, GP grind, or detours. */
function* buildCurrentStockRoute(
  ctx: AdviceContext,
  skillId: string,
  targetXp: number,
  onStop?: (state: CapeLedger) => void,
  state = ctx.factory.initial()
): Generator<void, CapeRoute> {
  const finish = (blockedBy?: string): CapeRoute => {
    onStop?.(state);
    return routeResult(state, blockedBy);
  };
  const skill = ctx.snapshot.skills[skillId];
  const name = skillName(ctx, skillId);
  if (!skill?.unlocked) return finish(`${name} is locked in this save.`);
  if (skillId === TOWNSHIP) {
    if ((state.xp[skillId] ?? 0) <= targetXp) {
      const stopped = yield* advanceTownshipGoal(ctx, state, targetXp, true);
      if (stopped) return finish(stopped);
    }
    return finish();
  }

  const allowCombatRefresh = Boolean(skill.isCombat || COMBAT_SKILL_IDS[skillId]);
  let lastKey = "";
  while ((state.xp[skillId] ?? 0) <= targetXp) {
    const before = ledgerFingerprint(state);
    if (before === lastKey) {
      return finish(currentStockCandidateDiagnosis(ctx, state, skillId));
    }
    lastKey = before;
    yield;
    yield* ctx.factory.refresh(state, undefined, allowCombatRefresh);
    syncTownshipClock(state);
    const candidates = trainingCandidates(state, skillId, false);
    let best: { method: CurrentMethod; take: number; rate: number } | undefined;
    for (const method of candidates) {
      if (method.lane === "passive" && state.harvests.has(passiveGroup(state, method))) continue;
      const desired = maxBatchesToStop(ctx, state, method, skillId, targetXp);
      const affordable = affordableBatches(state, method, desired);
      if (affordable < 1) continue;
      const take = Math.min(desired, affordable);
      const rate = cachedMethodRate(ctx, state, method, skillId);
      if (!best || rate > best.rate + EPS || (Math.abs(rate - best.rate) <= EPS && method.id < best.method.id)) {
        best = { method, take, rate };
      }
    }
    if (!best) {
      if (state.harvests.size > 0) {
        const nextH = nextHarvest(state);
        if (Number.isFinite(nextH) && nextH > state.elapsed + EPS) {
          advanceClock(state, nextH - state.elapsed);
          continue;
        }
      }
      return finish(currentStockCandidateDiagnosis(ctx, state, skillId));
    }
    if (best.method.lane === "passive") {
      const started = startHarvest(
        state, best.method, 1, displaySkillForMethod(state, best.method), true, REASON_CURRENT_STOCK, ctx.activeScale
      );
      if (!started) return finish(currentStockCandidateDiagnosis(ctx, state, skillId));
    } else {
      const ran = runActive(state, best.method, best.take, "train", skillId, REASON_CURRENT_STOCK, ctx.activeScale);
      if (!ran) return finish(currentStockCandidateDiagnosis(ctx, state, skillId));
    }
  }
  return finish();
}

function maxCapePrice(snapshot: CompletionSnapshot): number {
  const entry = snapshot.shopCatalog?.find((shop) =>
    shop.id === MAX_CAPE_ID || shop.containsItemIds.includes(MAX_CAPE_ID)
  );
  return entry && entry.gpCost > 0 ? entry.gpCost : MAX_CAPE_FALLBACK_GP;
}

function maxCapeOwned(snapshot: CompletionSnapshot): boolean {
  const item = snapshot.items[MAX_CAPE_ID];
  return Boolean(item && (item.bankQty > 0 || item.equipped));
}

function maxSkillsRemaining(ctx: AdviceContext, state: CapeLedger): string[] {
  const remaining: string[] = [];
  for (const [id] of BASE_SKILLS) {
    if ((state.xp[id] ?? 0) <= xpForLevel(99)) remaining.push(id);
  }
  return remaining;
}

function* scheduleFreeFarmingHarvest(ctx: AdviceContext, state: CapeLedger): Generator<void, boolean> {
  if ((state.xp[FARMING] ?? 0) > xpForLevel(99)) return false;
  const candidates = trainingCandidates(state, FARMING, false)
    .filter((method) => !state.harvests.has(passiveGroup(state, method)) && affordableBatches(state, method, 1) >= 1)
    .sort((a, b) =>
      cachedMethodRate(ctx, state, b, FARMING) - cachedMethodRate(ctx, state, a, FARMING) || a.id.localeCompare(b.id)
    );
  let started = false;
  for (const method of candidates) {
    yield;
    if (state.harvests.has(passiveGroup(state, method))) continue;
    if (affordableBatches(state, method, 1) < 1) continue;
    if (startHarvest(state, method, 1, FARMING, true, "Background Farming crop runs alongside active work.", ctx.activeScale)) {
      started = true;
    }
  }
  return started;
}

interface MaxFirstSegmentCandidate {
  signature: string;
  kind: "train" | "gp";
  skillId?: string;
  method?: CurrentMethod;
  plan?: CurrentSupplyPlan;
  gpTarget?: number;
  reason?: string;
}

interface MaxCandidateEnumeration {
  candidates: MaxFirstSegmentCandidate[];
  blockers: string[];
}

interface CandidateApplyResult {
  ok: boolean;
  changed: boolean;
  blockedBy?: string;
}

function maxContinuationKey(state: CapeLedger, allowManual: boolean): string {
  const harvests = [...state.harvests.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([group, harvest]) => [
      group,
      harvest.method.id,
      harvest.batches,
      rounded(harvest.ends - state.elapsed),
      harvest.skillId ?? "",
      harvest.training ? 1 : 0,
      Object.values(harvest.reservations)
        .map((reservation) => [
          reservation.id,
          rounded(reservation.required),
          rounded(reservation.grossInput),
          rounded(reservation.grossOutput),
        ])
        .sort((a, b) => String(a[0]).localeCompare(String(b[0]))),
    ]);
  // The suffix stops at 99. It cannot upgrade new mastery actions and funds GP
  // from increases in total stock, not from the earned portion of those balances.
  const targetXp = xpForLevel(99);
  return JSON.stringify([
    allowManual ? 1 : 0,
    state.rate.key,
    BASE_SKILLS.map(([id]) => (state.xp[id] ?? 0) > targetXp ? null : state.xp[id] ?? 0),
    rounded(state.gp),
    fingerprintRecord(state.stock),
    fingerprintRecord(state.clears),
    [...state.upgradedMastery].sort().map((id) => [id, rounded(state.mastery[id] ?? 0)]),
    state.upgrades.map((upgrade) => upgrade.id),
    state.township
      ? [state.township.method.id, rounded(state.township.next - state.elapsed), state.township.asTraining]
      : null,
    harvests,
    state.purchased ? 1 : 0,
  ]);
}

function* enumerateMaxFirstSegments(
  ctx: AdviceContext,
  state: CapeLedger,
  allowManual: boolean
): Generator<void, MaxCandidateEnumeration> {
  const remaining = maxSkillsRemaining(ctx, state);
  const remainingSet = new Set(remaining);
  const policy: RoutePolicy = allowManual ? "manual" : "fastest";
  const candidates: MaxFirstSegmentCandidate[] = [];
  const unfunded = new Set<number>();
  const blockers: string[] = [];

  for (const [skillId] of BASE_SKILLS) {
    if (!remainingSet.has(skillId) || skillId === TOWNSHIP) continue;
    if (!ctx.snapshot.skills[skillId]?.unlocked) continue;
    yield;
    const search = yield* chooseTrainingPlan(
      ctx,
      state,
      skillId,
      xpForLevel(99),
      policy,
      roleForPolicy(policy, 99),
      remainingSet
    );
    if (!search.choice) {
      if (search.blocker) blockers.push(search.blocker);
      if (search.needsGp !== undefined) unfunded.add(search.needsGp);
      continue;
    }
    const choice = search.choice;
    if (choice.plan.startingGp > state.gp + EPS) {
      unfunded.add(choice.plan.startingGp);
      continue;
    }
    candidates.push({
      signature: `${skillId}|${choice.method.id}|${planSignature(choice.plan)}`,
      kind: "train",
      skillId,
      method: choice.method,
      plan: choice.plan,
      reason: choice.reason,
    });
  }

  const gpSources = resolvedGpSources(ctx, state, allowManual);
  if (gpSources.length > 0) {
    const targets = new Set<number>(unfunded);
    const price = maxCapePrice(state.rate.snapshot);
    if (price > state.gp + EPS) targets.add(price);
    for (const target of [...targets].filter((value) => value > state.gp + EPS).sort((a, b) => a - b)) {
      candidates.push({
        signature: `gp|${rounded(target)}`,
        kind: "gp",
        gpTarget: target,
      });
    }
  }

  return { candidates, blockers };
}

function* applyMaxCandidate(
  ctx: AdviceContext,
  state: CapeLedger,
  candidate: MaxFirstSegmentCandidate,
  allowManual: boolean
): Generator<void, CandidateApplyResult> {
  const before = ledgerFingerprint(state);
  if (candidate.kind === "gp") {
    const funding = yield* ensureGp(ctx, state, candidate.gpTarget!, "Max Skillcape", allowManual);
    const changed = ledgerFingerprint(state) !== before;
    if (!funding.ok && !changed) return { ok: false, changed: false, blockedBy: funding.blockedBy };
    return { ok: true, changed, ...(funding.ok ? {} : { blockedBy: funding.blockedBy }) };
  }
  const skillId = candidate.skillId!;
  const method = candidate.method!;
  const plan = candidate.plan!;
  if (plan.startingGp > state.gp + EPS) {
    return {
      ok: false,
      changed: false,
      blockedBy: `Need ${formatGp(plan.startingGp - state.gp)} upfront for ${method.name}.`,
    };
  }
  const executed = yield* executePlan(ctx, state, plan, {
    kind: "train",
    targetSkill: skillId,
    reason: candidate.reason ?? roleForPolicy("fastest", 99),
    supplyReason: state.forecastOnly ? undefined : `Prepare supplies for ${skillName(ctx, skillId)}.`,
    awaitPassiveFinal: false,
  });
  const changed = ledgerFingerprint(state) !== before;
  if (executed.blockedBy) return { ok: false, changed, blockedBy: executed.blockedBy };
  return { ok: true, changed };
}

/** Shared-ledger deterministic continuation: shared production, then multi-skill XP, then stable IDs. */
function* chooseBaselineMaxSegment(
  ctx: AdviceContext,
  state: CapeLedger,
  allowManual: boolean,
  deferred: Set<string>
): Generator<void, { skillId?: string; choice?: TrainingChoice; blocker?: string; needsGp?: number }> {
  const remaining = maxSkillsRemaining(ctx, state);
  const trainable = remaining.filter((id) => id !== TOWNSHIP && ctx.snapshot.skills[id]?.unlocked);
  if (trainable.length === 0) return {};
  const neededBy = new Map<string, Set<string>>();
  const methodsBySkill = new Map<string, CurrentMethod[]>();
  for (const skillId of trainable) {
    const methods = trainingCandidates(state, skillId, allowManual);
    methodsBySkill.set(skillId, methods);
    for (const method of methods) {
      for (const id of Object.keys(method.inputs)) {
        let users = neededBy.get(id);
        if (!users) {
          users = new Set();
          neededBy.set(id, users);
        }
        users.add(skillId);
      }
      for (const id of Object.keys(method.firstBatchInputs ?? {})) {
        let users = neededBy.get(id);
        if (!users) {
          users = new Set();
          neededBy.set(id, users);
        }
        users.add(skillId);
      }
    }
  }
  const ordered = trainable.map((skillId) => {
    const methods = methodsBySkill.get(skillId) ?? [];
    let shared = false;
    let multiGoal = 0;
    for (const method of methods) {
      let goals = 0;
      for (const id of remaining) if ((method.xp[id] ?? 0) > EPS) goals += 1;
      if (goals > multiGoal) multiGoal = goals;
      for (const id in method.outputs) {
        const net = (method.outputs[id] ?? 0) - (method.inputs[id] ?? 0);
        if (!(net > EPS)) continue;
        const users = neededBy.get(id);
        if (users && [...users].some((user) => user !== skillId)) {
          shared = true;
          break;
        }
      }
      if (shared) break;
    }
    return { skillId, shared, multiGoal };
  });
  ordered.sort((a, b) =>
    Number(b.shared) - Number(a.shared) ||
    b.multiGoal - a.multiGoal ||
    a.skillId.localeCompare(b.skillId)
  );
  const policy: RoutePolicy = allowManual ? "manual" : "fastest";
  let firstBlocker: string | undefined;
  let needsGp: number | undefined;
  for (const entry of ordered) {
    if (deferred.has(entry.skillId)) continue;
    yield;
    const search = yield* chooseTrainingPlan(
      ctx,
      state,
      entry.skillId,
      xpForLevel(99),
      policy,
      state.forecastOnly ? "" : roleForPolicy(policy, 99),
      new Set(remaining),
      true,
    );
    if (search.choice) return { skillId: entry.skillId, choice: search.choice };
    if (search.blocker) {
      firstBlocker ??= search.blocker;
      deferred.add(entry.skillId);
    }
    if (search.needsGp !== undefined && (needsGp === undefined || search.needsGp < needsGp)) needsGp = search.needsGp;
  }
  return { blocker: firstBlocker, needsGp };
}

function* baselineMaxContinuation(
  ctx: AdviceContext,
  state: CapeLedger,
  allowManual: boolean,
  visited?: MaxContinuationBoundary[]
): Generator<void, MaxContinuationOutcome> {
  if (!state.township) ensureBackgroundTownship(ctx, state, true);
  let lastKey = "";
  const deferred = new Set<string>();
  let waveRemaining: Set<string> | undefined;
  let reconsidered = false;
  let lastBlocker: string | undefined;
  for (;;) {
    yield;
    yield* ctx.factory.refresh(state);
    syncTownshipClock(state);
    if (!state.township) ensureBackgroundTownship(ctx, state, true);
    const remaining = maxSkillsRemaining(ctx, state);
    if (deferred.size > 0 && waveRemaining &&
      [...waveRemaining].some((id) => (state.xp[id] ?? 0) > xpForLevel(99))) {
      deferred.clear();
      waveRemaining = undefined;
      reconsidered = false;
      lastBlocker = undefined;
    }
    if (deferred.size === 0) waveRemaining = undefined;
    // The continuation depends on the deferred wave; only memoize empty-deferral boundaries.
    if (visited && deferred.size === 0) {
      const boundaryKey = maxContinuationKey(state, allowManual);
      const memo = ctx.maxContinuations.get(boundaryKey);
      if (memo) {
        return {
          elapsed: state.elapsed + memo.durationHours,
          blockedBy: memo.blockedBy,
        };
      }
      if (visited.length >= MAX_CONTINUATION_BOUNDARIES) visited.shift();
      visited.push({ key: boundaryKey, elapsed: state.elapsed });
    }
    const before = ledgerFingerprint(state);
    if (before === lastKey) return { elapsed: state.elapsed, blockedBy: "Max continuation can no longer improve." };
    lastKey = before;
    if (remaining.length === 0) break;
    const unlockedRemaining = remaining.filter((id) => ctx.snapshot.skills[id]?.unlocked);
    const activeUnlocked = unlockedRemaining.filter((id) => id !== TOWNSHIP);
    if (activeUnlocked.length === 0) {
      if (unlockedRemaining.includes(TOWNSHIP)) {
        const stopped = yield* advanceTownshipGoal(ctx, state, xpForLevel(99), true);
        if (stopped) return { elapsed: state.elapsed, blockedBy: stopped };
        reconsidered = false;
        continue;
      }
      const locked = remaining.map((id) => skillName(ctx, id));
      return {
        elapsed: state.elapsed,
        blockedBy: `Locked skill${locked.length === 1 ? "" : "s"} required for Max: ${locked.join(", ")}.`,
      };
    }

    const trainable = remaining.filter((id) => id !== TOWNSHIP && ctx.snapshot.skills[id]?.unlocked);
    const hasActive = trainable.some((id) => !deferred.has(id));
    yield* scheduleFreeFarmingHarvest(ctx, state);
    const next = hasActive
      ? yield* chooseBaselineMaxSegment(ctx, state, allowManual, deferred)
      : {};
    if (next.blocker) lastBlocker = next.blocker;
    if (deferred.size > 0 && waveRemaining === undefined) waveRemaining = new Set(remaining);
    if (!next.choice || !next.skillId) {
      let advanced = false;
      if (next.needsGp !== undefined) {
        const funding = yield* ensureGp(ctx, state, next.needsGp, "Max supplies", allowManual);
        if (!funding.ok) return { elapsed: state.elapsed, blockedBy: funding.blockedBy };
        if (funding.raised) advanced = true;
      }
      if (!advanced && state.harvests.size > 0) {
        const nextH = nextHarvest(state);
        if (Number.isFinite(nextH) && nextH > state.elapsed + EPS) {
          advanceClock(state, nextH - state.elapsed);
          advanced = true;
        }
      }
      const hasNonDeferred = trainable.some((id) => !deferred.has(id));
      if (advanced) {
        if (!hasNonDeferred) {
          deferred.clear();
          waveRemaining = undefined;
        }
        reconsidered = false;
        continue;
      }
      if (!hasNonDeferred && deferred.size > 0) {
        if (!reconsidered) {
          deferred.clear();
          waveRemaining = undefined;
          reconsidered = true;
          // No ledger transition occurred; clearing the wave makes new work eligible.
          lastKey = "";
          continue;
        }
      }
      return { elapsed: state.elapsed, blockedBy: next.blocker ?? lastBlocker ?? "No available Max Skillcape training route." };
    }
    const choice = next.choice;
    if (choice.plan.startingGp > state.gp + EPS) {
      const funding = yield* ensureGp(ctx, state, choice.plan.startingGp, `supplies for ${choice.method.name}`, allowManual);
      if (!funding.ok) return { elapsed: state.elapsed, blockedBy: funding.blockedBy };
      if (funding.raised) {
        reconsidered = false;
        continue;
      }
    }
    const executed = yield* executePlan(ctx, state, choice.plan, {
      kind: "train",
      targetSkill: next.skillId,
      reason: choice.reason,
      supplyReason: state.forecastOnly ? undefined : `Prepare supplies for ${skillName(ctx, next.skillId)}.`,
      awaitPassiveFinal: false,
    });
    reconsidered = false;
    if (executed.blockedBy) return { elapsed: state.elapsed, blockedBy: executed.blockedBy };
  }

  const purchase = yield* finishMaxCapePurchase(ctx, state, allowManual);
  if (!purchase.ok) return { elapsed: state.elapsed, blockedBy: purchase.blockedBy };
  if (purchase.raised) {
    const second = yield* finishMaxCapePurchase(ctx, state, allowManual);
    if (!second.ok) return { elapsed: state.elapsed, blockedBy: second.blockedBy };
  }
  return { elapsed: state.elapsed };
}

function projectMaxContinuation(
  ctx: AdviceContext, state: CapeLedger, allowManual: boolean
): Generator<void, MaxContinuationOutcome>;
function projectMaxContinuation(
  ctx: AdviceContext, state: CapeLedger, allowManual: boolean, elapsedCutoff: number | undefined
): Generator<void, MaxContinuationOutcome | typeof ELAPSED_CUTOFF>;
function* projectMaxContinuation(
  ctx: AdviceContext, state: CapeLedger, allowManual: boolean, elapsedCutoff = Infinity
): Generator<void, MaxContinuationOutcome | typeof ELAPSED_CUTOFF> {
  if (state.elapsed >= elapsedCutoff) return ELAPSED_CUTOFF;
  const key = maxContinuationKey(state, allowManual);
  const memo = ctx.maxContinuations.get(key);
  if (memo) {
    const elapsed = state.elapsed + memo.durationHours;
    if (elapsed >= elapsedCutoff) return ELAPSED_CUTOFF;
    return { elapsed, blockedBy: memo.blockedBy };
  }
  ctx.onStage?.("max-continuation", 1);
  const startElapsed = state.elapsed;
  const visited: MaxContinuationBoundary[] = [];
  const forecastContext = ctx.maxForecastFrontierStats
    ? { ...ctx, frontierStats: ctx.maxForecastFrontierStats }
    : ctx;
  const outcome = yield* continueBeforeElapsed(
    state, elapsedCutoff, baselineMaxContinuation(forecastContext, state, allowManual, visited)
  );
  if (outcome === ELAPSED_CUTOFF || outcome.elapsed >= elapsedCutoff) return ELAPSED_CUTOFF;
  // Only complete replays have reusable durations or genuine blockers.
  for (const boundary of visited) {
    ctx.maxContinuations.set(boundary.key, {
      durationHours: outcome.elapsed - boundary.elapsed,
      blockedBy: outcome.blockedBy,
    }, 1);
  }
  ctx.maxContinuations.set(key, {
    durationHours: outcome.elapsed - startElapsed,
    blockedBy: outcome.blockedBy,
  }, 1);
  return outcome;
}

function* finishMaxCapePurchase(
  ctx: AdviceContext,
  state: CapeLedger,
  allowManual: boolean
): Generator<void, FundingResult> {
  const price = maxCapePrice(state.rate.snapshot);
  if (state.purchased) return { ok: true, raised: false };
  if (state.gp + EPS < price) {
    const funding = yield* ensureGp(ctx, state, price, "Max Skillcape", allowManual);
    if (!funding.ok) return funding;
    if (funding.raised) return { ok: true, raised: true };
  }
  spendGp(state, price);
  state.purchased = true;
  if (!state.forecastOnly) {
    appendStep(state, {
      action: "Buy Max Skillcape",
      kind: "purchase",
      hours: 0,
      startsAtHour: state.elapsed,
      supplies: [`${price.toLocaleString("en-US")} GP`],
      reason: "Purchase the Max Skillcape from the shop once all 24 skills are Level 99.",
    });
  }
  return { ok: true, raised: false };
}

function* runMaxGoal(
  ctx: AdviceContext,
  state: CapeLedger,
  allowManual: boolean
): Generator<void, CapeRoute> {
  if (maxCapeOwned(ctx.snapshot)) return routeResult(state);
  if (!state.township) ensureBackgroundTownship(ctx, state, true);
  let lastKey = "";
  for (;;) {
    yield;
    yield* ctx.factory.refresh(state);
    syncTownshipClock(state);
    if (!state.township) ensureBackgroundTownship(ctx, state, true);
    const before = ledgerFingerprint(state);
    if (before === lastKey) return routeResult(state, "Max route can no longer improve.");
    lastKey = before;
    const remaining = maxSkillsRemaining(ctx, state);
    if (remaining.length === 0) break;
    ctx.onStage?.("max-commit", remaining.length);
    const unlockedRemaining = remaining.filter((id) => ctx.snapshot.skills[id]?.unlocked);
    const hasLockedGoal = unlockedRemaining.length !== remaining.length;
    const activeUnlocked = unlockedRemaining.filter((id) => id !== TOWNSHIP);
    if (activeUnlocked.length === 0) {
      if (unlockedRemaining.includes(TOWNSHIP)) {
        const stopped = yield* advanceTownshipGoal(ctx, state, xpForLevel(99), true);
        if (stopped) return routeResult(state, stopped);
        continue;
      }
      const locked = remaining.map((id) => skillName(ctx, id));
      return routeResult(state, `Locked skill${locked.length === 1 ? "" : "s"} required for Max: ${locked.join(", ")}.`);
    }

    yield* scheduleFreeFarmingHarvest(ctx, state);
    const enumeration = yield* enumerateMaxFirstSegments(ctx, state, allowManual);
    if (enumeration.candidates.length === 0) {
      if (state.harvests.size > 0) {
        const nextH = nextHarvest(state);
        if (Number.isFinite(nextH) && nextH > state.elapsed + EPS) {
          advanceClock(state, nextH - state.elapsed);
          continue;
        }
      }
      const locked = remaining.filter((id) => !ctx.snapshot.skills[id]?.unlocked);
      if (locked.length > 0) {
        return routeResult(state, `Locked skill${locked.length === 1 ? "" : "s"} required for Max: ${locked.map((id) => skillName(ctx, id)).join(", ")}.`);
      }
      return routeResult(state, enumeration.blockers[0] ?? "No available Max Skillcape training route.");
    }

    let bestCompleted: { candidate: MaxFirstSegmentCandidate; elapsed: number } | undefined;
    let fallback: { candidate: MaxFirstSegmentCandidate; blockedBy?: string } | undefined;
    for (const candidate of enumeration.candidates) {
      yield;
      const trial = copyLedger(state, "forecast");
      const applied = yield* applyMaxCandidate(ctx, trial, candidate, allowManual);
      if (!applied.changed) continue;
      if (!fallback) fallback = { candidate, blockedBy: applied.blockedBy };
      // A locked goal makes every purchase continuation impossible. Keep the first
      // deterministic achievable segment instead of replaying the same blocked suffixes.
      // A sole candidate also needs no projection because there is no ordering choice.
      if (hasLockedGoal || enumeration.candidates.length === 1) break;
      const cutoff = bestCompleted === undefined ? undefined : bestCompleted.elapsed - TIME_EPS;
      const projection = yield* timeMaxWork(
        ctx.maxTimingStage, "forecast", projectMaxContinuation(ctx, trial, allowManual, cutoff)
      );
      if (projection !== ELAPSED_CUTOFF &&
        !projection.blockedBy && (cutoff === undefined || projection.elapsed < cutoff)) {
        bestCompleted = { candidate, elapsed: projection.elapsed };
      }
    }

    if (bestCompleted) {
      const applied = yield* applyMaxCandidate(ctx, state, bestCompleted.candidate, allowManual);
      if (applied.changed) ctx.onStage?.("progress-max-applied");
      if (!applied.ok) return routeResult(state, applied.blockedBy ?? "Max route selected segment could not run.");
      continue;
    }
    if (fallback) {
      const applied = yield* applyMaxCandidate(ctx, state, fallback.candidate, allowManual);
      if (!applied.changed) return routeResult(state, applied.blockedBy ?? fallback.blockedBy ?? "Max route progress stalled.");
      ctx.onStage?.("progress-max-applied");
      continue;
    }
    return routeResult(state, enumeration.blockers[0] ?? "No available Max Skillcape training route.");
  }

  const purchase = yield* finishMaxCapePurchase(ctx, state, allowManual);
  if (!purchase.ok) return routeResult(state, purchase.blockedBy);
  if (purchase.raised) {
    const second = yield* finishMaxCapePurchase(ctx, state, allowManual);
    if (!second.ok) return routeResult(state, second.blockedBy);
  }
  return routeResult(state);
}

function* buildMaxRouteWork(
  ctx: AdviceContext,
  ref: MaxRouteRef,
  allowManual: boolean
): Generator<void, CapeRoute> {
  ensureBackgroundTownship(ctx, ref.state, true);
  const initialGoals = maxSkillsRemaining(ctx, ref.state);
  if (!initialGoals.length) return yield* runMaxGoal(ctx, ref.state, allowManual);
  const canFinish = initialGoals.every((id) => ctx.snapshot.skills[id]?.unlocked);
  if (canFinish && ctx.unlocks.length > 0) {
    let accepted = true;
    while (accepted) {
      accepted = false;
      const remainingSkills = maxSkillsRemaining(ctx, ref.state);
      if (!remainingSkills.length) break;
      let baseline: MaxContinuationOutcome | undefined;
      let baselineElapsed = Infinity;
      let bestTrial: DetourTrial | undefined;
      const prerequisitePrefixCache = new Map<string, CapeLedger>();
      const relevantUnlocks = selectNondominatedUnlocks(ctx, ref.state, ctx.unlocks.filter((unlock) => {
        if (unlockAlreadySatisfied(ctx, ref.state, unlock)) return false;
        if (unlock.recurring && unlock.recurring.items.length > 0) return false;
        if (!conflictingUpgrades(ref.state, unlock).replaceable) return false;
        return !unlock.prerequisites.some((requirement) =>
          !attributeRequirement(ref.state, requirement) && !isSupportedUnmetRequirement(requirement)
        );
      }));
      for (let i = 0; i < relevantUnlocks.length; i += 1, ctx.onStage?.("progress-unlock-done")) {
        yield;
        ctx.onStage?.("progress-unlock-start");
        const unlock = relevantUnlocks[i]!;
        const probeSkills = unlock.skillIds && unlock.skillIds.length > 0
          ? [...new Set([...remainingSkills, ...unlock.skillIds])]
          : remainingSkills;
        if (!unlockMayAffectSkills(ctx, ref.state, unlock, probeSkills)) continue;
        const probeKey = JSON.stringify([
          ref.state.rate.key,
          ref.state.upgrades.map((upgrade) => upgrade.id),
          ref.state.stockVersion,
          "max",
          unlock.id,
          probeSkills,
        ]);
        let improves = ctx.probeCache.get(probeKey);
        if (improves === undefined) {
          ctx.onStage?.("detour-pass", unlock.id);
          const probe = copyLedger(ref.state, "forecast");
          if (!applyUnlockUpgrade(probe, unlock)) continue;
          yield* ctx.factory.refresh(probe, new Set(probeSkills));
          syncTownshipClock(probe);
          improves = upgradeImprovesTargets(ctx, ref.state, probe, probeSkills);
          ctx.probeCache.set(probeKey, improves, 1);
          ctx.onStage?.("detour-probe", unlock.id);
        }
        if (!improves) continue;
        ctx.onStage?.("detour-rate-improves", unlock.id);
        const trial = copyLedger(ref.state);
        const prep: PrepContext = {
          policy: allowManual ? "manual" : "fastest", prepReason: "Prepare prerequisites for a training detour.",
        };
        const acquisitionCutoff = (bestTrial?.finishElapsed ?? baselineElapsed) - TIME_EPS;
        const acquired = yield* timeMaxWork(ctx.maxTimingStage, "acquisition", continueBeforeElapsed(
          trial, acquisitionCutoff, acquirePrerequisites(ctx, trial, unlock, prep, prerequisitePrefixCache)
        ));
        if (acquired === ELAPSED_CUTOFF || !acquired.ok) continue;
        const beforeEffect = copyLedger(trial, "forecast");
        yield* ctx.factory.refresh(beforeEffect);
        if (!applyUnlockUpgrade(trial, unlock)) continue;
        yield* ctx.factory.refresh(trial);
        syncTownshipClock(trial);
        if (!upgradeImprovesTargets(ctx, beforeEffect, trial, [...new Set([...remainingSkills, ...(unlock.skillIds ?? [])])])) continue;
        // Use the same deterministic finish projection used to rank first segments.
        // The selected detour is followed by the reranking scheduler, not a second
        // nested lookahead for every unlock candidate.
        if (!baseline) {
          baseline = yield* timeMaxWork(
            ctx.maxTimingStage, "forecast", projectMaxContinuation(ctx, copyLedger(ref.state, "forecast"), allowManual)
          );
          if (!baseline.blockedBy) baselineElapsed = baseline.elapsed;
        }
        const cutoff = (bestTrial?.finishElapsed ?? baselineElapsed) - TIME_EPS;
        const projection = yield* timeMaxWork(
          ctx.maxTimingStage, "forecast", projectMaxContinuation(ctx, copyLedger(trial, "forecast"), allowManual, cutoff)
        );
        if (projection !== ELAPSED_CUTOFF) ctx.onStage?.("detour-eval", unlock.id);
        if (projection !== ELAPSED_CUTOFF && !projection.blockedBy) {
          bestTrial = { state: trial, unlock, finishElapsed: projection.elapsed };
        }
      }
      if (bestTrial) {
        ref.state = recordDetour(bestTrial, ref.state.elapsed, baselineElapsed, "the Max Skillcape");
        accepted = true;
      }
    }
  }
  return yield* runMaxGoal(ctx, ref.state, allowManual);
}

function* buildMaxRoute(
  ctx: AdviceContext,
  allowManual: boolean,
  budget: SearchBudget
): Generator<void, MaxRouteBuild> {
  const ref: MaxRouteRef = { state: ctx.factory.initial() };
  if (maxCapeOwned(ctx.snapshot)) return { route: routeResult(ref.state), stopped: false };
  ensureBackgroundTownship(ctx, ref.state, true);
  if (!maxSkillsRemaining(ctx, ref.state).length && ref.state.gp + EPS >= maxCapePrice(ctx.snapshot)) {
    yield* finishMaxCapePurchase(ctx, ref.state, allowManual);
    return { route: routeResult(ref.state), stopped: false };
  }
  try {
    const route = yield* runSearchBudget(budget, buildMaxRouteWork(ctx, ref, allowManual));
    return { route, stopped: false };
  } catch (error) {
    if (!(error instanceof SearchBudgetExceeded)) throw error;
    return { route: routeResult(ref.state), stopped: true };
  }
}

function routeBeats(candidate: CapeRoute, baseline: CapeRoute): boolean {
  if (candidate.blockedBy) return false;
  if (baseline.blockedBy) return true;
  return candidate.elapsedHours < baseline.elapsedHours - TIME_EPS;
}

function shouldIncludeManual(safe: CapeRoute | undefined, manual: CapeRoute | undefined): manual is CapeRoute {
  if (!manual || !manual.steps.some((step) => step.manual)) return false;
  if (manual.blockedBy) return false;
  if (!safe || safe.blockedBy || safe.steps.length === 0) return true;
  return manual.elapsedHours < safe.elapsedHours - TIME_EPS;
}


const CAPE_TARGET_LEVELS = [99, 120] as const;

/** Resolve targets that need no stock simulation, preferring actual XP to lock status. */
function knownStockTarget(xp: number, unlocked: boolean, name: string, level: CapeTarget["level"]): CapeTarget | undefined {
  if (xp > xpForLevel(level)) return { level, reached: true };
  if (!unlocked) return {
    level,
    reached: false,
    fastest: { steps: [], trainingHours: 0, prepHours: 0, elapsedHours: 0, blockedBy: `${name} is locked in this save.` },
  };
  return undefined;
}

/** Stable base-game rows, including the targets known before method indexing. */
export function overviewSkillRows(snapshot: CompletionSnapshot): SkillcapeSkillAdvice[] {
  return BASE_SKILLS.map(([skillId, name]) => {
    const skill = snapshot.skills[skillId];
    const skillName = skill?.name ?? name;
    const unlocked = Boolean(skill?.unlocked);
    const targets: CapeTarget[] = [];
    for (const level of CAPE_TARGET_LEVELS) {
      const target = knownStockTarget(skill?.xp ?? 0, unlocked, skillName, level);
      if (target) targets.push(target);
    }
    return {
      skillId,
      skillName,
      targets,
      ...(targets.every((target) => target.reached) && targets.length === CAPE_TARGET_LEVELS.length
        ? { reached: true as const } : {}),
      ...(unlocked ? {} : { locked: true as const }),
      ...(targets.length < CAPE_TARGET_LEVELS.length ? { summaryStopped: true as const } : {}),
    };
  });
}

/** Preview only one unlocked, unfinished target with the save's stock. */
function* computeStockTarget(
  ctx: AdviceContext,
  skillId: string,
  level: CapeTarget["level"],
  onStop?: (state: CapeLedger) => void,
  start?: CapeLedger
): Generator<void, CapeTarget> {
  ctx.onStage?.("current-stock", `${skillId}:${level}`);
  const currentStock = yield* buildCurrentStockRoute(ctx, skillId, xpForLevel(level), onStop, start);
  return { level, reached: false, currentStock };
}

/** The cheap summary: reached and locked levels as before, otherwise only the current-supplies route. */
function* computeSummaryTargets(
  ctx: AdviceContext,
  skillId: string
): Generator<void, { targets: CapeTarget[]; skill: string; locked: boolean }> {
  const name = skillName(ctx, skillId);
  const targets: CapeTarget[] = [];
  const xp = ctx.snapshot.skills[skillId]?.xp ?? 0;
  const unlocked = Boolean(ctx.snapshot.skills[skillId]?.unlocked);
  for (const level of CAPE_TARGET_LEVELS) {
    const known = knownStockTarget(xp, unlocked, name, level);
    if (known) {
      targets.push(known);
      continue;
    }
    const target = yield* computeStockTarget(ctx, skillId, level);
    yield;
    targets.push(target);
  }
  return { targets, skill: name, locked: !unlocked };
}

interface StockPreview {
  rowIndex: number;
  work: Generator<void, CapeTarget>;
}

interface TrainingRecipe {
  method: CurrentMethod;
  batches: number;
  ledger: CapeLedger;
}

interface OverviewStockWork {
  revision: number;
  rows: SkillcapeSkillAdvice[];
  pending: Map<string, StockPreview>;
  stoppedLedgers: Map<string, CapeLedger>;
  trainingRecipes: Map<string, TrainingRecipe>;
  advance(key: string, preview: StockPreview): void;
  routes(): Generator<void, void>;
}

/** Retain both suspended work and terminal ledgers; only terminal work updates the rows. */
function createOverviewStockWork(ctx: AdviceContext): OverviewStockWork {
  const rows = overviewSkillRows(ctx.snapshot);
  const pending = new Map<string, StockPreview>();
  const stoppedLedgers = new Map<string, CapeLedger>();
  function enqueue(rowIndex: number, level: CapeTarget["level"], start?: CapeLedger): void {
    const { skillId } = rows[rowIndex]!;
    const key = `${skillId}:${level}`;
    const work = computeStockTarget(ctx, skillId, level, (state) => {
      const stopped = (state.xp[skillId] ?? 0) <= xpForLevel(level);
      if (stopped) stoppedLedgers.set(key, state);
      // Stock selection is target-independent up to the mandatory 99 boundary.
      // A completed route is materialized before 120 resumes this exact ledger.
      // Never mutate a stopped handoff used by focused supply comparisons.
      if (level === 99 && skillId !== TOWNSHIP) enqueue(rowIndex, 120, stopped ? undefined : state);
    }, start);
    pending.set(key, { rowIndex, work });
  }
  for (let rowIndex = 0; rowIndex < rows.length; rowIndex++) {
    const { skillId, targets, summaryStopped } = rows[rowIndex]!;
    if (!summaryStopped) continue;
    const needs99 = !targets.some((target) => target.level === 99);
    if (needs99) enqueue(rowIndex, 99);
    // Township advances directly to its target rather than stopping at level boundaries.
    if (!needs99 || skillId === TOWNSHIP) enqueue(rowIndex, 120);
  }

  function advance(key: string, preview: StockPreview): void {
    const step = preview.work.next();
    if (!step.done) return;
    pending.delete(key);
    const row = rows[preview.rowIndex]!;
    const targets = [...row.targets, step.value].sort((a, b) => a.level - b.level);
    const updated = { ...row, targets };
    if (targets.length === CAPE_TARGET_LEVELS.length) delete updated.summaryStopped;
    rows[preview.rowIndex] = updated;
    stock.revision++;
  }

  function* routes(): Generator<void, void> {
    while (pending.size > 0) {
      for (const [key, preview] of pending) {
        advance(key, preview);
        if (pending.size === 0) return;
        yield;
      }
    }
  }

  const stock = { revision: 0, rows, pending, stoppedLedgers, trainingRecipes: new Map<string, TrainingRecipe>(), advance, routes };
  return stock;
}

interface TrainingRate {
  method: CurrentMethod;
  elapsedXp: number;
  rawXp: number;
}

function betterTrainingRate(candidate: TrainingRate, best: TrainingRate | undefined, rawFirst = false): boolean {
  if (!best) return true;
  const elapsed = candidate.elapsedXp - best.elapsedXp;
  const raw = candidate.rawXp - best.rawXp;
  const difference = rawFirst ? raw || elapsed : elapsed || raw;
  return difference === 0 ? candidate.method.id < best.method.id : difference > 0;
}

function describeTrainingStretch(recipe: TrainingRecipe, rawXp: number, activeScale: number): TrainingStretch {
  const { method, batches, ledger } = recipe;
  const missing: TrainingStretch["missing"] = [];
  const addDeficit = (itemId: string): void => {
    const deficit = batchInputRequired(method, itemId, batches) - (ledger.stock[itemId] ?? 0);
    const quantity = Math.ceil(deficit - SUPPLY_EPSILON);
    if (quantity > 0) missing.push({ itemId, quantity });
  };
  for (const id in method.inputs) addDeficit(id);
  for (const id in method.firstBatchInputs) if (!(id in method.inputs)) addDeficit(id);
  return {
    methodId: method.id,
    name: method.name,
    batches,
    trainingHours: methodElapsedPerBatch(method, activeScale) * batches,
    xpPerHour: rawXp,
    manual: !method.idleSafe,
    missing,
    missingGp: Math.max(0, batchCashRequired(method, batches) - ledger.gp),
  };
}

/** Compare a single next segment without consuming or sourcing anything in the stopped ledger. */
function* compareTrainingStretches(
  ctx: AdviceContext, overview: OverviewStockWork, skillId: string, key: string, stock: CapeTarget
): Generator<undefined, TargetAnalysis> {
  const target: TargetAnalysis = { level: stock.level, stock, stretches: [] };
  const blocker = stock.currentStock?.blockedBy;
  if (!blocker) return target;
  // Township's stock evaluator already runs its independent clock; only clock diagnoses can stop it.
  if (skillId === TOWNSHIP) return { ...target, reason: blocker };

  const ledger = overview.stoppedLedgers.get(key)!;
  const allowManual = ctx.config.allowManualBossClears;
  const seen = new Set<string>();
  let safeElapsed: TrainingRate | undefined;
  let safeRaw: TrainingRate | undefined;
  const manualRates: TrainingRate[] = [];
  for (const method of ledger.rate.methods.forSkill(skillId)) {
    yield;
    if (!isTrainingCandidate(ledger, method, skillId, allowManual, seen)) continue;
    if (method.lane === "passive" && ledger.harvests.has(passiveGroup(ledger, method))) continue;
    const rate = {
      method,
      elapsedXp: methodEffectiveXp(method, skillId, ctx.activeScale),
      rawXp: (method.xp[skillId] ?? 0) / method.hours,
    };
    if (method.idleSafe) {
      if (betterTrainingRate(rate, safeElapsed)) safeElapsed = rate;
      if (betterTrainingRate(rate, safeRaw, true)) safeRaw = rate;
    } else {
      manualRates.push(rate);
    }
  }
  let manual: TrainingRate | undefined;
  for (const rate of manualRates) {
    yield;
    if (safeElapsed && safeRaw && rate.elapsedXp <= safeElapsed.elapsedXp + EPS && rate.rawXp <= safeRaw.rawXp + EPS) {
      continue;
    }
    if (betterTrainingRate(rate, manual)) manual = rate;
  }

  for (const rate of [safeElapsed, safeRaw === safeElapsed ? undefined : safeRaw, manual]) {
    if (!rate) continue;
    const { method } = rate;
    // An encounter rate is still useful, but its expected XP cannot price a level.
    const batches = method.xpTransitionBlocker ? 1 : maxBatchesToStop(ctx, ledger, method, skillId, xpForLevel(stock.level));
    if (method.xpTransitionBlocker) target.reason ??= method.xpTransitionBlocker;
    const recipe = { method, batches, ledger };
    overview.trainingRecipes.set(`${key}:${method.id}`, recipe);
    target.stretches.push(describeTrainingStretch(recipe, rate.rawXp, ctx.activeScale));
  }
  if (target.stretches.length === 0) target.reason = blocker;
  return target;
}

/** Complete only the requested skill's suspended previews and publish each finished comparison. */
function* analyzeSkill(
  ctx: AdviceContext, overview: OverviewStockWork, skillId: string
): Generator<AnalysisResult | undefined, AnalysisResult> {
  const rowIndex = overview.rows.findIndex((row) => row.skillId === skillId);
  const row = overview.rows[rowIndex];
  if (!row) throw new Error(`Unknown skill: ${skillId}`);
  if (row.locked) throw new Error(`${row.skillName} is locked in this save.`);

  const targets: TargetAnalysis[] = [];
  for (const level of CAPE_TARGET_LEVELS) {
    const key = `${skillId}:${level}`;
    let preview = overview.pending.get(key);
    while (preview) {
      overview.advance(key, preview);
      preview = overview.pending.get(key);
      if (preview) yield;
    }
    const stock = overview.rows[rowIndex]!.targets.find((target) => target.level === level)!;
    targets.push(yield* compareTrainingStretches(ctx, overview, skillId, key, stock));
    yield { kind: "skill", targets: targets.slice() };
  }
  return { kind: "skill", targets };
}

type SupplyPreparationAction =
  | { kind: "fund"; targetGp: number }
  | { kind: "replay"; plan: CurrentSupplyPlan }
  | { kind: "harvest"; until: number };

interface SupplyPreparationFrame {
  fingerprint: string;
  remaining?: { ledger: CapeLedger; actions: SupplyPreparationAction[]; next: number };
}

/** Forward cooperative work through the analysis result channel. */
function* supplyWork<T>(work: Generator<void, T>): Generator<undefined, T> {
  try {
    for (;;) {
      const next = work.next();
      if (next.done) return next.value;
      yield undefined;
    }
  } finally {
    work.return(undefined as never);
  }
}

/** Enumerate whole-basket preparations, keeping each alternative on its own ledger. */
function* analyzeSupplies(
  ctx: AdviceContext, overview: OverviewStockWork, goal: Extract<AnalysisGoal, { kind: "supplies" }>
): Generator<AnalysisResult | undefined, AnalysisResult> {
  const recipe = overview.trainingRecipes.get(`${goal.skillId}:${goal.level}:${goal.methodId}`);
  if (!recipe || affordableBatches(recipe.ledger, recipe.method, recipe.batches) >= recipe.batches) {
    throw new Error("Analyze a training stretch with missing supplies first.");
  }
  const { method, batches, ledger: handoff } = recipe;
  const manual = !method.idleSafe;
  const reason = `Prepare supplies for ${method.name}.`;
  let nextLedger: CapeLedger | undefined = copyLedger(handoff);
  delete nextLedger.trail;
  delete nextLedger.townStart;
  nextLedger.trainingHours = nextLedger.prepHours = 0;
  nextLedger.townElapsed = nextLedger.townXp = nextLedger.townGp = 0;
  nextLedger.manual = false;

  const best = new Map<string, CapeRoute>();
  const options = (): CapeRoute[] => [...best.entries()].sort(([aIds, a], [bIds, b]) =>
    a.elapsedHours - b.elapsedHours || a.steps.length - b.steps.length || (aIds < bIds ? -1 : aIds > bIds ? 1 : 0)
  ).map(([, route]) => route);

  // Depth-first replay without retaining ledger copies along single-child paths.
  const stack: SupplyPreparationFrame[] = [];
  const seen = new Set<string>();
  while (nextLedger || stack.length > 0) {
    if (nextLedger) {
      const ledger = nextLedger;
      nextLedger = undefined;
      yield;
      if (affordableBatches(ledger, method, batches) >= batches) {
        const methodIds: string[] = [];
        const route = routeResult(ledger, undefined, { handoff: handoff.elapsed, methodIds });
        const sequence = methodIds.join("\0");
        const previous = best.get(sequence);
        if (!previous || route.elapsedHours < previous.elapsedHours ||
          (route.elapsedHours === previous.elapsedHours && route.steps.length < previous.steps.length)) {
          best.set(sequence, route);
          yield { kind: "supplies", options: options() };
        }
        continue;
      }

      yield* supplyWork(ctx.factory.refresh(ledger));
      syncTownshipClock(ledger);
      const fingerprint = ledgerFingerprint(ledger);
      if (seen.has(fingerprint)) continue;
      const plans = yield* supplyWork(solvePlans(ctx, ledger, method, {
        stock: ledger.stock,
        batches,
        discrete: true,
        manual,
      }, handoff.rate.key));
      const actions: SupplyPreparationAction[] = [];
      const funding = new Set<number>();
      for (const plan of plans) {
        yield;
        if (plan.steps.findIndex((step) => step.method.id === method.id) !== plan.steps.length - 1) continue;
        if (plan.startingGp > ledger.gp + EPS) {
          if (funding.has(plan.startingGp)) continue;
          funding.add(plan.startingGp);
          actions.push({ kind: "fund", targetGp: plan.startingGp });
        } else if (plan.steps.length > 1) {
          actions.push({ kind: "replay", plan });
        }
      }
      // A reserved harvest can supply a starter the solver cannot see in current stock.
      const harvest = nextHarvest(ledger);
      if (Number.isFinite(harvest)) actions.push({ kind: "harvest", until: harvest });
      if (actions.length > 0) {
        seen.add(fingerprint);
        stack.push({ fingerprint, remaining: { ledger, actions, next: 0 } });
      }
      continue;
    }

    const frame = stack.at(-1)!;
    const remaining = frame.remaining;
    if (!remaining) {
      seen.delete(frame.fingerprint);
      stack.pop();
      continue;
    }
    const action = remaining.actions[remaining.next++]!;
    const last = remaining.next === remaining.actions.length;
    const ledger = last ? remaining.ledger : copyLedger(remaining.ledger);
    if (last) delete frame.remaining;
    switch (action.kind) {
      case "fund":
        yield* supplyWork(ensureGp(ctx, ledger, action.targetGp, method.name, manual, method.id));
        break;
      case "replay":
        yield* supplyWork(executePlan(ctx, ledger, { steps: action.plan.steps.slice(0, -1) }, {
          kind: "supply", reason, awaitPassiveFinal: true,
        }));
        break;
      case "harvest":
        advanceClock(ledger, Math.max(0, action.until - ledger.elapsed));
        break;
    }
    // Refresh and re-solve from the actual ledger, even when replay stopped mid-plan.
    nextLedger = ledger;
  }

  return best.size > 0
    ? { kind: "supplies", options: options() }
    : { kind: "supplies", options: [], reason: "No modeled source with this setup." };
}

/** Deep routes for one skill; reuses the summary's current-supplies route and reports each finished target. */
function* computeDeepTargets(
  ctx: AdviceContext,
  skillId: string,
  summary: readonly CapeTarget[] | undefined,
  onTarget: (target: CapeTarget) => void
): Generator<void, void> {
  const xp = ctx.snapshot.skills[skillId]?.xp ?? 0;
  for (const targetLevel of CAPE_TARGET_LEVELS) {
    ctx.onStage?.("target", `${skillId}:${targetLevel}`);
    const targetXp = xpForLevel(targetLevel);
    if (xp > targetXp) {
      onTarget({ level: targetLevel, reached: true });
      continue;
    }
    let currentStock = summary?.find((target) => target.level === targetLevel)?.currentStock;
    if (!currentStock) {
      ctx.onStage?.("current-stock", `${skillId}:${targetLevel}`);
      currentStock = yield* buildCurrentStockRoute(ctx, skillId, targetXp);
      yield;
    }
    ctx.onStage?.("fastest", `${skillId}:${targetLevel}`);
    const fastest = yield* buildSkillGoalRoute(ctx, skillId, targetLevel, "fastest");
    yield;
    ctx.onStage?.("highest-xp", `${skillId}:${targetLevel}`);
    const trainingOnly = yield* buildSkillGoalRoute(ctx, skillId, targetLevel, "highestXp", false);
    yield;
    const highestXp = routeBeats(trainingOnly, fastest)
      ? yield* buildSkillGoalRoute(ctx, skillId, targetLevel, "highestXp")
      : trainingOnly;
    yield;
    let manual: CapeRoute | undefined;
    if (ctx.config.allowManualBossClears) {
      ctx.onStage?.("manual", `${skillId}:${targetLevel}`);
      const manualRoute = yield* buildSkillGoalRoute(ctx, skillId, targetLevel, "manual");
      if (shouldIncludeManual(fastest, manualRoute)) manual = manualRoute;
    }
    onTarget({
      level: targetLevel,
      reached: false,
      currentStock,
      fastest,
      highestXp,
      ...(manual ? { manual } : {}),
    });
  }
}

function* maxAdvice(ctx: AdviceContext, budget: SearchBudget): Generator<void, SkillcapeAdvice["max"]> {
  const purchaseGp = maxCapePrice(ctx.snapshot);
  ctx.onStage?.("max-safe-start");
  if (maxCapeOwned(ctx.snapshot)) {
    const state = ctx.factory.initial();
    return { owned: true, purchaseGp, route: routeResult(state) };
  }
  const safe = yield* buildMaxRoute(ctx, false, budget);
  if (safe.stopped) {
    return { owned: false, purchaseGp, route: safe.route, searchStopped: "safe" };
  }
  yield;
  let manual: CapeRoute | undefined;
  let manualStopped = false;
  if (ctx.config.allowManualBossClears &&
    maxSkillsRemaining(ctx, ctx.factory.initial()).every((id) => ctx.snapshot.skills[id]?.unlocked)) {
    ctx.onStage?.("max-manual-start");
    const manualBuild = yield* buildMaxRoute(ctx, true, budget);
    if (manualBuild.stopped) manualStopped = true;
    else if (shouldIncludeManual(safe.route, manualBuild.route)) manual = manualBuild.route;
  }
  return {
    owned: false,
    purchaseGp,
    route: safe.route,
    ...(manual ? { manual } : {}),
    ...(manualStopped ? { searchStopped: "manual" } : {}),
  };
}

function loadUnlocksSync(
  snapshot: CompletionSnapshot,
  config: EstimatorConfig,
  options: SkillcapeAdviceOptions | undefined
): readonly RoutedUnlock[] {
  if (config.routeDetours === false) return [];
  if (options?.unlocks) return options.unlocks;
  if (options?.includeRoutedUnlocks === false) return [];
  const job: RoutedUnlockJob = createRoutedUnlockJob(snapshot, config);
  while (!job.stepBatch(0));
  return job.finalize();
}

/** Non-combat skills first, so a budget cut starves the expensive combat routes. */
function summaryOrder(snapshot: CompletionSnapshot): string[] {
  const nonCombat: string[] = [];
  const combat: string[] = [];
  for (const [skillId] of BASE_SKILLS) {
    (snapshot.skills[skillId]?.isCombat ? combat : nonCombat).push(skillId);
  }
  return [...nonCombat, ...combat];
}

function* searchSuppliesAdvice(
  ctx: AdviceContext,
  summaries: Map<string, SkillcapeSkillAdvice>,
  limitMs: number | undefined
): Generator<void, SuppliesAdviceResult> {
  const routesBudget = createSearchBudget(limitMs, ctx.now);
  const rows = new Map<string, SkillcapeSkillAdvice>();
  let stopped = routesBudget.limitMs === 0;
  for (const skillId of summaryOrder(ctx.snapshot)) {
    if (!stopped) {
      yield;
      try {
        const computed = yield* runSearchBudget(routesBudget, computeSummaryTargets(ctx, skillId));
        rows.set(skillId, {
          skillId,
          skillName: computed.skill,
          targets: computed.targets,
          ...(computed.locked ? { locked: true } : {}),
        });
        continue;
      } catch (error) {
        if (!(error instanceof SearchBudgetExceeded)) throw error;
        stopped = true;
      }
    }
    const xp = ctx.snapshot.skills[skillId]?.xp ?? 0;
    const reachedAll = CAPE_TARGET_LEVELS.every((level) => xp > xpForLevel(level));
    rows.set(skillId, {
      skillId,
      skillName: skillName(ctx, skillId),
      targets: [],
      summaryStopped: true,
      ...(reachedAll ? { reached: true } : {}),
      ...(ctx.snapshot.skills[skillId]?.unlocked ? {} : { locked: true }),
    });
  }
  const skills = BASE_SKILLS.map(([skillId]) => rows.get(skillId)!);
  for (const row of skills) summaries.set(row.skillId, row);
  return { skills, timing: { ms: routesBudget.spentMs, stopped } };
}

function* searchMaxAdvice(ctx: AdviceContext, limitMs: number | undefined): Generator<void, MaxAdviceResult> {
  const budget = createSearchBudget(limitMs, ctx.now);
  const max = yield* maxAdvice(ctx, budget);
  return { max, timing: { ms: budget.spentMs, stopped: Boolean(max.searchStopped) } };
}

function* summaryWork(
  ctx: AdviceContext,
  summaries: Map<string, SkillcapeSkillAdvice>
): Generator<void, SkillcapeAdvice> {
  const { searchBudgetMs } = ctx.config;
  const { skills, timing: routes } = yield* searchSuppliesAdvice(ctx, summaries, searchBudgetMs);
  yield;
  const { max, timing } = yield* searchMaxAdvice(ctx, searchBudgetMs);
  return { skills, max, timings: { routes, max: timing } };
}

function createDeepSearchJob(
  ctx: AdviceContext,
  skillId: string,
  summary: readonly CapeTarget[] | undefined
): SkillcapeDeepSearchJob {
  const name = skillName(ctx, skillId);
  if (!ctx.snapshot.skills[skillId]?.unlocked) throw new Error(`${name} is locked in this save.`);
  const concluded: CapeTarget[] = [];
  const work = computeDeepTargets(ctx, skillId, summary, (target) => {
    concluded.push(target);
  });
  let status: DeepSearchStatus = "running";
  let budget = createSearchBudget(ctx.config.searchBudgetMs, ctx.now);
  let chargedMs = 0;
  let chunkStarted: number | undefined;
  const chunkMs = () => chunkStarted === undefined ? 0 : Math.max(0, ctx.now() - chunkStarted);
  return {
    get chargedMs(): number { return chargedMs + chunkMs(); },
    stepBatch(budgetMs: number): DeepSearchStatus {
      if (status !== "running") return status;
      const end = ctx.now() + Math.max(0, budgetMs);
      for (;;) {
        chunkStarted = ctx.now();
        let next: IteratorResult<void, void>;
        try {
          next = work.next();
        } finally {
          const elapsed = chunkMs();
          chunkStarted = undefined;
          chargedMs += elapsed;
          budget.spentMs += elapsed;
        }
        if (next.done) return (status = "done");
        if (budget.spentMs >= budget.limitMs) return (status = "paused");
        if (ctx.now() >= end) return "running";
      }
    },
    pause(): void {
      if (status !== "running") return;
      status = "paused";
    },
    resume(): void {
      if (status !== "paused") return;
      budget = createSearchBudget(ctx.config.searchBudgetMs, ctx.now);
      status = "running";
    },
    finalize(): SkillcapeSkillAdvice {
      const targets = [...concluded];
      for (const level of CAPE_TARGET_LEVELS) {
        if (concluded.some((target) => target.level === level)) continue;
        targets.push(summary?.find((target) => target.level === level) ?? { level, reached: false });
      }
      return {
        skillId,
        skillName: name,
        targets: targets.sort((a, b) => a.level - b.level),
        deepSearch: status === "done" ? "complete" : "paused",
      };
    },
  };
}

export type DeepSearchStatus = "running" | "paused" | "done";

export interface SkillcapeDeepSearchJob {
  /** Cumulative active work across presses, including the current chunk during a stage hook. */
  readonly chargedMs: number;
  /** Advances one skill's deep routes; one search budget per press, paused work resumes with `resume`. */
  stepBatch(budgetMs: number): DeepSearchStatus;
  /** Pauses a running search without discarding its generator; `resume` starts a fresh budget. */
  pause(): void;
  resume(): void;
  /** Concluded deep targets, then the summary's current-supplies targets for levels not yet concluded. */
  finalize(): SkillcapeSkillAdvice;
}

/** Conservative inventory view: expected preservation and drops cannot finance later actions. */
function progressionMethod(method: CurrentMethod, snapshot: CompletionSnapshot): CurrentMethod | string {
  if (method.xpTransitionBlocker) return method.xpTransitionBlocker;
  if (method.progressionBlocker) return method.progressionBlocker;
  if (!method.idleSafe) return `${method.name}: idle safety is not verified.`;
  if (method.sourceKind === "monster" || method.sourceKind === "dungeon" || method.sourceKind === "stronghold" ||
      method.sourceKind === "special") {
    return `${method.name}: worst-case combat supplies and transition evidence are not available.`;
  }
  for (const id of method.leadSkillIds) {
    if ((snapshot.activePotions?.[id]?.charges ?? 0) > 0) {
      return `${method.name}: active potion exhaustion and auto-reuse are not captured.`;
    }
  }
  if (method.sourceId === "melvorD:Thieving") {
    return `${method.name}: outcome-dependent XP and the threshold-crossing event are not verified.`;
  }
  let xp = method.xp;
  if (method.sourceId === "melvorD:Fishing" || method.sourceId === "melvorD:Cooking") {
    if (!method.guaranteedXp || !(method.guaranteedXp[method.sourceId]! > 0)) {
      return `${method.name}: junk or failed actions change the XP award.`;
    }
    if (method.sourceId === "melvorD:Fishing" && !method.masteryPerActionRange) {
      return `${method.name}: the modified Fishing interval range is not verified for this setup.`;
    }
    xp = method.guaranteedXp;
  }
  if (method.sourceKind === "skill" && snapshot.activeSummoningSynergyKey) {
    const obstacles = method.sourceId === "melvorD:Agility" && method.masteryByAction && Object.keys(method.masteryByAction);
    if (!obstacles || obstacles.length !== 1 || !acceptsAgilityPair(snapshot, obstacles[0]!)) {
      return `${method.name}: equipped Summoning charges and post-depletion modifiers are not captured.`;
    }
  }
  const inputs: Record<string, number> = {};
  for (const id of new Set([...Object.keys(method.inputs), ...Object.keys(method.firstBatchInputs ?? {})])) {
    const amount = Math.max(method.inputs[id] ?? 0, method.firstBatchInputs?.[id] ?? 0);
    if (amount > 0) inputs[id] = Math.ceil(amount - EPS);
  }
  const outputs: Record<string, number> = {};
  for (const [id, amount] of Object.entries(method.guaranteedOutputs ?? {})) {
    if (amount > 0 && Number.isInteger(amount)) outputs[id] = amount;
  }
  return {
    ...method,
    xp,
    inputs,
    firstBatchInputs: inputs,
    outputs,
    gp: method.guaranteedGp ?? 0,
  };
}

interface ProgressionIndex {
  methods: CurrentMethods;
  blockers: Map<string, string>;
}

/** Project a single training skill, or the complete assured supplier graph when sourcing is needed. */
function progressionIndex(rate: CapeLedger["rate"], courseIndex: number, skill?: string): ProgressionIndex {
  const raw = rate.methods;
  const entries = new Map<string, CurrentMethod>();
  const blockers = new Map<string, string>();
  const queue = new Set<string>();
  const add = (candidate: CurrentMethod) => {
    const method = candidate.agilityObstacles ? candidate.agilityObstacles[courseIndex] : candidate;
    if (!method) return;
    if (entries.has(method.id) || blockers.has(candidate.id)) return;
    const checked = progressionMethod(method, rate.snapshot);
    if (typeof checked === "string") { blockers.set(candidate.id, checked); return; }
    entries.set(method.id, checked);
    if (!skill) for (const id of Object.keys(checked.inputs)) queue.add(id);
  };
  for (const method of skill ? raw.forSkill(skill) : raw.candidates) add(method);
  for (const id of queue) for (const method of raw.producing(id)) add(method);
  return { methods: indexCurrentMethods(rate.snapshot, entries.values(), { includeTransformations: false }), blockers };
}

/**
 * A forced, supply-free course has no choice to reconsider until a rate changes.
 * Keep every payout in order (including floating-point additions), yielding within long runs.
 */
function* advanceFreeCourse(ctx: AdviceContext, state: CapeLedger, course: readonly CurrentMethod[],
  cursor: number): Generator<void, number | undefined> {
  const id = "melvorD:Agility";
  const skill = state.rate.snapshot.skills[id]!;
  const saved = ctx.snapshot.skills[id]!;
  const skillStop = Math.min(xpForLevel(99), ctx.factory.nextBoundary(id, state.xp[id]!));
  const poolPct = [10, 25, 50, 95].find(p => state.pool[id]! < skill.baseMasteryPoolCap * p / 100);
  const poolStop = poolPct === undefined ? Infinity : skill.baseMasteryPoolCap * poolPct / 100;
  const events = [];
  for (const obstacle of course) {
    const method = progressionMethod(obstacle, state.rate.snapshot);
    if (typeof method === "string" || !method.verifiedCrossing || method.sourceId !== id ||
        method.lane !== "active" || method.gpCost || Object.keys(method.inputs).length || Object.keys(method.outputs).length ||
        !(method.hours > 0) || !(method.xp[id]! > EPS) || Object.keys(method.xp).length !== 1 ||
        !minimumLevelsMet(state, method) || method.masteryPerActionRange) return;
    const keys = Object.keys(method.masteryByAction ?? {});
    if (keys.length !== 1) return;
    const key = keys[0]!;
    const initial = saved.masteryActions.find(a => a.id === key);
    const current = skill.masteryActions.find(a => a.id === key);
    if (!initial || !current || (current.masteryLevel < 99 &&
        !method.verifiedCrossing.masteryLevels.includes(current.masteryLevel + 1)) ||
        (poolPct !== undefined && !method.verifiedCrossing.poolPcts.includes(poolPct))) return;
    events.push({ method, key, start: initial.masteryXp,
      stop: current.masteryLevel < 99 ? xpForLevel(current.masteryLevel + 1) : Infinity });
  }
  for (let count = 1; ; count++) {
    const event = events[cursor]!;
    runFreeObstacle(state, event.method, ctx.activeScale);
    cursor = (cursor + 1) % events.length;
    if (state.xp[id]! > skillStop || state.pool[id]! >= poolStop ||
        event.start + state.mastery[event.key]! > event.stop) return cursor;
    if (count % 256 === 0) yield;
  }
}

/** Split at the earliest possible rate change. Never use a mean interval to infer a level. */
function progressionBoundary(ctx: AdviceContext, state: CapeLedger, method: CurrentMethod): number {
  // An obstacle can never repeat in place of the next one in course order.
  let cap = method.sourceId === "melvorD:Agility" ? 1 : Infinity;
  for (const [id, amount] of Object.entries(method.masteryByAction ?? {})) {
    const per = method.masteryPerActionRange?.max ?? amount;
    if (!(per > 0)) continue;
    const ownerId = ctx.factory.actionOwners.get(id);
    const owner = ownerId && ctx.snapshot.skills[ownerId];
    if (!owner) return 0;
    const action = owner.masteryActions.find((a) => a.id === id)!;
    const low = action.masteryXp + (state.mastery[id] ?? 0);
    const high = action.masteryXp + (state.masteryPossible[id] ?? 0);
    const level = Math.max(action.masteryLevel, capeLevel(low, 99));
    if (level < 99) {
      const threshold = xpForLevel(level + 1);
      if (high > threshold) return 0;
      const verified = method.verifiedCrossing?.masteryLevels.includes(level + 1);
      cap = Math.min(cap, awardsToExceed(high, threshold, per) - (verified ? 0 : 1));
    }
    const pool = state.pool[owner.id] ?? owner.masteryPoolXp;
    const possible = state.poolPossible[owner.id] ?? pool;
    const factor = (state.xp[owner.id] ?? 0) > xpForLevel(99) ? 0.5 : 0.25;
    for (const pct of [10, 25, 50, 95]) {
      const target = owner.baseMasteryPoolCap * pct / 100;
      if (pool >= target) continue;
      if (possible >= target) return 0;
      const crossing = Math.ceil((target - possible) / (per * factor));
      cap = Math.min(cap, crossing - (method.verifiedCrossing?.poolPcts.includes(pct) ? 0 : 1));
      break;
    }
  }
  return cap;
}

function firstStretch(state: CapeLedger, method: CurrentMethod, quantity: number): CapeStretch {
  const inputs = Object.keys(method.inputs).map((id) =>
    `${Math.ceil(batchInputRequired(method, id, quantity) - EPS).toLocaleString("en-US")} × ${itemName(state, id)}`
  );
  const setup = [...method.setup];
  if (method.masteryByAction) setup.push("Leave Mastery Tokens unclaimed during this stretch.");
  return {
    action: method.name, quantity, setup, inputs,
    stop: `Stop after ${quantity.toLocaleString("en-US")} ${quantity === 1 ? "action" : "actions"} or at a level, checkpoint or supply change. Recheck the next method.`,
    upfrontGp: batchCashRequired(method, quantity),
  };
}

/** Spend only after training: no later rate may depend on a checkpoint lost here. */
function finishMastery(snapshot: CompletionSnapshot, state: CapeLedger): Pick<CapeProgress, "masteryHours" | "masteryBlocker" | "next"> {
  const missing = snapshot.currentProgress.masteryMax - snapshot.currentProgress.masteryCurrent;
  if (missing === 0) return { masteryHours: 0 };
  let accounted = 0;
  let next: CapeStretch | undefined;
  for (const skill of Object.values(snapshot.skills)) {
    let pool = state.pool[skill.id] ?? skill.masteryPoolXp;
    for (const action of skill.masteryActions) {
      if (!isBaseId(action.id) || action.hasMastery === false || action.masteryLevel >= 99) continue;
      accounted += 99 - action.masteryLevel;
      const xp = action.masteryXp + (state.mastery[action.id] ?? 0);
      if (xp > xpForLevel(99)) continue;
      const cost = xpForLevel(99) + 1 - xp;
      if (!skill.unlocked || cost > pool) {
        return { masteryBlocker: `${skill.name}: ${action.name} still needs funded mastery training; the available pool cannot finish it.` };
      }
      pool -= cost;
      next ??= {
        action: `Spend ${skill.name} mastery pool XP on ${action.name}`, quantity: 1, setup: [],
        inputs: [`${cost.toLocaleString("en-US", { maximumFractionDigits: 12 })} pool XP`], upfrontGp: 0,
        stop: "Stop at mastery 99. Check remaining pool bonuses before training again.",
      };
    }
  }
  if (accounted !== missing) return { masteryBlocker: "The mastery log does not identify all remaining Base Game levels." };
  return { masteryHours: 0, next };
}

function* capeProgressWork(base: AdviceContext, upgrade?: RoutedUnlock): Generator<void, CapeProgress> {
  const state = base.factory.initial({ progression: true, skipCompletedCombat: true });
  const ctx: AdviceContext = { ...base, solves: new BoundedWorkingSet(512, 4096), closureCache: new BoundedWorkingSet(512, 1024) };
  for (const id of base.snapshot.lockedItemIds ?? []) delete state.stock[id];
  for (const task of base.snapshot.townshipCatalog?.incompleteTasks ?? []) {
    for (const goal of task.itemGoals) {
      const available = state.stock[goal.itemId] ?? 0;
      if (available > 0) state.stock[goal.itemId] = Math.max(0, available - goal.quantity);
    }
  }
  if (upgrade) {
    if (upgrade.recurring || upgrade.effects?.some((effect) =>
      effect.kind === "agilityObstacle" || effect.kind === "agilityPillar")) {
      return { blocker: `${upgrade.name}: recurring or course-replacement costs are not fully priced.` };
    }
    for (const requirement of upgrade.prerequisites) {
      yield;
      if (!attributeRequirement(state, requirement)) return { blocker: `${upgrade.name}: prerequisite ${requirementSignature(requirement)} is not funded or satisfied.` };
      if (requirement.kind === "gp") spendGp(state, requirement.quantity);
      else if (requirement.kind === "slayerCoins") spendStock(state, SLAYER_COINS, requirement.quantity);
      else if (requirement.kind === "item" && requirement.consume !== false) spendStock(state, requirement.itemId, requirement.quantity);
    }
    if (!applyUnlockUpgrade(state, upgrade)) return { blocker: `${upgrade.name}: conflicting upgrade effects or unverified Fishing extra-resource stacking.` };
    yield* ctx.factory.refresh(state);
  }
  let next: CapeStretch | undefined;
  let pending: CapeStretch | undefined;
  const passiveTargets = new Set<string>();
  let passiveBlocker: string | undefined;
  for (const id of [FARMING, TOWNSHIP]) {
    const skill = state.rate.snapshot.skills[id];
    if (!skill || !skill.unlocked || skill.level >= 99) continue;
    // An imported clock or planting cost is not evidence for a changed town or loadout.
    const changedSetup = upgrade && (id === TOWNSHIP || !upgrade.skillIds || upgrade.skillIds.includes(id));
    const tasks = base.snapshot.townshipCatalog;
    const stock = tasks?.incompleteTasks && tasks.incompleteTasks.length === tasks.incompleteTasksCount ? state.stock : undefined;
    const stretch = changedSetup ? undefined : passiveStretch(state.rate.snapshot, skill, state.rate.mods, stock);
    const event = stretch?.events[0];
    if (stretch && event) {
      schedulePassiveStretch(state, stretch);
      const inputs = Object.entries(event.inputs ?? {}).map(([itemId, quantity]) =>
        `${quantity} × ${itemName(state, itemId)}`);
      const prompt: CapeStretch = {
        action: event.instruction, quantity: 1, setup: [], inputs, upfrontGp: 0,
        stop: "Recheck the updated save before another harvest or town update.",
      };
      if (event.kind === "harvest" || event.kind === "plant") next = prompt;
      else pending ??= prompt;
      if (stretch.reachedTarget) {
        passiveTargets.add(id);
        continue;
      }
    }
    passiveBlocker ??= stretch?.blocker ?? (id === TOWNSHIP ? TOWNSHIP_PROJECTION_BLOCKER : FARMING_PROJECTION_BLOCKER);
  }
  let previous = "";
  let courseIndex = 0;
  let indexedRate: CapeLedger["rate"] | undefined;
  const byCursor = new Map<number, ProgressionIndex>();
  for (;;) {
    yield;
    const remaining = maxSkillsRemaining(ctx, state).filter(id => !passiveTargets.has(id));
    if (remaining.length === 0) {
      const finish = state.scheduled?.at(-1)?.at;
      if (finish !== undefined) advanceClock(state, finish - state.elapsed);
      const mastery = finishMastery(ctx.snapshot, state);
      const monsterKills: Record<string, number> = {};
      const dungeonClears: Record<string, number> = {};
      for (const [id, count] of Object.entries(state.kills)) {
        const kills = count - (ctx.snapshot.monsters[id]?.killCount ?? 0);
        if (kills > 0) monsterKills[id] = kills;
      }
      for (const [id, count] of Object.entries(state.clears)) {
        const clears = count - (ctx.snapshot.dungeons[id]?.completions ?? 0);
        if (clears > 0) dungeonClears[id] = clears;
      }
      return {
        ...mastery, next: next ?? pending ?? mastery.next,
        skillsHours: state.trainingHours + state.prepHours,
        skillsWallHours: state.elapsed,
        concurrentHours: state.concurrentHours,
        remainingGp: state.gp, remainingStock: state.stock, discovered: state.discovered,
        monsterKills, dungeonClears,
      };
    }
    const locked = remaining.find((id) => !ctx.snapshot.skills[id]?.unlocked);
    const hardBlocker = passiveBlocker ?? (locked ? `${skillName(ctx, locked)} is locked; its unlock transition is not modeled.` : undefined);
    if (hardBlocker && next) return { next, blocker: hardBlocker };
    const fingerprint = ledgerFingerprint(state);
    if (fingerprint === previous) return { ...(next ? { next } : {}), blocker: "No verified carried skill transition can advance the remaining levels." };
    previous = fingerprint;
    yield* ctx.factory.refresh(state);
    const rate = state.rate;
    if (!hardBlocker && remaining[0] === "melvorD:Agility" && !state.scheduled?.length) {
      const candidates = rate.methods.forSkill(remaining[0]);
      const course = candidates.length === 1 ? candidates[0]!.agilityObstacles : undefined;
      if (course?.[courseIndex]) {
        const cursor = yield* advanceFreeCourse(ctx, state, course, courseIndex);
        if (cursor !== undefined) {
          next ??= firstStretch(state, course[courseIndex]!, 1);
          courseIndex = cursor;
          continue;
        }
      }
    }
    if (indexedRate !== rate) {
      byCursor.clear();
      indexedRate = rate;
    }
    let indexed = byCursor.get(courseIndex);
    let selected: { plan: Pick<CurrentSupplyPlan, "steps">; skill: string } | undefined;
    let blocker: string | undefined;
    for (const skill of remaining) {
      const original = rate.methods.forSkill(skill);
      if (!base.snapshot.skills[skill]?.unlocked) {
        blocker ??= `${skillName(ctx, skill)} is locked; its unlock transition is not modeled.`;
        continue;
      }
      if (skill === TOWNSHIP || skill === FARMING) continue;
      const training = indexed ?? progressionIndex(rate, courseIndex, skill);
      const candidates = training.methods.forSkill(skill).filter((method) => (method.xp[skill] ?? 0) > EPS && method.hours > 0 && minimumLevelsMet(state, method))
        .sort((a, b) => methodEffectiveXp(b, skill, ctx.activeScale) - methodEffectiveXp(a, skill, ctx.activeScale) || a.id.localeCompare(b.id));
      if (!candidates.length) {
        blocker ??= original.map((method) => training.blockers.get(method.id)).find(Boolean) ??
          `No verified current method for ${skillName(ctx, skill)}; unlock or supply transition is not modeled.`;
        continue;
      }
      for (const method of candidates) {
        yield;
        const boundary = progressionBoundary(ctx, state, method);
        if (boundary < 1) {
          blocker ??= `${method.name}: mastery or pool checkpoint crossing-action ordering is not verified.`;
          continue;
        }
        const desired = Math.min(maxBatchesToStop(ctx, state, method, skill, xpForLevel(99)), boundary);
        const batches = affordableBatches(state, method, desired) || (hardBlocker ? 1 : desired);
        // The direct plan needs only its steps. Don't rebuild unrelated suppliers at every mastery level.
        if (stockCanRun(method, state.stock, batches)) {
          if (batchCashRequired(method, batches) <= state.gp + EPS) {
            selected = { plan: { steps: [{ method, batches }] }, skill };
            break;
          }
          blocker ??= unavailableReason(ctx, state, method, false);
          continue;
        }
        if (!indexed) {
          indexed = progressionIndex(rate, courseIndex);
          byCursor.set(courseIndex, indexed);
        }
        if (state.rate === rate) {
          state.rate = { ...rate, methods: indexed.methods, key: `${rate.key}|cape-progress:${courseIndex}` };
        }
        const plans = yield* solvePlans(ctx, state, method, { stock: state.stock, discrete: true, batches });
        const plan = plans.filter((candidate) => candidate.startingGp <= state.gp + EPS)
          .sort((a, b) => comparePlans(a, b, ctx.activeScale))[0];
        if (plan) { selected = { plan, skill }; break; }
        blocker ??= unavailableReason(ctx, state, method, false);
      }
      if (selected) break;
    }
    if (!selected) return { next: next ?? pending, blocker: hardBlocker ?? blocker ?? "No verified training route is available." };
    const result = yield* executePlan(ctx, state, selected.plan, {
      kind: "train", targetSkill: selected.skill, reason: "Advance the carried Cape ledger.", awaitPassiveFinal: true,
      onActiveStep(method, batches) {
        next ??= firstStretch(state, method, batches);
        const course = method.sourceId === "melvorD:Agility"
          ? rate.methods.forSkill(method.sourceId).find((candidate) => candidate.agilityObstacles)?.agilityObstacles
          : undefined;
        courseIndex = course ? (courseIndex + 1) % course.length : 0;
      },
    });
    state.rate = rate;
    if (result.blockedBy) return { next: next ?? pending, blocker: result.blockedBy };
  }
}

export interface CapeProgress extends CollectionProgress {
  next?: CapeStretch;
  concurrentHours?: number;
  masteryBlocker?: string;
  blocker?: string;
}

export interface SkillcapeAdviceSession {
  /** Settled stock previews committed by background or focused work on this session. */
  readonly overviewRevision: number;
  capeProgress(upgrade?: RoutedUnlock): Generator<void, CapeProgress>;
  overviewRoutes(): Generator<void, void>;
  overviewSkills(): SkillcapeSkillAdvice[];
  analysis(goal: AnalysisGoal): Generator<AnalysisResult | undefined, AnalysisResult>;
  summary(options?: SkillcapeAdviceOptions): SkillcapeAdviceJob;
  /** Run only the current-supplies summary phase. */
  searchRoutes(limitMs?: number): AdviceJob<SuppliesAdviceResult>;
  searchMax(limitMs?: number): AdviceJob<MaxAdviceResult>;
  deepSearch(skillId: string, options?: SkillcapeAdviceOptions): SkillcapeDeepSearchJob;
}

export function createSkillcapeAdviceSession(
  snapshot: CompletionSnapshot,
  methods: CurrentMethods,
  config: EstimatorConfig,
  gpResult: CurrentGpResult,
  options?: SkillcapeAdviceOptions
): SkillcapeAdviceSession {
  const unlocks = loadUnlocksSync(snapshot, config, options);
  const ctx: AdviceContext = {
    snapshot,
    config,
    gpResult,
    factory: createCapeLedger(snapshot, methods, config),
    activeScale: 24 / Math.max(1, Math.min(24, config.dailyUptimeHours)),
    solves: new BoundedWorkingSet(512, 4096),
    closureCache: new BoundedWorkingSet(512, 1024),
    unlocks,
    maxContinuations: new BoundedWorkingSet(256, 256),
    usefulInputsCache: new BoundedWorkingSet(128, 512),
    bestRateCache: new BoundedWorkingSet(1024, 1024),
    methodRateCache: new BoundedWorkingSet(2048, 2048),
    probeCache: new BoundedWorkingSet(1024, 1024),
    onStage: options?.onStage,
    now: options?.now ?? (() => performance.now()),
  };
  const summaries = new Map<string, SkillcapeSkillAdvice>();
  let stockOverview: OverviewStockWork | undefined;
  const overview = () => stockOverview ??= createOverviewStockWork(ctx);
  /** Per-call hooks ride on a shallow copy, so every cache stays shared. */
  const callContext = (call?: SkillcapeAdviceOptions): AdviceContext => ({
    ...ctx,
    onStage: call?.onStage ?? ctx.onStage,
    now: call?.now ?? ctx.now,
  });
  return {
    get overviewRevision() { return stockOverview?.revision ?? 0; },
    capeProgress: (upgrade) => capeProgressWork(ctx, upgrade),
    overviewRoutes: () => overview().routes(),
    overviewSkills: () => overview().rows.slice(),
    analysis: (goal) => goal.kind === "skill"
      ? analyzeSkill(ctx, overview(), goal.skillId)
      : analyzeSupplies(ctx, overview(), goal),
    summary(call?: SkillcapeAdviceOptions): SkillcapeAdviceJob {
      return createAdviceJob(summaryWork(callContext(call), summaries));
    },
    searchRoutes(limitMs = config.searchBudgetMs): AdviceJob<SuppliesAdviceResult> {
      return createAdviceJob(searchSuppliesAdvice(ctx, summaries, limitMs));
    },
    searchMax(limitMs = config.searchBudgetMs): AdviceJob<MaxAdviceResult> {
      const { onStage, factory } = ctx;
      const maxForecastFrontierStats = options?.maxForecastFrontierStats;
      if (!onStage && !maxForecastFrontierStats) return createAdviceJob(searchMaxAdvice(ctx, limitMs));
      const maxContext: AdviceContext = {
        ...ctx,
        maxForecastFrontierStats,
        maxTimingStage: onStage,
        factory: onStage ? {
          ...factory,
          refresh(state, scope, allowCombat) {
            return timeMaxWork(onStage, "refresh", factory.refresh(state, scope, allowCombat));
          },
        } : factory,
      };
      return createAdviceJob(searchMaxAdvice(maxContext, limitMs));
    },
    deepSearch(skillId: string, call?: SkillcapeAdviceOptions): SkillcapeDeepSearchJob {
      return createDeepSearchJob(callContext(call), skillId, summaries.get(skillId)?.targets);
    },
  };
}

function createAdviceJob<T extends object>(work: Generator<void, T>): AdviceJob<T> {
  let result: T | undefined;
  return {
    stepBatch(budgetMs: number): boolean {
      if (result) return true;
      const end = budgetMs === Infinity ? Infinity : performance.now() + Math.max(0, budgetMs);
      do {
        const next = work.next();
        if (next.done) {
          result = next.value;
          return true;
        }
      } while (performance.now() < end);
      return false;
    },
    finalize(): T {
      if (!result) this.stepBatch(Infinity);
      return result!;
    },
  };
}

export function createSkillcapeAdviceJob(
  snapshot: CompletionSnapshot,
  methods: CurrentMethods,
  config: EstimatorConfig,
  gpResult: CurrentGpResult,
  options?: SkillcapeAdviceOptions
): SkillcapeAdviceJob {
  return createSkillcapeAdviceSession(snapshot, methods, config, gpResult, options).summary(options);
}
