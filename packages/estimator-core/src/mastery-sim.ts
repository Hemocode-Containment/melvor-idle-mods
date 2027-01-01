import { simulateFarmingMastery } from "./farming-township-sim.ts";
import { resolveSummoningSynergy, summoningSynergyUse } from "./current-summoning-synergy.ts";
import { dragonhideInputQuantity, isDragonhideCraft, PIG_MONKEY_SYNERGY } from "./dragonhide-cost.ts";
import { acceptsAgilityPair, activeBuiltCourse } from "./agility.ts";
import { verifiedCoalRecipe } from "./smithing-cost.ts";
import { alternativeRecipes, requiresAlternativeCost } from "./snapshot.ts";
import {
  BASE_GAME_MASTERY_CAP,
  BASE_GAME_SKILL_CAP,
  BASE_PRESERVATION_CAP_PCT,
  DEFAULT_THIEVING_PERCEPTION,
  awardsToExceed,
  effectiveDoublingMultiplier,
  effectivePreservationRatio,
  cookingActionSuccessRatio,
  COOKING_CAP_BLOCKER,
  COOKING_GLOVE_BONUS_PCT,
  FISHING_ROLL_BLOCKER,
  evaluateThievingCycleSeconds,
  fishingActionChances,
  fishingAreaAccessible,
  fishingAreaForAction,
  masteryFormulaCounts,
  unlockedMasteryActions,
  masteryTokenPoolXpPerAction,
  masteryXpPerAction,
  modifyInterval,
  modifyXp,
  perfectCookRatio,
  xpForLevel,
  xpToLevel,
} from "./rates.ts";
import type {
  CompletionSnapshot,
  MasteryActionSnapshot,
  MasteryActionStep,
  MasteryPoolTarget,
  SkillMasteryPlan,
  SkillSnapshot,
} from "./types.ts";

export interface SimModifiers {
  globalSkillXpPct: number;
  nonCombatSkillXpPct: number;
  globalMasteryXpPct: number;
  globalIntervalPct: number;
  globalDoublingPct: number;
  globalPreservationPct: number;
  offItemChancePct: number;
  combatDpsBoostPct: number;
  flatAttackIntervalMs: number;
  skillIntervalBonusPct: Record<string, number>;
  skillFlatIntervalMs: Record<string, number>;
  skillXpBonusPct: Record<string, number>;
  skillMasteryBonusPct: Record<string, number>;
  skillDoublingBonusPct: Record<string, number>;
  skillPreservationBonusPct: Record<string, number>;
  skillDoubleItemsFlag: Record<string, boolean>;
  currencyGainPct: number;
  combatAccuracyPct: number;
  combatMinHitFromMaxPct: number;
  meleeAccuracyPct: number;
  meleeMaxHitPct: number;
  rangedAccuracyPct: number;
  rangedMaxHitPct: number;
  magicAccuracyPct: number;
  magicMaxHitPct: number;
  slayerAreaDamagePct: number;
  combatReflectPct: number;
  flatHiddenSkillLevel?: Record<string, number>;
  flatMeleeStrengthBonus?: number;
  flatRangedStrengthBonus?: number;
  flatMagicDamageBonus?: number;
  lifestealPct?: number;
  slayerCoinGainPct: number;
  agilityGpGainPct: number;
  combatGpGainPct: number;
  miningGemChanceBonusPct: number;
  firemakingDiamondChancePct: number;
  noMiningNodeDamageBonusByCategory: Record<string, number>;
  skillAdditionalProductPct: Record<string, number>;
  skillFlatBasePrimaryQty: Record<string, number>;
  skillFlatAdditionalPrimaryQty: Record<string, number>;
  miningBonusCoal: number;
  smithingCoalCostPct: number;
  thievingGpGainPct: number;
  magicDoubleRuneProvision: boolean;
  farmingYieldBonusPct: number;
  foodSavingPct: number;
  potionPreservationPct: number;
  summoningChargePreservationPct: number;
  prayerPointPreservationPct: number;
  elementalRuneChancePct: number;
  multiTreeBonus: number;
  thievingStealthBonus: number;
  fishingSpecialBonusPct: number;
  autoEatBonusPct: number;
  hasSlayerBypass: boolean;
  /** Additional unlocked Summoning synergies (key = sorted `famA|famB`) granted by a counterfactual unlock. */
  unlockedSynergyKeys?: Set<string>;
  /** Percent change to Township building resource costs; negative reduces cost. */
  townshipBuildingCostPct?: number;
  /** Additional damage reduction percentage points (+DR%). */
  damageReductionPct?: number;
  /** Additional flat monster respawn interval delta in ms (negative = faster respawn). */
  monsterRespawnMs?: number;
  /** Additional combat loot doubling chance percentage points. */
  combatLootDoublingPct?: number;
  /** Additional flat Slayer Area effect negation percentage points. */
  slayerAreaNegationFlat?: number;
  /** Additional % damage dealt to Slayer task targets. */
  damageDealtToSlayerTasksPct?: number;
  /** Additional % attack interval modifier in combat (negative = faster). */
  attackIntervalPct?: number;
  /** Whether Diamond Luck potion double-accuracy roll is active. */
  diamondLuckActive?: boolean;
  /** Additional rune preservation percentage points in combat. */
  runePreservationPct?: number;
  /** Additional ammo preservation percentage points in combat. */
  ammoPreservationPct?: number;
  /** Additional flat prayer point cost delta (negative = cheaper prayers). */
  flatPrayerCost?: number;
  /** Additional % prayer point cost modifier (negative = cheaper prayers, e.g. -50 on Prayer Skillcape). */
  prayerPointCostPct?: number;
  /** Additional Cooking success chance percentage points. */
  successfulCookChancePct?: number;
  /** Additional Cooking perfect chance percentage points. */
  perfectCookChancePct?: number;
  /** Additional Thieving area unique drop chance percentage points. */
  thievingAreaUniquePct?: number;
  /** Additional Thieving stun interval percentage modifier (negative = shorter stun). */
  thievingStunIntervalPct?: number;
  /** Additional Mining node respawn interval percentage modifier (negative = faster respawn). */
  miningNodeRespawnIntervalPct?: number;
  /** Additional flat Mining node HP. */
  flatMiningNodeHp?: number;
  /** Additional flat Summoning shard cost delta (negative = fewer shards). */
  flatSummoningShardCost?: number;
  /** Additional flat charges per potion. */
  flatPotionCharges?: number;
  /** Additional skill pet chance percentage modifier. */
  skillPetLocationChancePct?: number;
  /** Skills whose 1->99 leveling must be completed before this unlock activates (`"all"` for Max Skillcape). */
  excludedSkillLevelingIds?: Set<string> | "all";
  /** True when a counterfactual already credited Firemaking Lv 99 log bonuses globally. */
  firemaking99LogsCredited?: boolean;
}

export function emptySimModifiers(): SimModifiers {
  return {
    globalSkillXpPct: 0,
    nonCombatSkillXpPct: 0,
    globalMasteryXpPct: 0,
    globalIntervalPct: 0,
    globalDoublingPct: 0,
    globalPreservationPct: 0,
    offItemChancePct: 0,
    combatDpsBoostPct: 0,
    flatAttackIntervalMs: 0,
    skillIntervalBonusPct: {},
    skillFlatIntervalMs: {},
    skillXpBonusPct: {},
    skillMasteryBonusPct: {},
    skillDoublingBonusPct: {},
    skillPreservationBonusPct: {},
    skillDoubleItemsFlag: {},
    currencyGainPct: 0,
    combatAccuracyPct: 0,
    combatMinHitFromMaxPct: 0,
    meleeAccuracyPct: 0,
    meleeMaxHitPct: 0,
    rangedAccuracyPct: 0,
    rangedMaxHitPct: 0,
    magicAccuracyPct: 0,
    magicMaxHitPct: 0,
    slayerAreaDamagePct: 0,
    combatReflectPct: 0,
    slayerCoinGainPct: 0,
    agilityGpGainPct: 0,
    combatGpGainPct: 0,
    miningGemChanceBonusPct: 0,
    firemakingDiamondChancePct: 0,
    noMiningNodeDamageBonusByCategory: {},
    skillAdditionalProductPct: {},
    skillFlatBasePrimaryQty: {},
    skillFlatAdditionalPrimaryQty: {},
    miningBonusCoal: 0,
    smithingCoalCostPct: 0,
    thievingGpGainPct: 0,
    magicDoubleRuneProvision: false,
    farmingYieldBonusPct: 0,
    foodSavingPct: 0,
    potionPreservationPct: 0,
    summoningChargePreservationPct: 0,
    prayerPointPreservationPct: 0,
    elementalRuneChancePct: 0,
    multiTreeBonus: 0,
    thievingStealthBonus: 0,
    fishingSpecialBonusPct: 0,
    autoEatBonusPct: 0,
    hasSlayerBypass: false,
    flatHiddenSkillLevel: {},
    flatMeleeStrengthBonus: 0,
    flatRangedStrengthBonus: 0,
    flatMagicDamageBonus: 0,
    lifestealPct: 0,
  };
}

export const DEFAULT_UNIT_HOURS = 0.002;
const GP_PER_HOUR = 4_500_000;
const MAX_ITERATIONS = 2500;
const POOL_SPEND_FLOOR_PCT = 95;
const FIREMAKING_ID = "melvorD:Firemaking";
const WOODCUTTING_ID = "melvorD:Woodcutting";
const BASE_TREES = new Set(["Normal", "Oak", "Willow", "Teak", "Maple", "Mahogany", "Yew", "Magic", "Redwood"]
  .map((tree) => `melvorD:${tree}`));
const MASTERY_LEVELS = Array.from({ length: 98 }, (_, i) => i + 2);
const POOL_TIERS = [10, 25, 50, 95];

/** Single-tree controls in woodcutting-observations.md. */
export function woodcuttingCrossings(snapshot: CompletionSnapshot, skill: SkillSnapshot, act: MasteryActionSnapshot,
  mods: SimModifiers) {
  if (skill.id !== WOODCUTTING_ID || !BASE_TREES.has(act.id) || snapshot.gamemodeId !== "melvorD:Standard" ||
    snapshot.globalModifiers.halveSkillInterval || snapshot.globalModifiers.halveMasteryXp ||
    skill.intervalModPct || skill.flatIntervalModMs || mods.globalIntervalPct || mods.skillIntervalBonusPct[skill.id] ||
    mods.skillFlatIntervalMs[skill.id] || mods.globalMasteryXpPct || mods.skillMasteryBonusPct[skill.id] ||
    mods.globalDoublingPct || mods.skillDoublingBonusPct[skill.id] || mods.skillDoubleItemsFlag[skill.id] ||
    skill.masteryXpModPct !== (skill.masteryPoolXp >= skill.baseMasteryPoolCap * 0.1 ? 5 : 0) ||
    skill.doublingPct !== (skill.masteryPoolXp >= skill.baseMasteryPoolCap * 0.25 ? 5 : 0)) return undefined;
  return { masteryLevels: MASTERY_LEVELS, poolPcts: POOL_TIERS };
}

const RECIPE_CROSSINGS = { masteryLevels: MASTERY_LEVELS, poolPcts: POOL_TIERS };

/** Captured cape inputs are already priced. Only project the ordinary cape onto a listed recipe. */
export function smithingCostsSupported(act: MasteryActionSnapshot, mods: SimModifiers, snapshot: CompletionSnapshot): boolean {
  if (act.smithingModifiers && !act.smithingModifiers.pricedCape) return false;
  if (!mods.smithingCoalCostPct) return true;
  const coal = act.inputs.find((input) => input.itemId === "melvorD:Coal_Ore");
  return !coal || (!act.smithingModifiers && mods.smithingCoalCostPct === -50 &&
    snapshot.gamemodeId === "melvorD:Standard" && snapshot.skills[SMITHING_ID]?.level === 99 &&
    verifiedCoalRecipe(act.id, coal.quantity));
}

/** Ordinary Standard recipes and unclaimed tokens; see smithing-crossings.md and smithing-coal.md. */
export function smithingCrossings(snapshot: CompletionSnapshot, skill: SkillSnapshot, mods: SimModifiers, act?: MasteryActionSnapshot) {
  if (act ? !smithingCostsSupported(act, mods, snapshot) || act.smithingModifiers?.additionalProductChancePct :
    skill.masteryActions.some((candidate) => !smithingCostsSupported(candidate, mods, snapshot) ||
      candidate.smithingModifiers?.additionalProductChancePct)) return undefined;
  if (skill.id !== SMITHING_ID || skill.level < 98 || skill.level > 99 || skill.flatIntervalModMs ||
      !ordinaryRecipeRates(snapshot, skill, mods)) return undefined;
  const pool = skill.masteryPoolXp;
  const cap = skill.baseMasteryPoolCap;
  if (skill.preservationPct !== (pool >= cap * 0.5 ? 10 : pool >= cap * 0.25 ? 5 : 0) ||
    skill.doublingPct !== (pool >= cap * 0.95 ? 10 : 0)) return undefined;
  return RECIPE_CROSSINGS;
}

/** Only the unboosted recipe controls isolate mastery and pool changes. */
function ordinaryRecipeRates(snapshot: CompletionSnapshot, skill: SkillSnapshot, mods: SimModifiers): boolean {
  if (snapshot.gamemodeId !== "melvorD:Standard" || snapshot.globalModifiers.halveSkillInterval ||
    snapshot.globalModifiers.halveMasteryXp || snapshot.globalModifiers.halveSkillXp ||
    snapshot.activePotions?.[skill.id]?.charges || snapshot.activeSummoningSynergyKey ||
    skill.intervalModPct || skill.flatPrimaryQty || skill.primaryQtyPct ||
    mods.globalIntervalPct || mods.skillIntervalBonusPct[skill.id] || mods.skillFlatIntervalMs[skill.id] ||
    mods.globalMasteryXpPct || mods.skillMasteryBonusPct[skill.id] ||
    mods.globalPreservationPct || mods.skillPreservationBonusPct[skill.id] ||
    mods.globalDoublingPct || mods.skillDoublingBonusPct[skill.id] || mods.skillDoubleItemsFlag[skill.id] ||
    mods.skillFlatBasePrimaryQty[skill.id] || mods.skillFlatAdditionalPrimaryQty[skill.id] ||
    mods.skillAdditionalProductPct[skill.id] || !skill.baseMasteryPoolCap) return false;
  return skill.masteryXpModPct === (skill.masteryPoolXp >= skill.baseMasteryPoolCap * 0.1 ? 5 : 0);
}

/** Preservation points relative to mastery 1; see fletching-crossings.md. */
export function fletchingPreservation(level: number): number {
  return Math.max(0, level - 1) * 0.2 + (level >= 99 ? 5 : 0);
}

/** Base Game actions in the measured Standard starts, without external boosts. */
export function fletchingCrossings(snapshot: CompletionSnapshot, skill: SkillSnapshot, mods: SimModifiers,
  act: MasteryActionSnapshot) {
  if (skill.id !== FLETCHING_ID || (skill.level !== 1 && skill.level !== 98 && skill.level !== 99) ||
      !(act.id.startsWith("melvorF:") || act.id.startsWith("melvorD:")) || act.baseIntervalMs !== 2000 ||
      skill.preservationPct || skill.doublingPct || skill.xpModPct || mods.globalSkillXpPct ||
      mods.nonCombatSkillXpPct || mods.skillXpBonusPct[skill.id] ||
      skill.flatIntervalModMs !== (skill.masteryPoolXp >= skill.baseMasteryPoolCap * 0.95 ? -200 : 0) ||
      !ordinaryRecipeRates(snapshot, skill, mods)) return undefined;
  return RECIPE_CROSSINGS;
}

/** Only the two controlled obstacles have verified tier transitions through 99 without passive penalties. */
export function agilityCrossings(snapshot: CompletionSnapshot, skill: SkillSnapshot, act: MasteryActionSnapshot,
  mods: SimModifiers) {
  if (snapshot.gamemodeId !== "melvorD:Standard" ||
      !(act.id === "melvorF:CargoNet" || act.id === "melvorF:RopeJump") ||
      skill.intervalModPct || skill.flatIntervalModMs || mods.globalIntervalPct || mods.skillIntervalBonusPct[skill.id] ||
      mods.skillFlatIntervalMs[skill.id] || snapshot.globalModifiers.halveSkillInterval ||
      snapshot.globalModifiers.halveMasteryXp || mods.globalMasteryXpPct || mods.skillMasteryBonusPct[skill.id] ||
      skill.masteryXpModPct !== (skill.masteryPoolXp >= skill.baseMasteryPoolCap * 0.1 ? 5 : 0)) return undefined;
  return { masteryLevels: MASTERY_LEVELS, poolPcts: POOL_TIERS };
}
const FISHING_ID = "melvorD:Fishing";
const COOKING_ID = "melvorD:Cooking";
const FLETCHING_ID = "melvorD:Fletching";
const THIEVING_ID = "melvorD:Thieving";
const MINING_ID = "melvorD:Mining";
const SMITHING_ID = "melvorD:Smithing";
const SUMMONING_ID = "melvorD:Summoning";
const HERBLORE_ID = "melvorD:Herblore";
const FARMING_ID = "melvorD:Farming";

/** Flexible, low-contention skills are simulated first so they get first call on surplus bank stock. */
export const MASTERY_SIM_SKILL_ORDER: readonly string[] = [
  "melvorD:Firemaking",
  "melvorD:Cooking",
  "melvorD:Smithing",
  "melvorD:Crafting",
  "melvorD:Fletching",
  "melvorD:Herblore",
  "melvorD:Runecrafting",
  "melvorD:Summoning",
];

function sumRecord(rec: Record<string, number>, key: string): number {
  return rec[key] ?? 0;
}

/**
 * Raw action interval (ms) before Thieving stun recovery or Mining rock respawn amortization.
 */
export function rawActionIntervalMs(
  skill: SkillSnapshot,
  act: MasteryActionSnapshot,
  mods: SimModifiers,
  globalHalve: boolean,
  opts: {
    level?: number;
    dynamicPct?: number;
    dynamicFlatMs?: number;
    globalMods?: CompletionSnapshot["globalModifiers"];
  } = {}
): number {
  const level = opts.level ?? act.masteryLevel;
  const dynFlat = opts.dynamicFlatMs ?? 0;
  const pct = mods.globalIntervalPct + sumRecord(mods.skillIntervalBonusPct, skill.id) + (opts.dynamicPct ?? 0);
  const fishing = skill.id === FISHING_ID ? act.fishingInterval : undefined;
  if (fishing !== undefined) {
    const percent = fishing.modifierPct + pct;
    const flat = fishing.flatMs + sumRecord(mods.skillFlatIntervalMs, skill.id) + dynFlat;
    // Fishing samples uniformly across the tick-rounded endpoints, not a rounded mean.
    return (modifyInterval(fishing.minMs, percent, flat, globalHalve) +
      modifyInterval(fishing.maxMs, percent, flat, globalHalve)) / 2;
  }
  // The tree that earns 99 still takes its old interval. A captured interval
  // already includes the reduction if the tree had reached 99 at capture.
  const woodReduction = skill.id === WOODCUTTING_ID && level >= BASE_GAME_MASTERY_CAP &&
    (act.currentIntervalMs === undefined || (act.capturedMasteryLevel ?? act.masteryLevel) < BASE_GAME_MASTERY_CAP)
    ? 200 : 0;
  const flat = (mods.skillFlatIntervalMs[skill.id] ?? 0) - woodReduction;
  const agility = skill.id === "melvorD:Agility";
  const changedTier = agility && Math.floor(level / 10) !== Math.floor((act.capturedMasteryLevel ?? act.masteryLevel) / 10);
  if (act.currentIntervalMs !== undefined && !changedTier) {
    let ms = act.currentIntervalMs;
    if (skill.id === FIREMAKING_ID) {
      // Firemaking grants -0.1% of the base interval per mastery level.
      ms -= (level - act.masteryLevel) * 0.001 * act.baseIntervalMs;
    }
    ms = ms * (1 + pct / 100) + flat + dynFlat;
    ms = Math.floor(ms / 50) * 50;
    return Math.max(250, ms);
  }
  const levelPct = skill.id === FIREMAKING_ID ? -0.1 * level : agility ? -3 * Math.floor(level / 10) : 0;
  return modifyInterval(
    act.baseIntervalMs,
    skill.intervalModPct + pct + levelPct,
    skill.flatIntervalModMs + flat + dynFlat,
    globalHalve
  );
}

/**
 * Interval (ms) passed to `SkillWithMastery.getBaseMasteryXPToAddForAction` for each skill.
 * Prefers the live capture (`skill.masteryModifiedIntervalMs`, read from the game's
 * `masteryModifiedInterval` getter in v1.3.1) and only falls back to the table below without it.
 * The table's literals are live-verified v1.3.1 values:
 * - Smithing 1700, Fletching 1300, Crafting 1650, Runecrafting 1700, Herblore 1700 and Summoning 4850
 *   are constant `masteryModifiedInterval` getters (captured into `skill.masteryModifiedIntervalMs`).
 * - Firemaking is `activeRecipe.baseInterval * 0.6`.
 * - Cooking is `getRecipeMasteryModifiedInterval(activeRecipe)`; the mod approximates it as
 *   `baseIntervalMs * 0.85`.
 * Mining and Thieving use raw action time.
 */
export function masteryXpIntervalMs(
  skillId: string,
  act: MasteryActionSnapshot,
  rawIntervalMs: number,
  capturedMs?: number
): number {
  if (typeof capturedMs === "number" && Number.isFinite(capturedMs) && capturedMs > 0) return capturedMs;
  switch (skillId) {
    case FIREMAKING_ID:
      return act.baseIntervalMs * 0.6;
    case "melvorD:Cooking":
      return act.baseIntervalMs * 0.85;
    case SMITHING_ID:
      return 1700;
    case "melvorD:Fletching":
      return 1300;
    case "melvorD:Crafting":
      return 1650;
    case "melvorD:Runecrafting":
      return 1700;
    case HERBLORE_ID:
      return 1700;
    case SUMMONING_ID:
      return 4850;
    default:
      return rawIntervalMs;
  }
}

/**
 * Modified action interval (ms) for `act` at mastery `level` under `mods`.
 * Uses the live-captured interval when available so current gear, shop upgrades, and pool bonuses are exact.
 */
export function effectiveActionIntervalMs(
  skill: SkillSnapshot,
  act: MasteryActionSnapshot,
  mods: SimModifiers,
  globalHalve: boolean,
  opts: {
    level?: number;
    dynamicPct?: number;
    dynamicFlatMs?: number;
    globalMods?: CompletionSnapshot["globalModifiers"];
  } = {}
): number {
  const level = opts.level ?? act.masteryLevel;
  const raw = rawActionIntervalMs(skill, act, mods, globalHalve, opts);
  if (skill.id === THIEVING_ID) {
    // Per-NPC Mastery grants +1 stealth per level and +75 at 99; globals come from gear, pool, and shop.
    const stealth =
      skill.level +
      level +
      (level >= 99 ? 75 : 0) +
      (opts.globalMods?.thievingStealth ?? 0) +
      mods.thievingStealthBonus;
    const stunBaseMs = skill.baseStunIntervalMs ?? 3000;
    const stunMs = Math.max(
      250,
      stunBaseMs * (1 + ((opts.globalMods?.thievingStunIntervalPct ?? 0) + (mods.thievingStunIntervalPct ?? 0)) / 100)
    );
    const cycle = evaluateThievingCycleSeconds({
      actionIntervalMs: raw,
      stunIntervalMs: stunMs,
      stealth,
      npcPerception: act.perception ?? DEFAULT_THIEVING_PERCEPTION,
      stunAvoidancePct: opts.globalMods?.thievingStunAvoidancePct ?? 0,
    });
    return cycle.expectedSecondsPerSuccess * 1000;
  }
  if (skill.id === MINING_ID && act.respawnMs && act.respawnMs > 0) {
    // Each swing removes 1 HP unless prevented; depleted rocks respawn, so amortize that downtime per swing.
    const maxHp = Math.max(1, 5 + level + (opts.globalMods?.flatMiningNodeHp ?? 0) + (mods.flatMiningNodeHp ?? 0));
    const baseNoDmg =
      act.category === "melvorD:Ore"
        ? (opts.globalMods?.noMiningNodeDamageOrePct ?? opts.globalMods?.noMiningNodeDamagePct ?? 0)
        : act.category === "melvorD:Essence"
          ? (opts.globalMods?.noMiningNodeDamageEssencePct ?? opts.globalMods?.noMiningNodeDamagePct ?? 0)
          : (opts.globalMods?.noMiningNodeDamagePct ?? 0);
    const catBonus =
      (act.category ? (mods.noMiningNodeDamageBonusByCategory[act.category] ?? 0) : 0) +
      (mods.noMiningNodeDamageBonusByCategory["*"] ?? 0);
    const pNoDmg = Math.max(0, Math.min(1, (baseNoDmg + catBonus) / 100));
    if (pNoDmg >= 1) return raw;
    const respawnScaled =
      act.respawnMs *
      Math.max(0.1, 1 + ((opts.globalMods?.miningNodeRespawnIntervalPct ?? 0) + (mods.miningNodeRespawnIntervalPct ?? 0)) / 100);
    const expectedSwings = maxHp / Math.max(0.005, 1 - pNoDmg);
    return raw + respawnScaled / expectedSwings;
  }
  return raw;
}


/** Effective input-preservation ratio for an ordinary action at the current setup. */
export function preservationRatio(skill: SkillSnapshot, mods: SimModifiers, dynamicPct = 0): number {
  const pct =
    skill.preservationPct +
    mods.globalPreservationPct +
    sumRecord(mods.skillPreservationBonusPct, skill.id) +
    dynamicPct;
  return effectivePreservationRatio(pct, skill.preservationCapPct - BASE_PRESERVATION_CAP_PCT, false);
}

/** Item-doubling multiplier for one ordinary action, including skill-specific mastery bonuses. */
export function actionDoublingMultiplier(
  skill: SkillSnapshot,
  act: MasteryActionSnapshot,
  mods: SimModifiers,
  masteryLevel: number = act.masteryLevel
): number {
  const masteryDblBonus =
    skill.id === MINING_ID
      ? Math.floor(Math.min(masteryLevel, 90) / 10) + (masteryLevel >= 99 ? 6 : 0)
      : skill.id === WOODCUTTING_ID
        ? 5 * Math.floor(Math.min(masteryLevel, 90) / 10)
        : skill.id === FISHING_ID
          ? (masteryLevel >= 99 ? 0 : masteryLevel * 0.4)
          : skill.id === SMITHING_ID
            ? 5 * Math.floor((Math.min(masteryLevel, 90) + 10) / 20) + (masteryLevel >= 99 ? 10 : 0)
            : 0;
  const dblPct =
    skill.doublingPct +
    mods.globalDoublingPct +
    (mods.skillDoublingBonusPct[skill.id] ?? 0) +
    masteryDblBonus;
  return effectiveDoublingMultiplier(dblPct, false) *
    (skill.id === FISHING_ID && masteryLevel >= 99 ? 2 : 1) *
    (mods.skillDoubleItemsFlag[skill.id] || (skill.id === FISHING_ID && skill.fishingDoubleItems) ? 2 : 1);
}

/**
 * Expected primary-product quantity from one ordinary action, including mastery, doubling,
 * quantity bonuses and the live skill state already captured on the snapshot.
 */
export function actionOutputQuantity(
  skill: SkillSnapshot,
  act: MasteryActionSnapshot,
  mods: SimModifiers,
  masteryLevel: number = act.masteryLevel,
  poolXp: number = skill.masteryPoolXp
): number {
  // Category bonuses are not part of the captured skill-wide quantity.
  const fletchingExtra = skill.id === FLETCHING_ID && skill.baseMasteryPoolCap > 0 &&
    ((act.category === "melvorF:Javelins" && poolXp >= skill.baseMasteryPoolCap * 0.25) ||
     (act.category === "melvorF:Bolts" && poolXp >= skill.baseMasteryPoolCap * 0.5)) ? 1 : 0;
  const rcMasteryExtra = skill.id === "melvorD:Runecrafting"
    ? Math.floor(Math.min(masteryLevel, 90) / 15) + (masteryLevel >= 99 ? 4 : 0)
    : skill.id === SUMMONING_ID && masteryLevel >= 99 ? 10 : 0;
  const baseOut =
    Math.max(1, act.productQty) +
    rcMasteryExtra + fletchingExtra +
    skill.flatPrimaryQty +
    (mods.skillFlatBasePrimaryQty[skill.id] ?? 0);
  const extraChance = mods.skillAdditionalProductPct[skill.id] ?? 0;
  const qtyScale = 1 + (skill.primaryQtyPct + (skill.id === FISHING_ID ? 0 : extraChance)) / 100;
  const extraFlat = mods.skillFlatAdditionalPrimaryQty[skill.id] ?? 0;
  const doubled = (baseOut * qtyScale + extraFlat) * actionDoublingMultiplier(skill, act, mods, masteryLevel);
  // Fishing's additional resource is awarded after all primary-catch doubling.
  const fishingExtra = skill.id === FISHING_ID ? ((skill.fishingAdditionalPrimaryPct ?? 0) + extraChance) / 100 : 0;
  const extraBar = act.smithingModifiers?.pricedCape ? act.smithingModifiers.additionalProductChancePct / 100 : 0;
  return Math.max(0, doubled + fishingExtra + extraBar);
}

function alternativeProductDependencies(snapshot: CompletionSnapshot): Set<string> {
  const products = new Set<string>(["melvorF:Arrow_Shafts"]);
  for (const skill of Object.values(snapshot.skills)) {
    for (const act of skill.masteryActions) {
      if (act.productId && requiresAlternativeCost(act)) products.add(act.productId);
    }
  }
  for (let changed = true; changed;) {
    changed = false;
    for (const skill of Object.values(snapshot.skills)) {
      for (const act of skill.masteryActions) {
        if (act.productId && !products.has(act.productId) &&
            act.inputs.some((input) => products.has(input.itemId))) {
          products.add(act.productId);
          changed = true;
        }
      }
    }
  }
  return products;
}

/**
 * Marginal active hours to obtain one unit of each item the base game skills can produce.
 */
export function computeItemUnitHours(
  snapshot: CompletionSnapshot,
  mods: SimModifiers,
  gpPerHourOverride?: number
): Map<string, number> {
  const map = new Map<string, number>();
  const gpPerHour = Math.max(1, gpPerHourOverride ?? GP_PER_HOUR);
  const farmYield = 1 + Math.max(0, mods.farmingYieldBonusPct) / 100;
  const setMin = (id: string, h: number): void => {
    if (!Number.isFinite(h) || h <= 0) return;
    const cur = map.get(id);
    if (cur === undefined || h < cur) map.set(id, h);
  };

  const thievCycleHrByName = new Map<string, number>();
  const thievSkill = snapshot.skills[THIEVING_ID];
  if (thievSkill) {
    for (const act of thievSkill.masteryActions) {
      const hr =
        effectiveActionIntervalMs(thievSkill, act, mods, snapshot.globalModifiers.halveSkillInterval, {
          level: Math.max(act.masteryLevel, 50),
          globalMods: snapshot.globalModifiers,
        }) / 3_600_000;
      thievCycleHrByName.set(act.name, hr);
    }
  }

  for (const item of Object.values(snapshot.items)) {
    for (const src of item.sources) {
      if (src.kind === "shop" && src.gpCost !== undefined && src.gpCost > 0) {
        setMin(item.id, src.gpCost / gpPerHour);
      } else if (src.kind === "skill" && src.sourceId === FARMING_ID) {
        // Farming crops grow concurrently with active queue; active plant/harvest attention is tiny.
        setMin(item.id, 0.00015 / (Math.max(1, src.quantity) * farmYield));
      } else if (src.kind === "skill" && src.sourceId === THIEVING_ID && src.probability > 0) {
        const npcName = src.sourceName.replace(/^Thieving(?: Unique)?: /, "");
        const cycHr = thievCycleHrByName.get(npcName) ?? 4.5 / 3600;
        setMin(item.id, cycHr / Math.max(0.005, src.probability * Math.max(1, src.quantity)));
      } else if (src.kind === "monster" && src.probability > 0) {
        const m = snapshot.monsters[src.sourceId];
        const estKillSec = m
          ? Math.max(
              2,
              (m.maxHitpoints / Math.max(20, snapshot.combat.maxHit * 0.5)) *
                (snapshot.combat.attackIntervalMs / 1000) +
                snapshot.combat.monsterRespawnMs / 1000
            )
          : 6;
        const killH = estKillSec / 3600;
        const perUnit = killH / Math.max(0.01, src.probability * Math.max(1, src.quantity));
        setMin(item.id, Math.min(0.02, perUnit));
      }
    }
  }

  // Astrology Stardust & Golden Stardust from live snapshot rates when available.
  const ast = snapshot.skills["melvorD:Astrology"];
  const astActs = ast?.masteryActions ?? [];
  const astAvgSec =
    astActs.length > 0
      ? astActs.reduce((sum, a) => sum + Math.max(0.25, (a.currentIntervalMs ?? a.baseIntervalMs) / 1000), 0) /
        astActs.length
      : 3;
  const stdPerAct = snapshot.astrologyRandomItems?.stardustPerAction ?? 0.05;
  const goldPerAct = snapshot.astrologyRandomItems?.goldenStardustPerAction ?? 0.005;
  setMin("melvorF:Stardust", stdPerAct > 0 ? astAvgSec / 3600 / stdPerAct : 0.0038);
  setMin("melvorF:Golden_Stardust", goldPerAct > 0 ? astAvgSec / 3600 / goldPerAct : 0.005);

  // Missing prices in this dependency chain must not fall back to a guessed input price.
  const alternativeProducts = alternativeProductDependencies(snapshot);

  for (let pass = 0; pass < 6; pass += 1) {
    let maxRelDelta = 0;
    for (const skill of Object.values(snapshot.skills)) {
      if (!skill.hasMastery) continue;
      if (skill.id === FARMING_ID) {
        for (const act of skill.masteryActions) {
          if (act.productId) setMin(act.productId, 0.00015 / (Math.max(1, act.productQty) * farmYield));
        }
        continue;
      }
      const pres = preservationRatio(skill, mods);
      const dbl =
        effectiveDoublingMultiplier(
          skill.doublingPct + mods.globalDoublingPct + sumRecord(mods.skillDoublingBonusPct, skill.id)
        ) * (mods.skillDoubleItemsFlag[skill.id] ? 2 : 1);
      for (const original of skill.masteryActions) {
        if (!original.productId || original.levelReq > skill.level) continue;
        const variants = requiresAlternativeCost(original) ? alternativeRecipes(original) : [original];
        for (const act of variants) {
        if (skill.id === SMITHING_ID && !smithingCostsSupported(act, mods, snapshot)) continue;
        // Tablet recipes need one explicitly selected non-shard input and currency costs;
        // the generic recipe-pricer below has neither.
        if (skill.id === SUMMONING_ID) continue;
        const actIntMs = effectiveActionIntervalMs(skill, act, mods, snapshot.globalModifiers.halveSkillInterval, {
          globalMods: snapshot.globalModifiers,
        });
        // Per-product source time models solo cutting of the target tree: multi-tree is a runtime
        // tree selection the snapshot cannot observe, and tree capacity alone must not stretch it.
        const intervalH = actIntMs / 3_600_000;
        let inputsH = 0;
        const actionPres = skill.id === FLETCHING_ID
          ? preservationRatio(skill, mods, fletchingPreservation(act.masteryLevel)) : pres;
        const coalScale = skill.id === SMITHING_ID ? Math.max(0, 1 + mods.smithingCoalCostPct / 100) : 1;
        const pigMonkey = skill.id === "melvorD:Crafting" && snapshot.activeSummoningSynergyKey === PIG_MONKEY_SYNERGY && isDragonhideCraft(act)
          ? resolveSummoningSynergy(snapshot, PIG_MONKEY_SYNERGY, "melvorF:Monkey", "melvorF:Pig", mods)
          : undefined;
        if (act.inputs.some((inp) => !map.has(inp.itemId) &&
          (alternativeProducts.has(inp.itemId) ||
            (requiresAlternativeCost(original) && !map.has(inp.itemId)) ||
            snapshot.skills[FISHING_ID]?.masteryActions.some((fish) => fish.productId === inp.itemId) ||
            snapshot.skills[SMITHING_ID]?.masteryActions.some((smith) =>
              smith.productId === inp.itemId && !smithingCostsSupported(smith, mods, snapshot))))) continue;
        for (const inp of act.inputs) {
          const base = inp.itemId === "melvorD:Coal_Ore" ? inp.quantity * coalScale : inp.quantity;
          const qty = dragonhideInputQuantity(!!pigMonkey, skill.id, act, inp.itemId, base);
          inputsH += (map.get(inp.itemId) ?? DEFAULT_UNIT_HOURS) * qty * (1 - actionPres);
        }
        if (pigMonkey) {
          const use = summoningSynergyUse(snapshot, pigMonkey, actIntMs, 2, 1, mods);
          for (const id in use.inputs) inputsH += (map.get(id) ?? DEFAULT_UNIT_HOURS) * use.inputs[id]!;
        }
        const addProd = sumRecord(mods.skillAdditionalProductPct, skill.id) / 100;
        const flatBase = sumRecord(mods.skillFlatBasePrimaryQty, skill.id);
        const flatAdd = sumRecord(mods.skillFlatAdditionalPrimaryQty, skill.id);
        let output = Math.max(1, (act.productQty + flatBase) * dbl + addProd + flatAdd);
        if (skill.id === MINING_ID || skill.id === SMITHING_ID || skill.id === FLETCHING_ID) {
          output = actionOutputQuantity(skill, act, mods);
        } else if (skill.id === COOKING_ID) {
          const pigMole = snapshot.activeSummoningSynergyKey === "melvorF:Mole|melvorF:Pig";
          // A recurring unit price cannot rely on a finite stack of equipped charges.
          const success = cookingActionSuccessRatio(act, (mods.successfulCookChancePct ?? 0) -
            (snapshot.activeCookingGloveCharges ? COOKING_GLOVE_BONUS_PCT : 0), pigMole);
          if (success === undefined) continue;
          if (pigMole) {
            const synergy = resolveSummoningSynergy(snapshot, "melvorF:Mole|melvorF:Pig", "melvorF:Pig", "melvorF:Mole", mods);
            if (!synergy) continue;
            const use = summoningSynergyUse(snapshot, synergy, actIntMs, 2, 1, mods);
            if (Object.keys(use.inputs).some((id) => !map.has(id))) continue;
            for (const id in use.inputs) inputsH += map.get(id)! * use.inputs[id]!;
          }
          const perfect = perfectCookRatio(act, mods.perfectCookChancePct);
          const food = actionOutputQuantity(skill, act, mods) * success;
          if (act.perfectProductId && perfect > 0) {
            setMin(act.perfectProductId, (intervalH + inputsH) / (food * perfect));
          }
          output = food * (1 - perfect);
          if (!(output > 0)) continue;
        } else if (skill.id === FISHING_ID) {
          const area = fishingAreaForAction(snapshot, act);
          if (!area || !fishingAreaAccessible(snapshot, area)) continue;
          const chances = fishingActionChances(snapshot, skill, act, area,
            snapshot.globalModifiers.fishingSpecialShiftPct + mods.fishingSpecialBonusPct);
          if (!chances) continue;
          output = actionOutputQuantity(skill, act, mods) * chances.fish;
          if (!(output > 0)) continue;
        }
        const h = (intervalH + inputsH) / output;
        const cur = map.get(act.productId!);
        if (cur === undefined || h < cur) {
          if (cur !== undefined && cur > 0) {
            maxRelDelta = Math.max(maxRelDelta, (cur - h) / cur);
          } else {
            maxRelDelta = 1;
          }
          map.set(act.productId!, h);
        }
        }
      }
    }
    if (pass >= 1 && maxRelDelta < 1e-6) break;
  }
  return map;
}

export interface BankAllocation {
  mode: "longTerm" | "quickWin";
  /** Item quantities available in the bank (copy). */
  bank: Map<string, number>;
  /** Quantities held back for strict, non-substitutable recipes. */
  reserved: Map<string, number>;
  /** Quantities free for flexible training (`bank - reserved`). */
  surplus: Map<string, number>;
  focusSkillId?: string;
}

/**
 * Splits bank stock between strict recipes (undiscovered crafts) and flexible mastery training.
 * `longTerm` hands flexible skills only the surplus; `quickWin` lets the focus skill draw from the whole bank.
 */
export function buildBankAllocations(
  snapshot: CompletionSnapshot,
  _mods: SimModifiers,
  _unitHours: Map<string, number>,
  mode: "longTerm" | "quickWin",
  focusSkillId?: string
): BankAllocation {
  const bank = new Map<string, number>();
  for (const item of Object.values(snapshot.items)) {
    if (item.bankQty > 0) bank.set(item.id, item.bankQty);
  }
  for (const [id, qty] of Object.entries(snapshot.activeCookingTablets ?? {})) {
    bank.set(id, (bank.get(id) ?? 0) + qty);
  }
  const demand = new Map<string, number>();
  for (const item of Object.values(snapshot.items)) {
    if (item.discovered) continue;
    const src = item.sources.find((s) => s.kind === "skill" && s.inputs && s.inputs.length > 0);
    if (!src?.inputs) continue;
    const crafts = Math.min(25, 1 / Math.max(0.04, src.probability));
    const action = src.sourceId === "melvorD:Crafting"
      ? snapshot.skills[src.sourceId]?.masteryActions.find((candidate) => candidate.productId === item.id)
      : undefined;
    const pigMonkey = action && snapshot.activeSummoningSynergyKey === PIG_MONKEY_SYNERGY
      ? resolveSummoningSynergy(snapshot, PIG_MONKEY_SYNERGY, "melvorF:Monkey", "melvorF:Pig", _mods)
      : undefined;
    for (const inp of src.inputs) {
      const quantity = action
        ? dragonhideInputQuantity(!!pigMonkey, src.sourceId, action, inp.itemId, inp.quantity)
        : inp.quantity;
      demand.set(inp.itemId, (demand.get(inp.itemId) ?? 0) + quantity * crafts);
    }
  }
  const reserved = new Map<string, number>();
  const surplus = new Map<string, number>();
  for (const [id, qty] of bank) {
    const r = Math.min(qty, demand.get(id) ?? 0);
    reserved.set(id, r);
    surplus.set(id, qty - r);
  }
  return { mode, bank, reserved, surplus, focusSkillId };
}

/**
 * Extra re-gathering hours forced on strict recipes when a focus skill burns stock beyond the surplus.
 */
export function computeDepletionPenaltyHours(
  consumed: Map<string, number>,
  allocation: BankAllocation,
  unitHours: Map<string, number>
): number {
  let penalty = 0;
  for (const [id, qty] of consumed) {
    const free = allocation.surplus.get(id) ?? 0;
    const overuse = Math.max(0, qty - free);
    const reservedQty = allocation.reserved.get(id) ?? 0;
    const hurt = Math.min(overuse, reservedQty);
    penalty += hurt * (unitHours.get(id) ?? DEFAULT_UNIT_HOURS);
  }
  return penalty;
}

export interface SimulateSkillParams {
  snapshot: CompletionSnapshot;
  skill: SkillSnapshot;
  mods: SimModifiers;
  unitHours: Map<string, number>;
  /** Item quantities this skill may draw from the bank for free. */
  bankBudget?: Map<string, number>;
  /** Hours already being spent leveling this skill (mastery earned meanwhile is credited). */
  skillLevelingActiveHours?: number;
  stopAtPoolPct?: number;
  stopAtAllBase99?: boolean;
  /** Test and comparison hook: train these action ids in order (until each hits 99) instead of the optimal pick. */
  forcedOrder?: string[];
  /** Daily active/check-in hours (1..24) for Farming offline replant check-in lag. */
  dailyUptimeHours?: number;
}

export interface SimulateSkillResult {
  plan: SkillMasteryPlan;
  residualActiveHours: number;
  residualGatherHours: number;
  residualWallHours: number;
  consumed: Map<string, number>;
  produced?: Map<string, number>;
  finalPoolPct: number;
  reachedTarget: boolean;
  /** Number of actions in this skill that crossed from <99 to 99 during this simulation. */
  newlyMaxedCount?: number;
  /** Missing evidence or unreachable action that prevents a complete mastery projection. */
  blocker?: string;
}

function fmtK(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${Math.round(n / 1_000)}k`;
  return `${Math.round(n)}`;
}

function shortName(name: string): string {
  return name.replace(/ Logs$/, "").replace(/ Tree$/, "");
}

/**
 * Simulates the fastest idle route to Mastery 99 for every base game action of one skill.
 */
export function simulateSkillMastery(params: SimulateSkillParams): SimulateSkillResult {
  const { snapshot, skill, mods, unitHours } = params;
  if (skill.id === FARMING_ID) {
    return simulateFarmingMastery({
      snapshot,
      skill,
      mods,
      bankBudget: params.bankBudget,
      unitHours,
      dailyUptimeHours: params.dailyUptimeHours,
    });
  }
  const poolTargetXp = xpForLevel(BASE_GAME_MASTERY_CAP) + 1;
  const halveInterval = snapshot.globalModifiers.halveSkillInterval;
  const isFiremaking = skill.id === FIREMAKING_ID;
  const baseCap = Math.max(1, skill.baseMasteryPoolCap);
  const effCap = Math.max(baseCap, skill.effectiveMasteryPoolCap);
  // Only Base Game actions are goals. The full entitled realm sets their mastery rates.
  const formula = masteryFormulaCounts(skill);
  const maxLevelsSum = formula.trueTotalActions * BASE_GAME_MASTERY_CAP;
  const currentOffItemPct = snapshot.globalModifiers.offItemChancePct;
  const simOffItemPct = currentOffItemPct + mods.offItemChancePct;
  // Normalize the captured chance per unlocked action before applying later unlocks.
  const liveTokenChancePct =
    skill.masteryTokenChancePct > 0 && skill.realmUnlockedMasteryActions > 0
      ? skill.masteryTokenChancePct / skill.realmUnlockedMasteryActions
      : 0;
  const tokenChancePct =
    liveTokenChancePct > 0
      ? (liveTokenChancePct * (1 + simOffItemPct / 100)) / Math.max(1e-9, 1 + currentOffItemPct / 100)
      : 0;
  // The controlled routes leave tokens unclaimed, independent of recipe order or crossing eligibility.
  const tokenPoolPerUnlock = skill.id === SMITHING_ID || skill.id === FLETCHING_ID || skill.id === "melvorD:Agility" ? 0 : masteryTokenPoolXpPerAction({
    chancePct: tokenChancePct,
    realmUnlockedActions:
      skill.realmUnlockedMasteryActions > 0 ? skill.realmUnlockedMasteryActions : formula.unlockedActions,
    offItemChancePct: simOffItemPct,
    baseMasteryPoolCap: baseCap,
    flatMasteryTokens: snapshot.globalModifiers.flatMasteryTokens,
  });

  interface Rates {
    intervalSec: number;
    mxp: number;
    poolPerAction: number;
    mxpPerSec: number;
    poolPerSec: number;
    unitsPerAction: Array<{ itemId: string; units: number }>;
    gatherHoursPerAction: number;
    uncovered: boolean;
    selectedAction?: MasteryActionSnapshot;
  }

  const alternativeProducts = alternativeProductDependencies(snapshot);
  const states = skill.masteryActions.map((act) => {
    const xp = Math.max(act.masteryXp, xpForLevel(act.masteryLevel));
    const level = Math.min(BASE_GAME_MASTERY_CAP, Math.max(act.masteryLevel, xpToLevel(xp)));
    return {
      act,
      xp,
      level,
      startLevel: level,
      intervalVer: 0,
      cachedMxpIntMs: 0,
      unitVer: 0,
      // Only bank quantities change during this run, not which fish lack a verified source.
      unpricedAlternative: act.inputs.filter((inp) => !unitHours.has(inp.itemId) && alternativeProducts.has(inp.itemId)),
      unpricedFish: act.inputs.filter((inp) => !unitHours.has(inp.itemId) &&
        snapshot.skills[FISHING_ID]?.masteryActions.some((fish) => fish.productId === inp.itemId)),
      unpricedSmithing: act.inputs.filter((inp) => !unitHours.has(inp.itemId) &&
        snapshot.skills[SMITHING_ID]?.masteryActions.some((smith) =>
          smith.productId === inp.itemId && !smithingCostsSupported(smith, mods, snapshot))),
      supplyScore: 0,
      rates: {
        intervalSec: 0, mxp: 0, poolPerAction: 0, mxpPerSec: 0, poolPerSec: 0,
        unitsPerAction: [], gatherHoursPerAction: 0, uncovered: false,
      } as Rates,
    };
  });
  type ActState = (typeof states)[number];
  const agilityCourse = skill.id === "melvorD:Agility" && snapshot.agilityBuiltObstacleIds
    ? activeBuiltCourse(snapshot).map((obstacle) => states.find((s) => s.act.id === obstacle.id))
    : [];
  let agilityCursor = 0;

  const budget = new Map<string, number>(params.bankBudget ?? []);
  const consumed = new Map<string, number>();
  // Buying levels lands at T(final) + 1. Training only has to cross T, and
  // an explicit completed level needs no purchase even with synthetic XP.
  const need = (s: ActState): number => s.level >= BASE_GAME_MASTERY_CAP ? 0 : poolTargetXp - s.xp;
  const initialRemaining = states.filter((s) => need(s) > 0);
  let pool = skill.masteryPoolXp;
  const initialPoolPct = (pool / baseCap) * 100;
  let currentLevelsSum =
    skill.realmCurrentMasteryLevels > 0
      ? skill.realmCurrentMasteryLevels
      : states.reduce((sum, s) => sum + s.level, 0);

  // Dynamic modifiers earned in-flight from pool checkpoints and maxed logs.
  const dyn = {
    masteryPct: 0,
    intervalPct: 0,
    flatMs: 0,
    preservationPct: 0,
    doublingPct: 0,
    thievingStealth: 0,
    miningNodeHp: 0,
  };
  const checkpoints: Array<{ pct: number; passed: boolean; helpsCompletion: boolean; apply: () => void }> = [];
  const addCheckpoint = (pct: number, helpsCompletion: boolean, apply: () => void): void => {
    checkpoints.push({ pct, passed: initialPoolPct >= pct, helpsCompletion, apply });
  };
  if (skill.poolBonuses && skill.poolBonuses.length > 0) {
    for (const bonus of skill.poolBonuses) {
      let helps = false;
      for (const eff of bonus.modifiers) {
        if (
          (eff.modifierId === "melvorD:masteryXP" && eff.value > 0) ||
          (eff.modifierId === "melvorD:skillInterval" && eff.value < 0) ||
          (eff.modifierId === "melvorD:flatSkillInterval" && eff.value < 0) ||
          (eff.modifierId === "melvorD:skillPreservationChance" && eff.value > 0) ||
          ((eff.modifierId === "melvorD:skillItemDoublingChance" || eff.modifierId === "melvorD:globalItemDoublingChance") && eff.value > 0) ||
          (eff.modifierId === "melvorD:thievingStealth" && eff.value > 0) ||
          (eff.modifierId === "melvorD:flatMiningNodeHP" && eff.value > 0) ||
          (eff.modifierId === "melvorD:cannotFishJunk" && eff.value > 0) ||
          (eff.modifierId === "melvorD:fishingAdditionalSpecialItemChance" && eff.value > 0) ||
          (eff.modifierId === "melvorD:flatBasePrimaryProductQuantity" && eff.value > 0) ||
          (eff.modifierId === "melvorD:basePrimaryProductQuantity" && eff.value > 0) ||
          (eff.modifierId === "melvorD:flatSummoningShardCost" && eff.value < 0) ||
          (eff.modifierId === "melvorD:thievingAreaUniqueChancePercent" && eff.value > 0) ||
          (eff.modifierId === "melvorD:perfectCookChance" && eff.value > 0) ||
          (eff.modifierId === "melvorD:successfulCookChance" && eff.value > 0) ||
          (eff.modifierId === "melvorD:randomProductChance" && eff.value > 0)
        ) {
          helps = true;
          break;
        }
      }
      addCheckpoint(bonus.percent, helps, () => {
        for (const eff of bonus.modifiers) {
          if (eff.modifierId === "melvorD:masteryXP") dyn.masteryPct += eff.value;
          else if (eff.modifierId === "melvorD:skillInterval") dyn.intervalPct += eff.value;
          else if (eff.modifierId === "melvorD:flatSkillInterval") dyn.flatMs += eff.value;
          else if (eff.modifierId === "melvorD:skillPreservationChance") dyn.preservationPct += eff.value;
          else if (eff.modifierId === "melvorD:skillItemDoublingChance" || eff.modifierId === "melvorD:globalItemDoublingChance") dyn.doublingPct += eff.value;
          else if (eff.modifierId === "melvorD:thievingStealth") dyn.thievingStealth += eff.value;
          else if (eff.modifierId === "melvorD:flatMiningNodeHP") dyn.miningNodeHp += eff.value;
        }
      });
    }
  } else if (isFiremaking) {
    addCheckpoint(10, true, () => (dyn.masteryPct += 5));
    addCheckpoint(25, true, () => (dyn.intervalPct -= 10));
    addCheckpoint(95, true, () => (dyn.masteryPct += 5));
  } else if (skill.id === THIEVING_ID) {
    addCheckpoint(25, true, () => {
      dyn.flatMs -= 200;
      dyn.masteryPct += 3;
    });
  } else if (skill.id === SMITHING_ID) {
    addCheckpoint(10, true, () => (dyn.masteryPct += 5));
    addCheckpoint(25, true, () => (dyn.preservationPct += 5));
    addCheckpoint(50, true, () => (dyn.preservationPct += 5));
    addCheckpoint(95, true, () => (dyn.doublingPct += 10));
  } else if (skill.id === FLETCHING_ID) {
    addCheckpoint(10, true, () => (dyn.masteryPct += 5));
    // Output quantities read the pool directly at the start of each batch.
    addCheckpoint(25, true, () => {});
    addCheckpoint(50, true, () => {});
    addCheckpoint(95, true, () => (dyn.flatMs -= 200));
  } else if (skill.id === SUMMONING_ID) {
    addCheckpoint(50, true, () => (dyn.preservationPct += 10));
  }
  if (skill.id === "melvorD:Agility" && !checkpoints.some((cp) => cp.pct === 10)) {
    addCheckpoint(10, true, () => (dyn.masteryPct += 5));
  }
  const isFishing = skill.id === FISHING_ID;
  const fishingShift = snapshot.globalModifiers.fishingSpecialShiftPct + mods.fishingSpecialBonusPct;
  if (isFishing && !checkpoints.some((cp) => cp.pct === 25)) {
    // The roll itself reads pool XP, even when the catalog omits the scoped checkpoint.
    addCheckpoint(25, true, () => {});
  }
  const verifiedJunkCheckpoint = isFishing && fishingShift === 0 &&
    snapshot.globalModifiers.fishingSpecialShiftPct === 0 &&
    !skill.poolBonuses?.some((bonus) => bonus.percent === 25 &&
      bonus.modifiers.some((eff) => eff.modifierId !== "melvorD:cannotFishJunk"));
  const helpfulCps = checkpoints.filter((c) => c.helpsCompletion);
  const poolFloorPct = helpfulCps.length > 0
    ? Math.max(...helpfulCps.map((c) => c.pct))
    : skill.poolBonuses && skill.poolBonuses.length > 0 ? 0 : POOL_SPEND_FLOOR_PCT;

  const discovered = new Set<string>();
  for (const s of states) {
    for (const pid of s.act.potionIds ?? []) {
      if (snapshot.items[pid]?.discovered) discovered.add(pid);
    }
  }
  const herbloreWarnings: string[] = [];

  const baseMasteryModPct =
    skill.masteryXpModPct + mods.globalMasteryXpPct + sumRecord(mods.skillMasteryBonusPct, skill.id);

  const rawIntervalMsFor = (s: ActState): number =>
    rawActionIntervalMs(skill, s.act, mods, halveInterval, {
      level: s.level,
      dynamicPct: dyn.intervalPct,
      dynamicFlatMs: dyn.flatMs,
      globalMods: snapshot.globalModifiers,
    });

  const intervalMsFor = (s: ActState): number => {
    const stealthDelta = dyn.thievingStealth + (skill.id === THIEVING_ID ? currentSkillLevel - skill.level : 0);
    const effMods =
      stealthDelta !== 0
        ? { ...mods, thievingStealthBonus: mods.thievingStealthBonus + stealthDelta }
        : mods;
    const effGlobalMods =
      dyn.miningNodeHp !== 0
        ? { ...snapshot.globalModifiers, flatMiningNodeHp: snapshot.globalModifiers.flatMiningNodeHp + dyn.miningNodeHp }
        : snapshot.globalModifiers;
    return effectiveActionIntervalMs(skill, s.act, effMods, halveInterval, {
      level: s.level,
      dynamicPct: dyn.intervalPct,
      dynamicFlatMs: dyn.flatMs,
      globalMods: effGlobalMods,
    });
  };

  const smithCoalScale = skill.id === SMITHING_ID ? Math.max(0, 1 + mods.smithingCoalCostPct / 100) : 1;
  let intervalVersion = 1;
  let unitVersion = 1;
  let cachedPres = preservationRatio(skill, mods, dyn.preservationPct);
  const intervalDependsOnLevel = isFiremaking || skill.id === THIEVING_ID || skill.id === MINING_ID ||
    skill.id === WOODCUTTING_ID || skill.id === "melvorD:Agility";
  const unitsDependOnLevel =
    skill.id === SMITHING_ID ||
    skill.id === "melvorD:Crafting" ||
    skill.id === FLETCHING_ID ||
    skill.id === HERBLORE_ID ||
    skill.id === SUMMONING_ID;
  const skillHasInputs = states.some((s) => s.act.inputs.length > 0 || requiresAlternativeCost(s.act));

  const actionMasteryPresDelta = (lvl: number): number => {
    if (skill.id === SMITHING_ID) return 5 * Math.floor(Math.min(lvl, 80) / 20) + (lvl >= 99 ? 10 : 0);
    if (skill.id === FLETCHING_ID) return fletchingPreservation(lvl);
    if (skill.id === "melvorD:Crafting" || skill.id === HERBLORE_ID) {
      return Math.max(0, lvl - 1) * 0.2 + (lvl >= 99 ? 5 : 0);
    }
    return 0;
  };

  const getUnits = (s: ActState): Rates => {
    if (s.unitVer !== unitVersion || requiresAlternativeCost(s.act)) {
      const presForAct = unitsDependOnLevel
        ? preservationRatio(skill, mods, dyn.preservationPct + actionMasteryPresDelta(s.level))
        : cachedPres;
      let selectedAction: MasteryActionSnapshot | undefined = s.act;
      if (requiresAlternativeCost(s.act)) {
        const candidates = alternativeRecipes(s.act).filter((act) =>
          act.inputs.every((input) => (budget.get(input.itemId) ?? 0) >= input.quantity || unitHours.has(input.itemId)));
        candidates.sort((a, b) => {
          const missingCost = (act: MasteryActionSnapshot): number => act.inputs.reduce((sum, input) =>
            sum + Math.max(0, input.quantity - (budget.get(input.itemId) ?? 0)) *
              (unitHours.get(input.itemId) ?? 0), 0);
          return missingCost(a) - missingCost(b) || b.productQty - a.productQty;
        });
        selectedAction = candidates[0];
      }
      s.rates.selectedAction = selectedAction;
      const pigMonkey = skill.id === "melvorD:Crafting" && snapshot.activeSummoningSynergyKey === PIG_MONKEY_SYNERGY && isDragonhideCraft(s.act)
        ? resolveSummoningSynergy(snapshot, PIG_MONKEY_SYNERGY, "melvorF:Monkey", "melvorF:Pig", mods)
        : undefined;
      const units = (selectedAction?.inputs ?? []).map((inp) => {
        let qty = inp.itemId === "melvorD:Coal_Ore" ? inp.quantity * smithCoalScale : inp.quantity;
        qty = dragonhideInputQuantity(!!pigMonkey, skill.id, s.act, inp.itemId, qty);
        return {
          itemId: inp.itemId,
          units: qty * (1 - presForAct),
        };
      });
      if (pigMonkey) {
        const use = summoningSynergyUse(snapshot, pigMonkey, 1000, 2, 1, mods);
        for (const id in use.inputs) units.push({ itemId: id, units: use.inputs[id]! });
      }
      if (skill.id === COOKING_ID && snapshot.activeSummoningSynergyKey === "melvorF:Mole|melvorF:Pig") {
        const synergy = resolveSummoningSynergy(snapshot, "melvorF:Mole|melvorF:Pig", "melvorF:Pig", "melvorF:Mole", mods);
        if (synergy) {
          const use = summoningSynergyUse(snapshot, synergy, 1000, 2, 1, mods);
          for (const [itemId, quantity] of Object.entries(use.inputs)) units.push({ itemId, units: quantity });
        }
      }
      let gatherH = 0;
      for (const u of units) {
        gatherH += u.units * (unitHours.get(u.itemId) ?? DEFAULT_UNIT_HOURS);
      }
      s.rates.unitsPerAction = units;
      s.rates.gatherHoursPerAction = gatherH;
      s.rates.uncovered = false;
      s.unitVer = unitVersion;
    }
    return s.rates;
  };

  let currentSkillXp = Math.max(skill.xp, xpForLevel(skill.level));
  let currentSkillLevel = Math.max(skill.level, xpToLevel(currentSkillXp));
  let eligibleStates = states.filter((s) => s.act.levelReq <= currentSkillLevel);
  let realmUnlocked = formula.unlockedActions;
  const nextSkillBoundary = (): number => {
    if (skill.id === THIEVING_ID) return currentSkillLevel + 1;
    let next = BASE_GAME_SKILL_CAP;
    for (const level of skill.realmMasteryUnlockLevels ?? []) {
      if (level > currentSkillLevel && level < next) next = level;
    }
    for (const { act } of states) {
      if (act.levelReq > currentSkillLevel && act.levelReq < next) next = act.levelReq;
    }
    return next;
  };
  let nextSkillXp = nextSkillBoundary() <= BASE_GAME_SKILL_CAP && currentSkillLevel < BASE_GAME_SKILL_CAP
    ? xpForLevel(nextSkillBoundary()) : Infinity;
  const skillXpModPct =
    skill.xpModPct +
    mods.globalSkillXpPct +
    mods.nonCombatSkillXpPct +
    (mods.skillXpBonusPct[skill.id] ?? 0);

  const pigMole = snapshot.activeSummoningSynergyKey === "melvorF:Mole|melvorF:Pig";
  let gloveCharges = skill.id === COOKING_ID ? snapshot.activeCookingGloveCharges ?? 0 : 0;
  let cookBonus = mods.successfulCookChancePct ?? 0;
  const cookingSuccess = (s: ActState): number | undefined => cookingActionSuccessRatio(
    s.act, cookBonus, pigMole, s.level
  );
  const skillXpPerAction = (s: ActState): number => {
    const successXp = Math.max(1, modifyXp(s.act.baseXp, skillXpModPct, snapshot.globalModifiers.halveSkillXp));
    if (skill.id === FISHING_ID) {
      const area = fishingAreaForAction(snapshot, s.act);
      const chances = area && fishingActionChances(snapshot, skill, s.act, area,
        snapshot.globalModifiers.fishingSpecialShiftPct + mods.fishingSpecialBonusPct, s.level, pool);
      if (!chances) return 0;
      return (1 - chances.junk) * successXp +
        chances.junk * modifyXp(1, skillXpModPct, snapshot.globalModifiers.halveSkillXp);
    }
    if (skill.id !== COOKING_ID) return successXp;
    const success = cookingSuccess(s);
    if (success === undefined) return 0;
    return success * successXp + (1 - success) * modifyXp(1, skillXpModPct, snapshot.globalModifiers.halveSkillXp);
  };

  // Reuse one record per action. Mastery XP depends on the entire realm's current
  // levels, so refresh it on every comparison even when interval and inputs are unchanged.
  const rates = (s: ActState): Rates => {
    const r = getUnits(s);
    if (s.intervalVer !== intervalVersion) {
      s.cachedMxpIntMs = masteryXpIntervalMs(skill.id, s.act, rawIntervalMsFor(s),
        skill.id === "melvorD:Agility" ? undefined : skill.masteryModifiedIntervalMs);
      r.intervalSec = Math.max(0.25, intervalMsFor(s) / 1000);
      s.intervalVer = intervalVersion;
    }
    const { actionMasteryXp, poolMasteryXp } = masteryXpPerAction({
      unlockedActions: realmUnlocked,
      totalCurrentMasteryLevels: currentLevelsSum,
      trueMaxMasteryLevels: maxLevelsSum,
      trueTotalActions: formula.trueTotalActions,
      actionMasteryLevel: s.level,
      modifiedIntervalMs: s.cachedMxpIntMs,
      masteryXpModPct: baseMasteryModPct + dyn.masteryPct,
      skillLevel: currentSkillLevel,
      halveMasteryXp: snapshot.globalModifiers.halveMasteryXp,
    });
    r.poolPerAction = poolMasteryXp + tokenPoolPerUnlock * realmUnlocked;
    r.mxp = actionMasteryXp;
    r.mxpPerSec = actionMasteryXp / r.intervalSec;
    r.poolPerSec = r.poolPerAction / r.intervalSec;
    return r;
  };

  const covered = (r: Rates): boolean => {
    // Stock can only fall. A shortfall persists until getUnits refreshes the recipe.
    if (r.uncovered) return false;
    for (const u of r.unitsPerAction) {
      if ((budget.get(u.itemId) ?? 0) < Math.max(1, u.units)) {
        r.uncovered = true;
        return false;
      }
    }
    return true;
  };

  const gatherRatio = (r: Rates): number =>
    covered(r) ? 0 : r.gatherHoursPerAction / (r.intervalSec / 3600);

  // Time accounting: track both gross hours for this skill and net residual hours beyond Level 99.
  let activeSeconds = 0;
  let grossActiveSeconds = 0;
  let gatherHours = 0;
  let grossGatherHours = 0;
  let creditSeconds = Math.max(0, (params.skillLevelingActiveHours ?? 0) * 3600);
  const produced = new Map<string, number>();
  const steps: MasteryActionStep[] = [];
  const poolTargetsMap = new Map<string, MasteryPoolTarget>();
  let iterations = 0;
  let reachedTarget = false;
  let blocker: string | undefined;
  let boundaryBlocker: string | undefined;
  let lastStepKey = "";

  const markHerbloreTier = (s: ActState, level: number): void => {
    const ids = s.act.potionIds;
    if (!ids || skill.id !== HERBLORE_ID) return;
    const tier = level >= 90 ? 3 : level >= 50 ? 2 : level >= 20 ? 1 : 0;
    if (ids[tier]) discovered.add(ids[tier]);
  };

  const setLevelFromXp = (s: ActState): void => {
    const oldLevel = s.level;
    const newLevel = Math.min(BASE_GAME_MASTERY_CAP, Math.max(s.level, xpToLevel(s.xp)));
    currentLevelsSum += newLevel - oldLevel;
    s.level = newLevel;
    if (newLevel !== oldLevel && intervalDependsOnLevel) {
      s.intervalVer = 0;
    }
    if (newLevel !== oldLevel && unitsDependOnLevel) {
      s.unitVer = 0;
    }
    if (isFiremaking && oldLevel < BASE_GAME_MASTERY_CAP && newLevel >= BASE_GAME_MASTERY_CAP) {
      dyn.masteryPct += 0.25;
    }
  };

  const applyCheckpoints = (): void => {
    const pct = (pool / baseCap) * 100;
    const prevIntPct = dyn.intervalPct;
    const prevFlatMs = dyn.flatMs;
    const prevPres = dyn.preservationPct;
    const prevStealth = dyn.thievingStealth;
    const prevNodeHp = dyn.miningNodeHp;
    for (const cp of checkpoints) {
      if (!cp.passed && pct >= cp.pct) {
        cp.passed = true;
        cp.apply();
      }
    }
    if (
      dyn.intervalPct !== prevIntPct ||
      dyn.flatMs !== prevFlatMs ||
      dyn.thievingStealth !== prevStealth ||
      dyn.miningNodeHp !== prevNodeHp
    ) {
      intervalVersion += 1;
    }
    if (dyn.preservationPct !== prevPres) {
      unitVersion += 1;
      cachedPres = preservationRatio(skill, mods, dyn.preservationPct);
    }
  };

  const floor = baseCap * (poolFloorPct / 100);
  const order: ActState[] = [];
  const spendPool = (): void => {
    // Always rebuild in catalog order so a stable sort preserves the original ties.
    order.length = 0;
    let totalNeed = 0;
    for (const s of states) {
      const remaining = need(s);
      if (remaining > 0 && (skill.id !== SMITHING_ID || smithingCostsSupported(s.act, mods, snapshot))) {
        order.push(s);
        totalNeed += remaining;
      }
    }
    if (order.length === 0) return;
    const drain = totalNeed <= pool && !(skill.id === HERBLORE_ID && order.some((s) =>
      s.act.potionIds?.some((id) => !discovered.has(id))));
    let excess = drain ? pool : pool - floor;
    if (excess <= 0) return;
    if (!skillHasInputs) {
      order.sort((a, b) => a.level - b.level);
    } else {
      for (const s of order) {
        if ((!s.act.inputs.length && !requiresAlternativeCost(s.act)) ||
            (skill.id === SMITHING_ID && !smithingCostsSupported(s.act, mods, snapshot))) continue;
        const r = rates(s);
        // Estimate whether banked inputs can actually finish this action, not just 1 action.
        let deficitFactor = 1;
        if (covered(r)) {
          deficitFactor = 0.15;
          const estActions = r.mxp > 0 ? awardsToExceed(s.xp, poolTargetXp - 1, r.mxp) : Infinity;
          let minCoverage = Infinity;
          for (const u of r.unitsPerAction) {
            minCoverage = Math.min(minCoverage, u.units > 0 ? (budget.get(u.itemId) ?? 0) / (u.units * estActions) : 1);
          }
          if (minCoverage < 0.8) deficitFactor = 1 - minCoverage * 0.7;
        }
        s.supplyScore = (r.gatherHoursPerAction / Math.max(1e-6, r.mxp)) * deficitFactor;
      }
      order.sort((a, b) => {
        if (Math.abs(a.supplyScore - b.supplyScore) > 1e-9 && Math.max(a.supplyScore, b.supplyScore) > 1e-7) {
          return b.supplyScore - a.supplyScore;
        }
        return a.level - b.level;
      });
    }
    for (const s of order) {
      if (excess <= 0) break;
      if (xpForLevel(s.level + 1) + 1 - s.xp > excess) continue;
      let maxLevel = BASE_GAME_MASTERY_CAP;
      const ids = s.act.potionIds;
      if (skill.id === HERBLORE_ID && ids) {
        // Live `Herblore.tierMasteryLevels[i]` is the Mastery level at which potion tier i unlocks
        // (1, 20, 50, 90), so potion tier k must be brewed before tier k+1 opens.
        const tierLevels = snapshot.skillCatalog?.herbloreTierMasteryLevels ?? [1, 20, 50, 90];
        for (let k = 0; k < tierLevels.length - 1; k += 1) {
          const capLevel = (tierLevels[k + 1] ?? 90) - 1;
          const potionId = ids[k];
          if (s.level <= capLevel && potionId && !discovered.has(potionId)) {
            maxLevel = capLevel;
            if (excess >= xpForLevel(capLevel + 1) + 1 - s.xp && herbloreWarnings.length === 0) {
              herbloreWarnings.push(`Craft ${s.act.name} once at Lv ${capLevel} before spending pool XP past it.`);
            }
            break;
          }
        }
      }
      // Only whole level purchases exist. Compare the actual cost to the
      // available balance, without rounding a fractional shortfall away.
      let endLevel = s.level;
      while (endLevel < maxLevel) {
        const mid = Math.ceil((endLevel + maxLevel) / 2);
        if (xpForLevel(mid) + 1 - s.xp <= excess) endLevel = mid;
        else maxLevel = mid - 1;
      }
      if (endLevel === s.level) continue;
      const fromLevel = s.level;
      const endXp = xpForLevel(endLevel) + 1;
      const take = endXp - s.xp;
      s.xp = endXp;
      pool -= take;
      excess -= take;
      setLevelFromXp(s);
      const prev = poolTargetsMap.get(s.act.id);
      if (prev) {
        prev.toLevel = s.level;
        prev.poolXpSpent += take;
      } else {
        poolTargetsMap.set(s.act.id, {
          actionId: s.act.id,
          actionName: s.act.name,
          fromLevel,
          toLevel: s.level,
          poolXpSpent: take,
          reason:
            (skill.id !== SMITHING_ID || smithingCostsSupported(s.act, mods, snapshot)) && getUnits(s).gatherHoursPerAction > 0.002
              ? "Hardest to supply, so pool XP saves the most gathering"
              : s.startLevel < 70
                ? "Lifts a low-mastery action out of the slow early levels"
                : "Finishes a remaining action",
        });
      }
    }
  };

  const allDone = (): boolean => states.every((s) => need(s) <= 0);

  // Capture the comparison before reusable rate records or the bank can change.
  const initialCandidates = states.filter((s) => skill.id !== SMITHING_ID || smithingCostsSupported(s.act, mods, snapshot)).map((s) => {
    const r = rates(s);
    return { s, r, score: r.poolPerSec / (1 + gatherRatio(r)) };
  });
  const bestInitial = [...initialCandidates].sort((a, b) => b.score - a.score)[0];
  const lowestBanked = [...initialCandidates]
    .filter((c) => c.s.startLevel < BASE_GAME_MASTERY_CAP)
    .filter((c) => c.r.unitsPerAction.every((u) => (params.bankBudget?.get(u.itemId) ?? 0) > 0 || c.r.unitsPerAction.length === 0))
    .sort((a, b) => a.s.startLevel - b.s.startLevel)[0];
  let whyNote: string | undefined;
  if (bestInitial && lowestBanked && bestInitial.s !== lowestBanked.s) {
    const bestHr = bestInitial.r.poolPerSec * 3600;
    const lowHr = lowestBanked.r.poolPerSec * 3600;
    if (lowHr > 0 && bestHr / lowHr >= 1.5) {
      whyNote = `${shortName(bestInitial.s.act.name)} makes about ${fmtK(bestHr)} pool XP per hour right now, versus about ${fmtK(lowHr)} for ${shortName(lowestBanked.s.act.name)}.`;
    }
  }

  for (; iterations < MAX_ITERATIONS; iterations += 1) {
    if (skill.id === "melvorD:Agility") {
      if (boundaryBlocker) { blocker = boundaryBlocker; break; }
      if ((params.stopAtPoolPct !== undefined && pool >= baseCap * params.stopAtPoolPct / 100) ||
          (params.stopAtPoolPct === undefined && allDone())) {
        reachedTarget = true;
        break;
      }
      if (!agilityCourse.length || agilityCourse.some((s) => !s)) {
        blocker = "Agility mastery: the active built course or its mastery actions are unavailable.";
        break;
      }
      if (agilityCourse.some((s) => !acceptsAgilityPair(snapshot, s!.act.id)) ||
          (snapshot.activePotions?.[skill.id]?.charges ?? 0) > 0) {
        blocker = "Agility mastery: boosted course charge depletion is not modeled.";
        break;
      }
      if (params.stopAtPoolPct === undefined) {
        blocker = "Agility mastery: changing obstacles and spending pool XP on a course are not priced.";
        break;
      }
      if (currentSkillLevel < BASE_GAME_SKILL_CAP &&
          !agilityCourse.every((s) => s && agilityCrossings(snapshot, skill, s.act, mods))) {
        blocker = "Agility mastery: the skill-99 pool allocation crossing is not verified for this course.";
        break;
      }
    }
    applyCheckpoints();
    const poolPct = (pool / baseCap) * 100;
    if (params.stopAtPoolPct !== undefined && poolPct >= params.stopAtPoolPct) {
      reachedTarget = true;
      break;
    }
    if (params.stopAtPoolPct === undefined) spendPool();
    if (params.stopAtPoolPct === undefined && allDone()) {
      reachedTarget = true;
      break;
    }

    const aboveFloor = pool >= floor;
    const usable = (s: ActState): boolean => {
      if (requiresAlternativeCost(s.act) && !getUnits(s).selectedAction) {
        blocker = `${skill.name}: no funded, verified alternative ingredient basket is available for ${s.act.name}.`;
        return false;
      }
      if (skill.id === SMITHING_ID && !smithingCostsSupported(s.act, mods, snapshot)) {
        blocker = "Smithing: modified recipe costs or outputs are not verified.";
        return false;
      }
      if (s.unpricedAlternative.some((inp) => (budget.get(inp.itemId) ?? 0) < inp.quantity)) {
        blocker = `${skill.name}: an alternative ingredient production cost is unavailable for ${s.act.name}.`;
        return false;
      }
      if (s.unpricedSmithing.some((inp) => (budget.get(inp.itemId) ?? 0) < Math.max(1, inp.quantity))) {
        blocker = "Smithing supply: modified ingredient production costs are not verified.";
        return false;
      }
      if (s.unpricedFish.length && s.unpricedFish.some((inp) => (budget.get(inp.itemId) ?? 0) < Math.max(1, inp.quantity))) {
        blocker = "Fishing supply: no verified raw fish production rate is available for this input.";
        return false;
      }
      if (skill.id === FISHING_ID) {
        const area = fishingAreaForAction(snapshot, s.act);
        if (!area || !fishingAreaAccessible(snapshot, area)) return false;
        if (!fishingActionChances(snapshot, skill, s.act, area, fishingShift, s.level, pool)) {
          blocker = FISHING_ROLL_BLOCKER;
          return false;
        }
      }
      if (skill.id === COOKING_ID && cookingSuccess(s) === undefined) {
        blocker = COOKING_CAP_BLOCKER;
        return false;
      }
      if (skill.id === COOKING_ID && s.act.perfectProductId && s.act.perfectCookingEnabled === undefined &&
        s.level !== (s.act.capturedMasteryLevel ?? s.act.masteryLevel)) {
        blocker = "Cooking: the Perfect Cooking setting is unavailable after a recipe mastery change.";
        return false;
      }
      if (skill.id === COOKING_ID && pigMole) {
        const synergy = resolveSummoningSynergy(snapshot, "melvorF:Mole|melvorF:Pig", "melvorF:Pig", "melvorF:Mole", mods);
        if (!synergy) {
          blocker = "Cooking: active Pig + Mole tablets or synergy eligibility are missing.";
          return false;
        }
        const tablets = summoningSynergyUse(snapshot, synergy, 1000, 2, 1, mods).inputs;
        if (Object.entries(tablets).some(([id, qty]) =>
          (budget.get(id) ?? 0) < Math.max(1, qty) && !unitHours.has(id))) {
          blocker = "Cooking: Pig + Mole tablet stock is exhausted and verified tablet production is unavailable.";
          return false;
        }
      }
      if (skill.id === SUMMONING_ID) {
        blocker = "Summoning mastery: changing tablet ingredient choices, discounts, and currency costs are not yet priced across mastery thresholds.";
        return false;
      }
      return true;
    };
    let best: { s: ActState; r: Rates; score: number } | undefined;
    for (const s of eligibleStates) {
      // A full pool cannot fund an unaffordable purchase by training a maxed action.
      if (params.stopAtPoolPct === undefined && pool >= effCap &&
        s.level >= BASE_GAME_MASTERY_CAP && currentSkillLevel >= BASE_GAME_SKILL_CAP) continue;
      if (!usable(s)) continue;
      const r = rates(s);
      const useful = need(s) > 0 ? r.mxpPerSec : 0;
      const gain = aboveFloor && params.stopAtPoolPct === undefined ? useful + r.poolPerSec : r.poolPerSec;
      const score = gain / (1 + gatherRatio(r));
      if (!best || score > best.score) best = { s, r, score };
    }
    if (skill.id === "melvorD:Agility") {
      const next = agilityCourse[agilityCursor];
      best = next && eligibleStates.includes(next) && usable(next)
        ? { s: next, r: rates(next), score: 0 }
        : undefined;
    } else if (params.forcedOrder) {
      const forcedId = params.forcedOrder.find((id) => {
        const st = states.find((x) => x.act.id === id);
        return st !== undefined && need(st) > 0;
      });
      const forced = states.find((x) => x.act.id === forcedId);
      if (forced && eligibleStates.includes(forced) && usable(forced)) {
        const r = rates(forced);
        best = { s: forced, r, score: r.poolPerSec };
      }
    }
    if (!best) {
      blocker ??= skill.id === FISHING_ID
        ? "Fishing: the action's area or its fish, junk and special roll chances are unavailable."
        : `${skill.name}: no accessible, verified action can advance the remaining mastery.`;
      break;
    }
    blocker = undefined;

    // No Woodcutting Multi-Tree pairing here: the snapshot cannot observe which trees the player
    // actually has selected (tree capacity alone is not an active setup), and forcing a partner
    // would also replace each tree's own mastery interval. Each chunk advances the single best
    // action at its own interval; the planner's leveling model covers the multi-tree strategy.
    const primary = best;
    const { s, r } = primary;
    const skillGain = skillXpPerAction(s);
    let actionsCount = Infinity;
    if (s.level < BASE_GAME_MASTERY_CAP && r.mxp > 0) {
      actionsCount = awardsToExceed(s.xp, xpForLevel(s.level + 1), r.mxp);
    }
    if (Number.isFinite(nextSkillXp) && skillGain > 0) {
      // Cooking and Fishing use expected XP across different outcomes, not
      // a known constant award. Re-evaluate if the estimate lands exactly at T.
      const toUnlock = isFishing || skill.id === COOKING_ID
        ? Math.max(1, Math.ceil((nextSkillXp - currentSkillXp) / skillGain))
        : awardsToExceed(currentSkillXp, nextSkillXp, skillGain);
      actionsCount = Math.min(actionsCount, toUnlock);
    }
    // Pool checkpoints and affordability are inclusive, unlike earned levels.
    if (params.stopAtPoolPct === undefined) {
      const remaining = states.reduce((sum, st) => sum + need(st), 0) - pool;
      const gain = r.poolPerAction + (need(s) > 0 ? r.mxp : 0);
      if (remaining > 0 && gain > 0) actionsCount = Math.min(actionsCount, Math.ceil(remaining / gain));
    }
    if (r.poolPerAction > 0 && pool < effCap) {
      let nextPool = effCap;
      for (const cp of checkpoints) {
        if (!cp.passed) nextPool = Math.min(nextPool, baseCap * cp.pct / 100);
      }
      if (params.stopAtPoolPct !== undefined) nextPool = Math.min(nextPool, baseCap * params.stopAtPoolPct / 100);
      if (!aboveFloor) nextPool = Math.min(nextPool, floor);
      actionsCount = Math.min(actionsCount, Math.max(1, Math.ceil((nextPool - pool) / r.poolPerAction)));
    }
    if (covered(r)) {
      for (const u of r.unitsPerAction) {
        if (u.units > 0) actionsCount = Math.min(actionsCount, Math.floor((budget.get(u.itemId) ?? 0) / u.units));
      }
    }
    if (requiresAlternativeCost(s.act) || s.unpricedAlternative.length) {
      for (const u of r.unitsPerAction) {
        if (u.units > 0 && !unitHours.has(u.itemId)) {
          // Expected preservation cannot fund another batch without a whole starting basket.
          const startingCost = r.selectedAction?.inputs.find((input) => input.itemId === u.itemId)?.quantity ?? u.units;
          actionsCount = Math.min(actionsCount, Math.floor((budget.get(u.itemId) ?? 0) / startingCost));
        }
      }
    }
    if (gloveCharges) actionsCount = Math.min(actionsCount, gloveCharges);
    if (skill.id === "melvorD:Agility") actionsCount = 1;
    if (!Number.isFinite(actionsCount) || actionsCount <= 0) {
      blocker = `${skill.name}: no positive, finite mastery progress is available.`;
      break;
    }
    const t = actionsCount * r.intervalSec;
    const phaseReason = aboveFloor
      ? "Fastest way to finish the remaining actions"
      : "Builds Mastery Pool XP fastest";
    const stepFrom = primary.s.level;
    let chunkGatherHours = 0;
    let usedBank = false;
    const effectiveSeconds = Math.max(0, t - Math.min(creditSeconds, t));
    const creditUsed = t - effectiveSeconds;
    creditSeconds -= creditUsed;
    {
      const tg = primary;
      const actions = actionsCount;
      const cookingChance = skill.id === COOKING_ID ? cookingSuccess(tg.s)! : 1;
      const area = skill.id === FISHING_ID ? fishingAreaForAction(snapshot, tg.s.act) : undefined;
      const fishChance = area
        ? fishingActionChances(snapshot, skill, tg.s.act, area,
            snapshot.globalModifiers.fishingSpecialShiftPct + mods.fishingSpecialBonusPct, tg.s.level, pool)?.fish ?? 0
        : 1;
      currentSkillXp += actions * skillGain;
      if (currentSkillXp > nextSkillXp) {
        currentSkillLevel = Math.max(currentSkillLevel, xpToLevel(currentSkillXp));
        eligibleStates = states.filter((st) => st.act.levelReq <= currentSkillLevel);
        realmUnlocked = unlockedMasteryActions(skill, currentSkillLevel);
        nextSkillXp = currentSkillLevel < BASE_GAME_SKILL_CAP ? xpForLevel(nextSkillBoundary()) : Infinity;
        if (skill.id === THIEVING_ID) intervalVersion += 1;
      }
      const fromLevel = tg.s.level;
      const poolBefore = pool;
      tg.s.xp += tg.r.mxp * actions;
      pool = Math.min(effCap, pool + tg.r.poolPerAction * actions);
      const crossedCheckpoint = checkpoints.find((cp) =>
        cp.helpsCompletion && poolBefore < baseCap * cp.pct / 100 && pool >= baseCap * cp.pct / 100);
      const crossing = skill.id === WOODCUTTING_ID ? woodcuttingCrossings(snapshot, skill, tg.s.act, mods) :
        skill.id === "melvorD:Agility" ? agilityCrossings(snapshot, skill, tg.s.act, mods) :
        skill.id === FLETCHING_ID ? fletchingCrossings(snapshot, skill, mods, tg.s.act) :
        skill.id === SMITHING_ID ? smithingCrossings(snapshot, skill, mods, tg.s.act) : undefined;
      if (crossedCheckpoint && !(verifiedJunkCheckpoint && crossedCheckpoint.pct === 25) &&
        !crossing?.poolPcts.includes(crossedCheckpoint.pct)) {
        boundaryBlocker ??= `${skill.name}: the rate used by the action crossing the ${crossedCheckpoint.pct}% mastery pool checkpoint is not verified.`;
      }
      setLevelFromXp(tg.s);
      if (tg.s.level > fromLevel) {
        const after = tg.s.level;
        const verifiedFishingRoll = fishingShift === 0 && snapshot.globalModifiers.fishingSpecialShiftPct === 0 &&
          ((fromLevel === 49 && after === 50) || (fromLevel === 64 && after === 65));
        const affectsRate =
          (isFishing && !verifiedFishingRoll) || skill.id === COOKING_ID || skill.id === MINING_ID ||
          skill.id === "melvorD:Crafting" || (skill.id === FLETCHING_ID && !crossing) || skill.id === HERBLORE_ID ||
          ((skill.id === WOODCUTTING_ID || skill.id === "melvorD:Agility") &&
            (after === 99 || Math.floor(after / 10) > Math.floor(fromLevel / 10)) &&
            !crossing?.masteryLevels.includes(after)) ||
          (skill.id === SMITHING_ID && (after % 10 === 0 || after === 99) && !crossing);
        if (affectsRate) {
          boundaryBlocker ??= `${skill.name}: the rate used by the action crossing ${tg.s.act.name} mastery ${after} is not verified.`;
        }
      }
      markHerbloreTier(tg.s, fromLevel);
      if (tg.s.act.productId) {
        const perfect = skill.id === COOKING_ID
          ? perfectCookRatio(tg.s.act, mods.perfectCookChancePct, fromLevel)
          : 0;
        const outUnits =
          actions * cookingChance * fishChance *
          actionOutputQuantity(
            skill,
            tg.r.selectedAction ?? tg.s.act,
            { ...mods, globalDoublingPct: mods.globalDoublingPct + dyn.doublingPct },
            fromLevel,
            poolBefore
          );
        if (outUnits > 0 && perfect < 1) {
          produced.set(tg.s.act.productId, (produced.get(tg.s.act.productId) ?? 0) + outUnits * (1 - perfect));
        }
        const perfectId = tg.s.act.perfectProductId;
        if (outUnits > 0 && perfect > 0 && perfectId) {
          produced.set(perfectId, (produced.get(perfectId) ?? 0) + outUnits * perfect);
        }
      }
      if (skill.id === COOKING_ID && pigMole) {
        produced.set("melvorD:Coal_Ore", (produced.get("melvorD:Coal_Ore") ?? 0) + 100 * (1 - cookingChance) * actions);
      }
      for (const u of tg.r.unitsPerAction) {
        const units = u.units * actions;
        const fromBank = Math.min(budget.get(u.itemId) ?? 0, units);
        if (fromBank > 0) {
          budget.set(u.itemId, (budget.get(u.itemId) ?? 0) - fromBank);
          consumed.set(u.itemId, (consumed.get(u.itemId) ?? 0) + fromBank);
          usedBank = true;
        }
        const short = units - fromBank;
        if (short > 0) {
          const gH = short * (unitHours.get(u.itemId) ?? DEFAULT_UNIT_HOURS);
          grossGatherHours += gH;
          // Always charge material gathering cost even while active crafting time is credited to Lv 1->99 leveling.
          chunkGatherHours += gH;
        }
      }
    }
    if (gloveCharges) {
      gloveCharges -= actionsCount;
      if (!gloveCharges) cookBonus -= COOKING_GLOVE_BONUS_PCT;
    }
    grossActiveSeconds += t;
    activeSeconds += effectiveSeconds;
    gatherHours += chunkGatherHours;

    if (skill.id === "melvorD:Agility") agilityCursor = (agilityCursor + 1) % agilityCourse.length;

    const stepKey = primary.s.act.id;
    const alternativeNote = requiresAlternativeCost(primary.s.act)
      ? primary.r.selectedAction?.inputs.map((input) => `${input.quantity} ${snapshot.items[input.itemId]?.name ?? input.itemId}`).join(" + ")
      : undefined;
    const stepIdentity = `${stepKey}:${alternativeNote ?? ""}`;
    const stepActive = t / 3600;
    const last = steps[steps.length - 1];
    if (last && lastStepKey === stepIdentity) {
      last.toLevel = primary.s.level;
      last.activeHours += stepActive;
      last.gatherHours += chunkGatherHours;
      last.actionsCount += actionsCount;
      last.usesBankedInputs = last.usesBankedInputs || usedBank;
    } else {
      steps.push({
        actionId: stepKey,
        actionName: primary.s.act.name,
        fromLevel: stepFrom,
        toLevel: primary.s.level,
        activeHours: stepActive,
        gatherHours: chunkGatherHours,
        actionsCount,
        usesBankedInputs: usedBank,
        ...(alternativeNote ? { bankNote: `Inputs per action: ${alternativeNote}` } : {}),
        reason: phaseReason,
      });
      lastStepKey = stepIdentity;
    }
  }

  if (!reachedTarget && !allDone()) {
    blocker ??= `${skill.name}: mastery simulation ended before the remaining actions were completed.`;
  }

  const finalPoolPct = Math.min(100, (pool / baseCap) * 100);
  let totalActiveHours = grossActiveSeconds / 3600;
  let totalGatherHours = grossGatherHours;
  let totalWallHours = 0;
  let residualActiveHours = activeSeconds / 3600;
  let residualGatherHours = gatherHours;
  const residualWallHours = 0;

  // Plain-language summaries.
  const poolTargets = [...poolTargetsMap.values()].sort((a, b) => b.poolXpSpent - a.poolXpSpent);
  const first = steps[0];
  const bankFor = (id: string): number => {
    const act = skill.masteryActions.find((a) => a.id === id);
    const itemId = act?.inputs[0]?.itemId;
    return itemId ? params.bankBudget?.get(itemId) ?? 0 : 0;
  };
  let nextActionSummary: string;
  if (first) {
    const banked = bankFor(first.actionId);
    nextActionSummary =
      `Train ${first.actionName} (Lv ${first.fromLevel}→${first.toLevel})` +
      (banked > 0 ? `, ${fmtK(banked)} banked` : "");
  } else if (poolTargets.length > 0) {
    nextActionSummary = `Spend pool XP on ${poolTargets
      .slice(0, 3)
      .map((p) => shortName(p.actionName))
      .join(", ")}`;
  } else {
    nextActionSummary = initialRemaining.length === 0
      ? "All base game actions are already at Mastery 99."
      : blocker ?? "No verified mastery action is available.";
  }

  const spendNames = poolTargets.slice(0, 4).map((p) => shortName(p.actionName));
  const poolSummary =
    initialRemaining.length === 0
      ? "Nothing left to spend."
      : poolFloorPct === 0
        ? `Spend pool XP immediately${spendNames.length > 0 ? ` on ${spendNames.join(", ")}` : ""} (no completion-speed checkpoint to hold).`
        : initialPoolPct < poolFloorPct
          ? `Build the pool to ${poolFloorPct}%, then spend the excess${spendNames.length > 0 ? ` on ${spendNames.join(", ")}` : ""}.`
          : `Keep the pool above ${poolFloorPct}% and spend the excess${spendNames.length > 0 ? ` on ${spendNames.join(", ")}` : ""}.`;

  const supplyWarning =
    totalGatherHours > 0.5
      ? `About ${totalGatherHours.toFixed(1)}h of extra gathering is needed once banked stock runs out.`
      : undefined;

  const plan: SkillMasteryPlan = {
    skillId: skill.id,
    skillName: skill.name,
    totalActiveHours,
    totalGatherHours,
    totalWallHours,
    remainingActionsCount: initialRemaining.length,
    currentPoolPct: initialPoolPct,
    targetPoolPct: finalPoolPct,
    steps,
    poolTargets,
    nextActionSummary,
    poolSummary,
    supplyWarning,
    herbloreWarning: herbloreWarnings.length > 0 ? herbloreWarnings[0] : undefined,
    whyNote,
  };

  const newlyMaxedCount = isFiremaking
    ? states.filter((st) => st.startLevel < BASE_GAME_MASTERY_CAP && st.level >= BASE_GAME_MASTERY_CAP).length
    : undefined;

  return {
    plan,
    residualActiveHours,
    residualGatherHours,
    residualWallHours,
    consumed,
    produced,
    finalPoolPct,
    reachedTarget,
    ...((blocker ?? boundaryBlocker) ? { blocker: blocker ?? boundaryBlocker } : {}),
    ...(newlyMaxedCount !== undefined ? { newlyMaxedCount } : {}),
  };
}

export interface SimulateAllParams {
  snapshot: CompletionSnapshot;
  mods: SimModifiers;
  unitHours: Map<string, number>;
  allocation: BankAllocation;
  levelingHoursBySkill: Record<string, number>;
  /** Baseline results to reuse for skills a counterfactual does not touch. */
  reuse?: SimulateAllResult;
  /** Skills that must be re-simulated when `reuse` is given; `"all"` re-simulates everything. */
  affected?: Set<string> | "all";
  /** Daily active/check-in hours (1..24) for Farming offline replant lag. */
  dailyUptimeHours?: number;
}

export interface SimulateAllResult {
  results: Map<string, SimulateSkillResult>;
  budgets: Map<string, Map<string, number>>;
  /** Global Mastery XP bonus (%) propagated from newly maxed Firemaking logs to each skill. */
  fmBonusBySkill?: Map<string, number>;
}

/**
 * Runs every base game mastery skill in priority order, sharing the allocation's bank stock between them.
 */
export function simulateAllMastery(params: SimulateAllParams): SimulateAllResult {
  const { snapshot, mods, unitHours, allocation, levelingHoursBySkill } = params;
  const remainingBank = new Map(allocation.mode === "longTerm" ? allocation.surplus : allocation.bank);
  const results = new Map<string, SimulateSkillResult>();
  const budgets = new Map<string, Map<string, number>>();

  const skills = Object.values(snapshot.skills).filter((s) => s.hasMastery && s.masteryActions.length > 0);
  const target99Xp = xpForLevel(BASE_GAME_MASTERY_CAP);
  const itemConsumers = new Map<string, Set<string>>();
  for (const sk of skills) {
    for (const act of sk.masteryActions) {
      if (act.masteryLevel >= BASE_GAME_MASTERY_CAP || act.masteryXp > target99Xp) continue;
      for (const inp of [...act.inputs, ...(act.alternativeCosts ?? []).flatMap((option) => option.itemCosts)]) {
        if ((remainingBank.get(inp.itemId) ?? 0) <= 0) continue;
        let set = itemConsumers.get(inp.itemId);
        if (!set) {
          set = new Set<string>();
          itemConsumers.set(inp.itemId, set);
        }
        set.add(sk.id);
      }
    }
  }
  const oppScoreBySkill = new Map<string, number>();
  for (const sk of skills) {
    if (allocation.mode === "quickWin" && allocation.focusSkillId === sk.id) {
      oppScoreBySkill.set(sk.id, Number.POSITIVE_INFINITY);
      continue;
    }
    const pres = preservationRatio(sk, mods);
    const unmaxed = sk.masteryActions.filter(
      (a) => a.masteryLevel < BASE_GAME_MASTERY_CAP && a.masteryXp <= target99Xp
    );
    const freeAltCount = unmaxed.filter((a) => a.inputs.length === 0 && !requiresAlternativeCost(a)).length;
    let bestPain = 0;
    for (const act of unmaxed) {
      for (const inp of [...act.inputs, ...(act.alternativeCosts ?? []).flatMap((option) => option.itemCosts)]) {
        if ((itemConsumers.get(inp.itemId)?.size ?? 0) < 2) continue;
        const pain =
          ((unitHours.get(inp.itemId) ?? DEFAULT_UNIT_HOURS) * (1 - pres)) /
          Math.max(1, 1 + freeAltCount * 0.25);
        if (pain > bestPain) bestPain = pain;
      }
    }
    oppScoreBySkill.set(sk.id, bestPain);
  }
  const rank = (id: string): number => {
    const idx = MASTERY_SIM_SKILL_ORDER.indexOf(id);
    return idx === -1 ? MASTERY_SIM_SKILL_ORDER.length : idx;
  };
  const topoTier = (id: string): number => {
    if (allocation.mode === "quickWin" && allocation.focusSkillId === id) return -1;
    if (
      id === WOODCUTTING_ID ||
      id === MINING_ID ||
      id === FISHING_ID ||
      id === FARMING_ID ||
      id === THIEVING_ID ||
      id === "melvorD:Astrology" ||
      id === "melvorD:Agility"
    ) {
      return 0;
    }
    if (id === SMITHING_ID) {
      return 1;
    }
    return 2;
  };
  skills.sort((a, b) => {
    const ta = topoTier(a.id);
    const tb = topoTier(b.id);
    if (ta !== tb) return ta - tb;
    const sa = oppScoreBySkill.get(a.id) ?? 0;
    const sb = oppScoreBySkill.get(b.id) ?? 0;
    if (sa !== sb && Math.abs(sb - sa) > 1e-9) return sb - sa;
    return rank(a.id) - rank(b.id);
  });

  const applyFlowToBank = (res: SimulateSkillResult): void => {
    for (const [id, qty] of res.consumed) {
      remainingBank.set(id, Math.max(0, (remainingBank.get(id) ?? 0) - qty));
    }
    // `produced` is an expectation from fractional simulated actions and random doubling.
    // It is not guaranteed stock and must not fund another skill's inventory.
  };

  const fmBonusBySkill = new Map<string, number>();
  let fmGlobalBonusPct = 0;

  for (const skill of skills) {
    const appliedFmBonus = skill.id === FIREMAKING_ID ? 0 : fmGlobalBonusPct;
    const prevFmBonus = params.reuse?.fmBonusBySkill?.get(skill.id) ?? 0;
    const reusable = params.reuse?.results.get(skill.id);
    const skip =
      reusable !== undefined &&
      params.affected !== undefined &&
      params.affected !== "all" &&
      !params.affected.has(skill.id) &&
      appliedFmBonus === prevFmBonus;
    let res: SimulateSkillResult;
    if (skip && reusable) {
      applyFlowToBank(reusable);
      res = reusable;
      const prevBudget = params.reuse?.budgets.get(skill.id);
      if (prevBudget) budgets.set(skill.id, prevBudget);
    } else {
      const budget = new Map(remainingBank);
      budgets.set(skill.id, budget);
      const skillMods =
        appliedFmBonus > 0
          ? { ...mods, globalMasteryXpPct: mods.globalMasteryXpPct + appliedFmBonus }
          : mods;
      res = simulateSkillMastery({
        snapshot,
        skill,
        mods: skillMods,
        unitHours,
        bankBudget: budget,
        skillLevelingActiveHours: levelingHoursBySkill[skill.id] ?? 0,
        dailyUptimeHours: params.dailyUptimeHours,
      });
      applyFlowToBank(res);
    }
    results.set(skill.id, res);
    fmBonusBySkill.set(skill.id, appliedFmBonus);
    if (
      skill.id === FIREMAKING_ID &&
      !mods.firemaking99LogsCredited &&
      (res.newlyMaxedCount ?? 0) > 0
    ) {
      fmGlobalBonusPct = res.newlyMaxedCount! * 0.25;
    }
  }
  return { results, budgets, fmBonusBySkill };
}

const DOWNSTREAM_MASTERY_CACHE = new WeakMap<CompletionSnapshot, Map<string, Set<string>>>();

function getDownstreamMasterySkills(snapshot: CompletionSnapshot): Map<string, Set<string>> {
  const cached = DOWNSTREAM_MASTERY_CACHE.get(snapshot);
  if (cached) return cached;

  const producersOfItem = new Map<string, Set<string>>();
  const masterySkills = Object.values(snapshot.skills).filter((s) => s.hasMastery && s.masteryActions.length > 0);
  for (const sk of masterySkills) {
    for (const act of sk.masteryActions) {
      if (!act.productId) continue;
      let set = producersOfItem.get(act.productId);
      if (!set) {
        set = new Set<string>();
        producersOfItem.set(act.productId, set);
      }
      set.add(sk.id);
    }
  }

  const directConsumers = new Map<string, Set<string>>();
  for (const sk of masterySkills) {
    for (const act of sk.masteryActions) {
      for (const inp of [...act.inputs, ...(act.alternativeCosts ?? []).flatMap((option) => option.itemCosts)]) {
        const prods = producersOfItem.get(inp.itemId);
        if (!prods) continue;
        for (const p of prods) {
          if (p === sk.id) continue;
          let set = directConsumers.get(p);
          if (!set) {
            set = new Set<string>();
            directConsumers.set(p, set);
          }
          set.add(sk.id);
        }
      }
    }
  }

  const downstream = new Map<string, Set<string>>();
  for (const sk of masterySkills) {
    const reach = new Set<string>();
    const stack = [...(directConsumers.get(sk.id) ?? [])];
    while (stack.length > 0) {
      const cur = stack.pop()!;
      if (reach.has(cur)) continue;
      reach.add(cur);
      for (const nxt of directConsumers.get(cur) ?? []) {
        if (!reach.has(nxt)) stack.push(nxt);
      }
    }
    downstream.set(sk.id, reach);
  }
  DOWNSTREAM_MASTERY_CACHE.set(snapshot, downstream);
  return downstream;
}

/**
 * Skills whose mastery simulation a modifier set can change. `"all"` when a global modifier is touched.
 */
export function affectedMasterySkills(mods: SimModifiers, snapshot?: CompletionSnapshot): Set<string> | "all" {
  if (
    mods.globalMasteryXpPct !== 0 ||
    mods.globalIntervalPct !== 0 ||
    mods.globalPreservationPct !== 0 ||
    mods.globalDoublingPct !== 0 ||
    mods.offItemChancePct !== 0 ||
    mods.farmingYieldBonusPct !== 0
  ) {
    return "all";
  }

  const out = new Set<string>();
  const prodChanged = new Set<string>();

  for (const [id, v] of Object.entries(mods.skillMasteryBonusPct)) {
    if (v !== 0) out.add(id);
  }
  // Skill XP changes shorten Lv 1->99 leveling credit and shift when the 50% Lv 99 pool rate activates.
  if (mods.globalSkillXpPct !== 0 || mods.nonCombatSkillXpPct !== 0) {
    if (!snapshot) return "all";
    for (const sk of Object.values(snapshot.skills)) {
      if (sk.hasMastery && !sk.isCombat && sk.level < 99) out.add(sk.id);
    }
  }
  for (const [id, v] of Object.entries(mods.skillXpBonusPct)) {
    if (v !== 0 && (!snapshot || (snapshot.skills[id]?.level ?? 1) < 99)) {
      out.add(id);
    }
  }
  // A special shift changes the supply of raw fish even at Fishing 99.
  if (mods.fishingSpecialBonusPct !== 0) {
    if (!snapshot) return "all";
    out.add(FISHING_ID);
    prodChanged.add(FISHING_ID);
  }
  if (
    (mods.miningNodeRespawnIntervalPct ?? 0) !== 0 ||
    (mods.flatMiningNodeHp ?? 0) !== 0
  ) {
    out.add(MINING_ID);
    prodChanged.add(MINING_ID);
  }
  if ((mods.thievingStunIntervalPct ?? 0) !== 0) {
    out.add(THIEVING_ID);
    prodChanged.add(THIEVING_ID);
  }
  if ((mods.flatSummoningShardCost ?? 0) !== 0) {
    out.add(SUMMONING_ID);
  }
  if ((mods.successfulCookChancePct ?? 0) !== 0 || (mods.perfectCookChancePct ?? 0) !== 0) {
    out.add(COOKING_ID);
  }
  if (mods.unlockedSynergyKeys && mods.unlockedSynergyKeys.size > 0) {
    out.add(SUMMONING_ID);
    out.add(FLETCHING_ID);
    out.add(COOKING_ID);
    out.add(SMITHING_ID);
  }
  if (
    mods.currencyGainPct !== 0 ||
    mods.thievingGpGainPct !== 0 ||
    mods.agilityGpGainPct !== 0 ||
    mods.combatGpGainPct !== 0
  ) {
    out.add(SUMMONING_ID);
    out.add(FLETCHING_ID);
    out.add(COOKING_ID);
    out.add(SMITHING_ID);
  }
  for (const rec of [
    mods.skillIntervalBonusPct,
    mods.skillFlatIntervalMs,
    mods.skillDoublingBonusPct,
    mods.skillPreservationBonusPct,
    mods.skillAdditionalProductPct,
    mods.skillFlatBasePrimaryQty,
    mods.skillFlatAdditionalPrimaryQty,
  ]) {
    for (const [id, v] of Object.entries(rec)) {
      if (v !== 0) {
        out.add(id);
        prodChanged.add(id);
      }
    }
  }
  for (const [id, v] of Object.entries(mods.skillDoubleItemsFlag)) {
    if (v) {
      out.add(id);
      prodChanged.add(id);
    }
  }
  if (mods.smithingCoalCostPct !== 0) {
    out.add(SMITHING_ID);
    prodChanged.add(SMITHING_ID);
  }
  if (mods.miningBonusCoal !== 0 || Object.values(mods.noMiningNodeDamageBonusByCategory).some((v) => v !== 0)) {
    out.add(MINING_ID);
    prodChanged.add(MINING_ID);
  }
  if (mods.thievingStealthBonus !== 0) {
    out.add(THIEVING_ID);
  }

  if (prodChanged.size > 0) {
    if (snapshot) {
      const ds = getDownstreamMasterySkills(snapshot);
      for (const p of prodChanged) {
        for (const c of ds.get(p) ?? []) out.add(c);
      }
    } else if (
      mods.smithingCoalCostPct !== 0 ||
      mods.miningBonusCoal !== 0 ||
      Object.values(mods.noMiningNodeDamageBonusByCategory).some((v) => v !== 0) ||
      Object.values(mods.skillAdditionalProductPct).some((v) => v !== 0) ||
      Object.values(mods.skillFlatBasePrimaryQty).some((v) => v !== 0) ||
      Object.values(mods.skillFlatAdditionalPrimaryQty).some((v) => v !== 0) ||
      Object.values(mods.skillDoublingBonusPct).some((v) => v !== 0) ||
      Object.values(mods.skillPreservationBonusPct).some((v) => v !== 0) ||
      Object.values(mods.skillDoubleItemsFlag).some(Boolean)
    ) {
      return "all";
    }
  }

  return out;
}
