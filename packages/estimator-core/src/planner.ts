import {
  combatSkillArrival,
  counterAttackStyle,
  addKills,
  estimateSlayerCoinsPerHour,
  monsterCoinGp,
  evaluateBestMonsterFight,
  evaluateDetailedDungeonClear,
  simulateCombatCompletion,
} from "./combat-sim.ts";
import type { CombatCompletionSimulation, CombatGrindCredit, DetailedMonsterFightResult, ScheduledFight } from "./combat-sim.ts";
import { agilityCourseRate } from "./agility.ts";
import { createGpComparisonJob } from "./current-gp-comparison.ts";
import type { CurrentGpComparisonJob, CurrentGpResult } from "./current-gp-comparison.ts";
import { createCurrentMethodsJob } from "./current-methods.ts";
import { dragonhideInputQuantity, PIG_MONKEY_SYNERGY } from "./dragonhide-cost.ts";
import { resolveSummoningSynergy } from "./current-summoning-synergy.ts";
import type { CurrentMethodsJob } from "./current-methods.ts";
import { estimateDynamicGpEconomy, estimateItemsAndEconomy } from "./items-sim.ts";
import type { GpEconomySummary, ScEconomySummary } from "./items-sim.ts";
import { simulateFarmingLeveling, simulateTownshipProgression } from "./farming-township-sim.ts";
import { createPetFarmJob, simulateCombatPets, simulateNonCombatPets } from "./pets-sim.ts";
import type { PetFarmJob, PetRow } from "./pets-sim.ts";
import {
  BASE_GAME_SKILL_CAP,
  BASE_PRESERVATION_CAP_PCT,
  DEFAULT_THIEVING_PERCEPTION,
  bestMultiTreeSelection,
  cookingSuccessRatio,
  fishingActionChances,
  fishingAreaAccessible,
  fishingAreaForAction,
  effectiveDoublingMultiplier,
  effectivePreservationRatio,
  evaluateThievingCycleSeconds,
  thievingGpPerSuccess,
  modifyXp,
  sumRngHours,
  xpForLevel,
  xpRemaining,
} from "./rates.ts";
import {
  affectedMasterySkills,
  buildBankAllocations,
  computeItemUnitHours,
  effectiveActionIntervalMs,
  emptySimModifiers,
  simulateAllMastery,
} from "./mastery-sim.ts";
import { createSearchBudget, stepWithinBudget } from "./search-budget.ts";
import { createSkillcapeAdviceSession, overviewSkillRows } from "./skillcape-routes.ts";
import type { SkillcapeAdviceOptions, SkillcapeAdviceSession, SkillcapeDeepSearchJob } from "./skillcape-routes.ts";
import { createUnlockRecommendationEvaluator, describeMasteryPlanSteps } from "./unlocks.ts";
import type { UnlockRecommendationResult } from "./unlocks.ts";
import type { SimModifiers, SimulateAllResult } from "./mastery-sim.ts";
import type {
  AnalysisGoal,
  AnalysisResult,
  CategoryEstimate,
  CombatEstimateSummary,
  CombatLoadoutSummaryEntry,
  CompletionEstimatePlan,
  CompletionSnapshot,
  EconomyEstimateSummary,
  EstimatorConfig,
  MasteryActionSnapshot,
  OverviewResult,
  PetFarmAdvice,
  RngRangeHours,
  SkillMasteryPlan,
  SkillSnapshot,
} from "./types.ts";

export { describeMasteryPlanSteps };

/**
 * Best Woodcutting XP/hr when cutting multiple trees at once. Live game source (`Woodcutting`):
 * `actionInterval` is the LARGEST active-tree interval and every action yields one cut from EACH
 * active tree, so the optimum anchors each tree as the slowest (shared) cycle and fills the
 * remaining slots with the highest-XP trees at or below that interval. Exported for unit tests.
 */
export function bestMultiTreeXpPerHour(
  trees: ReadonlyArray<{ intervalSec: number; xpPerAct: number }>,
  treeLimit: number
): number {
  return bestMultiTreeSelection(trees, treeLimit).xpPerHour;
}

function bestActionForLevel(
  snapshot: CompletionSnapshot,
  skill: SkillSnapshot,
  level: number,
  mods: SimModifiers
): MasteryActionSnapshot | undefined {
  let best: MasteryActionSnapshot | undefined;
  let bestScore = -1;
  for (const act of skill.masteryActions) {
    if (act.levelReq > level) continue;
    let baseExpectedXp = act.baseXp;
    if (skill.id === "melvorD:Fishing") {
      const area = fishingAreaForAction(snapshot, act);
      if (area) {
        if (!fishingAreaAccessible(snapshot, area)) continue;
        const chances = fishingActionChances(snapshot, skill, act, area,
          snapshot.globalModifiers.fishingSpecialShiftPct + mods.fishingSpecialBonusPct);
        if (!chances) continue;
        baseExpectedXp = act.baseXp * (1 - chances.junk) + chances.junk;
      }
    }
    let sec = Math.max(0.25, act.baseIntervalMs / 1000);
    if (skill.id === "melvorD:Thieving") {
      const stealth =
        level +
        act.masteryLevel +
        (act.masteryLevel >= 99 ? 75 : 0) +
        snapshot.globalModifiers.thievingStealth +
        mods.thievingStealthBonus;
      // Mirror mastery-sim/items-sim: candidate stun-interval deltas and live stun avoidance
      // both move the action ranking.
      const stunMs =
        (skill.baseStunIntervalMs ?? 3000) *
        Math.max(0.25, 1 + (snapshot.globalModifiers.thievingStunIntervalPct + (mods.thievingStunIntervalPct ?? 0)) / 100);
      sec = evaluateThievingCycleSeconds({
        actionIntervalMs: act.baseIntervalMs,
        stunIntervalMs: stunMs,
        stealth,
        npcPerception: act.perception ?? DEFAULT_THIEVING_PERCEPTION,
        stunAvoidancePct: snapshot.globalModifiers.thievingStunAvoidancePct ?? 0,
      }).expectedSecondsPerSuccess;
    }
    const xpPerSec = baseExpectedXp / sec;
    if (xpPerSec > bestScore) {
      bestScore = xpPerSec;
      best = act;
    }
  }
  return best ?? (skill.id === "melvorD:Fishing" ? undefined : skill.masteryActions[0]);
}

function estimateSingleNonCombatSkillHours(
  snapshot: CompletionSnapshot,
  skill: SkillSnapshot,
  mods: SimModifiers,
  targetLevel: number = BASE_GAME_SKILL_CAP,
  dailyUptimeHours: number = 24
): { activeHours: number; wallHours: number } {
  const goalLevel = Math.min(BASE_GAME_SKILL_CAP, Math.max(1, targetLevel));
  if (skill.level >= goalLevel) {
    return { activeHours: 0, wallHours: 0 };
  }

  // Township scales passively on 3600s real-time ticks via live population (`baseXPRate`).
  if (skill.id === "melvorD:Township") {
    return simulateTownshipProgression(snapshot, skill, mods, goalLevel);
  }

  // Farming grows Allotment, Herb, and Tree plots concurrently in parallel.
  if (skill.id === "melvorD:Farming") {
    return simulateFarmingLeveling(snapshot, skill, mods, goalLevel, dailyUptimeHours);
  }

  // Alt Magic fallback when actions aren't mastery actions.
  if (skill.masteryActions.length === 0) {
    const remXp = xpRemaining(skill.xp, goalLevel);
    return { activeHours: remXp / 65_000, wallHours: 0 };
  }

  // Segment XP curve across progressive level brackets so early levels don't lock late rates.
  const brackets = [1, 20, 40, 60, 75, 90, 99];
  let totalHours = 0;
  let cursorXp = skill.xp;
  const targetXp = xpForLevel(goalLevel);

  for (let i = 0; i < brackets.length - 1; i += 1) {
    const bLow = brackets[i]!;
    const bHigh = brackets[i + 1]!;
    const segEndXp = Math.min(targetXp, xpForLevel(bHigh));
    if (cursorXp >= segEndXp) continue;

    const segXp = segEndXp - cursorXp;
    const midLevel = Math.max(skill.level, Math.floor((bLow + bHigh) / 2));
    const xpPct =
      skill.xpModPct +
      mods.globalSkillXpPct +
      mods.nonCombatSkillXpPct +
      (mods.skillXpBonusPct[skill.id] ?? 0);

    const treeLimit =
      skill.id === "melvorD:Woodcutting"
        ? Math.max(1, Math.floor(snapshot.globalModifiers.woodcuttingTreeLimit + mods.multiTreeBonus))
        : 1;
    let xpPerHour = 0;
    if (skill.id === "melvorD:Agility" && snapshot.agilityCatalog && snapshot.agilityCatalog.obstacles.length > 0) {
      xpPerHour = agilityCourseRate(snapshot, mods, { kind: "xp", level: midLevel, xpPct });
    } else if (treeLimit >= 2) {
      // Multi-tree cutting (live game source): every action yields one cut from EACH active tree
      // at the slowest tree's interval, so the best active set anchors the shared cycle and the
      // helper fills remaining slots with the highest-XP trees at or below it.
      const unlockedTrees = skill.masteryActions
        .filter((a) => a.levelReq <= midLevel)
        .map((a) => {
          const intervalSec =
            effectiveActionIntervalMs(skill, a, mods, snapshot.globalModifiers.halveSkillInterval, {
              level: midLevel,
              globalMods: snapshot.globalModifiers,
            }) / 1000;
          const xpPerAct = Math.max(1, modifyXp(a.baseXp, xpPct, snapshot.globalModifiers.halveSkillXp));
          return { intervalSec, xpPerAct };
        });
      if (unlockedTrees.length >= 2) {
        xpPerHour = bestMultiTreeXpPerHour(unlockedTrees, treeLimit);
      }
    }
    if (xpPerHour <= 0) {
      const act = bestActionForLevel(snapshot, skill, midLevel, mods);
      if (!act) continue;
      const intervalSec =
        effectiveActionIntervalMs(skill, act, mods, snapshot.globalModifiers.halveSkillInterval, {
          level: midLevel,
          globalMods: snapshot.globalModifiers,
        }) / 1000;
      let effectiveXpPct = xpPct;
      if (skill.id === "melvorD:Firemaking" && act.bonfireXpBonusPct && act.bonfireXpBonusPct > 0) {
        // Realistic semi-active default: 100% Bonfire uptime with Bonfire Potions, conservative 50% uptime otherwise.
        const hasBonfirePot =
          (snapshot.items["melvorF:Controlled_Heat_Potion_IV"]?.bankQty ?? 0) > 0 ||
          (snapshot.items["melvorF:Controlled_Heat_Potion_III"]?.bankQty ?? 0) > 0;
        effectiveXpPct += act.bonfireXpBonusPct * (hasBonfirePot ? 1 : 0.5);
      }
      let successFactor = 1;
      if (skill.id === "melvorD:Cooking") {
        successFactor = cookingSuccessRatio(act.successChancePct, mods.successfulCookChancePct, snapshot.activeSummoningSynergyKey === "melvorF:Mole|melvorF:Pig");
      } else if (skill.id === "melvorD:Fishing") {
        const area = fishingAreaForAction(snapshot, act);
        const chances = area && fishingActionChances(snapshot, skill, act, area,
          snapshot.globalModifiers.fishingSpecialShiftPct + mods.fishingSpecialBonusPct);
        if (chances) successFactor = 1 - chances.junk;
      }
      const xpPerAct = Math.max(1, modifyXp(act.baseXp, effectiveXpPct, snapshot.globalModifiers.halveSkillXp)) * successFactor +
        ((skill.id === "melvorD:Cooking" || skill.id === "melvorD:Fishing")
          ? modifyXp(1, effectiveXpPct, snapshot.globalModifiers.halveSkillXp) * (1 - successFactor) : 0);
      xpPerHour = (xpPerAct * 3600) / intervalSec;
    }
    totalHours += segXp / Math.max(1, xpPerHour);
    cursorXp = segEndXp;
  }

  return { activeHours: totalHours, wallHours: 0 };
}

function addGrindCredit(
  credit: CombatGrindCredit,
  xp: CombatGrindCredit["earnedXp"],
  count: number,
  foodHpPerAction: number,
  prayPtsPerAction: number,
  runesPerAction: number
): void {
  if (count <= 0) return;
  credit.earnedXp.attack += xp.attack * count;
  credit.earnedXp.strength += xp.strength * count;
  credit.earnedXp.defence += xp.defence * count;
  credit.earnedXp.hitpoints += xp.hitpoints * count;
  credit.earnedXp.ranged += xp.ranged * count;
  credit.earnedXp.magic += xp.magic * count;
  credit.earnedXp.prayer += xp.prayer * count;
  credit.earnedXp.slayer += xp.slayer * count;
  credit.foodHpUsed += foodHpPerAction * count;
  credit.prayerPointsUsed += prayPtsPerAction * count;
  credit.runesUsed += runesPerAction * count;
}

function estimateMonsterKillSeconds(
  snapshot: CompletionSnapshot,
  monsterId: string,
  mods: SimModifiers,
  allowManualBossClears: boolean
): { seconds: number; isGatekeeperBlocked: boolean } {
  const m = snapshot.monsters[monsterId];
  if (!m) return { seconds: 15, isGatekeeperBlocked: false };
  const fight = evaluateBestMonsterFight({
    snapshot,
    monster: m,
    mods,
    progressionMode: "milestone",
    allowManualClears: allowManualBossClears,
  });
  return {
    seconds: fight.secondsPerKill,
    isGatekeeperBlocked: !fight.isIdleSafe && !allowManualBossClears,
  };
}

function estimateDungeonClearSeconds(
  snapshot: CompletionSnapshot,
  dungeonId: string,
  mods: SimModifiers,
  allowManualBossClears: boolean
): number {
  return evaluateDetailedDungeonClear({
    snapshot,
    dungeonId,
    mods,
    progressionMode: "milestone",
    allowManualClears: allowManualBossClears,
  }).seconds;
}

interface MonsterLogFights {
  fights: Map<string, DetailedMonsterFightResult>;
  hours: number;
}

interface SlayerRates {
  slayerCoinsPerHour: number;
  fightsPerHour: ScheduledFight[];
}

function remainingMonsterFights(snapshot: CompletionSnapshot, mods: SimModifiers, allowManualClears: boolean): MonsterLogFights {
  const fights = new Map<string, DetailedMonsterFightResult>();
  let hours = 0;
  for (const monster of Object.values(snapshot.monsters)) {
    if (monster.killCount > 0) continue;
    const fight = evaluateBestMonsterFight({ snapshot, monster, mods, progressionMode: "milestone", allowManualClears });
    fights.set(monster.id, fight);
    hours += fight.secondsPerKill / 3600;
  }
  return { fights, hours };
}

function planCombatWithMonsterLog(
  snapshot: CompletionSnapshot,
  mods: SimModifiers,
  log: MonsterLogFights,
  grindCredit: CombatGrindCredit,
  dungeonClears: Record<string, number>,
  dungeonPetClears: Record<string, number>
) {
  // The coin tally includes only dungeon finals. Earlier rooms still satisfy the monster log.
  const pending = new Map(log.fights);
  for (const dungeon of Object.values(snapshot.dungeons)) {
    // A pet can need less than one more clear only if the item grind already covers at least one.
    if ((dungeonClears[dungeon.id] ?? 0) + (dungeonPetClears[dungeon.id] ?? 0) > 0) {
      for (const id of dungeon.monsterIds) pending.delete(id);
    }
  }
  for (const id of pending.keys()) {
    if ((grindCredit.killsByMonster[id] ?? 0) >= 1) pending.delete(id);
  }

  let monstersHours = 0;
  let combatSim = simulateCombatCompletion({ snapshot, mods, grindCredit });
  // A log fight grants XP and may reduce training that also covered the log. Reconcile the
  // remaining fractional expectation until it is negligible, without counting those kills twice.
  for (let pass = 0; pass < 32 && pending.size > 0; pass += 1) {
    let added = false;
    for (const [id, fight] of pending) {
      const count = 1 - (grindCredit.killsByMonster[id] ?? 0) - (combatSim.killsByMonster[id] ?? 0);
      if (count <= 1e-6) continue;
      const hours = fight.secondsPerKill / 3600;
      monstersHours += count * hours;
      addKills(grindCredit.killsByMonster, id, count);
      grindCredit.fights.push({ monster: snapshot.monsters[id]!, count, fight });
      addGrindCredit(
        grindCredit,
        fight.xpPerKill,
        count,
        fight.foodHpPerHour * hours,
        fight.prayerPointsPerHour * hours,
        fight.runesPerHour * hours
      );
      added = true;
    }
    if (!added) return { monstersHours, combatSim };
    combatSim = simulateCombatCompletion({ snapshot, mods, grindCredit });
  }
  // A training/log crossover can converge arbitrarily slowly. In that case schedule the
  // remaining log fights explicitly, bounding work and ensuring every entry is covered.
  let addedFallback = false;
  for (const [id, fight] of pending) {
    if ((combatSim.killsByMonster[id] ?? 0) + (grindCredit.killsByMonster[id] ?? 0) >= 1 - 1e-6) continue;
    const count = 1 - (grindCredit.killsByMonster[id] ?? 0);
    const hours = fight.secondsPerKill / 3600;
    monstersHours += count * hours;
    addKills(grindCredit.killsByMonster, id, count);
    grindCredit.fights.push({ monster: snapshot.monsters[id]!, count, fight });
    addGrindCredit(
      grindCredit, fight.xpPerKill, count,
      fight.foodHpPerHour * hours, fight.prayerPointsPerHour * hours, fight.runesPerHour * hours
    );
    addedFallback = true;
  }
  if (addedFallback) combatSim = simulateCombatCompletion({ snapshot, mods, grindCredit });
  return { monstersHours, combatSim };
}

interface EvalReuseContext {
  mods: SimModifiers;
  sim: SimulateAllResult;
  unitHours: Map<string, number>;
  allocation: ReturnType<typeof buildBankAllocations>;
  /** Includes exactly the farming hours in gpEconomy, before combat income is known. */
  preliminaryItemsRng: RngRangeHours;
  preliminaryPassiveGp: number;
  monsterLog: MonsterLogFights;
  slayerRates: SlayerRates;
  gpPerHour: number;
  gpEconomy: GpEconomySummary;
  /** `gpEconomy` with every passive source counted; reuse must start again from `gpEconomy`. */
  finalGpEconomy: GpEconomySummary;
  scEconomy: ScEconomySummary;
  monstersHours: number;
  combatPetsRng: RngRangeHours;
  combatSim: CombatCompletionSimulation;
  combatGrindCredit: CombatGrindCredit;
  slayerTaskKills: Record<string, number>;
  dungeonClearsCredited: Record<string, number>;
  slayerAreaKillsCredited: Record<string, number>;
  combatPetRows: PetRow[];
  petRows: PetRow[];
  masteryRemainingBySkill: Record<string, number>;
  baselineSkillBySkill: Record<string, number>;
  baselineWallBySkill: Record<string, number>;
  baselineCombatSkillHours: number;
}

interface CoreEstimateResult {
  reuseContext: EvalReuseContext;
  masteryPlans: SkillMasteryPlan[];
  categories: CategoryEstimate[];
  totalActiveHours: number;
  totalWallHours: number;
  totalExpectedHours: number;
  rngRange: RngRangeHours;
}

interface ThievingNpcLootProfile {
  lootGpPerAction: number;
  supplies: Array<{ itemId: string; expectedPerAction: number }>;
}

interface DoublingEconomyIndex {
  consumedItemIds: Set<string>;
  consumersByItem: Map<string, Set<string>>;
  thievingByNpcName: Map<string, ThievingNpcLootProfile>;
  thievingCurrencyByActionId: Map<string, MasteryActionSnapshot>;
  surplusActionMeta: Map<string, { skillId: string; productSellGp: number; productQty: number; inputsSellGp: number }>;
  miningNoGemsActionIds: Set<string>;
  avgGemSellGp: number;
}

const DOUBLING_ECONOMY_CACHE = new WeakMap<CompletionSnapshot, DoublingEconomyIndex>();

function getDoublingEconomyIndex(snapshot: CompletionSnapshot): DoublingEconomyIndex {
  const cached = DOUBLING_ECONOMY_CACHE.get(snapshot);
  if (cached) return cached;

  const consumedItemIds = new Set<string>();
  const consumersByItem = new Map<string, Set<string>>();
  for (const skill of Object.values(snapshot.skills)) {
    for (const act of skill.masteryActions) {
      for (const inp of act.inputs) {
        consumedItemIds.add(inp.itemId);
        let set = consumersByItem.get(inp.itemId);
        if (!set) {
          set = new Set<string>();
          consumersByItem.set(inp.itemId, set);
        }
        set.add(skill.id);
      }
    }
  }

  const thievingByNpcName = new Map<string, ThievingNpcLootProfile>();
  for (const item of Object.values(snapshot.items)) {
    for (const src of item.sources) {
      if (src.kind !== "skill" || src.sourceId !== "melvorD:Thieving") continue;
      const npcName = src.sourceName.replace(/^Thieving(?: Unique)?: /, "");
      let profile = thievingByNpcName.get(npcName);
      if (!profile) {
        profile = { lootGpPerAction: 0, supplies: [] };
        thievingByNpcName.set(npcName, profile);
      }
      const expectedPerAction = Math.max(0, src.probability * Math.max(1, src.quantity));
      if (expectedPerAction <= 0) continue;
      if (consumedItemIds.has(item.id)) {
        profile.supplies.push({ itemId: item.id, expectedPerAction });
      } else if (item.sellsForGp > 0) {
        profile.lootGpPerAction += expectedPerAction * item.sellsForGp;
      }
    }
  }

  const thievingCurrencyByActionId = new Map<string, MasteryActionSnapshot>();
  for (const act of snapshot.skills["melvorD:Thieving"]?.masteryActions ?? []) {
    thievingCurrencyByActionId.set(act.id, act);
  }

  const surplusActionMeta = new Map<
    string,
    { skillId: string; productSellGp: number; productQty: number; inputsSellGp: number }
  >();
  const pigMonkey = snapshot.activeSummoningSynergyKey === PIG_MONKEY_SYNERGY &&
    !!resolveSummoningSynergy(snapshot, PIG_MONKEY_SYNERGY, "melvorF:Monkey", "melvorF:Pig", emptySimModifiers());
  for (const skill of Object.values(snapshot.skills)) {
    if (!skill.hasMastery || skill.id === "melvorD:Farming") continue;
    for (const act of skill.masteryActions) {
      if (!act.productId || consumedItemIds.has(act.productId)) continue;
      const productSellGp = snapshot.items[act.productId]?.sellsForGp ?? 0;
      if (productSellGp <= 0) continue;
      const inputsSellGp = act.inputs.reduce(
        (s, inp) => s + dragonhideInputQuantity(
          pigMonkey, skill.id, act, inp.itemId, inp.quantity
        ) * (snapshot.items[inp.itemId]?.sellsForGp ?? 0),
        0
      );
      surplusActionMeta.set(act.id, {
        skillId: skill.id,
        productSellGp,
        productQty: Math.max(1, act.productQty),
        inputsSellGp,
      });
    }
  }

  const miningNoGemsActionIds = new Set<string>();
  for (const act of snapshot.skills["melvorD:Mining"]?.masteryActions ?? []) {
    if (act.giveGems === false || act.id === "melvorD:Rune_Essence") {
      miningNoGemsActionIds.add(act.id);
    }
  }

  const gemWeights = snapshot.skillCatalog?.miningGemWeights ?? [];
  const avgGemSellGp =
    gemWeights.length > 0
      ? gemWeights.reduce((s, w) => s + (w.weight / Math.max(1, w.totalWeight)) * (snapshot.items[w.itemId]?.sellsForGp ?? 350), 0)
      : 353.75;

  const index: DoublingEconomyIndex = {
    consumedItemIds,
    consumersByItem,
    thievingByNpcName,
    thievingCurrencyByActionId,
    surplusActionMeta,
    miningNoGemsActionIds,
    avgGemSellGp,
  };
  DOUBLING_ECONOMY_CACHE.set(snapshot, index);
  return index;
}

function skillDoublingMult(
  snapshot: CompletionSnapshot,
  mods: SimModifiers,
  skillId: string
): number {
  const base = snapshot.skills[skillId]?.doublingPct ?? 0;
  return effectiveDoublingMultiplier(
    base + mods.globalDoublingPct + (mods.skillDoublingBonusPct[skillId] ?? 0)
  );
}

function computePassiveDoublingCredits(params: {
  snapshot: CompletionSnapshot;
  mods: SimModifiers;
  sim: SimulateAllResult;
  unitHours: Map<string, number>;
  skillHoursMap: Record<string, number>;
}): {
  passiveGpEarned: number;
  thievSupplySavedHours: number;
} {
  const { snapshot, mods, sim, unitHours, skillHoursMap } = params;
  const idx = getDoublingEconomyIndex(snapshot);

  let passiveGpEarned = 0;
  let thievSupplySavedHours = 0;

  let totalGatherRemaining = 0;
  for (const res of sim.results.values()) {
    if (res.residualGatherHours > 0.05) totalGatherRemaining += res.residualGatherHours;
  }

  // 1. Passive Thieving item loot GP + supply drops while training remaining NPCs.
  const thievRes = sim.results.get("melvorD:Thieving");
  if (thievRes && thievRes.plan.steps.length > 0) {
    const thievDbl = skillDoublingMult(snapshot, mods, "melvorD:Thieving");
    const gainPct = snapshot.globalModifiers.currencyGainPct + mods.currencyGainPct + mods.thievingGpGainPct;
    const activeGatheringSkills = new Set<string>();
    for (const [sid, res] of sim.results) {
      if (res.residualGatherHours > 0.05) activeGatheringSkills.add(sid);
    }

    let rawSupplySaved = 0;
    for (const step of thievRes.plan.steps) {
      if (step.actionsCount <= 0) continue;
      // Every success while training pays pickpocketed GP, which item doubling never touches.
      const npc = idx.thievingCurrencyByActionId.get(step.actionId);
      if (npc) passiveGpEarned += step.actionsCount * thievingGpPerSuccess(npc, gainPct);
      const npcProfile = idx.thievingByNpcName.get(step.actionName);
      if (!npcProfile) continue;
      passiveGpEarned += step.actionsCount * npcProfile.lootGpPerAction * thievDbl;
      if (totalGatherRemaining > 0.05) {
        for (const sup of npcProfile.supplies) {
          const consumers = idx.consumersByItem.get(sup.itemId);
          if (!consumers || ![...consumers].some((cid) => activeGatheringSkills.has(cid))) continue;
          const unitH = Math.min(0.002, unitHours.get(sup.itemId) ?? 0);
          rawSupplySaved += step.actionsCount * sup.expectedPerAction * thievDbl * unitH;
        }
      }
    }
    thievSupplySavedHours = Math.min(totalGatherRemaining * 0.35, rawSupplySaved);
  }

  // 2. Surplus sellable mastery items (net GP: outputs minus inputs) toward Cape/Shop GP.
  for (const [skillId, res] of sim.results) {
    if (skillId === "melvorD:Farming" || res.plan.steps.length === 0) continue;
    const sk = snapshot.skills[skillId];
    const dbl = skillDoublingMult(snapshot, mods, skillId);
    const addProd = (mods.skillAdditionalProductPct[skillId] ?? 0) / 100;
    const pres = sk
      ? effectivePreservationRatio(
          sk.preservationPct + mods.globalPreservationPct + (mods.skillPreservationBonusPct[skillId] ?? 0),
          sk.preservationCapPct - BASE_PRESERVATION_CAP_PCT,
          false
        )
      : 0;
    for (const step of res.plan.steps) {
      if (step.actionsCount <= 0) continue;
      const meta = idx.surplusActionMeta.get(step.actionId);
      if (!meta) continue;
      const netGpPerAct = Math.max(
        0,
        meta.productSellGp * (meta.productQty * dbl + addProd) - meta.inputsSellGp * (1 - pres)
      );
      passiveGpEarned += step.actionsCount * netGpPerAct;
    }
  }

  // 2b. Agility laps, Mining gems, and Firemaking diamonds from Astrology slots.
  // Laps of the built course pay GP while Agility trains; nothing is assumed for an unbuilt course.
  const agilityHours = skillHoursMap["melvorD:Agility"] ?? 0;
  if (agilityHours > 0) {
    passiveGpEarned += agilityHours * agilityCourseRate(snapshot, mods, { kind: "built" });
  }
  if (mods.miningGemChanceBonusPct > 0) {
    const mineRes = sim.results.get("melvorD:Mining");
    let extraGems = 0;
    for (const step of mineRes?.plan.steps ?? []) {
      if (idx.miningNoGemsActionIds.has(step.actionId) || step.actionsCount <= 0) continue;
      extraGems += step.actionsCount * (mods.miningGemChanceBonusPct / 100);
    }
    passiveGpEarned += extraGems * idx.avgGemSellGp;
    if (totalGatherRemaining > 0.05) {
      const gw = snapshot.skillCatalog?.miningGemWeights ?? [];
      const avgGemUnitH =
        gw.length > 0
          ? gw.reduce((s, w) => s + (w.weight / Math.max(1, w.totalWeight)) * (unitHours.get(w.itemId) ?? 0.0001), 0)
          : 0.0001;
      thievSupplySavedHours += Math.min(totalGatherRemaining * 0.05, extraGems * avgGemUnitH);
    }
  }
  if (mods.firemakingDiamondChancePct > 0) {
    const fmRes = sim.results.get("melvorD:Firemaking");
    let extraDiamonds = 0;
    for (const step of fmRes?.plan.steps ?? []) {
      if (step.actionsCount > 0) extraDiamonds += step.actionsCount * (mods.firemakingDiamondChancePct / 100);
    }
    const diamondGp = snapshot.items["melvorD:Diamond"]?.sellsForGp ?? 750;
    passiveGpEarned += extraDiamonds * diamondGp;
    if (totalGatherRemaining > 0.05) {
      const diamondUnitH = unitHours.get("melvorD:Diamond") ?? 0.00015;
      thievSupplySavedHours += Math.min(totalGatherRemaining * 0.05, extraDiamonds * diamondUnitH);
    }
  }
  if (mods.miningBonusCoal > 0) {
    const mineRes = sim.results.get("melvorD:Mining");
    let extraCoal = 0;
    for (const step of mineRes?.plan.steps ?? []) {
      if (idx.miningNoGemsActionIds.has(step.actionId) || step.actionsCount <= 0) continue;
      extraCoal += step.actionsCount * mods.miningBonusCoal;
    }
    if (totalGatherRemaining > 0.05) {
      thievSupplySavedHours += Math.min(
        totalGatherRemaining * 0.2,
        extraCoal * (unitHours.get("melvorD:Coal_Ore") ?? 0.0005)
      );
    } else {
      const coalGp = snapshot.items["melvorD:Coal_Ore"]?.sellsForGp ?? 20;
      passiveGpEarned += extraCoal * coalGp;
    }
  }

  // Combat food, runes, and prayer upkeep are modeled directly in combatSim.upkeepHours;
  // potion and summoning synergy prep are modeled in their dedicated unlock candidates.

  return {
    passiveGpEarned,
    thievSupplySavedHours,
  };
}

export function evaluateRemainingCompletion(
  snapshot: CompletionSnapshot,
  config: EstimatorConfig,
  mods: SimModifiers,
  reuse?: EvalReuseContext,
  deltaMods?: SimModifiers
): CoreEstimateResult {
  const diff = deltaMods ?? mods;
  let nonCombatSkillActiveHours = 0;
  let maxWallHours = 0;
  const skillHoursMap: Record<string, number> = {};
  const baselineSkillBySkill: Record<string, number> = {};
  const baselineWallBySkill: Record<string, number> = {};
  const excl = mods.excludedSkillLevelingIds;

  const diffTouchesSkillLeveling = (skillId: string): boolean =>
    diff.globalSkillXpPct !== 0 ||
    diff.nonCombatSkillXpPct !== 0 ||
    diff.globalIntervalPct !== 0 ||
    (diff.skillXpBonusPct[skillId] ?? 0) !== 0 ||
    (diff.skillIntervalBonusPct[skillId] ?? 0) !== 0 ||
    (diff.skillFlatIntervalMs[skillId] ?? 0) !== 0 ||
    (skillId === "melvorD:Woodcutting" && diff.multiTreeBonus !== 0) ||
    (skillId === "melvorD:Farming" &&
      (diff.farmingYieldBonusPct !== 0 ||
        diff.globalDoublingPct !== 0 ||
        (diff.skillDoublingBonusPct[skillId] ?? 0) !== 0)) ||
    (skillId === "melvorD:Cooking" && (diff.successfulCookChancePct ?? 0) !== 0) ||
    (skillId === "melvorD:Fishing" && diff.fishingSpecialBonusPct !== 0) ||
    (skillId === "melvorD:Mining" &&
      ((diff.miningNodeRespawnIntervalPct ?? 0) !== 0 ||
        (diff.flatMiningNodeHp ?? 0) !== 0 ||
        Object.keys(diff.noMiningNodeDamageBonusByCategory).length > 0)) ||
    (skillId === "melvorD:Thieving" &&
      (diff.thievingStealthBonus !== 0 || (diff.thievingStunIntervalPct ?? 0) !== 0));

  for (const skill of Object.values(snapshot.skills)) {
    if (skill.isCombat) continue;
    const isExcluded = excl === "all" || (excl instanceof Set && excl.has(skill.id));
    if (
      reuse &&
      (isExcluded || !diffTouchesSkillLeveling(skill.id)) &&
      reuse.baselineSkillBySkill[skill.id] !== undefined
    ) {
      const actH = reuse.baselineSkillBySkill[skill.id]!;
      const wallH = reuse.baselineWallBySkill[skill.id] ?? 0;
      nonCombatSkillActiveHours += actH;
      maxWallHours = Math.max(maxWallHours, wallH);
      skillHoursMap[skill.id] = actH;
      baselineSkillBySkill[skill.id] = actH;
      baselineWallBySkill[skill.id] = wallH;
      continue;
    }
    const res = estimateSingleNonCombatSkillHours(
      snapshot,
      skill,
      mods,
      BASE_GAME_SKILL_CAP,
      config.dailyUptimeHours
    );
    nonCombatSkillActiveHours += res.activeHours;
    maxWallHours = Math.max(maxWallHours, res.wallHours);
    skillHoursMap[skill.id] = (skillHoursMap[skill.id] ?? 0) + res.activeHours;
    baselineSkillBySkill[skill.id] = res.activeHours;
    baselineWallBySkill[skill.id] = res.wallHours;
  }

  const combatExcluded =
    excl === "all" ||
    (excl instanceof Set && [...excl].some((id) => Boolean(snapshot.skills[id]?.isCombat)));
  const affectsCombat =
    diff.combatDpsBoostPct !== 0 ||
    diff.flatAttackIntervalMs !== 0 ||
    (diff.attackIntervalPct ?? 0) !== 0 ||
    (diff.damageReductionPct ?? 0) !== 0 ||
    (diff.monsterRespawnMs ?? 0) !== 0 ||
    (diff.slayerAreaNegationFlat ?? 0) !== 0 ||
    (diff.damageDealtToSlayerTasksPct ?? 0) !== 0 ||
    Boolean(diff.diamondLuckActive) ||
    diff.autoEatBonusPct !== 0 ||
    diff.hasSlayerBypass ||
    diff.combatAccuracyPct !== 0 ||
    diff.combatMinHitFromMaxPct !== 0 ||
    diff.meleeAccuracyPct !== 0 ||
    diff.meleeMaxHitPct !== 0 ||
    diff.rangedAccuracyPct !== 0 ||
    diff.rangedMaxHitPct !== 0 ||
    diff.magicAccuracyPct !== 0 ||
    diff.magicMaxHitPct !== 0 ||
    diff.slayerAreaDamagePct !== 0 ||
    diff.combatReflectPct !== 0 ||
    (diff.flatMeleeStrengthBonus ?? 0) !== 0 ||
    (diff.flatRangedStrengthBonus ?? 0) !== 0 ||
    (diff.flatMagicDamageBonus ?? 0) !== 0 ||
    (diff.lifestealPct ?? 0) !== 0 ||
    Object.keys(diff.flatHiddenSkillLevel ?? {}).length > 0;
  const affectsCombatUpkeepOrXp =
    diff.slayerCoinGainPct !== 0 ||
    diff.prayerPointPreservationPct !== 0 ||
    (diff.flatPrayerCost ?? 0) !== 0 ||
    (diff.prayerPointCostPct ?? 0) !== 0 ||
    (diff.runePreservationPct ?? 0) !== 0 ||
    (diff.ammoPreservationPct ?? 0) !== 0 ||
    diff.elementalRuneChancePct !== 0 ||
    (diff.successfulCookChancePct ?? 0) !== 0 ||
    (diff.perfectCookChancePct ?? 0) !== 0 ||
    diff.magicDoubleRuneProvision ||
    diff.foodSavingPct !== 0 ||
    diff.globalDoublingPct !== 0 ||
    (diff.skillDoublingBonusPct["melvorD:Cooking"] ?? 0) !== 0 ||
    (diff.skillDoublingBonusPct["melvorD:Runecrafting"] ?? 0) !== 0 ||
    (diff.skillFlatAdditionalPrimaryQty["melvorD:Runecrafting"] ?? 0) !== 0 ||
    (!combatExcluded &&
      (diff.globalSkillXpPct !== 0 ||
        Object.keys(diff.skillXpBonusPct).some((id) => Boolean(snapshot.skills[id]?.isCombat))));

  let totalMasteryActive = 0;
  const masteryRemainingBySkill: Record<string, number> = {};
  const levelingHoursBySkill: Record<string, number> = {};
  for (const skill of Object.values(snapshot.skills)) {
    levelingHoursBySkill[skill.id] = skill.isCombat ? 0 : (skillHoursMap[skill.id] ?? 0);
  }
  const touchesUnitHours =
    diff.globalDoublingPct !== 0 ||
    diff.globalPreservationPct !== 0 ||
    diff.globalIntervalPct !== 0 ||
    diff.smithingCoalCostPct !== 0 ||
    Object.keys(diff.skillIntervalBonusPct).length > 0 ||
    Object.keys(diff.skillFlatIntervalMs).length > 0 ||
    Object.keys(diff.skillDoublingBonusPct).length > 0 ||
    Object.keys(diff.skillPreservationBonusPct).length > 0 ||
    Object.keys(diff.skillDoubleItemsFlag).length > 0 ||
    Object.keys(diff.skillAdditionalProductPct).length > 0 ||
    Object.keys(diff.skillFlatBasePrimaryQty).length > 0 ||
    Object.keys(diff.skillFlatAdditionalPrimaryQty).length > 0 ||
    Object.keys(diff.noMiningNodeDamageBonusByCategory).length > 0 ||
    diff.farmingYieldBonusPct !== 0 ||
    diff.currencyGainPct !== 0 ||
    (diff.townshipBuildingCostPct ?? 0) !== 0 ||
    diff.thievingGpGainPct !== 0 ||
    diff.agilityGpGainPct !== 0 ||
    (diff.miningNodeRespawnIntervalPct ?? 0) !== 0 ||
    (diff.flatMiningNodeHp ?? 0) !== 0 ||
    (diff.thievingStunIntervalPct ?? 0) !== 0 ||
    (diff.unlockedSynergyKeys?.size ?? 0) > 0;
  const gpRateForUnits =
    reuse && !touchesUnitHours
      ? reuse.gpPerHour
      : estimateDynamicGpEconomy({ snapshot, mods, progressionMode: "milestone" }).activeGpPerHour;
  const unitHours =
    reuse && !touchesUnitHours ? reuse.unitHours : computeItemUnitHours(snapshot, mods, gpRateForUnits);
  const allocation = reuse?.allocation ?? buildBankAllocations(snapshot, mods, unitHours, "longTerm");
  const sim = simulateAllMastery({
    snapshot,
    mods,
    unitHours,
    allocation,
    levelingHoursBySkill,
    dailyUptimeHours: config.dailyUptimeHours,
    reuse: reuse?.sim,
    affected: reuse ? affectedMasterySkills(diff, snapshot) : undefined,
  });
  const masteryPlans: SkillMasteryPlan[] = [];
  for (const [skillId, res] of sim.results) {
    const resHours = res.residualActiveHours + res.residualGatherHours;
    totalMasteryActive += resHours;
    maxWallHours = Math.max(maxWallHours, res.residualWallHours);
    masteryRemainingBySkill[skillId] = resHours;
    skillHoursMap[skillId] = (skillHoursMap[skillId] ?? 0) + resHours;
    if (res.plan.remainingActionsCount > 0) masteryPlans.push(res.plan);
  }
  masteryPlans.sort(
    (a, b) =>
      b.totalActiveHours + b.totalGatherHours + b.totalWallHours -
      (a.totalActiveHours + a.totalGatherHours + a.totalWallHours)
  );

  const affectsItems =
    affectsCombat ||
    diff.globalDoublingPct !== 0 ||
    diff.offItemChancePct !== 0 ||
    (diff.combatLootDoublingPct ?? 0) !== 0 ||
    (diff.thievingAreaUniquePct ?? 0) !== 0 ||
    (diff.thievingStunIntervalPct ?? 0) !== 0 ||
    (diff.unlockedSynergyKeys?.size ?? 0) > 0 ||
    diff.thievingStealthBonus !== 0 ||
    diff.fishingSpecialBonusPct !== 0 ||
    diff.currencyGainPct !== 0 ||
    (diff.townshipBuildingCostPct ?? 0) !== 0 ||
    diff.slayerCoinGainPct !== 0 ||
    diff.agilityGpGainPct !== 0 ||
    diff.miningGemChanceBonusPct !== 0 ||
    diff.firemakingDiamondChancePct !== 0 ||
    diff.thievingGpGainPct !== 0 ||
    diff.miningBonusCoal !== 0 ||
    diff.smithingCoalCostPct !== 0 ||
    diff.magicDoubleRuneProvision ||
    Object.keys(diff.skillAdditionalProductPct).length > 0 ||
    Object.keys(diff.skillFlatBasePrimaryQty).length > 0 ||
    Object.keys(diff.skillFlatAdditionalPrimaryQty).length > 0 ||
    Object.keys(diff.skillDoublingBonusPct).length > 0 ||
    Object.keys(diff.skillDoubleItemsFlag).length > 0 ||
    !reuse ||
    Object.keys(masteryRemainingBySkill).some(
      (id) => (masteryRemainingBySkill[id]! > 1.5) !== ((reuse.masteryRemainingBySkill[id] ?? 0) > 1.5)
    );

  const credits = computePassiveDoublingCredits({ snapshot, mods, sim, unitHours, skillHoursMap });
  const monsterLog = reuse && !affectsCombat
    ? reuse.monsterLog
    : remainingMonsterFights(snapshot, mods, config.allowManualBossClears);
  const slayerRates = reuse && !affectsCombat && diff.slayerCoinGainPct === 0
    ? reuse.slayerRates
    : estimateSlayerCoinsPerHour(snapshot, mods, snapshot.skills["melvorD:Slayer"]?.level ?? 1);

  let monstersHours: number;
  let preliminaryItemsRng: RngRangeHours;
  let gpPerHour: number;
  let gpEconomy: GpEconomySummary;
  let scEconomy: ScEconomySummary;
  let combatPetsRng: RngRangeHours;
  let combatGrindCredit: CombatGrindCredit;
  let slayerTaskKills: Record<string, number>;
  let combatSim: CombatCompletionSimulation;
  let preliminaryPassiveGp: number;
  let dungeonClearsCredited: Record<string, number>;
  let slayerAreaKillsCredited: Record<string, number>;
  let combatPetRows: PetRow[];

  if (reuse && !affectsCombat && !affectsItems && !affectsCombatUpkeepOrXp) {
    monstersHours = reuse.monstersHours;
    preliminaryItemsRng = reuse.preliminaryItemsRng;
    preliminaryPassiveGp = reuse.preliminaryPassiveGp;
    gpPerHour = reuse.gpPerHour;
    gpEconomy = reuse.gpEconomy;
    scEconomy = reuse.scEconomy;
    combatPetsRng = reuse.combatPetsRng;
    combatGrindCredit = reuse.combatGrindCredit;
    slayerTaskKills = reuse.slayerTaskKills;
    combatSim = reuse.combatSim;
    dungeonClearsCredited = reuse.dungeonClearsCredited;
    slayerAreaKillsCredited = reuse.slayerAreaKillsCredited;
    combatPetRows = reuse.combatPetRows;
  } else {
    preliminaryPassiveGp = credits.passiveGpEarned;
    const itemsRes = estimateItemsAndEconomy({
      snapshot,
      mods,
      allowManualBossClears: config.allowManualBossClears,
      masteryRemainingBySkill,
      passiveGpEarned: preliminaryPassiveGp,
      slayerCoinsPerHour: slayerRates.slayerCoinsPerHour,
      slayerFightsPerHour: slayerRates.fightsPerHour,
      remainingMonstersHours: monsterLog.hours,
    });
    preliminaryItemsRng = itemsRes.itemsRng;
    gpPerHour = itemsRes.gpEconomy.activeGpPerHour;
    gpEconomy = itemsRes.gpEconomy;
    scEconomy = itemsRes.scEconomy;
    dungeonClearsCredited = itemsRes.dungeonClearsCredited;
    slayerAreaKillsCredited = itemsRes.slayerAreaKillsCredited;
    // This evaluation owns the fresh item tally. The pet cache replays just the additional
    // fights, even when only item sources changed and combat rates stayed the same.
    combatGrindCredit = itemsRes.grindCredit;
    slayerTaskKills = itemsRes.slayerTaskKills;
    const combatPets = simulateCombatPets({
      snapshot,
      mods,
      allowManualBossClears: config.allowManualBossClears,
      dungeonClearsCredited,
      slayerAreaKillsCredited,
      strongholdClearsCredited: itemsRes.strongholdClearsCredited,
      strongholdPrerequisiteClearsCredited: itemsRes.strongholdPrerequisiteClearsCredited,
      monsterKillsCredited: itemsRes.grindCredit.killsByMonster,
      grindCredit: combatGrindCredit,
    });
    combatPetsRng = combatPets;
    combatPetRows = combatPets.rows;
    ({ monstersHours, combatSim } = planCombatWithMonsterLog(
      snapshot, mods, monsterLog, combatGrindCredit, dungeonClearsCredited, combatPets.dungeonPetClears
    ));
  }

  // Excluded combat skills drop their own residual leveling from the patched total: reaching them is already
  // priced into the unlock's acquisition hours. `all` keeps the untouched baseline (no leveling speedup at all).
  let combatSkillHours = combatSim.combatSkillsHours;
  if (combatExcluded) {
    if (excl === "all") {
      combatSkillHours = reuse?.baselineCombatSkillHours ?? combatSim.combatSkillsHours;
    } else if (excl instanceof Set) {
      let excludedResidual = 0;
      for (const id of excl) {
        if (snapshot.skills[id]?.isCombat) excludedResidual += combatSim.bySkillHours[id] ?? 0;
      }
      combatSkillHours = Math.max(0, combatSkillHours - excludedResidual);
    }
  }
  const totalSkillActive = nonCombatSkillActiveHours + combatSkillHours;

  // Populate combat skill hours (Lv 1->99 training + dungeon/monster/item/pet combat grinds)
  // so all 8 Combat Skill Pets and all 10 Combat Summoning Marks receive real overlap.
  const fullSkillHoursMap: Record<string, number> = { ...skillHoursMap };
  const extraCombatGrindHours = monstersHours + combatPetsRng.expectedHours;
  const totalCombatAllHours = combatSkillHours + extraCombatGrindHours;
  for (const [sid, hrs] of Object.entries(combatSim.bySkillHours)) {
    fullSkillHoursMap[sid] = (fullSkillHoursMap[sid] ?? 0) + hrs;
  }
  if (extraCombatGrindHours > 0) {
    // Dungeon/stronghold/monster combat grinds roll Hitpoints, Prayer, and the combat style skills.
    fullSkillHoursMap["melvorD:Hitpoints"] = (fullSkillHoursMap["melvorD:Hitpoints"] ?? 0) + totalCombatAllHours;
    fullSkillHoursMap["melvorD:Prayer"] = (fullSkillHoursMap["melvorD:Prayer"] ?? 0) + totalCombatAllHours * 0.75;
    fullSkillHoursMap["melvorD:Attack"] = (fullSkillHoursMap["melvorD:Attack"] ?? 0) + extraCombatGrindHours * 0.12;
    fullSkillHoursMap["melvorD:Strength"] = (fullSkillHoursMap["melvorD:Strength"] ?? 0) + extraCombatGrindHours * 0.18;
    fullSkillHoursMap["melvorD:Defence"] = (fullSkillHoursMap["melvorD:Defence"] ?? 0) + extraCombatGrindHours * 0.1;
    fullSkillHoursMap["melvorD:Ranged"] = (fullSkillHoursMap["melvorD:Ranged"] ?? 0) + extraCombatGrindHours * 0.3;
    fullSkillHoursMap["melvorD:Magic"] = (fullSkillHoursMap["melvorD:Magic"] ?? 0) + extraCombatGrindHours * 0.3;
  } else if (combatSkillHours > 0) {
    fullSkillHoursMap["melvorD:Hitpoints"] = Math.max(
      fullSkillHoursMap["melvorD:Hitpoints"] ?? 0,
      combatSkillHours
    );
    fullSkillHoursMap["melvorD:Prayer"] = Math.max(
      fullSkillHoursMap["melvorD:Prayer"] ?? 0,
      combatSkillHours * 0.75
    );
  }
  // Price the current kills once. A reused mastery plan can also produce less passive GP.
  const extraPct = mods.currencyGainPct + mods.combatGpGainPct;
  const passiveGpEarned = credits.passiveGpEarned +
    monsterCoinGp({
      snapshot, extraPct,
      kills: combatGrindCredit.killsByMonster,
      fights: combatGrindCredit.fights,
      onTask: slayerTaskKills,
    }) +
    monsterCoinGp({
      snapshot, extraPct,
      kills: combatSim.killsByMonster,
      fights: combatSim.trainingFights,
      onTask: combatSim.onTaskKillsByMonster,
    });
  const finalGpEconomy = passiveGpEarned === preliminaryPassiveGp
    ? gpEconomy
    : estimateDynamicGpEconomy({
        snapshot,
        mods,
        totalGpNeeded: gpEconomy.totalGpNeeded,
        passiveGpEarned,
        estimatedActiveRunHours: gpEconomy.estimatedActiveRunHours,
        progressionMode: "milestone",
      });
  const farmDelta = finalGpEconomy.activeGpFarmHours - gpEconomy.activeGpFarmHours;
  const itemsRng = farmDelta === 0 ? preliminaryItemsRng : {
    expectedHours: preliminaryItemsRng.expectedHours + farmDelta,
    p50Hours: preliminaryItemsRng.p50Hours + farmDelta,
    p90Hours: preliminaryItemsRng.p90Hours + farmDelta,
  };
  totalMasteryActive =
    Math.max(0, totalMasteryActive - credits.thievSupplySavedHours) + combatSim.upkeepHours;

  const nonCombatPets = simulateNonCombatPets({
    snapshot,
    mods,
    skillTotalHoursBySkill: fullSkillHoursMap,
    totalActiveRunHours:
      totalSkillActive +
      totalMasteryActive +
      itemsRng.expectedHours +
      monstersHours +
      combatPetsRng.expectedHours,
  });
  const petRows: PetRow[] = [...combatPetRows, ...nonCombatPets.rows];
  const petsRes = {
    activeRng: sumRngHours([combatPetsRng, nonCombatPets.activeRng]),
    wallHours: nonCombatPets.wallHours,
  };
  maxWallHours = Math.max(maxWallHours, petsRes.wallHours);

  const uptimeScale = 24 / Math.max(1, Math.min(24, config.dailyUptimeHours));
  const scaledActive =
    (totalSkillActive +
      totalMasteryActive +
      itemsRng.expectedHours +
      monstersHours +
      petsRes.activeRng.expectedHours) *
    uptimeScale;
  const scaledWall = maxWallHours;
  const totalExpectedHours = Math.max(scaledActive, scaledWall);

  const combinedRng = sumRngHours([itemsRng, petsRes.activeRng]);
  const deterministicBase =
    (totalSkillActive + totalMasteryActive + monstersHours) * uptimeScale;

  const categories: CategoryEstimate[] = [
    {
      key: "skills",
      label: "Skills (Lv 99)",
      current: snapshot.currentProgress.skillLevelsCurrent,
      maximum: snapshot.currentProgress.skillLevelsMax,
      remainingActiveHours: totalSkillActive * uptimeScale,
      remainingWallHours: 0,
    },
    {
      key: "mastery",
      label: "Mastery (All 99)",
      current: snapshot.currentProgress.masteryCurrent,
      maximum: snapshot.currentProgress.masteryMax,
      remainingActiveHours: totalMasteryActive * uptimeScale,
      remainingWallHours: 0,
    },
    {
      key: "items",
      label: "Items",
      current: snapshot.currentProgress.itemsCurrent,
      maximum: snapshot.currentProgress.itemsMax,
      remainingActiveHours: itemsRng.expectedHours * uptimeScale,
      remainingWallHours: 0,
    },
    {
      key: "monsters",
      label: "Monsters",
      current: snapshot.currentProgress.monstersCurrent,
      maximum: snapshot.currentProgress.monstersMax,
      remainingActiveHours: monstersHours * uptimeScale,
      remainingWallHours: 0,
    },
    {
      key: "pets",
      label: "Pets",
      current: snapshot.currentProgress.petsCurrent,
      maximum: snapshot.currentProgress.petsMax,
      remainingActiveHours: petsRes.activeRng.expectedHours * uptimeScale,
      remainingWallHours: petsRes.wallHours,
    },
  ];

  return {
    reuseContext: {
      mods,
      sim,
      unitHours,
      allocation,
      preliminaryItemsRng,
      preliminaryPassiveGp,
      monsterLog,
      slayerRates,
      gpPerHour,
      gpEconomy,
      finalGpEconomy,
      scEconomy,
      monstersHours,
      combatPetsRng,
      combatSim,
      combatGrindCredit,
      slayerTaskKills,
      dungeonClearsCredited,
      slayerAreaKillsCredited,
      combatPetRows,
      petRows,
      masteryRemainingBySkill,
      baselineSkillBySkill,
      baselineWallBySkill,
      baselineCombatSkillHours: combatSkillHours,
    },
    masteryPlans,
    categories,
    totalActiveHours: scaledActive,
    totalWallHours: scaledWall,
    totalExpectedHours,
    rngRange: {
      expectedHours: totalExpectedHours,
      p50Hours: Math.max(scaledWall, deterministicBase + combinedRng.p50Hours * uptimeScale),
      p90Hours: Math.max(scaledWall, deterministicBase + combinedRng.p90Hours * uptimeScale),
    },
  };
}

function serializeSimModifiers(mods: SimModifiers): string {
  const parts: string[] = [];
  for (const key of Object.keys(mods).sort()) {
    const val = (mods as unknown as Record<string, unknown>)[key];
    if (val === undefined || val === 0 || val === false) continue;
    if (val instanceof Set) {
      if (val.size === 0) continue;
      parts.push(`${key}=[${[...val].sort().join(",")}]`);
    } else if (typeof val === "object" && val !== null) {
      const entries = Object.entries(val as Record<string, unknown>)
        .filter(([, v]) => v !== undefined && v !== 0 && v !== false)
        .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
      if (entries.length === 0) continue;
      parts.push(`${key}={${entries.map(([k, v]) => `${k}:${String(v)}`).join(",")}}`);
    } else {
      parts.push(`${key}=${String(val)}`);
    }
  }
  return parts.join(";");
}

export interface CompletionProjectionJob {
  /** Completion baseline before unlock scoring or current-save advice. */
  initialPlan: CompletionEstimatePlan;
  /** Advances unlock scoring within `budgetMs`; returns `true` when finished. */
  stepBatch: (budgetMs?: number) => boolean;
  /** Current scored results without advancing or draining the evaluator. */
  snapshot: () => CompletionEstimatePlan;
  /** Whether the evaluator stopped at its own fidelity limit. */
  readonly searchStopped: boolean;
  /** Finalizes completion projections and unlock recommendations with `advicePending: true`. */
  finalize: () => CompletionEstimatePlan;
}

/** Full completion plan job: projection/unlocks followed by incremental current-save advice. */
export interface CompletionPlanJob extends CompletionProjectionJob {
  /** One skill's deep routes, searched from the completed plan's shared caches. */
  deepSearch(skillId: string, options?: Pick<SkillcapeAdviceOptions, "now">): SkillcapeDeepSearchJob;
}

type PlanPhase = (budgetMs: number) => boolean;
/** Assemble the same current-save advice fields for full and bounded planners. */
function withCurrentAdvice(
  plan: CompletionEstimatePlan,
  gpResult?: CurrentGpResult,
  petFarms?: PetFarmAdvice,
): CompletionEstimatePlan {
  const active = gpResult?.comparison.active;
  return {
    ...plan,
    ...(gpResult ? { gpComparison: gpResult.comparison } : {}),
    ...(petFarms ? { petFarms } : {}),
    ...(plan.economySummary && active && {
      economySummary: {
        ...plan.economySummary,
        currentGpMethod: { name: active.name, gpPerHour: active.gpPerHour, setup: active.setup },
      },
    }),
  };
}


/** Compose the projection/unlock job with incremental current-save advice. */
function createPlanAdviceJob(
  snapshot: CompletionSnapshot,
  config: EstimatorConfig,
  projection: CompletionProjectionJob,
): CompletionPlanJob {
  let session: SkillcapeAdviceSession | undefined;
  function* phases(): Generator<PlanPhase, CompletionEstimatePlan> {
    yield (budgetMs) => projection.stepBatch(budgetMs);
    const projected = projection.finalize();

    const methodsJob = createCurrentMethodsJob(snapshot, config);
    yield (budgetMs) => methodsJob.stepBatch(budgetMs);
    const { methods } = methodsJob;

    const gpJob = createGpComparisonJob(snapshot, methods, config);
    const gpBudget = createSearchBudget(config.searchBudgetMs);
    yield (budgetMs) => stepWithinBudget(gpJob, gpBudget, budgetMs) !== "running";
    const gpResult = gpJob.finalize();

    const petJob = createPetFarmJob(snapshot, methods, config);
    const petsBudget = createSearchBudget(config.searchBudgetMs);
    yield (budgetMs) => stepWithinBudget(petJob, petsBudget, budgetMs) !== "running";

    session = createSkillcapeAdviceSession(snapshot, methods, config, gpResult);
    const capeJob = session.summary();
    yield (budgetMs) => capeJob.stepBatch(budgetMs);
    const cape = capeJob.finalize();
    const petFarms = petJob.finalize();

    return {
      ...withCurrentAdvice(projected, gpResult, petFarms),
      computedAt: Math.max(Date.now(), projected.computedAt + 1),
      unlocksPending: false,
      advicePending: false,
      searchTimings: {
        gp: { ms: gpBudget.spentMs, stopped: Boolean(gpResult.comparison.searchStopped) },
        pets: { ms: petsBudget.spentMs, stopped: Boolean(petFarms.searchStopped) },
        routes: cape.timings!.routes,
        max: cape.timings!.max,
      },
      skillcapes: cape,
    };
  }

  const work = phases();
  let phase: PlanPhase | undefined;
  let finalPlan: CompletionEstimatePlan | undefined;

  function stepBatch(budgetMs = 12): boolean {
    if (finalPlan) return true;
    const deadline = performance.now() + Math.max(0, budgetMs);
    do {
      if (!phase) {
        const next = work.next();
        if (next.done) {
          finalPlan = next.value;
          return true;
        }
        phase = next.value;
      }
      if (!phase(Math.max(0, deadline - performance.now()))) return false;
      phase = undefined;
    } while (performance.now() < deadline);
    return false;
  }

  return {
    initialPlan: projection.initialPlan,
    stepBatch,
    snapshot: projection.snapshot,
    get searchStopped() { return projection.searchStopped; },
    finalize() {
      if (!finalPlan) stepBatch(Infinity);
      return finalPlan!;
    },
    deepSearch(skillId, options) {
      if (!finalPlan || !session) throw new Error("Deep search is available after the estimate completes.");
      return session.deepSearch(skillId, options);
    },
  };
}

/** Build completion projections and unlock recommendations before current-save advice. */
export function createCompletionProjectionJob(
  snapshot: CompletionSnapshot,
  config: EstimatorConfig
): CompletionProjectionJob {
  const progressPercent = snapshot.currentProgress.totalPercent;
  const isComplete = progressPercent >= 100;

  if (isComplete) {
    const completePlan: CompletionEstimatePlan = {
      computedAt: Date.now(),
      gamemodeName: snapshot.gamemodeName,
      isSupportedMode: snapshot.isSupportedMode,
      unsupportedReason: snapshot.unsupportedReason,
      progressPercent: 100,
      isComplete: true,
      unlocksPending: false,
      advicePending: true,
      totalExpectedHours: 0,
      totalActiveHours: 0,
      totalConcurrentWallHours: 0,
      rngRange: { expectedHours: 0, p50Hours: 0, p90Hours: 0 },
      categories: [
        { key: "skills", label: "Skills (Lv 99)", current: snapshot.currentProgress.skillLevelsCurrent, maximum: snapshot.currentProgress.skillLevelsMax, remainingActiveHours: 0, remainingWallHours: 0 },
        { key: "mastery", label: "Mastery (All 99)", current: snapshot.currentProgress.masteryCurrent, maximum: snapshot.currentProgress.masteryMax, remainingActiveHours: 0, remainingWallHours: 0 },
        { key: "items", label: "Items", current: snapshot.currentProgress.itemsCurrent, maximum: snapshot.currentProgress.itemsMax, remainingActiveHours: 0, remainingWallHours: 0 },
        { key: "monsters", label: "Monsters", current: snapshot.currentProgress.monstersCurrent, maximum: snapshot.currentProgress.monstersMax, remainingActiveHours: 0, remainingWallHours: 0 },
        { key: "pets", label: "Pets", current: snapshot.currentProgress.petsCurrent, maximum: snapshot.currentProgress.petsMax, remainingActiveHours: 0, remainingWallHours: 0 },
      ],
      bestLongTermUnlock: null,
      bestRoiUnlock: null,
      runnerUpUnlocks: [],
      skillMasteryPlans: [],
      assumptionsNote:
        snapshot.gp >= 200_000_000
          ? "Base Game 100% complete — ready to buy Cape of Completion in the Shop."
          : "Base Game 100% complete — save 200M GP to buy Cape of Completion in the Shop.",
    };
    return {
      initialPlan: completePlan,
      stepBatch: () => true,
      snapshot: () => completePlan,
      searchStopped: false,
      finalize: () => completePlan,
    };
  }

  const runStartMs = typeof performance !== "undefined" ? performance.now() : Date.now();
  const baseline = evaluateRemainingCompletion(snapshot, config, emptySimModifiers());
  const baselineMs = Math.max(
    0.5,
    (typeof performance !== "undefined" ? performance.now() : Date.now()) - runStartMs
  );
  const fidelityMode = config.simulationFidelity ?? "auto";
  const initialFidelityTier: "full" | "balanced" | "fast" =
    fidelityMode === "full"
      ? "full"
      : fidelityMode === "fast"
        ? "fast"
        : baselineMs < 140
          ? "full"
          : baselineMs < 280
            ? "balanced"
            : "fast";
  const softBudgetMs = fidelityMode === "full" ? Number.POSITIVE_INFINITY : fidelityMode === "fast" ? 250 : 800;
  const hardCutoffMs = fidelityMode === "full" ? Number.POSITIVE_INFINITY : fidelityMode === "fast" ? 400 : 850;
  const uptimeScale = 24 / Math.max(1, Math.min(24, config.dailyUptimeHours));
  const baselineSkillTotal =
    (Object.values(baseline.reuseContext.baselineSkillBySkill).reduce((a, b) => a + b, 0) +
      baseline.reuseContext.baselineCombatSkillHours) *
    uptimeScale;

  const evalCache = new Map<string, number>();
  const evaluator = createUnlockRecommendationEvaluator({
    snapshot,
    config,
    baselineTotalExpectedHours: baseline.totalExpectedHours,
    baselineSkillActiveTotalHours: baselineSkillTotal / uptimeScale,
    baselineSkillHoursBySkill: baseline.reuseContext.baselineSkillBySkill,
    baselineCombatSkillHours: baseline.reuseContext.baselineCombatSkillHours,
    baselineMonstersHours: baseline.reuseContext.monstersHours,
    baselineMasteryPlans: new Map(baseline.masteryPlans.map((p) => [p.skillId, p])),
    baselineMasteryResidualBySkill: baseline.reuseContext.masteryRemainingBySkill,
    unitHours: baseline.reuseContext.unitHours,
    longAlloc: baseline.reuseContext.allocation,
    gpPerHour: baseline.reuseContext.gpPerHour,
    activeGpFarmHours: baseline.reuseContext.finalGpEconomy.activeGpFarmHours,
    slayerCoinsPerHour: baseline.reuseContext.scEconomy.slayerCoinsPerHour,
    roadmapOrder: config.roadmapOrder ?? "roi",
    fidelityMode,
    initialFidelityTier,
    runStartMs,
    softBudgetMs,
    hardCutoffMs,
    evaluatePatched: (mods) => {
      const key = serializeSimModifiers(mods);
      if (key.length === 0) return baseline.totalExpectedHours;
      const hit = evalCache.get(key);
      if (hit !== undefined) return hit;
      const val = evaluateRemainingCompletion(snapshot, config, mods, baseline.reuseContext).totalExpectedHours;
      evalCache.set(key, val);
      return val;
    },
    evaluatePatchedWithReuse: (mods, stepReuse, deltaMods) => {
      const key = serializeSimModifiers(mods);
      if (key.length === 0) return baseline.totalExpectedHours;
      const hit = evalCache.get(key);
      if (hit !== undefined) return hit;
      const val = evaluateRemainingCompletion(
        snapshot,
        config,
        mods,
        (stepReuse as EvalReuseContext | undefined) ?? baseline.reuseContext,
        deltaMods
      ).totalExpectedHours;
      evalCache.set(key, val);
      return val;
    },
    buildReuseContext: (mods) => evaluateRemainingCompletion(snapshot, config, mods).reuseContext,
    isCombatGatedArrival: (skillId, targetLevel) =>
      snapshot.skills[skillId]?.isCombat === true &&
      combatSkillArrival(
        baseline.reuseContext.combatSim,
        snapshot,
        skillId,
        targetLevel ?? BASE_GAME_SKILL_CAP,
        baseline.reuseContext.monstersHours + baseline.reuseContext.combatPetsRng.expectedHours
      ).duringCombat,
    estimateSkillHours: (skillId, targetLevel) => {
      const sk = snapshot.skills[skillId];
      if (!sk) return 0;
      if (sk.isCombat) {
        const creditedGrindHours =
          baseline.reuseContext.monstersHours + baseline.reuseContext.combatPetsRng.expectedHours;
        return combatSkillArrival(
          baseline.reuseContext.combatSim,
          snapshot,
          skillId,
          targetLevel ?? BASE_GAME_SKILL_CAP,
          creditedGrindHours
        ).hours;
      }
      return estimateSingleNonCombatSkillHours(
        snapshot,
        sk,
        emptySimModifiers(),
        targetLevel,
        config.dailyUptimeHours
      ).activeHours;
    },
    estimateDungeonHours: (dungeonId) =>
      estimateDungeonClearSeconds(snapshot, dungeonId, emptySimModifiers(), config.allowManualBossClears) / 3600,
    estimateMonsterSeconds: (monsterId) =>
      estimateMonsterKillSeconds(snapshot, monsterId, emptySimModifiers(), config.allowManualBossClears),
  });

  const notes: string[] = [
    `Assumes ${config.dailyUptimeHours}h/day progression with Farming & Township running concurrently.`,
    config.allowManualBossClears
      ? "Gatekeeper bosses allow manual clears below Auto-Eat DR."
      : "Requires strict Auto-Eat idle-safe DR for all bosses.",
  ];
  if (snapshot.hasExpansionsActive) {
    notes.push("Base Game scope excludes TotH/AoD/ItA completion entries.");
  }
  const assumptionsNote = notes.join(" ");

  const mapLoadouts = (
    source: CombatCompletionSimulation["ownedLoadouts"],
    mode: "owned" | "milestone"
  ): CombatLoadoutSummaryEntry[] =>
    (["melee", "ranged", "magic"] as const).map((style) => {
      const l = source[style];
      return {
        style,
        mode,
        weaponName: l.slots["melvorD:Weapon"]?.name ?? l.slots.Weapon?.name ?? "Unarmed",
        slotCount: Object.keys(l.slots).length,
        attackSpeedMs: l.attackSpeedMs,
        maxHit: l.maxHit,
        accuracyRating: l.accuracy,
        damageReductionPct: l.damageReductionPct,
        upkeepHours: Math.round(baseline.reuseContext.combatSim.upkeepHours * uptimeScale * 10) / 10,
      };
    });

  const combatSummary: CombatEstimateSummary = {
    ownedLoadouts: mapLoadouts(baseline.reuseContext.combatSim.ownedLoadouts, "owned"),
    milestoneLoadouts: mapLoadouts(baseline.reuseContext.combatSim.milestoneLoadouts, "milestone"),
    combatSkillsHours: baseline.reuseContext.baselineCombatSkillHours * uptimeScale,
    slayerCoinsPerHour: baseline.reuseContext.combatSim.slayerCoinsPerHour,
    upkeepHours: baseline.reuseContext.combatSim.upkeepHours * uptimeScale,
  };

  const gpEco = baseline.reuseContext.finalGpEconomy;
  const scEco = baseline.reuseContext.scEconomy;
  const economySummary: EconomyEstimateSummary = {
    ...(gpEco.townHallAdvice ? { townHallAdvice: gpEco.townHallAdvice } : {}),
    currentGp: snapshot.gp,
    totalGpNeeded: gpEco.totalGpNeeded,
    gpDeficit: gpEco.netGpToFarm,
    bestGpMethodName: gpEco.bestMethodName,
    activeGpPerHour: gpEco.activeGpPerHour,
    passiveGpPerHour: gpEco.townshipPassiveGpPerHour,
    gpGrindHours: gpEco.activeGpFarmHours * uptimeScale,
    currentSlayerCoins: snapshot.slayerCoins,
    slayerCoinsNeeded: scEco.totalScNeeded,
    slayerCoinsDeficit: scEco.netScToFarm,
    slayerCoinsPerHour: scEco.slayerCoinsPerHour,
    scGrindHours: scEco.activeScFarmHours * uptimeScale,
    ...(gpEco.townHallBreakEvenHours !== undefined
      ? { townHallBreakEvenHours: gpEco.townHallBreakEvenHours }
      : {}),
  };

  const combatSimRes = baseline.reuseContext.combatSim;
  const combatGrindCreditRes = baseline.reuseContext.combatGrindCredit;
  const combatXpDetail: NonNullable<CompletionEstimatePlan["combatXpDetail"]> = {
    bySkillHours: { ...combatSimRes.bySkillHours },
    remainingXpBySkill: { ...combatSimRes.remainingXpBySkill },
    xpSegments: combatSimRes.xpSegments.map((seg) => ({ ...seg })),
  };
  const grindCreditDetail: NonNullable<CompletionEstimatePlan["grindCreditDetail"]> = {
    dungeonClearsCredited: { ...baseline.reuseContext.dungeonClearsCredited },
    slayerAreaKillsCredited: { ...baseline.reuseContext.slayerAreaKillsCredited },
    grindCredit: {
      earnedXp: { ...combatGrindCreditRes.earnedXp },
      foodHpUsed: combatGrindCreditRes.foodHpUsed,
      prayerPointsUsed: combatGrindCreditRes.prayerPointsUsed,
      runesUsed: combatGrindCreditRes.runesUsed,
    },
  };
  const petRows: NonNullable<CompletionEstimatePlan["petRows"]> = baseline.reuseContext.petRows.map((row) => ({
    ...row,
  }));
  const itemDemandRows: NonNullable<CompletionEstimatePlan["itemDemandRows"]> = Object.values(
    snapshot.items
  )
    .filter((item) => !item.discovered)
    .map((item) => {
      const src = item.sources[0];
      return {
        itemId: item.id,
        itemName: item.name,
        source: src ? `${src.kind}:${src.sourceId}` : "unknown",
        hours: baseline.reuseContext.unitHours.get(item.id) ?? 0,
      };
    });
  const monsterRows: NonNullable<CompletionEstimatePlan["monsterRows"]> = Object.values(
    snapshot.monsters
  )
    .filter((m) => (m.killCount ?? 0) < 1)
    .map((m) => ({
      monsterId: m.id,
      monsterName: m.name,
      killsNeeded: Math.max(1, 1 - (m.killCount ?? 0)),
      bestStyle: counterAttackStyle(m.attackType, snapshot.combat.attackType),
    }));

  const baseFields = {
    gamemodeName: snapshot.gamemodeName,
    isSupportedMode: snapshot.isSupportedMode,
    unsupportedReason: snapshot.unsupportedReason,
    progressPercent,
    isComplete: false,
    totalExpectedHours: baseline.totalExpectedHours,
    totalActiveHours: baseline.totalActiveHours,
    totalConcurrentWallHours: baseline.totalWallHours,
    rngRange: baseline.rngRange,
    categories: baseline.categories,
    combatSummary,
    economySummary,
    skillMasteryPlans: baseline.masteryPlans,
    assumptionsNote,
    roadmapOrder: config.roadmapOrder ?? "roi",
    combatXpDetail,
    grindCreditDetail,
    petRows,
    itemDemandRows,
    monsterRows,
  };

  const initialPlan: CompletionEstimatePlan = {
    ...baseFields,
    computedAt: Date.now(),
    unlocksPending: true,
    advicePending: true,
    bestLongTermUnlock: null,
    bestRoiUnlock: null,
    runnerUpUnlocks: [],
    unlockRoadmap: [],
  };

  let projectedPlan: CompletionEstimatePlan | null = null;
  const projectedAt = Math.max(Date.now(), initialPlan.computedAt + 1);
  const assemble = (recs: UnlockRecommendationResult): CompletionEstimatePlan => ({
    ...initialPlan,
    computedAt: projectedAt,
    unlocksPending: false,
    advicePending: true,
    bestLongTermUnlock: recs.bestLongTerm,
    bestRoiUnlock: recs.bestRoi,
    runnerUpUnlocks: recs.runnersUp,
    unlockRoadmap: recs.unlockRoadmap,
    fidelityTier: recs.fidelityTier,
  });
  return {
    initialPlan,
    stepBatch: (budgetMs = 12) => evaluator.stepBatch(budgetMs),
    get searchStopped() { return evaluator.searchStopped; },
    snapshot: () => projectedPlan ?? assemble(evaluator.snapshot()),
    finalize: () => {
      projectedPlan ??= assemble(evaluator.finalize());
      return projectedPlan;
    },
  };
}

export interface OverviewJob {
  initialPlan: CompletionEstimatePlan;
  /** The advertised running phase, without collecting its results. */
  readonly activePhase: keyof OverviewResult["phases"] | undefined;
  stepBatch(ms: number): boolean;
  snapshot(): OverviewResult;
  /** Start a cooperatively sliced analysis after the overview settles with a complete method index. */
  analysis(goal: AnalysisGoal): Generator<AnalysisResult | undefined, AnalysisResult>;
}

/**
 * Bounded overview. The caller's deadline is absolute and includes snapshot and
 * baseline time already spent before this job was constructed.
 */
export function createOverviewJob(
  snapshot: CompletionSnapshot,
  config: EstimatorConfig,
  deadline: number,
  now: () => number = () => performance.now(),
): OverviewJob {
  const projection = createCompletionProjectionJob(snapshot, config);
  const initialPlan = projection.initialPlan;
  const skills = overviewSkillRows(snapshot);
  const baselineEnd = now();
  const remainder = Math.max(0, deadline - baselineEnd);
  const ends = {
    roadmap: baselineEnd + remainder * 0.10,
    methods: baselineEnd + remainder * 0.20,
    gp: baselineEnd + remainder * 0.45,
    pets: baselineEnd + remainder * 0.65,
    routes: deadline,
  };
  const phases: OverviewResult["phases"] = {
    roadmap: initialPlan.isComplete ? "complete" : "running",
    methods: initialPlan.isComplete ? "running" : "pending",
    gp: "pending",
    pets: "pending",
    routes: "pending",
  };
  const order = ["roadmap", "methods", "gp", "pets", "routes"] as const;
  let index = initialPlan.isComplete ? 1 : 0;
  let plan = initialPlan;
  let methodsJob: CurrentMethodsJob | undefined;
  let gpJob: CurrentGpComparisonJob | undefined;
  let petJob: PetFarmJob | undefined;
  let gpResult: CurrentGpResult | undefined;
  let petResult: PetFarmAdvice | undefined;
  let routesSession: SkillcapeAdviceSession | undefined;
  let routesWork: Generator<void, void> | undefined;
  let terminal = false;
  const started = { roadmap: false, methods: false, gp: false, pets: false, routes: false };

  /** Keep the completed index and frozen GP input for stock previews and later on-demand work. */
  function overviewSession(): SkillcapeAdviceSession | undefined {
    if (phases.methods !== "complete") return undefined;
    const methods = methodsJob!.methods;
    return routesSession ??= createSkillcapeAdviceSession(
      snapshot,
      methods,
      { ...config, routeDetours: false },
      // Only stepBatch scans GP candidates. Finalizing an untouched job gives the session
      // an empty ranking without publishing a GP comparison for the skipped phase.
      gpResult ?? createGpComparisonJob(snapshot, methods, config).finalize(),
      { now },
    );
  }

  /** Advance one target at a time; a stationary clock cannot monopolize the caller. */
  function stepRoutes(sliceEnd: number): boolean {
    routesWork ??= overviewSession()!.overviewRoutes();
    if (now() >= sliceEnd) return false;
    for (let steps = 0; steps < 64; steps++) {
      if (routesWork.next().done) return true;
      if (now() >= sliceEnd) break;
    }
    return false;
  }

  function settleDeadline(): void {
    if (phases.roadmap === "running") {
      if (started.roadmap) plan = projection.snapshot();
      phases.roadmap = "partial";
    }
    if (phases.methods === "running") phases.methods = "partial";
    if (phases.gp === "running") {
      if (started.gp) gpResult = gpJob!.finalize();
      phases.gp = "partial";
    }
    if (phases.pets === "running") {
      if (started.pets) petResult = petJob!.finalize();
      phases.pets = "partial";
    }
    if (phases.routes === "running") phases.routes = "partial";
    for (const key of order) {
      if (phases[key] === "pending") phases[key] = "notRun";
    }
    plan = { ...withCurrentAdvice(plan, gpResult, petResult), unlocksPending: false, advicePending: false };
    terminal = true;
  }

  function promoteNext(): void {
    while (index < order.length) {
      const time = now();
      if (time >= deadline) {
        settleDeadline();
        return;
      }
      const next = order[index]!;
      const needsMethods = next === "gp" || next === "pets" || next === "routes";
      if ((needsMethods && phases.methods !== "complete") || time >= ends[next]) {
        phases[next] = "notRun";
        if (next === "roadmap") plan = { ...plan, unlocksPending: false };
        index++;
        continue;
      }
      phases[next] = "running";
      return;
    }
    plan = { ...withCurrentAdvice(plan, gpResult, petResult), unlocksPending: false, advicePending: false };
    terminal = true;
  }

  function stepBatch(ms: number): boolean {
    if (terminal) return true;
    const time = now();
    if (time >= deadline) {
      settleDeadline();
      return true;
    }
    if (!(ms > 0)) return false;
    const phase = order[index]!;
    const state = phases[phase];
    // An incomplete method index is never consumed; let it use the remainder.
    const boundary = phase === "methods" && started.methods ? deadline : ends[phase];
    if (time >= boundary) {
      if (state === "running" && started[phase]) {
        if (phase === "roadmap") plan = projection.snapshot();
        if (phase === "gp") gpResult = gpJob!.finalize();
        if (phase === "pets") petResult = petJob!.finalize();
        phases[phase] = "partial";
      } else {
        phases[phase] = "notRun";
      }
      if (phase === "roadmap") plan = { ...plan, unlocksPending: false };
      plan = withCurrentAdvice(plan, gpResult, petResult);
      index++;
      promoteNext();
      return terminal;
    }
    started[phase] = true;
    const slice = Math.min(12, ms, boundary - time, deadline - time);
    let done: boolean;
    switch (phase) {
      case "roadmap":
        done = projection.stepBatch(slice);
        break;
      case "methods":
        methodsJob ??= createCurrentMethodsJob(snapshot, config);
        done = methodsJob.stepBatch(slice);
        break;
      case "gp":
        gpJob ??= createGpComparisonJob(snapshot, methodsJob!.methods, config);
        done = gpJob.stepBatch(slice);
        break;
      case "pets":
        petJob ??= createPetFarmJob(snapshot, methodsJob!.methods, config);
        done = petJob.stepBatch(slice);
        break;
      case "routes":
        done = stepRoutes(time + slice);
        if (!done && now() >= deadline) {
          settleDeadline();
          return true;
        }
        break;
    }
    if (done) {
      if (phase === "roadmap") plan = projection.snapshot();
      if (phase === "gp") gpResult = gpJob!.finalize();
      if (phase === "pets") petResult = petJob!.finalize();
      phases[phase] = phase === "roadmap" && projection.searchStopped ? "partial" : "complete";
      plan = withCurrentAdvice(plan, gpResult, petResult);
      index++;
      promoteNext();
    }
    return terminal;
  }

  return {
    initialPlan,
    get activePhase() { return terminal ? undefined : order[index]; },
    stepBatch,
    snapshot() {
      const visiblePlan = phases.roadmap === "running" && started.roadmap
        ? { ...projection.snapshot(), unlocksPending: true }
        : plan;
      return structuredClone({ plan: visiblePlan, skills: routesSession?.overviewSkills() ?? skills, phases });
    },
    analysis(goal) {
      if (!terminal) throw new Error("Wait for the overview to finish before starting analysis.");
      const session = overviewSession();
      if (!session) throw new Error("Method indexing did not finish; analysis is unavailable.");
      return session.analysis(goal);
    },
  };
}

/** Start a fast Base Game completion baseline followed by unlocks and current-save advice. */
export function createCompletionPlanJob(
  snapshot: CompletionSnapshot,
  config: EstimatorConfig
): CompletionPlanJob {
  return createPlanAdviceJob(snapshot, config, createCompletionProjectionJob(snapshot, config));
}

/**
 * Builds the complete progression-aware Base Game Cape of Completion estimate and unlock recommendations.
 */
export function buildCompletionEstimatePlan(
  snapshot: CompletionSnapshot,
  config: EstimatorConfig
): CompletionEstimatePlan {
  const job = createCompletionPlanJob(snapshot, config);
  job.stepBatch(Number.POSITIVE_INFINITY);
  return job.finalize();
}
