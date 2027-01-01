import type { SimModifiers, SimulateSkillResult } from "./mastery-sim.ts";
import {
  BASE_GAME_MASTERY_CAP, BASE_GAME_SKILL_CAP, effectiveDoublingMultiplier,
  masteryFormulaCounts, masteryXpPerAction, modifyInterval, modifyXp, unlockedMasteryActions, xpForLevel, xpToLevel,
} from "./rates.ts";
import type { CompletionSnapshot, MasteryActionSnapshot, SkillSnapshot } from "./types.ts";

const FARMING = "melvorD:Farming";
const TOWNSHIP = "melvorD:Township";
export const FARMING_PROJECTION_BLOCKER = "Further Farming projection needs an unchanged setup and funded seed replacement; recheck after any gear, pet, pool-spending or plot change.";
export const TOWNSHIP_PROJECTION_BLOCKER = "After the next Township update, recheck population, health, building efficiencies, season, and timer before estimating another payment; deterioration and repairs can change it.";
const TOWNSHIP_CURRENT_BLOCKER = "The next Township payment needs a valid active timer, known population, supported season, worship, and XP modifiers; do not assume a payout or funded repairs.";

type PassiveProjection = { activeHours: number; wallHours: number; blocker?: undefined } |
  { blocker: string; activeHours?: undefined; wallHours?: undefined };

/** One import-time event; never replay after advancing or changing the snapshot. */
export interface PassiveEvent {
  kind: "township" | "harvest" | "growth" | "plant";
  skillId: string;
  wallHours: number;
  instruction: string;
  xp?: number;
  reaches99: boolean;
  actionId?: string;
  plotId?: string;
  productId?: string;
  quantity?: number;
  actionMasteryXp?: number;
  poolMasteryXp?: number;
  /** Full upfront planting budget, debited once; unverified preservation is not credited. */
  inputs?: Readonly<Record<string, number>>;
}

const POTATO_SEED = "melvorD:Potato_Seed";
const COMPOST = "melvorD:Compost";
const FIRST_ALLOTMENT = "melvorD:AllotmentPlot1";
const SEEDS_ONLY = { [POTATO_SEED]: 3 } as const;
const WITH_COMPOST = { ...SEEDS_ONLY, [COMPOST]: 5 } as const;
const POTATO_REPEAT_BLOCKER = `Repeating Potatoes needs consistent skill and mastery XP, pool capacity and all realm unlocks. ${FARMING_PROJECTION_BLOCKER}`;

// farming-crossings.md: mastery contributes a fractional flat base. Round once,
// after percentage bonuses but before the category multiplier.
function harvestQuantity(mastery: number, bonus: number, multiplier: number): number {
  const pct = bonus + (mastery === 99 ? 20 : 0);
  return Math.floor((5 + 0.4 * mastery) * (1 + pct / 100)) * multiplier;
}

function poolAt(skill: SkillSnapshot, pool: number, fraction: number): boolean {
  return skill.baseMasteryPoolCap > 0 && pool >= skill.baseMasteryPoolCap * fraction;
}

function protectedCrop(skill: SkillSnapshot, mastery: number, pool: number): boolean {
  return mastery >= 50 || poolAt(skill, pool, 0.25);
}

function potatoQuantity(skill: SkillSnapshot, mastery: number, pool: number): number {
  return harvestQuantity(mastery, poolAt(skill, pool, 0.5) ? 5 : 0, 2);
}

type SavedPlot = NonNullable<CompletionSnapshot["farmingSavedPlots"]>[number];

function knownPotatoCrop(plot: SavedPlot, skill: SkillSnapshot, mastery: number): plot is SavedPlot & { growthSeconds: number } {
  // The pool and mastery may have changed since planting. Use the original
  // duration for the award, not a fresh interval computed at import.
  if (plot.growthSeconds !== 7200 && plot.growthSeconds !== 6480 &&
    !(plot.growthSeconds === 5760 && mastery === 99)) return false;
  if (plot.compostId === COMPOST && plot.compostLevel === 100) return true;
  return !plot.compostId && plot.compostLevel === 0 &&
    (plot.state === 3 || protectedCrop(skill, mastery, skill.masteryPoolXp));
}

function potatoMastery(skill: SkillSnapshot, level: number, mastery: number, levels: number,
  pool: number, seconds: number, quantity: number) {
  const total = skill.realmTotalMasteryActions;
  const reward = masteryXpPerAction({
    unlockedActions: unlockedMasteryActions(skill, level), totalCurrentMasteryLevels: levels,
    trueMaxMasteryLevels: total * BASE_GAME_MASTERY_CAP, trueTotalActions: total,
    actionMasteryLevel: mastery, modifiedIntervalMs: seconds * quantity / 3,
    masteryXpModPct: poolAt(skill, pool, 0.1) ? 5 : 0, skillLevel: level,
  });
  reward.poolMasteryXp = Math.min(skill.effectiveMasteryPoolCap, pool + reward.poolMasteryXp) - pool;
  return reward;
}

function canAdvancePotatoes(skill: SkillSnapshot, action: MasteryActionSnapshot): boolean {
  const total = skill.realmTotalMasteryActions;
  return total > 0 && skill.realmMasteryUnlockLevels?.length === total &&
    skill.realmUnlockedMasteryActions > 0 && skill.realmCurrentMasteryLevels >= total + action.masteryLevel - 1 &&
    skill.baseMasteryPoolCap === total * 500_000 && skill.effectiveMasteryPoolCap >= skill.masteryPoolXp &&
    skill.masteryPoolXp >= 0 &&
    xpToLevel(skill.xp) === skill.level && xpToLevel(action.masteryXp) === action.masteryLevel;
}

/** Snapshot stock is usable only when lock and task reservations are completely captured. */
function plantingStock(snapshot: CompletionSnapshot, stock?: Readonly<Record<string, number>>) {
  if (!snapshot.lockedItemIds || snapshot.lockedItemIds.includes(POTATO_SEED)) return undefined;
  const available: Record<string, number> = {
    [POTATO_SEED]: stock ? stock[POTATO_SEED] ?? 0 : snapshot.items[POTATO_SEED]?.bankQty ?? 0,
    [COMPOST]: stock ? stock[COMPOST] ?? 0 : snapshot.items[COMPOST]?.bankQty ?? 0,
  };
  if (snapshot.lockedItemIds.includes(COMPOST)) available[COMPOST] = 0;
  if (!stock) {
    const tasks = snapshot.townshipCatalog?.incompleteTasks;
    if (!tasks || snapshot.townshipCatalog?.incompleteTasksCount !== tasks.length) return undefined;
    for (const task of tasks) for (const goal of task.itemGoals) {
      if (goal.itemId === POTATO_SEED || goal.itemId === COMPOST) {
        available[goal.itemId] = Number.isSafeInteger(goal.quantity) && goal.quantity >= 0
          ? Math.max(0, available[goal.itemId]! - goal.quantity) : 0;
      }
    }
  }
  return available;
}

function payPlanting(available: Record<string, number> | undefined, natural: boolean) {
  if (!available || !Number.isSafeInteger(available[POTATO_SEED]) || available[POTATO_SEED]! < 3) return undefined;
  if (!natural) {
    if (!Number.isSafeInteger(available[COMPOST]) || available[COMPOST]! < 5) return undefined;
    available[COMPOST]! -= 5;
  }
  available[POTATO_SEED]! -= 3;
  return natural ? SEEDS_ONLY : WITH_COMPOST;
}

function plantInstruction(natural: boolean): string {
  return natural ? `Plant three Potato Seeds on ${FIRST_ALLOTMENT} without Compost.`
    : `Apply five Compost and plant three Potato Seeds on ${FIRST_ALLOTMENT}.`;
}

function plainPotatoRewards(
  snapshot: CompletionSnapshot, skill: SkillSnapshot, mods: SimModifiers, potato: MasteryActionSnapshot,
): boolean {
  return snapshot.isSupportedMode && skill.unlocked && snapshot.standardPlantingCost === true &&
    snapshot.gamemodeId === "melvorD:Standard" &&
    potato.category === "melvorD:Allotment" && potato.levelReq <= skill.level &&
    potato.baseXp === 8 && potato.productId === "melvorD:Potatoes" &&
    (potato.growthMs ?? potato.baseIntervalMs) === 7_200_000 &&
    (potato.seedItemId ?? potato.inputs[0]?.itemId) === POTATO_SEED &&
    (potato.seedCostQty ?? potato.inputs[0]?.quantity) === 3 &&
    skill.xpModPct === 0 && skill.masteryXpModPct === (poolAt(skill, skill.masteryPoolXp, 0.1) ? 5 : 0) &&
    skill.primaryQtyPct === (poolAt(skill, skill.masteryPoolXp, 0.5) ? 5 : 0) &&
    (snapshot.globalModifiers.farmingCropsCannotDiePct ?? 0) === (poolAt(skill, skill.masteryPoolXp, 0.25) ? 1 : 0) &&
    skill.flatPrimaryQty === 0 && skill.doublingPct === 0 && skill.preservationPct === 0 &&
    mods.globalDoublingPct === 0 && (mods.skillDoublingBonusPct[FARMING] ?? 0) === 0 &&
    !mods.skillDoubleItemsFlag[FARMING] && (mods.skillFlatBasePrimaryQty[FARMING] ?? 0) === 0 &&
    (mods.skillFlatAdditionalPrimaryQty[FARMING] ?? 0) === 0 && (mods.skillAdditionalProductPct[FARMING] ?? 0) === 0 &&
    mods.globalPreservationPct === 0 && (mods.skillPreservationBonusPct[FARMING] ?? 0) === 0 &&
    mods.farmingYieldBonusPct === 0 && mods.globalSkillXpPct === 0 && mods.nonCombatSkillXpPct === 0 &&
    (mods.skillXpBonusPct[FARMING] ?? 0) === 0 && mods.globalMasteryXpPct === 0 &&
    (mods.skillMasteryBonusPct[FARMING] ?? 0) === 0 && !snapshot.globalModifiers.halveSkillXp &&
    !snapshot.globalModifiers.halveMasteryXp && Object.keys(snapshot.activePotions ?? {}).length === 0 &&
    !snapshot.activeSummoningSynergyKey;
}

/** Describe one import-time event. Provided stock must exclude reserved items. */
export function nextPassiveEvent(
  snapshot: CompletionSnapshot, skill: SkillSnapshot, mods: SimModifiers,
  stock?: Readonly<Record<string, number>>, targetLevel = BASE_GAME_SKILL_CAP,
): PassiveEvent | undefined {
  if (!snapshot.isSupportedMode || !skill.unlocked) return undefined;
  if (skill.id === TOWNSHIP) {
    const clock = snapshot.townshipSavedClock;
    if (!clock?.active || !clock.created || !clock.populationKnown || clock.maxTicks !== 72_000 ||
      !Number.isSafeInteger(clock.ticksLeft) || clock.ticksLeft < 1 || clock.ticksLeft > clock.maxTicks ||
      !Number.isSafeInteger(clock.seasonTicksRemaining) || clock.seasonTicksRemaining! < 1 ||
      (clock.seasonTicksRemaining === 1 && clock.season !== "melvorF:Spring") ||
      clock.worship !== "melvorD:None" || snapshot.gamemodeId !== "melvorD:Standard" ||
      !["melvorF:Spring", "melvorF:Summer"].includes(clock.season ?? "") ||
      skill.xpModPct !== 0 || mods.globalSkillXpPct !== 0 || mods.nonCombatSkillXpPct !== 0 ||
      (mods.skillXpBonusPct[TOWNSHIP] ?? 0) !== 0 || snapshot.globalModifiers.halveSkillXp ||
      !Number.isSafeInteger(snapshot.townshipPopulation) || snapshot.townshipPopulation! < 0) return undefined;
    const xp = snapshot.townshipPopulation!;
    return { kind: "township", skillId: skill.id, wallHours: clock.ticksLeft * 50 / 3_600_000,
      instruction: `Wait ${clock.ticksLeft * 50} ms for one Township update without repairs, construction, or modifier changes; check the town again afterwards.`,
      xp, reaches99: skill.level < 99 && skill.xp + xp > xpForLevel(99) };
  }
  if (skill.id !== FARMING) return undefined;
  const plots = snapshot.farmingSavedPlots ?? [];
  const targetXp = xpForLevel(Math.min(BASE_GAME_SKILL_CAP, Math.max(1, targetLevel)));
  const potato = skill.masteryActions.find((action) => action.id === "melvorD:Potatoes");
  const plainPotato = potato && plainPotatoRewards(snapshot, skill, mods, potato);
  const grown = plots.find((plot) => plot.state === 3);
  if (grown) {
    const act = skill.masteryActions.find((a) => a.id === grown.plantedId);
    const instruction = `Harvest grown ${grown.id}${act ? ` (${act.name})` : ""}; replanting requires separately funded seeds.`;
    const basic = { kind: "harvest" as const, skillId: skill.id, wallHours: 0, instruction,
      reaches99: false, plotId: grown.id, actionId: act?.id };
    if (!act || !plainPotato || act.id !== potato?.id || !knownPotatoCrop(grown, skill, act.masteryLevel)) return basic;
    const quantity = potatoQuantity(skill, act.masteryLevel, skill.masteryPoolXp);
    const harvestXp = 8 * quantity;
    const reward = canAdvancePotatoes(skill, act) ? potatoMastery(skill, skill.level, act.masteryLevel,
      skill.realmCurrentMasteryLevels, skill.masteryPoolXp, grown.growthSeconds, quantity) : undefined;
    const natural = protectedCrop(skill, reward ? xpToLevel(act.masteryXp + reward.actionMasteryXp) : act.masteryLevel,
      skill.masteryPoolXp + (reward?.poolMasteryXp ?? 0));
    const inputs = grown.id === FIRST_ALLOTMENT && skill.level < targetLevel && skill.xp + harvestXp <= targetXp
      ? payPlanting(plantingStock(snapshot, stock), natural) : undefined;
    const xp = harvestXp + (inputs ? 8 : 0);
    return { ...basic, xp, quantity, productId: act.productId, ...reward,
      ...(inputs ? { inputs, instruction: `${instruction} ${plantInstruction(natural)}` } : {}),
      reaches99: skill.level < 99 && skill.xp + xp > xpForLevel(99) };
  }
  const empty = plots.find((plot) => plot.id === FIRST_ALLOTMENT && plot.state === 1 &&
    !plot.plantedId && !plot.compostId && plot.compostLevel === 0 && plot.growthSeconds === 0);
  if (empty && plainPotato && potato && skill.level < targetLevel) {
    const natural = protectedCrop(skill, potato.masteryLevel, skill.masteryPoolXp);
    const inputs = payPlanting(plantingStock(snapshot, stock), natural);
    if (inputs) return { kind: "plant", skillId: skill.id, wallHours: 0, plotId: empty.id, actionId: potato.id,
      instruction: `${plantInstruction(natural)} Check the crop after its growth timer.`,
      inputs, xp: 8, reaches99: skill.level < 99 && skill.xp + 8 > xpForLevel(99) };
  }
  const growing = plots.filter((plot) => plot.state === 2);
  if (!growing.length || growing.some((plot) => !plot.timer ||
    !Number.isSafeInteger(plot.timer.ticksLeft) || !Number.isSafeInteger(plot.timer.maxTicks) ||
    plot.timer.ticksLeft <= 0 || plot.timer.ticksLeft > plot.timer.maxTicks)) return undefined;
  const plot = growing.reduce((a, b) => a.timer!.ticksLeft <= b.timer!.ticksLeft ? a : b);
  const ms = plot.timer!.ticksLeft * 50;
  return { kind: "growth", skillId: skill.id, wallHours: ms / 3_600_000, plotId: plot.id,
    actionId: plot.plantedId, reaches99: false,
    instruction: `Wait ${ms} ms for ${plot.id}${plot.plantedId ? ` (${plot.plantedId})` : ""}; check survival and harvest only if grown.` };
}

export interface PassiveStretch {
  events: PassiveEvent[];
  wallHours: number;
  reachedTarget: boolean;
  blocker?: string;
}

/**
 * Return an ordered, evidence-bounded stretch. Event wallHours are incremental:
 * a harvest happens after its growth event, not at import.
 */
export function passiveStretch(
  snapshot: CompletionSnapshot, skill: SkillSnapshot, mods: SimModifiers,
  stock?: Readonly<Record<string, number>>, targetLevel = BASE_GAME_SKILL_CAP,
): PassiveStretch {
  const target = Math.min(BASE_GAME_SKILL_CAP, Math.max(1, targetLevel));
  const targetXp = xpForLevel(target);
  if (skill.level >= target) return { events: [], wallHours: 0, reachedTarget: true };
  const fallback = (blocker: string): PassiveStretch => {
    const first = nextPassiveEvent(snapshot, skill, mods, stock, target);
    if (skill.id === TOWNSHIP && !first) blocker = TOWNSHIP_CURRENT_BLOCKER;
    const reachedTarget = !!first && first.xp !== undefined && skill.xp + first.xp > targetXp;
    return { events: first ? [first] : [], wallHours: first?.wallHours ?? 0,
      reachedTarget, ...(reachedTarget ? {} : { blocker }) };
  };
  if (skill.id === TOWNSHIP) {
    return fallback(TOWNSHIP_PROJECTION_BLOCKER);
  }
  if (skill.id !== FARMING) return fallback(FARMING_PROJECTION_BLOCKER);

  const plots = snapshot.farmingSavedPlots ?? [];
  const plot = plots.find((p) => p.id === FIRST_ALLOTMENT);
  const action = skill.masteryActions.find((a) => a.id === "melvorD:Potatoes");
  const empty = plot?.state === 1;
  const growing = plot?.state === 2;
  const grown = plot?.state === 3;
  const savedCrop = growing || grown;
  if (!plot || !action || !(empty || savedCrop) || plots.some((p) => p !== plot && (p.state === 2 || p.state === 3)) ||
    (empty && (plot.plantedId || plot.compostId || plot.compostLevel !== 0 || plot.growthSeconds !== 0)) ||
    (savedCrop && (plot.plantedId !== action.id || !knownPotatoCrop(plot, skill, action.masteryLevel))) ||
    (growing && (!plot.timer || !Number.isSafeInteger(plot.timer.ticksLeft) ||
      plot.timer.maxTicks !== plot.growthSeconds! * 20 || plot.timer.ticksLeft < 1 || plot.timer.ticksLeft > plot.timer.maxTicks))) {
    return fallback(`A Potato stretch requires a single unmodified first allotment and a valid timer for a growing crop. ${FARMING_PROJECTION_BLOCKER}`);
  }
  if (!plainPotatoRewards(snapshot, skill, mods, action)) {
    return fallback(`The plain Potato reward or ordinary planting modifiers are not established; recheck them before projecting a harvest. ${FARMING_PROJECTION_BLOCKER}`);
  }

  const advance = canAdvancePotatoes(skill, action);
  if (!advance && !growing) return fallback(POTATO_REPEAT_BLOCKER);
  const available = advance ? plantingStock(snapshot, stock) : undefined;
  let mastery = action.masteryLevel;
  let masteryXp = action.masteryXp;
  let pool = skill.masteryPoolXp;
  let levels = skill.realmCurrentMasteryLevels;
  const events: PassiveEvent[] = [];
  let xp = skill.xp;
  let wallHours = 0;
  let state: "empty" | "growing" | "grown" = empty ? "empty" : growing ? "growing" : "grown";
  // Preserve a funded composted series; switch to seed-only when it is safe
  // and the original series no longer has five Compost available.
  const preferCompost = !protectedCrop(skill, mastery, pool) || (savedCrop && plot.compostId === COMPOST);
  const finish = (blocker?: string): PassiveStretch => ({
    events, wallHours, reachedTarget: xp > targetXp, ...(blocker ? { blocker } : {}),
  });
  for (;;) {
    // Saved crops retain their planting duration. Subsequent plants use the
    // mastery and pool earned at the preceding harvest, not at this one's end.
    const natural = protectedCrop(skill, mastery, pool);
    const seconds = state === "empty"
      ? 7200 - (mastery === 99 ? 720 : 0) - (poolAt(skill, pool, 0.95) ? 720 : 0)
      : plot.growthSeconds!;
    if (state === "empty") {
      const useNatural = natural && !(preferCompost && Number.isSafeInteger(available?.[COMPOST]) && available![COMPOST]! >= 5);
      const inputs = payPlanting(available, useNatural);
      if (!inputs)
        return finish(`Reserve three Potato Seeds${natural ? "" : " and five Compost"} for the next planting after locks and task reservations; do not count expected seed returns.`);
      xp += 8;
      events.push({ kind: "plant", skillId: FARMING, plotId: FIRST_ALLOTMENT, actionId: action.id,
        wallHours: 0, xp: 8, inputs, reaches99: xp > xpForLevel(99),
        instruction: plantInstruction(useNatural) });
      if (xp > targetXp) return finish();
      state = "growing";
      if (snapshot.standardPotatoGrowth !== true ||
        skill.intervalModPct !== (poolAt(skill, skill.masteryPoolXp, 0.95) ? -10 : 0) ||
        skill.flatIntervalModMs !== 0 || mods.globalIntervalPct !== 0 ||
        (mods.skillIntervalBonusPct[FARMING] ?? 0) !== 0 || (mods.skillFlatIntervalMs[FARMING] ?? 0) !== 0 ||
        snapshot.globalModifiers.halveSkillInterval)
        return finish("Check the new Potato growth timer before estimating its harvest; the unmodified interval is not established.");
    }
    if (state === "growing") {
      const ticks = growing && events.length === 0 ? plot.timer!.ticksLeft : seconds * 20;
      const hours = ticks * 50 / 3_600_000;
      wallHours += hours;
      events.push({ kind: "growth", skillId: FARMING, plotId: FIRST_ALLOTMENT, actionId: action.id,
        wallHours: hours, reaches99: false,
        instruction: `Wait ${ticks * 50} ms for ${FIRST_ALLOTMENT}; ${natural ? mastery >= 50 ? "crop mastery" : "the 25% pool checkpoint" : "five Compost"} guarantees survival under the recorded conditions.` });
    }
    const quantity = potatoQuantity(skill, mastery, pool);
    const reward = advance ? potatoMastery(skill, xpToLevel(xp), mastery, levels, pool, seconds, quantity) : undefined;
    const harvestXp = 8 * quantity;
    xp += harvestXp;
    events.push({ kind: "harvest", skillId: FARMING, plotId: FIRST_ALLOTMENT, actionId: action.id,
      wallHours: 0, xp: harvestXp, quantity, productId: action.productId, ...reward,
      reaches99: xp > xpForLevel(99), instruction: `Harvest the grown ${FIRST_ALLOTMENT} Potatoes.` });
    if (xp > targetXp) return finish();
    if (!reward) return finish(POTATO_REPEAT_BLOCKER);
    pool += reward.poolMasteryXp;
    masteryXp += reward.actionMasteryXp;
    const nextMastery = xpToLevel(masteryXp);
    levels += nextMastery - mastery;
    mastery = nextMastery;
    state = "empty";
  }
}

/** Saved timers describe the import instant, not a clock advanced by simulated work. */
function farmingImportBlocker(snapshot: CompletionSnapshot): string {
  const plots = snapshot.farmingSavedPlots ?? [];
  const grown = plots.filter((plot) => plot.state === 3);
  if (grown.length) {
    return `At import, harvest grown ${grown.map((plot) => plot.id).join(", ")} first. ${FARMING_PROJECTION_BLOCKER}`;
  }
  const growing = plots.filter((plot) => plot.state === 2);
  if (growing.length) {
    if (growing.some((plot) => !plot.timer || !Number.isSafeInteger(plot.timer.ticksLeft) || plot.timer.ticksLeft <= 0)) {
      return `At import, a growing plot has no usable active timer; its next growth check is unknown. ${FARMING_PROJECTION_BLOCKER}`;
    }
    const ticks = Math.min(...growing.map((plot) => plot.timer!.ticksLeft));
    const next = growing.filter((plot) => plot.timer!.ticksLeft === ticks).map((plot) => plot.id).join(", ");
    return `At import, wait ${ticks * 50} ms (${ticks} ${ticks === 1 ? "tick" : "ticks"}) for the next growth check on ${next}; survival is not established. ${FARMING_PROJECTION_BLOCKER}`;
  }
  return FARMING_PROJECTION_BLOCKER;
}

export function simulateFarmingLeveling(
  snapshot: CompletionSnapshot, skill: SkillSnapshot, mods: SimModifiers,
  targetLevel: number = BASE_GAME_SKILL_CAP, _dailyUptimeHours = 24,
): PassiveProjection {
  const target = Math.min(BASE_GAME_SKILL_CAP, Math.max(1, targetLevel));
  if (skill.level >= target) return { activeHours: 0, wallHours: 0 };
  const stretch = passiveStretch(snapshot, skill, mods, undefined, target);
  if (stretch.reachedTarget) return { activeHours: 0, wallHours: stretch.wallHours };
  const event = nextPassiveEvent(snapshot, skill, mods, undefined, target);
  if ((event?.kind === "harvest" || event?.kind === "plant") &&
    event.xp !== undefined && skill.xp + event.xp > xpForLevel(target))
    return { activeHours: 0, wallHours: event.wallHours };
  if (stretch.blocker && (stretch.events.length > 1 || stretch.blocker.startsWith("Reserve three Potato Seeds") ||
    stretch.blocker.startsWith("Check the new Potato growth timer"))) {
    const instructions = stretch.events.slice(0, 3).map((step) => step.instruction).join(" ");
    if (stretch.events.length > 3)
      return { blocker: `${instructions} Recheck after each harvest. ${stretch.blocker}` };
    return { blocker: instructions ? `${instructions} ${stretch.blocker}` : stretch.blocker };
  }
  return { blocker: farmingImportBlocker(snapshot) };
}

/** Retain genuine completion as zero; never treat unsupported future harvests as completed. */
export function simulateFarmingMastery(params: {
  snapshot: CompletionSnapshot; skill: SkillSnapshot; mods: SimModifiers;
  bankBudget?: Map<string, number>; unitHours?: Map<string, number>; dailyUptimeHours?: number;
}): SimulateSkillResult {
  const { skill, snapshot } = params;
  const threshold = xpForLevel(BASE_GAME_MASTERY_CAP);
  const remaining = skill.masteryActions.filter((action) =>
    action.hasMastery !== false && action.masteryLevel < BASE_GAME_MASTERY_CAP && action.masteryXp <= threshold);
  const cap = skill.baseMasteryPoolCap;
  const currentPct = cap > 0 ? Math.min(100, skill.masteryPoolXp * 100 / cap) : 0;
  const poolTargets = [];
  let pool = skill.masteryPoolXp;
  // A pool purchase targets T + 1, even though ordinary fractional gains
  // only need to exceed T. Spend after training, never across a priced harvest.
  for (const action of remaining) {
    const cost = threshold + 1 - action.masteryXp;
    if (!skill.unlocked || !snapshot.isSupportedMode || !(cost <= pool)) break;
    pool -= cost;
    poolTargets.push({
      actionId: action.id, actionName: action.name, fromLevel: action.masteryLevel, toLevel: BASE_GAME_MASTERY_CAP,
      poolXpSpent: cost, reason: "Finish with existing pool XP; recheck checkpoint bonuses before further training.",
    });
  }
  const blocked = poolTargets.length !== remaining.length;
  const targetPct = blocked || !(cap > 0) ? currentPct : Math.min(100, pool * 100 / cap);
  return {
    plan: {
      skillId: skill.id, skillName: skill.name, totalActiveHours: 0, totalGatherHours: 0, totalWallHours: 0,
      remainingActionsCount: remaining.length, currentPoolPct: currentPct, targetPoolPct: targetPct,
      steps: [], poolTargets: blocked ? [] : poolTargets,
      nextActionSummary: blocked ? "Farming mastery projection unavailable."
        : poolTargets.length ? `Spend mastery pool XP on ${poolTargets[0]!.actionName}.` : "All base game actions are already at Mastery 99.",
      poolSummary: blocked ? "Future pool earnings are not established."
        : poolTargets.length ? "The current pool covers all remaining Farming masteries." : "Nothing left to spend.",
      ...(blocked ? { supplyWarning: simulateFarmingLeveling(snapshot, skill, params.mods).blocker ??
        "Further Farming mastery requires verified harvests and funded planting." } : {}),
    },
    residualActiveHours: 0, residualGatherHours: 0, residualWallHours: 0,
    consumed: new Map(), produced: new Map(), finalPoolPct: targetPct, reachedTarget: !blocked,
  };
}

export interface FarmingCropBatch {
  plots: number; growthHours: number; baseGrowthHours: number; harvestQty: number;
  xpPerHarvest: number; plantingXp: number; actionMxpPerHarvest: number; poolMxpPerHarvest: number;
  seedItemId?: string; seedCostQty: number; netSeedsPerHarvest: number;
  blocker: string;
}

/** Describe a new crop only on plots captured empty, without assuming compost or seed returns. */
export function currentFarmingCropBatch(
  snapshot: CompletionSnapshot, skill: SkillSnapshot, act: MasteryActionSnapshot,
  mods: SimModifiers, dailyUptimeHours = 24,
): FarmingCropBatch | undefined {
  const cat = act.category;
  const empty = snapshot.farmingEmptyPlotsByCategory;
  const plots = cat === "melvorD:Allotment" ? empty?.allotment : cat === "melvorD:Herb" ? empty?.herb :
    cat === "melvorD:Tree" ? empty?.tree : undefined;
  if (!plots || act.levelReq > skill.level || !(act.growthMs ?? act.baseIntervalMs)) return undefined;
  const seedItemId = act.seedItemId ?? act.inputs[0]?.itemId;
  if (!seedItemId) return undefined;
  const seedCostQty = act.seedCostQty ?? act.inputs[0]?.quantity ?? (cat === "melvorD:Allotment" ? 3 : cat === "melvorD:Herb" ? 2 : 1);
  const pct = skill.intervalModPct + mods.globalIntervalPct + (mods.skillIntervalBonusPct[FARMING] ?? 0) -
    (act.masteryLevel === 99 ? 10 : 0);
  const flat = skill.flatIntervalModMs + (mods.skillFlatIntervalMs[FARMING] ?? 0);
  const growthMs = Math.max(60_000, modifyInterval(act.growthMs ?? act.baseIntervalMs, pct, flat, snapshot.globalModifiers.halveSkillInterval));
  const baseGrowthHours = growthMs / 3_600_000;
  const gap = 24 - Math.max(1, Math.min(24, dailyUptimeHours));
  const growthHours = baseGrowthHours + Math.min(baseGrowthHours, gap * gap / 48);
  const survival = act.masteryLevel >= 50 ||
    (skill.baseMasteryPoolCap > 0 && skill.masteryPoolXp >= skill.baseMasteryPoolCap * 0.25) ||
    (snapshot.globalModifiers.farmingCropsCannotDiePct ?? 0) > 0 ? 1 : 0.5;
  const quantity = harvestQuantity(act.masteryLevel, skill.primaryQtyPct + mods.farmingYieldBonusPct,
    cat === "melvorD:Tree" ? 30 : 2);
  const doubling = effectiveDoublingMultiplier(skill.doublingPct + mods.globalDoublingPct + (mods.skillDoublingBonusPct[FARMING] ?? 0));
  const harvestQty = Math.max(0, quantity * doubling * survival);
  const xpPct = skill.xpModPct + mods.globalSkillXpPct + mods.nonCombatSkillXpPct + (mods.skillXpBonusPct[FARMING] ?? 0);
  const plantingXp = cat === "melvorD:Tree" ? 0 : modifyXp(act.baseXp, xpPct, snapshot.globalModifiers.halveSkillXp);
  const harvestXp = modifyXp(act.baseXp * (cat === "melvorD:Tree" ? survival : harvestQty), xpPct, snapshot.globalModifiers.halveSkillXp);
  // Harvest mastery sees planting XP, but not the harvest's own skill XP.
  const level = plantingXp > 0 && skill.level < BASE_GAME_SKILL_CAP
    ? Math.max(skill.level, xpToLevel(skill.xp + plantingXp)) : skill.level;
  const counts = masteryFormulaCounts(skill);
  const unlockedActions = level === skill.level ? counts.unlockedActions : unlockedMasteryActions(skill, level);
  // Mastery scales linearly with the actual payout; the pool cap does not.
  // Price an undoubled surviving crop, then cap each outcome separately.
  const mxp = masteryXpPerAction({
    unlockedActions, totalCurrentMasteryLevels: counts.totalCurrentLevels,
    trueMaxMasteryLevels: counts.trueTotalActions * BASE_GAME_MASTERY_CAP, trueTotalActions: counts.trueTotalActions,
    actionMasteryLevel: act.masteryLevel, modifiedIntervalMs: growthMs / 1000 * quantity /
      (snapshot.farmingCatalog?.categories?.[cat!]?.masteryXPDivider ?? (cat === "melvorD:Tree" ? 10 : 3)),
    masteryXpModPct: skill.masteryXpModPct + mods.globalMasteryXpPct + (mods.skillMasteryBonusPct[FARMING] ?? 0),
    skillLevel: level, halveMasteryXp: snapshot.globalModifiers.halveMasteryXp,
  });
  const room = Math.max(0, skill.effectiveMasteryPoolCap - skill.masteryPoolXp);
  const poolMxpPerHarvest = survival * ((2 - doubling) * Math.min(room, mxp.poolMasteryXp) +
    (doubling - 1) * Math.min(room, 2 * mxp.poolMasteryXp));
  return { plots, growthHours, baseGrowthHours, harvestQty, plantingXp, xpPerHarvest: plantingXp + harvestXp,
    actionMxpPerHarvest: mxp.actionMasteryXp * doubling * survival, poolMxpPerHarvest,
    seedItemId, seedCostQty, netSeedsPerHarvest: seedCostQty, blocker: FARMING_PROJECTION_BLOCKER };
}

/** Live current-rate multiplier; it does not predict future population or repairs. */
export function townshipXpMultiplier(snapshot: CompletionSnapshot, skill: SkillSnapshot, mods: SimModifiers): number {
  const pct = skill.xpModPct + mods.globalSkillXpPct + mods.nonCombatSkillXpPct + (mods.skillXpBonusPct[TOWNSHIP] ?? 0);
  return Math.max(0, 1 + pct / 100) * (snapshot.globalModifiers.halveSkillXp ? 0.5 : 1);
}

/** The current reading is descriptive, not evidence of a future tick's payout. */
export function currentTownshipTick(snapshot: CompletionSnapshot, skill: SkillSnapshot, mods: SimModifiers):
  { xp?: number; gp?: number; activityHours: number; blocker: string } {
  return {
    ...(snapshot.townshipPopulation !== undefined ? { xp: Math.max(0, snapshot.townshipPopulation) * townshipXpMultiplier(snapshot, skill, mods) } : {}),
    ...(snapshot.townshipGpPerHour !== undefined ? { gp: Math.max(0, snapshot.townshipGpPerHour) } : {}),
    activityHours: 0.0005, blocker: nextPassiveEvent(snapshot, skill, mods) ? TOWNSHIP_PROJECTION_BLOCKER : TOWNSHIP_CURRENT_BLOCKER,
  };
}

export function simulateTownshipProgression(
  snapshot: CompletionSnapshot, skill: SkillSnapshot, mods: SimModifiers, targetLevel: number = BASE_GAME_SKILL_CAP,
): PassiveProjection {
  const target = Math.min(BASE_GAME_SKILL_CAP, Math.max(1, targetLevel));
  if (skill.level >= target) return { activeHours: 0, wallHours: 0 };
  const event = nextPassiveEvent(snapshot, skill, mods);
  if (event?.kind === "township" && event.xp !== undefined && skill.xp + event.xp > xpForLevel(target))
    return { activeHours: 0, wallHours: event.wallHours };
  return { blocker: event ? `${event.instruction} ${TOWNSHIP_PROJECTION_BLOCKER}` : TOWNSHIP_CURRENT_BLOCKER };
}
