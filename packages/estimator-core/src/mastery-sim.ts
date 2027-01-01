import { simulateFarmingMastery } from "./farming-township-sim.ts";
import { resolveSummoningSynergy, summoningSynergyUse } from "./current-summoning-synergy.ts";
import { dragonhideInputQuantity, isDragonhideCraft, PIG_MONKEY_SYNERGY } from "./dragonhide-cost.ts";
import {
  BASE_GAME_MASTERY_CAP,
  BASE_GAME_SKILL_CAP,
  BASE_PRESERVATION_CAP_PCT,
  DEFAULT_THIEVING_PERCEPTION,
  LEVEL_99_XP,
  effectiveDoublingMultiplier,
  effectivePreservationRatio,
  cookingSuccessRatio,
  evaluateThievingCycleSeconds,
  fishingActionChances,
  fishingAreaAccessible,
  fishingAreaForAction,
  masteryFormulaCounts,
  masteryTokenPoolXpPerAction,
  masteryXpPerAction,
  modifyInterval,
  modifyXp,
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
const LEVEL_STEP = 16;
const POOL_SPEND_FLOOR_PCT = 95;
const FIREMAKING_ID = "melvorD:Firemaking";
const WOODCUTTING_ID = "melvorD:Woodcutting";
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
  const flat = mods.skillFlatIntervalMs[skill.id] ?? 0;
  if (act.currentIntervalMs !== undefined) {
    let ms = act.currentIntervalMs;
    if (skill.id === FIREMAKING_ID) {
      // Firemaking grants -0.1% of the base interval per mastery level.
      ms -= (level - act.masteryLevel) * 0.001 * act.baseIntervalMs;
    }
    ms = ms * (1 + pct / 100) + flat + dynFlat;
    ms = Math.floor(ms / 50) * 50;
    return Math.max(250, ms);
  }
  const fmLevelPct = skill.id === FIREMAKING_ID ? -0.1 * level : 0;
  return modifyInterval(
    act.baseIntervalMs,
    skill.intervalModPct + pct + fmLevelPct,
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
      : skill.id === WOODCUTTING_ID || skill.id === FISHING_ID
        ? (skill.id === FISHING_ID && masteryLevel >= 99 ? 0 : masteryLevel * 0.4)
        : skill.id === SMITHING_ID
          ? Math.floor(masteryLevel / 5) * 0.25 + (masteryLevel >= 99 ? 5 : 0)
          : 0;
  const dblPct =
    skill.doublingPct +
    mods.globalDoublingPct +
    (mods.skillDoublingBonusPct[skill.id] ?? 0) +
    masteryDblBonus;
  return effectiveDoublingMultiplier(dblPct, false) *
    (skill.id === FISHING_ID && masteryLevel >= 99 ? 2 : 1) *
    (mods.skillDoubleItemsFlag[skill.id] ? 2 : 1);
}

/**
 * Expected primary-product quantity from one ordinary action, including mastery, doubling,
 * quantity bonuses and the live skill state already captured on the snapshot.
 */
export function actionOutputQuantity(
  skill: SkillSnapshot,
  act: MasteryActionSnapshot,
  mods: SimModifiers,
  masteryLevel: number = act.masteryLevel
): number {
  const rcMasteryExtra =
    skill.id === "melvorD:Runecrafting" ? Math.floor(masteryLevel / 15) : 0;
  const baseOut =
    Math.max(1, act.productQty) +
    rcMasteryExtra +
    skill.flatPrimaryQty +
    (mods.skillFlatBasePrimaryQty[skill.id] ?? 0);
  const qtyScale = 1 + (skill.primaryQtyPct + (mods.skillAdditionalProductPct[skill.id] ?? 0)) / 100;
  const extraFlat = mods.skillFlatAdditionalPrimaryQty[skill.id] ?? 0;
  return Math.max(0, (baseOut * qtyScale + extraFlat) * actionDoublingMultiplier(skill, act, mods, masteryLevel));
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
      for (const act of skill.masteryActions) {
        if (!act.productId) continue;
        const actIntMs = effectiveActionIntervalMs(skill, act, mods, snapshot.globalModifiers.halveSkillInterval, {
          globalMods: snapshot.globalModifiers,
        });
        // Per-product source time models solo cutting of the target tree: multi-tree is a runtime
        // tree selection the snapshot cannot observe, and tree capacity alone must not stretch it.
        const intervalH = actIntMs / 3_600_000;
        let inputsH = 0;
        const coalScale = skill.id === SMITHING_ID ? Math.max(0, 1 + mods.smithingCoalCostPct / 100) : 1;
        const pigMonkey = skill.id === "melvorD:Crafting" && snapshot.activeSummoningSynergyKey === PIG_MONKEY_SYNERGY && isDragonhideCraft(act)
          ? resolveSummoningSynergy(snapshot, PIG_MONKEY_SYNERGY, "melvorF:Monkey", "melvorF:Pig", mods)
          : undefined;
        for (const inp of act.inputs) {
          const base = inp.itemId === "melvorD:Coal_Ore" ? inp.quantity * coalScale : inp.quantity;
          const qty = dragonhideInputQuantity(!!pigMonkey, skill.id, act, inp.itemId, base);
          inputsH += (map.get(inp.itemId) ?? DEFAULT_UNIT_HOURS) * qty * (1 - pres);
        }
        if (pigMonkey) {
          const use = summoningSynergyUse(snapshot, pigMonkey, actIntMs, 2, 1, mods);
          for (const id in use.inputs) inputsH += (map.get(id) ?? DEFAULT_UNIT_HOURS) * use.inputs[id]!;
        }
        const addProd = sumRecord(mods.skillAdditionalProductPct, skill.id) / 100;
        const flatBase = sumRecord(mods.skillFlatBasePrimaryQty, skill.id);
        const flatAdd = sumRecord(mods.skillFlatAdditionalPrimaryQty, skill.id);
        let output = Math.max(1, (act.productQty + flatBase) * dbl + addProd + flatAdd);
        if (skill.id === MINING_ID) {
          output = actionOutputQuantity(skill, act, mods);
        } else if (skill.id === FISHING_ID) {
          const area = fishingAreaForAction(snapshot, act);
          if (area && !fishingAreaAccessible(snapshot, area)) continue;
          const chances = area && fishingActionChances(snapshot, skill, act, area,
            snapshot.globalModifiers.fishingSpecialShiftPct + mods.fishingSpecialBonusPct);
          if (area && !chances) continue;
          output = actionOutputQuantity(skill, act, mods) * (chances?.fish ?? 1);
          if (!(output > 0)) continue;
        }
        const h = (intervalH + inputsH) / output;
        const cur = map.get(act.productId);
        if (cur === undefined || h < cur) {
          if (cur !== undefined && cur > 0) {
            maxRelDelta = Math.max(maxRelDelta, (cur - h) / cur);
          } else {
            maxRelDelta = 1;
          }
          map.set(act.productId, h);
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

interface ActState {
  act: MasteryActionSnapshot;
  xp: number;
  level: number;
  startLevel: number;
  startXp: number;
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
  const target99Xp = xpForLevel(BASE_GAME_MASTERY_CAP);
  const halveInterval = snapshot.globalModifiers.halveSkillInterval;
  const isFiremaking = skill.id === FIREMAKING_ID;
  const baseCap = Math.max(1, skill.baseMasteryPoolCap);
  const effCap = Math.max(baseCap, skill.effectiveMasteryPoolCap);
  // Iteration and pool logic stay on the modeled base-game action set; the formula's U/N inputs
  // follow the same convention (rates.masteryFormulaCounts, mirrored at every other call site).
  const formula = masteryFormulaCounts(skill);
  const maxLevelsSum = formula.trueTotalActions * BASE_GAME_MASTERY_CAP;
  const currentOffItemPct = snapshot.globalModifiers.offItemChancePct;
  const simOffItemPct = currentOffItemPct + mods.offItemChancePct;
  // The captured chance carries the game's realm-unlocked basis; scale it to the modeled
  // action count so an expansion-inflated realm cannot over-credit base-game token rolls.
  const liveTokenChancePct =
    skill.masteryTokenChancePct > 0 && skill.realmUnlockedMasteryActions > 0
      ? (skill.masteryTokenChancePct * formula.unlockedActions) / skill.realmUnlockedMasteryActions
      : 0;
  const tokenChancePct =
    liveTokenChancePct > 0
      ? (liveTokenChancePct * (1 + simOffItemPct / 100)) / Math.max(1e-9, 1 + currentOffItemPct / 100)
      : 0;
  // Routed through the same shared helper Farming uses, so the `1 + flatMasteryTokens`
  // multiplier applies here too (chancePct is always supplied; the fallback fields are inert).
  const tokenPoolPerAction = masteryTokenPoolXpPerAction({
    chancePct: tokenChancePct,
    realmUnlockedActions:
      skill.realmUnlockedMasteryActions > 0 ? skill.realmUnlockedMasteryActions : formula.unlockedActions,
    offItemChancePct: simOffItemPct,
    baseMasteryPoolCap: baseCap,
    flatMasteryTokens: snapshot.globalModifiers.flatMasteryTokens,
  });

  const states = skill.masteryActions.map((act) => {
    const xp = Math.max(act.masteryXp, xpForLevel(act.masteryLevel));
    const level = Math.min(BASE_GAME_MASTERY_CAP, Math.max(act.masteryLevel, xpToLevel(xp)));
    return {
      act,
      xp,
      level,
      startLevel: level,
      startXp: xp,
      intervalVer: 0,
      cachedRawMs: 0,
      cachedIntervalMs: 0,
      cachedMxpIntMs: 0,
      unitVer: 0,
      cachedUnits: [] as Array<{ itemId: string; units: number }>,
      cachedGatherHours: 0,
    };
  });
  type ActState = (typeof states)[number];

  const budget = new Map<string, number>(params.bankBudget ?? []);
  const consumed = new Map<string, number>();
  const need = (s: ActState): number => Math.max(0, target99Xp - s.xp);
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
    addCheckpoint(25, true, () => (dyn.preservationPct += 5));
    addCheckpoint(50, true, () => (dyn.preservationPct += 5));
  } else if (skill.id === SUMMONING_ID) {
    addCheckpoint(50, true, () => (dyn.preservationPct += 10));
  }
  const helpfulCps = checkpoints.filter((c) => c.helpsCompletion);
  const poolFloorPct =
    skill.poolBonuses && skill.poolBonuses.length > 0
      ? helpfulCps.length > 0
        ? Math.max(...helpfulCps.map((c) => c.pct))
        : 0
      : POOL_SPEND_FLOOR_PCT;

  const discovered = new Set<string>();
  for (const s of states) {
    for (const pid of s.act.potionIds ?? []) {
      if (snapshot.items[pid]?.discovered) discovered.add(pid);
    }
  }
  const herbloreWarnings: string[] = [];

  const masteryModPct = (): number =>
    skill.masteryXpModPct +
    mods.globalMasteryXpPct +
    sumRecord(mods.skillMasteryBonusPct, skill.id) +
    dyn.masteryPct;

  const rawIntervalMsFor = (s: ActState): number =>
    rawActionIntervalMs(skill, s.act, mods, halveInterval, {
      level: s.level,
      dynamicPct: dyn.intervalPct,
      dynamicFlatMs: dyn.flatMs,
      globalMods: snapshot.globalModifiers,
    });

  const intervalMsFor = (s: ActState): number => {
    const effMods =
      dyn.thievingStealth !== 0
        ? { ...mods, thievingStealthBonus: mods.thievingStealthBonus + dyn.thievingStealth }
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

  interface Rates {
    intervalSec: number;
    mxp: number;
    poolPerAction: number;
    mxpPerSec: number;
    poolPerSec: number;
    unitsPerAction: Array<{ itemId: string; units: number }>;
    gatherHoursPerAction: number;
  }

  const smithCoalScale = skill.id === SMITHING_ID ? Math.max(0, 1 + mods.smithingCoalCostPct / 100) : 1;
  let intervalVersion = 1;
  let unitVersion = 1;
  let cachedPres = preservationRatio(skill, mods, dyn.preservationPct);
  const intervalDependsOnLevel = isFiremaking || skill.id === THIEVING_ID || skill.id === MINING_ID;
  const unitsDependOnLevel =
    skill.id === SMITHING_ID ||
    skill.id === "melvorD:Crafting" ||
    skill.id === FLETCHING_ID ||
    skill.id === HERBLORE_ID ||
    skill.id === SUMMONING_ID;
  const skillHasInputs = states.some((s) => s.act.inputs.length > 0);

  const actionMasteryPresDelta = (lvl: number): number => {
    if (skill.id === SMITHING_ID) return Math.floor(lvl / 5) * 0.25 + (lvl >= 99 ? 5 : 0);
    if (skill.id === "melvorD:Crafting" || skill.id === FLETCHING_ID || skill.id === HERBLORE_ID) {
      return lvl * 0.2;
    }
    return 0;
  };

  const getUnits = (s: ActState): { units: Array<{ itemId: string; units: number }>; gatherHours: number } => {
    if (s.unitVer !== unitVersion) {
      const presForAct = unitsDependOnLevel
        ? preservationRatio(skill, mods, dyn.preservationPct + actionMasteryPresDelta(s.level))
        : cachedPres;
      const summShardDisc =
        skill.id === SUMMONING_ID
          ? Math.min(5, Math.floor(s.level / 20) + (s.level >= 10 ? 1 : 0)) - Math.min(0, mods.flatSummoningShardCost ?? 0)
          : 0;
      const pigMonkey = skill.id === "melvorD:Crafting" && snapshot.activeSummoningSynergyKey === PIG_MONKEY_SYNERGY && isDragonhideCraft(s.act)
        ? resolveSummoningSynergy(snapshot, PIG_MONKEY_SYNERGY, "melvorF:Monkey", "melvorF:Pig", mods)
        : undefined;
      const units = s.act.inputs.map((inp) => {
        let qty = inp.itemId === "melvorD:Coal_Ore" ? inp.quantity * smithCoalScale : inp.quantity;
        qty = dragonhideInputQuantity(!!pigMonkey, skill.id, s.act, inp.itemId, qty);
        if (summShardDisc > 0 && inp.itemId.includes("Summoning_Shard")) {
          qty = Math.max(1, qty - summShardDisc);
        }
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
      s.cachedUnits = units;
      s.cachedGatherHours = gatherH;
      s.unitVer = unitVersion;
    }
    return { units: s.cachedUnits, gatherHours: s.cachedGatherHours };
  };

  let currentSkillXp = skill.xp;
  const skillXpModPct =
    skill.xpModPct +
    mods.globalSkillXpPct +
    mods.nonCombatSkillXpPct +
    (mods.skillXpBonusPct[skill.id] ?? 0);

  const pigMole = snapshot.activeSummoningSynergyKey === "melvorF:Mole|melvorF:Pig";
  const cookingSuccess = (s: ActState): number => cookingSuccessRatio(
    s.act.successChancePct,
    (mods.successfulCookChancePct ?? 0) + 0.6 * (s.level - s.act.masteryLevel),
    pigMole
  );
  const skillXpPerAction = (s: ActState): number => {
    const successXp = Math.max(1, modifyXp(s.act.baseXp, skillXpModPct, snapshot.globalModifiers.halveSkillXp));
    if (skill.id !== COOKING_ID) return successXp;
    const success = cookingSuccess(s);
    return success * successXp + (1 - success) * modifyXp(1, skillXpModPct, snapshot.globalModifiers.halveSkillXp);
  };

  const rates = (s: ActState, intervalOverrideMs?: number): Rates => {
    let rawMs: number;
    let intervalMs: number;
    let mxpIntMs: number;
    if (intervalOverrideMs !== undefined) {
      rawMs = intervalOverrideMs;
      intervalMs = intervalOverrideMs;
      mxpIntMs = masteryXpIntervalMs(skill.id, s.act, intervalOverrideMs, skill.masteryModifiedIntervalMs);
    } else {
      if (s.intervalVer !== intervalVersion) {
        s.cachedRawMs = rawIntervalMsFor(s);
        s.cachedIntervalMs = intervalMsFor(s);
        s.cachedMxpIntMs = masteryXpIntervalMs(skill.id, s.act, s.cachedRawMs, skill.masteryModifiedIntervalMs);
        s.intervalVer = intervalVersion;
      }
      rawMs = s.cachedRawMs;
      intervalMs = s.cachedIntervalMs;
      mxpIntMs = s.cachedMxpIntMs;
    }
    const intervalSec = Math.max(0.25, intervalMs / 1000);
    const { actionMasteryXp, poolMasteryXp } = masteryXpPerAction({
      unlockedActions: formula.unlockedActions,
      totalCurrentMasteryLevels: currentLevelsSum,
      trueMaxMasteryLevels: maxLevelsSum,
      trueTotalActions: formula.trueTotalActions,
      actionMasteryLevel: s.level,
      modifiedIntervalMs: mxpIntMs,
      masteryXpModPct: masteryModPct(),
      skillLevel:
        currentSkillXp >= LEVEL_99_XP
          ? BASE_GAME_SKILL_CAP
          : Math.min(BASE_GAME_SKILL_CAP - 1, skill.level),
      halveMasteryXp: snapshot.globalModifiers.halveMasteryXp,
    });
    const unitInfo = getUnits(s);
    const unitsPerAction = unitInfo.units;
    const gatherHoursPerAction = unitInfo.gatherHours;
    const poolPerAction = poolMasteryXp + tokenPoolPerAction;
    return {
      intervalSec,
      mxp: actionMasteryXp,
      poolPerAction,
      mxpPerSec: actionMasteryXp / intervalSec,
      poolPerSec: poolPerAction / intervalSec,
      unitsPerAction,
      gatherHoursPerAction,
    };
  };

  const covered = (r: Rates): boolean =>
    r.unitsPerAction.length === 0 ||
    r.unitsPerAction.every((u) => (budget.get(u.itemId) ?? 0) >= Math.max(1, u.units));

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
  let lastStepKey = "";

  const markHerbloreTiers = (s: ActState, fromLevel: number, toLevel: number): void => {
    const ids = s.act.potionIds;
    if (!ids || skill.id !== HERBLORE_ID) return;
    const tierOf = (lvl: number): number => (lvl >= 90 ? 3 : lvl >= 50 ? 2 : lvl >= 20 ? 1 : 0);
    for (let k = tierOf(fromLevel); k <= tierOf(toLevel); k += 1) {
      const id = ids[k];
      if (id) discovered.add(id);
    }
  };

  const setLevelFromXp = (s: ActState): void => {
    const oldLevel = s.level;
    s.xp = Math.min(target99Xp, s.xp);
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
      if (!cp.passed && pct >= cp.pct - 1e-9) {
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

  const spendPool = (): void => {
    const floor = baseCap * (poolFloorPct / 100);
    const remaining = states.filter((s) => need(s) > 0);
    if (remaining.length === 0) return;
    const totalNeed = remaining.reduce((sum, s) => sum + need(s), 0);
    const drain = totalNeed <= pool;
    let excess = drain ? pool : pool - floor;
    if (excess <= 1) return;
    let order: ActState[];
    if (!skillHasInputs) {
      order = [...remaining].sort((a, b) => {
        const va = a.level < 70 ? 0 : 1;
        const vb = b.level < 70 ? 0 : 1;
        return va !== vb ? va - vb : a.level - b.level;
      });
    } else {
      const scored = remaining.map((s) => {
        const valley = s.level < 70 ? 0 : 1;
        if (s.act.inputs.length === 0) {
          return { s, supplyScore: 0, valley };
        }
        const r = rates(s);
        // Estimate whether banked inputs can actually finish this action, not just 1 action.
        let deficitFactor = covered(r) ? 0.15 : 1;
        if (r.unitsPerAction.length > 0 && covered(r)) {
          const estActions = need(s) / Math.max(1, r.mxp);
          const minCoverage = Math.min(
            ...r.unitsPerAction.map((u) => (u.units > 0 ? (budget.get(u.itemId) ?? 0) / (u.units * estActions) : 1))
          );
          if (minCoverage < 0.8) deficitFactor = 1 - minCoverage * 0.7;
        }
        const supplyScore = (r.gatherHoursPerAction / Math.max(1e-6, r.mxp)) * deficitFactor;
        return { s, supplyScore, valley };
      });
      scored.sort((a, b) => {
        if (Math.abs(a.supplyScore - b.supplyScore) > 1e-9 && Math.max(a.supplyScore, b.supplyScore) > 1e-7) {
          return b.supplyScore - a.supplyScore;
        }
        if (a.valley !== b.valley) return a.valley - b.valley;
        return a.s.level - b.s.level;
      });
      order = scored.map((x) => x.s);
    }
    for (const s of order) {
      if (excess <= 1) break;
      let take = Math.min(excess, need(s));
      const ids = s.act.potionIds;
      if (skill.id === HERBLORE_ID && ids) {
        // Live `Herblore.tierMasteryLevels[i]` is the Mastery level at which potion tier i unlocks
        // (1, 20, 50, 90), so potion tier k must be brewed before tier k+1 opens.
        const tierLevels = snapshot.skillCatalog?.herbloreTierMasteryLevels ?? [1, 20, 50, 90];
        for (let k = 0; k < tierLevels.length - 1; k += 1) {
          const capLevel = (tierLevels[k + 1] ?? 90) - 1;
          const potionId = ids[k];
          if (s.level <= capLevel && potionId && !discovered.has(potionId)) {
            const maxXp = xpForLevel(capLevel + 1) - 1;
            if (s.xp >= maxXp) {
              // Craft one batch so the tier potion is discovered before moving on.
              const r = rates(s);
              activeSeconds += r.intervalSec;
              gatherHours += r.gatherHoursPerAction;
              discovered.add(potionId);
              herbloreWarnings.push(
                `Craft ${s.act.name} once at Lv ${capLevel} before spending pool XP past it.`
              );
              continue;
            }
            take = Math.min(take, Math.max(0, maxXp - s.xp));
            break;
          }
        }
      }
      if (take <= 0) continue;
      const fromLevel = s.level;
      s.xp += take;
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
            getUnits(s).gatherHours > 0.002
              ? "Hardest to supply, so pool XP saves the most gathering"
              : s.startLevel < 70
                ? "Lifts a low-mastery action out of the slow early levels"
                : "Finishes a remaining action",
        });
      }
    }
  };

  const allDone = (): boolean => states.every((s) => need(s) <= 0);

  // Reference comparison for the "why" note, taken before anything changes.
  const initialCandidates = states.map((s) => {
    const r = rates(s);
    return { s, r, score: r.poolPerSec / (1 + gatherRatio(r)) };
  });

  for (; iterations < MAX_ITERATIONS; iterations += 1) {
    applyCheckpoints();
    const poolPct = (pool / baseCap) * 100;
    if (params.stopAtPoolPct !== undefined && poolPct >= params.stopAtPoolPct - 1e-9) {
      reachedTarget = true;
      break;
    }
    if (params.stopAtPoolPct === undefined) spendPool();
    if (allDone()) {
      reachedTarget = true;
      break;
    }

    const aboveFloor = pool >= baseCap * (poolFloorPct / 100) - 1e-6;
    // Gate eligible actions by current skill level when below Lv 99 (falling back to all if none unlocked).
    const curSkillLvl = currentSkillXp >= LEVEL_99_XP ? BASE_GAME_SKILL_CAP : xpToLevel(currentSkillXp);
    const unlockedStates =
      curSkillLvl < BASE_GAME_SKILL_CAP
        ? states.filter((st) => st.act.levelReq <= curSkillLvl)
        : states;
    const eligibleStates = unlockedStates.length > 0 ? unlockedStates : states;
    let best: { s: ActState; r: Rates; score: number } | undefined;
    for (const s of eligibleStates) {
      const r = rates(s);
      const useful = need(s) > 0 ? r.mxpPerSec : 0;
      const gain = aboveFloor && params.stopAtPoolPct === undefined ? useful + r.poolPerSec : r.poolPerSec;
      const score = gain / (1 + gatherRatio(r));
      if (!best || score > best.score) best = { s, r, score };
    }
    if (params.forcedOrder) {
      const forcedId = params.forcedOrder.find((id) => {
        const st = states.find((x) => x.act.id === id);
        return st !== undefined && need(st) > 0;
      });
      const forced = states.find((x) => x.act.id === forcedId);
      if (forced) {
        const r = rates(forced);
        best = { s: forced, r, score: r.poolPerSec };
      }
    }
    if (!best) break;

    // No Woodcutting Multi-Tree pairing here: the snapshot cannot observe which trees the player
    // actually has selected (tree capacity alone is not an active setup), and forcing a partner
    // would also replace each tree's own mastery interval. Each chunk advances the single best
    // action at its own interval; the planner's leveling model covers the multi-tree strategy.
    const targets: Array<{ s: ActState; r: Rates }> = [{ s: best.s, r: best.r }];

    // Chunk length = time until the next event.
    let t = Number.POSITIVE_INFINITY;
    let poolPerSec = 0;
    let usefulMxpPerSec = 0;
    let skillXpPerSec = 0;
    for (const tg of targets) {
      poolPerSec += tg.r.poolPerSec;
      if (need(tg.s) > 0) usefulMxpPerSec += tg.r.mxpPerSec;
      skillXpPerSec += skillXpPerAction(tg.s) / tg.r.intervalSec;
    }
    for (const tg of targets) {
      if (tg.s.level < BASE_GAME_MASTERY_CAP && tg.r.mxpPerSec > 0) {
        const targetLevel = Math.min(BASE_GAME_MASTERY_CAP, tg.s.level + LEVEL_STEP);
        t = Math.min(t, (xpForLevel(targetLevel) - tg.s.xp) / tg.r.mxpPerSec + 1e-4);
      }
    }
    if (currentSkillXp < LEVEL_99_XP && skillXpPerSec > 0) {
      t = Math.min(t, (LEVEL_99_XP - currentSkillXp) / skillXpPerSec + 1e-4);
    }
    if (params.stopAtPoolPct === undefined) {
      const totalNeedNow = states.reduce((sum, st) => sum + need(st), 0);
      const combinedRate = usefulMxpPerSec + poolPerSec;
      if (totalNeedNow > pool && combinedRate > 0) {
        t = Math.min(t, (totalNeedNow - pool) / combinedRate + 1e-4);
      }
    }
    if (poolPerSec > 0) {
      const nextPcts = checkpoints.filter((c) => !c.passed).map((c) => c.pct);
      if (params.stopAtPoolPct !== undefined) nextPcts.push(params.stopAtPoolPct);
      if (!aboveFloor && poolFloorPct > 0) nextPcts.push(poolFloorPct);
      const upcoming = nextPcts.filter((p) => p > poolPct + 1e-9);
      if (upcoming.length > 0) {
        const nextPct = Math.min(...upcoming);
        t = Math.min(t, ((nextPct / 100) * baseCap - pool) / poolPerSec);
      }
      if (aboveFloor) {
        const remainingNeed = states.reduce((sum, st) => sum + need(st), 0);
        const purePoolGen = targets.every((tg) => need(tg.s) <= 0);
        if (purePoolGen && params.stopAtPoolPct === undefined) {
          // Batch virtual fill-and-spend cycles cleanly while respecting bank bounds below.
          const batchPool = Math.max(baseCap * 0.08, remainingNeed / 3);
          t = Math.min(t, batchPool / poolPerSec);
        } else {
          const room = Math.max(baseCap * 0.01, (effCap - baseCap * (poolFloorPct / 100)) * 0.8);
          t = Math.min(t, room / poolPerSec);
        }
      }
    }
    for (const tg of targets) {
      if (!covered(tg.r)) continue;
      for (const u of tg.r.unitsPerAction) {
        if (u.units <= 0) continue;
        const perSec = u.units / tg.r.intervalSec;
        t = Math.min(t, (budget.get(u.itemId) ?? 0) / perSec);
      }
    }
    if (!Number.isFinite(t) || t <= 0) t = 1;
    t = Math.max(1, t);

    // Apply the chunk.
    const phaseReason = aboveFloor
      ? "Fastest way to finish the remaining actions"
      : "Builds Mastery Pool XP fastest";
    const primary = targets[0]!;
    const stepFrom = primary.s.level;
    let chunkGatherHours = 0;
    let usedBank = false;
    let actionsCount = 0;
    const effectiveSeconds = Math.max(0, t - Math.min(creditSeconds, t));
    const creditUsed = t - effectiveSeconds;
    creditSeconds -= creditUsed;
    for (const tg of targets) {
      const actions = t / tg.r.intervalSec;
      if (tg === primary) actionsCount = Math.round(actions);
      const cookingChance = skill.id === COOKING_ID ? cookingSuccess(tg.s) : 1;
      currentSkillXp += actions * skillXpPerAction(tg.s);
      const fromLevel = tg.s.level;
      tg.s.xp = Math.min(target99Xp, tg.s.xp + tg.r.mxp * actions);
      const maxPoolForChunk =
        aboveFloor && params.stopAtPoolPct === undefined && targets.every((x) => need(x.s) <= 0)
          ? Number.POSITIVE_INFINITY
          : effCap;
      pool = Math.min(maxPoolForChunk, pool + tg.r.poolPerAction * actions);
      setLevelFromXp(tg.s);
      markHerbloreTiers(tg.s, fromLevel, tg.s.level);
      const coveredNow = covered(tg.r);
      if (tg.s.act.productId) {
        const outUnits =
          actions * cookingChance *
          actionOutputQuantity(
            skill,
            tg.s.act,
            { ...mods, globalDoublingPct: mods.globalDoublingPct + dyn.doublingPct },
            tg.s.level
          );
        if (outUnits > 0) {
          produced.set(tg.s.act.productId, (produced.get(tg.s.act.productId) ?? 0) + outUnits);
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
      void coveredNow;
    }
    grossActiveSeconds += t;
    activeSeconds += effectiveSeconds;
    gatherHours += chunkGatherHours;

    const stepKey = primary.s.act.id;
    const stepActive = t / 3600;
    const last = steps[steps.length - 1];
    if (last && lastStepKey === stepKey) {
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
        reason: phaseReason,
      });
      lastStepKey = stepKey;
    }
  }

  // Fallback when the iteration guard trips: finish at the best remaining combined rate.
  if (!reachedTarget && !allDone() && params.stopAtPoolPct === undefined) {
    const remainingNeed = states.reduce((sum, s) => sum + need(s), 0);
    let bestRate = 1;
    for (const s of states) {
      const r = rates(s);
      bestRate = Math.max(bestRate, r.mxpPerSec + r.poolPerSec);
    }
    activeSeconds += remainingNeed / bestRate;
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
    nextActionSummary = "All base game actions are already at Mastery 99.";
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

  let whyNote: string | undefined;
  const bestInitial = [...initialCandidates].sort((a, b) => b.score - a.score)[0];
  const lowestBanked = [...initialCandidates]
    .filter((c) => need(c.s) > 0 || c.s.startXp < target99Xp)
    .filter((c) => c.s.startXp < target99Xp)
    .filter((c) => c.r.unitsPerAction.every((u) => (params.bankBudget?.get(u.itemId) ?? 0) > 0 || c.r.unitsPerAction.length === 0))
    .sort((a, b) => a.s.startLevel - b.s.startLevel)[0];
  if (bestInitial && lowestBanked && bestInitial.s !== lowestBanked.s) {
    const bestHr = bestInitial.r.poolPerSec * 3600;
    const lowHr = lowestBanked.r.poolPerSec * 3600;
    if (lowHr > 0 && bestHr / lowHr >= 1.5) {
      whyNote = `${shortName(bestInitial.s.act.name)} makes about ${fmtK(bestHr)} pool XP per hour right now, versus about ${fmtK(lowHr)} for ${shortName(lowestBanked.s.act.name)}.`;
    }
  }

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
    steps: steps.map((st) => ({ ...st })),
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
      if (Math.max(act.masteryXp, xpForLevel(act.masteryLevel)) >= target99Xp) continue;
      for (const inp of act.inputs) {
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
      (a) => Math.max(a.masteryXp, xpForLevel(a.masteryLevel)) < target99Xp
    );
    const freeAltCount = unmaxed.filter((a) => a.inputs.length === 0).length;
    let bestPain = 0;
    for (const act of unmaxed) {
      for (const inp of act.inputs) {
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
    if (res.produced) {
      for (const [id, qty] of res.produced) {
        if (qty > 0) remainingBank.set(id, (remainingBank.get(id) ?? 0) + qty);
      }
    }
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
      budgets.set(skill.id, new Map(budget));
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
      for (const inp of act.inputs) {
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
  // Special catches displace fish and change Fishing's pre-99 leveling credit.
  if (mods.fishingSpecialBonusPct !== 0 && (!snapshot || (snapshot.skills[FISHING_ID]?.level ?? 99) < 99)) {
    out.add(FISHING_ID);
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
