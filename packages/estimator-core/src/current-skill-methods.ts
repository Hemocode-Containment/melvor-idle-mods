import {
  actionDoublingMultiplier,
  actionOutputQuantity,
  effectiveActionIntervalMs,
  emptySimModifiers,
  masteryXpIntervalMs,
  preservationRatio,
  rawActionIntervalMs,
  type SimModifiers,
} from "./mastery-sim.ts";
import { currentFarmingCropBatch, currentTownshipTick } from "./farming-township-sim.ts";
import {
  BASE_GAME_MASTERY_CAP,
  BASE_PRESERVATION_CAP_PCT,
  LEVEL_99_XP,
  bestMultiTreeSelection,
  cookingSuccessRatio,
  effectiveDoublingMultiplier,
  effectivePreservationRatio,
  fishingAreaAccessible,
  fishingAreaForAction,
  fishingActionChances,
  masteryFormulaCounts,
  masteryXpPerAction,
  modifyXp,
} from "./rates.ts";
import { activeBuiltCourseIds, agilityObstacleGp } from "./agility.ts";
import { resolveSummoningSynergy, summoningSynergyUse } from "./current-summoning-synergy.ts";
import { dragonhideInputQuantity, isDragonhideCraft, PIG_MONKEY_SYNERGY } from "./dragonhide-cost.ts";
import { isBaseId, type CurrentMethod, type Quantities } from "./current-method-model.ts";
import type { CompletionSnapshot, EstimatorConfig, MasteryActionSnapshot, SkillSnapshot } from "./types.ts";

const FISHING_ID = "melvorD:Fishing";
const MINING_ID = "melvorD:Mining";
const WOODCUTTING_ID = "melvorD:Woodcutting";
const FARMING_ID = "melvorD:Farming";
const TOWNSHIP_ID = "melvorD:Township";
const AGILITY_ID = "melvorD:Agility";
const SUMMONING_ID = "melvorD:Summoning";
const HERBLORE_ID = "melvorD:Herblore";
const SMITHING_ID = "melvorD:Smithing";
const CRAFTING_ID = "melvorD:Crafting";
const FLETCHING_ID = "melvorD:Fletching";
const COOKING_ID = "melvorD:Cooking";
const FIREMAKING_ID = "melvorD:Firemaking";
const ASTROLOGY_ID = "melvorD:Astrology";
const THIEVING_ID = "melvorD:Thieving";

/** V1.3.1 `Fish.strengthXP` for the three base-game Barbarian Fishing fish. */
const STRENGTH_XP_BY_FISH: Readonly<Record<string, number>> = {
  "melvorD:Leaping_Trout": 10,
  "melvorD:Leaping_Salmon": 15,
  "melvorD:Leaping_Broad_Fish": 25,
};

/** Expected per-action quantities, inputs, XP, time and direct GP for an ordinary skill action. */
export interface SkillingActionBatch {
  intervalMs: number;
  hours: number;
  xp: Quantities;
  outputs: Quantities;
  inputs: Quantities;
  firstBatchInputs?: Quantities;
  gp: number;
  gpCost: number;
  fishChance?: number;
}

const miningGemCache = new WeakMap<CompletionSnapshot, Quantities>();

function addQuantity(target: Record<string, number>, itemId: string, quantity: number): void {
  if (!(quantity > 0) || !Number.isFinite(quantity)) return;
  target[itemId] = (target[itemId] ?? 0) + quantity;
}

function cloneQuantities(source: Quantities): Record<string, number> {
  const result: Record<string, number> = {};
  for (const id in source) addQuantity(result, id, source[id]!);
  return result;
}

/** Skill XP percentage already captured in the live snapshot skill plus simulator deltas. */
function skillXpPct(skill: SkillSnapshot, mods: SimModifiers, extraPct = 0): number {
  return (
    skill.xpModPct +
    mods.globalSkillXpPct +
    mods.nonCombatSkillXpPct +
    (mods.skillXpBonusPct[skill.id] ?? 0) +
    extraPct
  );
}

/** Action XP after live percentage bonuses and optional halving. */
function actionXp(
  snapshot: CompletionSnapshot,
  skill: SkillSnapshot,
  act: MasteryActionSnapshot,
  mods: SimModifiers,
  extraPct = 0,
  factor = 1
): number {
  return (
    modifyXp(act.baseXp, skillXpPct(skill, mods, extraPct), snapshot.globalModifiers.halveSkillXp) * factor
  );
}

/** Mastery-level preservation points granted directly by Smithing, Crafting, Fletching and Herblore. */
function actionMasteryPreservationDelta(skillId: string, masteryLevel: number): number {
  if (skillId === SMITHING_ID) return Math.floor(masteryLevel / 5) * 0.25 + (masteryLevel >= 99 ? 5 : 0);
  if (skillId === CRAFTING_ID || skillId === FLETCHING_ID || skillId === HERBLORE_ID) {
    return masteryLevel * 0.2;
  }
  return 0;
}

/** Raw item costs for one action before preservation and after skill-specific quantity scaling. */
function rawActionInputs(skill: SkillSnapshot, act: MasteryActionSnapshot, mods: SimModifiers, pigMonkey = false): Quantities {
  const raw: Record<string, number> = {};
  const coalScale = skill.id === SMITHING_ID ? Math.max(0, 1 + mods.smithingCoalCostPct / 100) : 1;
  for (const input of act.inputs) {
    const quantity = input.itemId === "melvorD:Coal_Ore" ? input.quantity * coalScale : input.quantity;
    addQuantity(raw, input.itemId, dragonhideInputQuantity(pigMonkey, skill.id, act, input.itemId, quantity));
  }
  return raw;
}

/** Applies preservation once to recurring expected input consumption. */
function preservedInputs(raw: Quantities, preservation: number): Record<string, number> {
  const result: Record<string, number> = {};
  for (const id in raw) addQuantity(result, id, raw[id]! * (1 - preservation));
  return result;
}

/** Pet-roll descriptor for one completed action cycle. */
function skillPetRoll(
  skill: SkillSnapshot,
  actionId: string,
  intervalMs: number,
  rolls = 1
): NonNullable<CurrentMethod["skillPetRolls"]> {
  return [{ skillId: skill.id, actionId, intervalMs, rolls }];
}

/** Standard effective action interval using the current mastery level and live captured interval. */
function actionIntervalMs(
  snapshot: CompletionSnapshot,
  skill: SkillSnapshot,
  act: MasteryActionSnapshot,
  mods: SimModifiers
): number {
  return effectiveActionIntervalMs(skill, act, mods, snapshot.globalModifiers.halveSkillInterval, {
    level: act.masteryLevel,
    globalMods: snapshot.globalModifiers,
  });
}

/**
 * Exact action-level Mastery XP per completed action from the shared game formula.
 * Mining uses its raw swing interval (respawn downtime is not part of mastery XP).
 */
function actionMasteryXp(
  snapshot: CompletionSnapshot,
  skill: SkillSnapshot,
  act: MasteryActionSnapshot,
  mods: SimModifiers,
  intervalMsOverride?: number
): number {
  const counts = masteryFormulaCounts(skill);
  const rawMs =
    intervalMsOverride ??
    rawActionIntervalMs(skill, act, mods, snapshot.globalModifiers.halveSkillInterval, {
      level: act.masteryLevel,
      globalMods: snapshot.globalModifiers,
    });
  const modifiedIntervalMs = masteryXpIntervalMs(
    skill.id,
    act,
    rawMs,
    skill.masteryModifiedIntervalMs
  );
  return masteryXpPerAction({
    unlockedActions: counts.unlockedActions,
    totalCurrentMasteryLevels: counts.totalCurrentLevels,
    trueMaxMasteryLevels: counts.trueTotalActions * BASE_GAME_MASTERY_CAP,
    trueTotalActions: counts.trueTotalActions,
    actionMasteryLevel: act.masteryLevel,
    modifiedIntervalMs,
    masteryXpModPct:
      skill.masteryXpModPct +
      mods.globalMasteryXpPct +
      (mods.skillMasteryBonusPct[skill.id] ?? 0),
    skillLevel:
      skill.xp >= LEVEL_99_XP
        ? BASE_GAME_MASTERY_CAP
        : Math.min(BASE_GAME_MASTERY_CAP - 1, skill.level),
    halveMasteryXp: snapshot.globalModifiers.halveMasteryXp,
  }).actionMasteryXp;
}

/** Expected gem drops per Mining action from the live-weighted snapshot gem sources. */
function miningGemOutputs(snapshot: CompletionSnapshot): Quantities {
  const cached = miningGemCache.get(snapshot);
  if (cached) return cached;
  const gems: Record<string, number> = {};
  for (const item of Object.values(snapshot.items)) {
    for (const source of item.sources) {
      if (source.kind !== "skill" || source.sourceId !== MINING_ID || source.sourceName !== "Mining: Gem drop") {
        continue;
      }
      addQuantity(gems, item.id, source.probability * source.quantity);
    }
  }
  miningGemCache.set(snapshot, gems);
  return gems;
}

/** Conditional gem distribution for one guaranteed Mining gem roll, normalized to probability 1. */
export function miningGemDropTable(snapshot: CompletionSnapshot): Quantities {
  const weights = snapshot.skillCatalog?.miningGemWeights ?? [];
  const totalWeight = weights.reduce((sum, entry) => sum + Math.max(0, entry.weight), 0);
  const result: Record<string, number> = {};
  if (totalWeight > 0) {
    for (const entry of weights) {
      addQuantity(result, entry.itemId, Math.max(0, entry.weight) / totalWeight);
    }
    return result;
  }
  const gems = miningGemOutputs(snapshot);
  let total = 0;
  for (const id in gems) total += gems[id]!;
  if (total > 0) {
    for (const id in gems) addQuantity(result, id, gems[id]! / total);
  }
  return result;
}

/** Expected item byproducts attributed to one Firemaking log action. */
function firemakingByproducts(snapshot: CompletionSnapshot, act: MasteryActionSnapshot): Quantities {
  const result: Record<string, number> = {};
  const primary = `Firemaking: ${act.name}`;
  const secondary = `Firemaking secondary: ${act.name}`;
  for (const item of Object.values(snapshot.items)) {
    for (const source of item.sources) {
      if (
        source.kind === "skill" &&
        source.sourceId === FIREMAKING_ID &&
        (source.sourceName === primary || source.sourceName === secondary)
      ) {
        addQuantity(result, item.id, source.probability * source.quantity);
      }
    }
  }
  return result;
}

/** Expected Woodcutting random-product drops per action cycle. */
function woodcuttingRandomOutputs(snapshot: CompletionSnapshot): Quantities {
  const result: Record<string, number> = {};
  for (const item of Object.values(snapshot.items)) {
    for (const source of item.sources) {
      if (
        source.kind === "skill" &&
        source.sourceId === WOODCUTTING_ID &&
        source.sourceName === "Woodcutting: Random product"
      ) {
        addQuantity(result, item.id, source.probability * source.quantity);
      }
    }
  }
  return result;
}

/**
 * Ordinary Mining action batch: ore output, current gem expectation, Mining XP and rock downtime.
 */
export function miningActionBatch(
  snapshot: CompletionSnapshot,
  skill: SkillSnapshot,
  act: MasteryActionSnapshot,
  mods: SimModifiers = emptySimModifiers()
): SkillingActionBatch | undefined {
  if (skill.id !== MINING_ID || act.levelReq > skill.level) return undefined;
  const intervalMs = actionIntervalMs(snapshot, skill, act, mods);
  const outputs: Record<string, number> = {};
  if (act.productId) {
    addQuantity(outputs, act.productId, actionOutputQuantity(skill, act, mods));
  }
  if (act.giveGems) {
    const gems = miningGemOutputs(snapshot);
    const doubling = actionDoublingMultiplier(skill, act, mods);
    for (const id in gems) addQuantity(outputs, id, gems[id]! * doubling);
  }
  return {
    intervalMs,
    hours: intervalMs / 3_600_000,
    xp: { [skill.id]: actionXp(snapshot, skill, act, mods) },
    outputs,
    inputs: {},
    gp: 0,
    gpCost: 0,
  };
}

/**
 * Plain Fishing action batch: area access, fish-roll success, raw fish, Fishing XP and Barbarian Strength XP.
 */
export function fishingActionBatch(
  snapshot: CompletionSnapshot,
  skill: SkillSnapshot,
  act: MasteryActionSnapshot,
  mods: SimModifiers = emptySimModifiers()
): SkillingActionBatch | undefined {
  if (skill.id !== FISHING_ID || act.levelReq > skill.level) return undefined;
  const area = fishingAreaForAction(snapshot, act);
  let fishChance = 1;
  let junkChance = 0;
  if (area) {
    if (!fishingAreaAccessible(snapshot, area)) return undefined;
    const chances = fishingActionChances(snapshot, skill, act, area,
      snapshot.globalModifiers.fishingSpecialShiftPct + mods.fishingSpecialBonusPct);
    if (!chances) return undefined;
    fishChance = chances.fish;
    junkChance = chances.junk;
  }
  const intervalMs = actionIntervalMs(snapshot, skill, act, mods);
  const outputs: Record<string, number> = {};
  if (act.productId) {
    addQuantity(outputs, act.productId, actionOutputQuantity(skill, act, mods) * fishChance);
  }
  const xp: Record<string, number> = {
    [skill.id]: actionXp(snapshot, skill, act, mods, 0, 1 - junkChance) +
      modifyXp(1, skillXpPct(skill, mods), snapshot.globalModifiers.halveSkillXp) * junkChance,
  };
  const strengthXp = STRENGTH_XP_BY_FISH[act.id];
  const strength = snapshot.skills["melvorD:Strength"];
  if (strengthXp && strength) {
    const strengthPct = skillXpPct(strength, mods);
    addQuantity(
      xp,
      "melvorD:Strength",
      modifyXp(strengthXp, strengthPct, snapshot.globalModifiers.halveSkillXp) * fishChance
    );
  }
  return {
    intervalMs,
    hours: intervalMs / 3_600_000,
    xp,
    outputs,
    inputs: {},
    gp: 0,
    gpCost: 0,
    fishChance,
  };
}

/** Generic current batch for an ordinary skilling action with optional primary product override. */
function ordinaryActionBatch(
  snapshot: CompletionSnapshot,
  skill: SkillSnapshot,
  act: MasteryActionSnapshot,
  mods: SimModifiers,
  productId?: string,
  factor = 1
): SkillingActionBatch {
  const intervalMs = actionIntervalMs(snapshot, skill, act, mods);
  const synergy = skill.id === CRAFTING_ID && isDragonhideCraft(act) && snapshot.activeSummoningSynergyKey === PIG_MONKEY_SYNERGY
    ? resolveSummoningSynergy(snapshot, PIG_MONKEY_SYNERGY, "melvorF:Monkey", "melvorF:Pig", mods)
    : undefined;
  const rawInputs = rawActionInputs(skill, act, mods, !!synergy);
  const preservation = preservationRatio(
    skill,
    mods,
    actionMasteryPreservationDelta(skill.id, act.masteryLevel)
  );
  const inputs = preservedInputs(rawInputs, preservation);
  const outputs: Record<string, number> = {};
  if (productId) addQuantity(outputs, productId, actionOutputQuantity(skill, act, mods) * factor);
  const xp: Record<string, number> = { [skill.id]: actionXp(snapshot, skill, act, mods, 0, factor) };
  if (synergy) {
    const use = summoningSynergyUse(snapshot, synergy, intervalMs, 2, 1, mods);
    for (const id in use.inputs) addQuantity(inputs, id, use.inputs[id]!);
    addQuantity(xp, SUMMONING_ID, use.xp);
  }
  return {
    intervalMs,
    hours: intervalMs / 3_600_000,
    xp,
    outputs,
    inputs,
    ...(Object.keys(rawInputs).length > 0 ? { firstBatchInputs: rawInputs } : {}),
    gp: 0,
    gpCost: 0,
  };
}

/** Recipe action whose primary product must be resolved from Herblore's actual mastery tier. */
function herbloreProductId(snapshot: CompletionSnapshot, act: MasteryActionSnapshot): string | undefined {
  if (!act.potionIds || act.potionIds.length === 0) return act.productId;
  const thresholds = snapshot.skillCatalog?.herbloreTierMasteryLevels ?? [1, 20, 50, 90];
  let index = 0;
  for (let i = 0; i < thresholds.length; i += 1) {
    if ((thresholds[i] ?? Infinity) <= act.masteryLevel) index = i;
  }
  return act.potionIds[Math.min(index, act.potionIds.length - 1)];
}

/** Whether a Cooking recipe's shop-upgraded category has been purchased on this save. */
function cookingCategoryUnlocked(snapshot: CompletionSnapshot, act: MasteryActionSnapshot): boolean {
  if (!act.category || act.category === "melvorD:Fire") return true;
  const entries = (snapshot.shopCatalog ?? []).filter((entry) =>
    entry.modifiers.some((modifier) => modifier.categoryId === act.category)
  );
  if (entries.length === 0) return true;
  const purchased = new Set(snapshot.shopPurchasedIds);
  return entries.some((entry) => purchased.has(entry.id));
}

/** Current Cooking action batch: success split, perfect food, known burnt output, XP and ingredients. */
function cookingActionBatch(
  snapshot: CompletionSnapshot,
  skill: SkillSnapshot,
  act: MasteryActionSnapshot,
  mods: SimModifiers
): SkillingActionBatch | undefined {
  if (!cookingCategoryUnlocked(snapshot, act)) return undefined;
  if (!act.productId) return undefined;
  const intervalMs = actionIntervalMs(snapshot, skill, act, mods);
  const rawInputs = rawActionInputs(skill, act, mods);
  const preservation = preservationRatio(skill, mods, 0);
  const inputs: Record<string, number> = { ...preservedInputs(rawInputs, preservation) };
  const firstBatchInputs: Record<string, number> = { ...rawInputs };
  const pigMole = snapshot.activeSummoningSynergyKey === "melvorF:Mole|melvorF:Pig";
  const success = cookingSuccessRatio(act.successChancePct, mods.successfulCookChancePct ?? 0, pigMole);
  const perfectPct = Math.max(0, Math.min(100, (act.perfectChancePct ?? 0) + (mods.perfectCookChancePct ?? 0)));
  const perfect = perfectPct / 100;
  const outputQty = actionOutputQuantity(skill, act, mods);
  const outputs: Record<string, number> = {};
  addQuantity(outputs, act.productId, outputQty * success * (1 - perfect));
  if (act.perfectProductId) addQuantity(outputs, act.perfectProductId, outputQty * success * perfect);
  if (pigMole) addQuantity(outputs, "melvorD:Coal_Ore", 100 * (1 - success));
  const xp: Record<string, number> = {
    [skill.id]: actionXp(snapshot, skill, act, mods, 0, success) +
      modifyXp(1, skillXpPct(skill, mods), snapshot.globalModifiers.halveSkillXp) * (1 - success),
  };
  if (pigMole) {
    const synergy = resolveSummoningSynergy(snapshot, "melvorF:Mole|melvorF:Pig", "melvorF:Pig", "melvorF:Mole", mods);
    if (!synergy) return undefined;
    const use = summoningSynergyUse(snapshot, synergy, intervalMs, 2, 1, mods);
    for (const id in use.inputs) addQuantity(inputs, id, use.inputs[id]!);
    addQuantity(firstBatchInputs, synergy.primary.productId, 2);
    addQuantity(firstBatchInputs, synergy.secondary.productId, 1);
    addQuantity(xp, SUMMONING_ID, use.xp);
  }
  return {
    intervalMs,
    hours: intervalMs / 3_600_000,
    xp,
    outputs,
    inputs,
    ...(Object.keys(firstBatchInputs).length > 0 ? { firstBatchInputs } : {}),
    gp: 0,
    gpCost: 0,
  };
}

/** Mastery percentage cost reduction for synthetic Summoning snapshots without captured live modifiers. */
function fallbackSummoningCostPct(masteryLevel: number): number {
  return Math.min(80, 5 * (Math.floor(masteryLevel / 10) + (masteryLevel >= 99 ? 1 : 0)));
}

/** Summoning use-time discounts; captured live modifiers win over the bare synthetic mastery fallback. */
function summoningCostState(act: MasteryActionSnapshot): {
  shardPct: number;
  nonShardPct: number;
  flatShardCost: number;
  disableNonShardItemReduction: boolean;
  captured: boolean;
} {
  const live = act.summoningCostModifiers;
  if (live) {
    return {
      shardPct: live.shardCostReductionPct ?? 0,
      nonShardPct: live.nonShardCostReductionPct ?? 0,
      flatShardCost: live.flatShardCost ?? 0,
      disableNonShardItemReduction: Boolean(live.disableNonShardItemReduction),
      captured: true,
    };
  }
  const pct = fallbackSummoningCostPct(act.masteryLevel);
  return {
    shardPct: pct,
    nonShardPct: pct,
    flatShardCost: -(Number(act.masteryLevel >= 50) + Number(act.masteryLevel >= 99)),
    disableNonShardItemReduction: false,
    captured: false,
  };
}

/** Applies a Summoning percentage reduction and ceiling to a neutral base cost. */
function reducedSummoningCost(baseQuantity: number, reductionPct: number): number {
  const pct = Math.min(80, Math.max(0, reductionPct));
  return Math.max(1, Math.ceil(baseQuantity * (1 - pct / 100)));
}

/** Current Summoning tablet-create batches, one for each available non-shard ingredient choice. */
export function* currentSummoningMethods(
  snapshot: CompletionSnapshot,
  skill: SkillSnapshot,
  act: MasteryActionSnapshot,
  mods: SimModifiers
): Generator<CurrentMethod> {
  if (!skill.unlocked || act.levelReq > skill.level || !act.productId) return;
  const count = snapshot.summoningMarks?.find((mark) => mark.id === act.id)?.count ??
    snapshot.summoningMarkCounts[act.id];
  if (count !== undefined && count < 1) return;
  // Absent metadata means the ingredient alternatives are unknown; do not turn it into a free recipe.
  if (act.nonShardOptions === undefined) return;
  const cost = summoningCostState(act);
  const intervalMs = actionIntervalMs(snapshot, skill, act, mods);
  const preservation = preservationRatio(skill, mods, 0);
  const outputQty = actionOutputQuantity(skill, act, mods);
  const xp = { [skill.id]: actionXp(snapshot, skill, act, mods) };
  const masteryByAction = { [act.id]: actionMasteryXp(snapshot, skill, act, mods) };

  const fixedRaw: Record<string, number> = {};
  for (const input of act.inputs) {
    const isShard = input.itemId.includes("Summoning_Shard");
    const quantity = isShard
      ? Math.max(
          1,
          Math.ceil(input.quantity * (1 - Math.min(80, Math.max(0, cost.shardPct)) / 100)) +
            cost.flatShardCost
        )
      : reducedSummoningCost(input.quantity, cost.nonShardPct);
    addQuantity(fixedRaw, input.itemId, quantity);
  }
  let gpCost = 0;
  const fixedCurrencyItems: Record<string, number> = {};
  for (const currency of act.currencyCosts ?? []) {
    const quantity = reducedSummoningCost(currency.quantity, cost.nonShardPct);
    if (currency.currencyId === "melvorD:GP") gpCost += quantity;
    else addQuantity(fixedCurrencyItems, currency.currencyId, quantity);
  }

  const options =
    act.nonShardOptions.length > 0
      ? act.nonShardOptions
      : [undefined];
  for (const option of options) {
    const rawCosts = cloneQuantities(fixedRaw);
    if (option) {
      const item = snapshot.items[option.itemId];
      let quantity = option.quantity;
      const pct = cost.disableNonShardItemReduction ? 0 : cost.nonShardPct;
      if (pct !== 0) {
        const salePrice = Math.max(20, item?.sellsForGp ?? 0);
        const rawQuantity = 1000 / salePrice;
        quantity = Math.max(1, Math.ceil(rawQuantity * (1 - Math.min(80, Math.max(0, pct)) / 100)));
      } else if (!cost.captured && pct === 0) {
        quantity = Math.max(1, Math.ceil(option.quantity));
      }
      if (!(quantity > 0)) continue;
      addQuantity(rawCosts, option.itemId, quantity);
    }
    const inputs = preservedInputs(rawCosts, preservation);
    for (const id in fixedCurrencyItems) addQuantity(inputs, id, fixedCurrencyItems[id]!);
    const optionName = option ? snapshot.items[option.itemId]?.name ?? option.itemId : undefined;
    const suffix = option ? option.itemId : "none";
    yield {
      id: `skill:${skill.id}:${act.id}:${suffix}`,
      name: `${skill.name}: ${act.name}${optionName ? ` (${optionName})` : ""}`,
      setup: [
        `${act.name} tablet batch`,
        ...(optionName ? [`Non-shard ingredient: ${optionName}`] : ["No non-shard ingredient"]),
      ],
      leadSkillIds: [skill.id],
      hours: intervalMs / 3_600_000,
      lane: "active",
      xp,
      outputs: { [act.productId]: outputQty },
      inputs,
      ...(Object.keys(rawCosts).length > 0 || Object.keys(fixedCurrencyItems).length > 0
        ? { firstBatchInputs: { ...rawCosts, ...fixedCurrencyItems } }
        : {}),
      gp: 0,
      gpCost,
      idleSafe: true,
      masteryByAction,
      skillPetRolls: skillPetRoll(skill, act.id, intervalMs),
      sourceKind: "skill",
      sourceId: skill.id,
      minimumLevels: { [skill.id]: act.levelReq },
    };
  }
}

/** Current built Agility course: all built obstacles run as one sequential cycle. */
function* agilityMethods(
  snapshot: CompletionSnapshot,
  skill: SkillSnapshot,
  mods: SimModifiers
): Generator<CurrentMethod> {
  const built = activeBuiltCourseIds(snapshot);
  const obstacles = (snapshot.agilityCatalog?.obstacles ?? []).filter((obstacle) => built.has(obstacle.id));
  if (obstacles.length === 0) return;
  let totalMs = 0;
  let totalXp = 0;
  let totalGp = 0;
  let maxLevel = 1;
  const names: string[] = [];
  const rolls: NonNullable<CurrentMethod["skillPetRolls"]> = [];
  const masteryByAction: Record<string, number> = {};
  for (const obstacle of obstacles) {
    const act = skill.masteryActions.find((candidate) => candidate.id === obstacle.id);
    if (!act || obstacle.level > skill.level) return;
    const intervalMs = actionIntervalMs(snapshot, skill, act, mods);
    masteryByAction[act.id] = actionMasteryXp(snapshot, skill, act, mods);
    totalMs += intervalMs;
    totalXp += modifyXp(
      obstacle.baseXp,
      skillXpPct(skill, mods),
      snapshot.globalModifiers.halveSkillXp
    );
    totalGp += agilityObstacleGp(snapshot, obstacle, mods);
    maxLevel = Math.max(maxLevel, obstacle.level);
    names.push(obstacle.name);
    rolls.push(...skillPetRoll(skill, obstacle.id, intervalMs));
  }
  if (!(totalMs > 0)) return;
  yield {
    id: `skill:${skill.id}:built-course`,
    name: `${skill.name}: Built obstacle course`,
    setup: names,
    leadSkillIds: [skill.id],
    hours: totalMs / 3_600_000,
    lane: "active",
    xp: { [skill.id]: totalXp },
    outputs: {},
    inputs: {},
    gp: totalGp,
    gpCost: 0,
    idleSafe: true,
    masteryByAction,
    skillPetRolls: rolls,
    sourceKind: "skill",
    sourceId: skill.id,
    minimumLevels: { [skill.id]: maxLevel },
  };
}

/** Current Woodcutting selections: each unlocked tree alone and the optimal concurrent tree sets. */
function* woodcuttingMethods(
  snapshot: CompletionSnapshot,
  skill: SkillSnapshot,
  mods: SimModifiers
): Generator<CurrentMethod> {
  const treeLimit = Math.max(1, Math.floor(snapshot.globalModifiers.woodcuttingTreeLimit));
  interface TreeOption {
    act: MasteryActionSnapshot;
    intervalMs: number;
    intervalSec: number;
    xpPerAct: number;
    outputQty: number;
    masteryXp: number;
  }
  const trees: TreeOption[] = [];
  for (const act of skill.masteryActions) {
    if (act.levelReq > skill.level) continue;
    const intervalMs = actionIntervalMs(snapshot, skill, act, mods);
    trees.push({
      act,
      intervalMs,
      intervalSec: intervalMs / 1000,
      xpPerAct: actionXp(snapshot, skill, act, mods),
      outputQty: actionOutputQuantity(skill, act, mods),
      masteryXp: actionMasteryXp(snapshot, skill, act, mods),
    });
  }
  if (trees.length === 0) return;
  const randomOutputs = woodcuttingRandomOutputs(snapshot);
  const selected = new Map<string, TreeOption[]>();
  const addSelection = (items: TreeOption[]): void => {
    if (items.length === 0 || items.length > treeLimit) return;
    const unique = [...new Map(items.map((item) => [item.act.id, item])).values()];
    const key = unique.map((item) => item.act.id).sort().join("+");
    if (!selected.has(key)) selected.set(key, unique);
  };
  for (const tree of trees) addSelection([tree]);
  if (treeLimit >= 2) {
    for (const anchor of trees) {
      const eligible = trees.filter((tree) => tree.intervalSec <= anchor.intervalSec);
      if (eligible.length >= 2) addSelection(bestMultiTreeSelection(eligible, treeLimit).trees);
    }
    for (const target of trees) {
      for (const anchor of trees) {
        if (anchor.intervalSec < target.intervalSec) continue;
        const fillers = trees
          .filter((tree) => tree.act.id !== target.act.id && tree.intervalSec <= anchor.intervalSec)
          .sort((a, b) => b.xpPerAct - a.xpPerAct)
          .slice(0, treeLimit - 1);
        addSelection([target, ...fillers]);
      }
    }
  }
  for (const [key, choice] of selected) {
    const intervalMs = Math.max(...choice.map((tree) => tree.intervalMs));
    const outputs: Record<string, number> = cloneQuantities(randomOutputs);
    const masteryByAction: Record<string, number> = {};
    let xp = 0;
    for (const tree of choice) {
      if (tree.act.productId) addQuantity(outputs, tree.act.productId, tree.outputQty);
      xp += tree.xpPerAct;
      masteryByAction[tree.act.id] = tree.masteryXp;
    }
    const names = choice.map((tree) => tree.act.name);
    yield {
      id: `skill:${skill.id}:${key}`,
      name: `${skill.name}: ${names.join(" + ")}`,
      setup: names,
      leadSkillIds: [skill.id],
      hours: intervalMs / 3_600_000,
      lane: "active",
      xp: { [skill.id]: xp },
      outputs,
      inputs: {},
      gp: 0,
      gpCost: 0,
      idleSafe: true,
      masteryByAction,
      skillPetRolls: choice.flatMap((tree) => skillPetRoll(skill, tree.act.id, intervalMs)),
      sourceKind: "skill",
      sourceId: skill.id,
      minimumLevels: {
        [skill.id]: Math.max(...choice.map((tree) => tree.act.levelReq)),
      },
    };
  }
}

/** Current Farming crop batches with all available category plots running concurrently. */
function* farmingMethods(
  snapshot: CompletionSnapshot,
  skill: SkillSnapshot,
  mods: SimModifiers,
  config: EstimatorConfig
): Generator<CurrentMethod> {
  for (const act of skill.masteryActions) {
    if (act.levelReq > skill.level) continue;
    const batch = currentFarmingCropBatch(snapshot, skill, act, mods, config.dailyUptimeHours);
    if (!batch) continue;
    const outputs: Record<string, number> = {};
    if (act.productId) addQuantity(outputs, act.productId, batch.harvestQty * batch.plots);
    const inputs: Record<string, number> = {};
    if (batch.seedItemId) {
      addQuantity(inputs, batch.seedItemId, batch.netSeedsPerHarvest * batch.plots);
    }
    const firstBatchInputs: Record<string, number> = {};
    if (batch.seedItemId) {
      addQuantity(firstBatchInputs, batch.seedItemId, batch.seedCostQty * batch.plots);
    }
    yield {
      id: `skill:${skill.id}:${act.id}`,
      name: `${skill.name}: ${act.name} (${batch.plots} ${batch.plots === 1 ? "plot" : "plots"})`,
      setup: [`${batch.plots} parallel ${act.category?.replace("melvorD:", "") ?? "Farming"} plots`],
      leadSkillIds: [skill.id],
      hours: batch.growthHours,
      lane: "passive",
      xp: { [skill.id]: batch.xpPerHarvest * batch.plots },
      outputs,
      inputs,
      ...(Object.keys(firstBatchInputs).length > 0 ? { firstBatchInputs } : {}),
      gp: 0,
      gpCost: 0,
      idleSafe: true,
      masteryByAction: { [act.id]: batch.actionMxpPerHarvest * batch.plots },
      activityHours: Math.min(0.25, batch.growthHours * 0.008),
      skillPetRolls: skillPetRoll(
        skill,
        act.id,
        batch.baseGrowthHours * 3_600_000,
        batch.plots
      ),
      sourceKind: "skill",
      sourceId: skill.id,
      minimumLevels: { [skill.id]: act.levelReq },
    };
  }
}

/** Shared generator gating and ordinary action enumeration for one non-combat skill. */
function* skillMethods(
  snapshot: CompletionSnapshot,
  skill: SkillSnapshot,
  mods: SimModifiers,
  config: EstimatorConfig
): Generator<CurrentMethod> {
  if (skill.id === FARMING_ID) {
    yield* farmingMethods(snapshot, skill, mods, config);
    return;
  }
  if (skill.id === TOWNSHIP_ID) {
    const tick = currentTownshipTick(snapshot, skill, mods);
    yield {
      id: `skill:${skill.id}:tick`,
      name: `${skill.name}: Hourly passive tick`,
      setup: ["Collect Township taxes and XP each hourly tick"],
      leadSkillIds: [skill.id],
      hours: 1,
      lane: "passive",
      xp: { [skill.id]: tick.xp },
      outputs: {},
      inputs: {},
      gp: tick.gp,
      gpCost: 0,
      idleSafe: true,
      activityHours: tick.activityHours,
      sourceKind: "skill",
      sourceId: skill.id,
    };
    return;
  }
  if (skill.id === AGILITY_ID) {
    yield* agilityMethods(snapshot, skill, mods);
    return;
  }
  if (skill.id === WOODCUTTING_ID) {
    yield* woodcuttingMethods(snapshot, skill, mods);
    return;
  }
  if (skill.id === THIEVING_ID) return;

  for (const act of skill.masteryActions) {
    if (act.levelReq > skill.level) continue;
    const masteryByAction = skill.hasMastery
      ? { [act.id]: actionMasteryXp(snapshot, skill, act, mods) }
      : undefined;
    if (skill.id === FISHING_ID) {
      const batch = fishingActionBatch(snapshot, skill, act, mods);
      if (!batch) continue;
      yield {
        id: `skill:${skill.id}:${act.id}`,
        name: `${skill.name}: ${act.name}`,
        setup: [act.name],
        leadSkillIds: [skill.id],
        hours: batch.hours,
        lane: "active",
        xp: batch.xp,
        outputs: batch.outputs,
        inputs: batch.inputs,
        gp: batch.gp,
        gpCost: batch.gpCost,
        idleSafe: true,
        ...(masteryByAction ? { masteryByAction } : {}),
        skillPetRolls: skillPetRoll(skill, act.id, batch.intervalMs),
        sourceKind: "skill",
        sourceId: skill.id,
        minimumLevels: { [skill.id]: act.levelReq },
      };
      continue;
    }
    if (skill.id === MINING_ID) {
      const batch = miningActionBatch(snapshot, skill, act, mods);
      if (!batch) continue;
      yield {
        id: `skill:${skill.id}:${act.id}`,
        name: `${skill.name}: ${act.name}`,
        setup: [act.name],
        leadSkillIds: [skill.id],
        hours: batch.hours,
        lane: "active",
        xp: batch.xp,
        outputs: batch.outputs,
        inputs: batch.inputs,
        gp: batch.gp,
        gpCost: batch.gpCost,
        idleSafe: true,
        ...(masteryByAction ? { masteryByAction } : {}),
        skillPetRolls: skillPetRoll(skill, act.id, batch.intervalMs),
        sourceKind: "skill",
        sourceId: skill.id,
        minimumLevels: { [skill.id]: act.levelReq },
      };
      continue;
    }
    if (skill.id === SUMMONING_ID) {
      yield* currentSummoningMethods(snapshot, skill, act, mods);
      continue;
    }
    if (skill.id === COOKING_ID) {
      const batch = cookingActionBatch(snapshot, skill, act, mods);
      if (!batch) continue;
      yield {
        id: `skill:${skill.id}:${act.id}`,
        name: `${skill.name}: ${act.name}`,
        setup: [act.name],
        leadSkillIds: [skill.id],
        hours: batch.hours,
        lane: "active",
        xp: batch.xp,
        outputs: batch.outputs,
        inputs: batch.inputs,
        ...(batch.firstBatchInputs ? { firstBatchInputs: batch.firstBatchInputs } : {}),
        gp: batch.gp,
        gpCost: batch.gpCost,
        idleSafe: true,
        ...(masteryByAction ? { masteryByAction } : {}),
        skillPetRolls: skillPetRoll(skill, act.id, batch.intervalMs),
        sourceKind: "skill",
        sourceId: skill.id,
        minimumLevels: { [skill.id]: act.levelReq },
      };
      continue;
    }
    if (skill.id === FIREMAKING_ID) {
      const hasBonfirePot =
        (snapshot.items["melvorF:Controlled_Heat_Potion_IV"]?.bankQty ?? 0) > 0 ||
        (snapshot.items["melvorF:Controlled_Heat_Potion_III"]?.bankQty ?? 0) > 0;
      const bonfirePct = (act.bonfireXpBonusPct ?? 0) * (hasBonfirePot ? 1 : 0.5);
      const batch = ordinaryActionBatch(snapshot, skill, act, mods, undefined, 1);
      const xp: Record<string, number> = {
        ...batch.xp,
        [skill.id]: actionXp(snapshot, skill, act, mods, bonfirePct),
      };
      const outputs = cloneQuantities(batch.outputs);
      const byproducts = firemakingByproducts(snapshot, act);
      for (const id in byproducts) addQuantity(outputs, id, byproducts[id]!);
      yield {
        id: `skill:${skill.id}:${act.id}`,
        name: `${skill.name}: ${act.name}`,
        setup: [act.name, `${bonfirePct > 0 ? "Estimated bonfire" : "No bonfire"} XP bonus`],
        leadSkillIds: [skill.id],
        hours: batch.hours,
        lane: "active",
        xp,
        outputs,
        inputs: batch.inputs,
        ...(batch.firstBatchInputs ? { firstBatchInputs: batch.firstBatchInputs } : {}),
        gp: 0,
        gpCost: 0,
        idleSafe: true,
        ...(masteryByAction ? { masteryByAction } : {}),
        skillPetRolls: skillPetRoll(skill, act.id, batch.intervalMs),
        sourceKind: "skill",
        sourceId: skill.id,
        minimumLevels: { [skill.id]: act.levelReq },
      };
      continue;
    }
    if (skill.id === ASTROLOGY_ID) {
      const batch = ordinaryActionBatch(snapshot, skill, act, mods);
      addQuantity(
        batch.outputs,
        "melvorF:Stardust",
        (snapshot.astrologyRandomItems?.stardustPerAction ?? 0.05)
      );
      addQuantity(
        batch.outputs,
        "melvorF:Golden_Stardust",
        (snapshot.astrologyRandomItems?.goldenStardustPerAction ?? 0.005)
      );
      yield {
        id: `skill:${skill.id}:${act.id}`,
        name: `${skill.name}: ${act.name}`,
        setup: [act.name],
        leadSkillIds: [skill.id],
        hours: batch.hours,
        lane: "active",
        xp: batch.xp,
        outputs: batch.outputs,
        inputs: batch.inputs,
        gp: 0,
        gpCost: 0,
        idleSafe: true,
        ...(masteryByAction ? { masteryByAction } : {}),
        skillPetRolls: skillPetRoll(skill, act.id, batch.intervalMs),
        sourceKind: "skill",
        sourceId: skill.id,
        minimumLevels: { [skill.id]: act.levelReq },
      };
      continue;
    }
    const productId = skill.id === HERBLORE_ID ? herbloreProductId(snapshot, act) : act.productId;
    if (act.alternativeCosts && act.alternativeCosts.length > 0) {
      for (const alternative of act.alternativeCosts) {
        const alternativeAct: MasteryActionSnapshot = {
          ...act,
          inputs: [...act.inputs, ...alternative.itemCosts],
          productQty: act.productQty * alternative.quantityMultiplier,
        };
        const batch = ordinaryActionBatch(snapshot, skill, alternativeAct, mods, productId);
        const optionNames = alternative.itemCosts
          .map((cost) => snapshot.items[cost.itemId]?.name ?? cost.itemId)
          .join(" + ");
        const suffix = alternative.itemCosts
          .map((cost) => `${cost.itemId}:${cost.quantity}x${alternative.quantityMultiplier}`)
          .join("+");
        yield {
          id: `skill:${skill.id}:${act.id}:${suffix}`,
          name: `${skill.name}: ${act.name} (${optionNames})`,
          setup: [`Use ${optionNames} (${alternative.quantityMultiplier}x output)`],
          leadSkillIds: [skill.id],
          hours: batch.hours,
          lane: "active",
          xp: batch.xp,
          outputs: batch.outputs,
          inputs: batch.inputs,
          ...(batch.firstBatchInputs ? { firstBatchInputs: batch.firstBatchInputs } : {}),
          gp: 0,
          gpCost: 0,
          idleSafe: true,
          ...(masteryByAction ? { masteryByAction } : {}),
          skillPetRolls: skillPetRoll(skill, act.id, batch.intervalMs),
          sourceKind: "skill",
          sourceId: skill.id,
          minimumLevels: { [skill.id]: act.levelReq },
        };
      }
      continue;
    }
    if (skill.id === FLETCHING_ID && act.id === "melvorF:Arrow_Shafts" && act.inputs.length === 0) {
      continue;
    }
    const batch = ordinaryActionBatch(snapshot, skill, act, mods, productId);
    yield {
      id: `skill:${skill.id}:${act.id}`,
      name: `${skill.name}: ${act.name}`,
      setup: [act.name],
      leadSkillIds: [skill.id],
      hours: batch.hours,
      lane: "active",
      xp: batch.xp,
      outputs: batch.outputs,
      inputs: batch.inputs,
      ...(batch.firstBatchInputs ? { firstBatchInputs: batch.firstBatchInputs } : {}),
      gp: 0,
      gpCost: 0,
      idleSafe: true,
      ...(masteryByAction ? { masteryByAction } : {}),
      skillPetRolls: skillPetRoll(skill, act.id, batch.intervalMs),
      sourceKind: "skill",
      sourceId: skill.id,
      minimumLevels: { [skill.id]: act.levelReq },
    };
  }
}

/**
 * Enumerates current-save ordinary non-combat skilling batches, optionally limited to affected skills.
 * The snapshot remains complete so every method keeps access to the stock and modifiers it needs.
 */
export function* currentSkillMethods(
  snapshot: CompletionSnapshot,
  config: EstimatorConfig,
  affected?: ReadonlySet<string>,
  mods: SimModifiers = emptySimModifiers()
): Generator<CurrentMethod> {
  for (const skill of Object.values(snapshot.skills)) {
    if (!isBaseId(skill.id) || !skill.unlocked || skill.isCombat || skill.id === THIEVING_ID) continue;
    if (affected && !affected.has(skill.id)) continue;
    yield* skillMethods(snapshot, skill, mods, config);
  }
}
