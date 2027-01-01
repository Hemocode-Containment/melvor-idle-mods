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
import { currentSummoningMethods } from "./current-skill-methods.ts";
import { withCurrentSkillingPotionUpkeep } from "./current-skilling-upkeep.ts";
import { bestFarmingMasteryXpPerWallHour } from "./farming-township-sim.ts";
import { effectiveActionIntervalMs, emptySimModifiers } from "./mastery-sim.ts";
import type { SimModifiers } from "./mastery-sim.ts";
import {
  BASE_PRESERVATION_CAP_PCT,
  STRONGHOLD_SUPERIOR_AFFLICTION_CHANCE,
  SUMMONING_MARK_LEVELS,
  TOWNSHIP_PASSIVE_TICK_SECONDS,
  computeSkillPetExpectation,
  geometricRollQuantiles,
  markDiscoveryChancePct,
  markEquippedModifier,
  masteryFormulaCounts,
  masteryXpPerAction,
  sumRngHours,
  xpForLevel,
} from "./rates.ts";
import type {
  CompletionSnapshot, EstimatorConfig, PetFarmAdvice, PetFarmPick, PetSnapshot, RngRangeHours, SkillSnapshot,
} from "./types.ts";

const FARMING_ID = "melvorD:Farming";
const SUMMONING_ID = "melvorD:Summoning";
const TOWNSHIP_ID = "melvorD:Township";
const SLAYER_COINS_ID = "melvorD:SlayerCoins";
const DEFAULT_TOWNSHIP_PET_CHANCE = 1 / 120;
const SAKI_MASTERY_XP = xpForLevel(120);

function markLevelFourCount(snapshot: CompletionSnapshot): number {
  return snapshot.skillCatalog?.summoningMarkLevels?.[3] ?? SUMMONING_MARK_LEVELS[3];
}

function markChance(skillIsCombat: boolean, equipped: boolean, intervalMs: number, tier: number): number {
  return markDiscoveryChancePct(markEquippedModifier(skillIsCombat, equipped), intervalMs, tier) / 100;
}

function townshipPetHours(chance: number): number {
  return TOWNSHIP_PASSIVE_TICK_SECONDS / 3600 / chance;
}

export interface PetRow {
  petId: string;
  petName: string;
  sourceKind: string;
  expectedHours: number;
  p50Hours: number;
  p90Hours: number;
  /** Wall-clock hours for pets whose requirement is concurrent/passive (farming, township). */
  wallHours?: number;
}

const COMBAT_PETS_CACHE = new WeakMap<
  CompletionSnapshot,
  Map<string, { rng: RngRangeHours; credit: CombatGrindCredit; rows: PetRow[]; dungeonPetClears: Record<string, number> }>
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

function representativeSkillIntervalMs(
  snapshot: CompletionSnapshot,
  skill: SkillSnapshot | undefined,
  mods: SimModifiers
): number {
  if (!skill || skill.masteryActions.length === 0) return 2400;
  const act = skill.masteryActions[Math.floor(skill.masteryActions.length / 2)] ?? skill.masteryActions[0]!;
  return effectiveActionIntervalMs(
    skill,
    act,
    mods,
    snapshot.globalModifiers.halveSkillInterval,
    { level: Math.max(skill.level, 80), globalMods: snapshot.globalModifiers }
  );
}

function estimateMarkPetHours(
  snapshot: CompletionSnapshot,
  mods: SimModifiers,
  skillTotalHoursBySkill: Record<string, number>
): RngRangeHours {
  const details = snapshot.summoningMarks;
  if (!details || details.length === 0) {
    const missingMarks = Object.values(snapshot.summoningMarkCounts).filter(
      (c) => c < markLevelFourCount(snapshot)
    ).length;
    if (missingMarks === 0) return { expectedHours: 0, p50Hours: 0, p90Hours: 0 };
    const expHours = missingMarks * 1.4;
    return { expectedHours: expHours, p50Hours: expHours * 0.85, p90Hours: expHours * 1.6 };
  }

  const markTarget = markLevelFourCount(snapshot);
  const respawnMs = Math.max(250, snapshot.combat.monsterRespawnMs || 3000);
  const combatAttackMs = Math.max(1000, snapshot.combat.attackIntervalMs + mods.flatAttackIntervalMs);
  // Average ~4 attacks per monster kill before respawn downtime (~3s) reduces combat mark rolls/hr.
  const combatActiveDuty = (combatAttackMs * 4) / (combatAttackMs * 4 + respawnMs);

  // Enforce Melvor's 2-slot combat Summoning tablet budget across all combat marks.
  const totalCombatHours = Object.entries(skillTotalHoursBySkill)
    .filter(([sid]) => snapshot.skills[sid]?.isCombat)
    .reduce((sum, [, h]) => sum + h, 0);
  let remainingCombatTabletHours = totalCombatHours * 2;

  const parts: RngRangeHours[] = [];
  for (const m of details) {
    const missing = Math.max(0, markTarget - m.count);
    if (missing === 0) continue;

    let bestPassiveCoverageRatio = 0;
    let fastestActiveHoursPerMark = Number.POSITIVE_INFINITY;
    let anyAssocCombat = false;
    let bestCombatHoursUsed = 0;

    for (const sid of m.skillIds) {
      const sk = snapshot.skills[sid];
      const remHrs = skillTotalHoursBySkill[sid] ?? 0;
      const isCombat = Boolean(sk?.isCombat);
      if (isCombat) anyAssocCombat = true;
      const intMs = isCombat
        ? combatAttackMs
        : representativeSkillIntervalMs(snapshot, sk, mods);
      const duty = isCombat ? combatActiveDuty : 1;
      // Mark discovery chance per action (tablet equipped vs. not).
      const probArmed = markChance(isCombat, true, intMs, m.tier);
      const probUnarmed = markChance(isCombat, false, intMs, m.tier);
      const actsPerHr = (3_600_000 / Math.max(250, intMs)) * duty;
      const marksPerHrArmed = actsPerHr * probArmed;
      const marksPerHrUnarmed = actsPerHr * probUnarmed;

      if (marksPerHrArmed > 0) {
        fastestActiveHoursPerMark = Math.min(fastestActiveHoursPerMark, 1 / marksPerHrArmed);
      }
      // After Mark 1 drops and 1 tablet batch is crafted, the player equips the tablet for the rest of the skill queue.
      const effectiveRemHrs = isCombat ? Math.min(remHrs, remainingCombatTabletHours) : remHrs;
      const armedShare = m.tabletDiscovered ? 0.75 : 0.6;
      const blendedMarksPerHr = marksPerHrArmed * armedShare + marksPerHrUnarmed * (1 - armedShare);
      const passiveExpectedMarks = effectiveRemHrs * blendedMarksPerHr;
      const cov = passiveExpectedMarks / missing;
      if (cov > bestPassiveCoverageRatio) {
        bestPassiveCoverageRatio = cov;
        if (isCombat) {
          bestCombatHoursUsed = Math.min(effectiveRemHrs, missing / Math.max(1e-6, blendedMarksPerHr));
        }
      }
    }
    if (anyAssocCombat && bestCombatHoursUsed > 0) {
      remainingCombatTabletHours = Math.max(0, remainingCombatTabletHours - bestCombatHoursUsed);
    }

    const residualMissing = Math.max(0, missing * Math.max(0, 1 - bestPassiveCoverageRatio * 0.95));
    // Must craft at least 1 tablet batch after Mark 1 before Marks 2..31 can drop (~0.04h).
    const firstCraftHours = !m.tabletDiscovered && m.count === 0 ? 0.04 : 0;
    if (residualMissing <= 0.05 && firstCraftHours === 0) continue;

    const hrPerMark = Number.isFinite(fastestActiveHoursPerMark) ? fastestActiveHoursPerMark : 1.4;
    const expH = residualMissing * hrPerMark + firstCraftHours;
    // Wilson-Hilferty Erlang/Gamma quantile approximation for k = residualMissing independent geometric marks.
    const k = Math.max(1, residualMissing);
    const inv9k = 1 / (9 * k);
    const p50Factor = Math.pow(Math.max(0.1, 1 - inv9k), 3);
    const p90Factor = Math.pow(1 - inv9k + 1.28155 * Math.sqrt(inv9k), 3);
    parts.push({
      expectedHours: expH,
      p50Hours: residualMissing * hrPerMark * p50Factor + firstCraftHours,
      p90Hours: residualMissing * hrPerMark * p90Factor + firstCraftHours,
    });
  }

  return sumRngHours(parts);
}

function estimateSakiPetHours(
  snapshot: CompletionSnapshot,
  mods: SimModifiers,
  estimatedRemainingActiveHours: number
): { active: RngRangeHours; wallHours: number } {
  let maxMasteryXp = 0;

  for (const sk of Object.values(snapshot.skills)) {
    if (!sk.hasMastery) continue;
    for (const act of sk.masteryActions) {
      if (act.masteryXp > maxMasteryXp) maxMasteryXp = act.masteryXp;
    }
  }

  // Saki unlocks at Mastery 120; `xpForLevel(120)` is exactly 104,273,167 XP.
  const sakiTargetMasteryXp = SAKI_MASTERY_XP;
  if (maxMasteryXp >= sakiTargetMasteryXp) {
    return { active: { expectedHours: 0, p50Hours: 0, p90Hours: 0 }, wallHours: 0 };
  }

  // Concurrent Farming Tree push (best live tree/crop in parallel plots) often finishes Lv 120 Mastery passively.
  const farm = snapshot.skills["melvorD:Farming"];
  const bestFarm = bestFarmingMasteryXpPerWallHour(snapshot, mods);
  const remFromFarming = Math.max(0, sakiTargetMasteryXp - bestFarm.currentXp);
  const treeWallHours = farm && (farm.level >= 75 || estimatedRemainingActiveHours > 120)
    ? remFromFarming / Math.max(1, bestFarm.mxpPerWallHour)
    : Infinity;

  if (estimatedRemainingActiveHours > 1 && treeWallHours <= estimatedRemainingActiveHours * 0.9) {
    return {
      active: { expectedHours: 0.15, p50Hours: 0.15, p90Hours: 0.25 },
      wallHours: treeWallHours,
    };
  }

  // Evaluate each individual action's own remaining XP divided by its own MXP/hr (never mix XP from skill A with rate of skill B).
  let bestActiveHours = Number.POSITIVE_INFINITY;
  for (const sk of Object.values(snapshot.skills)) {
    if (!sk.hasMastery || sk.isCombat || sk.id === "melvorD:Farming") continue;
    for (const act of sk.masteryActions) {
      const intMs = effectiveActionIntervalMs(
        sk,
        act,
        mods,
        snapshot.globalModifiers.halveSkillInterval,
        { level: 99, globalMods: snapshot.globalModifiers }
      );
      // Shared game-faithful formula inputs (rates.masteryFormulaCounts).
      const counts = masteryFormulaCounts(sk);
      const mxp = masteryXpPerAction({
        unlockedActions: counts.unlockedActions,
        totalCurrentMasteryLevels: counts.totalCurrentLevels,
        trueMaxMasteryLevels: counts.trueTotalActions * 99,
        trueTotalActions: counts.trueTotalActions,
        actionMasteryLevel: 99,
        modifiedIntervalMs: intMs,
        masteryXpModPct: sk.masteryXpModPct + mods.globalMasteryXpPct + (mods.skillMasteryBonusPct[sk.id] ?? 0),
        skillLevel: Math.max(sk.level, 99),
        halveMasteryXp: snapshot.globalModifiers.halveMasteryXp,
      });
      const rate = (mxp.actionMasteryXp * 3_600_000) / Math.max(250, intMs);
      if (rate > 0) {
        const hrs = Math.max(0, sakiTargetMasteryXp - act.masteryXp) / rate;
        if (hrs < bestActiveHours) bestActiveHours = hrs;
      }
    }
  }

  const activeHours = Number.isFinite(bestActiveHours)
    ? bestActiveHours
    : (sakiTargetMasteryXp - maxMasteryXp) / 500_000;
  return {
    active: { expectedHours: activeHours, p50Hours: activeHours, p90Hours: activeHours },
    wallHours: 0,
  };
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
}): RngRangeHours & { rows: PetRow[]; dungeonPetClears: Record<string, number> } {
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
  const combatKey = `${allowManualBossClears ? 1 : 0}|${combatModsCacheKey(mods)}|d:${serializeCreditRecord(dungeonClearsCredited)}|s:${serializeCreditRecord(slayerAreaKillsCredited)}|h:${serializeCreditRecord(strongholdClearsCredited)}|p:${serializeCreditRecord(strongholdPrerequisiteClearsCredited)}|m:${serializeCreditRecord(monsterKillsCredited)}`;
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
    return { ...cachedCombat.rng, rows: cachedCombat.rows, dungeonPetClears: cachedCombat.dungeonPetClears };
  }

  const combatParts: RngRangeHours[] = [];
  const rows: PetRow[] = [];
  const localCombatCredit = emptyCombatGrindCredit();
  const dungeonPetClears: Record<string, number> = {};

  for (const pet of Object.values(snapshot.pets)) {
    if (pet.unlocked) continue;

    if (pet.sourceKind === "stronghold") {
      const shId = pet.sourceId;
      const weight = Math.max(1, pet.weight ?? 250);
      const q = geometricRollQuantiles(1 / weight);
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
      const hoursPerClear = clear.seconds / 3600;
      const sh = pet.sourceId ? snapshot.strongholds?.[pet.sourceId] : undefined;
      const reqTiers = sh?.tierRequiredItems;
      let prereqClears = reqTiers
        ? [reqTiers.standard, reqTiers.augmented, reqTiers.superior]
            .filter((ids) => ids.some((id) => !snapshot.items[id]?.discovered)).length
        : 2;
      prereqClears = Math.max(0, prereqClears - (shId ? strongholdPrerequisiteClearsCredited?.[shId] ?? 0 : 0));
      const credited = shId ? strongholdClearsCredited?.[shId] ?? 0 : 0;
      const pMiss = Math.pow(1 - 1 / weight, credited);
      const expectedClears = prereqClears + q.expected * pMiss;
      for (const mid of sh?.monsterIds ?? []) addKills(localCombatCredit.killsByMonster, mid, expectedClears);
      addClearFights(localCombatCredit, clear, expectedClears);
      addCredit(localCombatCredit, clear.xpPerClear, expectedClears, clear.foodHpPerClear, clear.prayerPointsPerClear, clear.runesPerClear);
      const strongholdPart = {
        expectedHours: expectedClears * hoursPerClear,
        p50Hours: (prereqClears + Math.max(0, q.p50 - credited)) * hoursPerClear,
        p90Hours: (prereqClears + Math.max(0, q.p90 - credited)) * hoursPerClear,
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
            p50Hours: uncreditedClears * hoursPerAttempt,
            p90Hours: uncreditedClears * hoursPerAttempt,
          };
          combatParts.push(fixedDungeonPart);
          rows.push({
            petId: pet.id,
            petName: pet.name,
            sourceKind: pet.sourceKind,
            ...fixedDungeonPart,
          });
        } else {
          const q = geometricRollQuantiles(1 / weight);
          const pMiss = creditedClears > 0 ? Math.exp(-creditedClears / weight) : 1;
          const residualExp = q.expected * pMiss;
          dungeonPetClears[pet.sourceId] = residualExp;
          addCredit(localCombatCredit, clear.xpPerClear, residualExp, clear.foodHpPerClear, clear.prayerPointsPerClear, clear.runesPerClear);
          addDungeonClearKills(localCombatCredit, clear, residualExp);
          const dungeonPart = {
            expectedHours: residualExp * hoursPerAttempt,
            p50Hours: Math.max(0, q.p50 - creditedClears) * hoursPerAttempt,
            p90Hours: Math.max(0, q.p90 - creditedClears) * hoursPerAttempt,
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
        if (m) {
          const fight = evaluateBestMonsterFight({
            snapshot,
            monster: m,
            mods,
            progressionMode: "milestone",
            allowManualClears: allowManualBossClears,
          });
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
          p50Hours: remKills * hoursPerAttempt,
          p90Hours: remKills * hoursPerAttempt,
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
        const q = geometricRollQuantiles(1 / weight);
        const creditedKills = pet.sourceId ? (slayerAreaKillsCredited?.[pet.sourceId] ?? 0) : 0;
        const pMiss = creditedKills > 0 ? Math.exp(-creditedKills / weight) : 1;
        const residualExp = q.expected * pMiss;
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
            if (!fastest || f.secondsPerKill < fastest.secondsPerKill) {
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
        const slayerPart = {
          expectedHours: residualExp * hoursPerAttempt,
          p50Hours: Math.max(0, q.p50 - creditedKills) * hoursPerAttempt,
          p90Hours: Math.max(0, q.p90 - creditedKills) * hoursPerAttempt,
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
  combatCache.set(combatKey, { rng: combatRng, credit: localCombatCredit, rows, dungeonPetClears });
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
  return { ...combatRng, rows, dungeonPetClears };
}

/**
 * Evaluates Skill Pets (including all 8 Combat Skill Pets), Ty, Mark, Saki, Larry, and Township pets
 * using the complete skill hour map (non-combat + combat).
 */
export function simulateNonCombatPets(params: {
  snapshot: CompletionSnapshot;
  mods: SimModifiers;
  skillTotalHoursBySkill: Record<string, number>;
  totalActiveRunHours?: number;
}): { activeRng: RngRangeHours; wallHours: number; rows: PetRow[] } {
  const { snapshot, mods, skillTotalHoursBySkill, totalActiveRunHours } = params;
  const parts: RngRangeHours[] = [];
  const rows: PetRow[] = [];
  let wallHours = 0;

  const totalNonCombatRemHours = Object.entries(skillTotalHoursBySkill)
    .filter(([sid]) => !snapshot.skills[sid]?.isCombat)
    .reduce((sum, [, h]) => sum + h, 0);
  const totalEstimatedActiveRun =
    totalActiveRunHours ?? Object.values(skillTotalHoursBySkill).reduce((a, b) => a + b, 0);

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
      // Melvor `Township.chanceForPet` is rolled once per passive tick (3,600s); the live chance is
      // captured when available, otherwise the base-game 1 / 120 per tick is assumed.
      const chancePerTick = snapshot.townshipPetChancePerTick;
      const expectedHours = townshipPetHours(
        chancePerTick && chancePerTick > 0 ? chancePerTick : DEFAULT_TOWNSHIP_PET_CHANCE,
      );
      wallHours = Math.max(wallHours, expectedHours);
      rows.push({
        petId: pet.id,
        petName: pet.name,
        sourceKind: pet.sourceKind,
        expectedHours: 0,
        p50Hours: 0,
        p90Hours: 0,
        wallHours: expectedHours,
      });
      continue;
    }

    if (pet.sourceKind === "townshipShop") {
      const built = snapshot.townshipBuildingCount ?? 0;
      const reqB = pet.requiresTownshipBuildings ?? 10;
      const buildingGap = Math.max(0, reqB - built);
      const shopWall = buildingGap * 3.5;
      wallHours = Math.max(wallHours, shopWall);
      rows.push({
        petId: pet.id,
        petName: pet.name,
        sourceKind: pet.sourceKind,
        expectedHours: 0,
        p50Hours: 0,
        p90Hours: 0,
        wallHours: shopWall,
      });
      continue;
    }

    if (pet.sourceKind === "summoningMark4") {
      const markRng = estimateMarkPetHours(snapshot, mods, skillTotalHoursBySkill);
      parts.push(markRng);
      rows.push({
        petId: pet.id,
        petName: pet.name,
        sourceKind: pet.sourceKind,
        expectedHours: markRng.expectedHours,
        p50Hours: markRng.p50Hours,
        p90Hours: markRng.p90Hours,
      });
      continue;
    }

    if (pet.sourceKind === "mastery120") {
      const saki = estimateSakiPetHours(snapshot, mods, totalEstimatedActiveRun);
      parts.push(saki.active);
      wallHours = Math.max(wallHours, saki.wallHours);
      rows.push({
        petId: pet.id,
        petName: pet.name,
        sourceKind: pet.sourceKind,
        expectedHours: saki.active.expectedHours,
        p50Hours: saki.active.p50Hours,
        p90Hours: saki.active.p90Hours,
        ...(saki.wallHours > 0 ? { wallHours: saki.wallHours } : {}),
      });
      continue;
    }

    // Standard skill pet or Ty (mastery): exact action-survival overlap `exp(-remActions * probPerAction)`.
    const skill = pet.skillId ? snapshot.skills[pet.skillId] : undefined;
    const isFarming = pet.skillId === "melvorD:Farming";
    let farmingGrowthMs = 10_800_000;
    if (isFarming) {
      const crops = skill?.masteryActions ?? [];
      if (crops.length > 0) {
        let sumGrowth = 0;
        let count = 0;
        for (const c of crops) {
          const g = c.growthMs ?? c.baseIntervalMs;
          if (g > 0) {
            sumGrowth += g;
            count += 1;
          }
        }
        if (count > 0) farmingGrowthMs = sumGrowth / count;
      }
    }
    const intervalMs = isFarming
      ? farmingGrowthMs
      : skill?.isCombat
        ? Math.max(1000, snapshot.combat.attackIntervalMs + mods.flatAttackIntervalMs)
        : representativeSkillIntervalMs(snapshot, skill, mods);

    let avgPoolPct = 75;
    let avgMasteryVirtualLevel = 99;
    if (pet.scaleWithMasteryPool) {
      let poolSum = 0;
      let vLvlSum = 0;
      let poolCount = 0;
      for (const sk of Object.values(snapshot.skills)) {
        if (!sk.hasMastery || sk.masteryActions.length === 0) continue;
        const poolCap = sk.baseMasteryPoolCap > 0 ? sk.baseMasteryPoolCap : sk.masteryActions.length * 500_000;
        const curPct = Math.min(100, (sk.masteryPoolXp / poolCap) * 100);
        // Mastery completion holds pool high (~80%) across the majority of actions.
        poolSum += Math.max(curPct, 75);
        vLvlSum += Math.max(sk.virtualLevel, 99);
        poolCount += 1;
      }
      if (poolCount > 0) {
        avgPoolPct = poolSum / poolCount;
        avgMasteryVirtualLevel = vLvlSum / poolCount;
      }
    }

    const remQueueHours = pet.skillId
      ? (skillTotalHoursBySkill[pet.skillId] ?? 0)
      : totalNonCombatRemHours;

    // Account for virtualLevel progression during remaining queue instead of freezing early saves at Lv 10.
    let effectiveVirtualLevel = avgMasteryVirtualLevel;
    if (skill) {
      if (skill.virtualLevel >= 99 || remQueueHours <= 0.1) {
        effectiveVirtualLevel = skill.virtualLevel;
      } else if (skill.hasMastery) {
        // Most mastery actions occur at Lv 99+; blend toward 99.
        effectiveVirtualLevel = Math.max(skill.virtualLevel, (skill.virtualLevel + 99 * 3) / 4);
      } else {
        // Combat skills train from current level to 99.
        effectiveVirtualLevel = Math.max(skill.virtualLevel, (skill.virtualLevel + 99) / 2);
      }
    }

    const petLocPct =
      (skill?.petLocationChancePct ?? snapshot.globalModifiers.skillPetLocationChancePct ?? 0) +
      (mods.skillPetLocationChancePct ?? 0);

    const exp = computeSkillPetExpectation({
      intervalMs,
      virtualLevel: effectiveVirtualLevel,
      petLocationChancePct: petLocPct,
      masteryPoolProgressPct: pet.scaleWithMasteryPool ? avgPoolPct : undefined,
      scaleWithMasteryPool: pet.scaleWithMasteryPool,
      isFarming,
    });

    if (isFarming) {
      const plots = Math.max(1, snapshot.farmingPlotCount || 6);
      const expectedFarmWall = (exp.expectedActions * (intervalMs / 3_600_000)) / plots;
      wallHours = Math.max(wallHours, expectedFarmWall);
      rows.push({
        petId: pet.id,
        petName: pet.name,
        sourceKind: pet.sourceKind,
        expectedHours: 0,
        p50Hours: 0,
        p90Hours: 0,
        wallHours: expectedFarmWall,
      });
      continue;
    }

    const hoursPerAction = intervalMs / 3_600_000;
    const rawExpectedHours = exp.expectedActions * hoursPerAction;
    const remActions = remQueueHours / Math.max(1e-5, hoursPerAction);
    const probMissedDuringQueue = Math.exp(-remActions * exp.probPerAction);

    const residualExp = rawExpectedHours * probMissedDuringQueue;
    const rawP50 = exp.p50Actions * hoursPerAction;
    const rawP90 = exp.p90Actions * hoursPerAction;
    const skillPart = {
      expectedHours: residualExp,
      p50Hours: Math.max(0, rawP50 - remQueueHours),
      p90Hours: Math.max(0, rawP90 - remQueueHours),
    };
    parts.push(skillPart);
    rows.push({
      petId: pet.id,
      petName: pet.name,
      sourceKind: pet.sourceKind,
      ...skillPart,
    });
  }

  return { activeRng: sumRngHours(parts), wallHours, rows };
}

/**
 * Computes expected active RNG and concurrent wall-clock Pet completion hours across Base Game pets,
 * accumulating Combat XP/consumables from dungeon/stronghold/monster/slayer pet grinds.
 */
export function simulateRemainingPets(params: {
  snapshot: CompletionSnapshot;
  mods: SimModifiers;
  allowManualBossClears: boolean;
  skillTotalHoursBySkill: Record<string, number>;
  dungeonClearsCredited?: Record<string, number>;
  slayerAreaKillsCredited?: Record<string, number>;
  grindCredit?: CombatGrindCredit;
  strongholdClearsCredited?: Record<string, number>;
  strongholdPrerequisiteClearsCredited?: Record<string, number>;
  monsterKillsCredited?: Record<string, number>;
}): { activeRng: RngRangeHours; wallHours: number; rows: PetRow[] } {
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
  });
  const nonCombat = simulateNonCombatPets({
    snapshot: params.snapshot,
    mods: params.mods,
    skillTotalHoursBySkill: params.skillTotalHoursBySkill,
  });
  return {
    activeRng: sumRngHours([combatRng, nonCombat.activeRng]),
    wallHours: nonCombat.wallHours,
    rows: [...combatRng.rows, ...nonCombat.rows],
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
  netGp: number;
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

function* farmFunding(ctx: FarmContext): Generator<void, FarmFunding[]> {
  if (ctx.funding) return ctx.funding;
  const funding: FarmFunding[] = [];
  for (const method of ctx.methods.candidates) {
    yield;
    if ((!method.idleSafe && !ctx.allowManual) || hasUnresolvedInputs(method) ||
      !(method.gp + ctx.methods.saleValue(method.outputs) > method.gpCost)) continue;
    // No bank stock is spent on these repeatable earning batches; it remains available to the pet route.
    for (const unit of yield* ctx.methods.solve(method, { discrete: true, manual: ctx.allowManual, economy: true })) {
      yield;
      if (unit.steps.some(({ method: step }) => hasUnresolvedInputs(step))) continue;
      const netGp = unit.gp + ctx.methods.saleValue(unit.stock) - unit.gpCost;
      const hours = farmPlanHours(ctx, unit);
      if (netGp > 0 && Number.isFinite(netGp) && hours > 0 && Number.isFinite(hours)) {
        funding.push({ unit, netGp, hours });
      }
    }
  }
  return (ctx.funding = funding);
}

function* farmPaths(
  ctx: FarmContext, method: CurrentMethod, expectedBatches: number, from: FarmLedger, manual: boolean,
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
    const balance = from.gp + plan.gp - plan.gpCost;
    const short = plan.startingGp - from.gp;
    if (short <= SUPPLY_EPSILON) {
      result.push({ hours, steps: plan.steps, ledger: { stock: plan.stock, gp: balance }, idleSafe: plan.idleSafe });
      continue;
    }
    let safe: FarmPath | undefined;
    let unsafe: FarmPath | undefined;
    for (const { unit, netGp, hours: unitHours } of yield* farmFunding(ctx)) {
      yield;
      if ((!unit.idleSafe && !manual) || unit.startingGp > from.gp + SUPPLY_EPSILON) continue;
      const repeats = Math.ceil(short / netGp);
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
        ledger: { stock: plan.stock, gp: balance + repeats * netGp },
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

function combatFarmBatches(snapshot: CompletionSnapshot, pet: PetSnapshot, method: CurrentMethod): number {
  const { sourceId } = pet;
  const weight = pet.weight ?? (pet.sourceKind === "monster" ? 0 : 250);
  if (!sourceId || !(weight >= 1) || !method.sourceId) return 0;
  switch (pet.sourceKind) {
    case "monster":
      if (method.sourceKind !== "monster" || method.sourceId !== sourceId) return 0;
      return Math.max(0, weight - (snapshot.monsters[sourceId]?.killCount ?? 0));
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
    for (const path of yield* farmPaths(ctx, craft, batches, from, manual)) {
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
      for (const path of yield* farmPaths(ctx, method, batches, from, manual)) best = betterFarmPath(best, path);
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
      for (const path of yield* farmPaths(ctx, armed, armedBatches, crafted.ledger, manual)) {
        best = betterFarmPath(best, joinFarmPaths(crafted, path));
      }
    } else {
      for (const path of yield* farmPaths(ctx, armed, armedBatches, from, manual)) {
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

function* markFarm(ctx: FarmContext, manual: boolean): Generator<void, FarmPath | undefined> {
  const { snapshot } = ctx;
  const summoning = snapshot.skills[SUMMONING_ID];
  if (!snapshot.summoningMarks?.length || (summoning && !summoning.unlocked)) return undefined;
  let total: FarmPath = { hours: 0, steps: [], ledger: ctx.start, idleSafe: true };
  const target = markLevelFourCount(snapshot);
  const mods = emptySimModifiers();
  for (const mark of snapshot.summoningMarks) {
    yield;
    if (!isBaseId(mark.id) || mark.count >= target) continue;
    if (summoning && mark.levelReq > summoning.level) return undefined;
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
      summoningMarks: snapshot.summoningMarks.map((entry) => entry === mark ? { ...entry, count: 1 } : entry),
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
        for (const prepared of yield* farmPaths(ctx, craft, 1, total.ledger, manual)) {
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

export interface PetFarmJob {
  stepBatch(budgetMs: number): boolean;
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

  function record(lane: FarmLane, candidate: RankedFarm, idleSafe: boolean): void {
    const expected = candidate.pick.expectedHours;
    if (!(expected >= 0) || !Number.isFinite(expected)) return;
    const ranking = idleSafe ? safe : unsafe;
    const previous = ranking[lane];
    if (!previous || compareFarms(candidate, previous) < 0) ranking[lane] = candidate;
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
        if (snapshot.skills[TOWNSHIP_ID]?.unlocked === false) continue;
        const chance = snapshot.townshipPetChancePerTick ?? DEFAULT_TOWNSHIP_PET_CHANCE;
        if (!(chance > 0) || !Number.isFinite(chance)) continue;
        record("passive", {
          pick: {
            petId: pet.id, petName: pet.name, method: "Township hourly tick",
            expectedHours: townshipPetHours(chance), setup: [],
          },
          stepCount: 1, key: TOWNSHIP_ID,
        }, true);
        continue;
      }
      if (pet.sourceKind === "summoningMark4") {
        for (const manual of ctx.allowManual ? [false, true] : [false]) {
          const path = yield* markFarm(ctx, manual);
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
      if (pet.sourceKind === "mastery120") {
        const masteryXp = new Map<string, number>();
        let earned = false;
        for (const skill of Object.values(snapshot.skills)) {
          if (!skill.hasMastery || !skill.unlocked || !isBaseId(skill.id)) continue;
          for (const action of skill.masteryActions) {
            yield;
            masteryXp.set(action.id, action.masteryXp);
            if (action.masteryXp >= SAKI_MASTERY_XP) earned = true;
          }
        }
        if (earned) continue;
        for (const method of methods.candidates) {
          yield;
          if (!(method.hours > 0) || (!method.idleSafe && !ctx.allowManual)) continue;
          let batches = 0;
          for (const id in method.masteryByAction) {
            yield;
            const current = masteryXp.get(id);
            const perBatch = method.masteryByAction[id]!;
            if (current === undefined || current >= SAKI_MASTERY_XP || !(perBatch > 0)) continue;
            const needed = Math.ceil((SAKI_MASTERY_XP - current) / perBatch);
            if (!batches || needed < batches) batches = needed;
          }
          yield* scorePetMethod(pet, method, batches);
        }
        continue;
      }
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
