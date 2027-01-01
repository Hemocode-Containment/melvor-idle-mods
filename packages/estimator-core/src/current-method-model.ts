import type { DropSourceSnapshot } from "./types.ts";

export type Quantities = Readonly<Record<string, number>>;

/** Expected activity, inventory movement and XP for one batch at the current setup. */
export interface CurrentMethod {
  id: string;
  name: string;
  setup: string[];
  leadSkillIds: string[];
  hours: number;
  lane: "active" | "passive";
  xp: Quantities;
  /** Portion of the batch XP paid on planting rather than harvest. */
  plantingXp?: Quantities;
  outputs: Quantities;
  /** Whole units assured on every completion, excluding expected loot and doubling. */
  guaranteedOutputs?: Quantities;
  /** Per-completion XP assured independently of expected or conditional rewards. */
  guaranteedXp?: Quantities;
  /** The rate is informative, but cannot establish an XP award or a timed level change. */
  xpTransitionBlocker?: string;
  /** Starting-state reward order verified for these incoming mastery levels and pool checkpoints. */
  verifiedCrossing?: { masteryLevels: readonly number[]; poolPcts: readonly number[] };
  /** Bounds on Fishing action mastery XP, not an average. Absent means unknown. */
  masteryPerActionRange?: { min: number; max: number };
  /** Cash available for subsequent purchases even when random payouts fail. */
  guaranteedGp?: number;
  /** A missing transition prevents this rate from funding a carried route. */
  progressionBlocker?: string;
  inputs: Quantities;
  firstBatchInputs?: Quantities;
  gp: number;
  gpCost: number;
  idleSafe: boolean;
  manualReason?: string;
  skillPetRolls?: Array<{ skillId: string; actionId?: string; intervalMs: number; rolls: number }>;
  sourceKind?: DropSourceSnapshot["kind"];
  sourceId?: string;
  minimumLevels?: Quantities;
  /** Gear the selected combat preset must still own when its batch starts. */
  requiredEquipmentIds?: string[];
  /** Active attention within a batch whose main clock is passive. */
  activityHours?: number;
  /** Action-level Mastery XP per batch keyed by mastery action ID. */
  masteryByAction?: Quantities;
  /** The active, ordered prefix of a built course. Each obstacle pays independently. */
  agilityObstacles?: readonly CurrentMethod[];
  chargeItems?: Quantities;
}

export interface CurrentMethodStep {
  method: CurrentMethod;
  batches: number;
}

/** All input replenishment for a method, ordered before its final batch. */
export interface CurrentSupplyPlan {
  steps: readonly CurrentMethodStep[];
  activeHours: number;
  passiveHours: number;
  /** Sum of batch clocks, without counting passive attention a second time. */
  batchHours: number;
  gp: number;
  gpCost: number;
  /** Largest unrecovered up-front GP bill along the ordered plan. */
  startingGp: number;
  stock: Quantities;
  xp: Quantities;
  idleSafe: boolean;
}

/** Counts actual work performed by an optionally instrumented supply frontier. */
export interface SupplyFrontierStats {
  candidateCount: number;
  sizeSum: number;
  sizeMax: number;
  size0To31: number;
  size32To255: number;
  size256To2047: number;
  size2048Plus: number;
  candidateRejectDominated: number;
  candidateRejectHull: number;
  comparisons: number;
  economyComparisons: number;
  rejectBasic: number;
  rejectStock: number;
  rejectXp: number;
  rejectValue: number;
  passes: number;
  saleLookups: number;
  saleCacheMisses: number;
  cashRejectAfterBasic: number;
  cashRejectAlsoStock: number;
  cashRejectAlsoXp: number;
  cashRejectWithSale: number;
  stockStrictChecks: number;
  avoidableStockStrictChecks: number;
  sameStockSalePairs: number;
}

/** Create a fresh, independently accumulated frontier work collector. */
export function createSupplyFrontierStats(): SupplyFrontierStats {
  return {
    candidateCount: 0, sizeSum: 0, sizeMax: 0, size0To31: 0, size32To255: 0,
    size256To2047: 0, size2048Plus: 0, candidateRejectDominated: 0, candidateRejectHull: 0,
    comparisons: 0, economyComparisons: 0, rejectBasic: 0, rejectStock: 0, rejectXp: 0,
    rejectValue: 0, passes: 0, saleLookups: 0, saleCacheMisses: 0, cashRejectAfterBasic: 0,
    cashRejectAlsoStock: 0, cashRejectAlsoXp: 0, cashRejectWithSale: 0, stockStrictChecks: 0,
    avoidableStockStrictChecks: 0, sameStockSalePairs: 0,
  };
}

export interface CurrentSupplyOptions {
  /** Omit for recurring economics; providing stock never changes the method rates. */
  stock?: Quantities;
  /** Require a full first batch and whole production counts when playing from saved stock. */
  discrete?: boolean;
  manual?: boolean;
  /** When scoring GP, time and expected sale revenue are exchangeable across supply paths. */
  economy?: boolean;
  batches?: number;
  /** Keep surplus for these additional needs when comparing otherwise exchangeable supply paths. */
  reserve?: ReadonlySet<string>;
  /** XP that can make one supply path more useful for the same route. */
  goals?: ReadonlySet<string>;
  /** Optional collector for supply frontier diagnostics. */
  frontierStats?: SupplyFrontierStats;
}

export const SUPPLY_EPSILON = 1e-9;

export function isBaseId(id: string): boolean {
  return id.startsWith("melvorD:") || id.startsWith("melvorF:");
}

/** Full first-batch balance, plus only the recurring depletion of later batches. */
export function batchInputRequired(method: CurrentMethod, id: string, batches: number): number {
  const input = method.inputs[id] ?? 0;
  const first = Math.max(input, method.firstBatchInputs?.[id] ?? 0);
  const depletion = Math.max(0, input - (method.outputs[id] ?? 0));
  return first + depletion * Math.max(0, batches - 1);
}

/** Peak cash required to pay for a batch before collecting its next payout. */
export function batchCashRequired(method: CurrentMethod, count: number): number {
  return method.gpCost * Math.min(1, count) +
    Math.max(0, method.gpCost - method.gp) * Math.max(0, count - 1);
}

export function stockCanRun(method: CurrentMethod, stock: Quantities, batches = 1): boolean {
  for (const id in method.inputs) {
    if ((stock[id] ?? 0) + SUPPLY_EPSILON < batchInputRequired(method, id, batches)) return false;
  }
  for (const id in method.firstBatchInputs) {
    if (!(id in method.inputs) && (stock[id] ?? 0) + SUPPLY_EPSILON < method.firstBatchInputs![id]!) return false;
  }
  return true;
}

export function addQuantities(target: Record<string, number>, counts: Quantities, scale: number): void {
  for (const id in counts) {
    const quantity = (target[id] ?? 0) + counts[id]! * scale;
    if (quantity > SUPPLY_EPSILON) target[id] = quantity;
    else delete target[id];
  }
}
