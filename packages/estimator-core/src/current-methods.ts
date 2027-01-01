import { currentCombatMethods } from "./current-combat-methods.ts";
import { currentGpActivities } from "./current-gp-activities.ts";
import { currentSkillMethods } from "./current-skill-methods.ts";
import { withCurrentSkillingPotionUpkeep } from "./current-skilling-upkeep.ts";
import { buildSupplyAnchors, type SupplyAnchors } from "./current-supply-anchors.ts";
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
  type CurrentMethodStep,
  type Quantities,
} from "./current-method-model.ts";
import type { SimModifiers } from "./mastery-sim.ts";
import type { CompletionSnapshot, DropSourceSnapshot, EstimatorConfig } from "./types.ts";

export type CurrentSupplySearch = Generator<void, readonly CurrentSupplyPlan[]>;

export interface CurrentMethods {
  readonly candidates: readonly CurrentMethod[];
  forSkill(skillId: string): readonly CurrentMethod[];
  producing(itemId: string): readonly CurrentMethod[];
  /** Possible direct suppliers per input for a stock-free recurring GP solve, not necessarily feasible together. */
  gpSuppliers?(parent: CurrentMethod, manual: boolean): Iterable<CurrentMethod>;
  /** Yields during the dependency search; returns an ordered frontier, not just the fastest supplier. */
  solve(method: CurrentMethod, options?: CurrentSupplyOptions): CurrentSupplySearch;
  /** Whole boosted log stacks by default; recurring rates pool sales, direct sales never open chests. */
  saleValue(stock: Quantities, mode?: "recurring" | "direct"): number;
  /** True only when valuing one basket cannot change another basket's opening prices. */
  hasAcyclicOpeningPrices?(): boolean;
}

export interface CurrentMethodsJob {
  readonly methods: CurrentMethods;
  stepBatch(budgetMs: number): boolean;
}

interface SupplierEdges {
  needs: Set<string>;
  yields: Set<string>;
}

interface SupplierDependencies extends SupplierEdges {
  directYields: Set<string>;
}

interface SupplierProducer {
  edges: SupplierEdges;
  starter?: CurrentMethod;
}

interface SupplierNode {
  grounded: SupplierEdges;
  stocked?: {
    producers: readonly SupplierProducer[];
    realized: WeakMap<Quantities, SupplierEdges>;
  };
}

function unionSupplierEdges(into: SupplierEdges, edges: SupplierEdges): void {
  for (const id of edges.needs) into.needs.add(id);
  for (const id of edges.yields) into.yields.add(id);
}

interface SupplyMemo {
  entries: Map<string, { plans: readonly CurrentSupplyPlan[]; size: number }>;
  size: number;
}

interface EconomyFrontierIndex {
  /** Returns hull peers in a ranked scan, or all comparable plans for the general comparator. */
  select(path: CurrentSupplyPlan): CurrentSupplyPlan[] | undefined;
  readonly ranked: boolean;
  readonly dominated: CurrentSupplyPlan[];
  append(): void;
  remove(plan: CurrentSupplyPlan): void;
}

interface StockLayout {
  ids: string[];
  positions: Map<string, number>;
  prices: number[];
  joins: WeakMap<StockLayout, { overlap: number[]; extra: number[] }>;
}

interface StockVector {
  layout: StockLayout;
  quantities: number[];
}

type StockJoinFactory = (outside: Quantities) =>
  (stock: Quantities, scale: number) => Record<string, number>;

const WIDE_FRONTIER = 12;

function trimSupplyMemo(memo: SupplyMemo, capacity: number): void {
  if (memo.size <= capacity) return;
  for (const [key, old] of memo.entries) {
    memo.entries.delete(key);
    memo.size -= old.size;
    if (memo.size <= capacity) break;
  }
}

/** Bound retained cache data, never the search or its returned frontier. */
function rememberSupplyPlans(
  memo: SupplyMemo, key: string, plans: readonly CurrentSupplyPlan[], capacity: number,
): void {
  let size = 1;
  for (const plan of plans) {
    size += 1 + (stepsLink(plan)?.length ?? 0) + Object.keys(plan.stock).length + Object.keys(plan.xp).length;
  }
  if (size > capacity) return;
  // Two suspended searches can finish the same key in either order.
  const previous = memo.entries.get(key);
  if (previous) {
    memo.entries.delete(key);
    memo.size -= previous.size;
  }
  trimSupplyMemo(memo, capacity - size);
  memo.entries.set(key, { plans, size });
  memo.size += size;
}

const NONE: readonly CurrentMethod[] = [];
const EMPTY: CurrentSupplyPlan = {
  steps: [], activeHours: 0, passiveHours: 0, batchHours: 0, gp: 0, gpCost: 0, startingGp: 0,
  stock: {}, xp: {}, idleSafe: true,
};

function indexBy(index: Map<string, CurrentMethod[]>, key: string, method: CurrentMethod): void {
  const old = index.get(key);
  if (old) old.push(method);
  else index.set(key, [method]);
}

function eligibleSource(snapshot: CompletionSnapshot, source: DropSourceSnapshot): boolean {
  if (source.requiresSlayerTasks) return false;
  if (source.requiresSkillId) {
    const skill = snapshot.skills[source.requiresSkillId];
    if (!skill?.unlocked || skill.level < (source.requiresLevel ?? 1)) return false;
  }
  if (source.requiresDungeonId && (snapshot.dungeons[source.requiresDungeonId]?.completions ?? 0) <
    (source.requiresDungeonCount ?? 1)) return false;
  return snapshot.townshipTasksCompleted >= (source.requiresTownshipTasks ?? 0) &&
    snapshot.townshipBuildingCount >= (source.requiresTownshipBuildings ?? 0);
}

// Ledger refreshes replace item, shop and dungeon tables when their contents change.
// Skills are rebuilt for mastery too; only unlocks and levels gate transformations.
interface PreparedTransformation {
  method: CurrentMethod;
  inputs: string[];
  outputs: string[];
}

interface TransformationCache {
  items: CompletionSnapshot["items"];
  shops: CompletionSnapshot["shopCatalog"];
  dungeons: CompletionSnapshot["dungeons"];
  tasks: number;
  buildings: number;
  levels: Map<string, number>;
  methods: (PreparedTransformation | undefined)[];
}

const completedTransformations = new WeakMap<CurrentMethods, TransformationCache>();

function sameTransformationGates(cache: TransformationCache, snapshot: CompletionSnapshot): boolean {
  if (cache.items !== snapshot.items || cache.shops !== snapshot.shopCatalog || cache.dungeons !== snapshot.dungeons ||
    cache.tasks !== snapshot.townshipTasksCompleted || cache.buildings !== snapshot.townshipBuildingCount) return false;
  let unlocked = 0;
  for (const id in snapshot.skills) {
    const skill = snapshot.skills[id]!;
    if (!skill.unlocked) continue;
    if (cache.levels.get(id) !== skill.level) return false;
    unlocked++;
  }
  return unlocked === cache.levels.size;
}

/** Buy, open and upgrade edges are supply work, not independently farmable activities. */
function* transformations(snapshot: CompletionSnapshot): Generator<CurrentMethod> {
  // Charges are an inventory distinct from the equipment item: one purchase adds 2,000.
  if (snapshot.skills["melvorD:Mining"]?.unlocked) {
    const charges = { "charge:melvorD:Gem_Gloves": 2000 };
    yield {
      id: "shop:gem-glove-charges", name: "Shop: Gem Gloves charges", setup: [],
      leadSkillIds: [], hours: 0, lane: "active", xp: {}, outputs: charges,
      guaranteedOutputs: charges, inputs: {}, gp: 0, gpCost: 500_000, idleSafe: true,
      sourceKind: "shop", sourceId: "melvorD:Gem_Gloves",
    };
    const miningCharges = { "charge:melvorD:Mining_Gloves": 500 };
    yield {
      id: "shop:mining-glove-charges", name: "Shop: Mining Gloves charges", setup: [],
      leadSkillIds: [], hours: 0, lane: "active", xp: {}, outputs: miningCharges,
      guaranteedOutputs: miningCharges, inputs: {}, gp: 0, gpCost: 75_000, idleSafe: true,
      sourceKind: "shop", sourceId: "melvorD:Mining_Gloves",
    };
  }
  const shops = new Map((snapshot.shopCatalog ?? []).map((entry) => [entry.id, entry]));
  const methods = new Map<string, CurrentMethod & {
    outputs: Record<string, number>;
    guaranteedOutputs?: Record<string, number>;
  }>();
  for (const item of Object.values(snapshot.items)) {
    if (!isBaseId(item.id)) continue;
    for (const source of item.sources) {
      const kind = source.kind;
      if ((kind !== "shop" && kind !== "chest" && kind !== "upgrade") || !eligibleSource(snapshot, source)) continue;
      const shop = kind === "shop" ? shops.get(source.sourceId) : undefined;
      if (shop && (Number.isFinite(shop.buyLimit) ||
        !shop.containsItemIds.includes(item.id) ||
        !eligibleSource(snapshot, {
          ...source,
          requiresSkillId: shop.requiresSkillId ?? source.requiresSkillId,
          requiresLevel: shop.requiresSkillLevel ?? source.requiresLevel,
          requiresDungeonId: shop.requiresDungeonId ?? source.requiresDungeonId,
          requiresDungeonCount: shop.requiresDungeonCount ?? source.requiresDungeonCount,
          requiresSlayerTasks: shop.requiresSlayerTasks ?? source.requiresSlayerTasks,
          requiresTownshipTasks: shop.requiresTownshipTasks ?? source.requiresTownshipTasks,
          requiresTownshipBuildings: shop.requiresTownshipBuildings ?? source.requiresTownshipBuildings,
        }))) continue;
      const gpCost = source.gpCost ?? shop?.gpCost ?? 0;
      const inputs: Record<string, number> = {};
      for (const input of source.inputs ?? shop?.itemCosts ?? []) {
        inputs[input.itemId] = (inputs[input.itemId] ?? 0) + input.quantity;
      }
      if (kind === "chest") inputs[source.sourceId] = 1;
      const slayerCoins = source.slayerCoinCost ?? shop?.scCost ?? 0;
      if (slayerCoins > 0) inputs["melvorD:SlayerCoins"] = slayerCoins;
      if (kind !== "chest" && !(gpCost > 0 || Object.keys(inputs).length)) continue;
      const quantity = source.probability * source.quantity;
      if (!Number.isFinite(quantity) || !(quantity > 0)) continue;
      const id = `${kind}:${source.sourceId}${kind === "upgrade" ? `:${item.id}` : ""}`;
      let method = methods.get(id);
      if (!method) {
        method = {
          id, name: source.sourceName, setup: [], leadSkillIds: [], hours: 0, lane: "active", xp: {}, outputs: {},
          inputs, gp: 0, gpCost, idleSafe: true, sourceKind: kind, sourceId: source.sourceId,
        };
        methods.set(id, method);
      }
      method.outputs[item.id] = (method.outputs[item.id] ?? 0) + quantity;
      if (kind !== "chest" && source.probability === 1 && Number.isInteger(quantity)) {
        const minimum = method.guaranteedOutputs ??= {};
        minimum[item.id] = (minimum[item.id] ?? 0) + quantity;
      }
    }
  }
  yield* methods.values();
}

// Keep prefixes shared while residual search suspends alternative supply paths.
interface StepLink {
  readonly step: CurrentMethodStep;
  readonly previous?: StepLink;
  readonly length: number;
  readonly hasShop: boolean;
}

const stepLinks = new WeakMap<CurrentSupplyPlan, StepLink | null>();

function stepsLink(plan: CurrentSupplyPlan): StepLink | undefined {
  const known = stepLinks.get(plan);
  if (known !== undefined) return known ?? undefined;
  const tail = plan instanceof ScaledSupply ? plan.link() : appendSteps(undefined, plan.steps);
  stepLinks.set(plan, tail ?? null);
  return tail;
}

function appendSteps(tail: StepLink | undefined, steps: Iterable<CurrentMethodStep>, scale = 1): StepLink | undefined {
  for (const source of steps) {
    const step = scale === 1 ? source : { method: source.method, batches: source.batches * scale };
    tail = {
      step, previous: tail, length: (tail?.length ?? 0) + 1,
      hasShop: tail?.hasShop || (step.method.sourceKind === "shop" && step.method.hours === 0),
    };
  }
  return tail;
}

// Let the existing frontier reject a scaled join before merging XP or building
// scaled steps. Goals, shop bills and exact ties still force the relevant detail.
// Resolve the prefix here so residual chains never recurse through lazy getters.
class ScaledSupply implements CurrentSupplyPlan {
  readonly activeHours: number;
  readonly passiveHours: number;
  readonly batchHours: number;
  readonly gp: number;
  readonly gpCost: number;
  readonly startingGp: number;
  readonly stock: Quantities;
  readonly idleSafe: boolean;
  readonly hasShop: boolean;
  private readonly prefix: StepLink | undefined;
  private readonly baseXp: Quantities;
  private readonly unitXp: Quantities;
  private readonly unitSteps: readonly CurrentMethodStep[];
  private readonly scale: number;
  private mergedXp?: Quantities;

  constructor(from: CurrentSupplyPlan, unit: CurrentSupplyPlan, scale: number, stock: Quantities) {
    this.activeHours = from.activeHours + unit.activeHours * scale;
    this.passiveHours = from.passiveHours + unit.passiveHours * scale;
    this.batchHours = from.batchHours + unit.batchHours * scale;
    this.gp = from.gp + unit.gp * scale;
    this.gpCost = from.gpCost + unit.gpCost * scale;
    this.startingGp = Math.max(from.startingGp, from.gpCost - from.gp + unit.startingGp * scale);
    this.stock = stock;
    this.idleSafe = from.idleSafe && unit.idleSafe;
    this.prefix = stepsLink(from);
    this.hasShop = !!(this.prefix?.hasShop || stepsLink(unit)?.hasShop);
    this.baseXp = from.xp;
    this.unitXp = unit.xp;
    this.unitSteps = unit.steps;
    this.scale = scale;
  }

  get xp(): Quantities {
    if (!this.mergedXp) {
      const xp = { ...this.baseXp };
      addQuantities(xp, this.unitXp, this.scale);
      this.mergedXp = xp;
    }
    return this.mergedXp;
  }

  link(): StepLink | undefined {
    return appendSteps(this.prefix, this.unitSteps, this.scale);
  }

  get steps(): readonly CurrentMethodStep[] {
    return expandSteps(stepsLink(this));
  }
}

function expandSteps(tail: StepLink | undefined) {
  const steps = new Array<CurrentMethodStep>(tail?.length ?? 0);
  for (let link = tail; link; link = link.previous) steps[link.length - 1] = link.step;
  return steps;
}

function withSteps(plan: Omit<CurrentSupplyPlan, "steps">, tail: StepLink | undefined): CurrentSupplyPlan {
  let materialized: readonly CurrentMethodStep[] | undefined;
  const result: CurrentSupplyPlan = {
    get steps() {
      return materialized ??= expandSteps(tail);
    },
    ...plan,
  };
  stepLinks.set(result, tail ?? null);
  return result;
}

function compareSteps(a: CurrentSupplyPlan, b: CurrentSupplyPlan): number {
  let left = stepsLink(a);
  let right = stepsLink(b);
  const count = (left?.length ?? 0) - (right?.length ?? 0);
  if (count) return count;
  while (left && right) {
    const aid = left.step.method.id;
    const bid = right.step.method.id;
    if (aid !== bid) return aid < bid ? -1 : 1;
    left = left.previous;
    right = right.previous;
  }
  return 0;
}

function finiteQuantities(values: Quantities): boolean {
  for (const id in values) if (!(values[id]! >= 0) || !Number.isFinite(values[id])) return false;
  return true;
}

function validMethod(method: CurrentMethod): boolean {
  return Number.isFinite(method.hours) && (method.hours > 0 ||
    (method.hours === 0 && (method.sourceKind === "shop" || method.sourceKind === "chest" || method.sourceKind === "upgrade"))) &&
    method.gp >= 0 && Number.isFinite(method.gp) && method.gpCost >= 0 && Number.isFinite(method.gpCost) &&
    finiteQuantities(method.inputs) && finiteQuantities(method.outputs) && finiteQuantities(method.xp) &&
    (!method.firstBatchInputs || finiteQuantities(method.firstBatchInputs));
}

const BASE_LOGS = new Set(["Normal", "Oak", "Willow", "Teak", "Maple", "Mahogany", "Yew", "Magic", "Redwood"]
  .map((tree) => `melvorD:${tree}_Logs`));

/** Controlled Standard bank quotes for the nine Base logs; the catalog stores unmodified prices. */
export function hasWoodcuttingSaleBonus(snapshot: CompletionSnapshot, itemId: string): boolean {
  const skill = snapshot.skills["melvorD:Woodcutting"];
  return snapshot.gamemodeId === "melvorD:Standard" && !!skill && skill.baseMasteryPoolCap > 0 &&
    skill.masteryPoolXp >= skill.baseMasteryPoolCap * 0.5 && BASE_LOGS.has(itemId);
}

function saleRate(snapshot: CompletionSnapshot, itemId: string): number {
  const base = snapshot.items[itemId]?.sellsForGp ?? 0;
  if (!Number.isFinite(base) || base <= 0) return 0;
  return hasWoodcuttingSaleBonus(snapshot, itemId) ? base * 1.5 : base;
}

/** Bank proceeds from a known stack, not a mean quantity or the expected contents of a chest. */
export function directStackSaleGp(snapshot: CompletionSnapshot, itemId: string, quantity: number): number {
  if (!(quantity > 0) || !Number.isSafeInteger(quantity)) return 0;
  return Math.floor(quantity * saleRate(snapshot, itemId));
}

function createIndex(snapshot: CompletionSnapshot): {
  methods: CurrentMethods;
  add(method: CurrentMethod, prepared?: PreparedTransformation): void;
} {
  const candidates: CurrentMethod[] = [];
  const byItem = new Map<string, CurrentMethod[]>();
  const economySources = new Map<string, readonly CurrentMethod[]>();
  const bySkill = new Map<string, CurrentMethod[]>();
  const opening = new Map<string, Quantities>();
  let openingAcyclic: boolean | undefined;
  const indexed = new Map<string, CurrentMethod>();
  const inputConsumers = new Map<string, number>();
  const netFlows = new WeakMap<CurrentMethod, { inputs: Quantities; outputs: Quantities }>();
  const cash = new Map<string, number>();
  let saleValues = new WeakMap<Quantities, number>();
  const recurring = new Map<CurrentMethod, Partial<Record<"safe" | "manual", readonly CurrentSupplyPlan[]>>>();
  const repeatable = new Map<boolean, ReadonlySet<string>>();
  const units: SupplyMemo = { entries: new Map(), size: 0 };
  // Protect stock-free inputs shared by several products from churn caused by
  // many distinct stocked variants. Both tiers share one bounded unit budget.
  const sharedUnits: SupplyMemo = { entries: new Map(), size: 0 };
  // Different products can consume exactly the same ordered basket. Keep
  // prepared inputs separate from each product's XP, proceeds and final step.
  const baskets: SupplyMemo = { entries: new Map(), size: 0 };
  let seeded = new WeakMap<Quantities, Map<boolean, ReadonlySet<string>>>();
  const seedClosures = new Map<string, ReadonlySet<string>>();
  const methodEdges = new WeakMap<CurrentMethod, SupplierEdges>();
  let supplierNodes = new WeakMap<ReadonlySet<string>, Map<number, Map<string, SupplierNode>>>();
  let supplyGraph = new WeakMap<ReadonlySet<string> | Quantities, Map<string, SupplierDependencies>>();
  const supplyAnchors = new Map<boolean, SupplyAnchors>();

  function hasSavedStarter(method: CurrentMethod, id: string): boolean {
    if ((method.inputs[id] ?? 0) - (method.outputs[id] ?? 0) > SUPPLY_EPSILON) return false;
    const needed = batchInputRequired(method, id, 1);
    const saved = id === "melvorD:SlayerCoins" ? snapshot.slayerCoins : snapshot.items[id]?.bankQty ?? 0;
    return saved + SUPPLY_EPSILON >= needed;
  }

  // Only recipes with a genuine starting source enter the closure. This is an inexpensive
  // necessary test, not a chosen source: the search still checks each reachable alternative.
  function potentiallyAvailable(manual: boolean, stock?: Quantities): ReadonlySet<string> {
    let cache = stock ? seeded.get(stock) : repeatable;
    const hit = cache?.get(manual);
    if (hit) return hit;
    if (!cache && stock) {
      cache = new Map();
      seeded.set(stock, cache);
    }
    let seedKey: string | undefined;
    let available: Set<string>;
    if (stock) {
      const base = potentiallyAvailable(manual);
      const extra = Object.keys(stock).filter((id) => stock[id]! > SUPPLY_EPSILON && inputConsumers.has(id) && !base.has(id));
      if (!extra.length) {
        cache?.set(manual, base);
        return base;
      }
      seedKey = `${manual ? "1" : "0"}:${extra.sort().join("|")}`;
      const known = seedClosures.get(seedKey);
      if (known) {
        cache?.set(manual, known);
        return known;
      }
      available = new Set(base);
      for (const id of extra) available.add(id);
    } else {
      available = new Set<string>();
    }
    const ready: CurrentMethod[] = [];
    const pending = new Map<CurrentMethod, number>();
    const waiting = new Map<string, CurrentMethod[]>();
    for (const method of indexed.values()) {
      if (!manual && !method.idleSafe) continue;
      let newOutput = false;
      for (const id in method.outputs) {
        if (!available.has(id) && method.outputs[id]! > (method.inputs[id] ?? 0) + SUPPLY_EPSILON) {
          newOutput = true;
          break;
        }
      }
      if (!newOutput) continue;
      let count = 0;
      for (const id in method.inputs) {
        if (method.inputs[id]! <= SUPPLY_EPSILON || available.has(id) || hasSavedStarter(method, id)) continue;
        count++;
        indexBy(waiting, id, method);
      }
      for (const id in method.firstBatchInputs) {
        if (method.firstBatchInputs![id]! <= SUPPLY_EPSILON || available.has(id) ||
          (method.inputs[id] ?? 0) > SUPPLY_EPSILON || hasSavedStarter(method, id)) continue;
        count++;
        indexBy(waiting, id, method);
      }
      if (count) pending.set(method, count);
      else ready.push(method);
    }
    for (let i = 0; i < ready.length; i++) {
      const method = ready[i]!;
      for (const id in method.outputs) {
        if (method.outputs[id]! - (method.inputs[id] ?? 0) <= SUPPLY_EPSILON || available.has(id)) continue;
        available.add(id);
        for (const consumer of waiting.get(id) ?? NONE) {
          const rest = pending.get(consumer)! - 1;
          pending.set(consumer, rest);
          if (rest === 0) ready.push(consumer);
        }
      }
    }
    if (seedKey) seedClosures.set(seedKey, available);
    cache?.set(manual, available);
    return available;
  }

  function anchorsFor(manual: boolean): SupplyAnchors {
    const hit = supplyAnchors.get(manual);
    if (hit) return hit;
    const eligible = (function* () {
      for (const method of indexed.values()) if (manual || method.idleSafe) yield method;
    })();
    // Classify reciprocal supply choices before availability pruning. Incomplete
    // branches may establish a dependency but never ground a source or a rate.
    const result = buildSupplyAnchors(eligible, hasSavedStarter);
    supplyAnchors.set(manual, result);
    return result;
  }

  /** Prune provably inferior ways to source a fractional unit before expanding their recipes. */
  function sourcesForUnit(id: string, manual: boolean): readonly CurrentMethod[] {
    const all = byItem.get(id) ?? NONE;
    if (all.length <= 1) return all;
    const key = `${manual ? 1 : 0}:${id}`;
    const hit = economySources.get(key);
    if (hit) return hit;
    const anchors = anchorsFor(manual);
    const cyclic = anchors.cyclic(id);
    const allowed = (method: CurrentMethod) =>
      !cyclic || anchors.allows(id, method, EMPTY.stock, 1, false);
    const choices = all.filter((candidate) => {
      const b = candidate.outputs[id]! - (candidate.inputs[id] ?? 0);
      if (!(b > 0)) return false;
      const candidateAllowed = allowed(candidate);
      return !all.some((other) => {
        if (other === candidate || (!other.idleSafe && candidate.idleSafe)) return false;
        if ((candidate.sourceKind === "shop" && candidate.hours === 0) ||
            (other.sourceKind === "shop" && other.hours === 0)) return false;
        if (candidateAllowed && !allowed(other)) return false;
        const a = other.outputs[id]! - (other.inputs[id] ?? 0);
        if (!(a > 0) || other.hours * b > candidate.hours * a ||
          (other.gp - other.gpCost) * b < (candidate.gp - candidate.gpCost) * a) return false;
        // Keep mutually exclusive ingredient/charge choices, even if one happens to
        // have a faster final action. Their full costs have not been priced yet.
        for (const input in other.inputs) {
          if (other.inputs[input]! * b > (candidate.inputs[input] ?? 0) * a) return false;
        }
        for (const input in other.firstBatchInputs) {
          const otherFirst = other.firstBatchInputs![input]!;
          const candidateFirst = candidate.firstBatchInputs?.[input] ?? candidate.inputs[input] ?? 0;
          if (otherFirst > candidateFirst || otherFirst * b > candidateFirst * a) return false;
        }
        for (const output in candidate.outputs) {
          if ((other.outputs[output] ?? 0) * b < candidate.outputs[output]! * a) return false;
        }
        return other.hours * b < candidate.hours * a ||
          (other.gp - other.gpCost) * b > (candidate.gp - candidate.gpCost) * a ||
          (other.idleSafe && !candidate.idleSafe) || other.id < candidate.id;
      });
    });
    economySources.set(key, choices);
    return choices;
  }

  function edgesForMethod(method: CurrentMethod): SupplierEdges {
    const cached = methodEdges.get(method);
    if (cached) return cached;
    const needs = new Set<string>();
    const yields = new Set<string>();
    for (const id in method.inputs) if (method.inputs[id]! > SUPPLY_EPSILON) needs.add(id);
    for (const id in method.firstBatchInputs) if (method.firstBatchInputs![id]! > SUPPLY_EPSILON) needs.add(id);
    for (const id in method.outputs) yields.add(id);
    const edges = { needs, yields };
    methodEdges.set(method, edges);
    return edges;
  }

  function buildSupplierNode(
    id: string, manual: boolean, available: ReadonlySet<string>, discrete: boolean, anchors: SupplyAnchors,
  ): SupplierNode {
    const cyclic = anchors.cyclic(id);
    const grounded: SupplierEdges = { needs: new Set(), yields: new Set() };
    const producers: SupplierProducer[] | undefined = cyclic && discrete ? [] : undefined;
    let hasStockOnly = false;
    for (const method of byItem.get(id) ?? NONE) {
      if ((!manual && !method.idleSafe) || method.outputs[id]! <= (method.inputs[id] ?? 0)) continue;
      const stockOnly = cyclic && !anchors.allows(id, method, EMPTY.stock, 1, discrete);
      if (stockOnly && !discrete) continue;
      const edges = edgesForMethod(method);
      let reachable = true;
      for (const input of edges.needs) {
        if (!available.has(input) && !hasSavedStarter(method, input)) {
          reachable = false;
          break;
        }
      }
      if (!reachable) continue;
      if (stockOnly) hasStockOnly = true;
      else unionSupplierEdges(grounded, edges);
      producers?.push({ edges, starter: stockOnly ? method : undefined });
    }
    return {
      grounded,
      stocked: hasStockOnly ? { producers: producers!, realized: new WeakMap<Quantities, SupplierEdges>() } : undefined,
    };
  }

  function realizeSupplierEdges(node: SupplierNode, stock?: Quantities): SupplierEdges {
    const { grounded, stocked } = node;
    if (!stocked || !stock) return grounded;
    const cached = stocked.realized.get(stock);
    if (cached) return cached;

    // If no stock-only producer can run, reuse the grounded edges. Otherwise
    // preserve producer order when adding the available stock-only branches.
    const { producers, realized } = stocked;
    const first = producers.findIndex(({ starter }) => starter && stockCanRun(starter, stock));
    let result = grounded;
    if (first !== -1) {
      result = { needs: new Set(), yields: new Set() };
      for (let i = 0; i < producers.length; i++) {
        const { edges, starter } = producers[i]!;
        if (!starter || i === first || (i > first && stockCanRun(starter, stock))) unionSupplierEdges(result, edges);
      }
    }
    realized.set(stock, result);
    return result;
  }

  function supplierDependencies(
    item: string,
    manual: boolean,
    available: ReadonlySet<string>,
    stock: Quantities | undefined,
    discrete: boolean,
  ): SupplierDependencies {
    const context = stock ?? available;
    let graph = supplyGraph.get(context);
    const mode = (manual ? 2 : 0) + (discrete ? 1 : 0);
    const key = `${mode}:${item}`;
    const cached = graph?.get(key);
    if (cached) return cached;
    if (!graph) {
      graph = new Map();
      supplyGraph.set(context, graph);
    }
    let byMode = supplierNodes.get(available);
    if (!byMode) {
      byMode = new Map();
      supplierNodes.set(available, byMode);
    }
    let nodes = byMode.get(mode);
    if (!nodes) {
      nodes = new Map();
      byMode.set(mode, nodes);
    }
    const result: SupplierDependencies = { needs: new Set([item]), yields: new Set(), directYields: new Set() };
    const anchors = anchorsFor(manual);
    // Insertion during Set iteration visits newly discovered requirements without a separate queue.
    for (const id of result.needs) {
      let node = nodes.get(id);
      if (!node) {
        node = buildSupplierNode(id, manual, available, discrete, anchors);
        nodes.set(id, node);
      }
      const edges = realizeSupplierEdges(node, stock);
      unionSupplierEdges(result, edges);
      if (id === item) for (const output of edges.yields) result.directYields.add(output);
    }
    graph.set(key, result);
    return result;
  }

  /** A stocked recurring batch only replaces inputs not replenished by that batch. */
  function steadyFlow(method: CurrentMethod): { inputs: Quantities; outputs: Quantities } {
    const hit = netFlows.get(method);
    if (hit) return hit;
    let flows: { inputs: Quantities; outputs: Quantities } = method;
    for (const id in method.inputs) {
      if (!((method.outputs[id] ?? 0) > SUPPLY_EPSILON)) continue;
      const inputs = { ...method.inputs };
      const outputs = { ...method.outputs };
      for (const shared in inputs) {
        const overlap = Math.min(inputs[shared]!, outputs[shared] ?? 0);
        if (overlap <= SUPPLY_EPSILON) continue;
        inputs[shared]! -= overlap;
        outputs[shared]! -= overlap;
        if (inputs[shared]! <= SUPPLY_EPSILON) delete inputs[shared];
        if (outputs[shared]! <= SUPPLY_EPSILON) delete outputs[shared];
      }
      flows = { inputs, outputs };
      break;
    }
    netFlows.set(method, flows);
    return flows;
  }

  function* gpSuppliers(parent: CurrentMethod, manual: boolean): Iterable<CurrentMethod> {
    const available = potentiallyAvailable(manual);
    function grounded(method: CurrentMethod): boolean {
      if (!manual && !method.idleSafe) return false;
      // Like run, check both recurring and first-batch requirements before scaling.
      for (const input of edgesForMethod(method).needs) {
        if (!available.has(input) && !hasSavedStarter(method, input)) return false;
      }
      return true;
    }

    if (!grounded(parent)) return;
    const { inputs } = steadyFlow(parent);
    for (const id in inputs) {
      // A later batch can scale even a sub-epsilon requirement into a deficit.
      if (!(inputs[id]! > 0) || !available.has(id)) continue;
      const anchors = anchorsFor(manual);
      const cyclic = anchors.cyclic(id);
      for (const source of sourcesForUnit(id, manual)) {
        const rate = source.outputs[id]! - (source.inputs[id] ?? 0);
        if (!(rate > 0) || !grounded(source)) continue;
        // acquire normalizes to one unit except for a sole shop. jointSupplies
        // can also use a smaller count that passes a different anchor check.
        if (cyclic && !(source.sourceKind === "shop" && byItem.get(id)?.length === 1) &&
          !anchors.allows(id, source, EMPTY.stock, 1 / rate, false)) {
          let joint = false;
          for (const other in inputs) {
            if (other !== id && inputs[other]! > 0 && (source.outputs[other] ?? 0) > (source.inputs[other] ?? 0)) {
              joint = true;
              break;
            }
          }
          if (!joint) continue;
        }
        yield source;
      }
    }
  }



  function hasAcyclicOpeningPrices(): boolean {
    if (openingAcyclic !== undefined) return openingAcyclic;
    if (!opening.size) return (openingAcyclic = true);
    // A cycle can make cached prices depend on which item was priced first.
    // Match all recursive price edges, including zero-quantity contents.
    const incoming = new Map<string, number>();
    for (const contents of opening.values()) {
      for (const id in contents) {
        if (opening.has(id)) incoming.set(id, (incoming.get(id) ?? 0) + 1);
      }
    }
    const queue: string[] = [];
    for (const id of opening.keys()) if (!incoming.has(id)) queue.push(id);
    for (let i = 0; i < queue.length; i++) {
      for (const id in opening.get(queue[i]!)!) {
        const count = incoming.get(id);
        if (count === undefined) continue;
        if (count === 1) queue.push(id);
        else incoming.set(id, count - 1);
      }
    }
    openingAcyclic = queue.length === opening.size;
    return openingAcyclic;
  }

  function price(id: string, visiting?: Set<string>): number {
    const known = cash.get(id);
    if (known !== undefined) return known;
    const direct = saleRate(snapshot, id);
    const contents = opening.get(id);
    if (!contents) {
      cash.set(id, direct);
      return direct;
    }
    if (visiting?.has(id)) return direct;
    const seen = visiting ?? new Set<string>();
    seen.add(id);
    let opened = 0;
    for (const item in contents) opened += contents[item]! * price(item, seen);
    seen.delete(id);
    const best = Math.max(direct, opened);
    if (!seen.size) cash.set(id, best);
    return best;
  }

  function saleValue(stock: Quantities, mode?: "recurring" | "direct"): number {
    let value = 0;
    for (const item in stock) {
      const quantity = stock[item]!;
      if (!(quantity > 0)) continue;
      if (mode === "direct" || (!mode && hasWoodcuttingSaleBonus(snapshot, item))) {
        value += directStackSaleGp(snapshot, item, quantity);
      } else {
        // Pooling sales across batches loses at most 0.5 GP per boosted log type per sale.
        // Even an integer mean cannot determine a finite stack's probability of odd parity.
        value += quantity * price(item);
      }
    }
    return value;
  }

  function cachedSaleValue(stock: Quantities, stats?: CurrentSupplyOptions["frontierStats"]): number {
    if (stats) stats.saleLookups++;
    let value = saleValues.get(stock);
    if (value !== undefined) return value;
    if (stats) stats.saleCacheMisses++;
    // Supply frontiers carry mean flows; reserved inputs and the upper hull use these same linear rates.
    value = saleValue(stock, "recurring");
    saleValues.set(stock, value);
    return value;
  }

  // Combat suppliers often return the same long, ordered loot tables with different
  // quantities. Resolve their shared items once per pair of layouts, not once per
  // pair of plans. Keep the original enumeration order for floating-point sales.
  function stockJoins() {
    const layouts = new Map<string, StockLayout>();
    const units = new WeakMap<Quantities, StockVector>();

    function vector(stock: Quantities): StockVector {
      const ids = Object.keys(stock);
      const key = JSON.stringify(ids);
      let layout = layouts.get(key);
      if (!layout) {
        // Array-index keys sort ahead of ordinary properties even when appended.
        // Use the ordinary sale pass for such a table.
        const prices = ids.some((id) => id === "__proto__" || Number.isInteger(Number(id)))
          ? [] : ids.map((id) => price(id));
        layout = { ids, positions: new Map(ids.map((id, i) => [id, i])), prices, joins: new WeakMap() };
        if (layouts.size >= 512) layouts.clear();
        layouts.set(key, layout);
      }
      return { layout, quantities: ids.map((id) => stock[id]!) };
    }

    return (outside: Quantities) => {
      const left = vector(outside);
      const a = left.layout;
      return (stock: Quantities, scale: number) => {
        let right = units.get(stock);
        if (!right) units.set(stock, right = vector(stock));
        const b = right.layout;
        if (a.prices.length !== a.ids.length || b.prices.length !== b.ids.length) {
          const result = { ...outside };
          addQuantities(result, stock, scale);
          return result;
        }
        let join = a.joins.get(b);
        if (!join) {
          const overlap = a.ids.map((id) => b.positions.get(id) ?? -1);
          const extra: number[] = [];
          for (let i = 0; i < b.ids.length; i++) if (!a.positions.has(b.ids[i]!)) extra.push(i);
          join = { overlap, extra };
          a.joins.set(b, join);
        }
        const result: Record<string, number> = {};
        let sale = 0;
        for (let i = 0; i < a.ids.length; i++) {
          const j = join.overlap[i]!;
          const q = j < 0 ? left.quantities[i]! : left.quantities[i]! + right.quantities[j]! * scale;
          if (j >= 0 && !(q > SUPPLY_EPSILON)) continue;
          result[a.ids[i]!] = q;
          if (q > 0) sale += q * a.prices[i]!;
        }
        for (const j of join.extra) {
          const q = right.quantities[j]! * scale;
          if (!(q > SUPPLY_EPSILON)) continue;
          result[b.ids[j]!] = q;
          sale += q * b.prices[j]!;
        }
        saleValues.set(result, sale);
        return result;
      };
    };
  }

  const shopSignatures = new WeakMap<CurrentSupplyPlan, string>();
  function shopSignature(plan: CurrentSupplyPlan): string {
    // Do not force a lazy step array for every rejected plan without a purchase.
    if (plan instanceof ScaledSupply ? !plan.hasShop : !stepsLink(plan)?.hasShop) return "[]";
    const cached = shopSignatures.get(plan);
    if (cached !== undefined) return cached;
    const counts = new Map<string, number>();
    for (const step of plan.steps) {
      if (step.method.sourceKind !== "shop" || step.method.hours > 0) continue;
      counts.set(step.method.id, (counts.get(step.method.id) ?? 0) + step.batches);
    }
    const signature = JSON.stringify([...counts].sort(([a], [b]) => a.localeCompare(b)));
    shopSignatures.set(plan, signature);
    return signature;
  }

  function winsOnValue(a: CurrentSupplyPlan, b: CurrentSupplyPlan, netA: number, netB: number, strict: boolean) {
    return netA + SUPPLY_EPSILON >= netB &&
      (strict || netA > netB + SUPPLY_EPSILON || compareSteps(a, b) <= 0);
  }

  function dominates(
    a: CurrentSupplyPlan,
    b: CurrentSupplyPlan,
    keep: ReadonlySet<string>,
    options: CurrentSupplyOptions,
  ): boolean {
    const stats = options.frontierStats;
    if (stats) {
      stats.comparisons++;
      if (options.economy) stats.economyComparisons++;
    }
    const timeA = options.economy ? a.batchHours : a.activeHours;
    const timeB = options.economy ? b.batchHours : b.activeHours;
    // Fractional pack accounting is not a proof that whole-purchase startup costs agree.
    if (options.economy && shopSignature(a) !== shopSignature(b)) return false;
    if ((!a.idleSafe && b.idleSafe) || timeA > timeB || (!options.economy && a.passiveHours > b.passiveHours) ||
      ((options.discrete || options.economy) && a.startingGp > b.startingGp)) {
      if (stats) stats.rejectBasic++;
      return false;
    }
    // Cash is an independent dominance requirement outside economy mode.
    // Keep the instrumented order, and only skip price evaluation when its cache is order-independent.
    if (!options.economy && !stats &&
      !(a.gp - a.gpCost >= b.gp - b.gpCost) && hasAcyclicOpeningPrices()) return false;
    let strict = timeA < timeB || (!options.economy && a.passiveHours < b.passiveHours) ||
      (a.idleSafe && !b.idleSafe) || ((options.discrete || options.economy) && a.startingGp < b.startingGp);
    const nonEconomyStats = stats && !options.economy ? stats : undefined;
    let strictWithoutStock = Boolean(nonEconomyStats && strict);
    let saleA = options.economy ? cachedSaleValue(a.stock, stats) : 0;
    let saleB = options.economy ? cachedSaleValue(b.stock, stats) : 0;
    for (const id of keep) {
      const qb = b.stock[id] ?? 0;
      if (!(qb > 0)) continue;
      if ((a.stock[id] ?? 0) + SUPPLY_EPSILON < qb) {
        if (stats) stats.rejectStock++;
        if (nonEconomyStats && a.gp - a.gpCost < b.gp - b.gpCost) {
          nonEconomyStats.cashRejectAfterBasic++;
          nonEconomyStats.cashRejectAlsoStock++;
        }
        return false;
      }
      if (options.economy) saleB -= qb * price(id);
    }
    for (const id of keep) {
      const qa = a.stock[id] ?? 0;
      if (!(qa > 0)) continue;
      if (qa > (b.stock[id] ?? 0) + SUPPLY_EPSILON) strict = true;
      if (options.economy) saleA -= qa * price(id);
    }
    const stockStrictChecks = nonEconomyStats ? keep.size : 0;
    if (nonEconomyStats) nonEconomyStats.stockStrictChecks += stockStrictChecks;
    if (options.goals) {
      for (const skillId of options.goals) {
        const xpA = a.xp[skillId] ?? 0;
        const xpB = b.xp[skillId] ?? 0;
        if (xpA + SUPPLY_EPSILON < xpB) {
          if (stats) stats.rejectXp++;
          if (nonEconomyStats) {
            nonEconomyStats.avoidableStockStrictChecks += stockStrictChecks;
            if (a.gp - a.gpCost < b.gp - b.gpCost) {
              nonEconomyStats.cashRejectAfterBasic++;
              nonEconomyStats.cashRejectAlsoXp++;
            }
          }
          return false;
        }
        if (xpA > xpB + SUPPLY_EPSILON) {
          strict = true;
          if (nonEconomyStats) strictWithoutStock = true;
        }
      }
    }
    // Reserved stock is not cash until the parent chain has met its demand.
    let passed: boolean;
    if (options.economy) {
      const netA = a.gp - a.gpCost + saleA;
      const netB = b.gp - b.gpCost + saleB;
      passed = winsOnValue(a, b, netA, netB, strict ?? false);
    } else {
      saleA = cachedSaleValue(a.stock, stats);
      saleB = cachedSaleValue(b.stock, stats);
      const cashA = a.gp - a.gpCost;
      const cashB = b.gp - b.gpCost;
      passed = cashA >= cashB && saleA >= saleB &&
        (strict || cashA > cashB || saleA > saleB || compareSteps(a, b) <= 0);
      if (nonEconomyStats) {
        if (cashA < cashB) {
          nonEconomyStats.cashRejectAfterBasic++;
          nonEconomyStats.cashRejectWithSale++;
        }
        if (a.stock === b.stock) nonEconomyStats.sameStockSalePairs++;
        if (!(cashA >= cashB && saleA >= saleB) || strictWithoutStock ||
          cashA > cashB || saleA > saleB) {
          nonEconomyStats.avoidableStockStrictChecks += stockStrictChecks;
        }
      }
    }
    if (stats) {
      if (passed) stats.passes++;
      else stats.rejectValue++;
    }
    return passed;
  }

  // Each frontier has one fixed set of reserved items (for residuals, one missing-item
  // key). Project just those quantities once instead of probing entire loot tables
  // for every pair. The result stays in insertion order; only this secondary
  // index is ordered by time, with stable ties for the hull's time sort.
  function indexEconomyFrontier(
    plans: CurrentSupplyPlan[], reserve: ReadonlySet<string>, ranked: boolean,
  ): EconomyFrontierIndex {
    const ids = [...reserve];
    const prices = ranked ? ids.map((id) => price(id)) : [];
    interface Entry { plan: CurrentSupplyPlan; stock: number[]; net: number }
    function project(plan: CurrentSupplyPlan): Entry {
      const stock = ids.map((id) => plan.stock[id] ?? 0);
      let sale = 0;
      if (ranked) {
        // Preserve the exact subtraction order of dominates, including the
        // final cash addition. The hull separately values the full basket.
        sale = cachedSaleValue(plan.stock);
        for (let i = 0; i < stock.length; i++) if (stock[i]! > 0) sale -= stock[i]! * prices[i]!;
      }
      return { plan, stock, net: plan.gp - plan.gpCost + sale };
    }
    interface Block { entries: Entry[]; min: number; max: number }
    const groups = new Map<string, Block[]>();
    function bounds(entries: Entry[]): Block {
      let min = Infinity;
      let max = -Infinity;
      for (const { stock } of entries) {
        min = Math.min(min, stock[0] ?? 0);
        max = Math.max(max, stock[0] ?? 0);
      }
      return { entries, min, max };
    }
    function record(entry: Entry) {
      const plan = entry.plan;
      const key = shopSignature(plan);
      let group = groups.get(key);
      if (!group) groups.set(key, group = []);
      if (!group.length) {
        group.push(bounds([entry]));
        return;
      }
      // Insert after every equal-time entry, including ties across a split.
      let lo = 0;
      let hi = group.length;
      while (lo + 1 < hi) {
        const mid = (lo + hi) >>> 1;
        if (group[mid]!.entries[0]!.plan.batchHours <= plan.batchHours) lo = mid;
        else hi = mid;
      }
      const block = group[lo]!;
      const entries = block.entries;
      let pos = entries.length;
      while (pos > 0 && entries[pos - 1]!.plan.batchHours > plan.batchHours) pos--;
      entries.splice(pos, 0, entry);
      if (entries.length > 64) {
        const right = entries.splice(32);
        group.splice(lo, 1, bounds(entries), bounds(right));
      } else {
        block.min = Math.min(block.min, entry.stock[0] ?? 0);
        block.max = Math.max(block.max, entry.stock[0] ?? 0);
      }
    }
    for (const plan of plans) record(project(plan));

    let pending: Entry;
    let pivot = 0;
    const peers: CurrentSupplyPlan[] = [];
    const dominated: CurrentSupplyPlan[] = [];
    return {
      ranked, dominated,
      select(path: CurrentSupplyPlan) {
        peers.length = dominated.length = 0;
        pending = project(path);
        const group = groups.get(shopSignature(path));
        if (!group) return peers;
        const quantities = pending.stock;
        const q = quantities[0] ?? 0;
        // Reuse the last decisive secondary item for this scan. Learn the next
        // one below without changing the projection or sale subtraction order.
        const other = pivot;
        const q2 = quantities[other] ?? 0;
        for (const { entries, min, max } of group) {
          // A strictly faster block with too little of one required item
          // cannot dominate, be dominated, or share this path's hull.
          // Check subtraction separately: epsilon addition may round differently.
          if ((q > 0 && max + SUPPLY_EPSILON < q && q - max > SUPPLY_EPSILON &&
              entries[entries.length - 1]!.plan.batchHours < path.batchHours) ||
            (min > 0 && q + SUPPLY_EPSILON < min && min - q > SUPPLY_EPSILON &&
              entries[0]!.plan.batchHours > path.batchHours)) continue;
          for (const { plan, stock, net } of entries) {
            if (plan.batchHours < path.batchHours) {
              if (q > 0 && stock[0]! + SUPPLY_EPSILON < q && q - stock[0]! > SUPPLY_EPSILON) continue;
              if (q2 > 0 && stock[other]! + SUPPLY_EPSILON < q2 && q2 - stock[other]! > SUPPLY_EPSILON) continue;
            } else if (plan.batchHours > path.batchHours) {
              if (stock[0]! > 0 && q + SUPPLY_EPSILON < stock[0]! && stock[0]! - q > SUPPLY_EPSILON) continue;
              if (stock[other]! > 0 && q2 + SUPPLY_EPSILON < stock[other]! && stock[other]! - q2 > SUPPLY_EPSILON) continue;
            }
            let earlier = !(plan.batchHours > path.batchHours);
            let later = !(path.batchHours > plan.batchHours);
            let same = true;
            for (let i = 0; i < ids.length; i++) {
              const a = stock[i]!;
              const b = quantities[i]!;
              if (b > 0 && a + SUPPLY_EPSILON < b) earlier = false;
              if (a > 0 && b + SUPPLY_EPSILON < a) later = false;
              if (Math.abs(a - b) > SUPPLY_EPSILON) same = false;
              if (!earlier && !later && !same) {
                if (i > 0) pivot = i;
                break;
              }
            }
            if (!earlier && !later && !same) continue;
            if (!ranked) {
              peers.push(plan);
              continue;
            }
            // A failed reverse comparison means a strict time or stock
            // advantage. Use the two directional epsilon tests above, not
            // `same`: the hull uses subtraction, which can round differently.
            const equalCosts = plan.startingGp === path.startingGp && plan.idleSafe === path.idleSafe;
            if (earlier && (plan.idleSafe || !path.idleSafe) && plan.startingGp <= path.startingGp &&
              winsOnValue(plan, path, net, pending.net, !later || !equalCosts)) return undefined;
            // Do not evict anything until the path survives every incumbent.
            if (later && (path.idleSafe || !plan.idleSafe) && path.startingGp <= plan.startingGp &&
              winsOnValue(path, plan, pending.net, net, !earlier || !equalCosts)) dominated.push(plan);
            else if (same && equalCosts) peers.push(plan);
          }
        }
        return peers;
      },
      append() {
        plans.push(pending.plan);
        record(pending);
      },
      remove(plan: CurrentSupplyPlan) {
        plans.splice(plans.indexOf(plan), 1);
        const group = groups.get(shopSignature(plan))!;
        for (let i = 0; i < group.length; i++) {
          const { entries } = group[i]!;
          const pos = entries.findIndex((entry) => entry.plan === plan);
          if (pos < 0) continue;
          entries.splice(pos, 1);
          if (!entries.length) group.splice(i, 1);
          else group[i] = bounds(entries);
          break;
        }
      },
    };
  }

  function insertPlan(
    plans: CurrentSupplyPlan[],
    path: CurrentSupplyPlan,
    reserve: ReadonlySet<string>,
    options: CurrentSupplyOptions,
    index?: EconomyFrontierIndex,
  ): boolean {
    const stats = options.frontierStats;
    if (stats) {
      const size = plans.length;
      stats.candidateCount++;
      stats.sizeSum += size;
      stats.sizeMax = Math.max(stats.sizeMax, size);
      if (size < 32) stats.size0To31++;
      else if (size < 256) stats.size32To255++;
      else if (size < 2048) stats.size256To2047++;
      else stats.size2048Plus++;
    }
    const frontier = index ? index.select(path) : plans;
    if (!frontier) return false;
    if (index?.ranked) {
      for (const old of index.dominated) index.remove(old);
    } else {
      if (frontier.some((old) => dominates(old, path, reserve, options))) {
        if (stats) stats.candidateRejectDominated++;
        return false;
      }
      for (let i = frontier.length - 1; i >= 0; i--) {
        if (dominates(path, frontier[i]!, reserve, options)) {
          index?.remove(frontier[i]!);
          frontier.splice(i, 1);
        }
      }
    }
    index?.append();
    frontier.push(path);
    if (!options.economy || frontier.length < 3) return true;

    // Only upper-hull points can maximize the final rate when the same later activity
    // and reserved stock are added. This avoids a Cartesian product of equivalent
    // suppliers without putting a fixed limit on the time/GP trade-off search.
    const group = (candidate: CurrentSupplyPlan) => {
      if (candidate.idleSafe !== path.idleSafe || candidate.startingGp !== path.startingGp ||
          shopSignature(candidate) !== shopSignature(path)) return false;
      for (const id of reserve) {
        if (Math.abs((candidate.stock[id] ?? 0) - (path.stock[id] ?? 0)) > SUPPLY_EPSILON) return false;
      }
      return true;
    };
    const same = index?.ranked ? frontier : frontier.filter(group);
    if (same.length < 3) return true;
    same.sort((a, b) => a.batchHours - b.batchHours);
    const hull: CurrentSupplyPlan[] = [];
    const discarded = new Set<CurrentSupplyPlan>();
    for (const next of same) {
      const netNext = next.gp - next.gpCost + cachedSaleValue(next.stock);
      while (hull.length >= 2) {
        const a = hull[hull.length - 2]!;
        const b = hull[hull.length - 1]!;
        const netA = a.gp - a.gpCost + cachedSaleValue(a.stock);
        const netB = b.gp - b.gpCost + cachedSaleValue(b.stock);
        const newer = (netNext - netB) * (b.batchHours - a.batchHours);
        const older = (netB - netA) * (next.batchHours - b.batchHours);
        if (!(newer > older)) break;
        discarded.add(hull.pop()!);
      }
      hull.push(next);
    }
    if (!discarded.size) return true;
    for (let i = frontier.length - 1; i >= 0; i--) {
      if (discarded.has(frontier[i]!)) {
        index?.remove(frontier[i]!);
        frontier.splice(i, 1);
      }
    }
    const kept = !discarded.has(path);
    if (stats && !kept) stats.candidateRejectHull++;
    return kept;
  }

  function* solve(method: CurrentMethod, options: CurrentSupplyOptions = {}): CurrentSupplySearch {
    const batches = options.batches ?? 1;
    if (!(batches > 0) || !Number.isFinite(batches) || (!method.idleSafe && !options.manual)) return [];
    const mode = options.manual ? "manual" : "safe";
    const cacheable = !options.stock && !options.reserve && !options.goals && !options.discrete && !options.economy && batches === 1;
    const hit = cacheable ? recurring.get(method)?.[mode] : undefined;
    if (hit) return hit;
     const recurringSearch = !options.stock && !options.discrete;
     const anchorEconomy = recurringSearch && options.economy && !options.goals && !options.reserve;
     const manual = Boolean(options.manual);
    const available = potentiallyAvailable(manual, options.stock);
    const starterStock = options.stock ?? EMPTY.stock;
    const discrete = Boolean(options.discrete);
    const dependenciesFor = (id: string) => supplierDependencies(id, manual, available, options.stock, discrete);
    const activeItems = new Set<string>();
    const exactSupplies: SupplyMemo = { entries: new Map(), size: 0 };
    const unitBudget = Math.max(4096, indexed.size * 160);
    const required = new Set(options.reserve);
    let wide: WeakMap<CurrentSupplyPlan[], EconomyFrontierIndex> | undefined;
    let joins: StockJoinFactory | undefined;
    let joinPrices = saleValues;

    function keepPlan(plans: CurrentSupplyPlan[], path: CurrentSupplyPlan, reserve: ReadonlySet<string>) {
      let index = wide?.get(plans);
      // A cyclic chest price can depend on which plan is priced first. Do not
      // skip even a losing comparison there. Small frontiers need no index.
      if (!index && options.economy && plans.length >= WIDE_FRONTIER && hasAcyclicOpeningPrices()) {
        index = indexEconomyFrontier(plans, reserve, !options.goals && !options.frontierStats);
        (wide ??= new WeakMap()).set(plans, index);
      }
      return insertPlan(plans, path, reserve, options, index);
    }

    let start = EMPTY;
    const carriedOutsideSearch: Record<string, number> = {};
    if (options.stock) {
      const needed = new Set(Object.keys(method.inputs));
      if (options.discrete) for (const id of Object.keys(method.firstBatchInputs ?? {})) needed.add(id);
      const reachableInputs = new Set<string>();
      for (const id of needed) {
        for (const input of dependenciesFor(id).needs) reachableInputs.add(input);
      }
      const stock: Record<string, number> = {};
      for (const id in options.stock) {
        (reachableInputs.has(id) ? stock : carriedOutsideSearch)[id] = options.stock[id]!;
      }
      start = { ...EMPTY, stock };
    }

    function* run(
      target: CurrentMethod, count: number, from: CurrentSupplyPlan, keep: ReadonlySet<string>,
      anchoredProduct?: string,
    ): Generator<void, CurrentSupplyPlan[]> {
      if (!target.idleSafe && !options.manual) return [];
      const flow = steadyFlow(target);
      if (!options.discrete) {
        for (const id in target.inputs) {
          if (target.inputs[id]! > SUPPLY_EPSILON && !available.has(id) && !hasSavedStarter(target, id)) return [];
        }
        for (const id in target.firstBatchInputs) {
          if (target.firstBatchInputs![id]! > SUPPLY_EPSILON && !available.has(id) && !hasSavedStarter(target, id)) return [];
        }
      }
      let stocked = true;
      const requirements = options.discrete ? target.inputs : flow.inputs;
      for (const id in requirements) {
        const demand = options.discrete ? batchInputRequired(target, id, count) : requirements[id]! * count;
        if (demand <= (from.stock[id] ?? 0) + SUPPLY_EPSILON) continue;
        if (activeItems.has(id) || !available.has(id)) return [];
        stocked = false;
      }
      if (stocked && options.discrete) for (const id in target.firstBatchInputs) {
        if ((from.stock[id] ?? 0) + SUPPLY_EPSILON < target.firstBatchInputs![id]!) stocked = false;
      }
      yield;
      let states = [from];
      if (!stocked) {
        const demand: Record<string, number> = {};
        for (const id in requirements) {
          demand[id] = options.discrete ? batchInputRequired(target, id, count) : requirements[id]! * count;
        }
        if (options.discrete) for (const id in target.firstBatchInputs) {
          if (!(id in demand)) demand[id] = target.firstBatchInputs![id]!;
        }
        // Only a root demand starts with no stock, no active ancestors and
        // no reserved outputs. Preserve key order: supplier traversal uses it.
        const basketKey = anchorEconomy && target === method && from === EMPTY && !activeItems.size &&
          hasAcyclicOpeningPrices() ? JSON.stringify([mode, demand]) : undefined;
        const prepared = basketKey && baskets.entries.get(basketKey);
        if (prepared) {
          states = prepared.plans.slice();
        } else {
          states = yield* prepare(demand, from, keep, anchoredProduct);
          if (basketKey && states.length) {
            rememberSupplyPlans(baskets, basketKey, states, Math.max(4096, indexed.size * 16));
            // The final action below replaces elements, never the input plans.
            if (baskets.entries.has(basketKey)) states = states.slice();
          }
        }
      }
      for (let i = 0; i < states.length; i++) {
        const state = states[i]!;
        const stock = { ...state.stock };
        addQuantities(stock, flow.inputs, -count);
        addQuantities(stock, flow.outputs, count);
        const active = target.lane === "active" ? target.hours : (target.activityHours ?? 0);
        const xp = { ...state.xp };
        if (!target.xpTransitionBlocker) addQuantities(xp, target.xp, count);
        states[i] = withSteps({
          activeHours: state.activeHours + active * count,
          passiveHours: state.passiveHours + (target.lane === "passive" ? target.hours * count : 0),
          batchHours: state.batchHours + target.hours * count,
          gp: state.gp + target.gp * count,
          gpCost: state.gpCost + target.gpCost * count,
          startingGp: Math.max(
            state.startingGp,
            state.gpCost - state.gp + batchCashRequired(target, count),
          ),
          stock,
          xp,
          idleSafe: state.idleSafe && target.idleSafe,
        }, appendSteps(stepsLink(state), [{ method: target, batches: count }]));
      }
      return states;
    }

    // A supplier can consume a previously filled ingredient thousands of times.
    // Keep the suspended sibling loops here rather than in a chain of yield* calls.
    type ResidualSearch = Generator<void | CurrentSupplyPlan, CurrentSupplyPlan[], CurrentSupplyPlan[]>;

    function* prepare(
      demand: Quantities,
      from: CurrentSupplyPlan,
      keep: ReadonlySet<string>,
      anchoredProduct?: string,
    ): Generator<void, CurrentSupplyPlan[]> {
      const seen = new Map<string, CurrentSupplyPlan[]>();
      const onPath = new Map<string, CurrentSupplyPlan[]>();
      const parents: ResidualSearch[] = [];
      let frame = prepareResidual(demand, from, keep, seen, onPath, anchoredProduct);
      let step = frame.next();
      for (;;) {
        if (step.done) {
          const parent = parents.pop();
          if (!parent) return step.value;
          frame = parent;
          step = frame.next(step.value);
        } else if (step.value) {
          parents.push(frame);
          frame = prepareResidual(demand, step.value, keep, seen, onPath, anchoredProduct);
          step = frame.next();
        } else {
          // Only run's cooperative work signals escape the residual traversal.
          yield;
          step = frame.next();
        }
      }
    }

    function* prepareResidual(
      demand: Quantities,
      from: CurrentSupplyPlan,
      keep: ReadonlySet<string>,
      seen: Map<string, CurrentSupplyPlan[]>,
      onPath: Map<string, CurrentSupplyPlan[]>,
      anchoredProduct?: string,
    ): ResidualSearch {
      const missing = Object.keys(demand).filter((id) => demand[id]! > (from.stock[id] ?? 0) + SUPPLY_EPSILON);
      const first = missing[0];
      if (!first) return [from];

      const anchors = anchorsFor(manual);
      // For this residual demand, a filled obligation no later supplier can consume
      // costs every path the same quantity. Its surplus is cash, not a frontier dimension.
      const direct = new Set([...keep, ...(anchorEconomy ? missing : Object.keys(demand))]);
      const useful = new Set(direct);
      for (const id of missing) {
        if (activeItems.has(id) || !available.has(id) ||
          (anchoredProduct && !anchors.canPrepare(anchoredProduct, id))) return [];
        for (const input of dependenciesFor(id).needs) {
          if (anchorEconomy && input in demand) direct.add(input);
          if (direct.has(input) || !anchors.cyclic(input)) useful.add(input);
        }
      }
      // A later supplier can legitimately use some already banked ingredients. Retry the
      // obligations against the resulting ledger, but stop revisiting a worse stock state.
      const progress = missing.join("|");
      const old = onPath.get(progress) ?? [];
      if (old.some((previous) => {
        for (const id in from.stock) {
          if (useful.has(id) && (previous.stock[id] ?? 0) + SUPPLY_EPSILON < from.stock[id]!) return false;
        }
        return true;
      })) return [];
      const frontier = seen.get(progress);
      if (frontier) {
        if (!keepPlan(frontier, from, useful)) return [];
      } else seen.set(progress, [from]);
      if (!old.length) onPath.set(progress, old);
      old.push(from);

      const solutions: CurrentSupplyPlan[] = [];
      const firstItem = new Set([first]);
      const firstNeeds = dependenciesFor(first).needs;
      for (const id of missing) {
        // Independently supplied items commute; only branch over another first action when
        // its supply work can help or consume another pending ingredient.
        if (id !== first) {
          // Do not weave several mutually dependent obligations through both sibling orders.
          // Joint outputs and the named first obligation still compare every grounded source.
          if (anchors.nested(id, firstItem)) continue;
          const deps = dependenciesFor(id);
          if (!deps.needs.has(first) && !deps.yields.has(first)) continue;
          let sharedCycle = false;
          for (const input of deps.needs) {
            if (firstNeeds.has(input) && anchors.cyclic(input)) {
              sharedCycle = true;
              break;
            }
          }
          if (sharedCycle) continue;
        }
        const preserve = missing.length === 1 ? direct : new Set(direct);
        for (const other of missing) {
          if (other !== id) {
            // Keep direct joint outputs and acyclic prerequisites. A cyclic
            // intermediate is supplied independently when it is requested.
            for (const input of dependenciesFor(other).needs) if (!anchors.cyclic(input)) preserve.add(input);
          }
        }
        const paths = yield* acquire(id, demand[id]!, from, preserve);
        // A supplier may have consumed a previously filled ingredient. Only
        // a fully funded basket can go straight to dominance testing, before
        // expanding the residual frame or realizing its deferred XP and steps.
        nextPath: for (const path of paths) {
          for (const item in demand) {
            if (demand[item]! > (path.stock[item] ?? 0) + SUPPLY_EPSILON) {
              const prepared = yield path;
              for (const full of prepared) keepPlan(solutions, full, keep);
              continue nextPath;
            }
          }
          keepPlan(solutions, path, keep);
        }
        if (missing.length > 1) for (const path of yield* jointSupplies(id, demand, missing, from, preserve)) {
          const prepared = yield path;
          for (const full of prepared) keepPlan(solutions, full, keep);
        }
      }
      old.pop();
      if (!old.length) onPath.delete(progress);
      return solutions;
    }

    function* jointSupplies(
      id: string,
      demand: Quantities,
      missing: readonly string[],
      from: CurrentSupplyPlan,
      keep: ReadonlySet<string>,
    ): CurrentSupplySearch {
      const paths: CurrentSupplyPlan[] = [];
      const anchors = anchorsFor(manual);
      const cyclic = anchors.cyclic(id);
      activeItems.add(id);
      for (const producer of options.economy && recurringSearch ? sourcesForUnit(id, manual) : byItem.get(id) ?? NONE) {
        const output = producer.outputs[id]! - (producer.inputs[id] ?? 0);
        if (!(output > 0)) continue;
        const full = (demand[id]! - (from.stock[id] ?? 0)) / output;
        const counts = new Set<number>();
        for (const other of missing) {
          if (other === id) continue;
          const joint = (producer.outputs[other] ?? 0) - (producer.inputs[other] ?? 0);
          if (!(joint > 0)) continue;
          const ratio = (demand[other]! - (from.stock[other] ?? 0)) / joint;
          const batches = options.discrete ? Math.ceil(ratio - SUPPLY_EPSILON) : ratio;
          if (batches > 0 && batches < full - SUPPLY_EPSILON) counts.add(batches);
        }
        for (const count of counts) {
          if (cyclic && !(discrete && stockCanRun(producer, starterStock, count) && stockCanRun(producer, from.stock, count)) &&
            !anchors.allows(id, producer, EMPTY.stock, count, discrete)) continue;
          for (const path of yield* run(producer, count, from, keep, cyclic ? id : undefined)) {
            keepPlan(paths, path, keep);
          }
        }
      }
      activeItems.delete(id);
      return paths;
    }

    function* acquire(
      id: string, amount: number, from: CurrentSupplyPlan, keep: ReadonlySet<string>,
    ): Generator<void, CurrentSupplyPlan[]> {
      const short = amount - (from.stock[id] ?? 0);
      if (short <= SUPPLY_EPSILON) return [from];
      if (activeItems.has(id) || !available.has(id)) return [];
      const producers = byItem.get(id);
      if (producers?.length === 1 && producers[0]!.sourceKind === "shop") {
        return yield* searchSuppliers(id, amount, short, from, keep);
      }
      const dependencies = dependenciesFor(id);
      const scaleUnit = recurringSearch && !options.goals;
      const anchors = anchorsFor(manual);
      const detached = scaleUnit && options.economy && anchors.cyclic(id);
      const inside: Record<string, number> = {};
      const outside: Record<string, number> = {};
      for (const item in from.stock) {
        const participates = dependencies.needs.has(item) && (!scaleUnit || item !== id);
        (participates ? inside : outside)[item] = from.stock[item]!;
      }
      const stockIds = Object.keys(inside).sort();
      const unitSize = scaleUnit ? short : amount;
      const retained = [...keep].filter((item) => (detached
        ? dependencies.directYields.has(item) || (dependencies.yields.has(item) && !anchors.cyclic(item))
        : dependencies.yields.has(item)) || item in inside).sort();
      const context = [id, retained];
      // Direct requests have no active cycle exclusions. Keep the exact key:
      // sibling obligations can still reserve different outputs.
      const shared = anchorEconomy && !activeItems.size && !stockIds.length &&
        (inputConsumers.get(id) ?? 0) > 1 && hasAcyclicOpeningPrices();
      const cache = shared ? sharedUnits : scaleUnit ? units : exactSupplies;
      const key = scaleUnit
        ? JSON.stringify([mode, Boolean(options.economy), stockIds.map((item) => [item, inside[item]! / unitSize]), ...context])
        : JSON.stringify([amount, stockIds.map((item) => [item, inside[item]]), ...context]);
      let cached = cache.entries.get(key)?.plans;
      if (!cached) {
        if (scaleUnit) for (const item of stockIds) inside[item]! /= unitSize;
        const seed = stockIds.length ? { ...EMPTY, stock: inside } : EMPTY;
        cached = yield* searchSuppliers(id, scaleUnit ? 1 : amount, scaleUnit ? 1 : short, seed, new Set(retained));
        if (!scaleUnit || cached.length) {
          const capacity = shared ? unitBudget / 2 :
            scaleUnit ? unitBudget - sharedUnits.size : Math.max(4096, indexed.size * 32);
          rememberSupplyPlans(cache, key, cached, capacity);
          if (shared) trimSupplyMemo(units, unitBudget - sharedUnits.size);
        }
      }
      const scale = scaleUnit ? unitSize : 1;
      if (scale === 1 && from === EMPTY) return [...cached];
      // Only pre-price a merge when pricing cannot depend on traversal order.
      // Leave the diagnostic path's lazy sale-cache observations unchanged.
      if (joinPrices !== saleValues) {
        joins = undefined;
        joinPrices = saleValues;
      }
      const merge = anchorEconomy && !options.frontierStats && cached.length > 1 && hasAcyclicOpeningPrices()
        ? (joins ??= stockJoins())(outside) : undefined;
      const defer = options.economy && !options.goals && !options.frontierStats && hasAcyclicOpeningPrices();
      return cached.map((unit) => {
        const stock = merge ? merge(unit.stock, scale) : { ...outside };
        if (!merge) addQuantities(stock, unit.stock, scale);
        if (defer) return new ScaledSupply(from, unit, scale, stock);
        const xp = { ...from.xp };
        addQuantities(xp, unit.xp, scale);
        return withSteps({
          activeHours: from.activeHours + unit.activeHours * scale,
          passiveHours: from.passiveHours + unit.passiveHours * scale,
          batchHours: from.batchHours + unit.batchHours * scale,
          gp: from.gp + unit.gp * scale,
          gpCost: from.gpCost + unit.gpCost * scale,
          startingGp: Math.max(from.startingGp, from.gpCost - from.gp + unit.startingGp * scale),
          stock,
          xp,
          idleSafe: from.idleSafe && unit.idleSafe,
        }, appendSteps(stepsLink(from), scale === 1 ? unit.steps : unit.steps.map(
          ({ method, batches }) => ({ method, batches: batches * scale }),
        )));
      });
    }

    function* searchSuppliers(
      id: string,
      amount: number,
      short: number,
      from: CurrentSupplyPlan,
      keep: ReadonlySet<string>,
    ): Generator<void, CurrentSupplyPlan[]> {
      const anchors = anchorsFor(manual);
      const cyclic = anchors.cyclic(id);
      activeItems.add(id);
      const frontier: CurrentSupplyPlan[] = [];
      for (const source of options.economy && recurringSearch ? sourcesForUnit(id, manual) : byItem.get(id) ?? NONE) {
        const rate = source.outputs[id]! - (source.inputs[id] ?? 0);
        if (!(rate > 0)) continue;
        const scaled = short / rate;
        const count = options.discrete ? Math.ceil(scaled - SUPPLY_EPSILON) : scaled;
        if (!Number.isFinite(count) || !(count > 0)) continue;
        if (cyclic && !(discrete && stockCanRun(source, starterStock, count) && stockCanRun(source, from.stock, count)) &&
          !anchors.allows(id, source, EMPTY.stock, count, discrete)) continue;
        for (const path of yield* run(source, count, from, keep, cyclic ? id : undefined)) {
          if ((path.stock[id] ?? 0) + SUPPLY_EPSILON >= amount) keepPlan(frontier, path, keep);
        }
      }
      activeItems.delete(id);
      return frontier;
    }

    const result = yield* run(method, batches, start, required);
    if (Object.keys(carriedOutsideSearch).length) {
      for (let i = 0; i < result.length; i++) {
        const state = result[i]!;
        const stock = { ...carriedOutsideSearch };
        addQuantities(stock, state.stock, 1);
        result[i] = { ...state, stock };
      }
    }
    if (recurringSearch) for (let i = 0; i < result.length; i++) {
      const path = result[i]!;
      let spent = 0;
      let startingGp = 0;
      for (const { method: step, batches: count } of path.steps) {
        startingGp = Math.max(startingGp, spent + batchCashRequired(step, count));
        spent += (step.gpCost - step.gp) * count;
      }
      if (path.startingGp !== startingGp) result[i] = { ...path, startingGp };
    }
    // An unsuccessful branch may become feasible from another root or with stock. Only memoize a
    // successful top-level recurring search, after all branches have been considered.
    if (recurringSearch && cacheable && result.length) {
      const paths = recurring.get(method) ?? {};
      paths[mode] = result;
      recurring.set(method, paths);
    }
    return result;
  }

  function recordInput(id: string): void {
    inputConsumers.set(id, (inputConsumers.get(id) ?? 0) + 1);
  }

  return {
    methods: {
      candidates,
      forSkill: (id) => bySkill.get(id) ?? NONE,
      producing: (id) => byItem.get(id) ?? NONE,
      gpSuppliers,
      solve,
      saleValue,
      hasAcyclicOpeningPrices,
    },
    add(method, prepared) {
      if (indexed.has(method.id) || (!prepared && !validMethod(method))) return;
      for (const id of method.leadSkillIds) if (!isBaseId(id) || !snapshot.skills[id]?.unlocked) return;
      for (const id in method.minimumLevels) if ((snapshot.skills[id]?.level ?? 0) < method.minimumLevels[id]!) return;
      indexed.set(method.id, method);
      if (prepared) {
        for (const id of prepared.inputs) recordInput(id);
      } else {
        for (const id in method.inputs) if (method.inputs[id]! > SUPPLY_EPSILON) recordInput(id);
        for (const id in method.firstBatchInputs) {
          if (method.firstBatchInputs![id]! > SUPPLY_EPSILON && !((method.inputs[id] ?? 0) > SUPPLY_EPSILON)) recordInput(id);
        }
      }
      if (repeatable.size) {
        repeatable.clear();
        recurring.clear();
        units.entries.clear();
        units.size = 0;
        sharedUnits.entries.clear();
        sharedUnits.size = 0;
        baskets.entries.clear();
        baskets.size = 0;
        seeded = new WeakMap();
        seedClosures.clear();
        supplierNodes = new WeakMap();
        supplyGraph = new WeakMap();
        supplyAnchors.clear();
        economySources.clear();
      }
      if (method.sourceKind === "chest" && method.sourceId) {
        if (cash.size) {
          cash.clear();
          saleValues = new WeakMap();
        }
        opening.set(method.sourceId, method.outputs);
        openingAcyclic = undefined;
      }
      if (method.hours > 0) {
        candidates.push(method);
        for (const id of method.leadSkillIds) indexBy(bySkill, id, method);
        for (const id in method.xp) {
          if (method.xp[id]! > 0 && !method.leadSkillIds.includes(id)) indexBy(bySkill, id, method);
        }
      }
      if (!method.progressionBlocker) {
        if (prepared) {
          for (const id of prepared.outputs) indexBy(byItem, id, method);
        } else {
          for (const id in method.outputs) if (method.outputs[id]! > 0) indexBy(byItem, id, method);
        }
      }
    },
  };
}

/** Build the same index from pre-evaluated methods without resampling rates. */
export function indexCurrentMethods(
  snapshot: CompletionSnapshot,
  candidates: Iterable<CurrentMethod>,
  options?: { includeTransformations?: boolean }
): CurrentMethods {
  const { methods, add } = createIndex(snapshot);
  for (const method of candidates) add(method);
  if (options?.includeTransformations !== false) for (const method of transformations(snapshot)) add(method);
  return methods;
}

export interface CurrentMethodChanges {
  previous: CurrentMethods;
  /** Skills whose mechanical rates or availability changed; include externally affected skills. */
  skills: ReadonlySet<string>;
  /** Combat setup and eligibility share a loadout; "omit" is only for strict progression with combat XP goals complete. */
  combat: boolean | "omit";
  /** Caller guarantees item, shop and dungeon tables are immutable across this refresh and its predecessor. */
  immutableCatalog?: true;
  /** Cumulative effects of acquired upgrades, beyond saved live modifiers. */
  mods?: SimModifiers;
}

export function createCurrentMethodsJob(
  snapshot: CompletionSnapshot,
  config: EstimatorConfig,
  changes?: CurrentMethodChanges,
): CurrentMethodsJob {
  const { methods, add } = createIndex(snapshot);
  // Only reuse prepared edges from a completed job. Recheck ID conflicts:
  // the new candidate prefix may differ.
  let preparedEdge: PreparedTransformation | undefined;
  const sources = (function* () {
    const previous = changes?.immutableCatalog && completedTransformations.get(changes.previous);
    if (changes) {
      for (const old of changes.previous.candidates) {
        const combat = old.id.startsWith("combat:");
        if (combat ? !changes.combat : !old.leadSkillIds.some((id) => changes.skills.has(id))) yield old;
      }
    }
    if (!changes || changes.skills.size) {
      for (const method of currentSkillMethods(snapshot, config, changes?.skills, changes?.mods)) {
        yield withCurrentSkillingPotionUpkeep(snapshot, method, changes?.mods);
      }
      for (const method of currentGpActivities(snapshot, config, changes?.skills, changes?.mods)) {
        yield withCurrentSkillingPotionUpkeep(snapshot, method, changes?.mods);
      }
    }
    if (!changes || changes.combat === true) {
      yield* currentCombatMethods(snapshot, config, changes?.mods);
    }
    if (previous && sameTransformationGates(previous, snapshot)) {
      for (const prepared of previous.methods) {
        preparedEdge = prepared;
        yield prepared?.method;
      }
      completedTransformations.set(methods, previous);
      return;
    }
    const levels = new Map<string, number>();
    for (const id in snapshot.skills) {
      const skill = snapshot.skills[id]!;
      if (skill.unlocked) levels.set(id, skill.level);
    }
    const edges: TransformationCache["methods"] = [];
    for (const method of transformations(snapshot)) {
      // Retain the source's position even if the catalog supplied malformed costs.
      const prepared = validMethod(method) ? {
        method,
        inputs: Object.keys(method.inputs).filter((id) => method.inputs[id]! > SUPPLY_EPSILON),
        outputs: Object.keys(method.outputs).filter((id) => method.outputs[id]! > 0),
      } : undefined;
      edges.push(prepared);
      preparedEdge = prepared;
      yield prepared?.method;
    }
    completedTransformations.set(methods, {
      items: snapshot.items, shops: snapshot.shopCatalog, dungeons: snapshot.dungeons,
      tasks: snapshot.townshipTasksCompleted, buildings: snapshot.townshipBuildingCount, levels, methods: edges,
    });
  })();
  let done = false;
  return {
    methods,
    stepBatch(budgetMs) {
      if (done) return true;
      const single = budgetMs <= 0;
      const end = single || budgetMs === Infinity ? Infinity : performance.now() + budgetMs;
      do {
        const next = sources.next();
        if (next.done) return (done = true);
        if (next.value) add(next.value, preparedEdge);
      } while (!single && (end === Infinity || performance.now() < end));
      return false;
    },
  };
}

export function buildCurrentMethods(snapshot: CompletionSnapshot, config: EstimatorConfig): CurrentMethods {
  const job = createCurrentMethodsJob(snapshot, config);
  job.stepBatch(Infinity);
  return job.methods;
}

export function finishSupplySearch(search: CurrentSupplySearch): readonly CurrentSupplyPlan[] {
  for (;;) {
    const step = search.next();
    if (step.done) return step.value;
  }
}
