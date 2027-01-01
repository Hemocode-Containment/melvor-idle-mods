import { actionableInstructions, RecommendationRounds } from "./search-budget.ts";
import {
  addClearFights,
  addDungeonClearKills,
  addKills,
  mergeKills,
  buildVirtualCombatLoadout,
  combatModsCacheKey,
  counterAttackStyle,
  emptyCombatGrindCredit,
  evaluateBestMonsterFight,
  evaluateDetailedDungeonClear,
  evaluateDetailedMonsterFight,
} from "./combat-sim.ts";
import type { CombatGrindCredit, ScheduledFight, VirtualCombatLoadout } from "./combat-sim.ts";
import {
  isBaseId,
  SUPPLY_EPSILON,
  type CurrentMethod,
  type CurrentSupplyPlan,
  type Quantities,
} from "./current-method-model.ts";
import type { CurrentMethods } from "./current-methods.ts";
import type { CollectionRandomCredits } from "./items-sim.ts";
import { currentSummoningMethods } from "./current-skill-methods.ts";
import { withCurrentSkillingPotionUpkeep } from "./current-skilling-upkeep.ts";
import { emptySimModifiers } from "./mastery-sim.ts";
import type { SimModifiers } from "./mastery-sim.ts";
import {
  BASE_PRESERVATION_CAP_PCT,
  STRONGHOLD_SUPERIOR_AFFLICTION_CHANCE,
  SUMMONING_MARK_LEVELS,
  computeSkillPetExpectation,
  markDiscoveryChancePct,
  markEquippedModifier,
  sumRngHours,
  xpForLevel,
} from "./rates.ts";
import type {
  CompletionSnapshot, EstimatorConfig, PetFarmAdvice, PetFarmPick, PetSnapshot, ExpectedHours, SummoningMarkDetail,
} from "./types.ts";

const FARMING_ID = "melvorD:Farming";
const SUMMONING_ID = "melvorD:Summoning";
const TOWNSHIP_ID = "melvorD:Township";
const SLAYER_COINS_ID = "melvorD:SlayerCoins";
const DEFAULT_TOWNSHIP_PET_CHANCE = 1 / 120;
const SAKI_MASTERY_XP = xpForLevel(120);

// See .agents/references/township-economy.md: these are the six Base Game
// Malcs Cats pets, not arbitrary Township building requirements.
const TOWNSHIP_CAT_PETS: Record<string, { level: number; buildings: number }> = {
  "melvorF:Marcy": { level: 35, buildings: 1 },
  "melvorF:Roger": { level: 35, buildings: 2 },
  "melvorF:Ace": { level: 40, buildings: 4 },
  "melvorF:Layla": { level: 60, buildings: 6 },
  "melvorF:MisterFuzzbutt": { level: 80, buildings: 8 },
  "melvorF:OctaviusLepidus": { level: 95, buildings: 10 },
};

/** Prove present eligibility and price; the caller must still fund and execute the purchase. */
export function townshipPetPurchase(snapshot: CompletionSnapshot, pet: PetSnapshot):
  { name: string; gpCost: number } | undefined {
  if (pet.unlocked || pet.sourceKind !== "townshipShop") return undefined;
  const rule = TOWNSHIP_CAT_PETS[pet.id];
  const entries = (snapshot.shopCatalog ?? []).filter((entry) => entry.containsPetId === pet.id);
  if (!rule || entries.length !== 1) return undefined;
  const shop = entries[0]!;
  const skill = snapshot.skills[TOWNSHIP_ID];
  const cats = snapshot.townshipMalcsCats;
  if (shop.id !== pet.id || shop.gpCost !== 1_000_000 || shop.scCost !== 0 ||
    shop.itemCosts.length !== 0 || shop.containsItemIds.length !== 0 ||
    shop.requiresSkillId !== TOWNSHIP_ID || shop.requiresSkillLevel !== rule.level ||
    shop.requiresTownshipBuildings !== rule.buildings ||
    pet.requiresTownshipBuildings !== rule.buildings ||
    !skill?.unlocked || !Number.isSafeInteger(skill.level) || skill.level < rule.level ||
    !Number.isSafeInteger(cats) || cats! < rule.buildings ||
    (shop.requiresTownshipTasks !== undefined &&
      (!Number.isSafeInteger(shop.requiresTownshipTasks) || shop.requiresTownshipTasks < 0 ||
        !Number.isSafeInteger(snapshot.townshipTasksCompleted) ||
        snapshot.townshipTasksCompleted < shop.requiresTownshipTasks)) ||
    shop.requiresDungeonId !== undefined || shop.requiresDungeonCount !== undefined ||
    shop.requiresSlayerTasks !== undefined ||
    snapshot.shopPurchasedIds.includes(shop.id) || (shop.timesBought ?? 0) !== 0 ||
    (shop.buyLimit !== undefined && (!Number.isSafeInteger(shop.buyLimit) || shop.buyLimit < 1))) return undefined;
  return { name: shop.name, gpCost: shop.gpCost };
}

function markLevelFourCount(snapshot: CompletionSnapshot): number {
  return snapshot.skillCatalog?.summoningMarkLevels?.[3] ?? SUMMONING_MARK_LEVELS[3];
}

function markChance(skillIsCombat: boolean, equipped: boolean, intervalMs: number, tier: number): number {
  return markDiscoveryChancePct(markEquippedModifier(skillIsCombat, equipped), intervalMs, tier) / 100;
}

/** B's first roll uses the saved timer; subsequent rolls are hourly. */
export function townshipPetHours(snapshot: CompletionSnapshot): number | undefined {
  const clock = snapshot.townshipSavedClock;
  const chance = snapshot.townshipPetChancePerTick ?? DEFAULT_TOWNSHIP_PET_CHANCE;
  if (!snapshot.isSupportedMode || !snapshot.skills[TOWNSHIP_ID]?.unlocked ||
      !clock?.active || !clock.created || clock.maxTicks !== 72_000 ||
      !Number.isSafeInteger(clock.ticksLeft) || clock.ticksLeft < 1 || clock.ticksLeft > clock.maxTicks ||
      chance !== DEFAULT_TOWNSHIP_PET_CHANCE) return undefined;
  return clock.ticksLeft / 72_000 + 119;
}

export interface PetRow {
  petId: string;
  petName: string;
  sourceKind: string;
  expectedHours: number;
  /** Wall-clock hours for concurrent pet requirements. */
  wallHours?: number;
}

const COMBAT_PETS_CACHE = new WeakMap<
  CompletionSnapshot,
  Map<string, { rng: ExpectedHours; credit: CombatGrindCredit; rows: PetRow[]; dungeonPetClears: Record<string, number>; blockers: string[] }>
>();

export function addCredit(
  credit: CombatGrindCredit | undefined,
  xp: CombatGrindCredit["earnedXp"],
  count: number,
  foodHpPerClear: number,
  prayPtsPerClear: number,
  runesPerClear: number
): void {
  if (!credit || count <= 0) return;
  credit.earnedXp.attack += xp.attack * count;
  credit.earnedXp.strength += xp.strength * count;
  credit.earnedXp.defence += xp.defence * count;
  credit.earnedXp.hitpoints += xp.hitpoints * count;
  credit.earnedXp.ranged += xp.ranged * count;
  credit.earnedXp.magic += xp.magic * count;
  credit.earnedXp.prayer += xp.prayer * count;
  credit.earnedXp.slayer += xp.slayer * count;
  credit.foodHpUsed += foodHpPerClear * count;
  credit.prayerPointsUsed += prayPtsPerClear * count;
  credit.runesUsed += runesPerClear * count;
}

interface StrongholdClear {
  seconds: number;
  xpPerClear: CombatGrindCredit["earnedXp"];
  foodHpPerClear: number;
  prayerPointsPerClear: number;
  runesPerClear: number;
  fights: ScheduledFight[];
}

const STRONGHOLD_CLEAR_CACHE = new WeakMap<CompletionSnapshot, Map<string, StrongholdClear>>();

export interface StrongholdFightResult extends ScheduledFight {
  monsterId: string;
  seconds: number;
}

export interface StrongholdClearEvaluation {
  seconds: number;
  xpPerClear: CombatGrindCredit["earnedXp"];
  foodHpPerClear: number;
  prayerPointsPerClear: number;
  runesPerClear: number;
  allIdleSafe: boolean;
  allViable: boolean;
  worstEnemyHitAfterDr: number;
  minAutoEatThresholdHp: number;
  fights: StrongholdFightResult[];
}

/**
 * Evaluates Superior Stronghold mechanics for a supplied loadout. Keeps wave grouping,
 * superior passives, resource accounting and XP identical to `evaluateStrongholdClear`.
 */
export function evaluateStrongholdClearWithLoadout(params: {
  snapshot: CompletionSnapshot;
  strongholdId: string;
  mods: SimModifiers;
  loadout: VirtualCombatLoadout;
  allowManualClears: boolean;
  maxHpOverride?: number;
  onSlayerTask?: boolean;
}): StrongholdClearEvaluation {
  const { snapshot, strongholdId, mods, loadout, allowManualClears, onSlayerTask = false } = params;
  const sh = snapshot.strongholds?.[strongholdId];
  const emptyXp: CombatGrindCredit["earnedXp"] = {
    attack: 0,
    strength: 0,
    defence: 0,
    hitpoints: 0,
    ranged: 0,
    magic: 0,
    prayer: 0,
    slayer: 0,
  };
  if (!sh || sh.monsterIds.length === 0) {
    return {
      seconds: 60,
      xpPerClear: emptyXp,
      foodHpPerClear: 0,
      prayerPointsPerClear: 0,
      runesPerClear: 0,
      allIdleSafe: true,
      allViable: false,
      worstEnemyHitAfterDr: 0,
      minAutoEatThresholdHp: 0,
      fights: [],
    };
  }

  const counts = new Map<string, number>();
  for (const mid of sh.monsterIds) {
    counts.set(mid, (counts.get(mid) ?? 0) + 1);
  }

  const passives = sh.superiorPassives;
  let enemyDamagePct = 0;
  let enemyDrPct = 0;
  let enemyEvasionPct = 0;
  let enemyAccPct = 0;
  let enemyIntPct = 0;
  let enemyFlatIntMs = 0;
  let enemyHpPct = 0;
  if (passives && passives.length > 0) {
    for (const p of passives) {
      if (p.modifierId === "melvorD:damageDealtToAllMonsters" || p.modifierId === "melvorD:maxHit" || p.modifierId === "melvorD:damageDealt") {
        enemyDamagePct += p.value;
      } else if (p.modifierId === "melvorD:resistance" || p.modifierId === "melvorD:flatResistance") {
        enemyDrPct += p.value;
      } else if (p.modifierId === "melvorD:evasion") {
        enemyEvasionPct += p.value;
      } else if (p.modifierId === "melvorD:accuracyRating") {
        enemyAccPct += p.value;
      } else if (p.modifierId === "melvorD:attackInterval") {
        enemyIntPct += p.value;
      } else if (p.modifierId === "melvorD:flatAttackInterval") {
        enemyFlatIntMs += p.value;
      } else if (p.modifierId === "melvorD:maxHitpoints") {
        enemyHpPct += p.value;
      }
    }
  }
  const supMult = passives && passives.length > 0 ? 1 : 1 + Math.max(0, sh.superiorDamageBonusPct ?? 25) / 400;
  // Superior Stronghold of the Gods applies StrongholdAfflictionII to every wave.
  const additionalAfflictionChance = STRONGHOLD_SUPERIOR_AFFLICTION_CHANCE[strongholdId];
  let seconds = 0;
  let allIdleSafe = true;
  let allViable = true;
  let worstEnemyHitAfterDr = 0;
  let minAutoEatThresholdHp = Infinity;
  let foodHpPerClear = 0;
  let prayerPointsPerClear = 0;
  let runesPerClear = 0;
  const fights: StrongholdFightResult[] = [];

  for (const [mid, count] of counts.entries()) {
    const rawM = snapshot.monsters[mid];
    if (!rawM) {
      seconds += 8 * count;
      allViable = false;
      continue;
    }
    const m =
      passives && passives.length > 0
        ? {
            ...rawM,
            maxHitpoints: Math.max(10, Math.round(rawM.maxHitpoints * Math.max(0.25, 1 + enemyHpPct / 100))),
            maxHit: Math.max(10, Math.round(rawM.maxHit * Math.max(0.25, 1 + enemyDamagePct / 100))),
            accuracy: Math.max(100, Math.round(rawM.accuracy * Math.max(0.25, 1 + enemyAccPct / 100))),
            attackIntervalMs: Math.max(250, Math.round(rawM.attackIntervalMs * Math.max(0.25, 1 + enemyIntPct / 100) + enemyFlatIntMs)),
            damageReductionPct: Math.max(0, Math.min(95, rawM.damageReductionPct + enemyDrPct)),
            evasionMelee: Math.max(100, Math.round(rawM.evasionMelee * Math.max(0.25, 1 + enemyEvasionPct / 100))),
            evasionRanged: Math.max(100, Math.round(rawM.evasionRanged * Math.max(0.25, 1 + enemyEvasionPct / 100))),
            evasionMagic: Math.max(100, Math.round(rawM.evasionMagic * Math.max(0.25, 1 + enemyEvasionPct / 100))),
          }
        : rawM;
    const fight = evaluateDetailedMonsterFight({
      snapshot,
      monster: m,
      loadout,
      mods,
      maxHpOverride: params.maxHpOverride,
      allowManualClears,
      onSlayerTask,
      additionalAfflictionChance,
    });
    const adjSec = fight.secondsPerKill * supMult;
    seconds += adjSec * count;
    if (!fight.isIdleSafe) allIdleSafe = false;
    if (!fight.isViable) allViable = false;
    worstEnemyHitAfterDr = Math.max(worstEnemyHitAfterDr, fight.enemyMaxHitAfterDr);
    minAutoEatThresholdHp = Math.min(minAutoEatThresholdHp, fight.autoEatThresholdHp);
    emptyXp.attack += fight.xpPerKill.attack * count;
    emptyXp.strength += fight.xpPerKill.strength * count;
    emptyXp.defence += fight.xpPerKill.defence * count;
    emptyXp.hitpoints += fight.xpPerKill.hitpoints * count;
    emptyXp.ranged += fight.xpPerKill.ranged * count;
    emptyXp.magic += fight.xpPerKill.magic * count;
    emptyXp.prayer += fight.xpPerKill.prayer * count;
    emptyXp.slayer += fight.xpPerKill.slayer * count;
    foodHpPerClear += (fight.foodHpPerHour * (adjSec / 3600)) * count;
    prayerPointsPerClear += (fight.prayerPointsPerHour * (adjSec / 3600)) * count;
    runesPerClear += (fight.runesPerHour * (adjSec / 3600)) * count;
    fights.push({ monster: m, monsterId: mid, count, seconds: adjSec * count, fight });
  }

  return {
    seconds: Math.max(60, seconds),
    xpPerClear: emptyXp,
    foodHpPerClear,
    prayerPointsPerClear,
    runesPerClear,
    allIdleSafe,
    allViable,
    worstEnemyHitAfterDr,
    minAutoEatThresholdHp: Number.isFinite(minAutoEatThresholdHp) ? minAutoEatThresholdHp : 0,
    fights,
  };
}

/**
 * Evaluates a single Superior Stronghold clear using grouped monster counts and the boss loadout.
 */
export function evaluateStrongholdClear(params: {
  snapshot: CompletionSnapshot;
  strongholdId: string;
  mods: SimModifiers;
  allowManualClears: boolean;
}): StrongholdClear {
  const { snapshot, strongholdId, mods, allowManualClears } = params;
  let shCache = STRONGHOLD_CLEAR_CACHE.get(snapshot);
  if (!shCache) {
    shCache = new Map();
    STRONGHOLD_CLEAR_CACHE.set(snapshot, shCache);
  }
  const shKey = `${strongholdId}|${allowManualClears ? 1 : 0}|${combatModsCacheKey(mods)}`;
  const cached = shCache.get(shKey);
  if (cached) return cached;
  const sh = snapshot.strongholds?.[strongholdId];
  const emptyXp: CombatGrindCredit["earnedXp"] = {
    attack: 0,
    strength: 0,
    defence: 0,
    hitpoints: 0,
    ranged: 0,
    magic: 0,
    prayer: 0,
    slayer: 0,
  };
  const fights: ScheduledFight[] = [];
  if (!sh || sh.monsterIds.length === 0) {
    return {
      seconds: 600,
      xpPerClear: emptyXp,
      fights,
      foodHpPerClear: 0,
      prayerPointsPerClear: 0,
      runesPerClear: 0,
    };
  }

  const boss = snapshot.monsters[sh.monsterIds[sh.monsterIds.length - 1]!];
  const bossStyle = counterAttackStyle(boss?.attackType ?? "random", snapshot.combat.attackType);
  const anyDragonbreath = sh.monsterIds.some((mid) => snapshot.monsters[mid]?.specialSummary?.hasDragonbreath);
  const loadout = buildVirtualCombatLoadout({
    snapshot,
    style: bossStyle,
    mods,
    progressionMode: "milestone",
    preferDragonbreathShield: anyDragonbreath,
    preferDefense: true,
    levelOverrides: {
      "melvorD:Attack": Math.max(snapshot.skills["melvorD:Attack"]?.level ?? 1, 95),
      "melvorD:Strength": Math.max(snapshot.skills["melvorD:Strength"]?.level ?? 1, 95),
      "melvorD:Defence": Math.max(snapshot.skills["melvorD:Defence"]?.level ?? 1, 95),
      "melvorD:Hitpoints": Math.max(snapshot.skills["melvorD:Hitpoints"]?.level ?? 1, 95),
      "melvorD:Ranged": Math.max(snapshot.skills["melvorD:Ranged"]?.level ?? 1, 95),
      "melvorD:Magic": Math.max(snapshot.skills["melvorD:Magic"]?.level ?? 1, 95),
      "melvorD:Prayer": Math.max(snapshot.skills["melvorD:Prayer"]?.level ?? 1, 95),
      "melvorD:Slayer": Math.max(snapshot.skills["melvorD:Slayer"]?.level ?? 1, 90),
    },
  });

  const evaluated = evaluateStrongholdClearWithLoadout({
    snapshot,
    strongholdId,
    mods,
    loadout,
    allowManualClears,
    maxHpOverride: Math.max(snapshot.skills["melvorD:Hitpoints"]?.level ?? 1, 95) *
      (snapshot.numberMultiplier ?? 10),
  });
  const res: StrongholdClear = {
    seconds: evaluated.seconds,
    xpPerClear: evaluated.xpPerClear,
    foodHpPerClear: evaluated.foodHpPerClear,
    prayerPointsPerClear: evaluated.prayerPointsPerClear,
    runesPerClear: evaluated.runesPerClear,
    fights: evaluated.fights,
  };
  shCache.set(shKey, res);
  return res;
}

function serializeCreditRecord(rec?: Record<string, number>): string {
  if (!rec) return "";
  const entries = Object.entries(rec).filter(([, v]) => v > 0);
  if (entries.length === 0) return "";
  entries.sort(([a], [b]) => a.localeCompare(b));
  return entries.map(([k, v]) => `${k}:${v}`).join(",");
}

/**
 * Evaluates combat-producing pets (Dungeon, Stronghold, Slayer Area, Monster) with overlap deduction
 * from item-drop dungeon clears and Slayer Area kills.
 */
export function simulateCombatPets(params: {
  snapshot: CompletionSnapshot;
  mods: SimModifiers;
  allowManualBossClears: boolean;
  dungeonClearsCredited?: Record<string, number>;
  slayerAreaKillsCredited?: Record<string, number>;
  grindCredit?: CombatGrindCredit;
  strongholdClearsCredited?: Record<string, number>;
  strongholdPrerequisiteClearsCredited?: Record<string, number>;
  monsterKillsCredited?: Record<string, number>;
  randomCredits?: CollectionRandomCredits;
}): ExpectedHours & { rows: PetRow[]; dungeonPetClears: Record<string, number>; blockers: string[] } {
  const {
    snapshot,
    mods,
    allowManualBossClears,
    dungeonClearsCredited,
    slayerAreaKillsCredited,
    grindCredit,
    strongholdClearsCredited,
    strongholdPrerequisiteClearsCredited,
    monsterKillsCredited,
  } = params;

  let combatCache = COMBAT_PETS_CACHE.get(snapshot);
  if (!combatCache) {
    combatCache = new Map();
    COMBAT_PETS_CACHE.set(snapshot, combatCache);
  }
  const random = params.randomCredits;
  const randomKey = random ? [random.dungeons, random.monsters, random.strongholds, random.slayerAreas]
    .map((ids) => [...ids].sort().join(",")).join("|") : "";
  const combatKey = `${allowManualBossClears ? 1 : 0}|${combatModsCacheKey(mods)}|d:${serializeCreditRecord(dungeonClearsCredited)}|s:${serializeCreditRecord(slayerAreaKillsCredited)}|h:${serializeCreditRecord(strongholdClearsCredited)}|p:${serializeCreditRecord(strongholdPrerequisiteClearsCredited)}|m:${serializeCreditRecord(monsterKillsCredited)}|r:${randomKey}`;
  const cachedCombat = combatCache.get(combatKey);
  if (cachedCombat) {
    if (grindCredit) {
      mergeKills(grindCredit.killsByMonster, cachedCombat.credit.killsByMonster);
      grindCredit.fights.push(...cachedCombat.credit.fights);
    }
    addCredit(
      grindCredit,
      cachedCombat.credit.earnedXp,
      1,
      cachedCombat.credit.foodHpUsed,
      cachedCombat.credit.prayerPointsUsed,
      cachedCombat.credit.runesUsed
    );
    return { ...cachedCombat.rng, rows: cachedCombat.rows, dungeonPetClears: cachedCombat.dungeonPetClears, blockers: cachedCombat.blockers };
  }

  const combatParts: ExpectedHours[] = [];
  const rows: PetRow[] = [];
  const blockers: string[] = [];
  const localCombatCredit = emptyCombatGrindCredit();
  const dungeonPetClears: Record<string, number> = {};

  for (const pet of Object.values(snapshot.pets)) {
    if (pet.unlocked) continue;
    if (!["stronghold", "dungeon", "slayerArea", "monster"].includes(pet.sourceKind)) continue;
    const id = pet.sourceId;
    if (!id || !Number.isFinite(pet.weight) || !(pet.weight! >= 1)) {
      blockers.push(`Pet ${pet.id}: source or roll weight is missing.`);
      continue;
    }
    if (pet.id === "melvorD:GoldenGolbin") {
      blockers.push(`Pet ${pet.id}: Raid kill progress and the post-Raid Village trigger are not captured.`);
      continue;
    }
    const credited = pet.sourceKind === "dungeon" ? dungeonClearsCredited?.[id] ?? 0 :
      pet.sourceKind === "stronghold" ? strongholdClearsCredited?.[id] ?? 0 :
      pet.sourceKind === "slayerArea" ? slayerAreaKillsCredited?.[id] ?? 0 : monsterKillsCredited?.[id] ?? 0;
    const randomSource = pet.sourceKind === "dungeon" ? random?.dungeons.has(id) :
      pet.sourceKind === "stronghold" ? random?.strongholds.has(id) :
      pet.sourceKind === "slayerArea" ? random?.slayerAreas.has(id) : random?.monsters.has(id);
    if (credited > 0 && (randomSource || !Number.isSafeInteger(credited))) {
      blockers.push(`Pet ${pet.id}: joint distribution of prior ${id} encounters and pet rolls is unresolved.`);
      continue;
    }

    if (pet.sourceKind === "stronghold") {
      const shId = pet.sourceId;
      const weight = Math.max(1, pet.weight ?? 250);
      const clear = shId
        ? evaluateStrongholdClear({ snapshot, strongholdId: shId, mods, allowManualClears: allowManualBossClears })
        : {
            seconds: 600,
            fights: [],
            xpPerClear: { attack: 0, strength: 0, defence: 0, hitpoints: 0, ranged: 0, magic: 0, prayer: 0, slayer: 0 },
            foodHpPerClear: 0,
            prayerPointsPerClear: 0,
            runesPerClear: 0,
          };
      const sh = pet.sourceId ? snapshot.strongholds?.[pet.sourceId] : undefined;
      if (!sh?.monsterIds.length || sh.monsterIds.some((mid) => !snapshot.monsters[mid]) ||
        clear.fights.some((f) => !f.fight.isIdleSafe || !f.fight.isViable)) {
        blockers.push(`Pet ${pet.id}: repeated stronghold farming is not proven idle-safe.`);
        continue;
      }
      const hoursPerClear = clear.seconds / 3600;
      const reqTiers = sh?.tierRequiredItems;
      if (!reqTiers || [reqTiers.standard, reqTiers.augmented, reqTiers.superior]
        .some((ids) => ids.some((itemId) => {
          const item = snapshot.items[itemId];
          return !item || !(item.bankQty > 0 || item.equipped || item.inactiveSetOnly);
        }))) {
        blockers.push(`Pet ${pet.id}: stronghold prerequisite reward events are unresolved.`);
        continue;
      }
      let prereqClears = reqTiers
        ? [reqTiers.standard, reqTiers.augmented, reqTiers.superior]
            .filter((ids) => ids.some((id) => !snapshot.items[id]?.discovered)).length
        : 2;
      prereqClears = Math.max(0, prereqClears - (shId ? strongholdPrerequisiteClearsCredited?.[shId] ?? 0 : 0));
      const credited = shId ? strongholdClearsCredited?.[shId] ?? 0 : 0;
      const pMiss = Math.pow(1 - 1 / weight, credited);
      const expectedClears = prereqClears + weight * pMiss;
      for (const mid of sh?.monsterIds ?? []) addKills(localCombatCredit.killsByMonster, mid, expectedClears);
      addClearFights(localCombatCredit, clear, expectedClears);
      addCredit(localCombatCredit, clear.xpPerClear, expectedClears, clear.foodHpPerClear, clear.prayerPointsPerClear, clear.runesPerClear);
      const strongholdPart = {
        expectedHours: expectedClears * hoursPerClear,
      };
      combatParts.push(strongholdPart);
      rows.push({
        petId: pet.id,
        petName: pet.name,
        sourceKind: pet.sourceKind,
        ...strongholdPart,
      });
      continue;
    }

    if (pet.sourceKind === "dungeon" || pet.sourceKind === "slayerArea" || pet.sourceKind === "monster") {
      const weight = Math.max(1, pet.weight ?? 250);
      if (pet.sourceKind === "dungeon" && pet.sourceId) {
        const dg = snapshot.dungeons[pet.sourceId];
        const clear = evaluateDetailedDungeonClear({
          snapshot,
          dungeonId: pet.sourceId,
          mods,
          progressionMode: "milestone",
          allowManualClears: allowManualBossClears,
        });
        if (!dg?.monsterIds.length || dg.monsterIds.some((mid) => !snapshot.monsters[mid]) ||
          !clear.allIdleSafe || clear.fights.some((f) => !f.fight.isViable)) {
          blockers.push(`Pet ${pet.id}: repeated dungeon farming is not proven idle-safe.`);
          continue;
        }
        const hoursPerAttempt = clear.seconds / 3600;
        const creditedClears = dungeonClearsCredited?.[pet.sourceId] ?? 0;
        if (dg?.fixedPetClears || weight === 1) {
          // Exact deterministic clears for Into the Mist (5 clears) and Impending Darkness (1 clear).
          const remClears = Math.max(0, weight - (dg?.completions ?? 0));
          // Deduct clears already scheduled by items-sim (avoiding ITM undercount when 1st clear already done).
          const uncreditedClears = Math.max(0, remClears - creditedClears);
          dungeonPetClears[pet.sourceId] = uncreditedClears;
          addCredit(localCombatCredit, clear.xpPerClear, uncreditedClears, clear.foodHpPerClear, clear.prayerPointsPerClear, clear.runesPerClear);
          addDungeonClearKills(localCombatCredit, clear, uncreditedClears);
          const fixedDungeonPart = {
            expectedHours: uncreditedClears * hoursPerAttempt,
          };
          combatParts.push(fixedDungeonPart);
          rows.push({
            petId: pet.id,
            petName: pet.name,
            sourceKind: pet.sourceKind,
            ...fixedDungeonPart,
          });
        } else {
          const pMiss = Math.pow(1 - 1 / weight, creditedClears);
          const residualExp = weight * pMiss;
          dungeonPetClears[pet.sourceId] = residualExp;
          addCredit(localCombatCredit, clear.xpPerClear, residualExp, clear.foodHpPerClear, clear.prayerPointsPerClear, clear.runesPerClear);
          addDungeonClearKills(localCombatCredit, clear, residualExp);
          const dungeonPart = {
            expectedHours: residualExp * hoursPerAttempt,
          };
          combatParts.push(dungeonPart);
          rows.push({
            petId: pet.id,
            petName: pet.name,
            sourceKind: pet.sourceKind,
            ...dungeonPart,
          });
        }
        continue;
      }

      if (pet.sourceKind === "monster" && pet.sourceId) {
        // Melvor `monster.pet.kills` is a fixed kill threshold, not geometric RNG.
        const m = snapshot.monsters[pet.sourceId];
        const remKills = Math.max(0, weight - (m?.killCount ?? 0) - (monsterKillsCredited?.[pet.sourceId] ?? 0));
        let hoursPerAttempt = 0.004;
        if (!m) {
          blockers.push(`Pet ${pet.id}: monster is missing from the catalog.`);
          continue;
        }
        if (m) {
          const fight = evaluateBestMonsterFight({
            snapshot,
            monster: m,
            mods,
            progressionMode: "milestone",
            allowManualClears: allowManualBossClears,
          });
          if (!fight.isIdleSafe || !fight.isViable) {
            blockers.push(`Pet ${pet.id}: repeated monster farming is not proven idle-safe.`);
            continue;
          }
          hoursPerAttempt = fight.secondsPerKill / 3600;
          addKills(localCombatCredit.killsByMonster, m.id, remKills);
          if (remKills > 0) localCombatCredit.fights.push({ monster: m, count: remKills, fight });
          addCredit(
            localCombatCredit,
            fight.xpPerKill,
            remKills,
            fight.foodHpPerHour * hoursPerAttempt,
            fight.prayerPointsPerHour * hoursPerAttempt,
            fight.runesPerHour * hoursPerAttempt
          );
        }
        const monsterPart = {
          expectedHours: remKills * hoursPerAttempt,
        };
        combatParts.push(monsterPart);
        rows.push({
          petId: pet.id,
          petName: pet.name,
          sourceKind: pet.sourceKind,
          ...monsterPart,
        });
        continue;
      }

      if (pet.sourceKind === "slayerArea") {
        const creditedKills = pet.sourceId ? (slayerAreaKillsCredited?.[pet.sourceId] ?? 0) : 0;
        const pMiss = Math.pow(1 - 1 / weight, creditedKills);
        const residualExp = weight * pMiss;
        let hoursPerAttempt = 10 / 3600;
        const areaMonsters = pet.sourceId
          ? Object.values(snapshot.monsters).filter((m) => m.slayerAreaId === pet.sourceId)
          : [];
        if (areaMonsters.length > 0) {
          let fastest: ReturnType<typeof evaluateBestMonsterFight> | undefined;
          let fastestMonster = areaMonsters[0]!;
          for (const am of areaMonsters) {
            const f = evaluateBestMonsterFight({
              snapshot,
              monster: am,
              mods,
              progressionMode: "milestone",
              allowManualClears: allowManualBossClears,
            });
            if (f.isIdleSafe && f.isViable && (!fastest || f.secondsPerKill < fastest.secondsPerKill)) {
              fastest = f;
              fastestMonster = am;
            }
          }
          if (fastest) {
            const h = fastest.secondsPerKill / 3600;
            addKills(localCombatCredit.killsByMonster, fastestMonster.id, residualExp);
            if (residualExp > 0) localCombatCredit.fights.push({ monster: fastestMonster, count: residualExp, fight: fastest });
            addCredit(
              localCombatCredit,
              fastest.xpPerKill,
              residualExp,
              fastest.foodHpPerHour * h,
              fastest.prayerPointsPerHour * h,
              fastest.runesPerHour * h
            );
            hoursPerAttempt = h;
          }
        }
        if (!areaMonsters.length || !areaMonsters.some((am) => {
          const f = evaluateBestMonsterFight({ snapshot, monster: am, mods, progressionMode: "milestone", allowManualClears: allowManualBossClears });
          return f.isIdleSafe && f.isViable;
        })) {
          blockers.push(`Pet ${pet.id}: no proven idle-safe Slayer area farm.`);
          continue;
        }
        const slayerPart = {
          expectedHours: residualExp * hoursPerAttempt,
        };
        combatParts.push(slayerPart);
        rows.push({
          petId: pet.id,
          petName: pet.name,
          sourceKind: pet.sourceKind,
          ...slayerPart,
        });
      }
    }
  }

  const combatRng = sumRngHours(combatParts);
  combatCache.set(combatKey, { rng: combatRng, credit: localCombatCredit, rows, dungeonPetClears, blockers });
  if (grindCredit) {
    mergeKills(grindCredit.killsByMonster, localCombatCredit.killsByMonster);
    grindCredit.fights.push(...localCombatCredit.fights);
  }
  addCredit(
    grindCredit,
    localCombatCredit.earnedXp,
    1,
    localCombatCredit.foodHpUsed,
    localCombatCredit.prayerPointsUsed,
    localCombatCredit.runesUsed
  );
  return { ...combatRng, rows, dungeonPetClears, blockers };
}

/** Skill hours alone do not establish eligible rolls or mastery gains. */
export function simulateNonCombatPets(snapshot: CompletionSnapshot): {
  wallHours: number; rows: PetRow[]; blockers: string[];
} {
  const rows: PetRow[] = [];
  const blockers: string[] = [];
  let wallHours = 0;

  for (const pet of Object.values(snapshot.pets)) {
    if (pet.unlocked) continue;
    if (
      pet.sourceKind === "stronghold" ||
      pet.sourceKind === "dungeon" ||
      pet.sourceKind === "slayerArea" ||
      pet.sourceKind === "monster"
    ) {
      continue;
    }

    if (pet.sourceKind === "townshipTick") {
      const expectedHours = pet.id === "melvorF:B" ? townshipPetHours(snapshot) : undefined;
      if (expectedHours === undefined) {
        blockers.push(`Pet ${pet.id}: an active Township timer and verified per-tick chance are required.`);
        continue;
      }
      wallHours = Math.max(wallHours, expectedHours);
      rows.push({
        petId: pet.id,
        petName: pet.name,
        sourceKind: pet.sourceKind,
        expectedHours: 0,
        wallHours: expectedHours,
      });
      continue;
    }

    if (pet.sourceKind === "townshipShop") {
      const purchase = townshipPetPurchase(snapshot, pet);
      blockers.push(purchase
        ? `Pet ${pet.id}: requires a ${purchase.gpCost.toLocaleString("en-US")} GP Township Shop purchase; shared funding is not established here.`
        : `Pet ${pet.id}: Township building requirements and shop purchase are not proven.`);
      continue;
    }

    if (pet.sourceKind === "summoningMark4") {
      blockers.push(`Pet ${pet.id}: shared Summoning mark rolls and tablet upkeep are unresolved.`);
      continue;
    }

    if (pet.sourceKind === "mastery120") {
      // The automatic unlock requires strictly more XP than the level-120 threshold.
      const earned = Object.values(snapshot.skills).some((skill) =>
        skill.unlocked && skill.hasMastery && skill.masteryActions.some((action) =>
          skill.level >= action.levelReq && action.masteryXp > SAKI_MASTERY_XP));
      if (earned) {
        rows.push({ petId: pet.id, petName: pet.name, sourceKind: pet.sourceKind, expectedHours: 0 });
      } else {
        blockers.push(`Pet ${pet.id}: mastery progression and recurring supplies through virtual Mastery 120 are unverified.`);
      }
      continue;
    }

    blockers.push(`Pet ${pet.id}: eligible future actions and joint skill rolls are unresolved.`);
  }

  return { wallHours, rows, blockers };
}

/**
 * Computes expected active RNG and concurrent wall-clock Pet completion hours across Base Game pets,
 * accumulating Combat XP/consumables from dungeon/stronghold/monster/slayer pet grinds.
 */
export function simulateRemainingPets(params: {
  snapshot: CompletionSnapshot;
  mods: SimModifiers;
  allowManualBossClears: boolean;
  dungeonClearsCredited?: Record<string, number>;
  slayerAreaKillsCredited?: Record<string, number>;
  grindCredit?: CombatGrindCredit;
  strongholdClearsCredited?: Record<string, number>;
  strongholdPrerequisiteClearsCredited?: Record<string, number>;
  monsterKillsCredited?: Record<string, number>;
  randomCredits?: CollectionRandomCredits;
}): { activeRng: ExpectedHours; wallHours: number; rows: PetRow[]; blockers: string[] } {
  const combatRng = simulateCombatPets({
    snapshot: params.snapshot,
    mods: params.mods,
    allowManualBossClears: params.allowManualBossClears,
    dungeonClearsCredited: params.dungeonClearsCredited,
    slayerAreaKillsCredited: params.slayerAreaKillsCredited,
    grindCredit: params.grindCredit,
    strongholdClearsCredited: params.strongholdClearsCredited,
    strongholdPrerequisiteClearsCredited: params.strongholdPrerequisiteClearsCredited,
    monsterKillsCredited: params.monsterKillsCredited,
    randomCredits: params.randomCredits,
  });
  const nonCombat = simulateNonCombatPets(params.snapshot);
  return {
    activeRng: { expectedHours: combatRng.expectedHours },
    wallHours: nonCombat.wallHours,
    rows: [...combatRng.rows, ...nonCombat.rows],
    blockers: [...combatRng.blockers, ...nonCombat.blockers],
  };
}

interface FarmLedger {
  stock: Quantities;
  gp: number;
}

interface FarmPath {
  hours: number;
  steps: CurrentSupplyPlan["steps"];
  ledger: FarmLedger;
  idleSafe: boolean;
}

interface FarmFunding {
  unit: CurrentSupplyPlan;
  startingGp: number;
  pairStartingGp: number;
  netGp: number;
  pairGp: number;
  hours: number;
}

interface FarmContext {
  snapshot: CompletionSnapshot;
  methods: CurrentMethods;
  start: FarmLedger;
  activeScale: number;
  allowManual: boolean;
  funding?: FarmFunding[];
}

type FarmLane = CurrentMethod["lane"];

interface RankedFarm {
  pick: PetFarmPick;
  stepCount: number;
  key: string;
}

function startFarmLedger(snapshot: CompletionSnapshot): FarmLedger {
  const stock: Record<string, number> = {};
  for (const item of Object.values(snapshot.items)) if (item.bankQty > 0) stock[item.id] = item.bankQty;
  if (snapshot.slayerCoins > 0) stock[SLAYER_COINS_ID] = snapshot.slayerCoins;
  for (const active of Object.values(snapshot.activePotions ?? {})) {
    const tier = snapshot.potionCatalog?.flatMap((potion) => potion.tiers).find((entry) => entry.itemId === active.itemId);
    if (!tier || !(active.charges > 0)) continue;
    const charges = Math.max(1, tier.charges + (snapshot.globalModifiers.flatPotionCharges ?? 0));
    stock[active.itemId] = (stock[active.itemId] ?? 0) + active.charges / charges;
  }
  return { stock, gp: snapshot.gp };
}

function farmBatchHours(ctx: FarmContext, method: CurrentMethod): number {
  if (method.lane === "active") return method.hours * ctx.activeScale;
  // Visit/plant/collect attention fits inside the already uptime-adjusted wall clock.
  return Math.max(method.hours, (method.activityHours ?? 0) * ctx.activeScale);
}

function farmPlanHours(ctx: FarmContext, plan: CurrentSupplyPlan): number {
  let hours = 0;
  for (const { method, batches } of plan.steps) hours += farmBatchHours(ctx, method) * batches;
  return hours;
}

function hasUnresolvedInputs(method: CurrentMethod): boolean {
  for (const counts of [method.inputs, method.firstBatchInputs]) {
    if (!counts) continue;
    for (const id in counts) if (id.startsWith("unresolved:") && counts[id]! > 0) return true;
  }
  return false;
}

/** Only cash and whole items assured by the ordered supply steps can pay a pet farm's invoice. */
function farmProceeds(ctx: FarmContext, unit: CurrentSupplyPlan): FarmFunding | undefined {
  const stock: Record<string, number> = {};
  let cash = 0;
  let startingGp = 0;
  for (const { method, batches } of unit.steps) {
    if (method.progressionBlocker || hasUnresolvedInputs(method) || !Number.isSafeInteger(batches)) return;
    for (const id in method.firstBatchInputs) {
      if ((stock[id] ?? 0) < method.firstBatchInputs![id]!) return;
    }
    for (const id in method.inputs) {
      const needed = Math.ceil(method.inputs[id]!) * batches;
      if ((stock[id] ?? 0) < needed) return;
      stock[id] = (stock[id] ?? 0) - needed;
    }
    for (const id in method.guaranteedOutputs) {
      const quantity = method.guaranteedOutputs![id]!;
      if (Number.isSafeInteger(quantity) && quantity > 0) stock[id] = (stock[id] ?? 0) + quantity * batches;
    }
    const net = (method.guaranteedGp ?? 0) - method.gpCost;
    startingGp = Math.max(startingGp, method.gpCost - cash - Math.min(0, net) * (batches - 1));
    cash += net * batches;
  }
  const netGp = cash + ctx.methods.saleValue(stock, "direct");
  // Two identical units produce even log stacks. All larger stacks decompose into pairs and a tail.
  for (const id in stock) stock[id]! *= 2;
  const pairGp = 2 * cash + ctx.methods.saleValue(stock, "direct");
  const hours = farmPlanHours(ctx, unit);
  if (!(pairGp > 0) || !Number.isFinite(pairGp) || !(hours > 0) || !Number.isFinite(hours)) return;
  return { unit, netGp, pairGp, hours, startingGp, pairStartingGp: startingGp - Math.min(0, cash) };
}

function* farmFunding(ctx: FarmContext): Generator<void, FarmFunding[]> {
  if (ctx.funding) return ctx.funding;
  const funding: FarmFunding[] = [];
  for (const method of ctx.methods.candidates) {
    yield;
    if ((!method.idleSafe && !ctx.allowManual) || hasUnresolvedInputs(method) ||
      !((method.guaranteedGp ?? 0) + ctx.methods.saleValue(method.guaranteedOutputs ?? {}, "recurring") > 0)) continue;
    // No bank stock is spent on these repeatable earning batches; it remains available to the pet route.
    for (const unit of yield* ctx.methods.solve(method, { discrete: true, manual: ctx.allowManual, economy: true })) {
      yield;
      const proceeds = farmProceeds(ctx, unit);
      if (proceeds) funding.push(proceeds);
    }
  }
  return (ctx.funding = funding);
}

/**
 * Mark phases share a ledger. Only deterministic prep steps can add assured outputs; an
 * expected number of rolls says nothing about how many actions occurred before discovery.
 * Costs for the rolling phase remain expected costs, not a bound on its random stopping time.
 */
function markPhaseLedger(
  plan: CurrentSupplyPlan, from: FarmLedger, target: CurrentMethod, randomTarget: boolean,
): { ledger: FarmLedger; startingGp: number } | undefined {
  const stock: Record<string, number> = { ...from.stock };
  let cash = 0;
  let startingGp = 0;
  for (const { method, batches } of plan.steps) {
    const random = randomTarget && method === target;
    if (method.progressionBlocker || (!random && !Number.isSafeInteger(batches))) return;
    for (const id of new Set([...Object.keys(method.inputs), ...Object.keys(method.firstBatchInputs ?? {})])) {
      const input = method.inputs[id] ?? 0;
      const consumed = random ? input * batches : Math.ceil(input) * batches;
      const needed = Math.max(consumed, method.firstBatchInputs?.[id] ?? 0);
      if ((stock[id] ?? 0) + SUPPLY_EPSILON < needed) return;
      stock[id] = (stock[id] ?? 0) - consumed;
    }
    if (!random) for (const id in method.guaranteedOutputs) {
      const quantity = method.guaranteedOutputs![id]!;
      if (Number.isSafeInteger(quantity) && quantity > 0) stock[id] = (stock[id] ?? 0) + quantity * batches;
    }
    const gp = random ? 0 : method.guaranteedGp ?? 0;
    const net = gp - method.gpCost;
    startingGp = Math.max(startingGp, method.gpCost - cash - Math.min(0, net) * Math.max(0, batches - 1));
    cash += net * batches;
  }
  return { ledger: { stock, gp: from.gp + cash }, startingGp };
}

function* farmPaths(
  ctx: FarmContext, method: CurrentMethod, expectedBatches: number, from: FarmLedger, manual: boolean,
  markPhase = false, randomTarget = false,
): Generator<void, FarmPath[]> {
  if (!(expectedBatches > 0) || !Number.isFinite(expectedBatches) || (!method.idleSafe && !manual) ||
    hasUnresolvedInputs(method)) return [];
  const result: FarmPath[] = [];
  const plans = yield* ctx.methods.solve(method, {
    stock: from.stock, discrete: true, batches: expectedBatches, manual,
  });
  for (const plan of plans) {
    yield;
    if (plan.steps.some(({ method: step }) => hasUnresolvedInputs(step))) continue;
    const hours = farmPlanHours(ctx, plan);
    if (!Number.isFinite(hours)) continue;
    const assured = markPhase ? markPhaseLedger(plan, from, method, randomTarget) : undefined;
    if (markPhase && !assured) continue;
    const ledger = assured?.ledger ?? { stock: plan.stock, gp: from.gp + plan.gp - plan.gpCost };
    const short = (assured?.startingGp ?? plan.startingGp) - from.gp;
    if (short <= SUPPLY_EPSILON) {
      result.push({ hours, steps: plan.steps, ledger, idleSafe: plan.idleSafe });
      continue;
    }
    let safe: FarmPath | undefined;
    let unsafe: FarmPath | undefined;
    for (const { unit, netGp, pairGp, startingGp, pairStartingGp, hours: unitHours } of yield* farmFunding(ctx)) {
      yield;
      if ((!unit.idleSafe && !manual) || startingGp > from.gp + SUPPLY_EPSILON) continue;
      // Sell singly only until we can afford to pool two batches, or until the invoice is met.
      const bridge = Math.min(short, Math.max(0, pairStartingGp - from.gp));
      if (bridge > 0 && !(netGp > 0)) continue;
      const singles = bridge > 0 ? Math.ceil(bridge / netGp) : 0;
      const remaining = Math.max(0, short - singles * netGp);
      const pairs = Math.floor(remaining / pairGp);
      const tail = remaining - pairs * pairGp;
      const extra = tail <= 0 ? 0 : tail <= netGp ? 1 : 2;
      const repeats = singles + pairs * 2 + extra;
      const proceeds = singles * netGp + pairs * pairGp + (extra === 2 ? pairGp : extra * netGp);
      const total = hours + repeats * unitHours;
      const idleSafe = unit.idleSafe && plan.idleSafe;
      const previous = idleSafe ? safe : unsafe;
      if (!Number.isFinite(total) || (previous && total >= previous.hours)) continue;
      const path: FarmPath = {
        hours: total,
        steps: [
          ...unit.steps.map((step) => ({ method: step.method, batches: step.batches * repeats })),
          ...plan.steps,
        ],
        ledger: { stock: ledger.stock, gp: ledger.gp + proceeds },
        idleSafe,
      };
      if (idleSafe) safe = path;
      else unsafe = path;
    }
    if (safe) result.push(safe);
    if (unsafe) result.push(unsafe);
  }
  return result;
}

function farmSetup(path: FarmPath, main?: CurrentMethod): string[] {
  const setup = new Set<string>();
  for (const { method: activity } of path.steps) {
    if (!main) setup.add(activity.name);
    else if (activity !== main) setup.add(`Prepare: ${activity.name}`);
    for (const detail of activity.setup) setup.add(detail);
    if (!activity.idleSafe) setup.add(activity.manualReason
      ? `${activity.name}: ${activity.manualReason}`
      : `${activity.name}: manual play required`);
  }
  return [...setup];
}

function farmPathLane(path: FarmPath): FarmLane {
  let timed = false;
  for (const { method, batches } of path.steps) {
    if (!(method.hours > 0) || !(batches > 0)) continue;
    timed = true;
    if (method.lane === "active") return "active";
  }
  return timed ? "passive" : "active";
}

function compareFarms(a: RankedFarm, b: RankedFarm): number {
  return a.pick.expectedHours - b.pick.expectedHours ||
    a.pick.petId.localeCompare(b.pick.petId) || a.stepCount - b.stepCount || a.key.localeCompare(b.key);
}

/**
 * Additional deterministic encounters after whole, eligible scheduled events.
 * Random stopping times cannot be passed as fractional or assumed fixed credits.
 */
export function remainingPetThreshold(
  snapshot: CompletionSnapshot,
  pet: PetSnapshot,
  monsterKills: Readonly<Record<string, number>>,
  dungeonClears: Readonly<Record<string, number>>,
): number | undefined {
  const id = pet.sourceId;
  const weight = pet.weight;
  if (!id || !Number.isSafeInteger(weight) || !(weight! > 0)) return undefined;
  if (pet.id === "melvorD:GoldenGolbin") {
    if (pet.sourceKind !== "monster" || id !== "melvorD:Golbin" || weight !== 42_069) return undefined;
    const saved = snapshot.monsters[id]?.killCount;
    const credit = monsterKills[id] ?? 0;
    if (!Number.isSafeInteger(saved) || saved! < 42_068 ||
        !Number.isSafeInteger(credit) || credit < 0) return undefined;
    // A generic credit may include dungeon waves, whose Village eligibility is not captured.
    if (credit && Object.values(snapshot.dungeons).some((dungeon) => dungeon.monsterIds.includes(id))) return undefined;
    return credit > 0 ? 0 : 1;
  }
  if (pet.sourceKind === "monster") {
    const monster = snapshot.monsters[id];
    const credit = monsterKills[id] ?? 0;
    if (!monster || !Number.isSafeInteger(credit) || credit < 0 ||
        !Number.isSafeInteger(monster.killCount) || monster.killCount < 0) return undefined;
    return Math.max(0, weight! - monster.killCount - credit);
  }
  if (pet.sourceKind === "dungeon") {
    const dungeon = snapshot.dungeons[id];
    const credit = dungeonClears[id] ?? 0;
    if (!dungeon || !(dungeon.fixedPetClears || weight === 1) ||
        !Number.isSafeInteger(credit) || credit < 0 ||
        !Number.isSafeInteger(dungeon.completions) || dungeon.completions < 0) return undefined;
    return Math.max(0, weight! - dungeon.completions - credit);
  }
  return undefined;
}

function combatFarmBatches(snapshot: CompletionSnapshot, pet: PetSnapshot, method: CurrentMethod): number {
  const { sourceId } = pet;
  const weight = pet.weight ?? (pet.sourceKind === "monster" ? 0 : 250);
  if (!sourceId || !(weight >= 1) || !method.sourceId) return 0;
  switch (pet.sourceKind) {
    case "monster":
      if (method.sourceKind !== "monster" || method.sourceId !== sourceId) return 0;
      return remainingPetThreshold(snapshot, pet, {}, {}) ?? 0;
    case "dungeon": {
      if (method.sourceKind !== "dungeon" || method.sourceId !== sourceId) return 0;
      const dungeon = snapshot.dungeons[sourceId];
      return dungeon?.fixedPetClears || weight === 1
        ? Math.max(0, weight - (dungeon?.completions ?? 0)) : weight;
    }
    case "slayerArea":
      return method.sourceKind === "monster" && snapshot.monsters[method.sourceId]?.slayerAreaId === sourceId ? weight : 0;
    case "stronghold":
      return method.sourceKind === "stronghold" && method.sourceId === sourceId ? weight : 0;
    default:
      return 0;
  }
}

function* skillFarmBatches(
  snapshot: CompletionSnapshot, pet: PetSnapshot, method: CurrentMethod,
): Generator<void, number> {
  const isTy = pet.sourceKind === "mastery";
  const scalePool = isTy || Boolean(pet.scaleWithMasteryPool);
  let chance = 0;
  for (const roll of method.skillPetRolls ?? []) {
    yield;
    const skill = snapshot.skills[roll.skillId];
    if (!skill?.unlocked || !isBaseId(skill.id) || !(roll.intervalMs > 0) || !(roll.rolls > 0)) continue;
    if (isTy ? !skill.hasMastery : pet.skillId !== skill.id) continue;
    const poolCap = skill.baseMasteryPoolCap > 0 ? skill.baseMasteryPoolCap : skill.masteryActions.length * 500_000;
    const poolPct = poolCap > 0 ? skill.masteryPoolXp / poolCap * 100 : 0;
    const expectation = computeSkillPetExpectation({
      intervalMs: roll.intervalMs,
      virtualLevel: skill.virtualLevel,
      petLocationChancePct: skill.petLocationChancePct ?? snapshot.globalModifiers.skillPetLocationChancePct ?? 0,
      masteryPoolProgressPct: Math.max(0, Math.min(100, poolPct)),
      scaleWithMasteryPool: scalePool,
      isFarming: skill.id === FARMING_ID,
    });
    chance += roll.rolls * expectation.probPerAction;
  }
  return chance > 0 ? 1 / chance : 0;
}

function betterFarmPath(previous: FarmPath | undefined, next: FarmPath): FarmPath {
  return !previous || next.hours < previous.hours ||
    (next.hours === previous.hours && next.steps.length < previous.steps.length) ? next : previous;
}

interface TabletRestock {
  tablet: string;
  crafts: readonly CurrentMethod[];
}

function* craftTablets(
  ctx: FarmContext, restock: TabletRestock, shortfall: number, from: FarmLedger, manual: boolean,
): Generator<void, FarmPath | undefined> {
  let best: FarmPath | undefined;
  for (const craft of restock.crafts) {
    yield;
    const perBatch = craft.outputs[restock.tablet] ?? 0;
    if (!(perBatch > 0)) continue;
    const batches = Math.max(1, Math.ceil(shortfall / perBatch - SUPPLY_EPSILON));
    for (const path of yield* farmPaths(ctx, craft, batches, from, manual, true)) {
      best = betterFarmPath(best, path);
    }
  }
  return best;
}

function* markRolls(
  ctx: FarmContext, candidates: readonly CurrentMethod[], skillIds: ReadonlySet<string>, tier: number,
  missing: number, tablet: string | undefined, from: FarmLedger, manual: boolean, restock?: TabletRestock,
): Generator<void, FarmPath | undefined> {
  const preservation = Math.max(0, Math.min(
    BASE_PRESERVATION_CAP_PCT, ctx.snapshot.globalModifiers.summoningChargePreservationPct ?? 0,
  )) / 100;
  let best: FarmPath | undefined;
  for (const method of candidates) {
    yield;
    if ((!method.idleSafe && !manual) || !method.skillPetRolls) continue;
    let chance = 0;
    let bonusChance = 0;
    let activeCharges = 0;
    const equipped = tablet !== undefined && (method.inputs[tablet] ?? 0) > 0;
    for (const roll of method.skillPetRolls) {
      yield;
      if (!skillIds.has(roll.skillId) || !(roll.intervalMs > 0) || !(roll.rolls > 0)) continue;
      const skill = ctx.snapshot.skills[roll.skillId];
      if (!skill?.unlocked) continue;
      chance += roll.rolls * Math.min(1, markChance(skill.isCombat, equipped, roll.intervalMs, tier));
      if (!equipped && !skill.isCombat) {
        bonusChance += roll.rolls * (
          Math.min(1, markChance(false, true, roll.intervalMs, tier)) -
          Math.min(1, markChance(false, false, roll.intervalMs, tier))
        );
        activeCharges += roll.rolls * (1 - preservation);
      }
    }
    if (!(chance > 0)) continue;
    const batches = missing / chance;
    if (!best || farmBatchHours(ctx, method) * batches <= best.hours) {
      for (const path of yield* farmPaths(ctx, method, batches, from, manual, true, true)) best = betterFarmPath(best, path);
    }
    // Combat tablet use depends on the loadout and summon cadence; only use the actual indexed
    // variant above. An otherwise tablet-free skilling setup can equip this mark's tablet.
    if (!tablet || !(bonusChance > 0) ||
      Object.keys(method.inputs).some((id) => id.includes(":Summoning_Familiar_"))) continue;
    const armedBatches = missing / (chance + bonusChance);
    if (best && farmBatchHours(ctx, method) * armedBatches > best.hours) continue;
    const firstCharges = Math.ceil(activeCharges - SUPPLY_EPSILON);
    const armed: CurrentMethod = {
      ...method,
      id: `${method.id}:mark:${tablet}`,
      setup: [...method.setup, `Equip ${ctx.snapshot.items[tablet]?.name ?? tablet} tablets`],
      inputs: { ...method.inputs, [tablet]: activeCharges },
      firstBatchInputs: { ...method.inputs, ...method.firstBatchInputs, [tablet]: firstCharges },
    };
    const need = firstCharges + activeCharges * Math.max(0, armedBatches - 1);
    const shortfall = need - (from.stock[tablet] ?? 0);
    if (shortfall > SUPPLY_EPSILON && restock && ctx.methods.producing(tablet).length === 0) {
      const crafted = yield* craftTablets(ctx, restock, shortfall, from, manual);
      if (!crafted) continue;
      for (const path of yield* farmPaths(ctx, armed, armedBatches, crafted.ledger, manual, true, true)) {
        best = betterFarmPath(best, joinFarmPaths(crafted, path));
      }
    } else {
      for (const path of yield* farmPaths(ctx, armed, armedBatches, from, manual, true, true)) {
        best = betterFarmPath(best, path);
      }
    }
  }
  return best;
}

function joinFarmPaths(first: FarmPath, next: FarmPath): FarmPath {
  return {
    hours: first.hours + next.hours, steps: [...first.steps, ...next.steps],
    ledger: next.ledger, idleSafe: first.idleSafe && next.idleSafe,
  };
}

function* markFarm(
  ctx: FarmContext, marks: readonly SummoningMarkDetail[], target: number, manual: boolean,
): Generator<void, FarmPath | undefined> {
  const { snapshot } = ctx;
  const summoning = snapshot.skills[SUMMONING_ID];
  let total: FarmPath = { hours: 0, steps: [], ledger: ctx.start, idleSafe: true };
  const mods = emptySimModifiers();
  for (const mark of marks) {
    yield;
    if (!isBaseId(mark.id) || mark.count >= target) continue;
    const action = summoning?.masteryActions.find((candidate) => candidate.id === mark.id);
    const skills = new Set(mark.skillIds.filter(isBaseId));
    const candidates = new Set<CurrentMethod>();
    for (const skill of skills) for (const method of ctx.methods.forSkill(skill)) {
      yield;
      candidates.add(method);
    }
    const available = [...candidates];
    const afterFirst: CompletionSnapshot = mark.count > 0 ? snapshot : {
      ...snapshot,
      summoningMarkCounts: { ...snapshot.summoningMarkCounts, [mark.id]: 1 },
      summoningMarks: marks.map((entry) => entry === mark ? { ...entry, count: 1 } : entry),
    };
    const tablet = action?.productId;
    const crafts: CurrentMethod[] = [];
    if (summoning && action && tablet && (mark.count === 0 || !mark.tabletDiscovered ||
      ctx.methods.producing(tablet).length === 0)) {
      for (const recipe of currentSummoningMethods(afterFirst, summoning, action, mods)) {
        yield;
        crafts.push(withCurrentSkillingPotionUpkeep(afterFirst, recipe, mods));
      }
    }
    if (mark.count === 0) {
      const first = yield* markRolls(ctx, available, skills, mark.tier, 1, undefined, total.ledger, manual);
      if (!first) return undefined;
      total = joinFarmPaths(total, first);
    }
    const missing = target - Math.max(1, mark.count);
    if (!(missing > 0)) continue;
    if (!mark.tabletDiscovered) {
      let best: FarmPath | undefined;
      for (const craft of crafts) {
        yield;
        for (const prepared of yield* farmPaths(ctx, craft, 1, total.ledger, manual, true)) {
          best = betterFarmPath(best, prepared);
        }
      }
      if (!best) return undefined;
      total = joinFarmPaths(total, best);
    }
    const restock = tablet && crafts.length > 0 && ctx.methods.producing(tablet).length === 0
      ? { tablet, crafts } : undefined;
    const rest = yield* markRolls(
      ctx, available, skills, mark.tier, missing, tablet, total.ledger, manual, restock,
    );
    if (!rest) return undefined;
    total = joinFarmPaths(total, rest);
  }
  return total.hours > 0 ? total : undefined;
}

/** Independent lane clocks for one shared farm scan. Unknown lanes remain unresolved. */
export function createPetFarmRounds(): {
  readonly revision: number;
  charge(activeMs: number, advice: () => PetFarmAdvice): boolean;
} {
  const lanes = (["active", "passive", "manual"] as const).map((key) => ({
    key, rounds: new RecommendationRounds(), stable: false, identity: undefined as string | undefined,
  }));
  let revision = 0;
  return {
    get revision() { return revision; },
    charge(activeMs, advice) {
      const current = advice();
      for (const lane of lanes) {
        const instructions = actionableInstructions(current[lane.key]);
        const identity = instructions === undefined ? undefined : JSON.stringify(instructions);
        if (lane.stable && identity !== lane.identity) {
          lane.rounds = new RecommendationRounds();
          lane.stable = false;
          revision++;
        }
        const previous = lane.rounds.round;
        if (lane.rounds.charge(activeMs, () => instructions)) lane.stable = true;
        if (lane.rounds.round !== previous) revision++;
        lane.identity = identity;
      }
      return lanes.every((lane) => lane.stable);
    },
  };
}

export interface PetFarmJob {
  readonly revision: number;
  stepBatch(budgetMs: number): boolean;
  snapshot(): PetFarmAdvice;
  finalize(): PetFarmAdvice;
}

/** Rank pets from the original save, independent of scheduled completion work and milestone rates. */
export function createPetFarmJob(
  snapshot: CompletionSnapshot, methods: CurrentMethods, config: EstimatorConfig,
): PetFarmJob {
  const uptime = Number.isFinite(config.dailyUptimeHours) ? config.dailyUptimeHours : 24;
  const ctx: FarmContext = {
    snapshot, methods, start: startFarmLedger(snapshot),
    activeScale: 24 / Math.max(1, Math.min(24, uptime)),
    allowManual: config.allowManualBossClears,
  };
  const safe: Partial<Record<FarmLane, RankedFarm>> = {};
  const unsafe: Partial<Record<FarmLane, RankedFarm>> = {};
  let advice: PetFarmAdvice | undefined;
  let revision = 0;

  function record(lane: FarmLane, candidate: RankedFarm, idleSafe: boolean): void {
    const expected = candidate.pick.expectedHours;
    if (!(expected >= 0) || !Number.isFinite(expected)) return;
    const ranking = idleSafe ? safe : unsafe;
    const previous = ranking[lane];
    if (!previous || compareFarms(candidate, previous) < 0) {
      ranking[lane] = candidate;
      revision++;
    }
  }

  function* scorePetMethod(pet: PetSnapshot, method: CurrentMethod, batches: number): Generator<void> {
    if (!(method.hours > 0) || (!method.idleSafe && !ctx.allowManual) ||
      !(batches > 0) || !Number.isFinite(batches)) return;
    const lowerBound = farmBatchHours(ctx, method) * batches;
    const safeHours = safe[method.lane]?.pick.expectedHours ?? Infinity;
    const unsafeHours = unsafe[method.lane]?.pick.expectedHours ?? Infinity;
    const canImproveSafe = method.idleSafe && lowerBound <= safeHours;
    const canImproveManual = ctx.allowManual && lowerBound < safeHours && lowerBound <= unsafeHours;
    if (!canImproveSafe && !canImproveManual) return;
    for (const path of yield* farmPaths(ctx, method, batches, ctx.start, ctx.allowManual)) {
      record(method.lane, {
        pick: {
          petId: pet.id, petName: pet.name, method: method.name,
          expectedHours: path.hours, setup: farmSetup(path, method),
        },
        stepCount: path.steps.length, key: method.id,
      }, path.idleSafe);
    }
  }

  function* farms(): Generator<void> {
    for (const pet of Object.values(snapshot.pets)) {
      yield;
      if (pet.unlocked || !isBaseId(pet.id) || pet.sourceKind === "townshipShop") continue;
      if (pet.sourceKind === "townshipTick") {
        const expectedHours = pet.id === "melvorF:B" ? townshipPetHours(snapshot) : undefined;
        if (expectedHours === undefined) continue;
        record("passive", {
          pick: {
            petId: pet.id, petName: pet.name, method: "Township hourly tick",
            expectedHours, setup: [],
          },
          stepCount: 1, key: TOWNSHIP_ID,
        }, true);
        continue;
      }
      if (pet.sourceKind === "summoningMark4") {
        const marks = snapshot.summoningMarks;
        const summoning = snapshot.skills[SUMMONING_ID];
        if (!marks?.length || (summoning && !summoning.unlocked)) continue;
        const target = markLevelFourCount(snapshot);
        // Both scans need every unfinished base mark. Their ledger never raises Summoning,
        // so a locked late mark rules out even the first mark's supply search.
        if (summoning && marks.some((mark) =>
          isBaseId(mark.id) && !(mark.count >= target) && mark.levelReq > summoning.level)) continue;
        for (const manual of ctx.allowManual ? [false, true] : [false]) {
          const path = yield* markFarm(ctx, marks, target, manual);
          if (!path) continue;
          record(farmPathLane(path), {
            pick: {
              petId: pet.id, petName: pet.name,
              method: "Raise all base Summoning marks to Level 4",
              expectedHours: path.hours, setup: farmSetup(path),
            },
            stepCount: path.steps.length, key: pet.id,
          }, path.idleSafe);
        }
        continue;
      }
      // A current batch's mastery gain is not a funded projection through virtual Mastery 120.
      if (pet.sourceKind === "mastery120") continue;
      const isSkill = pet.sourceKind === "skill" || pet.sourceKind === "mastery";
      if (pet.sourceKind === "skill" && !pet.skillId) continue;
      const candidates = pet.sourceKind === "skill"
        ? methods.forSkill(pet.skillId!)
        : methods.candidates;
      for (const method of candidates) {
        yield;
        if (!(method.hours > 0) || (!method.idleSafe && !ctx.allowManual)) continue;
        const batches = isSkill
          ? yield* skillFarmBatches(snapshot, pet, method)
          : combatFarmBatches(snapshot, pet, method);
        yield* scorePetMethod(pet, method, batches);
      }
    }
  }

  const work = farms();

  /** Reduce the farms ranked so far into advice. */
  function buildAdvice(): PetFarmAdvice {
    let manual: RankedFarm | undefined;
    for (const lane of ["active", "passive"] as const) {
      const route = unsafe[lane];
      if (!route) continue;
      const bestSafe = safe[lane]?.pick.expectedHours ?? Infinity;
      if (route.pick.expectedHours < bestSafe &&
        (!manual || compareFarms(route, manual) < 0)) manual = route;
    }
    return {
      ...(safe.active ? { active: safe.active.pick } : {}),
      ...(safe.passive ? { passive: safe.passive.pick } : {}),
      ...(manual ? { manual: manual.pick } : {}),
    };
  }

  const job: PetFarmJob = {
    get revision() { return revision; },
    stepBatch(budgetMs) {
      if (advice) return true;
      const deadline = performance.now() + Math.max(0, budgetMs);
      do {
        if (!work.next().done) continue;
        advice = buildAdvice();
        return true;
      } while (performance.now() < deadline);
      return false;
    },
    snapshot() {
      return advice ?? { ...buildAdvice(), searchStopped: true };
    },
    /** Return the farms found so far; a scan cut before its end is flagged `searchStopped`. */
    finalize() {
      advice ??= { ...buildAdvice(), searchStopped: true };
      return advice;
    },
  };
  return job;
}

/** Synchronous facade for callers that do not need to yield between farm and supply candidates. */
export function estimatePetFarms(
  snapshot: CompletionSnapshot, methods: CurrentMethods, config: EstimatorConfig,
): PetFarmAdvice {
  const job = createPetFarmJob(snapshot, methods, config);
  job.stepBatch(Infinity);
  return job.finalize();
}
