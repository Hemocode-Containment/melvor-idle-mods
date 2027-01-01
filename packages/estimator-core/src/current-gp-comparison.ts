import { BASE_SKILLS } from "./base-skills.ts";
import { isBaseId, type CurrentMethod, type CurrentSupplyPlan } from "./current-method-model.ts";
import { hasWoodcuttingSaleBonus, type CurrentMethods } from "./current-methods.ts";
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
  readonly revision: number;
  stepBatch(budgetMs: number): boolean;
  snapshot(): CurrentGpResult;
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
  unfunded?: boolean;
  unverified?: boolean;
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

/** Check the ordered startup invoice separately from its recurring, fractional-batch rate. */
function startupGp(plan: CurrentSupplyPlan, snapshot: CompletionSnapshot): number {
  let cash = 0;
  let required = 0;
  let packBills = 0;
  const gloves = [
    { id: "shop:gem-glove-charges", input: "charge:melvorD:Gem_Gloves",
      pack: 2000, price: 500_000, charges: Math.max(0, snapshot.gemGloveCharges ?? 0) },
    { id: "shop:mining-glove-charges", input: "charge:melvorD:Mining_Gloves",
      pack: 500, price: 75_000, charges: Math.max(0, snapshot.miningGloveCharges ?? 0) },
  ];
  // This comparison ranks recurring GP, so it reserves a replacement pack.
  // Finite supply routes consume owned charges separately in the ledger.
  const replacement = gloves.reduce((sum, glove) => sum + (
    plan.steps.some(({ method }) => (method.inputs[glove.input] ?? 0) > 0) ? glove.price : 0
  ), 0);
  for (const { method, batches } of plan.steps) {
    let count = batches;
    const glove = gloves.find((entry) => entry.id === method.id);
    if (glove) {
      const need = Math.max(0, batches * glove.pack - glove.charges);
      glove.charges = Math.max(0, glove.charges - batches * glove.pack);
      count = Math.ceil(need / glove.pack - 1e-9);
    } else if (method.sourceKind === "shop" || method.sourceKind === "upgrade") {
      count = Math.ceil(batches - 1e-9);
    }
    const bill = method.gpCost * count;
    if (glove) packBills += bill;
    required = Math.max(required, bill - cash);
    cash -= bill;
  }
  return required + Math.max(0, replacement - packBills);
}

function manualCombat(method: CurrentMethod): boolean {
  return !method.idleSafe && (method.sourceKind === "monster" || method.sourceKind === "dungeon" ||
    method.sourceKind === "stronghold" || method.id.startsWith("combat:"));
}

/** Lead skills and positive XP describe participation, not the source of incidental bonuses. */
function addParticipants(method: CurrentMethod, target: Set<string>, snapshot: CompletionSnapshot): void {
  for (const id of method.leadSkillIds) if (isBaseId(id) && snapshot.skills[id]?.unlocked) target.add(id);
  for (const id in method.xp) {
    if (method.xp[id]! > 0 && isBaseId(id) && snapshot.skills[id]?.unlocked) target.add(id);
  }
}

/** Format one chosen earning route and retain all numeric flows for skillcape replay. */
function describeRoute(
  method: CurrentMethod, chosen: ScoredSupply, snapshot: CompletionSnapshot, oddLogSources: ReadonlySet<string>,
): CurrentGpRoute {
  const { supply, rate } = chosen;
  const leadSkillIds = new Set(method.leadSkillIds.filter((id) => isBaseId(id) && snapshot.skills[id]?.unlocked));
  const skillIds = new Set(leadSkillIds);
  const setup = new Set(method.setup);
  for (const id in supply.stock) {
    if (supply.stock[id]! > 0 && oddLogSources.has(id)) {
      setup.add("Sell logs in bulk. This long-run rate omits up to 0.5 GP per odd stack of each odd-priced log; exact finite expected proceeds require the stack parity distribution.");
      break;
    }
  }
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
function recordRoute(ranking: RankedRoutes, slot: "best" | "direct" | "manual", route: CurrentGpRoute): boolean {
  const previous = ranking[slot];
  if (!outranks({ supply: route.supply, rate: route.pick.gpPerHour }, previous && {
    supply: previous.supply, rate: previous.pick.gpPerHour,
  })) return false;
  ranking[slot] = route;
  return true;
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
  // Chest prices may use expected contents, including indirectly opened logs.
  const oddLogSources = new Set(Object.values(snapshot.items)
    .filter((item) => hasWoodcuttingSaleBonus(snapshot, item.id) && item.sellsForGp % 2 !== 0)
    .map((item) => item.id));
  let expanded = true;
  while (expanded) {
    expanded = false;
    for (const id of [...oddLogSources]) for (const source of snapshot.items[id]?.sources ?? []) {
      if (source.kind === "chest" && !oddLogSources.has(source.sourceId)) {
        oddLogSources.add(source.sourceId);
        expanded = true;
      }
    }
  }
  const skills: Record<Lane, Map<string, RankedRoutes>> = { active: new Map(), passive: new Map() };
  let result: CurrentGpResult | undefined;
  let finished = false;
  let revision = 0;
  /** Candidates whose evaluation completed; the one in progress when the scan is cut is not counted. */
  let evaluatedMethods = 0;

  /** Get the ranking for a skill's own lane, creating it only for available methods. */
  function skillRanking(lane: Lane, id: string): RankedRoutes {
    const map = skills[lane];
    let ranking = map.get(id);
    if (!ranking) map.set(id, ranking = {});
    return ranking;
  }

  function markMissing(lane: Lane, participants: Set<string>): void {
    for (const id of participants) {
      const ranking = skillRanking(lane, id);
      if (!ranking.missing) {
        ranking.missing = true;
        revision++;
      }
    }
  }

  // A stock-free route's clock is the sum of its step clocks. Selling *every*
  // output, even those other steps consume, bounds proceeds from above. Thus
  // the largest such step rate bounds any mixture of fractional batches.
  // Never discard a shared supplier frontier: only decline the complete GP root.
  function cannotImprove(root: CurrentMethod, gross: number, manual: boolean): boolean {
    const suppliers = methods.gpSuppliers;
    const lane = root.lane;
    const incumbent = overall[lane].best;
    if (!incumbent || !suppliers || !root.idleSafe || !methods.hasAcyclicOpeningPrices?.()) return false;
    let floor = incumbent.pick.gpPerHour;
    for (const id of root.leadSkillIds) {
      const direct = skills[lane].get(id)?.direct;
      if (!direct) return false;
      floor = Math.min(floor, direct.pick.gpPerHour);
    }
    // Keep exact ties and near-ties for the ordinary path/ID tie breaker.
    // Pad the two cash flows separately, before cancellation. A zero-clock
    // source must make a loss even with this margin or the bound is open.
    function ceiling(method: CurrentMethod, income: number): number {
      const net = income * (1 + 1e-8) - method.gpCost * (1 - 1e-8);
      if (net <= 0) return 0;
      return net / method.hours;
    }
    let upper = ceiling(root, gross);
    if (!(upper + 1 < floor)) return false;
    let needsSupply = false;
    for (const id in root.inputs) if (root.inputs[id]! > 0) { needsSupply = true; break; }
    if (!needsSupply) return false;

    const participants = new Set<string>();
    const visited = new Set([root]);
    for (const method of visited) {
      // Unknown participants need a real result (or a missing/funding
      // diagnosis). A manual supplier could win a separate ranking.
      participants.clear();
      addParticipants(method, participants, snapshot);
      for (const id of participants) {
        const best = skills[lane].get(id)?.best;
        if (!best) return false;
        floor = Math.min(floor, best.pick.gpPerHour);
      }
      if (!(upper + 1 < floor)) return false;
      for (const source of suppliers(method, manual)) {
        if (visited.has(source)) continue;
        if (!source.idleSafe) return false;
        const income = source.gp + methods.saleValue(source.outputs, "recurring");
        upper = Math.max(upper, ceiling(source, income));
        if (!(upper + 1 < floor)) return false;
        visited.add(source);
      }
    }
    return true;
  }

  /** Compare resolved paths before reducing a method to one route of each safety class. */
  function* compareCandidates(): Generator<void, void> {
    const allowManual = config.allowManualBossClears;
    for (const [index, method] of methods.candidates.entries()) {
      evaluatedMethods = index;
      yield;
      const participants = new Set<string>();
      if (method.progressionBlocker) {
        addParticipants(method, participants, snapshot);
        for (const id of participants) {
          const ranking = skillRanking(method.lane, id);
          if (!ranking.unverified) { ranking.unverified = true; revision++; }
        }
        continue;
      }
      if (manualCombat(method) || (!method.idleSafe && !allowManual)) continue;
      const gross = method.gp + methods.saleValue(method.outputs, "recurring");
      if (!(gross > 0)) continue;
      if (hasUnresolvedInputs(method)) {
        addParticipants(method, participants, snapshot);
        markMissing(method.lane, participants);
        continue;
      }
      if (cannotImprove(method, gross, allowManual)) continue;
      const paths = yield* methods.solve(method, { economy: true, manual: allowManual });
      if (!paths.length) {
        addParticipants(method, participants, snapshot);
        markMissing(method.lane, participants);
        continue;
      }
      let safe: ScoredSupply | undefined;
      let manual: ScoredSupply | undefined;
      let unresolvedPath = false;
      let unfundedPath = false;
      function eligible(supply: CurrentSupplyPlan): boolean {
        if (supply.steps.some(({ method: step }) => hasUnresolvedInputs(step) || step.progressionBlocker || manualCombat(step))) {
          unresolvedPath = true;
          return false;
        }
        if (startupGp(supply, snapshot) > snapshot.gp + 1e-9) {
          unfundedPath = true;
          return false;
        }
        return true;
      }

      // Dropping eligibility and startup constraints gives an upper bound per safety class.
      // If both leaders pass, no other path can win this method, even on a tie. Prices
      // include all supplier cash and leftover stock; cyclic chest quotes must stay in order.
      let optimistic = paths.length > 1 && methods.hasAcyclicOpeningPrices?.();
      for (;;) {
        safe = manual = undefined;
        for (const supply of paths) {
          yield;
          if (!optimistic && !eligible(supply)) continue;
          const rate = (supply.gp + methods.saleValue(supply.stock, "recurring") - supply.gpCost) / supply.batchHours;
          if (!(rate > 0) || !Number.isFinite(rate)) continue;
          const candidate = { supply, rate };
          if (supply.idleSafe) {
            if (outranks(candidate, safe)) safe = candidate;
          } else if (allowManual && outranks(candidate, manual)) manual = candidate;
        }
        if (!optimistic || ((safe || manual) && (!safe || eligible(safe.supply)) &&
          (!manual || eligible(manual.supply)))) break;
        // An infeasible leader may hide a runner-up. Without any winner even a losing
        // invoice can change the skill's missing-supply or insufficient-GP diagnosis.
        optimistic = false;
      }
      if (!safe && !manual && (unresolvedPath || unfundedPath)) {
        addParticipants(method, participants, snapshot);
        if (unresolvedPath) markMissing(method.lane, participants);
        if (unfundedPath) for (const id of participants) {
          const ranking = skillRanking(method.lane, id);
          if (!ranking.unfunded) { ranking.unfunded = true; revision++; }
        }
      }
      if (safe) {
        const route = describeRoute(method, safe, snapshot, oddLogSources);
        let changed = recordRoute(overall[method.lane], "best", route);
        for (const id of route.pick.skillIds) changed = recordRoute(skillRanking(method.lane, id), "best", route) || changed;
        for (const id of route.pick.leadSkillIds) changed = recordRoute(skillRanking(method.lane, id), "direct", route) || changed;
        if (changed) revision++;
      }
      if (manual) {
        const route = describeRoute(method, manual, snapshot, oddLogSources);
        let changed = recordRoute(overall[method.lane], "manual", route);
        for (const id of route.pick.skillIds) changed = recordRoute(skillRanking(method.lane, id), "manual", route) || changed;
        if (changed) revision++;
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
        const unfunded = skills.active.get(id)?.unfunded || skills.passive.get(id)?.unfunded;
        const unverified = skills.active.get(id)?.unverified || skills.passive.get(id)?.unverified;
        rows.push({
          skillId: id, skillName: name, lane: PASSIVE_SKILLS[id] ? "passive" : "active",
          reason: !unlocked ? "Locked" : unverified ? "Unverified passive income" :
            missing ? "Missing supply data" : unfunded ? "Insufficient startup GP" : "No profitable method",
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
    get revision() { return revision; },
    stepBatch,
    snapshot: () => result ?? buildResult(),
    /** Return the ranking found so far; a scan cut before its end is flagged `searchStopped`. */
    finalize() {
      if (!result) result = buildResult();
      return result!;
    },
  };
}
