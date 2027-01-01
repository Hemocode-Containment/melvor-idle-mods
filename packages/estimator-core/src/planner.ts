import {
  counterAttackStyle,
  addKills,
  estimateSlayerCoinsPerHour,
  monsterCoinGp,
  evaluateBestMonsterFight,
  simulateCombatCompletion,
} from "./combat-sim.ts";
import type { CombatCompletionSimulation, CombatGrindCredit, DetailedMonsterFightResult, ScheduledFight } from "./combat-sim.ts";
import { agilityCourseHasGap, agilityCourseRate } from "./agility.ts";
import { CAVE_FISH_ITEM_ID, estimateCaveFishDiscovery } from "./cave-fish-discovery.ts";
import { createGpComparisonJob } from "./current-gp-comparison.ts";
import type { CurrentGpComparisonJob, CurrentGpResult } from "./current-gp-comparison.ts";
import { createCurrentMethodsJob } from "./current-methods.ts";
import { unchargedMiningGemBonus } from "./current-skill-methods.ts";
import { dragonhideInputQuantity, PIG_MONKEY_SYNERGY } from "./dragonhide-cost.ts";
import { resolveSummoningSynergy } from "./current-summoning-synergy.ts";
import { requiresAlternativeCost } from "./snapshot.ts";
import type { CurrentMethodsJob } from "./current-methods.ts";
import { estimateDynamicGpEconomy, estimateItemsAndEconomy } from "./items-sim.ts";
import type { GpEconomySummary, ScEconomySummary } from "./items-sim.ts";
import { simulateFarmingLeveling, simulateTownshipProgression } from "./farming-township-sim.ts";
import { createPetFarmJob, createPetFarmRounds, simulateCombatPets, simulateNonCombatPets } from "./pets-sim.ts";
import type { PetFarmJob, PetRow } from "./pets-sim.ts";
import {
  BASE_GAME_SKILL_CAP,
  BASE_PRESERVATION_CAP_PCT,
  DEFAULT_THIEVING_PERCEPTION,
  bestMultiTreeSelection,
  cookingActionSuccessRatio,
  COOKING_CAP_BLOCKER,
  COOKING_GLOVE_BONUS_PCT,
  FISHING_ROLL_BLOCKER,
  fishingActionChances,
  miningGemChancePct,
  fishingAreaAccessible,
  fishingAreaForAction,
  effectiveDoublingMultiplier,
  effectivePreservationRatio,
  evaluateThievingCycleSeconds,
  thievingGpPerSuccess,
  modifyXp,
  xpForLevel,
} from "./rates.ts";
import {
  affectedMasterySkills,
  buildBankAllocations,
  computeItemUnitHours,
  effectiveActionIntervalMs,
  emptySimModifiers,
  simulateAllMastery,
} from "./mastery-sim.ts";
import { actionableInstructions, createSearchBudget, RecommendationRounds, stepWithinBudget } from "./search-budget.ts";
import { createSkillcapeAdviceSession, overviewSkillRows } from "./skillcape-routes.ts";
import type { SkillcapeAdviceOptions, SkillcapeAdviceSession, SkillcapeDeepSearchJob } from "./skillcape-routes.ts";
import { describeMasteryPlanSteps } from "./unlocks.ts";
import { projectCape, progressCategories, type CompletionEvidence } from "./cape-projection.ts";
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
  ExpectedHours,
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
      if (!area || !fishingAreaAccessible(snapshot, area)) continue;
      const chances = fishingActionChances(snapshot, skill, act, area,
        snapshot.globalModifiers.fishingSpecialShiftPct + mods.fishingSpecialBonusPct);
      if (!chances) continue;
      baseExpectedXp = act.baseXp * (1 - chances.junk) + chances.junk;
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
  return best;
}

function estimateSingleNonCombatSkillHours(
  snapshot: CompletionSnapshot,
  skill: SkillSnapshot,
  mods: SimModifiers,
  targetLevel: number = BASE_GAME_SKILL_CAP,
  dailyUptimeHours: number = 24
): { activeHours: number; wallHours: number; blocker?: undefined } | { blocker: string } {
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

  if (!skill.unlocked || skill.masteryActions.length === 0) {
    return { blocker: `${skill.name}: no accessible training action.` };
  }

  // Segment XP curve across progressive level brackets so early levels don't lock late rates.
  const brackets = [1, 20, 40, 60, 75, 90, 99];
  let totalHours = 0;
  let cursorXp = skill.xp;
  let gloveCharges = snapshot.activeCookingGloveCharges ?? 0;
  const targetXp = xpForLevel(goalLevel);
  if (cursorXp === targetXp) {
    return { blocker: `${skill.name}: the table XP is not a level-up; a further positive XP award is required.` };
  }

  for (let i = 0; i < brackets.length - 1; i += 1) {
    const bLow = brackets[i]!;
    const bHigh = brackets[i + 1]!;
    const segEndXp = Math.min(targetXp, xpForLevel(bHigh));
    if (cursorXp >= segEndXp) continue;

    let segXp = segEndXp - cursorXp;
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
      if (agilityCourseHasGap(snapshot)) return { blocker: "Agility: restoring this course can reactivate unpriced obstacle or pillar effects." };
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
      if (!act) return { blocker: `${skill.name}: no verified action for this level.` };
      const intervalSec =
        effectiveActionIntervalMs(skill, act, mods, snapshot.globalModifiers.halveSkillInterval, {
          level: midLevel,
          globalMods: snapshot.globalModifiers,
        }) / 1000;
      // A banked potion is not proof of sustained bonfire uptime.
      const effectiveXpPct = xpPct;
      let successFactor = 1;
      if (skill.id === "melvorD:Cooking") {
        const pigMole = snapshot.activeSummoningSynergyKey === "melvorF:Mole|melvorF:Pig";
        if (gloveCharges > 0) {
          const charged = cookingActionSuccessRatio(act, mods.successfulCookChancePct, pigMole);
          if (charged === undefined) return { blocker: COOKING_CAP_BLOCKER };
          const xp = Math.max(1, modifyXp(act.baseXp, effectiveXpPct, snapshot.globalModifiers.halveSkillXp)) * charged +
            modifyXp(1, effectiveXpPct, snapshot.globalModifiers.halveSkillXp) * (1 - charged);
          const attempts = Math.min(gloveCharges, Math.ceil(segXp / xp));
          totalHours += attempts * intervalSec / 3600;
          gloveCharges -= attempts;
          cursorXp += attempts * xp;
          if (cursorXp >= segEndXp) continue;
          segXp = segEndXp - cursorXp;
        }
        const ratio = cookingActionSuccessRatio(act, (mods.successfulCookChancePct ?? 0) -
          (snapshot.activeCookingGloveCharges ? COOKING_GLOVE_BONUS_PCT : 0), pigMole);
        if (ratio === undefined) return { blocker: COOKING_CAP_BLOCKER };
        successFactor = ratio;
      } else if (skill.id === "melvorD:Fishing") {
        const area = fishingAreaForAction(snapshot, act);
        const chances = area && fishingActionChances(snapshot, skill, act, area,
          snapshot.globalModifiers.fishingSpecialShiftPct + mods.fishingSpecialBonusPct);
        if (!chances) return { blocker: FISHING_ROLL_BLOCKER };
        successFactor = 1 - chances.junk;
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

interface MonsterLogFights {
  fights: Map<string, DetailedMonsterFightResult>;
  hours: number;
  blockers: string[];
}

interface SlayerRates {
  slayerCoinsPerHour: number;
  fightsPerHour: ScheduledFight[];
}

function remainingMonsterFights(snapshot: CompletionSnapshot, mods: SimModifiers): MonsterLogFights {
  const fights = new Map<string, DetailedMonsterFightResult>();
  const blockers: string[] = [];
  let hours = 0;
  for (const monster of Object.values(snapshot.monsters)) {
    if (monster.killCount > 0) continue;
    const fight = evaluateBestMonsterFight({ snapshot, monster, mods, progressionMode: "owned", allowManualClears: false });
    if (fight.eligibility !== "idle") {
      blockers.push(`${monster.name}: ${fight.safetyReason ?? "no verified idle-safe encounter."}`);
      continue;
    }
    fights.set(monster.id, fight);
    hours += fight.secondsPerKill / 3600;
  }
  return { fights, hours, blockers };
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
      const plannedKills = combatSim.blockers.length ? 0 : combatSim.killsByMonster[id] ?? 0;
      const count = 1 - (grindCredit.killsByMonster[id] ?? 0) - plannedKills;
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
    const plannedKills = combatSim.blockers.length ? 0 : combatSim.killsByMonster[id] ?? 0;
    if (plannedKills + (grindCredit.killsByMonster[id] ?? 0) >= 1 - 1e-6) continue;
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
  preliminaryItemsRng: ExpectedHours;
  itemBlockers: string[];
  combatPetBlockers: string[];
  preliminaryPassiveGp: number;
  monsterLog: MonsterLogFights;
  slayerRates: SlayerRates;
  gpPerHour: number;
  gpEconomy: GpEconomySummary;
  /** `gpEconomy` with every passive source counted; reuse must start again from `gpEconomy`. */
  finalGpEconomy: GpEconomySummary;
  scEconomy: ScEconomySummary;
  monstersHours: number;
  combatPetsRng: ExpectedHours;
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
  evidence: CompletionEvidence;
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
  surplusActionMeta: Map<string, {
    productSellGp: number; productQty: number; inputsSellGp: number; coalSellGp: number; extraBar: number;
  }>;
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
      for (const inp of [...act.inputs, ...(act.alternativeCosts ?? []).flatMap((option) => option.itemCosts)]) {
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

  const surplusActionMeta: DoublingEconomyIndex["surplusActionMeta"] = new Map();
  const pigMonkey = snapshot.activeSummoningSynergyKey === PIG_MONKEY_SYNERGY &&
    !!resolveSummoningSynergy(snapshot, PIG_MONKEY_SYNERGY, "melvorF:Monkey", "melvorF:Pig", emptySimModifiers());
  for (const skill of Object.values(snapshot.skills)) {
    if (!skill.hasMastery || skill.id === "melvorD:Farming") continue;
    for (const act of skill.masteryActions) {
      // The selected basket can change when stock runs out; generic per-action
      // metadata cannot reconstruct its cost or yield.
      if (!act.productId || consumedItemIds.has(act.productId) || requiresAlternativeCost(act)) continue;
      const productSellGp = snapshot.items[act.productId]?.sellsForGp ?? 0;
      if (productSellGp <= 0) continue;
      const inputsSellGp = act.inputs.reduce(
        (s, inp) => s + dragonhideInputQuantity(
          pigMonkey, skill.id, act, inp.itemId, inp.quantity
        ) * (snapshot.items[inp.itemId]?.sellsForGp ?? 0),
        0
      );
      const coal = skill.id === "melvorD:Smithing" ? act.inputs.find((inp) => inp.itemId === "melvorD:Coal_Ore") : undefined;
      surplusActionMeta.set(act.id, {
        coalSellGp: coal ? coal.quantity * (snapshot.items[coal.itemId]?.sellsForGp ?? 0) : 0,
        extraBar: (act.smithingModifiers?.additionalProductChancePct ?? 0) / 100,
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
      // Only supported recipes produce scheduled steps. Captured cape discounts are already priced.
      const inputsSellGp = meta.inputsSellGp + meta.coalSellGp * mods.smithingCoalCostPct / 100;
      const netGpPerAct = Math.max(
        0,
        meta.productSellGp * (meta.productQty * dbl + addProd + meta.extraBar) - inputsSellGp * (1 - pres)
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
  if (mods.miningGemChanceBonusPct > 0 && snapshot.globalModifiers.miningGemChanceBonusPct !== undefined) {
    const mineRes = sim.results.get("melvorD:Mining");
    const base = unchargedMiningGemBonus(snapshot)!;
    const offItem = snapshot.globalModifiers.offItemChancePct + mods.offItemChancePct;
    const delta = (miningGemChancePct(base + mods.miningGemChanceBonusPct, offItem) -
      miningGemChancePct(base, offItem)) / 100;
    const gemDbl = skillDoublingMult(snapshot, mods, "melvorD:Mining");
    let extraGems = 0;
    for (const step of mineRes?.plan.steps ?? []) {
      if (idx.miningNoGemsActionIds.has(step.actionId) || step.actionsCount <= 0) continue;
      extraGems += step.actionsCount * delta * gemDbl;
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
    if (res.blocker !== undefined) continue;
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
    diff.fishingSpecialBonusPct !== 0 ||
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
  const masteryBlockers: string[] = [];
  for (const [skillId, res] of sim.results) {
    if (!res.reachedTarget || res.blocker) {
      masteryBlockers.push(res.blocker ?? res.plan.supplyWarning ?? `${res.plan.skillName}: mastery requirements are not fully priced.`);
      continue;
    }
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
    : remainingMonsterFights(snapshot, mods);
  const slayerRates = reuse && !affectsCombat && diff.slayerCoinGainPct === 0
    ? reuse.slayerRates
    : estimateSlayerCoinsPerHour(snapshot, mods, snapshot.skills["melvorD:Slayer"]?.level ?? 1);

  let monstersHours: number;
  let preliminaryItemsRng: ExpectedHours;
  let itemBlockers: string[];
  let combatPetBlockers: string[];
  let gpPerHour: number;
  let gpEconomy: GpEconomySummary;
  let scEconomy: ScEconomySummary;
  let combatPetsRng: ExpectedHours;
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
    itemBlockers = reuse.itemBlockers;
    combatPetBlockers = reuse.combatPetBlockers;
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
    itemBlockers = itemsRes.blockers;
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
      randomCredits: itemsRes.randomCredits,
      grindCredit: combatGrindCredit,
    });
    combatPetsRng = combatPets;
    combatPetBlockers = combatPets.blockers;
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

  // Price the current kills once. A reused mastery plan can also produce less passive GP.
  const extraPct = mods.currencyGainPct + mods.combatGpGainPct;
  const passiveGpEarned = credits.passiveGpEarned +
    monsterCoinGp({
      snapshot, extraPct,
      kills: combatGrindCredit.killsByMonster,
      fights: combatGrindCredit.fights,
      onTask: slayerTaskKills,
    }) +
    (combatSim.blockers.length ? 0 : monsterCoinGp({
      snapshot, extraPct,
      kills: combatSim.killsByMonster,
      fights: combatSim.trainingFights,
      onTask: combatSim.onTaskKillsByMonster,
    }));
  const finalGpEconomy = passiveGpEarned === preliminaryPassiveGp
    ? gpEconomy
    : estimateDynamicGpEconomy({
        snapshot,
        mods,
        totalGpNeeded: gpEconomy.totalGpNeeded,
        passiveGpEarned,
        progressionMode: "milestone",
      });
  const farmDelta = finalGpEconomy.activeGpFarmHours - gpEconomy.activeGpFarmHours;
  const itemsRng = farmDelta === 0 ? preliminaryItemsRng : {
    expectedHours: preliminaryItemsRng.expectedHours + farmDelta,
  };
  totalMasteryActive =
    Math.max(0, totalMasteryActive - credits.thievSupplySavedHours) + combatSim.upkeepHours;

  const nonCombatPets = simulateNonCombatPets(snapshot);
  const petRows: PetRow[] = [...combatPetRows, ...nonCombatPets.rows];
  maxWallHours = Math.max(maxWallHours, nonCombatPets.wallHours);

  const uptimeScale = 24 / Math.max(1, Math.min(24, config.dailyUptimeHours));
  const scaledActive =
    (totalSkillActive +
      totalMasteryActive +
      itemsRng.expectedHours +
      monstersHours +
      combatPetsRng.expectedHours) *
    uptimeScale;
  const scaledWall = maxWallHours;
  const totalExpectedHours = Math.max(scaledActive, scaledWall);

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
      remainingActiveHours: combatPetsRng.expectedHours * uptimeScale,
      remainingWallHours: nonCombatPets.wallHours,
    },
  ];

  return {
    reuseContext: {
      mods,
      sim,
      unitHours,
      allocation,
      preliminaryItemsRng,
      itemBlockers,
      combatPetBlockers,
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
    evidence: {
      // Log, item and pet fights can consume supplies even with every combat skill capped.
      skills: combatSim.blockers,
      mastery: masteryBlockers,
      items: itemBlockers,
      monsters: monsterLog.blockers,
      pets: [...combatPetBlockers, ...nonCombatPets.blockers],
    },
  };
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
  deepSearch(skillId: string, options?: Pick<SkillcapeAdviceOptions, "now" | "onStage">): SkillcapeDeepSearchJob;
}

export interface CreateCompletionPlanOptions {
  /** Optional progress hook for current-save advice and later deep searches. */
  onStage?: (stage: string, detail?: string | number) => void;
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
  methodsJob: CurrentMethodsJob,
  onStage?: (stage: string, detail?: string | number) => void,
): CompletionPlanJob {
  let session: SkillcapeAdviceSession | undefined;
  function* phases(): Generator<PlanPhase, CompletionEstimatePlan> {
    yield (budgetMs) => projection.stepBatch(budgetMs);
    const projected = projection.finalize();

    yield (budgetMs) => methodsJob.stepBatch(budgetMs);
    const { methods } = methodsJob;

    const gpJob = createGpComparisonJob(snapshot, methods, config);
    const gpBudget = createSearchBudget(config.searchBudgetMs);
    yield (budgetMs) => stepWithinBudget(gpJob, gpBudget, budgetMs) !== "running";
    const gpResult = gpJob.finalize();

    const petJob = createPetFarmJob(snapshot, methods, config);
    const petsBudget = createSearchBudget(config.searchBudgetMs);
    yield (budgetMs) => stepWithinBudget(petJob, petsBudget, budgetMs) !== "running";

    session = createSkillcapeAdviceSession(snapshot, methods, config, gpResult, { onStage });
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
  config: EstimatorConfig,
  options?: { methods?: CurrentMethodsJob; onMethodsReady?: () => void },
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

  const baseline = evaluateRemainingCompletion(snapshot, config, emptySimModifiers());
  const uptimeScale = 24 / Math.max(1, Math.min(24, config.dailyUptimeHours));
  const notes = [
    `Average times assume ${config.dailyUptimeHours}h/day. Repeated combat requires a verified idle setup.`,
    "Only fully funded routes to the same Base Game goal qualify for upgrade comparisons.",
  ];
  if (snapshot.hasExpansionsActive) {
    notes.push("Base Game scope excludes TotH/AoD/ItA completion entries.");
  }
  const assumptionsNote = notes.join(" ");

  const combatSimRes = baseline.reuseContext.combatSim;
  const combatBlocked = combatSimRes.blockers.length > 0;
  const upkeepHours = combatBlocked ? undefined : combatSimRes.upkeepHours * uptimeScale;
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
        ...(upkeepHours === undefined ? {} : { upkeepHours: Math.round(upkeepHours * 10) / 10 }),
      };
    });

  const combatSummary: CombatEstimateSummary = {
    ownedLoadouts: mapLoadouts(combatSimRes.ownedLoadouts, "owned"),
    milestoneLoadouts: mapLoadouts(combatSimRes.milestoneLoadouts, "milestone"),
    slayerCoinsPerHour: combatSimRes.slayerCoinsPerHour,
    ...(combatBlocked ? {} : {
      combatSkillsHours: baseline.reuseContext.baselineCombatSkillHours * uptimeScale,
      upkeepHours,
    }),
  };

  const gpEco = baseline.reuseContext.finalGpEconomy;
  const scEco = baseline.reuseContext.scEconomy;
  const economySummary: EconomyEstimateSummary = {
    townHallAdvice: gpEco.townHallAdvice,
    currentGp: snapshot.gp,
    totalGpNeeded: gpEco.totalGpNeeded,
    gpDeficit: gpEco.netGpToFarm,
    bestGpMethodName: gpEco.bestMethodName,
    activeGpPerHour: gpEco.activeGpPerHour,
    ...(gpEco.townshipPassiveGpPerHour !== undefined ? { passiveGpPerHour: gpEco.townshipPassiveGpPerHour } : {}),
    gpGrindHours: gpEco.activeGpFarmHours * uptimeScale,
    currentSlayerCoins: snapshot.slayerCoins,
    slayerCoinsNeeded: scEco.totalScNeeded,
    slayerCoinsDeficit: scEco.netScToFarm,
    slayerCoinsPerHour: scEco.slayerCoinsPerHour,
    scGrindHours: scEco.activeScFarmHours * uptimeScale,
  };

  const combatGrindCreditRes = baseline.reuseContext.combatGrindCredit;
  const combatXpDetail: NonNullable<CompletionEstimatePlan["combatXpDetail"]> = {
    remainingXpBySkill: combatSimRes.remainingXpBySkill,
    bySkillHours: combatBlocked ? {} : combatSimRes.bySkillHours,
    xpSegments: combatBlocked ? [] : combatSimRes.xpSegments,
    ...(combatBlocked ? { blockers: combatSimRes.blockers } : {}),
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
  const pricedPets = new Map(baseline.reuseContext.petRows.map((row) => [row.petId, row]));
  const petBlockers = new Map<string, string>();
  for (const reason of baseline.evidence.pets) {
    const separator = reason.indexOf(": ");
    if (reason.startsWith("Pet ") && separator !== -1) {
      petBlockers.set(reason.slice(4, separator), reason.slice(separator + 2));
    }
  }
  const petRows: NonNullable<CompletionEstimatePlan["petRows"]> = Object.values(snapshot.pets)
    .filter((pet) => !pet.unlocked)
    .map((pet) => {
      const priced = pricedPets.get(pet.id);
      return priced ? { ...priced } : {
        petId: pet.id,
        petName: pet.name,
        sourceKind: pet.sourceKind,
        blocker: petBlockers.get(pet.id) ?? "No verified acquisition time for this pet.",
      };
    });
  const caveFishDiscovery = estimateCaveFishDiscovery(snapshot);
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
        ...(caveFishDiscovery && item.id === CAVE_FISH_ITEM_ID
          ? { notes: "See Raw Cave Fish first discovery above." }
          : { hours: baseline.reuseContext.unitHours.get(item.id) }),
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
    ...(caveFishDiscovery ? { caveFishDiscovery } : {}),
    gamemodeName: snapshot.gamemodeName,
    isSupportedMode: snapshot.isSupportedMode,
    unsupportedReason: snapshot.unsupportedReason,
    progressPercent,
    isComplete: false,
    capePending: true,
    categories: progressCategories(baseline.categories, baseline.evidence),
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
    blockers: [...new Set([
      ...snapshot.expansion?.unavailableBaselineEvidence ?? [],
      ...snapshot.expansion?.unavailableActiveEffects ?? [],
      ...combatSimRes.blockers,
      ...baseFields.categories.flatMap(row => row.notes ? [row.notes] : []),
    ])],
    fidelityTier: config.simulationFidelity === "auto" ? "full" : config.simulationFidelity,
    computedAt: Date.now(),
    unlocksPending: true,
    advicePending: true,
    bestLongTermUnlock: null,
    bestRoiUnlock: null,
    runnerUpUnlocks: [],
    unlockRoadmap: [],
  };

  const methods = options?.methods ?? createCurrentMethodsJob(snapshot, config);
  let projectedPlan = initialPlan;
  let finished = false;
  function* projection(): Generator<CompletionEstimatePlan | undefined, CompletionEstimatePlan> {
    while (!methods.stepBatch(0)) yield;
    options?.onMethodsReady?.();
    yield;
    return yield* projectCape(initialPlan, snapshot, config, methods.methods);
  }
  const work = projection();
  function stepBatch(budgetMs = 12): boolean {
    if (finished) return true;
    const deadline = performance.now() + budgetMs;
    do {
      const result = work.next();
      if (result.value) projectedPlan = result.value;
      if (result.done) return finished = true;
      if (result.value && Number.isFinite(budgetMs)) break;
    } while (performance.now() < deadline);
    return false;
  }
  return {
    initialPlan,
    stepBatch,
    searchStopped: false,
    snapshot: () => projectedPlan,
    finalize() {
      stepBatch(Infinity);
      return projectedPlan;
    },
  };
}

export interface OverviewJob {
  initialPlan: CompletionEstimatePlan;
  /** The advertised running phase, without collecting its results. */
  readonly activePhase: keyof OverviewResult["phases"] | undefined;
  readonly canRefine: boolean;
  readonly methodsReady: boolean;
  readonly suppliesReady: boolean;
  readonly revision: number;
  stepBatch(ms: number): boolean;
  refineBatch(ms: number): boolean;
  prioritizeSupplies(): void;
  takePets(): boolean;
  returnPets(): void;
  snapshot(): OverviewResult;
  /** Start a cooperatively sliced analysis once its prerequisites are ready. */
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
  const methodsJob = createCurrentMethodsJob(snapshot, config);
  const projection = createCompletionProjectionJob(snapshot, config, {
    methods: methodsJob,
    onMethodsReady() {
      if (settled.methods) return;
      settled.methods = true;
      phases.methods = "complete";
      revision++;
    },
  });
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
  let gpJob: CurrentGpComparisonJob | undefined;
  let petJob: PetFarmJob | undefined;
  let gpResult: CurrentGpResult | undefined;
  let petResult: PetFarmAdvice | undefined;
  let routesSession: SkillcapeAdviceSession | undefined;
  let routesWork: Generator<void, void> | undefined;
  let stockBudgetMs = 0;
  let terminal = false;
  let revision = 0;
  let refineIndex = 0;
  let supplyPriority = false;
  const settled = { roadmap: initialPlan.isComplete, methods: false, gp: false, pets: false, routes: false };
  type RoundPhase = "roadmap" | "gp" | "pets";
  interface PickRound { rounds: RecommendationRounds; stable: boolean; identity?: string }
  const pickRounds: Record<RoundPhase, Map<string, PickRound>> = {
    roadmap: new Map(), gp: new Map(), pets: new Map(),
  };
  const roundsInitialized = { roadmap: false, gp: false, pets: false };
  const petRounds = createPetFarmRounds();
  let petsDelegated = false;
  const started = { roadmap: false, methods: false, gp: false, pets: false, routes: false };
  const liveGp: CurrentGpResult = { comparison: { rows: [] } };

  function updateGp(value: CurrentGpResult): void {
    gpResult = value;
    Object.assign(liveGp, { comparison: value.comparison, active: value.active, passive: value.passive, manual: value.manual });
  }

  /** Missing or not-yet-eligible picks stay unresolved until the shared scan exhausts. */
  function chargeRounds(phase: RoundPhase, elapsed: number): { stable: boolean; changed: boolean } {
    if (phase === "pets") {
      const before = petRounds.revision;
      const stable = petRounds.charge(elapsed, () => petJob?.snapshot() ?? {});
      return { stable, changed: before !== petRounds.revision };
    }
    const slots = pickRounds[phase];
    const add = (key: string) => {
      if (!slots.has(key)) slots.set(key, { rounds: new RecommendationRounds(), stable: false });
    };
    if (!roundsInitialized[phase]) {
      if (phase === "roadmap") {
        // Funded upgrades have no acquisition duration, hence no independent ROI search.
        add("longTerm");
        add("roadmap");
      } else {
        const candidates = methodsJob!.methods.candidates;
        const lanes = (["active", "passive"] as const).filter((lane) =>
          candidates.some((method) => method.lane === lane));
        for (const lane of lanes) add(lane);
        if (config.allowManualBossClears) add("manual");
        if (phase === "gp") {
          // Any indexed skill can participate as a supplier to either earning lane.
          const participants = new Set(candidates.flatMap((method) => [
            ...method.leadSkillIds,
            ...Object.keys(method.xp).filter((id) => method.xp[id]! > 0),
          ]));
          for (const lane of lanes) {
            for (const skillId of participants) {
              if (!snapshot.skills[skillId]?.unlocked) continue;
              add(`${lane}:${skillId}:best`);
              if (candidates.some((method) => method.lane === lane && method.leadSkillIds.includes(skillId))) {
                add(`${lane}:${skillId}:direct`);
              }
              if (config.allowManualBossClears) add(`${lane}:${skillId}:manual`);
            }
          }
        }
        // An unknown or empty eligibility set must not be mistaken for exhaustion.
        if (!lanes.length) add("unresolved");
      }
      roundsInitialized[phase] = true;
    }

    const values = new Map<string, unknown>();
    if (phase === "roadmap") {
      const projected = projection.snapshot();
      if (projected.bestLongTermUnlock) {
        values.set("longTerm", { pick: projected.bestLongTermUnlock, next: projected.nextStretch });
        values.set("roadmap", { steps: projected.unlockRoadmap, next: projected.nextStretch });
      }
    } else if (phase === "gp") {
      const result = gpJob?.snapshot();
      if (result) {
        for (const lane of ["active", "passive", "manual"] as const) {
          const route = result[lane];
          if (route) values.set(lane, {
            pick: route.pick, methodId: route.method.id,
            steps: route.supply.steps.map(({ method, batches }) => ({ methodId: method.id, batches })),
          });
        }
        for (const row of result.comparison.rows) {
          for (const field of ["best", "direct", "manual"] as const) {
            values.set(`${row.lane}:${row.skillId}:${field}`, row[field]);
          }
        }
      }
    }

    let changed = false;
    for (const [key, slot] of slots) {
      const current = actionableInstructions(values.get(key));
      const identity = current === undefined ? undefined : JSON.stringify(current);
      if (slot.stable && identity !== slot.identity) {
        slot.rounds = new RecommendationRounds();
        slot.stable = false;
        changed = true;
      }
      const prior = slot.rounds.round;
      if (slot.rounds.charge(elapsed, () => current)) slot.stable = true;
      if (slot.rounds.round !== prior) changed = true;
      slot.identity = identity;
    }
    return { stable: slots.size > 0 && [...slots.values()].every((slot) => slot.stable), changed };
  }

  /** Share the current GP object with stock previews and later on-demand work. */
  function overviewSession(): SkillcapeAdviceSession | undefined {
    if (phases.methods !== "complete") return undefined;
    const methods = methodsJob!.methods;
    return routesSession ??= createSkillcapeAdviceSession(
      snapshot,
      methods,
      { ...config, routeDetours: false },
      liveGp,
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
      if (started.gp) updateGp(gpJob!.snapshot());
      phases.gp = "partial";
    }
    if (phases.pets === "running") {
      if (started.pets) petResult = petJob!.snapshot();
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
      if (settled[next]) {
        index++;
        continue;
      }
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

  function stepInitial(ms: number): boolean {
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
        if (phase === "gp") updateGp(gpJob!.snapshot());
        if (phase === "pets") petResult = petJob!.snapshot();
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
      if (phase === "gp") updateGp(gpJob!.snapshot());
      if (phase === "pets") petResult = petJob!.snapshot();
      settled[phase] = true;
      phases[phase] = phase === "roadmap" && projection.searchStopped ? "partial" : "complete";
      plan = withCurrentAdvice(plan, gpResult, petResult);
      index++;
      promoteNext();
    }
    return terminal;
  }

  function stepBatch(ms: number): boolean {
    if (terminal) return true;
    // A focused supply request hands off the same checkpoints immediately;
    // otherwise the legacy initial phase boundaries remain unchanged.
    if (supplyPriority) {
      settleDeadline();
      revision++;
      return true;
    }
    const before = now();
    const previousPhase = order[index];
    // Stock previews need only the index. Alternate by active time, not call
    // count: 64 cheap stock steps often use only a fraction of a search slice.
    // Keep the absolute phase boundaries and never charge stock time to a pick.
    const ranking = previousPhase === "gp" || previousPhase === "pets";
    if (ranking && started[previousPhase] && !settled.routes && stockBudgetMs > 0 &&
        ms > 0 && before < ends[previousPhase]) {
      const starting = !started.routes;
      started.routes = true;
      phases.routes = "running";
      if (stepRoutes(Math.min(before + Math.min(12, stockBudgetMs, ms), ends[previousPhase]))) {
        settled.routes = true;
        phases.routes = "complete";
      }
      if (starting || settled.routes) revision++;
      const after = now();
      // Many small batches run within one browser clock tick. Charge at least
      // one 100 μs tick rather than forfeiting the rest of the stock turn.
      stockBudgetMs -= Math.max(0.1, after - before);
      if (after >= deadline) settleDeadline();
      return terminal;
    }
    const previousState = previousPhase && phases[previousPhase];
    const priorProjection = previousPhase === "roadmap" ? projection.snapshot() : undefined;
    const gpRevision = gpJob?.revision ?? 0;
    const petRevision = petJob?.revision ?? 0;
    const routeRevision = routesSession?.overviewRevision ?? 0;
    const done = stepInitial(ms);
    if (!done && previousPhase === "gp" && gpJob && gpRevision !== gpJob.revision) {
      updateGp(gpJob.snapshot());
      plan = withCurrentAdvice(plan, gpResult, petResult);
    }
    if (!done && previousPhase === "pets" && petJob && petRevision !== petJob.revision) {
      petResult = petJob.snapshot();
      plan = withCurrentAdvice(plan, gpResult, petResult);
    }
    const elapsed = Math.max(0, now() - before);
    // A single supplier expansion can overrun its requested slice. Account
    // for the time it actually used, still yielding every stock batch.
    if (ranking && !settled.routes && previousPhase === order[index] && ms > 0) {
      stockBudgetMs = elapsed || Math.min(12, ms);
    }
    if (priorProjection && priorProjection !== projection.snapshot()) revision++;
    // Indexing and the first funded baseline are prerequisites, not detour search time.
    if ((previousPhase === "roadmap" && !priorProjection?.capePending) || previousPhase === "gp" || previousPhase === "pets") {
      if (chargeRounds(previousPhase, elapsed).changed) revision++;
    }
    if (previousPhase !== order[index] || (previousPhase && phases[previousPhase] !== previousState) ||
      gpRevision !== (gpJob?.revision ?? 0) || petRevision !== (petJob?.revision ?? 0) ||
      routeRevision !== (routesSession?.overviewRevision ?? 0) || done) revision++;
    return done;
  }

  function refineBatch(ms: number): boolean {
    if (!terminal) return stepBatch(ms) && !order.some((phase) => !settled[phase]);
    if (!(ms > 0)) return !order.some((phase) => !settled[phase]);
    let phase: typeof order[number] | undefined;
    if (!settled.methods) {
      phase = "methods";
    } else if (supplyPriority && !settled.gp) {
      phase = "gp";
    } else {
      for (let n = 0; n < order.length; n++) {
        const candidate = order[refineIndex++ % order.length]!;
        if (!settled[candidate]) { phase = candidate; break; }
      }
    }
    if (!phase) return true;

    const before = now();
    const slice = Math.min(12, ms);
    const pricing = phase === "roadmap" && projection.snapshot().capePending;
    let done = false;
    let changed = phases[phase] !== "running";
    phases[phase] = "running";
    started[phase] = true;
    switch (phase) {
      case "roadmap": {
        const prior = projection.snapshot();
        done = projection.stepBatch(slice);
        plan = projection.snapshot();
        changed ||= prior !== plan;
        break;
      }
      case "methods":
        done = methodsJob.stepBatch(slice);
        break;
      case "gp": {
        gpJob ??= createGpComparisonJob(snapshot, methodsJob!.methods, config);
        const prior = gpJob.revision;
        done = gpJob.stepBatch(slice);
        changed ||= prior !== gpJob.revision;
        if (changed || done) updateGp(gpJob.snapshot());
        break;
      }
      case "pets": {
        petJob ??= createPetFarmJob(snapshot, methodsJob!.methods, config);
        const prior = petJob.revision;
        done = petJob.stepBatch(slice);
        changed ||= prior !== petJob.revision;
        if (changed || done) petResult = petJob.snapshot();
        break;
      }
      case "routes": {
        const session = overviewSession()!;
        const prior = session.overviewRevision;
        done = stepRoutes(before + slice);
        changed ||= prior !== session.overviewRevision;
        break;
      }
    }
    const elapsed = Math.max(0, now() - before);
    if (!pricing && (phase === "roadmap" || phase === "gp" || phase === "pets")) {
      const result = chargeRounds(phase, elapsed);
      changed ||= result.changed;
      if (result.stable && !done) {
        settled[phase] = true;
        phases[phase] = "partial";
        changed = true;
      }
    }
    if (done) {
      settled[phase] = true;
      phases[phase] = "complete";
      changed = true;
    }
    if (settled.gp) supplyPriority = false;
    plan = { ...withCurrentAdvice(plan, gpResult, petResult), unlocksPending: false, advicePending: false };
    if (changed) revision++;
    return !order.some((key) => !settled[key]);
  }

  return {
    initialPlan,
    get activePhase() { return terminal ? undefined : order[index]; },
    get canRefine() { return order.some((phase) => !settled[phase]); },
    get methodsReady() { return settled.methods; },
    get suppliesReady() { return settled.methods && settled.gp; },
    get revision() { return revision + (routesSession?.overviewRevision ?? 0); },
    prioritizeSupplies() { supplyPriority = true; },
    takePets() {
      if (started.pets || settled.pets) return false;
      petsDelegated = true;
      settled.pets = true;
      phases.pets = "complete";
      revision++;
      if (!terminal && order[index] === "pets") {
        index++;
        promoteNext();
      }
      return true;
    },
    returnPets() {
      if (!petsDelegated) return;
      petsDelegated = false;
      settled.pets = false;
      phases.pets = "pending";
      revision++;
    },
    stepBatch,
    refineBatch,
    snapshot() {
      const visiblePlan = phases.roadmap === "running" && started.roadmap
        ? { ...withCurrentAdvice(projection.snapshot(), gpResult, petResult), unlocksPending: !terminal }
        : plan;
      return structuredClone({ plan: visiblePlan, skills: routesSession?.overviewSkills() ?? skills, phases });
    },
    analysis(goal) {
      const session = overviewSession();
      if (!session) throw new Error("Method indexing did not finish; analysis is unavailable.");
      if (goal.kind === "supplies" && !settled.gp) {
        throw new Error("GP comparison has not settled; supply analysis is unavailable.");
      }
      return session.analysis(goal);
    },
  };
}

/** Start a fast Base Game completion baseline followed by unlocks and current-save advice. */
export function createCompletionPlanJob(
  snapshot: CompletionSnapshot,
  config: EstimatorConfig,
  options?: CreateCompletionPlanOptions,
): CompletionPlanJob {
  const methodsJob = createCurrentMethodsJob(snapshot, config);
  return createPlanAdviceJob(snapshot, config, createCompletionProjectionJob(snapshot, config, { methods: methodsJob }), methodsJob, options?.onStage);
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
