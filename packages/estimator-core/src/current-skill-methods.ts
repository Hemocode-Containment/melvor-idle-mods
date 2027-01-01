import {
  actionDoublingMultiplier,
  actionOutputQuantity,
  effectiveActionIntervalMs,
  emptySimModifiers,
  masteryXpIntervalMs,
  preservationRatio,
  rawActionIntervalMs,
  agilityCrossings,
  fletchingCrossings,
  fletchingPreservation,
  smithingCrossings,
  smithingCostsSupported,
  woodcuttingCrossings,
  type SimModifiers,
} from "./mastery-sim.ts";
import { currentFarmingCropBatch, currentTownshipTick, passiveStretch, FARMING_PROJECTION_BLOCKER } from "./farming-township-sim.ts";
import {
  BASE_GAME_MASTERY_CAP,
  BASE_PRESERVATION_CAP_PCT,
  bestMultiTreeSelection,
  cookingActionSuccessRatio,
  COOKING_GLOVE_CHARGE,
  FISHING_BASE_INTERVALS,
  perfectCookRatio,
  miningGemChancePct,
  effectiveDoublingMultiplier,
  effectivePreservationRatio,
  fishingAreaAccessible,
  fishingAreaForAction,
  fishingActionChances,
  fishingNetEquipped,
  trenchNetFishChance,
  masteryFormulaCounts,
  masteryXpPerAction,
  modifyXp,
} from "./rates.ts";
import { activeBuiltCourse, agilityObstacleGp } from "./agility.ts";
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
  guaranteedXp?: Quantities;
  guaranteedOutputs?: Quantities;
}

const miningGemCache = new WeakMap<CompletionSnapshot, Quantities>();
const woodcuttingDropCache = new WeakMap<CompletionSnapshot, Quantities | undefined>();

/** Only a ledger refresh guarantees that a retained item table has not been edited in place. */
export function reuseSkillDropTables(previous: CompletionSnapshot, updated: CompletionSnapshot): void {
  const sameItems = previous.items === updated.items;
  // Register only ledger-owned snapshots, not mutable inputs to standalone method generation.
  woodcuttingDropCache.set(updated, sameItems ? woodcuttingDropCache.get(previous) : undefined);
  const gems = sameItems && miningGemCache.get(previous);
  if (gems) miningGemCache.set(updated, gems);
}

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
  if (skillId === SMITHING_ID) return 5 * Math.floor(Math.min(masteryLevel, 80) / 20) + (masteryLevel >= 99 ? 10 : 0);
  if (skillId === FLETCHING_ID) return fletchingPreservation(masteryLevel);
  if (skillId === CRAFTING_ID || skillId === HERBLORE_ID) {
    return Math.max(0, masteryLevel - 1) * 0.2 + (masteryLevel >= 99 ? 5 : 0);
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
    skill.id === AGILITY_ID ? undefined : skill.masteryModifiedIntervalMs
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
    skillLevel: skill.level,
    halveMasteryXp: snapshot.globalModifiers.halveMasteryXp,
  }).actionMasteryXp;
}

/** Remove the temporary equipped Gem Gloves effect from reusable uncharged methods. */
export function unchargedMiningGemBonus(snapshot: CompletionSnapshot): number | undefined {
  const bonus = snapshot.globalModifiers.miningGemChanceBonusPct;
  if (bonus === undefined) return undefined;
  return bonus - (snapshot.items["melvorD:Gem_Gloves"]?.equipped &&
    (snapshot.gemGloveCharges ?? 0) > 0 ? 100 : 0);
}

/** Gem rewards use skill-wide doubling, not the selected rock's mastery bonus. */
export function miningGemDoublingMultiplier(skill: SkillSnapshot, mods: SimModifiers): number {
  return effectiveDoublingMultiplier(
    skill.doublingPct + mods.globalDoublingPct + (mods.skillDoublingBonusPct[skill.id] ?? 0),
    false,
  );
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
  const cached = woodcuttingDropCache.get(snapshot);
  if (cached) return cached;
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
  if (woodcuttingDropCache.has(snapshot)) woodcuttingDropCache.set(snapshot, result);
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
    const doubling = miningGemDoublingMultiplier(skill, mods);
    const capturedBonus = unchargedMiningGemBonus(snapshot);
    const changedChance = capturedBonus === undefined ? undefined
      : miningGemChancePct(capturedBonus + mods.miningGemChanceBonusPct,
          snapshot.globalModifiers.offItemChancePct + mods.offItemChancePct);
    if (changedChance !== undefined) {
      const table = miningGemDropTable(snapshot);
      for (const id in table) addQuantity(outputs, id, table[id]! * changedChance / 100 * doubling);
    } else {
      for (const id in gems) addQuantity(outputs, id, gems[id]! * doubling);
    }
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
  if (!area || !fishingAreaAccessible(snapshot, area)) return undefined;
  const chances = fishingActionChances(snapshot, skill, act, area,
    snapshot.globalModifiers.fishingSpecialShiftPct + mods.fishingSpecialBonusPct);
  if (!chances) return undefined;
  const { fish: fishChance, junk: junkChance, special: specialChance } = chances;
  const intervalMs = actionIntervalMs(snapshot, skill, act, mods);
  const outputs: Record<string, number> = {};
  if (act.productId) {
    addQuantity(outputs, act.productId, actionOutputQuantity(skill, act, mods) * fishChance);
  }
  const netChance = trenchNetFishChance(snapshot, area);
  if (netChance > 0) {
    for (const id of area.fishIds) addQuantity(outputs, id, netChance);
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
    ...(junkChance === 0 ? { guaranteedXp: { [skill.id]: actionXp(snapshot, skill, act, mods) } } : {}),
    ...(fishChance === 1 && specialChance === 0 && act.productId &&
      skill.flatPrimaryQty === 0 && skill.primaryQtyPct === 0 &&
      !(mods.skillFlatBasePrimaryQty[skill.id] ?? 0) &&
      !(mods.skillFlatAdditionalPrimaryQty[skill.id] ?? 0) &&
      !(mods.skillAdditionalProductPct[skill.id] ?? 0)
      ? { guaranteedOutputs: { [act.productId]: Math.floor(act.productQty) } } : {}),
  };
}

/** Only the neutral setup has verified order for Fishing progression crossings. */
function neutralFishingSetup(snapshot: CompletionSnapshot, skill: SkillSnapshot, mods: SimModifiers): boolean {
  const allowedGear: Readonly<Record<string, true>> = {
    "melvorF:Elder_Crown": true, "melvorD:Sunset_Rapier": true, "melvorD:Fishing_Skillcape": true,
  };
  return snapshot.gamemodeId === "melvorD:Standard" && !fishingNetEquipped(snapshot) &&
    !snapshot.activeSummoningSynergyKey && !(snapshot.activePotions?.[skill.id]?.charges ?? 0) &&
    skill.intervalModPct === 0 && skill.flatIntervalModMs === 0 &&
    mods.globalIntervalPct === 0 && !(mods.skillIntervalBonusPct[skill.id] ?? 0) &&
    !(mods.skillFlatIntervalMs[skill.id] ?? 0) && !snapshot.globalModifiers.halveSkillInterval &&
    !Object.values(snapshot.items).some((item) => item.equipped && !item.inactiveSetOnly && !allowedGear[item.id]);
}

function fishingProgressionEvidence(
  snapshot: CompletionSnapshot,
  skill: SkillSnapshot,
  act: MasteryActionSnapshot,
  mods: SimModifiers
): Pick<CurrentMethod, "masteryPerActionRange" | "verifiedCrossing"> {
  const interval = FISHING_BASE_INTERVALS[act.id];
  if (!interval || act.baseIntervalMs !== (interval[0] + interval[1]) / 2 ||
      (act.currentIntervalMs !== undefined && act.currentIntervalMs !== act.baseIntervalMs)) return {};
  const min = actionMasteryXp(snapshot, skill, act, mods, interval[0]);
  const max = actionMasteryXp(snapshot, skill, act, mods, interval[1]);
  if (!(min > 0) || !Number.isFinite(max) || max < min) return {};
  const area = fishingAreaForAction(snapshot, act);
  const verifiedRoll = snapshot.globalModifiers.fishingSpecialShiftPct === 0 && mods.fishingSpecialBonusPct === 0 && (
    (act.id === "melvorD:Raw_Salmon" && area?.id === "melvorD:LemvorPier") ||
    (act.id === "melvorD:Raw_Cave_Fish" && area?.id === "melvorD:TrenchOfDespair" &&
      area.fishChance === 70 && area.junkChance === 28 && area.specialChance === 2)
  );
  const simplePool = !skill.poolBonuses?.some((bonus) => bonus.percent === 25 &&
    bonus.modifiers.some((effect) => effect.modifierId !== "melvorD:cannotFishJunk"));
  return {
    masteryPerActionRange: { min, max },
    ...(verifiedRoll ? { verifiedCrossing: { masteryLevels: [50, 65], poolPcts: simplePool ? [25] : [] } } : {}),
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

/** Active attempts consume glove charges and tablets even when the recipe fails. */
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
  if (snapshot.activeCookingGloveCharges) {
    inputs[COOKING_GLOVE_CHARGE] = 1;
    firstBatchInputs[COOKING_GLOVE_CHARGE] = 1;
  }
  const pigMole = snapshot.activeSummoningSynergyKey === "melvorF:Mole|melvorF:Pig";
  const success = cookingActionSuccessRatio(act, mods.successfulCookChancePct ?? 0, pigMole);
  if (success === undefined) return undefined;
  if (act.perfectProductId && act.perfectCookingEnabled === undefined &&
    act.capturedMasteryLevel !== undefined && act.capturedMasteryLevel !== act.masteryLevel) return undefined;
  const perfect = perfectCookRatio(act, mods.perfectCookChancePct ?? 0);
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
    ...(success === 1 && !pigMole ? {
      guaranteedXp: { [skill.id]: actionXp(snapshot, skill, act, mods) },
      ...(skill.flatPrimaryQty === 0 && skill.primaryQtyPct === 0 &&
        !(mods.skillFlatBasePrimaryQty[skill.id] ?? 0) &&
        !(mods.skillFlatAdditionalPrimaryQty[skill.id] ?? 0) &&
        !(mods.skillAdditionalProductPct[skill.id] ?? 0) &&
        (act.perfectCookingEnabled === false || act.perfectChancePct !== undefined) &&
        (perfect === 0 || perfect === 1)
        ? { guaranteedOutputs: { [perfect === 1 ? act.perfectProductId! : act.productId]: Math.floor(act.productQty) } }
        : {}),
    } : {}),
  };
}

/** Mastery percentage cost reduction for synthetic Summoning snapshots without captured live modifiers. */
function fallbackSummoningCostPct(masteryLevel: number): number {
  return Math.min(80, 5 * (Math.floor(masteryLevel / 10) + (masteryLevel >= 99 ? 1 : 0)));
}

/** Summoning use-time discounts; captured live modifiers win over the bare synthetic mastery fallback. */
function summoningCostState(act: MasteryActionSnapshot, skill: SkillSnapshot, mods: SimModifiers): {
  shardPct: number;
  nonShardPct: number;
  flatShardCost: number;
  disableNonShardItemReduction: boolean;
  captured: boolean;
} {
  const live = act.summoningCostModifiers;
  const oldLevel = act.capturedMasteryLevel ?? act.masteryLevel;
  const oldPool = act.capturedPoolPct ?? (skill.baseMasteryPoolCap > 0 ? 100 * skill.masteryPoolXp / skill.baseMasteryPoolCap : 0);
  const newPool = skill.baseMasteryPoolCap > 0 ? 100 * skill.masteryPoolXp / skill.baseMasteryPoolCap : 0;
  const poolShard = (pct: number): number =>
    act.tier === 1 || act.tier === 2 ? Number(pct >= 25) : act.tier === 3 ? Number(pct >= 95) : 0;
  const masteryShards = (level: number): number => Number(level >= 50) + Number(level >= 99);
  if (live) {
    return {
      shardPct: live.shardCostReductionPct ?? 0,
      nonShardPct: (live.nonShardCostReductionPct ?? 0) +
        fallbackSummoningCostPct(act.masteryLevel) - fallbackSummoningCostPct(oldLevel),
      flatShardCost: (live.flatShardCost ?? 0) - masteryShards(act.masteryLevel) + masteryShards(oldLevel) -
        poolShard(newPool) + poolShard(oldPool) + (mods.flatSummoningShardCost ?? 0),
      disableNonShardItemReduction: Boolean(live.disableNonShardItemReduction),
      captured: true,
    };
  }
  const pct = fallbackSummoningCostPct(act.masteryLevel);
  return {
    shardPct: 0,
    nonShardPct: pct,
    flatShardCost: -masteryShards(act.masteryLevel) - poolShard(newPool) + (mods.flatSummoningShardCost ?? 0),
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
  if (count === undefined || count < 1) return;
  // Absent metadata means the ingredient alternatives are unknown; do not turn it into a free recipe.
  if (act.nonShardOptions === undefined) return;
  const cost = summoningCostState(act, skill, mods);
  const intervalMs = actionIntervalMs(snapshot, skill, act, mods);
  const preservation = preservationRatio(skill, mods, 0);
  // The preservation roll's effect on fixed GP/Slayer Coin costs is not established.
  if (preservation > 0 && (act.currencyCosts?.length ?? 0) > 0) return;
  const oldPool = act.capturedPoolPct ?? (skill.baseMasteryPoolCap > 0 ? 100 * skill.masteryPoolXp / skill.baseMasteryPoolCap : 0);
  const newPool = skill.baseMasteryPoolCap > 0 ? 100 * skill.masteryPoolXp / skill.baseMasteryPoolCap : 0;
  const poolQtyDelta = 10 * (Number(newPool >= 95) - Number(oldPool >= 95));
  const outputQty = actionOutputQuantity(
    { ...skill, flatPrimaryQty: skill.flatPrimaryQty + poolQtyDelta }, act, mods
  );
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
        if (item?.sellsForGp === undefined) continue;
        const salePrice = Math.max(20, item.sellsForGp);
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
      guaranteedOutputs: { [act.productId]: Math.floor(outputQty / actionDoublingMultiplier(skill, act, mods)) },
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

/** Current course rates and its ordered, separately awarded obstacle completions. */
function* agilityMethods(
  snapshot: CompletionSnapshot,
  skill: SkillSnapshot,
  mods: SimModifiers
): Generator<CurrentMethod> {
  const obstacles = activeBuiltCourse(snapshot);
  if (obstacles.length === 0) return;
  const events: CurrentMethod[] = [];
  for (const obstacle of obstacles) {
    const act = skill.masteryActions.find((candidate) => candidate.id === obstacle.id);
    if (!act || obstacle.level > skill.level) return;
    const intervalMs = actionIntervalMs(snapshot, skill, act, mods);
    const gp = agilityObstacleGp(snapshot, obstacle, mods);
    events.push({
      id: `skill:${skill.id}:built-course:${obstacle.id}`,
      name: `${skill.name}: ${obstacle.name}`,
      setup: [obstacle.name],
      leadSkillIds: [skill.id],
      hours: intervalMs / 3_600_000,
      lane: "active",
      xp: { [skill.id]: modifyXp(obstacle.baseXp, skillXpPct(skill, mods), snapshot.globalModifiers.halveSkillXp) },
      outputs: {},
      inputs: {},
      gp,
      guaranteedGp: gp,
      gpCost: 0,
      idleSafe: true,
      masteryByAction: { [act.id]: actionMasteryXp(snapshot, skill, act, mods, intervalMs) },
      verifiedCrossing: agilityCrossings(snapshot, skill, act, mods),
      skillPetRolls: skillPetRoll(skill, obstacle.id, intervalMs),
      sourceKind: "skill",
      sourceId: skill.id,
      minimumLevels: { [skill.id]: obstacle.level },
    });
  }
  const masteryByAction: Record<string, number> = {};
  for (const event of events) Object.assign(masteryByAction, event.masteryByAction);
  const gp = events.reduce((sum, event) => sum + event.gp, 0);
  yield {
    id: `skill:${skill.id}:built-course`,
    name: `${skill.name}: Built obstacle course`,
    setup: obstacles.map((obstacle) => obstacle.name),
    leadSkillIds: [skill.id],
    hours: events.reduce((sum, event) => sum + event.hours, 0),
    lane: "active",
    xp: { [skill.id]: events.reduce((sum, event) => sum + (event.xp[skill.id] ?? 0), 0) },
    outputs: {},
    inputs: {},
    gp,
    guaranteedGp: gp,
    gpCost: 0,
    idleSafe: true,
    masteryByAction,
    skillPetRolls: events.flatMap((event) => event.skillPetRolls ?? []),
    sourceKind: "skill",
    sourceId: skill.id,
    minimumLevels: { [skill.id]: Math.max(...obstacles.map((obstacle) => obstacle.level)) },
    agilityObstacles: events,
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
    const guaranteedOutputs: Record<string, number> = {};
    const masteryByAction: Record<string, number> = {};
    let xp = 0;
    for (const tree of choice) {
      if (tree.act.productId) {
        addQuantity(outputs, tree.act.productId, tree.outputQty);
        addQuantity(guaranteedOutputs, tree.act.productId,
          Math.floor(tree.outputQty / actionDoublingMultiplier(skill, tree.act, mods)));
      }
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
      guaranteedOutputs,
      inputs: {},
      gp: 0,
      gpCost: 0,
      idleSafe: true,
      masteryByAction,
      verifiedCrossing: choice.length === 1 ? woodcuttingCrossings(snapshot, skill, choice[0]!.act, mods) : undefined,
      skillPetRolls: choice.flatMap((tree) => skillPetRoll(skill, tree.act.id, intervalMs)),
      sourceKind: "skill",
      sourceId: skill.id,
      minimumLevels: {
        [skill.id]: Math.max(...choice.map((tree) => tree.act.levelReq)),
      },
    };
  }
}

/** Growth can overlap, but harvests update mastery and pool sequentially. Quote the first plot only. */
function* farmingMethods(
  snapshot: CompletionSnapshot,
  skill: SkillSnapshot,
  mods: SimModifiers,
  config: EstimatorConfig
): Generator<CurrentMethod> {
  const pending = passiveStretch(snapshot, skill, mods).events[0];
  if (pending) {
    yield {
      id: `skill:${skill.id}:saved:${pending.plotId}`,
      name: `${skill.name}: ${pending.kind === "harvest" ? "Harvest" : pending.kind === "plant" ? "Plant" : "Check"} ${pending.plotId}`,
      setup: [pending.instruction], leadSkillIds: [skill.id], hours: pending.wallHours, lane: "passive",
      xp: pending.xp === undefined ? {} : { [skill.id]: pending.xp },
      outputs: pending.productId && pending.quantity !== undefined ? { [pending.productId]: pending.quantity } : {},
      inputs: pending.inputs ?? {}, gp: 0, gpCost: 0, idleSafe: true, sourceKind: "skill", sourceId: skill.id,
      progressionBlocker: FARMING_PROJECTION_BLOCKER,
    };
  }
  for (const act of skill.masteryActions) {
    if (act.levelReq > skill.level) continue;
    const batch = currentFarmingCropBatch(snapshot, skill, act, mods, config.dailyUptimeHours);
    if (!batch) continue;
    const outputs: Record<string, number> = {};
    if (act.productId) addQuantity(outputs, act.productId, batch.harvestQty);
    const inputs: Record<string, number> = {};
    if (batch.seedItemId) {
      addQuantity(inputs, batch.seedItemId, batch.netSeedsPerHarvest);
    }
    const firstBatchInputs: Record<string, number> = {};
    if (batch.seedItemId) {
      addQuantity(firstBatchInputs, batch.seedItemId, batch.seedCostQty);
    }
    yield {
      id: `skill:${skill.id}:${act.id}`,
      name: `${skill.name}: ${act.name} (1 plot)`,
      setup: [
        `Use one of ${batch.plots} empty ${act.category?.replace("melvorD:", "") ?? "Farming"} plots; recheck mastery and pool after harvest.`,
        `Planting requires ${batch.seedCostQty} ${batch.seedItemId}; repeating requires separately funded seeds.`,
      ],
      leadSkillIds: [skill.id],
      hours: batch.growthHours,
      lane: "passive",
      xp: { [skill.id]: batch.xpPerHarvest },
      plantingXp: { [skill.id]: batch.plantingXp },
      progressionBlocker: batch.blocker,
      outputs,
      inputs,
      ...(Object.keys(firstBatchInputs).length > 0 ? { firstBatchInputs } : {}),
      gp: 0,
      gpCost: 0,
      idleSafe: true,
      masteryByAction: { [act.id]: batch.actionMxpPerHarvest },
      activityHours: Math.min(0.25, batch.growthHours * 0.008),
      skillPetRolls: skillPetRoll(skill, act.id, batch.baseGrowthHours * 3_600_000),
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
      xp: tick.xp === undefined ? {} : { [skill.id]: tick.xp },
      progressionBlocker: tick.blocker,
      outputs: {},
      inputs: {},
      gp: 0,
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

  let neutralFishing: boolean | undefined;
  for (const act of skill.masteryActions) {
    if (act.levelReq > skill.level) continue;
    if (skill.id === SMITHING_ID && !smithingCostsSupported(act, mods, snapshot)) continue;
    const masteryByAction = skill.hasMastery
      ? { [act.id]: actionMasteryXp(snapshot, skill, act, mods) }
      : undefined;
    if (skill.id === FISHING_ID) {
      const batch = fishingActionBatch(snapshot, skill, act, mods);
      if (!batch) continue;
      neutralFishing ??= neutralFishingSetup(snapshot, skill, mods);
      yield {
        id: `skill:${skill.id}:${act.id}`,
        name: `${skill.name}: ${act.name}`,
        setup: [act.name],
        leadSkillIds: [skill.id],
        hours: batch.hours,
        lane: "active",
        xp: batch.xp,
        outputs: batch.outputs,
        guaranteedXp: batch.guaranteedXp,
        guaranteedOutputs: batch.guaranteedOutputs,
        ...(neutralFishing ? fishingProgressionEvidence(snapshot, skill, act, mods) : {}),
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
        guaranteedOutputs: act.productId
          ? { [act.productId]: Math.floor(actionOutputQuantity(skill, act, mods) / actionDoublingMultiplier(skill, act, mods)) }
          : {},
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
        guaranteedXp: batch.guaranteedXp,
        guaranteedOutputs: batch.guaranteedOutputs,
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
    const verifiedCrossing = skill.id === FLETCHING_ID ? fletchingCrossings(snapshot, skill, mods, act) :
      skill.id === SMITHING_ID ? smithingCrossings(snapshot, skill, mods, act) : undefined;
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
          guaranteedOutputs: productId
            ? { [productId]: Math.floor(actionOutputQuantity(skill, alternativeAct, mods) / actionDoublingMultiplier(skill, alternativeAct, mods)) }
            : {},
          inputs: batch.inputs,
          ...(batch.firstBatchInputs ? { firstBatchInputs: batch.firstBatchInputs } : {}),
          gp: 0,
          gpCost: 0,
          idleSafe: true,
          ...(masteryByAction ? { masteryByAction } : {}),
          ...(verifiedCrossing ? { verifiedCrossing } : {}),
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
      guaranteedOutputs: productId
        ? { [productId]: Math.floor(actionOutputQuantity(skill, act, mods) / actionDoublingMultiplier(skill, act, mods)) }
        : {},
      inputs: batch.inputs,
      ...(batch.firstBatchInputs ? { firstBatchInputs: batch.firstBatchInputs } : {}),
      gp: 0,
      gpCost: 0,
      idleSafe: true,
      ...(masteryByAction ? { masteryByAction } : {}),
      ...(verifiedCrossing ? { verifiedCrossing } : {}),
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
