import type { SimModifiers, SimulateSkillResult } from "./mastery-sim.ts";
import {
  BASE_GAME_MASTERY_CAP,
  BASE_GAME_SKILL_CAP,
  effectiveDoublingMultiplier,
  masteryFormulaCounts,
  masteryTokenPoolXpPerAction,
  masteryXpPerAction,
  modifyInterval,
  modifyXp,
  TOWNSHIP_PASSIVE_TICK_SECONDS,
  xpForLevel,
  xpRemaining,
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

const FARMING_ID = "melvorD:Farming";
const TOWNSHIP_ID = "melvorD:Township";
const POOL_FLOOR_PCT = 95;

type FarmCategory = "melvorD:Allotment" | "melvorD:Herb" | "melvorD:Tree";

const PLOT_UNLOCK_LEVELS: Record<FarmCategory, readonly number[]> = {
  "melvorD:Allotment": [1, 1, 1, 10, 20, 30, 40, 50, 60, 70, 80, 90],
  "melvorD:Herb": [5, 5, 15, 35, 45, 55, 65, 75, 85],
  "melvorD:Tree": [15, 30, 60, 80],
};

function inferFarmCategory(act: MasteryActionSnapshot): FarmCategory {
  if (act.category === "melvorD:Herb") return "melvorD:Herb";
  if (act.category === "melvorD:Tree") return "melvorD:Tree";
  if (act.category === "melvorD:Allotment") return "melvorD:Allotment";
  const lower = act.id.toLowerCase();
  if (lower.includes("herb")) return "melvorD:Herb";
  if (lower.includes("logs") || lower.includes("apple") || lower.includes("tree")) return "melvorD:Tree";
  return "melvorD:Allotment";
}

function plotsAvailableForCategory(
  snapshot: CompletionSnapshot,
  cat: FarmCategory,
  level: number
): number {
  const catLevels =
    cat === "melvorD:Allotment"
      ? snapshot.farmingCatalog?.plotUnlockLevels?.allotment
      : cat === "melvorD:Herb"
        ? snapshot.farmingCatalog?.plotUnlockLevels?.herb
        : snapshot.farmingCatalog?.plotUnlockLevels?.tree;
  const levels = catLevels && catLevels.length > 0 ? catLevels : PLOT_UNLOCK_LEVELS[cat];
  const byLevel = levels.filter((req) => req <= level).length;
  const snapPlots = snapshot.farmingPlotsByCategory;
  if (snapPlots) {
    const live =
      cat === "melvorD:Allotment"
        ? snapPlots.allotment
        : cat === "melvorD:Herb"
          ? snapPlots.herb
          : snapPlots.tree;
    if (live > 0) return Math.max(live, byLevel);
  }
  const fallbackScale = Math.max(0.25, Math.min(1, snapshot.farmingPlotCount / 25));
  return Math.max(1, Math.round(byLevel * fallbackScale));
}

function farmingOfflineLagHours(dailyUptimeHours = 24): number {
  const clamped = Math.max(1, Math.min(24, dailyUptimeHours));
  const offlineGap = 24 - clamped;
  if (offlineGap <= 0) return 0;
  // Renewal-theory expected wait: probability harvest finishes offline = offlineGap/24, avg wait = offlineGap/2.
  return (offlineGap * offlineGap) / 48;
}

function harvestMetricsForCrop(params: {
  snapshot: CompletionSnapshot;
  skill: SkillSnapshot;
  act: MasteryActionSnapshot;
  cat: FarmCategory;
  mods: SimModifiers;
  masteryLevel: number;
  poolXp: number;
  effectiveSkillLevel?: number;
  totalCurrentMasteryLevels?: number;
  dailyUptimeHours?: number;
}): {
  growthHours: number;
  baseGrowthHours: number;
  harvestQty: number;
  xpPerHarvest: number;
  actionMxpPerHarvest: number;
  poolMxpPerHarvest: number;
} {
  const { snapshot, skill, act, cat, mods, masteryLevel, effectiveSkillLevel, totalCurrentMasteryLevels, dailyUptimeHours = 24 } = params;
  const intPct =
    skill.intervalModPct +
    mods.globalIntervalPct +
    (mods.skillIntervalBonusPct[FARMING_ID] ?? 0);
  const flatMs = skill.flatIntervalModMs + (mods.skillFlatIntervalMs[FARMING_ID] ?? 0);
  const rawGrowth = act.growthMs ?? act.baseIntervalMs ?? 7_200_000;
  const growthMs = Math.max(
    60_000,
    modifyInterval(rawGrowth, intPct, flatMs, snapshot.globalModifiers.halveSkillInterval)
  );

  // Weird Gloop (+20% harvest) is standard cheap upkeep once affordable; its 100% survival needs no
  // special case — compost value 100 already yields 50 + 100/2 = 100 below.
  const gloopDef = snapshot.farmingCatalog?.composts?.find((c) => c.id === "melvorD:Weird_Gloop");
  const gloopCost =
    snapshot.shopCatalog?.find((p) => p.containsItemIds.includes("melvorD:Weird_Gloop"))?.gpCost ?? 750;
  const hasGloop = (snapshot.items["melvorD:Weird_Gloop"]?.bankQty ?? 0) > 0 || snapshot.gp >= gloopCost * 20;
  const gloopYieldPct = hasGloop ? (gloopDef?.harvestBonus ?? 20) : 0;
  const gloopCompostVal = hasGloop ? (gloopDef?.compostValue ?? 100) : 0;
  // Live game source (crop survival): chance = 50 + compostLevel / 2, forced to 100% by the
  // `farmingCropsCannotDie` modifier. No mastery/pool immunities exist in the game.
  const cantDie = (snapshot.globalModifiers.farmingCropsCannotDiePct ?? 0) > 0;
  const survival = cantDie ? 1 : (50 + gloopCompostVal / 2) / 100;
  const doubling = effectiveDoublingMultiplier(
    skill.doublingPct +
      mods.globalDoublingPct +
      (mods.skillDoublingBonusPct[FARMING_ID] ?? 0)
  );
  const catMeta = snapshot.farmingCatalog?.categories?.[cat];
  const harvestMult = catMeta?.harvestMultiplier ?? (cat === "melvorD:Tree" ? 1 : 2);
  // Melvor Farming mastery raises max harvest quantity by floor(masteryLevel/10) * harvestMultiplier for Allotments/Herbs.
  const baseQty =
    cat === "melvorD:Tree"
      ? Math.max(1, act.productQty)
      : Math.max(1, act.productQty) + Math.floor(masteryLevel / 10) * 0.5 * harvestMult;
  const extraYieldPct = skill.primaryQtyPct + mods.farmingYieldBonusPct + gloopYieldPct;
  const harvestQty = Math.max(
    1,
    baseQty * (1 + Math.max(0, extraYieldPct) / 100) * doubling * survival
  );

  const scaleXP = catMeta?.scaleXPWithQuantity ?? (cat !== "melvorD:Tree");
  const xpPct =
    skill.xpModPct +
    mods.globalSkillXpPct +
    mods.nonCombatSkillXpPct +
    (mods.skillXpBonusPct[FARMING_ID] ?? 0);
  // Dead trees yield 0 XP; scaleXP crops already multiply by harvestQty (which includes survival).
  const xpBase = scaleXP ? act.baseXp * harvestQty : act.baseXp * survival;
  const xpPerHarvest = Math.max(1, modifyXp(xpBase, xpPct, snapshot.globalModifiers.halveSkillXp));

  // Exact Melvor `Farming.harvestPlot`: (growthTime * harvestQuantity) / category.masteryXPDivider.
  const divider = catMeta?.masteryXPDivider ?? (cat === "melvorD:Tree" ? 10 : 3);
  const effIntervalMs = (growthMs * harvestQty) / divider;
  // Shared game-faithful formula inputs (rates.masteryFormulaCounts).
  const counts = masteryFormulaCounts(skill);
  const totalCurrent = totalCurrentMasteryLevels ?? counts.totalCurrentLevels;

  const mxp = masteryXpPerAction({
    unlockedActions: counts.unlockedActions,
    totalCurrentMasteryLevels: totalCurrent,
    trueMaxMasteryLevels: counts.trueTotalActions * BASE_GAME_MASTERY_CAP,
    trueTotalActions: counts.trueTotalActions,
    actionMasteryLevel: masteryLevel,
    modifiedIntervalMs: effIntervalMs,
    masteryXpModPct:
      skill.masteryXpModPct +
      mods.globalMasteryXpPct +
      (mods.skillMasteryBonusPct[FARMING_ID] ?? 0),
    skillLevel: effectiveSkillLevel ?? skill.level,
    halveMasteryXp: snapshot.globalModifiers.halveMasteryXp,
  });

  const baseGrowthHours = growthMs / 3_600_000;
  const checkInLag = Math.min(baseGrowthHours, farmingOfflineLagHours(dailyUptimeHours));

  return {
    growthHours: baseGrowthHours + checkInLag,
    baseGrowthHours,
    harvestQty,
    xpPerHarvest,
    actionMxpPerHarvest: mxp.actionMasteryXp,
    poolMxpPerHarvest: mxp.poolMasteryXp,
  };
}

/**
 * Returns the highest passive Farming Mastery XP per wall-clock hour across all crops/trees.
 */
export function bestFarmingMasteryXpPerWallHour(
  snapshot: CompletionSnapshot,
  mods: SimModifiers
): { mxpPerWallHour: number; currentXp: number } {
  const farm = snapshot.skills[FARMING_ID];
  if (!farm || farm.masteryActions.length === 0) {
    return { mxpPerWallHour: 3_200_000, currentXp: 0 };
  }
  let bestRate = 0;
  let bestCurrentXp = 0;
  for (const act of farm.masteryActions) {
    const cat = inferFarmCategory(act);
    const plots = plotsAvailableForCategory(snapshot, cat, Math.max(farm.level, 99));
    const m = harvestMetricsForCrop({
      snapshot,
      skill: farm,
      act,
      cat,
      mods,
      masteryLevel: Math.max(act.masteryLevel, 99),
      poolXp: farm.baseMasteryPoolCap,
    });
    const rate = (m.actionMxpPerHarvest * plots) / Math.max(0.1, m.growthHours);
    if (rate > bestRate) {
      bestRate = rate;
      bestCurrentXp = act.masteryXp;
    }
  }
  return {
    mxpPerWallHour: bestRate > 0 ? bestRate : 3_200_000,
    currentXp: bestCurrentXp,
  };
}

/**
 * Estimates concurrent Lv -> targetLevel Farming wall-clock and tiny click time
 * across parallel Allotment, Herb, and Tree plots.
 */
export function simulateFarmingLeveling(
  snapshot: CompletionSnapshot,
  skill: SkillSnapshot,
  mods: SimModifiers,
  targetLevel: number = BASE_GAME_SKILL_CAP,
  dailyUptimeHours = 24
): { activeHours: number; wallHours: number } {
  const goal = Math.min(BASE_GAME_SKILL_CAP, Math.max(1, targetLevel));
  if (skill.level >= goal) return { activeHours: 0, wallHours: 0 };

  const brackets = [1, 20, 40, 60, 75, 90, 99];
  let cursorXp = skill.xp;
  const endXp = xpForLevel(goal);
  let wallHours = 0;
  let baseWallHours = 0;

  for (let i = 0; i < brackets.length - 1; i += 1) {
    const segEnd = Math.min(endXp, xpForLevel(brackets[i + 1]!));
    if (cursorXp >= segEnd) continue;
    const segXp = segEnd - cursorXp;
    const midLvl = Math.max(skill.level, Math.floor((brackets[i]! + brackets[i + 1]!) / 2));

    let totalXpPerHourAllCats = 0;
    let totalBaseXpPerHourAllCats = 0;
    const xpMult =
      1 +
      (skill.xpModPct + mods.globalSkillXpPct + mods.nonCombatSkillXpPct + (mods.skillXpBonusPct[FARMING_ID] ?? 0)) / 100;
    for (const cat of ["melvorD:Allotment", "melvorD:Herb", "melvorD:Tree"] as const) {
      const plots = plotsAvailableForCategory(snapshot, cat, midLvl);
      let bestCatXpHr = 0;
      let bestCatBaseXpHr = 0;
      let anyInCat = false;
      for (const act of skill.masteryActions) {
        if (inferFarmCategory(act) !== cat) continue;
        anyInCat = true;
        if (act.levelReq > midLvl) continue;
        const m = harvestMetricsForCrop({
          snapshot,
          skill,
          act,
          cat,
          mods,
          masteryLevel: Math.max(act.masteryLevel, Math.min(80, midLvl)),
          poolXp: skill.masteryPoolXp,
          effectiveSkillLevel: midLvl,
          dailyUptimeHours,
        });
        const rate = (m.xpPerHarvest / m.growthHours) * plots;
        if (rate > bestCatXpHr) {
          bestCatXpHr = rate;
          bestCatBaseXpHr = (m.xpPerHarvest / m.baseGrowthHours) * plots;
        }
      }
      if (!anyInCat) {
        // Fallback rate per category when mock test snapshots omit Herb/Tree recipes.
        const fallbackPerPlot = cat === "melvorD:Tree" ? 7500 : cat === "melvorD:Herb" ? 1200 : 1400;
        bestCatXpHr = plots * fallbackPerPlot * Math.max(0.25, xpMult);
        bestCatBaseXpHr = bestCatXpHr;
      }
      totalXpPerHourAllCats += bestCatXpHr;
      totalBaseXpPerHourAllCats += bestCatBaseXpHr;
    }

    const effectiveRate = Math.max(4_000, totalXpPerHourAllCats);
    const effectiveBaseRate = Math.max(4_000, totalBaseXpPerHourAllCats);
    wallHours += segXp / effectiveRate;
    baseWallHours += segXp / effectiveBaseRate;
    cursorXp = segEnd;
  }

  return {
    activeHours: Math.min(2, baseWallHours * 0.008),
    wallHours,
  };
}

function expectedNetSeedsPerHarvest(seedCost: number, masteryLevel: number, returnSeeds: boolean): number {
  if (!returnSeeds) return seedCost;
  const M = masteryLevel / 15 + (masteryLevel >= 99 ? 1.4 : 0);
  if (M <= 1) return seedCost;
  const k = Math.floor(M + 0.5);
  const expectedReturn = (k * (M - k / 2)) / M;
  return Math.max(0, seedCost - expectedReturn);
}

/**
 * Simulates parallel Farming Mastery 99 across Allotment, Herb, and Tree plot categories,
 * pooling excess Farming pool XP onto the slowest remaining category bottleneck.
 */
export function simulateFarmingMastery(params: {
  snapshot: CompletionSnapshot;
  skill: SkillSnapshot;
  mods: SimModifiers;
  bankBudget?: Map<string, number>;
  unitHours?: Map<string, number>;
  dailyUptimeHours?: number;
}): SimulateSkillResult {
  const { snapshot, skill, mods, dailyUptimeHours = 24 } = params;
  const target99 = xpForLevel(BASE_GAME_MASTERY_CAP);
  const baseCap = Math.max(1, skill.baseMasteryPoolCap);
  const helpfulFarmCps = (skill.poolBonuses ?? []).filter((b) =>
    b.modifiers.some(
      (e) =>
        (e.modifierId === "melvorD:masteryXP" && e.value > 0) ||
        (e.modifierId === "melvorD:skillInterval" && e.value < 0) ||
        (e.modifierId === "melvorD:farmingCropsCannotDie" && e.value > 0) ||
        (e.modifierId === "melvorD:basePrimaryProductQuantity" && e.value > 0) ||
        (e.modifierId === "melvorD:skillItemDoublingChance" && e.value > 0)
    )
  );
  const poolFloorPct =
    skill.poolBonuses && skill.poolBonuses.length > 0
      ? helpfulFarmCps.length > 0
        ? Math.max(...helpfulFarmCps.map((c) => c.percent))
        : 0
      : POOL_FLOOR_PCT;
  const poolFloor = baseCap * (poolFloorPct / 100);
  const effLvl = Math.max(skill.level, 90);
  // Live `masteryTokenChance` already bakes in the player's current modifiers (the snapshot capture
  // itself carries the /185 game formula as its fallback). Mirror mastery-sim exactly: scale the
  // realm-based chance to the modeled unlocked-action ratio so expansion-realm inflation cannot
  // over-credit base-game token rolls, then apply the counterfactual off-item delta. An explicit
  // 0 means genuinely zero.
  const pacingCounts = masteryFormulaCounts(skill);
  const liveTokenChancePct = skill.masteryTokenChancePct;
  const currentOffItemPct = snapshot.globalModifiers.offItemChancePct;
  const simOffItemPct = currentOffItemPct + mods.offItemChancePct;
  const rescaledTokenChancePct =
    liveTokenChancePct > 0 && skill.realmUnlockedMasteryActions > 0
      ? (liveTokenChancePct * pacingCounts.unlockedActions) / skill.realmUnlockedMasteryActions
      : 0;
  const tokenChancePct =
    rescaledTokenChancePct > 0
      ? (rescaledTokenChancePct * (1 + simOffItemPct / 100)) / Math.max(1e-9, 1 + currentOffItemPct / 100)
      : 0;
  const tokenPoolPerHarvest = masteryTokenPoolXpPerAction({
    chancePct: tokenChancePct,
    // The /185 fallback's game basis is the realm-unlocked count; never inflate it past the capture.
    realmUnlockedActions:
      skill.realmUnlockedMasteryActions > 0 ? skill.realmUnlockedMasteryActions : pacingCounts.unlockedActions,
    offItemChancePct: simOffItemPct,
    baseMasteryPoolCap: baseCap,
    flatMasteryTokens: snapshot.globalModifiers.flatMasteryTokens,
  });
  const avgTotalCurrentMastery = Math.round(
    (pacingCounts.totalCurrentLevels + pacingCounts.trueTotalActions * BASE_GAME_MASTERY_CAP) / 2
  );

  interface CropWork {
    act: MasteryActionSnapshot;
    cat: FarmCategory;
    startLevel: number;
    xpNeeded: number;
    harvestsNeeded: number;
    growthHoursPerPlotHarvest: number;
    mxpPerHarvest: number;
    poolPerHarvest: number;
    poolGenerated: number;
    netSeedsNeeded: number;
    harvestQtyPerHarvest: number;
  }

  const cropsByCat: Record<FarmCategory, CropWork[]> = {
    "melvorD:Allotment": [],
    "melvorD:Herb": [],
    "melvorD:Tree": [],
  };
  const initialPool = skill.masteryPoolXp;
  let totalPoolNeeded = 0;

  for (const act of skill.masteryActions) {
    const startXp = Math.max(act.masteryXp, xpForLevel(act.masteryLevel));
    const startLevel = Math.min(BASE_GAME_MASTERY_CAP, Math.max(act.masteryLevel, xpToLevel(startXp)));
    const xpNeeded = Math.max(0, target99 - startXp);
    if (xpNeeded <= 0) continue;

    const cat = inferFarmCategory(act);
    const catMeta = snapshot.farmingCatalog?.categories?.[cat];
    const returnSeeds = catMeta?.returnSeeds ?? cat !== "melvorD:Tree";
    const seedCost = act.seedCostQty ?? act.inputs[0]?.quantity ?? (cat === "melvorD:Allotment" ? 3 : cat === "melvorD:Herb" ? 2 : 1);

    const segBounds = [startLevel, 50, 80, 99].filter((lvl, idx, arr) => lvl >= startLevel && (idx === 0 || lvl > arr[idx - 1]!));
    let harvestsNeeded = 0;
    let poolGenerated = 0;
    let netSeedsNeeded = 0;
    let weightedGrowthH = 0;
    let weightedQty = 0;
    let cursorXp = startXp;
    for (let i = 0; i < segBounds.length - 1; i += 1) {
      const segEndXp = Math.min(target99, xpForLevel(segBounds[i + 1]!));
      if (cursorXp >= segEndXp) continue;
      const segXp = segEndXp - cursorXp;
      const segMidLvl = Math.min(98, Math.floor((segBounds[i]! + segBounds[i + 1]!) / 2));
      const m = harvestMetricsForCrop({
        snapshot,
        skill,
        act,
        cat,
        mods,
        masteryLevel: segMidLvl,
        poolXp: initialPool,
        effectiveSkillLevel: BASE_GAME_SKILL_CAP,
        totalCurrentMasteryLevels: avgTotalCurrentMastery,
        dailyUptimeHours,
      });
      const h = segXp / Math.max(1, m.actionMxpPerHarvest);
      harvestsNeeded += h;
      poolGenerated += h * (m.poolMxpPerHarvest + tokenPoolPerHarvest);
      netSeedsNeeded += h * expectedNetSeedsPerHarvest(seedCost, segMidLvl, returnSeeds);
      weightedGrowthH += h * m.growthHours;
      weightedQty += h * m.harvestQty;
      cursorXp = segEndXp;
    }
    const avgGrowthH = harvestsNeeded > 0 ? weightedGrowthH / harvestsNeeded : 2;
    const avgMxp = harvestsNeeded > 0 ? xpNeeded / harvestsNeeded : 1000;
    const avgPool = harvestsNeeded > 0 ? poolGenerated / harvestsNeeded : 250;
    const avgQty = harvestsNeeded > 0 ? weightedQty / harvestsNeeded : Math.max(1, act.productQty);

    cropsByCat[cat].push({
      act,
      cat,
      startLevel,
      xpNeeded,
      harvestsNeeded,
      growthHoursPerPlotHarvest: avgGrowthH,
      mxpPerHarvest: avgMxp,
      poolPerHarvest: avgPool,
      poolGenerated,
      netSeedsNeeded,
      harvestQtyPerHarvest: avgQty,
    });
    totalPoolNeeded += xpNeeded;
  }

  const catPlots: Record<FarmCategory, number> = {
    "melvorD:Allotment": plotsAvailableForCategory(snapshot, "melvorD:Allotment", effLvl),
    "melvorD:Herb": plotsAvailableForCategory(snapshot, "melvorD:Herb", effLvl),
    "melvorD:Tree": plotsAvailableForCategory(snapshot, "melvorD:Tree", effLvl),
  };

  // Excess pool above optimal floor reduces total wall time by shaving the slowest category bottleneck.
  // Pool XP generated while below `poolFloor` refills the pool up to `poolFloor` before spending.
  let totalGeneratedPool = 0;
  for (const cat of ["melvorD:Allotment", "melvorD:Herb", "melvorD:Tree"] as const) {
    for (const c of cropsByCat[cat]) {
      totalGeneratedPool += c.poolGenerated;
    }
  }
  let poolSpendable = Math.max(0, initialPool + totalGeneratedPool - poolFloor);
  const poolTargets: MasteryPoolTarget[] = [];
  const wallByCat: Record<FarmCategory, number> = {
    "melvorD:Allotment": 0,
    "melvorD:Herb": 0,
    "melvorD:Tree": 0,
  };

  const recomputeCatWall = (cat: FarmCategory): number => {
    const plots = Math.max(1, catPlots[cat]);
    let totalPlotHours = 0;
    for (const c of cropsByCat[cat]) {
      totalPlotHours += (c.xpNeeded / Math.max(1, c.mxpPerHarvest)) * c.growthHoursPerPlotHarvest;
    }
    wallByCat[cat] = totalPlotHours / plots;
    return wallByCat[cat];
  };

  recomputeCatWall("melvorD:Allotment");
  recomputeCatWall("melvorD:Herb");
  recomputeCatWall("melvorD:Tree");

  const FARM_CATS: FarmCategory[] = ["melvorD:Allotment", "melvorD:Herb", "melvorD:Tree"];
  // Spend pool iteratively on highest-wall-time-per-pool-XP crops in the current bottleneck category,
  // debiting pool XP that skipped harvests will no longer generate.
  const spentByAction = new Map<string, number>();
  for (let guard = 0; guard < 120 && poolSpendable > 1000; guard += 1) {
    const bottleneckCat = [...FARM_CATS].sort(
      (a, b) => wallByCat[b] - wallByCat[a]
    )[0]!;
    if (wallByCat[bottleneckCat] <= 0.01) break;
    const nextCrop = [...cropsByCat[bottleneckCat]]
      .filter((c) => c.xpNeeded > 0)
      .sort(
        (a, b) =>
          b.growthHoursPerPlotHarvest / Math.max(1, b.mxpPerHarvest) -
          a.growthHoursPerPlotHarvest / Math.max(1, a.mxpPerHarvest)
      )[0];
    if (!nextCrop) break;
    const poolRatio = nextCrop.poolGenerated / Math.max(1, nextCrop.xpNeeded);
    const maxAffordableSpend = poolSpendable / (1 + Math.max(0, poolRatio));
    const spend = Math.min(maxAffordableSpend, nextCrop.xpNeeded);
    if (spend <= 1) break;
    const fracSkipped = spend / Math.max(1, nextCrop.xpNeeded);
    const lostPool = nextCrop.poolGenerated * fracSkipped;
    nextCrop.xpNeeded -= spend;
    nextCrop.poolGenerated = Math.max(0, nextCrop.poolGenerated - lostPool);
    poolSpendable = Math.max(0, poolSpendable - spend - lostPool);
    spentByAction.set(nextCrop.act.id, (spentByAction.get(nextCrop.act.id) ?? 0) + spend);
    recomputeCatWall(bottleneckCat);
  }

  for (const cat of FARM_CATS) {
    for (const c of cropsByCat[cat]) {
      const sp = spentByAction.get(c.act.id);
      if (sp && sp > 0) {
        const endXp = Math.max(c.act.masteryXp, xpForLevel(c.startLevel)) + sp;
        const toLvl = Math.min(BASE_GAME_MASTERY_CAP, xpToLevel(endXp));
        poolTargets.push({
          actionId: c.act.id,
          actionName: c.act.name,
          fromLevel: c.startLevel,
          toLevel: toLvl,
          poolXpSpent: sp,
          reason: "Reduces parallel Farming bottleneck wall time.",
        });
      }
    }
  }
  poolTargets.sort((a, b) => b.poolXpSpent - a.poolXpSpent);

  const stepsWithWall: Array<{ step: MasteryActionStep; wallH: number }> = [];
  const produced = new Map<string, number>();
  let missingSeedsTotal = 0;
  let activeSeedGatherHours = 0;
  for (const cat of FARM_CATS) {
    const plots = Math.max(1, catPlots[cat]);
    for (const c of cropsByCat[cat]) {
      if (c.xpNeeded <= 0) continue;
      const harvestsLeft = c.xpNeeded / Math.max(1, c.mxpPerHarvest);
      if (c.act.productId) {
        produced.set(c.act.productId, (produced.get(c.act.productId) ?? 0) + harvestsLeft * c.harvestQtyPerHarvest);
      }
      const wallH = (harvestsLeft * c.growthHoursPerPlotHarvest) / plots;
      const seedId = c.act.seedItemId ?? c.act.inputs[0]?.itemId;
      const bankedSeeds = seedId ? (snapshot.items[seedId]?.bankQty ?? 0) : 0;
      const ratioLeft = c.harvestsNeeded > 0 ? harvestsLeft / c.harvestsNeeded : 1;
      const seedsNeed = Math.ceil(c.netSeedsNeeded * ratioLeft);
      if (seedsNeed > bankedSeeds) {
        const missing = seedsNeed - bankedSeeds;
        missingSeedsTotal += missing;
        activeSeedGatherHours += missing * (seedId ? (params.unitHours?.get(seedId) ?? 0.003) : 0.003);
      }

      stepsWithWall.push({
        wallH,
        step: {
          actionId: c.act.id,
          actionName: c.act.name,
          fromLevel: c.startLevel,
          toLevel: BASE_GAME_MASTERY_CAP,
          actionsCount: Math.ceil(harvestsLeft),
          activeHours: Math.min(0.25, wallH * 0.008),
          gatherHours: 0,
          usesBankedInputs: bankedSeeds >= seedsNeed,
          reason: `Runs in ${plots} parallel ${cat.replace("melvorD:", "")} plots (~${Math.round(wallH)}h wall).`,
        },
      });
    }
  }
  stepsWithWall.sort((a, b) => b.wallH - a.wallH);
  const steps = stepsWithWall.map((w) => w.step);

  const totalWallHours = Math.max(
    wallByCat["melvorD:Allotment"],
    wallByCat["melvorD:Herb"],
    wallByCat["melvorD:Tree"]
  );
  const totalActiveHours = Math.min(2, totalWallHours * 0.008) + activeSeedGatherHours;
  const first = steps[0];
  const spentNames = poolTargets.slice(0, 3).map((p) => p.actionName);
  const finalPoolPct = Math.min(100, (Math.max(skill.masteryPoolXp, poolFloor) / baseCap) * 100);

  const plan: SkillMasteryPlan = {
    skillId: skill.id,
    skillName: skill.name,
    currentPoolPct: Math.min(100, (skill.masteryPoolXp / baseCap) * 100),
    targetPoolPct: finalPoolPct,
    remainingActionsCount: skill.masteryActions.filter((a) => a.masteryLevel < 99).length,
    totalActiveHours,
    totalWallHours,
    totalGatherHours: 0,
    nextActionSummary: first
      ? `Farm ${first.actionName} (Lv ${first.fromLevel}→${first.toLevel}) in ${catPlots[inferFarmCategory(skill.masteryActions.find((a) => a.id === first.actionId) ?? { id: first.actionId, name: first.actionName, levelReq: 1, masteryLevel: 1, masteryXp: 0, baseIntervalMs: 7200000, baseXp: 10, productQty: 5, inputs: [] })]} parallel plots`
      : totalPoolNeeded > 0
        ? "Spend Farming Mastery Pool XP to 99 remaining crops."
        : "All base game actions are already at Mastery 99.",
    poolSummary:
      totalPoolNeeded === 0
        ? "Nothing left to spend."
        : `Allotment (${catPlots["melvorD:Allotment"]}), Herb (${catPlots["melvorD:Herb"]}), & Tree (${catPlots["melvorD:Tree"]}) grow in parallel; ${poolFloorPct > 0 ? `keep pool >${poolFloorPct}% & spend excess` : "spend pool XP immediately"}${spentNames.length > 0 ? ` on ${spentNames.join(", ")}` : ""}.`,
    whyNote:
      totalWallHours > 1
        ? `Bottleneck plot category sets Farming wall time (~${Math.round(wallByCat["melvorD:Tree"])}h Tree, ~${Math.round(wallByCat["melvorD:Allotment"])}h Allotment, ~${Math.round(wallByCat["melvorD:Herb"])}h Herb).`
        : undefined,
    supplyWarning:
      missingSeedsTotal > 50
        ? `Low on some seeds (~${missingSeedsTotal.toLocaleString()} more needed via Bird Nests / Thieving Farmers).`
        : undefined,
    poolTargets,
    steps,
  };

  return {
    plan,
    consumed: new Map(),
    produced,
    residualActiveHours: totalActiveHours,
    residualWallHours: totalWallHours,
    residualGatherHours: 0,
    finalPoolPct,
    reachedTarget: true,
  };
}

/** Per-batch wall time, inputs, expected outputs and XP for one crop across the available plots. */
export interface FarmingCropBatch {
  plots: number;
  growthHours: number;
  baseGrowthHours: number;
  harvestQty: number;
  xpPerHarvest: number;
  actionMxpPerHarvest: number;
  poolMxpPerHarvest: number;
  seedItemId?: string;
  seedCostQty: number;
  netSeedsPerHarvest: number;
}

/** Current harvest outputs, XP, seed need and elapsed growth time for one crop across available plots. */
export function currentFarmingCropBatch(
  snapshot: CompletionSnapshot,
  skill: SkillSnapshot,
  act: MasteryActionSnapshot,
  mods: SimModifiers,
  dailyUptimeHours = 24
): FarmingCropBatch | undefined {
  const cat = inferFarmCategory(act);
  const plots = plotsAvailableForCategory(snapshot, cat, skill.level);
  if (!(plots > 0)) return undefined;
  const metrics = harvestMetricsForCrop({
    snapshot,
    skill,
    act,
    cat,
    mods,
    masteryLevel: act.masteryLevel,
    poolXp: skill.masteryPoolXp,
    dailyUptimeHours,
  });
  const catMeta = snapshot.farmingCatalog?.categories?.[cat];
  const returnSeeds = catMeta?.returnSeeds ?? cat !== "melvorD:Tree";
  const seedCostQty = Math.max(1, act.seedCostQty ?? act.inputs[0]?.quantity ?? 1);
  const seedItemId = act.seedItemId ?? act.inputs[0]?.itemId;
  const netSeedsPerHarvest = expectedNetSeedsPerHarvest(seedCostQty, act.masteryLevel, returnSeeds);
  return {
    plots,
    growthHours: metrics.growthHours,
    baseGrowthHours: metrics.baseGrowthHours,
    harvestQty: metrics.harvestQty,
    xpPerHarvest: metrics.xpPerHarvest,
    actionMxpPerHarvest: metrics.actionMxpPerHarvest,
    poolMxpPerHarvest: metrics.poolMxpPerHarvest,
    ...(seedItemId ? { seedItemId } : {}),
    seedCostQty,
    netSeedsPerHarvest,
  };
}

/** Shared Township XP multiplier from live skill, Education, health and halving modifiers. */
export function townshipXpMultiplier(
  snapshot: CompletionSnapshot,
  skill: SkillSnapshot,
  mods: SimModifiers
): number {
  const eduScale = 1 + Math.max(0, snapshot.townshipCatalog?.educationPct ?? 0) / 100;
  const healthScale = Math.max(0.25, Math.min(1, (snapshot.townshipCatalog?.healthPct ?? 100) / 100));
  const rawXpPct =
    skill.xpModPct +
    mods.globalSkillXpPct +
    mods.nonCombatSkillXpPct +
    (mods.skillXpBonusPct[TOWNSHIP_ID] ?? 0);
  return (
    Math.max(0.25, 1 + rawXpPct / 100) *
    (snapshot.globalModifiers.halveSkillXp ? 0.5 : 1) *
    eduScale *
    healthScale
  );
}

/** Current hourly Township tick XP, tax GP and passive attention. */
export function currentTownshipTick(
  snapshot: CompletionSnapshot,
  skill: SkillSnapshot,
  mods: SimModifiers
): { xp: number; gp: number; activityHours: number } {
  const population = Math.max(
    400,
    snapshot.townshipPopulation ??
      (skill.level >= 90 ? 22_000 : Math.max(800, skill.level * 240))
  );
  return {
    xp: population * townshipXpMultiplier(snapshot, skill, mods),
    gp: Math.max(0, snapshot.townshipGpPerHour ?? 0),
    activityHours: 0.0005,
  };
}

/**
 * Township progression using live population, Education, Happiness, Health, and Skill XP modifiers.
 */
export function simulateTownshipProgression(
  snapshot: CompletionSnapshot,
  skill: SkillSnapshot,
  mods: SimModifiers,
  targetLevel: number = BASE_GAME_SKILL_CAP
): { activeHours: number; wallHours: number } {
  const goal = Math.min(BASE_GAME_SKILL_CAP, Math.max(1, targetLevel));
  if (skill.level >= goal) return { activeHours: 0, wallHours: 0 };

  const currentPop = Math.max(
    400,
    snapshot.townshipPopulation ??
      (skill.level >= 90 ? 22_000 : Math.max(800, skill.level * 240))
  );
  const xpMult = townshipXpMultiplier(snapshot, skill, mods);
  const housing = snapshot.townshipCatalog?.housingBuildings;
  const brackets = [1, 20, 40, 60, 80, 99];
  let cursorXp = skill.xp;
  const endXp = xpForLevel(goal);
  let ticksNeeded = 0;
  for (let i = 0; i < brackets.length - 1; i += 1) {
    const segEnd = Math.min(endXp, xpForLevel(brackets[i + 1]!));
    if (cursorXp >= segEnd) continue;
    const segXp = segEnd - cursorXp;
    const midLvl = Math.max(skill.level, Math.floor((brackets[i]! + brackets[i + 1]!) / 2));
    let bracketPop: number;
    if (housing && housing.length > 0) {
      const unlockedTier =
        midLvl >= 90 ? 7 : midLvl >= 75 ? 6 : midLvl >= 60 ? 5 : midLvl >= 45 ? 4 : midLvl >= 30 ? 3 : midLvl >= 15 ? 2 : 1;
      const cap = housing
        .filter((b) => b.tier <= unlockedTier)
        .reduce((s, b) => s + b.popPerBuilding * b.maxUpgrades * b.biomeCount, 0);
      bracketPop = Math.max(currentPop, Math.round(cap * 0.55));
    } else {
      bracketPop =
        skill.level >= 95
          ? currentPop
          : Math.max(currentPop, Math.min(24_000, currentPop + (midLvl - skill.level) * 280));
    }
    ticksNeeded += segXp / Math.max(400, bracketPop * xpMult);
    cursorXp = segEnd;
  }
  return {
    activeHours: Math.min(0.5, ticksNeeded * 0.0005),
    wallHours: (ticksNeeded * TOWNSHIP_PASSIVE_TICK_SECONDS) / 3600,
  };
}
