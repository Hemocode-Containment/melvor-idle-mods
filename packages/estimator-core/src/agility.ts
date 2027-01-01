import { rawActionIntervalMs, type SimModifiers } from "./mastery-sim.ts";
import { modifyInterval, modifyXp } from "./rates.ts";
import type { CompletionSnapshot } from "./types.ts";

// Polarity of the captured Melvor obstacle effects; positive costs and intervals
// are harmful, while negative values for the remaining effects are harmful.
// https://wiki.melvoridle.com/w/Agility#Melvor_Obstacles
const BENEFICIAL_WHEN_POSITIVE: Record<string, boolean> = Object.fromEntries([
  "accuracyRating", "additionalPrimaryProductChance", "ammoPreservationChance",
  "attackRolls", "autoEatEfficiency", "autoEatThreshold", "basePrimaryProductQuantity",
  "combatLootDoublingChance", "currencyGain", "currencyGainFromCombat",
  "damageDealtToAllMonsters", "damageDealtToBosses", "damageDealtToMonstersInArea",
  "damageDealtToSlayerTasks", "evasion", "flatBasePrimaryProductQuantity",
  "flatMaxHitpoints", "flatMiningNodeHP", "flatResistance", "flatSlayerAreaEffectNegation",
  "foodHealingValue", "globalItemDoublingChance", "magicAccuracyRating", "magicMaxHit",
  "masteryXP", "meleeAccuracyRating", "meleeEvasion", "meleeMaxHit",
  "minHitBasedOnMaxHit", "noMiningNodeDamageChance", "potionChargePreservationChance",
  "prayerPointPreservationChance", "qualitySuperiorGemChance", "randomProductChance",
  "rangedAccuracyRating", "rangedMaxHit", "runePreservationChance", "skillItemDoublingChance",
  "skillPreservationChance", "skillXP", "slayerTaskLength", "successfulCookChance",
  "summoningChargePreservationChance", "thievingStealth",
].map((id) => [id, true]));
const HARMFUL_WHEN_POSITIVE: Record<string, boolean> = Object.fromEntries([
  "agilityObstacleCost", "cartographySurveyInterval", "flatAttackInterval",
  "flatMonsterRespawnInterval", "flatPrayerPointCost", "flatSkillInterval",
  "mapRefinementCost", "skillInterval", "thievingStunInterval",
].map((id) => [id, true]));

/** Undefined means the captured obstacle effect's polarity is not established. */
export function isAgilityObstaclePenalty(modifierId: string, value: number): boolean | undefined {
  const [namespace, id] = modifierId.split(":");
  if (namespace === "melvorAoD" && id === "mapChargePreservationChance") return value < 0;
  if (namespace !== "melvorD" || !id) return undefined;
  if (BENEFICIAL_WHEN_POSITIVE[id]) return value < 0;
  if (HARMFUL_WHEN_POSITIVE[id]) return value > 0;
  return undefined;
}

/** Crow and Monkey neither spent charges nor changed these obstacle awards, even on their last tablets. */
export function acceptsAgilityPair(snapshot: CompletionSnapshot, actionId: string): boolean {
  const pair = snapshot.activeSummoningSynergyKey;
  if (!pair) return true;
  if (pair !== "melvorF:Crow|melvorF:Monkey") return false;
  return (snapshot.gamemodeId === "melvorD:Standard" && (actionId === "melvorF:CargoNet" || actionId === "melvorF:RopeJump")) ||
    (snapshot.gamemodeId === "melvorF:Hardcore" && (actionId === "melvorF:CargoNet" || actionId === "melvorF:PitJump"));
}

/** GP per obstacle after the game's percentage rounding and flat reward. */
export function agilityObstacleGp(
  snapshot: CompletionSnapshot,
  obstacle: NonNullable<CompletionSnapshot["agilityCatalog"]>["obstacles"][number],
  mods: SimModifiers,
): number {
  const skill = snapshot.skills["melvorD:Agility"];
  const action = skill?.masteryActions.find((a) => a.id === obstacle.id);
  const poolPct = skill && skill.baseMasteryPoolCap > 0 ? 100 * skill.masteryPoolXp / skill.baseMasteryPoolCap : 0;
  const capturedPoolPct = action?.capturedPoolPct ?? poolPct;
  const poolDelta = (poolPct >= 25 ? 10 : 0) - (capturedPoolPct >= 25 ? 10 : 0);
  const gpPct = snapshot.globalModifiers.currencyGainPct + mods.currencyGainPct + mods.agilityGpGainPct + poolDelta;
  return Math.max(0, Math.floor(obstacle.gpReward * (1 + (gpPct + (action?.agilityGpGainPct ?? 0)) / 100))
    + (action?.agilityFlatGp ?? 0));
}

/** Obstacles in their actual running order, ending at the first unbuilt slot. */
export function activeBuiltCourse(snapshot: CompletionSnapshot): NonNullable<CompletionSnapshot["agilityCatalog"]>["obstacles"] {
  const built = new Set(snapshot.agilityBuiltObstacleIds);
  const categories = new Map(
    (snapshot.agilityCatalog?.obstacles ?? [])
      .filter((obstacle) => built.has(obstacle.id))
      .map((obstacle) => [obstacle.builtSlot ?? obstacle.category, obstacle])
  );
  const active: NonNullable<CompletionSnapshot["agilityCatalog"]>["obstacles"] = [];
  while (categories.has(active.length)) active.push(categories.get(active.length)!);
  return active;
}

/** Built ownership is retained in the snapshot; only the contiguous prefix runs. */
export function activeBuiltCourseIds(snapshot: CompletionSnapshot): Set<string> {
  return new Set(activeBuiltCourse(snapshot).map((obstacle) => obstacle.id));
}

/** A missing or nonstandard slot prevents pricing a rebuild from construction categories. */
export function agilityCourseHasGap(snapshot: CompletionSnapshot): boolean {
  const active = activeBuiltCourse(snapshot);
  if (active.length !== snapshot.agilityBuiltObstacleIds.length || active.some((obs) => obs.builtSlot !== undefined)) return true;
  if (!snapshot.agilityBuiltPillarId) return false;
  const pillar = snapshot.agilityCatalog?.pillars.find((entry) => entry.id === snapshot.agilityBuiltPillarId);
  if (!pillar) return true;
  return active.length < (pillar.level >= 120 ? 15 : 10);
}

type CourseGoal =
  | { kind: "built" }
  | { kind: "gp"; level: number }
  | { kind: "xp"; level: number; xpPct: number };

/** GP/h on the built course, or GP/h or XP/h with the best unlocked obstacle per slot. */
export function agilityCourseRate(snapshot: CompletionSnapshot, mods: SimModifiers, goal: CourseGoal): number {
  const skill = snapshot.skills["melvorD:Agility"];
  const obstacles = snapshot.agilityCatalog?.obstacles;
  if (!skill || !obstacles?.length) return 0;
  const built = activeBuiltCourseIds(snapshot);
  if (goal.kind === "built" && !built.size) return 0;

  const best = goal.kind === "built" ? undefined : new Map<number, { reward: number; ms: number }>();
  const { halveSkillInterval, halveSkillXp } = snapshot.globalModifiers;
  let lapReward = 0;
  let lapMs = 0;
  for (const obstacle of obstacles) {
    if (goal.kind === "built" ? !built.has(obstacle.id) : obstacle.level > goal.level) continue;
    const action = skill.masteryActions.find((a) => a.id === obstacle.id);
    // A captured interval already includes the live skill and obstacle bonuses. Only the
    // catalog-only fallback needs to reconstruct the interval from skill-wide modifiers.
    const ms = action
      ? rawActionIntervalMs(skill, action, mods, halveSkillInterval)
      : modifyInterval(
          obstacle.baseIntervalMs,
          skill.intervalModPct + mods.globalIntervalPct + (mods.skillIntervalBonusPct[skill.id] ?? 0),
          skill.flatIntervalModMs + (mods.skillFlatIntervalMs[skill.id] ?? 0),
          halveSkillInterval
        );
    // Skill.modifyCurrencyReward rounds the percentage-adjusted GP down before adding flat GP.
    const reward = goal.kind === "xp"
      ? Math.max(1, modifyXp(obstacle.baseXp, goal.xpPct, halveSkillXp))
      : agilityObstacleGp(snapshot, obstacle, mods);
    if (best) {
      const prev = best.get(obstacle.category);
      if (!prev || reward / ms > prev.reward / prev.ms) best.set(obstacle.category, { reward, ms });
    } else {
      lapReward += reward;
      lapMs += ms;
    }
  }
  if (best) {
    for (const { reward, ms } of best.values()) {
      lapReward += reward;
      lapMs += ms;
    }
  }
  return lapMs > 0 ? (lapReward * 3_600_000) / lapMs : 0;
}
