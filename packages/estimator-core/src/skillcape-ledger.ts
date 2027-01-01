import { addQuantities, batchInputRequired, stockCanRun, SUPPLY_EPSILON, type CurrentMethod, type Quantities } from "./current-method-model.ts";
import { createCurrentMethodsJob, type CurrentMethods } from "./current-methods.ts";
import { registerCurrentCombatGates } from "./current-combat-methods.ts";
import { reuseSkillDropTables } from "./current-skill-methods.ts";
import type { PassiveStretch, PassiveEvent } from "./farming-township-sim.ts";
import { emptySimModifiers, type SimModifiers } from "./mastery-sim.ts";
import { COOKING_GLOVE_BONUS_PCT, COOKING_GLOVE_CHARGE, unlockedMasteryActions, xpForLevel, xpToLevel } from "./rates.ts";
import type { CapeRoute, CapeStep, CompletionSnapshot, EstimatorConfig } from "./types.ts";
import type { RoutedUnlockEffect } from "./unlocks.ts";

export const FARMING = "melvorD:Farming";
export const TOWNSHIP = "melvorD:Township";
const BOTTLE = "melvorD:Message_In_A_Bottle";
const ATTACK = "melvorD:Attack";
const STRENGTH = "melvorD:Strength";
const SUMMONING = "melvorD:Summoning";
const THIEVING = "melvorD:Thieving";
const FISHING = "melvorD:Fishing";
const PRAYER = "melvorD:Prayer";
const SLAYER = "melvorD:Slayer";
export const SLAYER_COINS = "melvorD:SlayerCoins";

export const COMBAT_SKILL_IDS: Record<string, true> = {
  "melvorD:Attack": true,
  "melvorD:Strength": true,
  "melvorD:Defence": true,
  "melvorD:Hitpoints": true,
  "melvorD:Ranged": true,
  "melvorD:Magic": true,
  "melvorD:Prayer": true,
  "melvorD:Slayer": true,
};
const COMBAT_XP_TARGETS = [...Object.keys(COMBAT_SKILL_IDS), SUMMONING];

/** Size-aware LRU working set used for memoized route states and plans. */
export class BoundedWorkingSet<K, V> {
  private readonly entries = new Map<K, { value: V; weight: number }>();
  private readonly maxEntries: number;
  private readonly maxWeight: number;
  private totalWeight = 0;

  constructor(maxEntries: number, maxWeight: number) {
    this.maxEntries = maxEntries;
    this.maxWeight = maxWeight;
  }

  get(key: K): V | undefined {
    const entry = this.entries.get(key);
    if (!entry) return undefined;
    this.entries.delete(key);
    this.entries.set(key, entry);
    return entry.value;
  }

  set(key: K, value: V, weight = 1): void {
    const entryWeight = Math.max(1, Math.ceil(weight));
    const previous = this.entries.get(key);
    if (previous) {
      this.entries.delete(key);
      this.totalWeight -= previous.weight;
    }
    this.entries.set(key, { value, weight: entryWeight });
    this.totalWeight += entryWeight;
    while (this.entries.size > 1 && (this.entries.size > this.maxEntries || this.totalWeight > this.maxWeight)) {
      const oldestKey = this.entries.keys().next().value as K | undefined;
      if (oldestKey === undefined) break;
      const oldest = this.entries.get(oldestKey);
      if (oldest) this.totalWeight -= oldest.weight;
      this.entries.delete(oldestKey);
    }
    if (this.entries.size > this.maxEntries) {
      const onlyKey = this.entries.keys().next().value as K | undefined;
      if (onlyKey !== undefined) {
        const only = this.entries.get(onlyKey);
        if (only) this.totalWeight -= only.weight;
        this.entries.delete(onlyKey);
      }
    }
  }

  delete(key: K): boolean {
    const entry = this.entries.get(key);
    if (!entry) return false;
    this.entries.delete(key);
    this.totalWeight -= entry.weight;
    return true;
  }

  has(key: K): boolean {
    return this.entries.has(key);
  }

  clear(): void {
    this.entries.clear();
    this.totalWeight = 0;
  }

  get size(): number {
    return this.entries.size;
  }
}

interface Trail {
  step: CapeStep;
  methodId?: string;
  previous?: Trail;
}

interface StockReservation {
  id: string;
  required: number;
  grossInput: number;
  grossOutput: number;
  bankedBefore: number;
  earnedDeltaAtStart: number;
}

interface Harvest {
  method: CurrentMethod;
  batches: number;
  starts: number;
  ends: number;
  reservations: Record<string, StockReservation>;
  skillId?: string;
  training: boolean;
  reason: string;
}

interface TownshipClock {
  method: CurrentMethod;
  next: number;
  asTraining: boolean;
}

export interface RouteUpgrade {
  id: string;
  conflictGroup?: string;
  skillIds?: readonly string[];
  effects?: readonly RoutedUnlockEffect[];
  applyModifiers(mods: SimModifiers): void;
  applySnapshot?(snapshot: CompletionSnapshot): CompletionSnapshot;
}

export interface MechanicalState {
  key: string;
  snapshot: CompletionSnapshot;
  methods: CurrentMethods;
  mods: SimModifiers;
  levels: Quantities;
  mastery: Quantities;
  dungeon: Quantities;
  owned: readonly string[];
  upgrades: readonly RouteUpgrade[];
}

interface LedgerOptions {
  progression?: boolean;
  /** Only the assured Cape projection excludes encounters as suppliers and training methods. */
  skipCompletedCombat?: boolean;
}

export interface CapeLedgerFactory {
  initial(options?: LedgerOptions): CapeLedger;
  refresh(state: CapeLedger, scope?: ReadonlySet<string>, allowCombat?: boolean): Generator<void, void>;
  nextBoundary(id: string, xp: number): number;
  actionOwners: Map<string, string>;
  activeScale: number;
}

export interface CapeLedger {
  /** Forecasts share transitions but cannot be materialized as routes. */
  readonly forecastOnly: boolean;
  /** Strict carried projections never turn expected rewards into spendable inventory. */
  readonly progression: boolean;
  readonly skipCompletedCombat: boolean;
  rate: MechanicalState;
  elapsed: number;
  /** Union of elapsed intervals occupied by passive work, not active-only time. */
  concurrentHours: number;
  /** Import-time, one-shot events, ordered by their actual completion clocks. */
  scheduled?: readonly { at: number; event: PassiveEvent }[];
  gp: number;
  xp: Record<string, number>;
  stock: Record<string, number>;
  stockVersion: number;
  /** Only newly earned inventory may be liquidated for a route. */
  earned: Record<string, number>;
  kills: Record<string, number>;
  clears: Record<string, number>;
  mastery: Record<string, number>;
  pool: Record<string, number>;
  /** Upper bounds for interval-dependent awards. Unclaimed tokens are not pool XP. */
  masteryPossible: Record<string, number>;
  poolPossible: Record<string, number>;
  discovered: Set<string>;
  upgradedMastery: Set<string>;
  upgrades: RouteUpgrade[];
  harvests: Map<string, Harvest>;
  township?: TownshipClock;
  trainingHours: number;
  prepHours: number;
  manual: boolean;
  purchased: boolean;
  trail?: Trail;
  townStart?: number;
  townElapsed: number;
  townXp: number;
  townGp: number;
}

/** Fork a ledger, optionally discarding presentation history for forecasts. */
export function copyLedger(state: CapeLedger, mode?: "forecast"): CapeLedger {
  const forecastOnly = state.forecastOnly || mode === "forecast";
  return {
    ...state,
    forecastOnly,
    trail: forecastOnly ? undefined : state.trail,
    xp: { ...state.xp }, stock: { ...state.stock }, earned: { ...state.earned },
    kills: { ...state.kills }, clears: { ...state.clears }, mastery: { ...state.mastery },
    masteryPossible: { ...state.masteryPossible },
    pool: { ...state.pool }, poolPossible: { ...state.poolPossible }, discovered: new Set(state.discovered),
    upgradedMastery: new Set(state.upgradedMastery), upgrades: [...state.upgrades], harvests: new Map(state.harvests),
  };
}

/** Virtual levels are display/progression only. Mechanical rate snapshots stop at 99. */
export function capeLevel(xp: number, cap = 120): number {
  return xpToLevel(xp, cap);
}

/** Separate plot categories may grow in parallel, but two crops cannot occupy the same plots. */
export function passiveGroup(state: CapeLedger, method: CurrentMethod): string {
  if (method.leadSkillIds.includes(TOWNSHIP)) return TOWNSHIP;
  if (!method.leadSkillIds.includes(FARMING)) return method.leadSkillIds[0] ?? method.id;
  const id = method.skillPetRolls?.find((roll) => roll.skillId === FARMING)?.actionId;
  const category = state.rate.snapshot.skills[FARMING]?.masteryActions.find((action) => action.id === id)?.category;
  if (category) return category;
  if (id && /herb/i.test(id)) return "melvorD:Herb";
  if (id && /logs|apple|tree/i.test(id)) return "melvorD:Tree";
  return "melvorD:Allotment";
}

function needs(method: CurrentMethod): Set<string> {
  return new Set([...Object.keys(method.inputs), ...Object.keys(method.firstBatchInputs ?? {})]);
}

export function affordableBatches(state: CapeLedger, method: CurrentMethod, limit: number): number {
  if (!stockCanRun(method, state.stock)) return 0;
  if (state.gp + SUPPLY_EPSILON < method.gpCost) return 0;
  let size = limit;
  for (const id of needs(method)) {
    const input = method.inputs[id] ?? 0;
    const first = Math.max(input, method.firstBatchInputs?.[id] ?? 0);
    const have = state.stock[id] ?? 0;
    if (have + SUPPLY_EPSILON < first) return 0;
    const depletion = Math.max(0, input - (method.outputs[id] ?? 0));
    if (depletion > SUPPLY_EPSILON) {
      size = Math.min(size, 1 + Math.floor((have - first + SUPPLY_EPSILON) / depletion));
    }
  }
  if (method.gpCost > method.gp) {
    size = Math.min(size, 1 + Math.floor((state.gp - method.gpCost + SUPPLY_EPSILON) / (method.gpCost - method.gp)));
  }
  return Math.max(0, Math.floor(size + SUPPLY_EPSILON));
}

export function missingItem(method: CurrentMethod, stock: Quantities): string | undefined {
  for (const id of needs(method)) {
    if ((stock[id] ?? 0) + SUPPLY_EPSILON < batchInputRequired(method, id, 1)) return id;
  }
  return undefined;
}

export function itemName(state: CapeLedger, id: string): string {
  if (id === SLAYER_COINS) return "Slayer Coins";
  return state.rate.snapshot.items[id]?.name ?? id.replace(/^unresolved:/, "").replace(/^melvor[DF]:/, "").replaceAll("_", " ");
}

export function spendStock(state: CapeLedger, id: string, quantity: number): void {
  const banked = (state.stock[id] ?? 0) - (state.earned[id] ?? 0);
  addQuantities(state.stock, { [id]: quantity }, -1);
  if (quantity > banked) addQuantities(state.earned, { [id]: quantity - Math.max(0, banked) }, -1);
  state.stockVersion += 1;
}

export function appendStep(state: CapeLedger, step: CapeStep, methodId?: string): void {
  if (state.forecastOnly) throw new Error("Cannot append a route step to a forecast ledger.");
  state.trail = { previous: state.trail, step, methodId };
}

/** Reserve first-batch balances and later-batch net depletion without gross clipping. */
function reserveBatchInputs(state: CapeLedger, method: CurrentMethod, batches: number): Record<string, StockReservation> {
  const ids = new Set<string>([
    ...Object.keys(method.inputs),
    ...Object.keys(method.firstBatchInputs ?? {}),
    ...Object.keys(method.outputs),
  ]);
  const reservations: Record<string, StockReservation> = {};
  for (const id of [...ids].sort()) {
    const stockBefore = state.stock[id] ?? 0;
    const earnedBefore = state.earned[id] ?? 0;
    const grossInput = (method.inputs[id] ?? 0) * batches;
    const grossOutput = (method.outputs[id] ?? 0) * batches;
    const required = id in method.inputs || (method.firstBatchInputs && id in method.firstBatchInputs)
      ? batchInputRequired(method, id, batches)
      : 0;
    if (required > 0) spendStock(state, id, required);
    reservations[id] = {
      id,
      required,
      grossInput,
      grossOutput,
      bankedBefore: Math.max(0, stockBefore - earnedBefore),
      earnedDeltaAtStart: (state.earned[id] ?? 0) - earnedBefore,
    };
  }
  return reservations;
}

function settleBatchReservations(
  state: CapeLedger,
  reservations: Readonly<Record<string, StockReservation>>
): void {
  let changed = false;
  for (const reservation of Object.values(reservations)) {
    const { id, required, grossInput, grossOutput, bankedBefore, earnedDeltaAtStart } = reservation;
    if (state.progression && grossOutput > SUPPLY_EPSILON && !id.startsWith("charge:") && !id.startsWith("unresolved:")) {
      state.discovered.add(id);
    }
    const net = grossOutput - grossInput;
    const stockDelta = net + required;
    const desiredEarnedDelta = net + Math.min(bankedBefore, grossInput);
    const stock = (state.stock[id] ?? 0) + stockDelta;
    const earned = (state.earned[id] ?? 0) + desiredEarnedDelta - earnedDeltaAtStart;
    if (stock > SUPPLY_EPSILON) state.stock[id] = stock;
    else delete state.stock[id];
    if (earned > SUPPLY_EPSILON && stock > SUPPLY_EPSILON) state.earned[id] = Math.min(stock, Math.max(0, earned));
    else delete state.earned[id];
    changed = true;
  }
  if (changed) state.stockVersion += 1;
}

function receive(state: CapeLedger, method: CurrentMethod, batches: number, planted = false): void {
  if (method.masteryByAction) {
    if (!state.progression) addQuantities(state.mastery, method.masteryByAction, batches);
    else for (const [id, amount] of Object.entries(method.masteryByAction)) {
      const owner = state.rate.snapshot.skills[method.sourceId ?? ""] ??
        Object.values(state.rate.snapshot.skills).find((skill) => skill.masteryActions.some((action) => action.id === id));
      if (!owner) continue;
      const low = (method.masteryPerActionRange?.min ?? amount) * batches;
      const high = (method.masteryPerActionRange?.max ?? amount) * batches;
      state.mastery[id] = (state.mastery[id] ?? 0) + low;
      state.masteryPossible[id] = (state.masteryPossible[id] ?? 0) + high;
      state.upgradedMastery.add(id);
      const factor = (state.xp[owner.id] ?? 0) > xpForLevel(99) ? 0.5 : 0.25;
      state.pool[owner.id] = Math.min(owner.effectiveMasteryPoolCap, (state.pool[owner.id] ?? owner.masteryPoolXp) + low * factor);
      state.poolPossible[owner.id] = Math.min(owner.effectiveMasteryPoolCap,
        (state.poolPossible[owner.id] ?? owner.masteryPoolXp) + high * factor);
    }
  }
  if (!method.xpTransitionBlocker) addQuantities(state.xp, method.xp, batches);
  if (planted && method.plantingXp) addQuantities(state.xp, method.plantingXp, -batches);
  state.gp += method.gp * batches;
  if (method.sourceId && method.sourceKind === "monster") {
    addQuantities(state.kills, { [method.sourceId]: batches }, 1);
  } else if (method.sourceId && method.sourceKind === "dungeon") {
    addQuantities(state.clears, { [method.sourceId]: batches }, 1);
    for (const id of state.rate.snapshot.dungeons[method.sourceId]?.monsterIds ?? []) addQuantities(state.kills, { [id]: batches }, 1);
  } else if (method.sourceId && method.sourceKind === "stronghold") {
    for (const id of state.rate.snapshot.strongholds?.[method.sourceId]?.monsterIds ?? []) addQuantities(state.kills, { [id]: batches }, 1);
  }
}

function setup(state: CapeLedger, method: CurrentMethod, batches: number): string[] {
  const supplies = [...method.setup];
  for (const id of needs(method)) {
    const amount = batchInputRequired(method, id, batches);
    if (amount > 0) supplies.push(`${Math.ceil(amount - SUPPLY_EPSILON).toLocaleString("en-US")} × ${itemName(state, id)}`);
  }
  if (method.gpCost > 0) supplies.push(`${Math.ceil(method.gpCost * batches).toLocaleString("en-US")} GP`);
  return supplies;
}

export function setTownshipClock(state: CapeLedger, method: CurrentMethod | undefined, asTraining: boolean): void {
  if (!method || method.progressionBlocker) {
    delete state.township;
    return;
  }
  state.township = { method, next: state.township?.next ?? state.elapsed + method.hours, asTraining };
}

/** Reserve the whole funded stretch before active work can spend its seeds. Awards wait for their events. */
export function schedulePassiveStretch(state: CapeLedger, stretch: PassiveStretch): void {
  let at = state.elapsed;
  const scheduled = [...state.scheduled ?? []];
  for (const event of stretch.events) {
    for (const [id, count] of Object.entries(event.inputs ?? {})) spendStock(state, id, count);
    at += event.wallHours;
    scheduled.push({ at, event });
  }
  state.scheduled = scheduled.sort((a, b) => a.at - b.at);
  advanceClock(state, 0);
}

/** Settle only guaranteed one-shot rewards, never an extrapolated next tick. */
function settlePassiveEvent(state: CapeLedger, event: PassiveEvent): void {
  const { skillId, actionId, productId, quantity } = event;
  if (event.xp !== undefined) state.xp[skillId] = (state.xp[skillId] ?? 0) + event.xp;
  if (actionId && event.actionMasteryXp !== undefined && event.poolMasteryXp !== undefined) {
    state.mastery[actionId] = (state.mastery[actionId] ?? 0) + event.actionMasteryXp;
    state.masteryPossible[actionId] = state.mastery[actionId];
    state.upgradedMastery.add(actionId);
    state.pool[skillId] = (state.pool[skillId] ?? 0) + event.poolMasteryXp;
    state.poolPossible[skillId] = state.pool[skillId];
  }
  if (productId && quantity) {
    state.discovered.add(productId);
    if (!state.rate.snapshot.lockedItemIds?.includes(productId)) {
      state.stock[productId] = (state.stock[productId] ?? 0) + quantity;
      state.earned[productId] = (state.earned[productId] ?? 0) + quantity;
      state.stockVersion++;
    }
  }
}
/** Receive all events whose elapsed clocks have completed, independently of active work. */
export function advanceClock(state: CapeLedger, elapsed: number): void {
  const end = state.elapsed + elapsed;
  const township = state.township;
  if (state.progression) {
    let busyUntil = township ? end : state.elapsed;
    if (state.scheduled?.length) {
      busyUntil = Math.max(busyUntil, state.scheduled.at(-1)!.at);
      let consumed = 0;
      for (const { at, event } of state.scheduled) {
        if (at > end) break;
        settlePassiveEvent(state, event);
        consumed++;
      }
      if (consumed) state.scheduled = state.scheduled.slice(consumed);
    }
    for (const harvest of state.harvests.values()) busyUntil = Math.max(busyUntil, harvest.ends);
    state.concurrentHours += Math.min(end, busyUntil) - state.elapsed;
  }
  if (township && township.next <= end + SUPPLY_EPSILON) {
    const method = township.method;
    const ticks = 1 + Math.floor((end - township.next + SUPPLY_EPSILON) / method.hours);
    const start = township.next - method.hours;
    state.township = { ...township, next: township.next + ticks * method.hours };
    receive(state, method, ticks);
    if (township.asTraining) state.trainingHours += ticks * (method.activityHours ?? 0);
    else state.prepHours += ticks * (method.activityHours ?? 0);
    state.townStart ??= start;
    state.townElapsed += method.hours * ticks;
    state.townXp += (method.xp[TOWNSHIP] ?? 0) * ticks;
    state.townGp += method.gp * ticks;
  }
  for (const [group, harvest] of state.harvests) {
    if (harvest.ends > end + SUPPLY_EPSILON) continue;
    const { method, batches, skillId, training, starts, ends } = harvest;
    const before = state.forecastOnly || skillId === undefined ? undefined : capeLevel(state.xp[skillId] ?? 0);
    receive(state, method, batches, true);
    settleBatchReservations(state, harvest.reservations);
    const attention = (method.activityHours ?? 0) * batches;
    if (training) state.trainingHours += attention;
    else state.prepHours += attention;
    if (!state.forecastOnly) {
      appendStep(state, {
        action: method.name, skillId, fromLevel: before,
        toLevel: skillId === undefined ? undefined : capeLevel(state.xp[skillId] ?? 0),
        xpPerHour: skillId === undefined ? undefined : (method.xp[skillId] ?? 0) / method.hours,
        hours: ends - starts, startsAtHour: starts, kind: "passive", supplies: setup(state, method, batches), reason: harvest.reason,
        ...(method.idleSafe ? {} : { manual: true }),
      }, method.id);
    }
    state.harvests.delete(group);
  }
  state.elapsed = end;
}

export function nextHarvest(state: CapeLedger): number {
  let end = Infinity;
  for (const harvest of state.harvests.values()) end = Math.min(end, harvest.ends);
  return end;
}

export function townshipTickMethod(state: CapeLedger): CurrentMethod | undefined {
  if (state.rate.snapshot.townshipPopulation === undefined) return undefined;
  return state.rate.methods.candidates.find((method) =>
    method.id === "skill:melvorD:Township:tick" && !method.progressionBlocker
  );
}

/** Keep the active Township clock at the current rate after a refresh. */
export function syncTownshipClock(state: CapeLedger): void {
  if (!state.township) return;
  const fresh = state.rate.methods.candidates.find((method) => method.id === state.township!.method.id);
  if (fresh?.progressionBlocker) delete state.township;
  else if (fresh) state.township = { ...state.township, method: fresh };
}

export function startHarvest(
  state: CapeLedger, method: CurrentMethod, batches: number, skill: string | undefined, training: boolean, reason: string, activeScale: number
): boolean {
  const group = passiveGroup(state, method);
  if (method.progressionBlocker || (method.leadSkillIds.includes(FARMING) && batches !== 1) ||
    state.harvests.has(group) || affordableBatches(state, method, batches) < batches) return false;
  const reservations = reserveBatchInputs(state, method, batches);
  if (method.plantingXp) addQuantities(state.xp, method.plantingXp, batches);
  state.gp -= method.gpCost * batches;
  state.manual ||= !method.idleSafe;
  state.harvests.set(group, {
    method, batches, skillId: skill, training, starts: state.elapsed,
    ends: state.elapsed + Math.max(method.hours * batches, (method.activityHours ?? 0) * batches * activeScale), reservations, reason,
  });
  return true;
}

/** A free obstacle has no stock reservations or GP cost. Keep the same per-award arithmetic as runActive. */
export function runFreeObstacle(state: CapeLedger, method: CurrentMethod, activeScale: number): void {
  state.trainingHours += method.hours;
  advanceClock(state, method.hours * activeScale);
  receive(state, method, 1);
}

/** Settle active work and any concurrent clocks that finish during it. */
export function runActive(
  state: CapeLedger, method: CurrentMethod, batches: number, kind: CapeStep["kind"], skill: string | undefined,
  reason: string, activeScale: number
): boolean {
  if (method.progressionBlocker || affordableBatches(state, method, batches) < batches) return false;
  const from = state.forecastOnly || skill === undefined ? undefined : capeLevel(state.xp[skill] ?? 0);
  const starts = state.elapsed;
  const reservations = reserveBatchInputs(state, method, batches);
  state.gp -= method.gpCost * batches;
  state.manual ||= !method.idleSafe;
  const hours = method.hours * batches;
  if (kind === "train") state.trainingHours += hours;
  else state.prepHours += hours;
  advanceClock(state, hours * activeScale);
  receive(state, method, batches);
  settleBatchReservations(state, reservations);
  if (!state.forecastOnly) {
    appendStep(state, {
      action: method.name, skillId: skill, fromLevel: from,
      toLevel: skill === undefined ? undefined : capeLevel(state.xp[skill] ?? 0),
      xpPerHour: skill !== undefined && method.hours > 0 ? (method.xp[skill] ?? 0) / method.hours : undefined,
      hours, startsAtHour: starts, kind, supplies: setup(state, method, batches), reason: method.manualReason ?? reason,
      ...(method.idleSafe ? {} : { manual: true }),
    }, method.id);
  }
  return true;
}

/** Materialize a concrete ledger's ordered route. */
export function routeResult(
  state: CapeLedger, blockedBy?: string, preparation?: { handoff: number; methodIds: string[] }
): CapeRoute {
  if (state.forecastOnly) throw new Error("Cannot materialize a cape route from a forecast ledger.");
  const steps: CapeStep[] = [];
  const methodIds = preparation ? new Map<CapeStep, string>() : undefined;
  for (let trail = state.trail; trail; trail = trail.previous) {
    steps.push(trail.step);
    if (trail.methodId !== undefined) methodIds?.set(trail.step, trail.methodId);
  }
  steps.reverse();
  if (state.townStart !== undefined && state.townElapsed > 0) {
    const asTraining = state.township?.asTraining ?? false;
    const step: CapeStep = {
      action: state.township?.method.name ?? "Township: Hourly passive tick", kind: "passive", skillId: TOWNSHIP,
      startsAtHour: state.townStart, hours: state.townElapsed, xpPerHour: state.townXp / state.townElapsed,
      fromLevel: capeLevel((state.xp[TOWNSHIP] ?? 0) - state.townXp), toLevel: capeLevel(state.xp[TOWNSHIP] ?? 0),
      supplies: state.townGp > 0 ? [`${Math.round(state.townGp).toLocaleString("en-US")} GP in taxes`] : [],
      reason: `${asTraining ? "Township training ticks" : "Background Township ticks run alongside other work"}; assumes no in-flight timer in the save.`,
    };
    steps.push(step);
    if (state.township) methodIds?.set(step, state.township.method.id);
  }
  steps.sort((a, b) => a.startsAtHour - b.startsAtHour);
  const merged: CapeStep[] = [];
  let previousMethod: string | undefined;
  for (let step of steps) {
    const methodId = methodIds?.get(step);
    if (preparation) {
      if (methodId !== undefined) preparation.methodIds.push(methodId);
      const start = step.startsAtHour - preparation.handoff;
      step = { ...step, startsAtHour: Math.max(0, start), hours: Math.max(0, step.hours + Math.min(0, start)) };
    }
    const last = merged.at(-1);
    if (last && methodId === previousMethod && last.kind !== "unlock" && last.kind !== "purchase" && last.kind === step.kind &&
      last.action === step.action && last.skillId === step.skillId && last.xpPerHour === step.xpPerHour &&
      last.fromLevel === last.toLevel && last.toLevel === step.fromLevel && last.reason === step.reason &&
      last.supplies.join("|") === step.supplies.join("|")) {
      merged[merged.length - 1] = { ...last, hours: last.hours + step.hours, toLevel: step.toLevel };
    } else merged.push(step);
    previousMethod = methodId;
  }
  return {
    steps: merged,
    trainingHours: preparation ? 0 : state.trainingHours,
    prepHours: state.prepHours,
    elapsedHours: state.elapsed - (preparation?.handoff ?? 0),
    ...(blockedBy ? { blockedBy } : {}),
  };
}

function sortedRecord(record: Quantities): Array<[string, number]> {
  return Object.entries(record).sort(([a], [b]) => a.localeCompare(b));
}

/** Canonicalize levels by actual rate/unlock boundaries, not by the exact XP or virtual level. */
export function createCapeLedger(snapshot: CompletionSnapshot, methods: CurrentMethods, config: EstimatorConfig): CapeLedgerFactory {
  const xp: Record<string, number> = {};
  const stock: Record<string, number> = {};
  const kills: Record<string, number> = {};
  const clears: Record<string, number> = {};
  const levels: Record<string, number> = {};
  const thresholds = new Map<string, number[]>();
  const dungeonGates = new Map<string, Set<number>>();
  const ownedGates = new Set<string>([BOTTLE]);
  const combatLevels = new Map<string, Array<{ level: number; equipmentId?: string }>>();
  const combatDungeons = new Map<string, Set<number>>();
  const combatOwned = new Set<string>();
  const savedEquipment = new Set(snapshot.combatCatalog?.ownedEquipmentIds ?? []);
  const actionOwners = new Map<string, string>();
  const addThreshold = (id: string, level: number) => {
    if (level > 1 && level <= 99) thresholds.get(id)?.push(level);
  };
  const addDungeon = (id?: string, count = 1) => {
    if (!id) return;
    const gates = dungeonGates.get(id) ?? new Set();
    gates.add(count);
    dungeonGates.set(id, gates);
  };
  for (const skill of Object.values(snapshot.skills)) {
    xp[skill.id] = Math.max(skill.xp, xpForLevel(skill.level));
    levels[skill.id] = Math.min(99, skill.level);
    const everyLevel = skill.isCombat || skill.id === THIEVING || skill.id === TOWNSHIP;
    thresholds.set(skill.id, everyLevel ? Array.from({ length: 98 }, (_, i) => i + 2) : [99]);
    for (const level of skill.realmMasteryUnlockLevels ?? []) addThreshold(skill.id, level);
    for (const action of skill.masteryActions) {
      actionOwners.set(action.id, skill.id);
      addThreshold(skill.id, action.levelReq);
    }
  }
  for (const id in snapshot.items) {
    const quantity = snapshot.items[id]!.bankQty;
    if (quantity > 0) stock[id] = quantity;
    for (const source of snapshot.items[id]!.sources) {
      if (source.requiresSkillId) addThreshold(source.requiresSkillId, source.requiresLevel ?? 1);
      addDungeon(source.requiresDungeonId, source.requiresDungeonCount);
    }
  }
  if (snapshot.slayerCoins > 0) stock[SLAYER_COINS] = snapshot.slayerCoins;
  if (snapshot.activeCookingGloveCharges) stock[COOKING_GLOVE_CHARGE] = snapshot.activeCookingGloveCharges;
  if (snapshot.activeCookingTablets) addQuantities(stock, snapshot.activeCookingTablets, 1);
  const gemGloveCharges = (snapshot as CompletionSnapshot & { gemGloveCharges?: number }).gemGloveCharges;
  if (gemGloveCharges && gemGloveCharges > 0) stock["charge:melvorD:Gem_Gloves"] = gemGloveCharges;
  if (snapshot.miningGloveCharges && snapshot.miningGloveCharges > 0)
    stock["charge:melvorD:Mining_Gloves"] = snapshot.miningGloveCharges;
  const potionTiers = new Map<string, number>();
  for (const entry of snapshot.potionCatalog ?? []) {
    for (const tier of entry.tiers) potionTiers.set(tier.itemId, tier.charges);
  }
  for (const active of Object.values(snapshot.activePotions ?? {})) {
    const perCharge = potionTiers.get(active.itemId);
    if (!(perCharge && active.charges > 0)) continue;
    const flat = snapshot.globalModifiers.flatPotionCharges ?? 0;
    stock[active.itemId] = (stock[active.itemId] ?? 0) + active.charges / Math.max(1, perCharge + flat);
  }
  for (const monster of Object.values(snapshot.monsters)) {
    if (monster.killCount > 0) kills[monster.id] = monster.killCount;
  }
  for (const dungeon of Object.values(snapshot.dungeons)) {
    if (dungeon.completions > 0) clears[dungeon.id] = dungeon.completions;
  }
  for (const shop of snapshot.shopCatalog ?? []) {
    if (shop.requiresSkillId) addThreshold(shop.requiresSkillId, shop.requiresSkillLevel ?? 1);
    addDungeon(shop.requiresDungeonId, shop.requiresDungeonCount);
  }
  const combatGate = {
    level(id: string, level: number, equipmentId?: string) {
      if (!(level > (levels[id] ?? 99) && level <= 99)) return;
      const gates = combatLevels.get(id) ?? [];
      if (!gates.some((gate) => gate.level === level && gate.equipmentId === equipmentId)) {
        gates.push({ level, equipmentId });
        combatLevels.set(id, gates);
      }
      addThreshold(id, level);
    },
    dungeon(id: string, count = 1) {
      const gates = combatDungeons.get(id) ?? new Set();
      gates.add(count);
      combatDungeons.set(id, gates);
      addDungeon(id, count);
    },
    owned(id: string) {
      combatOwned.add(id);
      ownedGates.add(id);
    },
  };
  registerCurrentCombatGates(snapshot, combatGate);
  for (const area of snapshot.skillCatalog?.fishingAreas ?? []) if (area.requiredItemId) ownedGates.add(area.requiredItemId);
  for (const dungeon of Object.values(snapshot.dungeons)) addDungeon(dungeon.id);
  for (const level of [5, 10, 15, 20, 30, 35, 40, 45, 50, 55, 60, 65, 70, 75, 80, 85, 90]) combatGate.level(FARMING, level);
  for (const level of Object.values(snapshot.farmingCatalog?.plotUnlockLevels ?? {}).flat()) combatGate.level(FARMING, level);
  for (const synergy of snapshot.synergyCatalog ?? []) {
    addThreshold(SUMMONING, synergy.levelA);
    addThreshold(SUMMONING, synergy.levelB);
  }
  for (const [id, boundaries] of thresholds) thresholds.set(id, [...new Set(boundaries)].sort((a, b) => a - b));
  const initialRate: MechanicalState = {
    key: "initial", snapshot, methods, mods: emptySimModifiers(), levels, mastery: {}, dungeon: {}, owned: [], upgrades: [],
  };
  const cache = new BoundedWorkingSet<string, MechanicalState>(8, 96);
  const activeScale = 24 / Math.max(1, Math.min(24, config.dailyUptimeHours));

  function initial(options?: LedgerOptions): CapeLedger {
    const copy = { ...stock };
    return {
      forecastOnly: false, progression: Boolean(options?.progression),
      skipCompletedCombat: Boolean(options?.progression && options.skipCompletedCombat),
      rate: initialRate, elapsed: 0, concurrentHours: 0, gp: snapshot.gp, xp: { ...xp },
      stock: copy, stockVersion: 0, earned: {}, kills: { ...kills },
      clears: { ...clears }, mastery: {}, masteryPossible: {}, pool: Object.fromEntries(Object.values(snapshot.skills).map((skill) => [skill.id, skill.masteryPoolXp])),
      poolPossible: Object.fromEntries(Object.values(snapshot.skills).map((skill) => [skill.id, skill.masteryPoolXp])),
      discovered: new Set(Object.values(snapshot.items).filter((item) => item.discovered).map((item) => item.id)),
      upgradedMastery: new Set(), upgrades: [], harvests: new Map(),
      trainingHours: 0, prepHours: 0, manual: false, purchased: false, townElapsed: 0, townXp: 0, townGp: 0,
    };
  }

  function nextBoundary(id: string, xp: number): number {
    const level = thresholds.get(id)?.find((candidate) => xp <= xpForLevel(candidate));
    return level === undefined ? Infinity : xpForLevel(level);
  }

  function* refresh(state: CapeLedger, scope?: ReadonlySet<string>, allowCombat = true): Generator<void, void> {
    const cacheable = scope === undefined;
    const before = state.rate;
    const changed = new Set<string>();
    const nextLevels: Record<string, number> = {};
    for (const [id, boundaries] of thresholds) {
      let normalized = levels[id]!;
      const actual = xpToLevel(state.xp[id] ?? 0);
      for (const level of boundaries) {
        if (level > actual) break;
        if (level > normalized) normalized = level;
      }
      nextLevels[id] = normalized;
      if (normalized !== before.levels[id]) changed.add(id);
    }
    const mastery: Record<string, number> = {};
    const poolTiers: Record<string, number> = {};
    for (const id of state.upgradedMastery) {
      const owner = actionOwners.get(id);
      const action = owner && snapshot.skills[owner]?.masteryActions.find((entry) => entry.id === id);
      if (!owner || !action) continue;
      mastery[id] = Math.max(action.masteryLevel, xpToLevel(action.masteryXp + (state.mastery[id] ?? 0)));
      if ((before.mastery[id] ?? action.masteryLevel) !== mastery[id]) changed.add(owner);
      const skill = snapshot.skills[owner]!;
      if (state.progression && skill.baseMasteryPoolCap > 0 && poolTiers[owner] === undefined) {
        const pool = state.pool[owner] ?? skill.masteryPoolXp;
        const previous = before.snapshot.skills[owner]!.masteryPoolXp;
        let tier = 0;
        for (const pct of [10, 25, 50, 95]) {
          const target = skill.baseMasteryPoolCap * pct / 100;
          if (pool >= target) tier = pct;
          if ((pool >= target) !== (previous >= target)) changed.add(owner);
        }
        poolTiers[owner] = tier;
      }
    }
    const dungeon: Record<string, number> = {};
    for (const [id, completed] of Object.entries(state.clears)) {
      const saved = snapshot.dungeons[id]?.completions ?? 0;
      for (const need of dungeonGates.get(id) ?? []) {
        if (need > saved && completed >= need) dungeon[id] = Math.max(dungeon[id] ?? 0, need);
      }
    }
    const owned = [...ownedGates].filter((id) => {
      if ((state.stock[id] ?? 0) < 1) return false;
      if (id === BOTTLE) return !snapshot.fishingSecretAreaUnlocked;
      if (snapshot.skillCatalog?.fishingAreas.some((area) => area.requiredItemId === id)) {
        const item = snapshot.items[id];
        return !item?.equipped || Boolean(item.inactiveSetOnly);
      }
      return !(snapshot.items[id]?.bankQty || snapshot.items[id]?.equipped);
    }).sort();
    const newItems = owned.join("|") !== before.owned.join("|");
    const newDungeons = JSON.stringify(sortedRecord(dungeon)) !== JSON.stringify(sortedRecord(before.dungeon));
    // The projection still needs encounter-specific blockers until every XP recipient,
    // including Summoning via familiars, has strictly passed the level 99 threshold.
    const omitCombat = state.skipCompletedCombat && COMBAT_XP_TARGETS.every((id) => (state.xp[id] ?? 0) > xpForLevel(99));
    const crossedCombatLevel = !omitCombat && [...changed].some((id) =>
      combatLevels.get(id)?.some(({ level, equipmentId }) =>
        ((before.levels[id] ?? 1) >= level) !== (nextLevels[id]! >= level) &&
        (!equipmentId || savedEquipment.has(equipmentId) || owned.includes(equipmentId) ||
          Boolean(snapshot.items[equipmentId]?.bankQty || snapshot.items[equipmentId]?.equipped))
      )
    );
    const crossedCombatDungeon = !omitCombat && newDungeons && [...combatDungeons].some(([id, gates]) => {
      const saved = snapshot.dungeons[id]?.completions ?? 0;
      return [...gates].some((count) =>
        ((before.dungeon[id] ?? saved) >= count) !== ((dungeon[id] ?? saved) >= count)
      );
    });
    const changedCombatOwnership = !omitCombat && newItems && (
      owned.some((id) => combatOwned.has(id) && !before.owned.includes(id)) ||
      before.owned.some((id) => combatOwned.has(id) && !owned.includes(id))
    );
    const oldUpgrades = new Map(before.upgrades.map((upgrade) => [upgrade.id, upgrade]));
    const nowUpgrades = new Map(state.upgrades.map((upgrade) => [upgrade.id, upgrade]));
    const upgradeDelta = [
      ...state.upgrades.filter((upgrade) => !oldUpgrades.has(upgrade.id)),
      ...before.upgrades.filter((upgrade) => !nowUpgrades.has(upgrade.id)),
    ];
    const newUpgrades = upgradeDelta.length > 0;
    const glovesSpent = Boolean(snapshot.activeCookingGloveCharges) && !(state.stock[COOKING_GLOVE_CHARGE] ?? 0);
    const lastChargeUsed = glovesSpent && Boolean(before.snapshot.activeCookingGloveCharges);
    if (lastChargeUsed) changed.add("melvorD:Cooking");
    if (!changed.size && !newItems && !newDungeons && !newUpgrades) return;
    let upgradeAffectsAll = false;
    if (scope) {
      changed.clear();
      for (const id of scope) {
        if (!allowCombat && snapshot.skills[id]?.isCombat) continue;
        changed.add(id);
      }
    } else {
      for (const upgrade of upgradeDelta) {
        if (!upgrade.skillIds) upgradeAffectsAll = true;
        else for (const id of upgrade.skillIds) changed.add(id);
      }
      if (upgradeAffectsAll) for (const id of Object.keys(snapshot.skills)) changed.add(id);
      if (!allowCombat) {
        for (const id of [...changed]) if (snapshot.skills[id]?.isCombat) changed.delete(id);
      }
      if (changed.has(STRENGTH) && allowCombat) changed.add(FISHING);
      if (changed.has(SUMMONING)) { changed.add(FISHING); changed.add(THIEVING); }
      if (newItems) changed.add(FISHING);
    }
    if (lastChargeUsed) changed.add("melvorD:Cooking");
    // Noncombat goals can suppress incidental combat stat updates, not availability changes.
    const combat = omitCombat ? "omit" : crossedCombatLevel || crossedCombatDungeon || changedCombatOwnership ||
      (allowCombat && (newItems || newDungeons || (!scope && upgradeAffectsAll) ||
        (!scope && upgradeDelta.some((upgrade) => (upgrade.effects?.length ?? 0) > 0)) ||
        [...changed].some((id) => snapshot.skills[id]?.isCombat || id === ATTACK || id === PRAYER || id === SLAYER || id === SUMMONING)));
    const key = JSON.stringify([
      allowCombat ? "c" : "nc",
      omitCombat,
      glovesSpent,
      sortedRecord(nextLevels),
      sortedRecord(mastery),
      sortedRecord(poolTiers),
      sortedRecord(dungeon),
      owned,
      state.upgrades.map(({ id }) => id),
    ]);
    if (cacheable) {
      const cached = cache.get(key);
      if (cached) {
        state.rate = cached;
        return;
      }
    }
    const skills = { ...snapshot.skills };
    for (const id in skills) {
      const saved = snapshot.skills[id]!;
      const level = nextLevels[id] ?? saved.level;
      const needsMastery = saved.masteryActions.some((action) => mastery[action.id] !== undefined);
      if (level === saved.level && !needsMastery) continue;
      const masteryDelta = saved.masteryActions.reduce((sum, action) =>
        sum + Math.max(0, (mastery[action.id] ?? action.masteryLevel) - action.masteryLevel), 0);
      const pool = state.pool[id] ?? saved.masteryPoolXp;
      const earnedPoolBonus = (pct: number, points = 5): number => {
        const target = saved.baseMasteryPoolCap * pct / 100;
        return saved.masteryPoolXp < target && pool >= target ? points : 0;
      };
      const wood = id === "melvorD:Woodcutting";
      const smithing = id === "melvorD:Smithing";
      const fletching = id === "melvorD:Fletching";
      const intervalChange = fletching ? earnedPoolBonus(95, -200) : 0;
      skills[id] = {
        ...saved, level,
        realmUnlockedMasteryActions: unlockedMasteryActions(saved, level),
        masteryXpModPct: saved.masteryXpModPct + (wood || smithing || fletching || id === "melvorD:Agility" ? earnedPoolBonus(10) : 0),
        flatIntervalModMs: saved.flatIntervalModMs + intervalChange,
        preservationPct: saved.preservationPct + (smithing ? earnedPoolBonus(25) + earnedPoolBonus(50) : 0),
        doublingPct: saved.doublingPct + (wood ? earnedPoolBonus(25) : smithing ? earnedPoolBonus(95, 10) : 0),
        // A mastery-only rebuild must not turn an already earned post-99 level into 99.
        virtualLevel: level === saved.level ? saved.virtualLevel : level,
        xp: level === saved.level ? saved.xp : state.xp[id]!,
        realmCurrentMasteryLevels: saved.realmCurrentMasteryLevels > 0
          ? saved.realmCurrentMasteryLevels + masteryDelta : saved.realmCurrentMasteryLevels,
        masteryPoolXp: pool,
        ...(needsMastery ? { masteryActions: saved.masteryActions.map((action) => {
          const masteryLevel = mastery[action.id] ?? action.masteryLevel;
          return !intervalChange && masteryLevel === action.masteryLevel ? action :
            { ...action, masteryLevel, masteryXp: action.masteryXp + (state.mastery[action.id] ?? 0), currentIntervalMs: undefined };
        }) } : {}),
      };
    }
    const wood = snapshot.skills["melvorD:Woodcutting"];
    const nest = snapshot.items["melvorD:Bird_Nest"];
    const extraNest = wood && nest && wood.masteryPoolXp < wood.baseMasteryPoolCap * 0.95 &&
      skills[wood.id]!.masteryPoolXp >= wood.baseMasteryPoolCap * 0.95;
    // The item overlay depends only on gate ownership and the nest checkpoint.
    // Reuse it after crossing, but never apply a snapshot upgrade twice.
    const previousWood = before.snapshot.skills["melvorD:Woodcutting"];
    const sameNest = !wood || !nest ||
      (previousWood!.masteryPoolXp >= wood.baseMasteryPoolCap * 0.95) ===
      (skills[wood.id]!.masteryPoolXp >= wood.baseMasteryPoolCap * 0.95);
    const reuseItems = !newItems && sameNest && !before.upgrades.some((upgrade) => upgrade.applySnapshot);
    const items = reuseItems ? before.snapshot.items : owned.length || extraNest ? { ...snapshot.items } : snapshot.items;
    if (!reuseItems && extraNest) {
      items[nest.id] = { ...nest, sources: nest.sources.map((source) =>
        source.sourceId === wood.id && source.sourceName === "Woodcutting: Random product"
          ? { ...source, quantity: source.quantity + 1 } : source) };
    }
    if (!reuseItems) for (const id of owned) {
      const item = items[id];
      if (!item) continue;
      const fishingGate = snapshot.skillCatalog?.fishingAreas.some((area) => area.requiredItemId === id);
      items[id] = { ...item, discovered: true, bankQty: 1, equipped: item.equipped || Boolean(fishingGate),
        ...(fishingGate ? { inactiveSetOnly: false } : {}) };
    }
    const dungeons = Object.keys(dungeon).length ? { ...snapshot.dungeons } : snapshot.dungeons;
    for (const [id, completions] of Object.entries(dungeon)) {
      const saved = snapshot.dungeons[id];
      if (saved) dungeons[id] = { ...saved, completions };
    }
    let combatCatalog = snapshot.combatCatalog;
    if (combatCatalog && owned.length) {
      const acquired = owned.filter((id) => combatCatalog!.equipment[id] && !savedEquipment.has(id));
      if (acquired.length) {
        combatCatalog = { ...combatCatalog, ownedEquipmentIds: [...combatCatalog.ownedEquipmentIds, ...acquired] };
      }
    }
    let updated: CompletionSnapshot = { ...snapshot, skills, items, dungeons, combatCatalog, fishingSecretAreaUnlocked: snapshot.fishingSecretAreaUnlocked || owned.includes(BOTTLE) };
    const rebuildMods = newUpgrades || lastChargeUsed;
    const mods = rebuildMods ? emptySimModifiers() : before.mods;
    if (glovesSpent) {
      updated.activeCookingGloveCharges = 0;
      if (rebuildMods) mods.successfulCookChancePct = -COOKING_GLOVE_BONUS_PCT;
    }
    for (const upgrade of state.upgrades) {
      if (rebuildMods) upgrade.applyModifiers(mods);
      if (upgrade.applySnapshot) updated = upgrade.applySnapshot(updated);
    }
    reuseSkillDropTables(before.snapshot, updated);
    const job = createCurrentMethodsJob(updated, config, {
      previous: before.methods, skills: changed, combat, mods, immutableCatalog: true,
    });
    while (!job.stepBatch(0)) yield;
    const rate = { key, snapshot: updated, methods: job.methods, levels: nextLevels, mastery, dungeon, owned, mods, upgrades: [...state.upgrades] };
    if (cacheable) cache.set(key, rate, 1 + Math.ceil(rate.methods.candidates.length / 64));
    state.rate = rate;
  }

  return { initial, refresh, nextBoundary, actionOwners, activeScale };
}