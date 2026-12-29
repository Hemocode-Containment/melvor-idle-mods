import { BASE_SKILLS } from "./base-skills.ts";
import { isBaseId, type CurrentMethod, type CurrentSupplyPlan } from "./current-method-model.ts";
import type { CurrentMethods } from "./current-methods.ts";
import type { CompletionSnapshot, EstimatorConfig, GpComparison, GpComparisonRow, GpPick } from "./types.ts";

export interface CurrentGpRoute {
  method: CurrentMethod;
  supply: CurrentSupplyPlan;
  pick: GpPick;
}

export interface CurrentGpResult {
  comparison: GpComparison;
  active?: CurrentGpRoute;
  passive?: CurrentGpRoute;
  manual?: CurrentGpRoute;
}

export interface CurrentGpComparisonJob {
  stepBatch(budgetMs: number): boolean;
  finalize(): CurrentGpResult;
}

type Lane = CurrentMethod["lane"];
interface ScoredSupply {
  supply: CurrentSupplyPlan;
  rate: number;
}
interface RankedRoutes {
  best?: CurrentGpRoute;
  direct?: CurrentGpRoute;
  manual?: CurrentGpRoute;
  missing?: boolean;
}

const LANES = ["active", "passive"] as const;

const PASSIVE_SKILLS: Record<string, true> = {
  "melvorD:Farming": true,
  "melvorD:Township": true,
};

/** On equal rates, prefer a simpler route, then use stable source and variant IDs. */
function outranks(candidate: ScoredSupply, previous?: ScoredSupply): boolean {
  if (!previous) return true;
  if (candidate.rate !== previous.rate) return candidate.rate > previous.rate;
  const a = candidate.supply.steps;
  const b = previous.supply.steps;
  if (a.length !== b.length) return a.length < b.length;
  for (let i = a.length - 1; i >= 0; i--) {
    const left = a[i]!.method.id;
    const right = b[i]!.method.id;
    if (left !== right) return left < right;
  }
  return false;
}

/** Positive `unresolved:*` inputs are deliberate gaps, never free supplies or rankable routes. */
function hasUnresolvedInputs(method: CurrentMethod): boolean {
  for (const counts of [method.inputs, method.firstBatchInputs]) {
    if (!counts) continue;
    for (const id in counts) {
      if (id.startsWith("unresolved:") && counts[id]! > 0) return true;
    }
  }
  return false;
}

/** Lead skills and positive XP describe participation, not the source of incidental bonuses. */
function addParticipants(method: CurrentMethod, target: Set<string>, snapshot: CompletionSnapshot): void {
  for (const id of method.leadSkillIds) if (isBaseId(id) && snapshot.skills[id]?.unlocked) target.add(id);
  for (const id in method.xp) {
    if (method.xp[id]! > 0 && isBaseId(id) && snapshot.skills[id]?.unlocked) target.add(id);
  }
}

/** Format one chosen earning route and retain all numeric flows for skillcape replay. */
function describeRoute(method: CurrentMethod, chosen: ScoredSupply, snapshot: CompletionSnapshot): CurrentGpRoute {
  const { supply, rate } = chosen;
  const leadSkillIds = new Set(method.leadSkillIds.filter((id) => isBaseId(id) && snapshot.skills[id]?.unlocked));
  const skillIds = new Set(leadSkillIds);
  const setup = new Set(method.setup);
  for (const step of supply.steps) {
    const source = step.method;
    addParticipants(source, skillIds, snapshot);
    if (source !== method) {
      setup.add(`Resupply: ${source.name}`);
      for (const detail of source.setup) if (detail !== source.name) setup.add(detail);
    }
    if (!source.idleSafe) setup.add(`${source.name}: ${source.manualReason ?? "Manual play required — not idle-safe"}`);
  }
  return {
    method,
    supply,
    pick: { name: method.name, gpPerHour: rate, setup: [...setup], leadSkillIds: [...leadSkillIds], skillIds: [...skillIds] },
  };
}

/** Update a ranking without applying the faster-than-safe test until all candidates are known. */
function recordRoute(ranking: RankedRoutes, slot: "best" | "direct" | "manual", route: CurrentGpRoute): void {
  const previous = ranking[slot];
  if (outranks({ supply: route.supply, rate: route.pick.gpPerHour }, previous && {
    supply: previous.supply, rate: previous.pick.gpPerHour,
  })) ranking[slot] = route;
}

/** Manual play is not offered merely to break a tie with an idle-safe route. */
function manualImprovement(ranking: RankedRoutes): CurrentGpRoute | undefined {
  return ranking.manual && (!ranking.best || ranking.manual.pick.gpPerHour > ranking.best.pick.gpPerHour)
    ? ranking.manual
    : undefined;
}

/** Rank current-save earnings without liquidating stock or giving free credit for banked supplies. */
export function createGpComparisonJob(
  snapshot: CompletionSnapshot,
  methods: CurrentMethods,
  config: EstimatorConfig,
): CurrentGpComparisonJob {
  const overall: Record<Lane, RankedRoutes> = { active: {}, passive: {} };
  const skills: Record<Lane, Map<string, RankedRoutes>> = { active: new Map(), passive: new Map() };
  let result: CurrentGpResult | undefined;
  let finished = false;
  /** Candidates whose evaluation completed; the one in progress when the scan is cut is not counted. */
  let evaluatedMethods = 0;

  /** Get the ranking for a skill's own lane, creating it only for available methods. */
  function skillRanking(lane: Lane, id: string): RankedRoutes {
    const map = skills[lane];
    let ranking = map.get(id);
    if (!ranking) map.set(id, ranking = {});
    return ranking;
  }

  /** Compare resolved paths before reducing a method to one route of each safety class. */
  function* compareCandidates(): Generator<void, void> {
    const allowManual = config.allowManualBossClears;
    for (const [index, method] of methods.candidates.entries()) {
      evaluatedMethods = index;
      yield;
      if ((!method.idleSafe && !allowManual) || !(method.gp + methods.saleValue(method.outputs) > 0)) continue;
      const participants = new Set<string>();
      if (hasUnresolvedInputs(method)) {
        addParticipants(method, participants, snapshot);
        for (const id of participants) skillRanking(method.lane, id).missing = true;
        continue;
      }
      const paths = yield* methods.solve(method, { economy: true, manual: allowManual });
      if (!paths.length) {
        addParticipants(method, participants, snapshot);
        for (const id of participants) skillRanking(method.lane, id).missing = true;
        continue;
      }
      let safe: ScoredSupply | undefined;
      let manual: ScoredSupply | undefined;
      let unresolvedPath = false;
      for (const supply of paths) {
        yield;
        if (supply.steps.some(({ method: step }) => hasUnresolvedInputs(step))) {
          unresolvedPath = true;
          continue;
        }
        const rate = (supply.gp + methods.saleValue(supply.stock) - supply.gpCost) / supply.batchHours;
        if (!(rate > 0) || !Number.isFinite(rate)) continue;
        const candidate = { supply, rate };
        if (supply.idleSafe) {
          if (outranks(candidate, safe)) safe = candidate;
        } else if (allowManual && outranks(candidate, manual)) manual = candidate;
      }
      if (!safe && !manual && unresolvedPath) {
        addParticipants(method, participants, snapshot);
        for (const id of participants) skillRanking(method.lane, id).missing = true;
      }
      if (safe) {
        const route = describeRoute(method, safe, snapshot);
        recordRoute(overall[method.lane], "best", route);
        for (const id of route.pick.skillIds) recordRoute(skillRanking(method.lane, id), "best", route);
        for (const id of route.pick.leadSkillIds) recordRoute(skillRanking(method.lane, id), "direct", route);
      }
      if (manual) {
        const route = describeRoute(method, manual, snapshot);
        recordRoute(overall[method.lane], "manual", route);
        for (const id of route.pick.skillIds) recordRoute(skillRanking(method.lane, id), "manual", route);
      }
    }
  }

  /** Apply per-lane results and retain a single status row for each skill without a pick. */
  function buildResult(): CurrentGpResult {
    const active = overall.active.best;
    const passive = overall.passive.best;
    const activeManual = manualImprovement(overall.active);
    const passiveManual = manualImprovement(overall.passive);
    const manualRanking: RankedRoutes = { manual: activeManual };
    if (passiveManual) recordRoute(manualRanking, "manual", passiveManual);
    const manual = manualRanking.manual;
    const rows: GpComparisonRow[] = [];
    for (const [id, fallbackName] of BASE_SKILLS) {
      const skill = snapshot.skills[id];
      const name = skill?.name ?? fallbackName;
      const unlocked = Boolean(skill?.unlocked);
      let found = false;
      if (unlocked) {
        for (const lane of LANES) {
          const rank = skills[lane].get(id);
          if (!rank) continue;
          const best = rank.best?.pick;
          const direct = rank.direct?.pick;
          const manual = manualImprovement(rank)?.pick;
          if (!(best || manual)) continue;
          rows.push({ skillId: id, skillName: name, lane, best, direct, manual });
          found = true;
        }
      }
      if (!found) {
        const missing = skills.active.get(id)?.missing || skills.passive.get(id)?.missing;
        rows.push({
          skillId: id, skillName: name, lane: PASSIVE_SKILLS[id] ? "passive" : "active",
          reason: !unlocked ? "Locked" : missing ? "Missing supply data" : "No profitable method",
        });
      }
    }
    return {
      comparison: {
        active: active?.pick, passive: passive?.pick, manual: manual?.pick, rows,
        ...(finished ? {} : { searchStopped: { evaluatedMethods, totalMethods: methods.candidates.length } }),
      },
      active, passive, manual,
    };
  }

  const candidates = compareCandidates();
  /** Always advance at least one boundary before checking the batch deadline. */
  function stepBatch(budgetMs: number): boolean {
    if (result) return true;
    const end = budgetMs === Infinity ? Infinity : performance.now() + Math.max(0, budgetMs);
    do {
      if (candidates.next().done) {
        finished = true;
        result = buildResult();
        return true;
      }
    } while (performance.now() < end);
    return false;
  }

  return {
    stepBatch,
    /** Return the ranking found so far; a scan cut before its end is flagged `searchStopped`. */
    finalize() {
      if (!result) result = buildResult();
      return result!;
    },
  };
}
