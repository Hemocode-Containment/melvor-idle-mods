import {
  BASE_PRESERVATION_CAP_PCT,
  SUMMONING_MARK_LEVELS,
  computeSkillPetExpectation,
  masteryFormulaCounts,
  effectiveDoublingMultiplier,
  effectivePreservationRatio,
  geometricRollQuantiles,
  markDiscoveryChancePct,
  markEquippedModifier,
  masteryXpPerAction,
  xpForLevel,
  xpRemaining,
} from "./rates.ts";
import { evaluateDetailedDungeonClear } from "./combat-sim.ts";
import { computeDepletionPenaltyHours, emptySimModifiers, simulateSkillMastery } from "./mastery-sim.ts";
import type { BankAllocation, SimModifiers } from "./mastery-sim.ts";
import type {
  AstrologyConstellationSnapshot,
  BaseItemSnapshot,
  CompletionSnapshot,
  EstimatorConfig,
  HintMetric,
  ModEffectSpec,
  NavTarget,
  SimulationFidelity,
  SkillMasteryPlan,
  UnlockRecommendation,
  UnlockRoadmapStep,
} from "./types.ts";

const FIREMAKING_SKILL_ID = "melvorD:Firemaking";
const ASTROLOGY_SKILL_ID = "melvorD:Astrology";
const FISHING_SKILL_ID = "melvorD:Fishing";
const HERBLORE_SKILL_ID = "melvorD:Herblore";
const SUMMONING_SKILL_ID = "melvorD:Summoning";
const MINING_SKILL_ID = "melvorD:Mining";
const AGILITY_SKILL_ID = "melvorD:Agility";
const FARMING_SKILL_ID = "melvorD:Farming";

export interface UnlockPlannerContext {
  snapshot: CompletionSnapshot;
  config: EstimatorConfig;
  baselineTotalExpectedHours: number;
  baselineSkillActiveTotalHours: number;
  baselineSkillHoursBySkill: Record<string, number>;
  baselineCombatSkillHours: number;
  baselineMonstersHours: number;
  baselineMasteryPlans: Map<string, SkillMasteryPlan>;
  baselineMasteryResidualBySkill: Record<string, number>;
  unitHours: Map<string, number>;
  longAlloc: BankAllocation;
  gpPerHour: number;
  activeGpFarmHours?: number;
  slayerCoinsPerHour?: number;
  roadmapOrder?: HintMetric;
  fidelityMode?: SimulationFidelity;
  initialFidelityTier?: "full" | "balanced" | "fast";
  runStartMs?: number;
  softBudgetMs?: number;
  hardCutoffMs?: number;
  evaluatePatched: (mods: SimModifiers) => number;
  evaluatePatchedWithReuse?: (mods: SimModifiers, stepReuse: unknown, deltaMods: SimModifiers) => number;
  buildReuseContext?: (mods: SimModifiers) => unknown;
  estimateSkillHours: (skillId: string, targetLevel?: number) => number;
  /** True when a combat skill's target level arrives from XP earned concurrently during remaining combat. */
  isCombatGatedArrival?: (skillId: string, targetLevel?: number) => boolean;
  estimateDungeonHours: (dungeonId: string) => number;
  estimateMonsterSeconds: (monsterId: string) => { seconds: number; isGatekeeperBlocked: boolean };
}

export type RoutedUnlockRequirement =
  | { kind: "level"; skillId: string; level: number }
  | { kind: "gp" | "slayerCoins"; quantity: number }
  | { kind: "item"; itemId: string; quantity: number; consume?: boolean }
  | { kind: "clear"; dungeonId: string; count: number }
  | { kind: "monster"; monsterId: string; count: number }
  | { kind: "mastery"; skillId: string; actionId: string; level: number }
  | { kind: "mark"; familiarId: string; count: number }
  | { kind: "townshipTasks" | "townshipBuildings" | "slayerTasks"; count: number };

export type RoutedUnlockEffect =
  | { kind: "agilityObstacle"; obstacleId: string; category: number; replacesId?: string }
  | { kind: "agilityPillar"; pillarId: string }
  | { kind: "shopPurchase"; purchaseId: string }
  | { kind: "ownedItem"; itemId: string };

export interface RoutedUnlock {
  id: string;
  name: string;
  applyModifiers: (mods: SimModifiers) => void;
  setup: string[];
  conflictGroup: string;
  /** Includes affected support skills; undefined can affect any skill. */
  skillIds?: readonly string[];
  prerequisites: readonly RoutedUnlockRequirement[];
  effects?: readonly RoutedUnlockEffect[];
  /** Applied per lead action, not a free permanent supply of charges. */
  recurring?: {
    skillIds?: readonly string[];
    items: readonly { itemId: string; quantityPerAction: number; firstActionQuantity: number }[];
  };
}

type RoutedUnlockMeta = Omit<RoutedUnlock, "id" | "name" | "applyModifiers">;

interface UnlockCandidate extends Pick<RoutedUnlock, "id" | "name" | "applyModifiers"> {
  category: string;
  routed?: RoutedUnlockMeta;
  acquisitionHours: number;
  earlyPenaltyHours: number;
  /** True when the unlock is earned mid-run and should scale savings by remaining post-unlock queue fraction. */
  scaleByRemainingFraction?: boolean;
  /** Fraction of the target grind covered by a finite consumable batch (e.g. potions). */
  rawSavingsScale?: number;
  /** Optional additive savings (hours) outside mastery-sim (e.g. faster Stardust farming). */
  rawSavingsAddonHours?: number;
  prerequisites: string[];
  actionPlan?: string[];
  actionPlanTooltips?: Array<string | undefined>;
  whyOrderNote?: string;
  prepNote?: string;
  mechanicsNoteLabel?: string;
  mechanicsNote?: string;
  rationale: string;
  navTarget: NavTarget;
  /** Optional target skill ID so cross-card prep hints (potions/synergies) can link to this unlock. */
  prepTargetSkillId?: string;
}

export function describeMasteryPlanSteps(plan: SkillMasteryPlan, verb: string, maxSteps = 4): string[] {
  const lines: string[] = [];
  plan.steps.slice(0, maxSteps).forEach((st, idx) => {
    const logsNote = st.actionsCount > 0 ? `, ~${formatCount(st.actionsCount)} actions` : "";
    lines.push(
      `${idx + 1}. ${verb} ${st.actionName} (Lv ${st.fromLevel}→${st.toLevel}${logsNote}, ~${formatHoursShort(st.activeHours + st.gatherHours)})`
    );
  });
  if (plan.steps.length > maxSteps) {
    lines.push(`…then ${plan.steps.length - maxSteps} more step${plan.steps.length - maxSteps === 1 ? "" : "s"}`);
  }
  if (plan.poolTargets.length > 0 || plan.currentPoolPct > 0) lines.push(plan.poolSummary);
  return lines;
}

function formatCount(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
  if (n >= 1_000) return `${Math.round(n / 1_000)}k`;
  return String(Math.round(n));
}

function formatHoursShort(h: number): string {
  if (!Number.isFinite(h) || h <= 0) return "0m";
  if (h < 1) return `${Math.max(1, Math.round(h * 60))}m`;
  if (h < 48) return `${h.toFixed(1).replace(/\.0$/, "")}h`;
  const totalRoundedHours = Math.round(h);
  const days = Math.floor(totalRoundedHours / 24);
  const remHours = totalRoundedHours % 24;
  return remHours > 0 ? `${days}d ${remHours}h` : `${days}d`;
}

function gpDeficitHours(ctx: UnlockPlannerContext, costGp: number): number {
  const gap = Math.max(0, costGp - ctx.snapshot.gp);
  return gap / Math.max(1, ctx.gpPerHour);
}

function shopGpCost(snapshot: CompletionSnapshot, purchaseIdOrItemId: string, fallbackGp: number): number {
  const entry = snapshot.shopCatalog?.find(
    (p) => p.id === purchaseIdOrItemId || p.containsItemIds.includes(purchaseIdOrItemId)
  );
  return entry && entry.gpCost > 0 ? entry.gpCost : fallbackGp;
}

function itemRequirements(
  costs: ReadonlyArray<{ itemId: string; quantity: number }>,
): RoutedUnlockRequirement[] {
  return costs.filter(({ quantity }) => quantity > 0).map((cost) => ({ kind: "item", ...cost, consume: true }));
}

function shopRouteRequirements(
  snapshot: CompletionSnapshot,
  purchase: NonNullable<CompletionSnapshot["shopCatalog"]>[number],
): RoutedUnlockRequirement[] | null {
  const p = purchase;
  // Township task/building and Slayer-task gates have no replayable acquisition model yet.
  if ((p.requiresTownshipTasks ?? 0) > snapshot.townshipTasksCompleted) return null;
  if ((p.requiresTownshipBuildings ?? 0) > 0 || (p.requiresSlayerTasks ?? 0) > 0) return null;
  return [
    ...(p.requiresSkillId && p.requiresSkillLevel
      ? [{ kind: "level" as const, skillId: p.requiresSkillId, level: p.requiresSkillLevel }]
      : []),
    ...(p.requiresDungeonId
      ? [{ kind: "clear" as const, dungeonId: p.requiresDungeonId, count: p.requiresDungeonCount ?? 1 }]
      : []),
    ...(p.gpCost > 0 ? [{ kind: "gp" as const, quantity: p.gpCost }] : []),
    ...(p.scCost > 0 ? [{ kind: "slayerCoins" as const, quantity: p.scCost }] : []),
    ...itemRequirements(p.itemCosts),
  ];
}

function shopRouteRequirementsForId(
  snapshot: CompletionSnapshot,
  id: string,
): RoutedUnlockRequirement[] | null {
  const purchase = snapshot.shopCatalog?.find((p) => p.id === id || p.containsItemIds.includes(id));
  return purchase ? shopRouteRequirements(snapshot, purchase) : [];
}

function shopPurchaseIdForItem(snapshot: CompletionSnapshot, itemId: string): string {
  return snapshot.shopCatalog?.find((p) => p.id === itemId || p.containsItemIds.includes(itemId))?.id ?? itemId;
}

function withRoute(
  candidate: UnlockCandidate,
  route: Omit<RoutedUnlockMeta, "conflictGroup"> & { conflictGroup?: string },
): UnlockCandidate {
  const { conflictGroup: group, ...details } = route;
  return {
    ...candidate,
    routed: { ...details, conflictGroup: group ?? conflictGroup(candidate) },
  };
}

function effectedSkills(effects: ReadonlyArray<{ skillId?: string }>): readonly string[] | undefined {
  if (effects.length === 0 || effects.some((effect) => !effect.skillId)) return undefined;
  return [...new Set(effects.map((effect) => effect.skillId!))];
}

function skillRemainingTotal(ctx: UnlockPlannerContext, skillId: string): number {
  return (
    (ctx.baselineSkillHoursBySkill[skillId] ?? 0) +
    (ctx.baselineMasteryResidualBySkill[skillId] ?? 0)
  );
}

function addSkillRec(rec: Record<string, number>, key: string, delta: number): void {
  if (delta === 0) return;
  rec[key] = (rec[key] ?? 0) + delta;
}

/** Physical ownership check: true only when at least one copy is in bank or equipped in any set. */
function hasItemInBankOrEquipped(item: BaseItemSnapshot | undefined): boolean {
  return Boolean(item && (item.bankQty > 0 || item.equipped));
}

/** Applies live parsed modifiers from `snapshot.items[itemId]` when present, falling back for minimal unit-test mocks. */
function applyItemModifiersOrFallback(
  snapshot: CompletionSnapshot,
  itemId: string,
  mods: SimModifiers,
  fallback: (m: SimModifiers) => void
): void {
  const liveMods = snapshot.items[itemId]?.modifiers;
  if (liveMods && liveMods.length > 0) {
    // Only trust live modifiers when at least one is modelled; an item whose live effects are all
    // unmodeled still gets its documented fallback instead of scoring 0h.
    const probe = emptySimModifiers();
    if (liveMods.some((eff) => applyModEffect(eff, 1, probe))) {
      for (const eff of liveMods) applyModEffect(eff, 1, mods);
      return;
    }
  }
  fallback(mods);
}

type AstrologyEffect = AstrologyConstellationSnapshot["slots"][number]["effects"][number];

/**
 * Applies one `ModEffectSpec` (scaled by `mult`) to `SimModifiers`.
 * Returns `true` when the simulator models the modifier directly; unmodeled effects score 0h.
 */
function applyModEffect(effect: ModEffectSpec, mult: number, mods: SimModifiers): boolean {
  const val = effect.value * mult;
  const sk = effect.skillId;

  switch (effect.modifierId) {
    case "melvorD:skillXP":
      if (sk) addSkillRec(mods.skillXpBonusPct, sk, val);
      else mods.globalSkillXpPct += val;
      return true;
    case "melvorD:nonCombatSkillXP":
      mods.nonCombatSkillXpPct += val;
      return true;
    case "melvorD:masteryXP":
      if (sk) addSkillRec(mods.skillMasteryBonusPct, sk, val);
      else mods.globalMasteryXpPct += val;
      return true;
    case "melvorD:skillInterval":
      if (sk) addSkillRec(mods.skillIntervalBonusPct, sk, val);
      else mods.globalIntervalPct += val;
      return true;
    case "melvorD:flatSkillInterval":
      if (!sk) return false;
      addSkillRec(mods.skillFlatIntervalMs, sk, val);
      return true;
    case "melvorD:skillItemDoublingChance":
      if (sk) addSkillRec(mods.skillDoublingBonusPct, sk, val);
      else mods.globalDoublingPct += val;
      return true;
    case "melvorD:globalItemDoublingChance":
      mods.globalDoublingPct += val;
      return true;
    case "melvorD:doubleItemsSkill":
      if (!sk) return false;
      if (val > 0) mods.skillDoubleItemsFlag[sk] = true;
      return true;
    case "melvorD:skillPreservationChance":
      if (sk) addSkillRec(mods.skillPreservationBonusPct, sk, val);
      else mods.globalPreservationPct += val;
      return true;
    case "melvorD:additionalPrimaryProductChance":
      if (!sk) return false;
      addSkillRec(mods.skillAdditionalProductPct, sk, val);
      return true;
    case "melvorD:basePrimaryProductQuantity":
      if (sk !== FARMING_SKILL_ID) return false;
      mods.farmingYieldBonusPct += val;
      return true;
    case "melvorD:flatBasePrimaryProductQuantity":
      if (!sk) return false;
      addSkillRec(mods.skillFlatBasePrimaryQty, sk, val);
      return true;
    case "melvorD:flatAdditionalPrimaryProductQuantity":
      if (!sk) return false;
      addSkillRec(mods.skillFlatAdditionalPrimaryQty, sk, val);
      return true;
    case "melvorD:noMiningNodeDamageChance":
      addSkillRec(mods.noMiningNodeDamageBonusByCategory, effect.categoryId ?? "*", val);
      return true;
    case "melvorD:miningGemChance":
      mods.miningGemChanceBonusPct += val;
      return true;
    case "melvorD:bonusCoalMining":
    case "melvorD:miningCoalPerSwing":
    case "melvorD:flatAdditionalCoalFromMining":
      mods.miningBonusCoal += val;
      return true;
    case "melvorD:smithingCoalCost":
      mods.smithingCoalCostPct += val;
      return true;
    case "melvorD:townshipBuildingCost":
      // Global modifier; value is applied as-is (live Township Skillcape is -15 for -15% building cost).
      mods.townshipBuildingCostPct = (mods.townshipBuildingCostPct ?? 0) + val;
      return true;
    case "melvorD:additionalRandomSkillItemChance":
      if (sk === FIREMAKING_SKILL_ID && effect.itemId === "melvorD:Diamond") {
        mods.firemakingDiamondChancePct += val;
        return true;
      }
      return false;
    case "melvorD:fishingSpecialChance":
      mods.fishingSpecialBonusPct += val;
      return true;
    case "melvorD:thievingStealth":
      mods.thievingStealthBonus += val;
      return true;
    case "melvorD:currencyGain":
      if (effect.currencyId === "melvorD:SlayerCoins") {
        mods.slayerCoinGainPct += val;
        return true;
      }
      if (sk === AGILITY_SKILL_ID) {
        mods.agilityGpGainPct += val;
        return true;
      }
      if (sk === "melvorD:Thieving") {
        mods.thievingGpGainPct += val;
        return true;
      }
      if (!sk) {
        mods.currencyGainPct += val;
        return true;
      }
      return false;
    case "melvorD:currencyGainFromCombat":
      if (!effect.currencyId || effect.currencyId === "melvorD:GP") {
        mods.combatGpGainPct += val;
        return true;
      }
      return false;
    case "melvorD:treeCutLimit":
      mods.multiTreeBonus += val;
      return true;
    case "melvorD:offItemChance":
      mods.offItemChancePct += val;
      return true;
    case "melvorD:randomProductChance":
      // Scoped to a specific skill + bonus item (e.g. Woodcutting Bird Nest, Firemaking Coal/Ash);
      // must never fall through to global offItemChancePct (Mastery Tokens / global rares).
      return false;
    case "melvorD:bypassSlayerItems":
      if (val > 0) mods.hasSlayerBypass = true;
      return true;
    case "melvorD:doubleRuneProvision":
      if (val > 0) mods.magicDoubleRuneProvision = true;
      return true;
    case "melvorD:autoEatThreshold":
      mods.autoEatBonusPct += val;
      return true;
    case "melvorD:accuracyRating":
      mods.combatAccuracyPct += val;
      return true;
    case "melvorD:meleeAccuracyRating":
      mods.meleeAccuracyPct += val;
      return true;
    case "melvorD:rangedAccuracyRating":
      mods.rangedAccuracyPct += val;
      return true;
    case "melvorD:magicAccuracyRating":
      mods.magicAccuracyPct += val;
      return true;
    case "melvorD:meleeMaxHit":
      mods.meleeMaxHitPct += val;
      return true;
    case "melvorD:rangedMaxHit":
      mods.rangedMaxHitPct += val;
      return true;
    case "melvorD:magicMaxHit":
      mods.magicMaxHitPct += val;
      return true;
    case "melvorD:damageReduction":
    case "melvorD:flatResistance":
    case "melvorD:resistance":
      mods.damageReductionPct = (mods.damageReductionPct ?? 0) + val;
      return true;
    case "melvorD:attackInterval":
      mods.attackIntervalPct = (mods.attackIntervalPct ?? 0) + val;
      return true;
    case "melvorD:monsterRespawnInterval":
    case "melvorD:flatMonsterRespawnInterval":
      mods.monsterRespawnMs = (mods.monsterRespawnMs ?? 0) + val;
      return true;
    case "melvorD:flatSlayerAreaEffectNegation":
    case "melvorD:slayerAreaEffectNegationFlat":
      mods.slayerAreaNegationFlat = (mods.slayerAreaNegationFlat ?? 0) + val;
      return true;
    case "melvorD:damageDealtToSlayerTasks":
      mods.damageDealtToSlayerTasksPct = (mods.damageDealtToSlayerTasksPct ?? 0) + val;
      return true;
    case "melvorD:combatLootDoublingChance":
      mods.combatLootDoublingPct = (mods.combatLootDoublingPct ?? 0) + val;
      return true;
    case "melvorD:runePreservationChance":
      mods.runePreservationPct = (mods.runePreservationPct ?? 0) + val;
      return true;
    case "melvorD:ammoPreservationChance":
      mods.ammoPreservationPct = (mods.ammoPreservationPct ?? 0) + val;
      return true;
    case "melvorD:successfulCookChance":
      mods.successfulCookChancePct = (mods.successfulCookChancePct ?? 0) + val;
      return true;
    case "melvorD:perfectCookChance":
      mods.perfectCookChancePct = (mods.perfectCookChancePct ?? 0) + val;
      return true;
    case "melvorD:thievingAreaUniqueChancePercent":
    case "melvorD:thievingAreaUniqueChance":
      mods.thievingAreaUniquePct = (mods.thievingAreaUniquePct ?? 0) + val;
      return true;
    case "melvorD:thievingStunInterval":
      mods.thievingStunIntervalPct = (mods.thievingStunIntervalPct ?? 0) + val;
      return true;
    case "melvorD:miningNodeRespawnInterval":
      mods.miningNodeRespawnIntervalPct = (mods.miningNodeRespawnIntervalPct ?? 0) + val;
      return true;
    case "melvorD:flatMiningNodeHP":
      mods.flatMiningNodeHp = (mods.flatMiningNodeHp ?? 0) + val;
      return true;
    case "melvorD:flatSummoningShardCost":
      mods.flatSummoningShardCost = (mods.flatSummoningShardCost ?? 0) + val;
      return true;
    case "melvorD:flatPotionCharges":
      mods.flatPotionCharges = (mods.flatPotionCharges ?? 0) + val;
      return true;
    case "melvorD:skillPetLocationChance":
      mods.skillPetLocationChancePct = (mods.skillPetLocationChancePct ?? 0) + val;
      return true;
    case "melvorD:flatPrayerPointCost":
    case "melvorD:flatPrayerCost":
      mods.flatPrayerCost = (mods.flatPrayerCost ?? 0) + val;
      return true;
    case "melvorD:prayerPointCost":
      mods.prayerPointCostPct = (mods.prayerPointCostPct ?? 0) + val;
      return true;
    case "melvorD:diamondLuck":
    case "melvorD:doubleAccuracyRoll":
      if (val > 0) mods.diamondLuckActive = true;
      return true;
    case "melvorD:flatHiddenSkillLevel":
      if (sk) {
        mods.flatHiddenSkillLevel = mods.flatHiddenSkillLevel ?? {};
        mods.flatHiddenSkillLevel[sk] = (mods.flatHiddenSkillLevel[sk] ?? 0) + val;
        return true;
      }
      return false;
    case "melvorD:meleeStrengthBonus":
      mods.flatMeleeStrengthBonus = (mods.flatMeleeStrengthBonus ?? 0) + val;
      return true;
    case "melvorD:rangedStrengthBonus":
      mods.flatRangedStrengthBonus = (mods.flatRangedStrengthBonus ?? 0) + val;
      return true;
    case "melvorD:magicDamageBonus":
      mods.flatMagicDamageBonus = (mods.flatMagicDamageBonus ?? 0) + val;
      return true;
    case "melvorD:damageDealtToAllMonsters":
    case "melvorD:maxHit":
    case "melvorD:damageDealt":
      mods.combatDpsBoostPct += val;
      return true;
    case "melvorD:flatAttackInterval":
      mods.flatAttackIntervalMs += val;
      return true;
    case "melvorD:minHitBasedOnMaxHit":
      mods.combatMinHitFromMaxPct += val;
      return true;
    case "melvorD:damageDealtToMonstersInArea":
      mods.slayerAreaDamagePct += val;
      return true;
    case "melvorD:reflectDamage":
      mods.combatReflectPct += val;
      return true;
    case "melvorD:lifesteal":
      mods.lifestealPct = (mods.lifestealPct ?? 0) + val;
      return true;
    case "melvorD:foodHealingValue":
    case "melvorD:foodPreservationChance":
      mods.foodSavingPct += val;
      return true;
    case "melvorD:potionChargePreservationChance":
      mods.potionPreservationPct += val;
      return true;
    case "melvorD:summoningChargePreservationChance":
      mods.summoningChargePreservationPct += val;
      return true;
    case "melvorD:prayerPointPreservationChance":
      mods.prayerPointPreservationPct += val;
      return true;
    case "melvorD:elementalRuneChance":
      mods.elementalRuneChancePct += val;
      return true;
    default:
      return false;
  }
}

function applyAstrologyEffect(effect: AstrologyEffect, ranks: number, mods: SimModifiers): boolean {
  return applyModEffect({ ...effect, value: effect.valuePerRank }, ranks, mods);
}

const ASTROLOGY_SLOT_MARGINAL_CACHE = new WeakMap<UnlockPlannerContext, Map<string, number>>();

/**
 * Computes real per-rank Cape hours saved for each unmaxed Astrology slot using `ctx.evaluatePatched`,
 * cached per `UnlockPlannerContext` so banked and remaining plans share exact simulator deltas.
 */
function getAstrologySlotMarginals(
  ctx: UnlockPlannerContext,
  constellations: AstrologyConstellationSnapshot[]
): Map<string, number> {
  const cached = ASTROLOGY_SLOT_MARGINAL_CACHE.get(ctx);
  if (cached) return cached;

  const map = new Map<string, number>();
  for (const c of constellations) {
    for (const s of c.slots) {
      const key = `${c.id}:${s.kind}:${s.index}`;
      if (s.bought >= s.maxCount) {
        map.set(key, 0);
        continue;
      }
      const probeRanks = Math.min(4, Math.max(1, s.maxCount - s.bought));
      const mods = emptySimModifiers();
      let anyModeled = false;
      for (const eff of s.effects) {
        if (applyAstrologyEffect(eff, probeRanks, mods)) anyModeled = true;
      }
      if (anyModeled) {
        const patched = ctx.evaluatePatched(mods);
        const marginal = Math.max(0, ctx.baselineTotalExpectedHours - patched) / probeRanks;
        map.set(key, marginal);
      } else {
        map.set(key, 0);
      }
    }
  }

  ASTROLOGY_SLOT_MARGINAL_CACHE.set(ctx, map);
  return map;
}

interface DustPurchase {
  constellationId: string;
  constellationName: string;
  slotKey: string;
  kind: "standard" | "unique";
  slotLabel: string;
  slotDescription?: string;
  ranksBought: number;
  dustSpent: number;
  score: number;
  apply: (m: SimModifiers) => void;
}

const ASTROLOGY_EFFECT_LABELS: Record<string, string> = {
  "melvorD:skillXP": "Skill XP",
  "melvorD:masteryXP": "Mastery XP",
  "melvorD:skillInterval": "Interval",
  "melvorD:skillItemDoublingChance": "Doubling",
  "melvorD:fishingSpecialChance": "Fishing Special",
  "melvorD:thievingStealth": "Thieving Stealth",
  "melvorD:basePrimaryProductQuantity": "Primary Qty",
  "melvorD:additionalPrimaryProductChance": "Extra Product",
  "melvorD:additionalItemBasedOnPrimaryQuantityChance": "Extra Qty Chance",
  "melvorD:additionalRandomSkillItemChance": "Extra Random Item",
  "melvorD:randomProductChance": "Bonus Drop",
  "melvorD:miningGemChance": "Mining Gem Chance",
  "melvorD:noMiningNodeDamageChance": "Mining No Rock Damage",
  "melvorD:flatHiddenSkillLevel": "Hidden Lv",
  "melvorD:meleeStrengthBonus": "Melee Str",
  "melvorD:rangedStrengthBonus": "Ranged Str",
  "melvorD:magicDamageBonus": "Dmg",
  "melvorD:minHitBasedOnMaxHit": "Min Hit",
  "melvorD:accuracyRating": "Accuracy",
  "melvorD:damageDealtToMonstersInArea": "Slayer Area Damage",
  "melvorD:currencyGainFromCombat": "Combat GP",
  "melvorD:reflectDamage": "Reflect Damage",
  "melvorD:lifesteal": "Lifesteal",
  "melvorD:foodHealingValue": "Food Healing",
  "melvorD:foodPreservationChance": "Preservation",
  "melvorD:potionChargePreservationChance": "Potion Preservation",
  "melvorD:summoningChargePreservationChance": "Summoning Preservation",
  "melvorD:prayerPointPreservationChance": "Prayer Preservation",
  "melvorD:elementalRuneChance": "RC Elemental Runes",
  "melvorD:ammoPreservationChance": "Ammo Preservation",
  "melvorD:altMagicRunePreservationChance": "Alt. Magic Rune Preservation",
};

function shortId(id: string): string {
  return id.replace(/^melvor[DF]:/, "").replace(/_/g, " ");
}

function describeAstrologyEffect(e: AstrologyEffect): string {
  switch (e.modifierId) {
    case "melvorD:currencyGain":
      if (e.currencyId === "melvorD:SlayerCoins") return "Slayer Coins";
      if (e.skillId === AGILITY_SKILL_ID) return "Agility GP";
      return "GP";
    case "melvorD:flatHiddenSkillLevel":
      return `${e.skillId ? shortId(e.skillId) : ""} Hidden Lv`.trim();
    case "melvorD:skillXP":
      return `${e.skillId ? shortId(e.skillId) : ""} XP`.trim();
    case "melvorD:additionalRandomSkillItemChance":
      return e.itemId === "melvorD:Diamond" ? "Firemaking Diamonds" : "Extra Random Item";
    case "melvorD:randomProductChance": {
      const skName = e.skillId ? shortId(e.skillId) : "";
      const itName = e.itemId ? shortId(e.itemId) : "Bonus Drop";
      return `${skName} ${itName}`.trim();
    }
    case "melvorD:additionalItemBasedOnPrimaryQuantityChance":
      if (e.itemId === "melvorF:Stardust" && e.actionId === "melvorD:Magic") return "Magic Tree Stardust";
      return `${e.itemId ? shortId(e.itemId) : "Extra"} Chance`;
    default:
      return (
        ASTROLOGY_EFFECT_LABELS[e.modifierId] ??
        shortId(e.modifierId).replace(/([a-z])([A-Z])/g, "$1 $2")
      );
  }
}

function summarizeConstellationSlot(c: AstrologyConstellationSnapshot, slotIdx: number, kind: "standard" | "unique"): string {
  const slot = c.slots.find((s) => s.kind === kind && s.index === slotIdx);
  if (!slot || slot.effects.length === 0) return `${c.name} (${kind})`;
  const modIds = new Set(slot.effects.map((eff) => eff.modifierId));
  const distinctSkills = [...new Set(slot.effects.map((eff) => eff.skillId).filter((id): id is string => Boolean(id)))];
  const skillNames = distinctSkills.length > 0 ? distinctSkills : c.skillIds;
  const target = skillNames.map(shortId).join("/");

  if (modIds.has("melvorD:skillXP") && modIds.has("melvorD:masteryXP")) return `${target} Skill & Mastery XP`;
  if (modIds.size === 1) {
    const e = slot.effects[0]!;
    if (e.modifierId === "melvorD:skillXP") return `${target} Skill XP`;
    const label = describeAstrologyEffect(e);
    const isTargeted = [
      "melvorD:masteryXP",
      "melvorD:skillInterval",
      "melvorD:skillItemDoublingChance",
      "melvorD:basePrimaryProductQuantity",
      "melvorD:additionalPrimaryProductChance",
      "melvorD:additionalItemBasedOnPrimaryQuantityChance",
      "melvorD:flatHiddenSkillLevel",
    ].includes(e.modifierId);
    if (e.modifierId === "melvorD:flatHiddenSkillLevel") return label;
    return isTargeted ? `${target} ${label}` : label;
  }
  const labels: string[] = [];
  for (const e of slot.effects) {
    const l = describeAstrologyEffect(e);
    if (!labels.includes(l)) labels.push(l);
  }
  return labels.join(" + ");
}

interface StardustAllocationResult {
  grouped: DustPurchase[];
  totalMarginalHours: number;
  extraFarmHours: number;
  extraFarmRanks: number;
}

function allocateStardustPurchases(
  ctx: UnlockPlannerContext,
  constellations: AstrologyConstellationSnapshot[],
  opts: {
    stdDustBudget: number;
    goldDustBudget: number;
    ignoreMasteryLock: boolean;
    allowExtraFarming?: { stdPerHour: number; goldPerHour: number; safetyRatio: number };
  }
): StardustAllocationResult {
  let stdDust = Math.max(0, opts.stdDustBudget);
  let goldDust = Math.max(0, opts.goldDustBudget);
  const cursor = new Map<string, number>();
  for (const c of constellations) {
    for (const s of c.slots) cursor.set(`${c.id}:${s.kind}:${s.index}`, s.bought);
  }

  const chosenMap = new Map<
    string,
    {
      c: AstrologyConstellationSnapshot;
      kind: "standard" | "unique";
      index: number;
      ranks: number;
      cost: number;
      marginalHours: number;
      description?: string;
      effects: AstrologyConstellationSnapshot["slots"][number]["effects"];
    }
  >();

  const recordPick = (
    c: AstrologyConstellationSnapshot,
    s: AstrologyConstellationSnapshot["slots"][number],
    cost: number,
    marginalHours: number
  ): void => {
    const key = `${c.id}:${s.kind}:${s.index}`;
    cursor.set(key, (cursor.get(key) ?? s.bought) + 1);
    const existing = chosenMap.get(key);
    if (existing) {
      existing.ranks += 1;
      existing.cost += cost;
      existing.marginalHours += marginalHours;
    } else {
      chosenMap.set(key, {
        c,
        kind: s.kind,
        index: s.index,
        ranks: 1,
        cost,
        marginalHours,
        description: s.description,
        effects: s.effects,
      });
    }
  };

  const slotMarginals = getAstrologySlotMarginals(ctx, constellations);

  const slotMarginalAtCursor = (key: string, bought: number, cur: number): number => {
    const base = slotMarginals.get(key) ?? 0;
    if (base <= 0) return 0;
    const extraBought = Math.max(0, cur - bought);
    return base / (1 + 0.015 * extraBought);
  };

  const spendAvailableBudgets = (): void => {
    for (let guard = 0; guard < 220; guard += 1) {
      let bestPick: {
        c: AstrologyConstellationSnapshot;
        s: AstrologyConstellationSnapshot["slots"][number];
        cost: number;
        marginalHours: number;
        roiPerDust: number;
      } | null = null;

      for (const c of constellations) {
        for (const s of c.slots) {
          if (!opts.ignoreMasteryLock && c.masteryLevel < s.unlockMasteryLevel) continue;
          const key = `${c.id}:${s.kind}:${s.index}`;
          const cur = cursor.get(key) ?? s.bought;
          if (cur >= s.maxCount) continue;
          const cost = s.costs[cur] ?? (s.kind === "standard" ? 10 * Math.pow(2, cur) : 50 * Math.pow(2, cur));
          const budget = s.kind === "standard" ? stdDust : goldDust;
          if (cost <= 0 || cost > budget) continue;

          const marginalHours = slotMarginalAtCursor(key, s.bought, cur);
          if (marginalHours <= 0.01) continue;
          const roiPerDust = marginalHours / cost;
          if (!bestPick || roiPerDust > bestPick.roiPerDust) {
            bestPick = { c, s, cost, marginalHours, roiPerDust };
          }
        }
      }

      if (!bestPick) break;
      if (bestPick.s.kind === "standard") stdDust -= bestPick.cost;
      else goldDust -= bestPick.cost;
      recordPick(bestPick.c, bestPick.s, bestPick.cost, bestPick.marginalHours);
    }
  };

  spendAvailableBudgets();

  let extraFarmHours = 0;
  let extraFarmRanks = 0;
  if (opts.allowExtraFarming) {
    const { stdPerHour, goldPerHour, safetyRatio } = opts.allowExtraFarming;
    for (let guard = 0; guard < 80; guard += 1) {
      if (extraFarmHours >= 60) break;
      let bestExtra: {
        c: AstrologyConstellationSnapshot;
        s: AstrologyConstellationSnapshot["slots"][number];
        cost: number;
        farmH: number;
        net: number;
        marginalHours: number;
      } | null = null;

      for (const c of constellations) {
        for (const s of c.slots) {
          if (!opts.ignoreMasteryLock && c.masteryLevel < s.unlockMasteryLevel) continue;
          const key = `${c.id}:${s.kind}:${s.index}`;
          const cur = cursor.get(key) ?? s.bought;
          if (cur >= s.maxCount) continue;
          const cost = s.costs[cur] ?? (s.kind === "standard" ? 10 * Math.pow(2, cur) : 50 * Math.pow(2, cur));
          if (cost <= 0) continue;
          const rate = s.kind === "standard" ? stdPerHour : goldPerHour;
          if (rate <= 0) continue;
          const deficit = Math.max(0, cost - (s.kind === "standard" ? stdDust : goldDust));
          const farmH = deficit / rate;
          const marginalHours = slotMarginalAtCursor(key, s.bought, cur);
          const net = marginalHours - farmH * safetyRatio;
          if (net <= 0.15) continue;
          if (!bestExtra || net > bestExtra.net) {
            bestExtra = { c, s, cost, farmH, net, marginalHours };
          }
        }
      }

      if (!bestExtra) break;
      stdDust += bestExtra.farmH * stdPerHour;
      goldDust += bestExtra.farmH * goldPerHour;
      if (bestExtra.s.kind === "standard") stdDust -= bestExtra.cost;
      else goldDust -= bestExtra.cost;
      extraFarmHours += bestExtra.farmH;
      extraFarmRanks += 1;
      recordPick(bestExtra.c, bestExtra.s, bestExtra.cost, bestExtra.marginalHours);
      spendAvailableBudgets();
    }
  }

  let totalMarginalHours = 0;
  const grouped: DustPurchase[] = [];
  for (const [slotKey, ch] of chosenMap.entries()) {
    totalMarginalHours += ch.marginalHours;
    grouped.push({
      constellationId: ch.c.id,
      constellationName: ch.c.name,
      slotKey,
      kind: ch.kind,
      slotLabel: summarizeConstellationSlot(ch.c, ch.index, ch.kind),
      ...(ch.description ? { slotDescription: ch.description } : {}),
      ranksBought: ch.ranks,
      dustSpent: ch.cost,
      score: ch.marginalHours,
      apply: (m) => {
        for (const eff of ch.effects) applyAstrologyEffect(eff, ch.ranks, m);
      },
    });
  }
  grouped.sort((a, b) => b.score - a.score || b.ranksBought - a.ranksBought);

  return { grouped, totalMarginalHours, extraFarmHours, extraFarmRanks };
}

function allocateBankedStardustPurchases(
  ctx: UnlockPlannerContext,
  constellations: AstrologyConstellationSnapshot[]
): StardustAllocationResult | null {
  const stdDust = ctx.snapshot.items["melvorF:Stardust"]?.bankQty ?? 0;
  const goldDust = ctx.snapshot.items["melvorF:Golden_Stardust"]?.bankQty ?? 0;
  if (stdDust < 10 && goldDust < 50) return null;

  const alloc = allocateStardustPurchases(ctx, constellations, {
    stdDustBudget: stdDust,
    goldDustBudget: goldDust,
    ignoreMasteryLock: false,
  });
  return alloc.grouped.length > 0 ? alloc : null;
}

function uniqueConstellationList(purchases: DustPurchase[], maxNames = 4): string {
  const seen = new Set<string>();
  const names: string[] = [];
  for (const p of purchases) {
    if (seen.has(p.constellationId)) continue;
    seen.add(p.constellationId);
    names.push(p.constellationName);
    if (names.length >= maxNames) break;
  }
  return names.join(" → ");
}

function buildAstrologyBankedCandidate(ctx: UnlockPlannerContext): UnlockCandidate | null {
  const constellations = ctx.snapshot.astrologyConstellations;
  if (!constellations || constellations.length === 0) return null;

  const alloc = allocateBankedStardustPurchases(ctx, constellations);
  if (!alloc) return null;

  const topPicks = alloc.grouped.slice(0, 5);
  const actionPlan = topPicks.map((g, idx) => {
    const dustName = g.kind === "unique" ? "Golden Stardust" : "Stardust";
    return `${idx + 1}. ${g.constellationName} — ${g.slotLabel} (+${g.ranksBought} rank${g.ranksBought === 1 ? "" : "s"}, ${formatCount(g.dustSpent)} ${dustName})`;
  });
  const actionPlanTooltips = topPicks.map((g) => g.slotDescription);
  const hasAnyTip = actionPlanTooltips.some((t) => Boolean(t));

  return {
    id: "astrology-spend-banked",
    name: "Spend Banked Stardust Now",
    category: "Astrology",
    acquisitionHours: 0.05,
    earlyPenaltyHours: 0,
    prerequisites: ["Open Astrology and buy highest-ROI star ranks with banked Stardust"],
    actionPlan,
    ...(hasAnyTip ? { actionPlanTooltips } : {}),
    whyOrderNote:
      "Rank costs double each step (10→1,280 Stardust / 50→800 Golden) and buffs only apply to paired skills, so buying cheap ranks on unmaxed bottleneck skills first yields ~4–16x more value per dust.",
    applyModifiers: (m) => {
      for (const g of alloc.grouped) g.apply(m);
    },
    rationale: "Immediate zero-grind upgrade using Stardust and Golden Stardust already sitting in your bank.",
    navTarget: { kind: "skill", skillId: ASTROLOGY_SKILL_ID, label: "Go to Astrology" },
  };
}

interface AstrologyBudgetPlan {
  astBaseHours: number;
  stdPerHour: number;
  goldPerHour: number;
  alloc: StardustAllocationResult;
}

function planAstrologyFutureBudget(
  ctx: UnlockPlannerContext,
  rateMultiplier = 1,
  post99DustMultiplier = 1
): AstrologyBudgetPlan {
  const ast = ctx.snapshot.skills[ASTROLOGY_SKILL_ID];
  const astPlan = ctx.baselineMasteryPlans.get(ASTROLOGY_SKILL_ID);
  const constellations = ctx.snapshot.astrologyConstellations ?? [];
  const levelHours = ctx.estimateSkillHours(ASTROLOGY_SKILL_ID, 99);
  const masteryHours =
    ctx.baselineMasteryResidualBySkill[ASTROLOGY_SKILL_ID] ?? (astPlan ? astPlan.totalActiveHours : 0);
  const astBaseHours = levelHours + masteryHours;

  const acts = ast?.masteryActions ?? [];
  const intervals = acts.map((a) => (a.currentIntervalMs ?? a.baseIntervalMs) / 1000).filter((s) => s > 0);
  const avgIntervalSec = intervals.length > 0 ? intervals.reduce((a, b) => a + b, 0) / intervals.length : 2.8;

  const drops = ctx.snapshot.astrologyRandomItems;
  const stdPerAction = drops?.stardustPerAction ?? 0.05;
  const goldPerAction = drops?.goldenStardustPerAction ?? 0.005;
  const actionsPerHour = 3600 / Math.max(0.25, avgIntervalSec);
  const stdPerHour = actionsPerHour * stdPerAction * rateMultiplier * post99DustMultiplier;
  const goldPerHour = actionsPerHour * goldPerAction * rateMultiplier * post99DustMultiplier;

  // Skill leveling takes fixed actions (~1/rateMultiplier fewer hours); Mastery 99 takes fixed hours (~rateMultiplier more actions).
  const naturalActions =
    levelHours * actionsPerHour + masteryHours * actionsPerHour * rateMultiplier * post99DustMultiplier;
  const bankedStd = ctx.snapshot.items["melvorF:Stardust"]?.bankQty ?? 0;
  const bankedGold = ctx.snapshot.items["melvorF:Golden_Stardust"]?.bankQty ?? 0;

  const alloc = allocateStardustPurchases(ctx, constellations, {
    stdDustBudget: bankedStd + naturalActions * stdPerAction,
    goldDustBudget: bankedGold + naturalActions * goldPerAction,
    ignoreMasteryLock: true,
    allowExtraFarming: { stdPerHour, goldPerHour, safetyRatio: 1.15 },
  });

  return { astBaseHours, stdPerHour, goldPerHour, alloc };
}

function buildAstrologyRemainingCandidate(ctx: UnlockPlannerContext): UnlockCandidate | null {
  const ast = ctx.snapshot.skills[ASTROLOGY_SKILL_ID];
  if (!ast) return null;
  const astPlan = ctx.baselineMasteryPlans.get(ASTROLOGY_SKILL_ID);
  const constellations = ctx.snapshot.astrologyConstellations ?? [];

  const totalBought = Object.values(ctx.snapshot.astrologyPurchasedLevels).reduce((a, b) => a + b, 0);
  const fallbackDone = constellations.length === 0 && ast.level >= 95 && totalBought >= 320;
  if (fallbackDone) return null;

  const bankedAlloc = constellations.length > 0 ? allocateBankedStardustPurchases(ctx, constellations) : null;
  const budgetPlan = planAstrologyFutureBudget(ctx, 1);
  if (
    constellations.length > 0 &&
    budgetPlan.alloc.grouped.length === 0 &&
    (astPlan?.remainingActionsCount ?? 0) === 0
  ) {
    return null;
  }

  const acqHours = Math.max(
    0.5,
    budgetPlan.astBaseHours + budgetPlan.alloc.extraFarmHours + 0.15
  );

  const bankedBySlot = new Map<string, DustPurchase>();
  for (const g of bankedAlloc?.grouped ?? []) bankedBySlot.set(g.slotKey, g);

  const earnedBeyondBanked = budgetPlan.alloc.grouped
    .map((g) => {
      const bankedRanks = bankedBySlot.get(g.slotKey)?.ranksBought ?? 0;
      const extraRanks = Math.max(0, g.ranksBought - bankedRanks);
      const extraScore = g.ranksBought > 0 ? g.score * (extraRanks / g.ranksBought) : 0;
      return { ...g, ranksBought: extraRanks, score: extraScore };
    })
    .filter((g) => g.ranksBought > 0)
    .sort((a, b) => b.score - a.score || b.ranksBought - a.ranksBought);

  const actionPlan: string[] = [];
  if (bankedAlloc && bankedAlloc.grouped.length > 0) {
    actionPlan.push(
      `Spend banked Stardust now (__ASTRO_BANKED__): ${uniqueConstellationList(bankedAlloc.grouped)}`
    );
  }
  if (astPlan?.nextActionSummary && astPlan.remainingActionsCount > 0) {
    actionPlan.push(astPlan.nextActionSummary);
  }
  if (constellations.length > 0) {
    if (earnedBeyondBanked.length > 0) {
      actionPlan.push(
        `Spend earned Stardust en route to 99/99 (__ASTRO_EARNED__): ${uniqueConstellationList(earnedBeyondBanked)}`
      );
    } else if (!bankedAlloc && budgetPlan.alloc.grouped.length > 0) {
      actionPlan.push(
        `Spend earned Stardust in ROI order: ${uniqueConstellationList(budgetPlan.alloc.grouped)}`
      );
    }
    actionPlan.push(
      budgetPlan.alloc.extraFarmHours > 0.25
        ? `Farm ~${formatHoursShort(budgetPlan.alloc.extraFarmHours)} extra Stardust post-99 for ${budgetPlan.alloc.extraFarmRanks} net-positive rank${budgetPlan.alloc.extraFarmRanks === 1 ? "" : "s"}`
        : "Skip extra post-99 Stardust farming: buy highest-ROI ranks from banked + 99/99 Astrology Stardust only"
    );
  }
  if (astPlan?.poolSummary && astPlan.remainingActionsCount > 0) {
    actionPlan.push(astPlan.poolSummary);
  }

  return {
    id: "astrology-mastery-max",
    name: "Astrology Constellations & Remaining Stardust",
    category: "Astrology",
    acquisitionHours: acqHours,
    earlyPenaltyHours: 0,
    scaleByRemainingFraction: true,
    prepTargetSkillId: ASTROLOGY_SKILL_ID,
    prerequisites: ["Finish remaining Astrology constellations to 99 & spend earned Stardust"],
    actionPlan,
    whyOrderNote:
      "Prioritize constellations paired with skills that still have large Skill or Mastery queues left; buffs on already-finished skills save 0h.",
    applyModifiers: (m) => {
      if (constellations.length > 0) {
        for (const g of budgetPlan.alloc.grouped) g.apply(m);
      } else {
        m.globalSkillXpPct += 6;
        m.globalMasteryXpPct += 6;
        m.globalDoublingPct += 5;
        m.globalIntervalPct -= 3;
      }
    },
    rationale:
      "Models expected Stardust & Golden Stardust earned through 99/99 Astrology, plus extra farming only when a rank breaks even.",
    navTarget: { kind: "skill", skillId: ASTROLOGY_SKILL_ID, label: "Go to Astrology" },
  };
}

function buildAstrologyRouteCandidates(ctx: UnlockPlannerContext): UnlockCandidate[] {
  const constellations = ctx.snapshot.astrologyConstellations;
  if (!constellations || constellations.length === 0) return [];
  const out: UnlockCandidate[] = [];
  for (const constellation of constellations) {
    for (const slot of constellation.slots) {
      if (slot.bought >= slot.maxCount) continue;
      const probe = emptySimModifiers();
      if (!slot.effects.some((effect) => applyAstrologyEffect(effect, 1, probe))) continue;
      const itemId = slot.kind === "unique" ? "melvorF:Golden_Stardust" : "melvorF:Stardust";
      const itemName = slot.kind === "unique" ? "Golden Stardust" : "Stardust";
      const slotLabel = summarizeConstellationSlot(constellation, slot.index, slot.kind);
      const skillIds = effectedSkills(slot.effects);
      for (let rank = slot.bought; rank < slot.maxCount; rank += 1) {
        const cost = slot.costs[rank] ?? (slot.kind === "standard" ? 10 * 2 ** rank : 50 * 2 ** rank);
        if (!(cost > 0)) continue;
        const candidate: UnlockCandidate = {
          id: `astrology-rank-${constellation.id}-${slot.kind}-${slot.index}-${rank + 1}`,
          name: `Astrology ${constellation.name}: ${slotLabel} Rank ${rank + 1}`,
          category: "Astrology",
          acquisitionHours: 0,
          earlyPenaltyHours: 0,
          scaleByRemainingFraction: false,
          prerequisites: [`Buy ${constellation.name} ${slotLabel} rank ${rank + 1}`],
          applyModifiers: (m) => {
            for (const effect of slot.effects) applyAstrologyEffect(effect, 1, m);
          },
          rationale: `Astrology slot rank using ${formatCount(cost)} ${itemName}.`,
          navTarget: { kind: "skill", skillId: ASTROLOGY_SKILL_ID, label: "Go to Astrology" },
        };
        out.push(
          withRoute(candidate, {
            setup: [`${constellation.name}: ${slotLabel}`],
            prerequisites: [
              { kind: "level", skillId: ASTROLOGY_SKILL_ID, level: constellation.levelReq },
              {
                kind: "mastery",
                skillId: ASTROLOGY_SKILL_ID,
                actionId: constellation.id,
                level: slot.unlockMasteryLevel,
              },
              { kind: "item", itemId, quantity: cost, consume: true },
            ],
            skillIds,
          }),
        );
      }
    }
  }
  return out;
}

function buildFiremakingCandidates(
  ctx: UnlockPlannerContext,
  routeOnly = false,
): UnlockCandidate[] {
  const out: UnlockCandidate[] = [];
  const fm = ctx.snapshot.skills[FIREMAKING_SKILL_ID];
  if (!fm) return out;

  const poolMilestone = (pct: number): { hours: number; penalty: number; plan: string[]; prereq: string; why?: string } => {
    const mods0 = emptySimModifiers();
    const res = simulateSkillMastery({
      snapshot: ctx.snapshot,
      skill: fm,
      mods: mods0,
      unitHours: ctx.unitHours,
      bankBudget: new Map(Object.values(ctx.snapshot.items).map((i) => [i.id, i.bankQty])),
      stopAtPoolPct: pct,
    });
    const penalty = computeDepletionPenaltyHours(res.consumed, ctx.longAlloc, ctx.unitHours);
    return {
      hours: Math.max(0.1, res.plan.totalActiveHours + res.plan.totalGatherHours),
      penalty: 0.25 + penalty,
      plan: describeMasteryPlanSteps(res.plan, "Burn"),
      prereq: res.plan.nextActionSummary,
      why: res.plan.whyNote,
    };
  };

  if (!routeOnly && fm.masteryPoolXp < fm.baseMasteryPoolCap * 0.95) {
    const m = poolMilestone(95);
    out.push({
      id: "firemaking-95-pool",
      name: "Firemaking 95% Mastery Pool",
      category: "Global Mastery XP",
      acquisitionHours: m.hours,
      earlyPenaltyHours: m.penalty,
      scaleByRemainingFraction: true,
      prerequisites: [m.prereq],
      actionPlan: m.plan,
      whyOrderNote: m.why,
      applyModifiers: (mods) => {
        mods.globalMasteryXpPct += 5;
        addSkillRec(mods.skillMasteryBonusPct, FIREMAKING_SKILL_ID, -5);
      },
      rationale: "Grants +5% global Mastery XP once the Firemaking Mastery Pool reaches 95% (the 10% checkpoint is Firemaking-only).",
      navTarget: { kind: "skill", skillId: FIREMAKING_SKILL_ID, label: "Go to Firemaking" },
    });
  }

  const unmaxed = fm.masteryActions.filter((a) => a.masteryLevel < 99).length;
  if (unmaxed > 0) {
    let hours = 0;
    let penalty = 0;
    let prerequisites = ["Reach Mastery 99 on every Firemaking log"];
    let actionPlan: string[] = [];
    let whyOrderNote: string | undefined;
    if (!routeOnly) {
      const mods0 = emptySimModifiers();
      const res = simulateSkillMastery({
        snapshot: ctx.snapshot,
        skill: fm,
        mods: mods0,
        unitHours: ctx.unitHours,
        bankBudget: new Map(Object.values(ctx.snapshot.items).map((i) => [i.id, i.bankQty])),
        stopAtAllBase99: true,
      });
      const depletionPenalty = computeDepletionPenaltyHours(res.consumed, ctx.longAlloc, ctx.unitHours);
      hours = Math.max(0.1, res.plan.totalActiveHours + res.plan.totalGatherHours);
      penalty = 0.25 + depletionPenalty;
      prerequisites = [res.plan.nextActionSummary];
      actionPlan = describeMasteryPlanSteps(res.plan, "Burn");
      whyOrderNote = res.plan.whyNote;
    }
    out.push(
      withRoute(
        {
          id: "firemaking-99-logs",
          name: "Firemaking Lv 99 on every log",
          category: "Global Mastery XP",
          acquisitionHours: hours,
          earlyPenaltyHours: penalty,
          scaleByRemainingFraction: true,
          prerequisites,
          actionPlan,
          whyOrderNote,
          applyModifiers: (mods) => {
            mods.globalMasteryXpPct += 0.25 * unmaxed;
            addSkillRec(mods.skillMasteryBonusPct, FIREMAKING_SKILL_ID, -0.25 * unmaxed);
            mods.firemaking99LogsCredited = true;
          },
          rationale: "Each Firemaking log at Mastery 99 grants +0.25% global Mastery XP.",
          navTarget: { kind: "skill", skillId: FIREMAKING_SKILL_ID, label: "Go to Firemaking" },
        },
        {
          setup: ["Firemaking: every log at Mastery 99"],
          prerequisites: fm.masteryActions.map((action) => ({
            kind: "mastery" as const,
            skillId: FIREMAKING_SKILL_ID,
            actionId: action.id,
            level: 99,
          })),
          skillIds: undefined,
        },
      ),
    );
  }

  return out;
}

interface SkillcapeSpec {
  id: string;
  skillId: string;
  capeItemId: string;
  name: string;
  rationale: string;
  apply: (m: SimModifiers) => void;
}

const SKILLCAPE_SPECS: readonly SkillcapeSpec[] = [
  {
    id: "firemaking-99-cape",
    skillId: "melvorD:Firemaking",
    capeItemId: "melvorD:Firemaking_Skillcape",
    name: "Firemaking Lv 99 Skillcape",
    rationale: "Grants +5% global Skill XP across all remaining combat and non-combat skills.",
    apply: (m) => {
      m.globalSkillXpPct += 5;
    },
  },
  {
    id: "woodcutting-99-cape",
    skillId: "melvorD:Woodcutting",
    capeItemId: "melvorD:Woodcutting_Skillcape",
    name: "Woodcutting Skillcape",
    rationale: "-15% base Woodcutting interval speeds up remaining tree Mastery and log supply.",
    apply: (m) => addSkillRec(m.skillIntervalBonusPct, "melvorD:Woodcutting", -15),
  },
  {
    id: "cooking-99-cape",
    skillId: "melvorD:Cooking",
    capeItemId: "melvorD:Cooking_Skillcape",
    name: "Cooking Skillcape",
    rationale: "-15% Cooking interval and 100% cooking success rate save huge Mastery & food hours.",
    apply: (m) => addSkillRec(m.skillIntervalBonusPct, "melvorD:Cooking", -15),
  },
  {
    id: "crafting-99-cape",
    skillId: "melvorD:Crafting",
    capeItemId: "melvorF:Crafting_Skillcape",
    name: "Crafting Skillcape",
    rationale: "-0.50s flat Crafting interval speeds up remaining Crafting Mastery 99s.",
    apply: (m) => addSkillRec(m.skillFlatIntervalMs, "melvorD:Crafting", -500),
  },
  {
    id: "thieving-99-cape",
    skillId: "melvorD:Thieving",
    capeItemId: "melvorF:Thieving_Skillcape",
    name: "Thieving Skillcape",
    rationale: "-0.50s Thieving interval, +150 Stealth, and +100% GP speed up NPC Mastery and drops.",
    apply: (m) => {
      addSkillRec(m.skillFlatIntervalMs, "melvorD:Thieving", -500);
      m.thievingStealthBonus += 150;
      m.thievingGpGainPct += 100;
    },
  },
  {
    id: "runecrafting-99-cape",
    skillId: "melvorD:Runecrafting",
    capeItemId: "melvorF:Runecrafting_Skillcape",
    name: "Runecrafting Skillcape",
    rationale: "+15% Runecrafting doubling and +5 extra runes multiply rune output.",
    apply: (m) => {
      addSkillRec(m.skillDoublingBonusPct, "melvorD:Runecrafting", 15);
      addSkillRec(m.skillFlatAdditionalPrimaryQty, "melvorD:Runecrafting", 5);
    },
  },
  {
    id: "summoning-99-cape",
    skillId: "melvorD:Summoning",
    capeItemId: "melvorF:Summoning_Skillcape",
    name: "Summoning Skillcape",
    rationale: "+20% Summoning preservation, +10 base tablets, and +10% charge preservation cut shard & tablet supply.",
    apply: (m) => {
      addSkillRec(m.skillPreservationBonusPct, "melvorD:Summoning", 20);
      addSkillRec(m.skillFlatBasePrimaryQty, "melvorD:Summoning", 10);
      m.summoningChargePreservationPct += 10;
    },
  },
  {
    id: "fishing-99-cape",
    skillId: "melvorD:Fishing",
    capeItemId: "melvorD:Fishing_Skillcape",
    name: "Fishing Skillcape",
    rationale: "2x fish caught cuts raw fish supply cost for Cooking and Summoning.",
    apply: (m) => {
      m.skillDoubleItemsFlag["melvorD:Fishing"] = true;
    },
  },
  {
    id: "fletching-99-cape",
    skillId: "melvorD:Fletching",
    capeItemId: "melvorF:Fletching_Skillcape",
    name: "Fletching Skillcape",
    rationale: "2x Fletching primary outputs cut downstream arrows/bows supply work.",
    apply: (m) => {
      m.skillDoubleItemsFlag["melvorD:Fletching"] = true;
    },
  },
  {
    id: "herblore-99-cape",
    skillId: "melvorD:Herblore",
    capeItemId: "melvorF:Herblore_Skillcape",
    name: "Herblore Skillcape",
    rationale: "2x Herblore potions halves herb demand for Mastery 99 and consumable brews.",
    apply: (m) => {
      m.skillDoubleItemsFlag["melvorD:Herblore"] = true;
    },
  },
  {
    id: "mining-99-cape",
    skillId: "melvorD:Mining",
    capeItemId: "melvorD:Mining_Skillcape",
    name: "Mining Skillcape",
    rationale: "+1 Coal Ore per Mining swing cuts Coal gathering for Smithing bars and Mastery.",
    apply: (m) => {
      m.miningBonusCoal += 1;
    },
  },
  {
    id: "smithing-99-cape",
    skillId: "melvorD:Smithing",
    capeItemId: "melvorD:Smithing_Skillcape",
    name: "Smithing Skillcape",
    rationale: "-50% Coal cost for Smithing halves Coal gathering for bars and Mastery.",
    apply: (m) => {
      m.smithingCoalCostPct -= 50;
    },
  },
  {
    id: "farming-99-cape",
    skillId: "melvorD:Farming",
    capeItemId: "melvorD:Farming_Skillcape",
    name: "Farming Skillcape",
    rationale: "+25% Farming crop yield boosts herb and food supply while maxing remaining Farming Mastery.",
    apply: (m) => {
      m.farmingYieldBonusPct += 25;
    },
  },
  {
    id: "slayer-99-cape",
    skillId: "melvorD:Slayer",
    capeItemId: "melvorF:Slayer_Skillcape",
    name: "Slayer Skillcape",
    rationale: "Bypasses Slayer Area item requirements, adds +5% damage to Slayer tasks, and negates +25% Slayer area effects.",
    apply: (m) => {
      m.hasSlayerBypass = true;
      m.damageDealtToSlayerTasksPct = (m.damageDealtToSlayerTasksPct ?? 0) + 5;
      m.slayerAreaNegationFlat = (m.slayerAreaNegationFlat ?? 0) + 25;
    },
  },
  {
    id: "prayer-99-cape",
    skillId: "melvorD:Prayer",
    capeItemId: "melvorF:Prayer_Skillcape",
    name: "Prayer Skillcape",
    rationale: "-50% Prayer Point cost cuts Prayer upkeep in half across remaining combat grinds.",
    apply: (m) => {
      m.prayerPointCostPct = (m.prayerPointCostPct ?? 0) - 50;
    },
  },
  {
    id: "magic-99-cape",
    skillId: "melvorD:Magic",
    capeItemId: "melvorF:Magic_Skillcape",
    name: "Magic Skillcape",
    rationale: "Doubles runes provided by staves/wands to cut Magic combat rune upkeep.",
    apply: (m) => {
      m.magicDoubleRuneProvision = true;
    },
  },
  {
    id: "agility-99-cape",
    skillId: "melvorD:Agility",
    capeItemId: "melvorF:Agility_Skillcape",
    name: "Agility Skillcape",
    rationale: "+10% GP from Agility obstacles and -20% obstacle build costs.",
    apply: (m) => {
      m.agilityGpGainPct += 10;
    },
  },
  {
    id: "attack-99-cape",
    skillId: "melvorD:Attack",
    capeItemId: "melvorD:Attack_Skillcape",
    name: "Attack Skillcape",
    rationale: "+40 Stab/Slash/Block Attack bonuses (evaluated via combat equipment).",
    apply: () => {},
  },
  {
    id: "strength-99-cape",
    skillId: "melvorD:Strength",
    capeItemId: "melvorD:Strength_Skillcape",
    name: "Strength Skillcape",
    rationale: "+20 Melee Strength bonus (evaluated via combat equipment).",
    apply: () => {},
  },
  {
    id: "defence-99-cape",
    skillId: "melvorD:Defence",
    capeItemId: "melvorD:Defence_Skillcape",
    name: "Defence Skillcape",
    rationale: "+80 Melee/Ranged/Magic Defence bonuses (evaluated via combat equipment).",
    apply: () => {},
  },
  {
    id: "hitpoints-99-cape",
    skillId: "melvorD:Hitpoints",
    capeItemId: "melvorD:Hitpoints_Skillcape",
    name: "Hitpoints Skillcape",
    rationale: "+1 HP regeneration during combat.",
    apply: () => {},
  },
  {
    id: "ranged-99-cape",
    skillId: "melvorD:Ranged",
    capeItemId: "melvorF:Ranged_Skillcape",
    name: "Ranged Skillcape",
    rationale: "+50% Ammo Preservation cuts arrow and bolt upkeep across Ranged combat.",
    apply: (m) => {
      m.ammoPreservationPct = (m.ammoPreservationPct ?? 0) + 50;
    },
  },
  {
    id: "township-99-cape",
    skillId: "melvorD:Township",
    capeItemId: "melvorF:Township_Skillcape",
    name: "Township Skillcape",
    rationale: "-15% Township building costs cut late-game Town Hall and upgrade GP spend.",
    apply: (m) => {
      m.townshipBuildingCostPct = (m.townshipBuildingCostPct ?? 0) - 15;
    },
  },
];

function buildSkillcapeCandidates(
  ctx: UnlockPlannerContext,
  routeOnly = false,
): UnlockCandidate[] {
  const out: UnlockCandidate[] = [];
  for (const spec of SKILLCAPE_SPECS) {
    const sk = ctx.snapshot.skills[spec.skillId];
    if (!sk) continue;
    if (sk.level >= 99 && hasItemInBankOrEquipped(ctx.snapshot.items[spec.capeItemId])) continue;
    const lvlHours = sk.level < 99 ? ctx.estimateSkillHours(spec.skillId) : 0;
    const duringCombat =
      sk.level < 99 && sk.isCombat && (ctx.isCombatGatedArrival?.(spec.skillId, 99) ?? false);
    const capeGp = shopGpCost(ctx.snapshot, spec.capeItemId, 1_000_000);
    const gpHours = gpDeficitHours(ctx, capeGp);
    const acqHours = Math.max(0.05, lvlHours + gpHours);
    out.push(
      withRoute(
        {
          id: spec.id,
          name: spec.name,
          category: "Skillcape",
          acquisitionHours: acqHours,
          earlyPenaltyHours: Math.max(0.05, gpHours),
          scaleByRemainingFraction: false,
          prerequisites:
            sk.level < 99
              ? [
                  `Reach ${sk.name} Lv 99 (~${formatHoursShort(lvlHours)}${duringCombat ? ", during combat" : ""})`,
                  `Buy ${spec.name} (1M GP)`,
                ]
              : [`Buy ${spec.name} (1M GP)`],
          applyModifiers: (m) => {
            applyItemModifiersOrFallback(ctx.snapshot, spec.capeItemId, m, spec.apply);
            if (sk.level < 99) {
              m.excludedSkillLevelingIds = new Set([spec.skillId]);
            }
          },
          rationale: spec.rationale,
          navTarget: { kind: "skill", skillId: spec.skillId, label: `Go to ${sk.name}` },
        },
        {
          setup: [spec.name],
          prerequisites: [
            { kind: "level", skillId: spec.skillId, level: 99 },
            ...(capeGp > 0 ? [{ kind: "gp" as const, quantity: capeGp }] : []),
          ],
          skillIds:
            spec.id === "firemaking-99-cape" || spec.id === "slayer-99-cape" || spec.id === "prayer-99-cape"
              ? undefined
              : [spec.skillId],
          effects: [{ kind: "ownedItem", itemId: spec.capeItemId }],
        },
      ),
    );
  }

  const ast = ctx.snapshot.skills[ASTROLOGY_SKILL_ID];
  if (
    !routeOnly &&
    ast &&
    ctx.snapshot.astrologyConstellations &&
    ctx.snapshot.astrologyConstellations.length > 0 &&
    !(ast.level >= 99 && hasItemInBankOrEquipped(ctx.snapshot.items["melvorF:Astrology_Skillcape"]))
  ) {
    const lvlHours = ast.level < 99 ? ctx.estimateSkillHours(ASTROLOGY_SKILL_ID) : 0;
    const gpHours = gpDeficitHours(ctx, shopGpCost(ctx.snapshot, "melvorF:Astrology_Skillcape", 1_000_000));
    const acqHours = Math.max(0.05, lvlHours + gpHours);
    const baseB = planAstrologyFutureBudget(ctx, 1, 1);
    const capeB = planAstrologyFutureBudget(ctx, 1, 2);
    const farmSaved = Math.max(0, baseB.alloc.extraFarmHours - capeB.alloc.extraFarmHours);
    const extraBuffSaved = Math.max(0, capeB.alloc.totalMarginalHours - baseB.alloc.totalMarginalHours) * 0.65;
    const dustAddon = farmSaved + extraBuffSaved;
    if (dustAddon > 0.1) {
      out.push({
        id: "astrology-99-cape",
        name: "Astrology Skillcape",
        category: "Skillcape",
        acquisitionHours: acqHours,
        earlyPenaltyHours: Math.max(0.05, gpHours),
        scaleByRemainingFraction: false,
        rawSavingsAddonHours: dustAddon,
        prerequisites:
          ast.level < 99
            ? [`Reach Astrology Lv 99 (~${formatHoursShort(lvlHours)})`, "Buy Astrology Skillcape (1M GP)"]
            : ["Buy Astrology Skillcape (1M GP)"],
        applyModifiers: () => {},
        rationale: "+1 Stardust & +1 Golden Stardust per drop doubles remaining Astrology dust for high-ROI star buffs.",
        navTarget: { kind: "skill", skillId: ASTROLOGY_SKILL_ID, label: "Go to Astrology" },
      });
    }
  }

  if (!hasItemInBankOrEquipped(ctx.snapshot.items["melvorF:Max_Skillcape"])) {
    const unmaxed = Object.values(ctx.snapshot.skills).filter((sk) => sk.level < 99).length;
    const realSkillHours = ctx.baselineSkillActiveTotalHours;
    const maxCapeGp = shopGpCost(ctx.snapshot, "melvorF:Max_Skillcape", 23_000_000);
    const gpHours = gpDeficitHours(ctx, maxCapeGp);
    const acqHours = Math.max(0.1, realSkillHours + gpHours);
    const hasFarmingCape = hasItemInBankOrEquipped(ctx.snapshot.items["melvorD:Farming_Skillcape"]);
    out.push(
      withRoute(
        {
          id: "max-skillcape",
          name: "Max Skillcape",
          category: "Cape Slot",
          acquisitionHours: acqHours,
          earlyPenaltyHours: gpHours,
          scaleByRemainingFraction: false,
          prerequisites: [
            unmaxed > 0
              ? `Reach Level 99 in remaining ${unmaxed} skills (~${formatHoursShort(realSkillHours)})`
              : "All 24 Base Game skills are Lv 99",
            `Buy Max Skillcape (${formatCount(maxCapeGp)} GP)`,
          ],
          applyModifiers: (m) => {
            // Incremental multi-cape stacking beyond 1M GP single-skill capes you can already swap to individually.
            m.hasSlayerBypass = true;
            m.damageDealtToSlayerTasksPct = (m.damageDealtToSlayerTasksPct ?? 0) + 5;
            m.slayerAreaNegationFlat = (m.slayerAreaNegationFlat ?? 0) + 25;
            m.prayerPointCostPct = (m.prayerPointCostPct ?? 0) - 50;
            m.magicDoubleRuneProvision = true;
            m.summoningChargePreservationPct += 10;
            if (!hasFarmingCape) m.farmingYieldBonusPct += 25;
            // Max Skillcape cannot unlock before all 24 Base Game skills reach Lv 99, so skill leveling gets 0 speedup.
            m.excludedSkillLevelingIds = "all";
          },
          rationale:
            "Combines all 24 Base Game skillcapes (23M GP after all Lv 99s); credits only multi-cape stacking beyond individual 1M GP capes (Slayer, Prayer, Magic, Summoning, and Farming).",
          navTarget: { kind: "shop", label: "Go to Shop" },
        },
        {
          setup: ["Max Skillcape"],
          prerequisites: [
            ...Object.values(ctx.snapshot.skills).map((skill) => ({
              kind: "level" as const,
              skillId: skill.id,
              level: 99,
            })),
            ...(maxCapeGp > 0 ? [{ kind: "gp" as const, quantity: maxCapeGp }] : []),
          ],
          skillIds: undefined,
          effects: [{ kind: "ownedItem", itemId: "melvorF:Max_Skillcape" }],
        },
      ),
    );
  }

  return out;
}

function buildGodDungeonCandidates(
  ctx: UnlockPlannerContext,
  routeOnly = false,
): UnlockCandidate[] {
  const specs = [
    {
      id: "god-perpetual-haste",
      upgradeId: "melvorF:Perpetual_Haste",
      dungeonId: "melvorF:Air_God_Dungeon",
      prereqDungeons: ["melvorD:Volcanic_Cave"],
      name: "Perpetual Haste (Air God Upgrade)",
      skillIds: ["melvorD:Crafting", "melvorD:Fletching"],
      apply: (m: SimModifiers) => {
        addSkillRec(m.skillIntervalBonusPct, "melvorD:Crafting", -15);
        addSkillRec(m.skillIntervalBonusPct, "melvorD:Fletching", -15);
      },
      rationale: "Permanently reduces base Crafting and Fletching intervals by 15%.",
    },
    {
      id: "god-expanded-knowledge",
      upgradeId: "melvorF:Expanded_Knowledge",
      dungeonId: "melvorF:Water_God_Dungeon",
      prereqDungeons: ["melvorD:Volcanic_Cave", "melvorF:Air_God_Dungeon"],
      name: "Expanded Knowledge (Water God Upgrade)",
      skillIds: ["melvorD:Herblore", "melvorD:Runecrafting"],
      apply: (m: SimModifiers) => {
        addSkillRec(m.skillIntervalBonusPct, "melvorD:Herblore", -15);
        addSkillRec(m.skillIntervalBonusPct, "melvorD:Runecrafting", -15);
      },
      rationale: "Permanently reduces base Herblore and Runecrafting intervals by 15%.",
    },
    {
      id: "god-master-of-nature",
      upgradeId: "melvorF:Master_of_Nature",
      dungeonId: "melvorF:Earth_God_Dungeon",
      prereqDungeons: ["melvorD:Volcanic_Cave", "melvorF:Air_God_Dungeon", "melvorF:Water_God_Dungeon"],
      name: "Master of Nature (Earth God Upgrade)",
      skillIds: ["melvorD:Mining", "melvorD:Woodcutting"],
      apply: (m: SimModifiers) => {
        addSkillRec(m.skillIntervalBonusPct, "melvorD:Mining", -15);
        addSkillRec(m.skillIntervalBonusPct, "melvorD:Woodcutting", -15);
      },
      rationale: "Permanently reduces base Mining and Woodcutting intervals by 15%.",
    },
    {
      id: "god-art-of-control",
      upgradeId: "melvorF:Art_of_Control",
      dungeonId: "melvorF:Fire_God_Dungeon",
      prereqDungeons: [
        "melvorD:Volcanic_Cave",
        "melvorF:Air_God_Dungeon",
        "melvorF:Water_God_Dungeon",
        "melvorF:Earth_God_Dungeon",
      ],
      name: "Art of Control (Fire God Upgrade)",
      skillIds: ["melvorD:Cooking", "melvorD:Firemaking", "melvorD:Smithing"],
      apply: (m: SimModifiers) => {
        addSkillRec(m.skillIntervalBonusPct, "melvorD:Cooking", -15);
        addSkillRec(m.skillIntervalBonusPct, "melvorD:Firemaking", -15);
        addSkillRec(m.skillIntervalBonusPct, "melvorD:Smithing", -15);
      },
      rationale: "Permanently reduces base Cooking, Firemaking, and Smithing intervals by 15%.",
    },
  ];

  const out: UnlockCandidate[] = [];
  for (const spec of specs) {
    if (ctx.snapshot.shopPurchasedIds.includes(spec.upgradeId)) continue;
    const dung = ctx.snapshot.dungeons[spec.dungeonId];
    const done = (dung?.completions ?? 0) > 0;
    const clearHrs = done ? 0 : ctx.estimateDungeonHours(spec.dungeonId);
    const prerequisites: string[] = [];
    let prereqClearHrs = 0;
    if (!done) {
      for (const reqId of spec.prereqDungeons) {
        const reqDung = ctx.snapshot.dungeons[reqId];
        if (!reqDung || reqDung.completions > 0) continue;
        const hrs = ctx.estimateDungeonHours(reqId);
        prereqClearHrs += hrs;
        prerequisites.push(`Clear ${reqDung.name} first (~${formatHoursShort(hrs)})`);
      }
    }
    const upgradeGp = shopGpCost(ctx.snapshot, spec.upgradeId, 50_000_000);
    const gpHrs = gpDeficitHours(ctx, upgradeGp);
    let readyDrPenalty = 0;
    let targetDrPct = 35;
    if (!done && !routeOnly) {
      const ownedClear = evaluateDetailedDungeonClear({
        snapshot: ctx.snapshot,
        dungeonId: spec.dungeonId,
        mods: emptySimModifiers(),
        progressionMode: "owned",
        allowManualClears: false,
      });
      if (!ownedClear.allIdleSafe) {
        const milestoneClear = evaluateDetailedDungeonClear({
          snapshot: ctx.snapshot,
          dungeonId: spec.dungeonId,
          mods: emptySimModifiers(),
          progressionMode: "milestone",
          allowManualClears: false,
        });
        targetDrPct = Math.max(25, Math.round(milestoneClear.minPlayerDrPct));
        if (ownedClear.minPlayerDrPct < targetDrPct) {
          readyDrPenalty = Math.max(1, (targetDrPct - ownedClear.minPlayerDrPct) * 0.2);
        }
      }
    }
    const acqHours = Math.max(0.1, prereqClearHrs + clearHrs + gpHrs + readyDrPenalty);

    if (!done) {
      prerequisites.push(
        readyDrPenalty > 0
          ? `Reach idle-safe DR (~${targetDrPct}%+) & clear ${dung?.name ?? spec.dungeonId}`
          : `Clear ${dung?.name ?? spec.dungeonId} once (~${formatHoursShort(clearHrs)})`
      );
    }
    if (gpHrs > 0) prerequisites.push(`Save ${formatCount(upgradeGp)} GP (~${formatHoursShort(gpHrs)})`);

    const candidate: UnlockCandidate = {
      id: spec.id,
      name: spec.name,
      category: "God Dungeon Upgrade",
      acquisitionHours: acqHours,
      earlyPenaltyHours: Math.max(0.25, gpHrs * 0.4 + readyDrPenalty),
      scaleByRemainingFraction: true,
      prerequisites,
      applyModifiers: (m) => {
        // Prefer the live shop-purchase modifiers; the hardcoded -15% specs only backfill snapshots
        // whose shopCatalog lacks the upgrade (or whose live effects are entirely unmodelled).
        const entry = ctx.snapshot.shopCatalog?.find((p) => p.id === spec.upgradeId);
        const liveMods = entry?.modifiers ?? [];
        const probe = emptySimModifiers();
        if (liveMods.length > 0 && liveMods.some((eff) => applyModEffect(eff, 1, probe))) {
          for (const eff of liveMods) applyModEffect(eff, 1, m);
          return;
        }
        spec.apply(m);
      },
      rationale: spec.rationale,
      navTarget: { kind: "shop", label: "Go to Shop" },
    };
    const shopReqs = shopRouteRequirementsForId(ctx.snapshot, spec.upgradeId);
    out.push(
      shopReqs === null
        ? candidate
        : withRoute(candidate, {
            setup: [spec.name],
            prerequisites: [
              ...spec.prereqDungeons.map((dungeonId) => ({
                kind: "clear" as const,
                dungeonId,
                count: 1,
              })),
              { kind: "clear", dungeonId: spec.dungeonId, count: 1 },
              ...shopReqs.filter((requirement) => requirement.kind !== "gp"),
              { kind: "gp", quantity: upgradeGp },
            ],
            skillIds: spec.skillIds,
            effects: [{ kind: "shopPurchase", purchaseId: spec.upgradeId }],
          }),
    );
  }
  return out;
}

function buildStaticGearAndFeatureCandidates(
  ctx: UnlockPlannerContext,
  routeOnly = false,
): UnlockCandidate[] {
  const s = ctx.snapshot;
  const out: UnlockCandidate[] = [];

  if (!hasItemInBankOrEquipped(s.items["melvorD:Clue_Chasers_Insignia"])) {
    const reqIds = [
      "melvorD:Maple_Logs",
      "melvorD:Redwood_Logs",
      "melvorD:Raw_Swordfish",
      "melvorD:Raw_Crab",
      "melvorD:Herring",
      "melvorD:Burnt_Cave_Fish",
    ];
    const missing = reqIds.filter((id) => (s.items[id]?.bankQty ?? 0) < 1);
    const gatherHrs = missing.reduce((sum, id) => sum + (ctx.unitHours.get(id) ?? 0.05), 0);
    out.push(
      withRoute(
        {
          id: "clue-chasers-insignia",
          name: "Clue Chasers Insignia",
          category: "Skilling Amulet",
          acquisitionHours: Math.max(0.05, gatherHrs),
          earlyPenaltyHours: Math.max(0.02, gatherHrs),
          prerequisites:
            missing.length > 0
              ? [`Gather ${missing.length} bank-order items in Tab 0`]
              : ["Arrange the 6 items in Bank Tab 0 slots 1-6"],
          applyModifiers: (m) => {
            applyItemModifiersOrFallback(s, "melvorD:Clue_Chasers_Insignia", m, (mods) => {
              mods.offItemChancePct += 10;
            });
          },
          rationale: "+10% chance for Global Rares, Mastery Tokens, Bird Nests, Gems, and Coal across skilling.",
          navTarget: { kind: "skill", skillId: "melvorD:Woodcutting", label: "Go to Woodcutting" },
        },
        {
          setup: ["Clue Chasers Insignia"],
          prerequisites: reqIds.map((itemId) => ({
            kind: "item" as const,
            itemId,
            quantity: 1,
            consume: false,
          })),
          skillIds: undefined,
          effects: [{ kind: "ownedItem", itemId: "melvorD:Clue_Chasers_Insignia" }],
        },
      ),
    );
  }

  // Ancient Ring of Mastery / Skills: Secret Area geometric expectation from live fishingAreas & fishingSpecialWeights.
  const fish = s.skills[FISHING_SKILL_ID];
  const bottleOwned =
    Boolean(s.fishingSecretAreaUnlocked) ||
    (s.items["melvorD:Message_In_A_Bottle"]?.bankQty ?? 0) > 0 ||
    Boolean(s.items["melvorD:Message_In_A_Bottle"]?.discovered);
  const secretArea = s.skillCatalog?.fishingAreas?.find((a) => a.isSecret);
  const secretFishActs = (fish?.masteryActions ?? []).filter((a) =>
    secretArea?.fishIds?.includes(a.id)
  );
  const minSecretLvl = secretFishActs.length > 0 ? Math.min(...secretFishActs.map((a) => a.levelReq)) : 15;
  const fastestSecretMs =
    secretFishActs.length > 0
      ? Math.min(...secretFishActs.map((a) => a.currentIntervalMs ?? a.baseIntervalMs))
      : 6500 * Math.max(0.25, 1 + (fish?.intervalModPct ?? 0) / 100);
  const seahorseSec = Math.max(0.25, fastestSecretMs / 1000);
  const fishLvlGap = fish ? (fish.level < minSecretLvl ? ctx.estimateSkillHours(FISHING_SKILL_ID, minSecretLvl) : 0) : 2;
  const baseSecretSpecialPct = secretArea?.specialChance ?? 5;
  const specPct = Math.max(2, baseSecretSpecialPct + s.globalModifiers.fishingSpecialShiftPct);
  const extraSpecMult = 1 + s.globalModifiers.fishingExtraSpecialPct / 100;
  const specProbPerCatch = Math.min(0.95, specPct / 100) * extraSpecMult;
  const bottleWeightEntry = s.skillCatalog?.fishingSpecialWeights?.find((w) => w.itemId === "melvorD:Message_In_A_Bottle");
  const aromWeightEntry = s.skillCatalog?.fishingSpecialWeights?.find((w) => w.itemId === "melvorD:Ancient_Ring_Of_Mastery");
  const bottleInvProb = bottleWeightEntry && bottleWeightEntry.weight > 0 ? bottleWeightEntry.totalWeight / bottleWeightEntry.weight : 672.2;
  const ringInvProb = aromWeightEntry && aromWeightEntry.weight > 0 ? aromWeightEntry.totalWeight / aromWeightEntry.weight : 6722;
  const bottleHrs = bottleOwned
    ? 0
    // Same per-catch special probability as the ring leg: live Secret Area specialChance (or the 5%
    // fallback) shifted by global modifiers and scaled by the extra-special multiplier.
    : (bottleInvProb / Math.max(0.01, specProbPerCatch)) * (seahorseSec / 3600);
  const ringExpectedHrs = fishLvlGap + bottleHrs + (ringInvProb / specProbPerCatch) * (seahorseSec / 3600);

  if (!hasItemInBankOrEquipped(s.items["melvorD:Ancient_Ring_Of_Mastery"])) {
    out.push({
      id: "ancient-ring-of-mastery",
      name: "Ancient Ring of Mastery",
      category: "Skilling Ring",
      acquisitionHours: ringExpectedHrs,
      earlyPenaltyHours: Math.max(1, ringExpectedHrs * 0.25),
      scaleByRemainingFraction: true,
      prepTargetSkillId: FISHING_SKILL_ID,
      prerequisites: [
        bottleOwned
          ? "Fish Seahorse in Secret Area (Lv 15+)"
          : "Fish Message in a Bottle, then farm Secret Area (Seahorse)",
      ],
      applyModifiers: (m) => {
        applyItemModifiersOrFallback(s, "melvorD:Ancient_Ring_Of_Mastery", m, (mods) => {
          mods.globalMasteryXpPct += 7;
        });
      },
      rationale: "+7% Mastery XP across every Mastery skill, cutting dozens of hours off remaining Mastery 99s.",
      navTarget: { kind: "skill", skillId: FISHING_SKILL_ID, label: "Go to Fishing" },
    });
  }

  if (!hasItemInBankOrEquipped(s.items["melvorD:Ancient_Ring_Of_Skills"])) {
    out.push({
      id: "ancient-ring-of-skills",
      name: "Ancient Ring of Skills",
      category: "Skilling Ring",
      acquisitionHours: ringExpectedHrs,
      earlyPenaltyHours: Math.max(1, ringExpectedHrs * 0.25),
      scaleByRemainingFraction: true,
      prepTargetSkillId: FISHING_SKILL_ID,
      prerequisites: [
        bottleOwned ? "Fish special-drop Secret Area waters" : "Unlock Secret Area with Message in a Bottle",
      ],
      applyModifiers: (m) => {
        applyItemModifiersOrFallback(s, "melvorD:Ancient_Ring_Of_Skills", m, (mods) => {
          mods.nonCombatSkillXpPct += 8;
        });
      },
      rationale: "+8% Non-Combat Skill XP across all remaining gathering and artisan skills.",
      navTarget: { kind: "skill", skillId: FISHING_SKILL_ID, label: "Go to Fishing" },
    });
  }

  if (!hasItemInBankOrEquipped(s.items["melvorD:Crown_of_Rhaelyx"])) {
    const hasCirclet = hasItemInBankOrEquipped(s.items["melvorD:Circlet_of_Rhaelyx"]);
    const hasJewel = hasItemInBankOrEquipped(s.items["melvorD:Jewel_of_Rhaelyx"]);
    const offItemMult = 1 + s.globalModifiers.offItemChancePct / 100;
    const totalM = s.currentProgress.masteryCurrent;
    const rhaelyxProb = Math.min(0.00001, (0.00001 + 4e-8 * totalM) / 100) * offItemMult;
    // Circlet (gathering) and Jewel (artisan) drop passively while skilling toward Completion.
    const circletHrs = hasCirclet ? 0 : (1 / Math.max(1e-7, rhaelyxProb)) * (2.2 / 3600) * 0.35;
    const jewelHrs = hasJewel ? 0 : (1 / Math.max(1e-7, rhaelyxProb)) * (2.2 / 3600) * 0.35;
    const acqHours = Math.max(0.25, circletHrs + jewelHrs);

    out.push({
      id: "crown-of-rhaelyx",
      name: "Crown of Rhaelyx",
      category: "Artisan Preservation",
      acquisitionHours: acqHours,
      earlyPenaltyHours: 1,
      scaleByRemainingFraction: true,
      prerequisites: [
        hasCirclet && !hasJewel
          ? "Circlet already owned — train fast artisan skills for Jewel of Rhaelyx"
          : !hasCirclet && hasJewel
            ? "Jewel already owned — train gathering skills for Circlet of Rhaelyx"
            : "Acquire Circlet (gathering) & Jewel of Rhaelyx (artisan) via skilling",
      ],
      applyModifiers: (m) => {
        applyItemModifiersOrFallback(s, "melvorD:Crown_of_Rhaelyx", m, (mods) => {
          mods.globalPreservationPct += 10;
        });
      },
      rationale: "+10% to +25% Resource Preservation cuts raw material gathering for Smithing, Fletching, Crafting, Herblore, and Runecrafting.",
      navTarget: { kind: "skill", skillId: MINING_SKILL_ID, label: "Go to Mining" },
    });
  }

  if (!s.shopPurchasedIds.includes("melvorD:Multi_Tree")) {
    const multiTreeGp = shopGpCost(ctx.snapshot, "melvorD:Multi_Tree", 1_000_000);
    const gpHrs = gpDeficitHours(ctx, multiTreeGp);
    const shopReqs = shopRouteRequirementsForId(ctx.snapshot, "melvorD:Multi_Tree");
    const candidate: UnlockCandidate = {
      id: "multi-tree",
      name: "Multi-Tree Upgrade",
      category: "Shop Upgrade",
      acquisitionHours: Math.max(0.05, gpHrs),
      earlyPenaltyHours: Math.max(0.02, gpHrs * 0.2),
      prerequisites: ["Purchase Multi-Tree in the Shop (1M GP)"],
      applyModifiers: (m) => {
        m.multiTreeBonus += 1;
      },
      rationale: "Lets you cut two trees simultaneously, nearly doubling Woodcutting XP and Mastery speed.",
      navTarget: { kind: "shop", label: "Go to Shop" },
    };
    out.push(
      shopReqs === null
        ? candidate
        : withRoute(candidate, {
            setup: ["Multi-Tree Upgrade"],
            prerequisites: [
              ...shopReqs.filter((requirement) => requirement.kind !== "gp" && requirement.kind !== "slayerCoins"),
              ...(multiTreeGp > 0 ? [{ kind: "gp" as const, quantity: multiTreeGp }] : []),
              ...shopReqs.filter((requirement) => requirement.kind === "slayerCoins"),
            ],
            skillIds: ["melvorD:Woodcutting"],
            effects: [{ kind: "shopPurchase", purchaseId: "melvorD:Multi_Tree" }],
          }),
    );
  }

  const ag = s.skills[AGILITY_SKILL_ID];
  if (s.agilityCatalog?.pillars?.length) {
    const builtPillar = s.agilityBuiltPillarId
      ? s.agilityCatalog.pillars.find((p) => p.id === s.agilityBuiltPillarId)
      : undefined;
    for (const pillar of s.agilityCatalog.pillars) {
      if (pillar.id === s.agilityBuiltPillarId) continue;
      const testMods = emptySimModifiers();
      if (!pillar.modifiers.some((eff) => applyModEffect(eff, 1, testMods))) continue;
      const agHrs = ag && ag.level < pillar.level ? ctx.estimateSkillHours(AGILITY_SKILL_ID, pillar.level) : 0;
      const gpHrs = gpDeficitHours(ctx, pillar.liveGpCost);
      let itemHrs = 0;
      for (const ic of pillar.liveItemCosts) {
        const missing = Math.max(0, ic.quantity - (s.items[ic.itemId]?.bankQty ?? 0));
        if (missing > 0) itemHrs += missing * (ctx.unitHours.get(ic.itemId) ?? 0.002);
      }
      const acqHours = Math.max(0.2, agHrs + gpHrs + itemHrs);
      out.push(
        withRoute(
          {
            id: pillar.id === "melvorF:PillarofSkilling" ? "agility-pillar-skilling" : `agility-pillar-${pillar.id.replace(/^melvor[DF]:/, "").toLowerCase()}`,
            name: `Agility ${pillar.name}`,
            category: "Agility",
            acquisitionHours: acqHours,
            earlyPenaltyHours: Math.max(0.15, itemHrs + gpHrs * 0.4),
            scaleByRemainingFraction: agHrs > 2,
            prepTargetSkillId: AGILITY_SKILL_ID,
            prerequisites: [
              ...(ag && ag.level < pillar.level ? [`Reach Agility ${pillar.level} (~${formatHoursShort(agHrs)})`] : []),
              ...(gpHrs > 0 ? [`Save ${formatCount(pillar.liveGpCost)} GP (~${formatHoursShort(gpHrs)})`] : [`Build ${pillar.name} in Slot 10`]),
            ],
            applyModifiers: (m) => {
              if (builtPillar) {
                for (const eff of builtPillar.modifiers) applyModEffect(eff, -1, m);
              }
              for (const eff of pillar.modifiers) applyModEffect(eff, 1, m);
              if (ag && ag.level < pillar.level) m.excludedSkillLevelingIds = new Set([AGILITY_SKILL_ID]);
            },
            rationale: `Builds ${pillar.name} in Agility Slot 10 using live build costs and modifiers.`,
            navTarget: { kind: "skill", skillId: AGILITY_SKILL_ID, label: "Go to Agility" },
          },
          {
            setup: [pillar.name],
            prerequisites: [
              { kind: "level", skillId: AGILITY_SKILL_ID, level: pillar.level },
              ...(pillar.liveGpCost > 0 ? [{ kind: "gp" as const, quantity: pillar.liveGpCost }] : []),
              ...itemRequirements(pillar.liveItemCosts),
            ],
            skillIds: effectedSkills(pillar.modifiers),
            effects: [{ kind: "agilityPillar", pillarId: pillar.id }],
          },
        ),
      );
    }
  } else if (s.agilityBuiltPillarId !== "melvorF:PillarofSkilling") {
    const ag = s.skills[AGILITY_SKILL_ID];
    const agHrs = ag && ag.level < 99 ? ctx.estimateSkillHours(AGILITY_SKILL_ID) : 0;
    const gpHrs = gpDeficitHours(ctx, 50_000_000);
    const goldNeed = Math.max(0, 5000 - (s.items["melvorD:Gold_Bar"]?.bankQty ?? 0));
    const silverNeed = Math.max(0, 5000 - (s.items["melvorD:Silver_Bar"]?.bankQty ?? 0));
    const barHrs =
      goldNeed * (ctx.unitHours.get("melvorD:Gold_Bar") ?? 0.002) +
      silverNeed * (ctx.unitHours.get("melvorD:Silver_Bar") ?? 0.002);
    const acqHours = Math.max(0.5, agHrs + gpHrs + barHrs);
    out.push(
      withRoute(
        {
          id: "agility-pillar-skilling",
          name: "Agility Pillar of Skilling",
          category: "Agility",
          acquisitionHours: acqHours,
          earlyPenaltyHours: Math.max(0.25, barHrs + gpHrs * 0.4),
          scaleByRemainingFraction: true,
          prepTargetSkillId: AGILITY_SKILL_ID,
          prerequisites: [
            ...(ag && ag.level < 99 ? [`Reach Agility 99 (~${formatHoursShort(agHrs)})`] : []),
            ...(barHrs > 0.2 ? [`Supply ${formatCount(goldNeed)} Gold & ${formatCount(silverNeed)} Silver Bars`] : []),
            ...(gpHrs > 0 ? [`Save 50M GP (~${formatHoursShort(gpHrs)})`] : ["Build Pillar of Skilling in Slot 10"]),
          ],
          applyModifiers: (m) => {
            m.globalDoublingPct += 3;
            m.globalPreservationPct += 3;
            m.globalMasteryXpPct += 2;
            m.farmingYieldBonusPct += 10;
            if (ag && ag.level < 99) m.excludedSkillLevelingIds = new Set([AGILITY_SKILL_ID]);
          },
          rationale: "+3% global Doubling, +3% global Preservation, +2% Mastery XP, and +10% Farming crop yield.",
          navTarget: { kind: "skill", skillId: AGILITY_SKILL_ID, label: "Go to Agility" },
        },
        {
          setup: ["Pillar of Skilling"],
          prerequisites: [
            { kind: "level", skillId: AGILITY_SKILL_ID, level: 99 },
            { kind: "gp", quantity: 50_000_000 },
            { kind: "item", itemId: "melvorD:Gold_Bar", quantity: 5000, consume: true },
            { kind: "item", itemId: "melvorD:Silver_Bar", quantity: 5000, consume: true },
          ],
          skillIds: undefined,
          effects: [{ kind: "agilityPillar", pillarId: "melvorF:PillarofSkilling" }],
        },
      ),
    );
  }

  if (!s.pets["melvorF:Otto"]?.unlocked) {
    const itmCleared = (s.dungeons["melvorF:Into_the_Mist"]?.completions ?? 0) > 0;
    const itmHrs = itmCleared ? 0 : ctx.estimateDungeonHours("melvorF:Into_the_Mist");
    const slayer = s.skills["melvorD:Slayer"];
    const slayerGap = slayer && slayer.level < 90 ? ctx.estimateSkillHours("melvorD:Slayer", 90) : 0;
    const weight = Math.max(100, s.pets["melvorF:Otto"]?.weight ?? 7500);
    const q = geometricRollQuantiles(1 / weight);
    const dwMonsters = Object.values(s.monsters).filter((m) => m.slayerAreaId === "melvorF:Dark_Waters");
    let fastestKillSec = 10;
    if (dwMonsters.length > 0) {
      let bestSec = Infinity;
      for (const m of dwMonsters) {
        const sec = ctx.estimateMonsterSeconds(m.id).seconds;
        if (sec > 0 && sec < bestSec) bestSec = sec;
      }
      if (Number.isFinite(bestSec)) fastestKillSec = Math.max(3, bestSec);
    } else {
      fastestKillSec = Math.max(6, ctx.estimateMonsterSeconds("melvorF:Umbora").seconds || 10);
    }
    const acqHours = Math.max(1, itmHrs + slayerGap + q.expected * (fastestKillSec / 3600));
    out.push({
      id: "pet-otto",
      name: "Otto Pet (Dark Waters)",
      category: "Combat Pet",
      acquisitionHours: acqHours,
      earlyPenaltyHours: Math.max(1, acqHours * 0.35),
      scaleByRemainingFraction: true,
      prerequisites: ["Unlock Dark Waters Slayer area (Lv 90 Slayer + Into the Mist)"],
      applyModifiers: (m) => {
        m.flatAttackIntervalMs -= 100;
      },
      rationale: "-0.10s base combat Attack Interval speeds up all remaining combat, dungeon, and Slayer grinds.",
      navTarget: { kind: "combat", label: "Go to Combat" },
    });
  }

  if (!s.pets["melvorD:Ty"]?.unlocked) {
    let intSum = 0;
    let intCount = 0;
    let poolSum = 0;
    let poolCount = 0;
    for (const sk of Object.values(s.skills)) {
      if (!sk.hasMastery || sk.masteryActions.length === 0) continue;
      const poolCap = sk.baseMasteryPoolCap > 0 ? sk.baseMasteryPoolCap : sk.masteryActions.length * 500_000;
      poolSum += Math.min(100, (sk.masteryPoolXp / poolCap) * 100);
      poolCount += 1;
      for (const act of sk.masteryActions) {
        if (act.masteryLevel < 99 && act.baseIntervalMs > 0) {
          intSum += act.currentIntervalMs ?? act.baseIntervalMs;
          intCount += 1;
        }
      }
    }
    const tyIntervalMs = intCount > 0 ? intSum / intCount : 2_200;
    const tyPoolPct = poolCount > 0 ? poolSum / poolCount : 60;
    const exp = computeSkillPetExpectation({
      intervalMs: tyIntervalMs,
      virtualLevel: 99,
      petLocationChancePct: 0,
      masteryPoolProgressPct: tyPoolPct,
      scaleWithMasteryPool: true,
      isFarming: false,
    });
    const rawHours = (exp.expectedActions * (tyIntervalMs / 1000)) / 3600;
    const acqHours = Math.max(1, rawHours * 0.65);
    out.push({
      id: "pet-ty",
      name: "Ty Pet (Mastery)",
      category: "Mastery Pet",
      acquisitionHours: acqHours,
      earlyPenaltyHours: 0,
      scaleByRemainingFraction: true,
      prerequisites: ["Train mastery skills with high Mastery Pool %"],
      applyModifiers: (m) => {
        m.globalMasteryXpPct += 3;
      },
      rationale: "+3% Mastery XP in all skills; pool% scales its drop chance directly.",
      navTarget: { kind: "skill", skillId: FIREMAKING_SKILL_ID, label: "Go to Mastery Skills" },
    });
  }

  // Charge Stone of Rhaelyx: +15% extra Global Preservation when equipped on Crown (+25% total).
  const stonesBanked = s.items["melvorD:Charge_Stone_of_Rhaelyx"]?.bankQty ?? 0;
  const hasCrownOrPieces =
    hasItemInBankOrEquipped(s.items["melvorD:Crown_of_Rhaelyx"]) ||
    (hasItemInBankOrEquipped(s.items["melvorD:Circlet_of_Rhaelyx"]) &&
      hasItemInBankOrEquipped(s.items["melvorD:Jewel_of_Rhaelyx"]));
  if (stonesBanked > 0 && hasCrownOrPieces) {
    const artisanIds = [
      "melvorD:Smithing",
      "melvorD:Fletching",
      "melvorD:Crafting",
      "melvorD:Runecrafting",
      HERBLORE_SKILL_ID,
      SUMMONING_SKILL_ID,
      "melvorD:Cooking",
    ];
    let artisanActiveHours = 0;
    let estArtisanActions = 0;
    let presSum = 0;
    let presCount = 0;
    for (const id of artisanIds) {
      const plan = ctx.baselineMasteryPlans.get(id);
      if (plan) {
        artisanActiveHours += plan.totalActiveHours;
        for (const st of plan.steps) estArtisanActions += st.actionsCount;
      }
      const sk = s.skills[id];
      if (sk) {
        presSum += effectivePreservationRatio(sk.preservationPct, sk.preservationCapPct - BASE_PRESERVATION_CAP_PCT, false);
        presCount += 1;
      }
    }
    if (estArtisanActions <= 0) estArtisanActions = Math.max(1, (artisanActiveHours * 3600) / 2.2);
    const avgPresProb = presCount > 0 ? presSum / presCount : 0.25;
    const actionsPerStone = Math.min(20_000, Math.round(1000 / Math.max(0.05, avgPresProb)));
    const stoneCoverage = Math.min(1, (stonesBanked * actionsPerStone) / Math.max(1, estArtisanActions));
    if (artisanActiveHours > 0.5 && stoneCoverage > 0.01) {
      out.push({
        id: "charge-stone-rhaelyx",
        name: "Equip Charge Stone on Crown of Rhaelyx",
        category: "Artisan Preservation",
        acquisitionHours: 0.03,
        earlyPenaltyHours: 0,
        scaleByRemainingFraction: false,
        rawSavingsScale: stoneCoverage,
        prerequisites: [`${formatCount(stonesBanked)} Charge Stone(s) in bank (~${formatCount(stonesBanked * actionsPerStone)} artisan actions)`],
        applyModifiers: (m) => {
          m.globalPreservationPct += 15;
        },
        rationale: "Upgrades Crown of Rhaelyx from +10% to +25% Global Resource Preservation while Charge Stones hold.",
        navTarget: { kind: "skill", skillId: "melvorD:Smithing", label: "Go to Smithing" },
      });
    }
  }

  // Auto-discover Shop Upgrades: Auto-Eat I-III, Dragon Tools, Redwood Cooking Fire, Skilling Gloves, Township Shop Pets.
  const purchasedSet = new Set(s.shopPurchasedIds);
  const autoDiscoveredIds = new Set<string>();
  const skipShopPatterns = ["Skillcape", "Perpetual_Haste", "Expanded_Knowledge", "Master_of_Nature", "Art_of_Control", "Cape_of_Completion"];
  for (const p of s.shopCatalog ?? []) {
    if (purchasedSet.has(p.id)) continue;
    if (p.buyLimit !== undefined && p.timesBought !== undefined && p.timesBought >= p.buyLimit) continue;
    if (skipShopPatterns.some((pat) => p.id.includes(pat))) continue;

    const isAutoEat = p.id.includes("Auto_Eat") || p.id.includes("AutoEat") || p.modifiers.some((e) => e.modifierId === "melvorD:autoEatThreshold");
    const isToolOrFire =
      p.id.includes("Dragon_Axe") ||
      p.id.includes("Dragon_Fishing_Rod") ||
      p.id.includes("Dragon_Pickaxe") ||
      p.id.includes("Redwood_Cooking_Fire") ||
      p.id.includes("Cooking_Fire") ||
      p.id.includes("Axe") ||
      p.id.includes("Pickaxe") ||
      p.id.includes("Fishing_Rod");
    const isSkillingGloves = p.id.includes("_Gloves") && p.modifiers.length > 0;
    const isShopPet = Boolean(p.containsPetId && s.pets[p.containsPetId] && !s.pets[p.containsPetId]!.unlocked);

    if (!isAutoEat && !isToolOrFire && !isSkillingGloves && !isShopPet) continue;
    if (p.modifiers.length === 0) continue;

    const testMods = emptySimModifiers();
    let anyModeled = false;
    for (const eff of p.modifiers) {
      if (applyModEffect(eff, 1, testMods)) anyModeled = true;
    }
    if (!anyModeled) continue;

    // Respect skill, dungeon, and Township prerequisites on shop upgrades.
    let prereqHours = 0;
    const prereqs: string[] = [];
    if (p.requiresSkillId && p.requiresSkillLevel) {
      const sk = s.skills[p.requiresSkillId];
      if (sk && sk.level < p.requiresSkillLevel) {
        const h = ctx.estimateSkillHours(p.requiresSkillId, p.requiresSkillLevel);
        prereqHours += h;
        prereqs.push(`Reach ${sk.name} Lv ${p.requiresSkillLevel} (~${formatHoursShort(h)})`);
      }
    }
    if (p.requiresDungeonId) {
      const dung = s.dungeons[p.requiresDungeonId];
      const reqCount = p.requiresDungeonCount ?? 1;
      if (dung && dung.completions < reqCount) {
        const h = ctx.estimateDungeonHours(p.requiresDungeonId) * (reqCount - dung.completions);
        prereqHours += h;
        prereqs.push(`Clear ${dung.name} x${reqCount}`);
      }
    }
    if (p.requiresTownshipTasks && s.townshipTasksCompleted < p.requiresTownshipTasks) {
      const missingT = p.requiresTownshipTasks - s.townshipTasksCompleted;
      prereqHours += missingT * 0.14;
      prereqs.push(`Complete ${missingT} more Township tasks`);
    }
    const gpHrs = gpDeficitHours(ctx, p.gpCost);
    const scHrs = p.scCost > 0 ? Math.max(0, p.scCost - s.slayerCoins) / Math.max(1, ctx.slayerCoinsPerHour ?? 50_000) : 0;
    let itemHrs = 0;
    for (const ic of p.itemCosts) {
      const def = Math.max(0, ic.quantity - (s.items[ic.itemId]?.bankQty ?? 0));
      if (def > 0) itemHrs += def * (ctx.unitHours.get(ic.itemId) ?? 0.002);
    }
    if (p.gpCost > 0) prereqs.push(`${formatCount(p.gpCost)} GP in Shop`);
    if (p.scCost > 0) prereqs.push(`${formatCount(p.scCost)} Slayer Coins in Shop`);
    const acq = Math.max(0.03, prereqHours + gpHrs + scHrs + itemHrs);
    const slug = p.id.replace(/^melvor[DF]:/, "").toLowerCase().replace(/[^a-z0-9]+/g, "-");
    if (autoDiscoveredIds.has(slug)) continue;
    autoDiscoveredIds.add(slug);

    const shopRouteReqs = shopRouteRequirements(s, p);
    const shopCandidate: UnlockCandidate = {
      id: `shop-${slug}`,
      name: p.name,
      category: isAutoEat ? "Combat Safety" : isShopPet ? "Township Shop Pet" : isSkillingGloves ? "Skilling Gloves" : "Shop Upgrade",
      acquisitionHours: acq,
      earlyPenaltyHours: Math.max(0.02, gpHrs + scHrs + itemHrs),
      scaleByRemainingFraction: prereqHours > 5,
      prerequisites: prereqs.length > 0 ? prereqs : [`Buy ${p.name} in Shop`],
      applyModifiers: (m) => {
        for (const eff of p.modifiers) applyModEffect(eff, 1, m);
      },
      rationale: isAutoEat
        ? "Raises Auto-Eat threshold to unlock safer idle combat and higher-tier dungeon clears."
        : `Permanent Shop upgrade (${p.name}) auto-discovered from live Base Game shop modifiers.`,
      navTarget: { kind: "shop", label: "Go to Shop" },
    };
    out.push(
      shopRouteReqs === null
        ? shopCandidate
        : withRoute(shopCandidate, {
            setup: [p.name],
            prerequisites: shopRouteReqs,
            skillIds: effectedSkills(p.modifiers),
            effects: [
              { kind: "shopPurchase", purchaseId: p.id },
              ...p.containsItemIds.map((itemId) => ({ kind: "ownedItem" as const, itemId })),
            ],
          }),
    );
  }

  // Aorpheat's Signet Ring: +10% Global Item Doubling, -5% Combat Loot Doubling, and +100% GP from
  // Agility/Thieving/Combat in the fallback (Firemaking log GP is not modelled).
  if (!hasItemInBankOrEquipped(s.items["melvorD:Aorpheats_Signet_Ring"])) {
    const hasA = (s.items["melvorD:Signet_Ring_Half_A"]?.bankQty ?? 0) > 0;
    const hasB = (s.items["melvorD:Signet_Ring_Half_B"]?.bankQty ?? 0) > 0;
    const hasTopaz = hasItemInBankOrEquipped(s.items["melvorD:Gold_Topaz_Ring"]);
    const applySignetFallback = (m: SimModifiers): void => {
      m.globalDoublingPct += 10;
      m.combatLootDoublingPct = (m.combatLootDoublingPct ?? 0) - 5;
      m.agilityGpGainPct += 100;
      m.thievingGpGainPct += 100;
      m.combatGpGainPct += 100;
    };
    if (hasA && hasB) {
      out.push(
        withRoute(
          {
            id: "aorpheats-signet-ring",
            name: "Combine Aorpheat's Signet Ring",
            category: "Skilling Ring",
            acquisitionHours: 0.02,
            earlyPenaltyHours: 0,
            scaleByRemainingFraction: false,
            prerequisites: ["Click Signet Ring Half (a) + (b) in Bank to combine"],
            applyModifiers: (m) => {
              applyItemModifiersOrFallback(s, "melvorD:Aorpheats_Signet_Ring", m, applySignetFallback);
            },
            rationale: "Instant combine for +10% Global Item Doubling (-5% net Combat Loot Doubling) and +100% GP from Thieving, Agility, and Combat.",
            navTarget: { kind: "skill", skillId: "melvorD:Crafting", label: "Go to Bank" },
          },
          {
            setup: ["Combine Aorpheat's Signet Ring"],
            prerequisites: [
              { kind: "item", itemId: "melvorD:Signet_Ring_Half_A", quantity: 1, consume: true },
              { kind: "item", itemId: "melvorD:Signet_Ring_Half_B", quantity: 1, consume: true },
            ],
            skillIds: undefined,
            effects: [{ kind: "ownedItem", itemId: "melvorD:Aorpheats_Signet_Ring" }],
          },
        ),
      );
    } else if (!s.globalModifiers.allowSignetDrops && hasTopaz) {
      out.push({
        id: "aorpheats-signet-ring",
        name: "Equip Gold Topaz Ring (Farm Signet Ring)",
        category: "Skilling Ring",
        acquisitionHours: 0.05,
        earlyPenaltyHours: 0,
        scaleByRemainingFraction: true,
        prerequisites: [
          `Equip Gold Topaz Ring to unlock Signet Ring Half ${!hasA && !hasB ? "(a) & (b)" : !hasA ? "(a)" : "(b)"} drops`,
        ],
        applyModifiers: (m) => {
          applyItemModifiersOrFallback(s, "melvorD:Aorpheats_Signet_Ring", m, applySignetFallback);
        },
        rationale: "+10% Global Item Doubling (-5% net Combat Loot Doubling) & +100% GP from Thieving, Agility, and Combat once both halves drop.",
        navTarget: { kind: "skill", skillId: "melvorD:Crafting", label: "Go to Crafting" },
      });
    }
  }

  // Chapeau Noir: +10% Combat Loot Doubling & +10% Thieving Item Doubling (from Thieving).
  if (!hasItemInBankOrEquipped(s.items["melvorF:Chapeau_Noir"]) && s.skills["melvorD:Thieving"]) {
    const chapeauItem = s.items["melvorF:Chapeau_Noir"];
    const bestSrc = chapeauItem?.sources.find((src) => src.kind === "skill" && src.sourceId === "melvorD:Thieving");
    const dropProb = bestSrc && bestSrc.probability > 0 ? bestSrc.probability : 1 / 5000;
    const thievIntHrs = 2.6 / 3600;
    const thievRem = skillRemainingTotal(ctx, "melvorD:Thieving");
    const rawHrs = Math.min(25, (1 / dropProb) * thievIntHrs);
    const acq = Math.max(0.5, rawHrs);
    out.push({
      id: "chapeau-noir",
      name: "Chapeau Noir (Thieving Hat)",
      category: "Skilling Gear",
      acquisitionHours: acq,
      earlyPenaltyHours: thievRem > rawHrs ? 0.25 : rawHrs * 0.5,
      scaleByRemainingFraction: true,
      prerequisites: ["Pickpocket Thieving NPCs for Chapeau Noir drop"],
      applyModifiers: (m) => {
        applyItemModifiersOrFallback(s, "melvorF:Chapeau_Noir", m, (mods) => {
          mods.combatLootDoublingPct = (mods.combatLootDoublingPct ?? 0) + 10;
          addSkillRec(mods.skillDoublingBonusPct, "melvorD:Thieving", 10);
        });
      },
      rationale: "+10% Combat Loot Doubling and +10% Thieving Item Doubling.",
      navTarget: { kind: "skill", skillId: "melvorD:Thieving", label: "Go to Thieving" },
    });
  }

  // Saki Pet (+1% global Mastery XP upon hitting virtual Mastery 120 in any action).
  if (s.pets["melvorF:Saki"] && !s.pets["melvorF:Saki"].unlocked) {
    let bestExtraHrs = Infinity;
    let bestActName = "highest-mastery action";
    let bestSkillId = FIREMAKING_SKILL_ID;
    for (const sk of Object.values(s.skills)) {
      if (!sk.hasMastery || sk.id === FARMING_SKILL_ID) continue;
      // Shared game-faithful formula inputs (rates.masteryFormulaCounts).
      const counts = masteryFormulaCounts(sk);
      for (const act of sk.masteryActions) {
        if (act.masteryLevel < 90 || act.baseIntervalMs <= 0) continue;
        const remXp = Math.max(0, xpForLevel(120) - act.masteryXp);
        const intMs = act.currentIntervalMs ?? act.baseIntervalMs;
        const mxp = masteryXpPerAction({
          unlockedActions: counts.unlockedActions,
          totalCurrentMasteryLevels: counts.totalCurrentLevels,
          trueMaxMasteryLevels: counts.trueTotalActions * 99,
          trueTotalActions: counts.trueTotalActions,
          actionMasteryLevel: Math.max(99, act.masteryLevel),
          modifiedIntervalMs: intMs,
          masteryXpModPct: sk.masteryXpModPct,
          skillLevel: Math.max(99, sk.level),
          halveMasteryXp: s.globalModifiers.halveMasteryXp,
        }).actionMasteryXp;
        const hrs = (remXp / Math.max(1, mxp)) * (intMs / 3_600_000);
        if (hrs < bestExtraHrs) {
          bestExtraHrs = hrs;
          bestActName = act.name;
          bestSkillId = sk.id;
        }
      }
    }
    if (Number.isFinite(bestExtraHrs) && bestExtraHrs < 400) {
      out.push({
        id: "pet-saki",
        name: "Saki Pet (Virtual Mastery 120)",
        category: "Mastery Pet",
        acquisitionHours: Math.max(1, bestExtraHrs),
        earlyPenaltyHours: Math.max(1, bestExtraHrs * 0.8),
        scaleByRemainingFraction: true,
        prerequisites: [`Push ${bestActName} to Virtual Mastery 120 (~${formatHoursShort(bestExtraHrs)})`],
        applyModifiers: (m) => {
          m.globalMasteryXpPct += 1;
        },
        rationale: "+1% global Mastery XP across all remaining Base Game skills.",
        navTarget: { kind: "skill", skillId: bestSkillId, label: "Go to Mastery Skill" },
      });
    }
  }

  // Locked GP Summoning Synergies (Leprechaun+Monkey, Leprechaun+Devil, Pig+Octopus) when GP farming is a real bottleneck.
  if ((routeOnly || (ctx.activeGpFarmHours ?? 0) > 2) && s.skills[SUMMONING_SKILL_ID]) {
    const unlockedSyn = new Set(s.unlockedSummoningSynergies ?? []);
    const gpSynSpecs: ReadonlyArray<{
      id: string;
      key: string;
      name: string;
      famA: string;
      famB: string;
      lvlReq: number;
      targetSkillId: string;
      rationale: string;
    }> = [
      {
        id: "gp-syn-leprechaun-monkey",
        key: "melvorF:Leprechaun|melvorF:Monkey",
        name: "Unlock Leprechaun + Monkey GP Synergy",
        famA: "melvorF:Leprechaun",
        famB: "melvorF:Monkey",
        lvlReq: 55,
        targetSkillId: "melvorD:Thieving",
        rationale: "Auto-sells Thieving common drops for 15x GP value, slashing active GP farming hours.",
      },
      {
        id: "gp-syn-leprechaun-devil",
        key: "melvorF:Devil|melvorF:Leprechaun",
        name: "Unlock Leprechaun + Devil GP Synergy",
        famA: "melvorF:Leprechaun",
        famB: "melvorF:Devil",
        lvlReq: 90,
        targetSkillId: "melvorD:Thieving",
        rationale: "50% chance for +100% GP and 35% for 4x items while Thieving to cut GP grind time.",
      },
      {
        id: "gp-syn-pig-octopus",
        key: "melvorF:Octopus|melvorF:Pig",
        name: "Unlock Pig + Octopus GP Synergy",
        famA: "melvorF:Octopus",
        famB: "melvorF:Pig",
        lvlReq: 25,
        targetSkillId: FISHING_SKILL_ID,
        rationale: "75% chance for bonus cooked fish while Fishing, boosting GP/hr and combat food yield.",
      },
    ];
    const sumSkill = s.skills[SUMMONING_SKILL_ID]!;
    for (const gpSyn of gpSynSpecs) {
      if (unlockedSyn.has(gpSyn.key)) continue;
      const lvlGap = sumSkill.level < gpSyn.lvlReq ? ctx.estimateSkillHours(SUMMONING_SKILL_ID, gpSyn.lvlReq) : 0;
      const mA = s.summoningMarkCounts[gpSyn.famA] ?? 0;
      const mB = s.summoningMarkCounts[gpSyn.famB] ?? 0;
      const missingMarks = Math.max(0, 16 - mA) + Math.max(0, 16 - mB);
      const markHrs = missingMarks * 0.25;
      const acq = Math.max(0.5, lvlGap + markHrs);
      out.push(
        withRoute(
          {
            id: gpSyn.id,
            name: gpSyn.name,
            category: "GP Synergy",
            acquisitionHours: acq,
            earlyPenaltyHours: Math.max(0.25, markHrs * 0.4),
            scaleByRemainingFraction: false,
            prepTargetSkillId: gpSyn.targetSkillId,
            prerequisites: [
              ...(lvlGap > 0.1 ? [`Reach Summoning Lv ${gpSyn.lvlReq}`] : []),
              ...(missingMarks > 0 ? [`Discover ~${missingMarks} more marks for ${shortId(gpSyn.famA)} & ${shortId(gpSyn.famB)}`] : []),
            ],
            applyModifiers: (m) => {
              m.unlockedSynergyKeys = new Set([...(m.unlockedSynergyKeys ?? []), gpSyn.key]);
            },
            rationale: gpSyn.rationale,
            navTarget: { kind: "skill", skillId: SUMMONING_SKILL_ID, label: "Go to Summoning" },
          },
          {
            setup: [gpSyn.name],
            prerequisites: [
              { kind: "level", skillId: SUMMONING_SKILL_ID, level: gpSyn.lvlReq },
              { kind: "mark", familiarId: gpSyn.famA, count: 16 },
              { kind: "mark", familiarId: gpSyn.famB, count: 16 },
            ],
            skillIds: [gpSyn.targetSkillId],
          },
        ),
      );
    }
  }

  return out;
}

const SKILLING_OUTFIT_SETS: ReadonlyArray<{
  prefix: string;
  skillId: string;
  skillName: string;
}> = [
  { prefix: "melvorF:Woodcutters", skillId: "melvorD:Woodcutting", skillName: "Woodcutting" },
  { prefix: "melvorF:Burning_Mans", skillId: FIREMAKING_SKILL_ID, skillName: "Firemaking" },
  { prefix: "melvorF:Fishermans", skillId: FISHING_SKILL_ID, skillName: "Fishing" },
  { prefix: "melvorF:Miners", skillId: MINING_SKILL_ID, skillName: "Mining" },
  { prefix: "melvorF:Blacksmiths", skillId: "melvorD:Smithing", skillName: "Smithing" },
  { prefix: "melvorF:Fletchers", skillId: "melvorD:Fletching", skillName: "Fletching" },
  { prefix: "melvorF:Crafters", skillId: "melvorD:Crafting", skillName: "Crafting" },
  { prefix: "melvorF:Runecrafters", skillId: "melvorD:Runecrafting", skillName: "Runecrafting" },
  { prefix: "melvorF:Potion_Makers", skillId: HERBLORE_SKILL_ID, skillName: "Herblore" },
  { prefix: "melvorF:Performance_Enhancing", skillId: AGILITY_SKILL_ID, skillName: "Agility" },
  { prefix: "melvorF:Star_Gazing", skillId: ASTROLOGY_SKILL_ID, skillName: "Astrology" },
];

const OUTFIT_TIERS: ReadonlyArray<{ suffix: string; tasksReq: number }> = [
  { suffix: "Hat", tasksReq: 20 },
  { suffix: "Body", tasksReq: 40 },
  { suffix: "Leggings", tasksReq: 60 },
  { suffix: "Boots", tasksReq: 80 },
];

function buildTownshipOutfitCandidates(ctx: UnlockPlannerContext): UnlockCandidate[] {
  const s = ctx.snapshot;
  const out: UnlockCandidate[] = [];
  const purchased = new Set(s.shopPurchasedIds);
  const unlockedPieces: Array<{ itemId: string; skillId: string; skillName: string }> = [];
  const lockedPieces: Array<{ itemId: string; skillId: string; skillName: string; tasksReq: number }> = [];

  for (const setSpec of SKILLING_OUTFIT_SETS) {
    const sk = s.skills[setSpec.skillId];
    if (!sk || sk.level >= 99) continue;
    for (const tier of OUTFIT_TIERS) {
      const itemId = `${setSpec.prefix}_${tier.suffix}`;
      const isOwned = purchased.has(itemId) || (s.items[itemId]?.bankQty ?? 0) > 0;
      if (isOwned) continue;
      if (s.townshipTasksCompleted >= tier.tasksReq) {
        unlockedPieces.push({ itemId, skillId: setSpec.skillId, skillName: setSpec.skillName });
      } else {
        lockedPieces.push({ itemId, skillId: setSpec.skillId, skillName: setSpec.skillName, tasksReq: tier.tasksReq });
      }
    }
  }

  if (unlockedPieces.length > 0) {
    const gpCost = unlockedPieces.reduce((sum, p) => sum + shopGpCost(ctx.snapshot, p.itemId, 100_000), 0);
    const gpHrs = gpDeficitHours(ctx, gpCost);
    const skillsList = [...new Set(unlockedPieces.map((p) => p.skillName))];
    out.push(
      withRoute(
        {
          id: "township-outfits-unlocked",
          name: `Buy Unlocked Skilling Outfits (${unlockedPieces.length} pcs)`,
          category: "Township Outfits",
          acquisitionHours: Math.max(0.02, gpHrs),
          earlyPenaltyHours: gpHrs,
          scaleByRemainingFraction: false,
          prerequisites: [
            `Already unlocked (${s.townshipTasksCompleted} Township tasks): ${skillsList.slice(0, 4).join(", ")}${skillsList.length > 4 ? ` +${skillsList.length - 4}` : ""}`,
            `${formatCount(gpCost)} GP in Shop → Township`,
          ],
          applyModifiers: (m) => {
            for (const p of unlockedPieces) {
              addSkillRec(m.skillXpBonusPct, p.skillId, 2);
            }
          },
          rationale: "+2% Skill XP per piece on remaining Lv < 99 skills for only 100k GP each in Shop.",
          navTarget: { kind: "shop", label: "Go to Shop" },
        },
        {
          setup: ["Township skilling outfits"],
          prerequisites: gpCost > 0 ? [{ kind: "gp", quantity: gpCost }] : [],
          skillIds: [...new Set(unlockedPieces.map((p) => p.skillId))],
          effects: unlockedPieces.flatMap((p) => [
            { kind: "shopPurchase" as const, purchaseId: shopPurchaseIdForItem(s, p.itemId) },
            { kind: "ownedItem" as const, itemId: p.itemId },
          ]),
        },
      ),
    );
  }

  if (lockedPieces.length > 0) {
    const maxReq = Math.max(...lockedPieces.map((p) => p.tasksReq));
    const missingTasks = Math.max(1, maxReq - s.townshipTasksCompleted);
    let taskHours = missingTasks * 0.14;
    const incompleteTasks = s.townshipCatalog?.incompleteTasks;
    if (incompleteTasks && incompleteTasks.length > 0) {
      const taskCosts = incompleteTasks
        .map((t) => {
          let h = 0;
          for (const g of t.itemGoals) {
            h += g.quantity * (ctx.unitHours.get(g.itemId) ?? 0.001);
          }
          return Math.max(0.02, Math.min(2.0, h));
        })
        .sort((a, b) => a - b);
      taskHours = taskCosts.slice(0, missingTasks).reduce((sum, h) => sum + h, 0);
    }
    const gpCost = lockedPieces.reduce((sum, p) => sum + shopGpCost(ctx.snapshot, p.itemId, 100_000), 0);
    const gpHrs = gpDeficitHours(ctx, gpCost);
    const acq = Math.max(0.25, taskHours + gpHrs);
    out.push({
      id: "township-outfits-remaining",
      name: `Reach ${maxReq} Township Tasks (Skilling Outfits)`,
      category: "Township Outfits",
      acquisitionHours: acq,
      earlyPenaltyHours: gpHrs + taskHours * 0.4,
      scaleByRemainingFraction: missingTasks > 20,
      prerequisites: [
        `Complete ${missingTasks} more Township tasks (${s.townshipTasksCompleted}/${maxReq})`,
        `Spend ${formatCount(gpCost)} GP on ${lockedPieces.length} outfit pieces`,
      ],
      applyModifiers: (m) => {
        for (const p of lockedPieces) {
          addSkillRec(m.skillXpBonusPct, p.skillId, 2);
        }
      },
      rationale: `Unlocks Leggings/Boots (+2% Skill XP per piece) across ${[...new Set(lockedPieces.map((p) => p.skillName))].length} un-99 skills.`,
      navTarget: { kind: "skill", skillId: "melvorD:Township", label: "Go to Township" },
    });
  }

  return out;
}

interface ObstacleSpec {
  id: string;
  cat: number;
  levelReq: number;
  gpCost: number;
  itemCosts: ReadonlyArray<{ itemId: string; quantity: number }>;
  apply: (m: SimModifiers, mult: number) => void;
}

const AGILITY_OBSTACLE_SPECS: Record<string, ObstacleSpec> = {
  "melvorF:CargoNet": {
    id: "melvorF:CargoNet", cat: 0, levelReq: 1, gpCost: 0, itemCosts: [],
    apply: (m, mult) => {
      addSkillRec(m.skillMasteryBonusPct, FISHING_SKILL_ID, 2 * mult);
      m.currencyGainPct += 3 * mult;
    },
  },
  "melvorF:MonkeyBars": {
    id: "melvorF:MonkeyBars", cat: 1, levelReq: 10, gpCost: 0, itemCosts: [{ itemId: "melvorD:Oak_Logs", quantity: 250 }],
    apply: (m, mult) => { addSkillRec(m.skillIntervalBonusPct, FIREMAKING_SKILL_ID, -4 * mult); },
  },
  "melvorF:RopeJump": {
    id: "melvorF:RopeJump", cat: 1, levelReq: 10, gpCost: 0, itemCosts: [],
    apply: (m, mult) => { addSkillRec(m.skillMasteryBonusPct, "melvorD:Smithing", 3 * mult); },
  },
  "melvorF:PitJump": {
    id: "melvorF:PitJump", cat: 2, levelReq: 20, gpCost: 0, itemCosts: [{ itemId: "melvorD:Raw_Herring", quantity: 300 }, { itemId: "melvorD:Raw_Salmon", quantity: 300 }],
    apply: (m, mult) => {
      m.globalSkillXpPct += 3 * mult;
      addSkillRec(m.skillXpBonusPct, AGILITY_SKILL_ID, -4 * mult);
    },
  },
  "melvorF:SteppingStones": {
    id: "melvorF:SteppingStones", cat: 2, levelReq: 20, gpCost: 0, itemCosts: [{ itemId: "melvorD:Willow_Logs", quantity: 300 }, { itemId: "melvorD:Teak_Logs", quantity: 300 }],
    apply: (m, mult) => {
      addSkillRec(m.skillXpBonusPct, FIREMAKING_SKILL_ID, 3 * mult);
      addSkillRec(m.skillIntervalBonusPct, "melvorD:Woodcutting", -6 * mult);
    },
  },
  "melvorF:PipeBalance": {
    id: "melvorF:PipeBalance", cat: 2, levelReq: 20, gpCost: 0, itemCosts: [{ itemId: "melvorD:Iron_Ore", quantity: 300 }, { itemId: "melvorD:Tin_Ore", quantity: 300 }],
    apply: (m, mult) => { m.globalPreservationPct += 3 * mult; },
  },
  "melvorF:GapJump": {
    id: "melvorF:GapJump", cat: 3, levelReq: 30, gpCost: 0, itemCosts: [],
    apply: (m, mult) => { addSkillRec(m.skillMasteryBonusPct, "melvorD:Runecrafting", 3 * mult); },
  },
  "melvorF:MudCrawl": {
    id: "melvorF:MudCrawl", cat: 3, levelReq: 30, gpCost: 0, itemCosts: [{ itemId: "melvorD:Garum_Herb", quantity: 250 }],
    apply: (m, mult) => {
      addSkillRec(m.skillPreservationBonusPct, HERBLORE_SKILL_ID, 3 * mult);
      addSkillRec(m.skillXpBonusPct, HERBLORE_SKILL_ID, 2 * mult);
      addSkillRec(m.skillMasteryBonusPct, HERBLORE_SKILL_ID, 2 * mult);
    },
  },
  "melvorF:TreeClimb": {
    id: "melvorF:TreeClimb", cat: 4, levelReq: 40, gpCost: 0, itemCosts: [],
    apply: (m, mult) => {
      m.globalSkillXpPct += 4 * mult;
      m.globalMasteryXpPct += 3 * mult;
      m.globalPreservationPct -= 10 * mult;
    },
  },
  "melvorF:RockClimb": {
    id: "melvorF:RockClimb", cat: 4, levelReq: 40, gpCost: 0, itemCosts: [],
    apply: (m, mult) => {
      addSkillRec(m.skillDoublingBonusPct, FISHING_SKILL_ID, 5 * mult);
      addSkillRec(m.skillDoublingBonusPct, "melvorD:Woodcutting", 5 * mult);
      addSkillRec(m.skillDoublingBonusPct, MINING_SKILL_ID, 5 * mult);
      addSkillRec(m.skillDoublingBonusPct, "melvorD:Thieving", 5 * mult);
      m.globalPreservationPct -= 10 * mult;
    },
  },
  "melvorF:TreeHop": {
    id: "melvorF:TreeHop", cat: 5, levelReq: 50, gpCost: 0, itemCosts: [],
    apply: (m, mult) => { m.globalPreservationPct += 5 * mult; },
  },
  "melvorF:RaftDrifting": {
    id: "melvorF:RaftDrifting", cat: 5, levelReq: 50, gpCost: 0, itemCosts: [],
    apply: (m, mult) => { m.farmingYieldBonusPct += 10 * mult; },
  },
  "melvorF:TreeHang": {
    id: "melvorF:TreeHang", cat: 7, levelReq: 70, gpCost: 0, itemCosts: [],
    apply: (m, mult) => {
      m.globalMasteryXpPct += 5 * mult;
      m.globalSkillXpPct -= 6 * mult;
    },
  },
  "melvorF:ALovelyJog": {
    id: "melvorF:ALovelyJog", cat: 7, levelReq: 70, gpCost: 0, itemCosts: [],
    apply: (m, mult) => {
      m.globalSkillXpPct += 5 * mult;
      m.globalMasteryXpPct -= 6 * mult;
    },
  },
  "melvorF:IceJump": {
    id: "melvorF:IceJump", cat: 8, levelReq: 80, gpCost: 0, itemCosts: [],
    apply: (m, mult) => {
      m.globalPreservationPct += 10 * mult;
      m.globalDoublingPct += 5 * mult;
    },
  },
  "melvorF:WaterJump": {
    id: "melvorF:WaterJump", cat: 8, levelReq: 80, gpCost: 0, itemCosts: [],
    apply: (m, mult) => {
      m.globalMasteryXpPct += 3 * mult;
      m.combatDpsBoostPct += 4 * mult;
    },
  },
  "melvorF:BoulderMove": {
    id: "melvorF:BoulderMove", cat: 9, levelReq: 90, gpCost: 0, itemCosts: [],
    apply: (m, mult) => { m.globalMasteryXpPct += 8 * mult; },
  },
  "melvorF:Waterfall": {
    id: "melvorF:Waterfall", cat: 9, levelReq: 90, gpCost: 0, itemCosts: [],
    apply: (m, mult) => {
      addSkillRec(m.skillIntervalBonusPct, ASTROLOGY_SKILL_ID, -5 * mult);
      addSkillRec(m.skillXpBonusPct, ASTROLOGY_SKILL_ID, 5 * mult);
      addSkillRec(m.skillMasteryBonusPct, ASTROLOGY_SKILL_ID, 5 * mult);
    },
  },
  "melvorF:LavaWaterfallDodge": {
    id: "melvorF:LavaWaterfallDodge", cat: 9, levelReq: 90, gpCost: 0, itemCosts: [],
    apply: (m, mult) => {
      m.globalPreservationPct += 10 * mult;
      m.prayerPointPreservationPct += 10 * mult;
    },
  },
};

function buildAgilityPresetCandidates(
  ctx: UnlockPlannerContext,
  agilityTopK = 3,
  routeOnly = false,
): UnlockCandidate[] {
  const ag = ctx.snapshot.skills[AGILITY_SKILL_ID];
  if (!ag || ((ctx.snapshot.agilityBuiltObstacleIds?.length ?? 0) === 0 && ag.level < 30)) {
    return [];
  }

  const catalogObstacles = ctx.snapshot.agilityCatalog?.obstacles ?? [];
  if (catalogObstacles.length > 0) {
    const obsMasteryById = new Map<string, number>();
    for (const ma of ag.masteryActions) obsMasteryById.set(ma.id, ma.masteryLevel);
    const applyObsMods = (
      obs: typeof catalogObstacles[number],
      sign: 1 | -1,
      target: SimModifiers
    ): boolean => {
      const m99 = (obsMasteryById.get(obs.id) ?? 0) >= 99;
      let any = false;
      for (const eff of obs.modifiers) {
        // At Obstacle Mastery 99, Melvor halves negative Agility obstacle modifiers.
        const isNegative =
          eff.modifierId === "melvorD:skillInterval" || eff.modifierId === "melvorD:flatSkillInterval" || eff.modifierId === "melvorD:attackInterval" || eff.modifierId === "melvorD:flatAttackInterval" || eff.modifierId === "melvorD:thievingStunInterval"
            ? eff.value > 0
            : eff.value < 0;
        const scale = sign * (m99 && isNegative ? 0.5 : 1);
        if (applyModEffect(eff, scale, target)) any = true;
      }
      return any;
    };

    const builtSet = new Set(ctx.snapshot.agilityBuiltObstacleIds ?? []);
    const builtByCat = new Map<number, typeof catalogObstacles[number]>();
    const byCat = new Map<number, typeof catalogObstacles>();
    for (const obs of catalogObstacles) {
      if (builtSet.has(obs.id)) builtByCat.set(obs.category, obs);
      const meetsSkillReqs =
        ag.level >= obs.level &&
        (obs.skillReqs ?? []).every((req) => (ctx.snapshot.skills[req.skillId]?.level ?? 0) >= req.level);
      if (meetsSkillReqs) {
        const list = byCat.get(obs.category) ?? [];
        list.push(obs);
        byCat.set(obs.category, list);
      }
    }

    const routeRequirements = (
      obs: typeof catalogObstacles[number],
    ): RoutedUnlockRequirement[] => [
      { kind: "level", skillId: AGILITY_SKILL_ID, level: obs.level },
      ...(obs.skillReqs ?? []).map((req) => ({
        kind: "level" as const,
        skillId: req.skillId,
        level: req.level,
      })),
      ...(obs.liveGpCost > 0 ? [{ kind: "gp" as const, quantity: obs.liveGpCost }] : []),
      ...((obs.liveScCost ?? 0) > 0
        ? [{ kind: "slayerCoins" as const, quantity: obs.liveScCost! }]
        : []),
      ...itemRequirements(obs.liveItemCosts),
    ];

    if (routeOnly) {
      const routeOut: UnlockCandidate[] = [];
      for (const obs of [...catalogObstacles].sort(
        (a, b) => a.category - b.category || a.level - b.level || a.id.localeCompare(b.id),
      )) {
        const prev = builtByCat.get(obs.category);
        if (prev && prev.id === obs.id) continue;
        const deltaMods = emptySimModifiers();
        let anyModeled = false;
        if (prev && applyObsMods(prev, -1, deltaMods)) anyModeled = true;
        if (applyObsMods(obs, 1, deltaMods)) anyModeled = true;
        if (!anyModeled) continue;
        const slug = obs.id
          .replace(/^melvor[DF]:/, "")
          .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, "");
        routeOut.push(
          withRoute(
            {
              id: `agility-slot-${obs.category}-${slug}`,
              name: `Agility Slot ${obs.category + 1}: ${obs.name}`,
              category: "Agility Course",
              acquisitionHours: 0,
              earlyPenaltyHours: 0,
              scaleByRemainingFraction: false,
              prepTargetSkillId: AGILITY_SKILL_ID,
              prerequisites: [`Swap in ${obs.name}`],
              applyModifiers: (m) => {
                if (prev) applyObsMods(prev, -1, m);
                applyObsMods(obs, 1, m);
              },
              rationale: "Per-slot Agility obstacle swap using live obstacle modifiers and build costs.",
              navTarget: { kind: "skill", skillId: AGILITY_SKILL_ID, label: "Go to Agility" },
            },
            {
              setup: [`Agility Slot ${obs.category + 1}: ${obs.name}`],
              prerequisites: routeRequirements(obs),
              skillIds: effectedSkills(obs.modifiers),
              effects: [
                {
                  kind: "agilityObstacle",
                  obstacleId: obs.id,
                  category: obs.category,
                  ...(prev ? { replacesId: prev.id } : {}),
                },
              ],
              conflictGroup: `agility-slot:${obs.category}`,
            },
          ),
        );
      }
      return routeOut;
    }

    const winningSwaps: Array<{
      cat: number;
      prev?: typeof catalogObstacles[number];
      next: typeof catalogObstacles[number];
      acqHours: number;
    }> = [];

    // Analytically pre-score obstacles per category to probe only top-K via full evaluatePatched.
    const totalMasteryRem = Object.values(ctx.baselineMasteryResidualBySkill).reduce((a, b) => a + b, 0);
    const totalCombatRem = ctx.baselineCombatSkillHours + ctx.baselineMonstersHours;
    const scoreObstacleAnalytically = (obs: typeof catalogObstacles[number]): number => {
      const m99 = (obsMasteryById.get(obs.id) ?? 0) >= 99;
      let score = 0;
      for (const eff of obs.modifiers) {
        const isNeg =
          eff.modifierId === "melvorD:skillInterval" || eff.modifierId === "melvorD:flatSkillInterval" || eff.modifierId === "melvorD:attackInterval" || eff.modifierId === "melvorD:flatAttackInterval" || eff.modifierId === "melvorD:thievingStunInterval"
            ? eff.value > 0
            : eff.value < 0;
        const v = eff.value * (m99 && isNeg ? 0.5 : 1);
        const skRem = eff.skillId ? skillRemainingTotal(ctx, eff.skillId) : 0;
        switch (eff.modifierId) {
          case "melvorD:masteryXP":
            score += v * (eff.skillId ? skRem : totalMasteryRem) * 0.01;
            break;
          case "melvorD:skillXP":
          case "melvorD:nonCombatSkillXP":
            score += v * (eff.skillId ? (ctx.baselineSkillHoursBySkill[eff.skillId] ?? 0) : ctx.baselineSkillActiveTotalHours) * 0.01;
            break;
          case "melvorD:skillInterval":
            score += -v * (eff.skillId ? skRem : totalMasteryRem) * 0.008;
            break;
          case "melvorD:skillPreservationChance":
            score += v * (eff.skillId ? skRem : totalMasteryRem * 0.45) * 0.006;
            break;
          case "melvorD:skillItemDoublingChance":
          case "melvorD:globalItemDoublingChance":
            score += v * (eff.skillId ? skRem : totalMasteryRem * 0.25) * 0.004;
            break;
          case "melvorD:damageDealtToAllMonsters":
          case "melvorD:maxHit":
          case "melvorD:damageDealt":
          case "melvorD:accuracyRating":
          case "melvorD:damageReduction":
          case "melvorD:flatResistance":
            score += v * totalCombatRem * 0.008;
            break;
          case "melvorD:attackInterval":
            score += -v * totalCombatRem * 0.01;
            break;
          case "melvorD:offItemChance":
            score += v * totalMasteryRem * 0.004;
            break;
          case "melvorD:currencyGain":
            score += v * (ctx.activeGpFarmHours ?? 0) * 0.005;
            break;
          default:
            break;
        }
      }
      return score;
    };

    for (const [cat, candidates] of [...byCat.entries()].sort((a, b) => a[0] - b[0])) {
      const prev = builtByCat.get(cat);
      let bestSwap: { obs: typeof catalogObstacles[number]; netGain: number; acqHours: number } | null = null;
      const rankedCandidates =
        candidates.length > agilityTopK
          ? [...candidates]
              .filter((o) => !prev || o.id !== prev.id)
              .sort((a, b) => scoreObstacleAnalytically(b) - scoreObstacleAnalytically(a))
              .slice(0, agilityTopK)
          : candidates;
      for (const obs of rankedCandidates) {
        if (prev && obs.id === prev.id) continue;
        const deltaMods = emptySimModifiers();
        let anyModeled = false;
        if (prev && applyObsMods(prev, -1, deltaMods)) anyModeled = true;
        if (applyObsMods(obs, 1, deltaMods)) anyModeled = true;
        if (!anyModeled) continue;

        let itemCostHours = 0;
        for (const ic of obs.liveItemCosts) {
          const missing = Math.max(0, ic.quantity - (ctx.snapshot.items[ic.itemId]?.bankQty ?? 0));
          if (missing > 0) itemCostHours += missing * (ctx.unitHours.get(ic.itemId) ?? 0.002);
        }
        const gpHrs = gpDeficitHours(ctx, obs.liveGpCost);
        const scHrs =
          (obs.liveScCost ?? 0) > 0
            ? Math.max(0, (obs.liveScCost ?? 0) - ctx.snapshot.slayerCoins) / Math.max(1, ctx.slayerCoinsPerHour ?? 50_000)
            : 0;
        const acqHours = Math.max(0.03, 0.03 + itemCostHours + gpHrs + scHrs);
        const patched = ctx.evaluatePatched(deltaMods);
        const netGain = ctx.baselineTotalExpectedHours - patched - acqHours;
        if (netGain > 0.05 && (!bestSwap || netGain > bestSwap.netGain)) {
          bestSwap = { obs, netGain, acqHours };
        }
      }
      if (bestSwap) {
        winningSwaps.push({ cat, prev, next: bestSwap.obs, acqHours: bestSwap.acqHours });
      }
    }

    if (winningSwaps.length === 0) return [];
    const totalAcq = Math.max(0.05, winningSwaps.reduce((s, w) => s + w.acqHours, 0));
    return [
      withRoute(
        {
          id: "agility-course-optimal",
          name: "Optimize Agility Course",
          category: "Agility Course",
          acquisitionHours: totalAcq,
          earlyPenaltyHours: totalAcq,
          scaleByRemainingFraction: false,
          prepTargetSkillId: AGILITY_SKILL_ID,
          prerequisites: [
            `Swap ${winningSwaps.length} obstacle(s): ${winningSwaps.map((w) => w.next.name).join(", ")}`,
          ],
          actionPlan: winningSwaps.map(
            (w) => `Slot ${w.cat + 1}: ${w.prev ? w.prev.name : "Empty"} → ${w.next.name}`
          ),
          applyModifiers: (m) => {
            for (const w of winningSwaps) {
              if (w.prev) applyObsMods(w.prev, -1, m);
              applyObsMods(w.next, 1, m);
            }
          },
          rationale: "Per-slot Agility course optimization using live obstacle modifiers and build costs.",
          navTarget: { kind: "skill", skillId: AGILITY_SKILL_ID, label: "Go to Agility" },
        },
        {
          setup: winningSwaps.map((w) => `Slot ${w.cat + 1}: ${w.next.name}`),
          prerequisites: winningSwaps.flatMap((w) => routeRequirements(w.next)),
          skillIds: effectedSkills(winningSwaps.flatMap((w) => w.next.modifiers)),
          effects: winningSwaps.map((w) => ({
            kind: "agilityObstacle" as const,
            obstacleId: w.next.id,
            category: w.cat,
            ...(w.prev ? { replacesId: w.prev.id } : {}),
          })),
        },
      ),
    ];
  }
  const builtSet = new Set(ctx.snapshot.agilityBuiltObstacleIds ?? []);
  const builtByCat = new Map<number, ObstacleSpec>();
  for (const id of builtSet) {
    const spec = AGILITY_OBSTACLE_SPECS[id];
    if (spec) builtByCat.set(spec.cat, spec);
  }

  const presets: Array<{
    id: string;
    name: string;
    obstacles: string[];
    rationale: string;
  }> = [
    {
      id: "agility-course-mastery-pres",
      name: "Swap Agility Course (Mastery & Preservation)",
      obstacles: [
        "melvorF:PipeBalance",
        "melvorF:GapJump",
        "melvorF:TreeHop",
        "melvorF:TreeHang",
        "melvorF:IceJump",
        "melvorF:BoulderMove",
      ],
      rationale: "Replaces weak/mixed obstacles with +13% Mastery XP & +18% Global Preservation for long artisan Mastery grinds.",
    },
    {
      id: "agility-course-skilling-xp",
      name: "Swap Agility Course (Skilling XP & Speed)",
      obstacles: [
        "melvorF:MonkeyBars",
        "melvorF:PitJump",
        "melvorF:TreeClimb",
        "melvorF:ALovelyJog",
        "melvorF:Waterfall",
      ],
      rationale: "Prioritizes global Skill XP, Astrology speed, and Firemaking interval before Mastery preservation stacking.",
    },
  ];

  const out: UnlockCandidate[] = [];
  for (const preset of presets) {
    const toSwap = preset.obstacles
      .map((id) => AGILITY_OBSTACLE_SPECS[id]!)
      .filter((spec) => spec && !builtSet.has(spec.id) && ag.level >= spec.levelReq);
    if (toSwap.length === 0) continue;

    let itemCostHours = 0;
    let gpNeed = 0;
    for (const obs of toSwap) {
      gpNeed += obs.gpCost;
      for (const ic of obs.itemCosts) {
        const missing = Math.max(0, ic.quantity - (ctx.snapshot.items[ic.itemId]?.bankQty ?? 0));
        if (missing > 0) {
          itemCostHours += missing * (ctx.unitHours.get(ic.itemId) ?? 0.002);
        }
      }
    }
    const gpHrs = gpDeficitHours(ctx, gpNeed);
    const acq = Math.max(0.05, toSwap.length * 0.05 + itemCostHours + gpHrs);
    const shortNames = toSwap.map((o) => o.id.replace("melvorF:", ""));
    out.push(
      withRoute(
        {
          id: preset.id,
          name: preset.name,
          category: "Agility Course",
          acquisitionHours: acq,
          earlyPenaltyHours: acq,
          scaleByRemainingFraction: false,
          prepTargetSkillId: AGILITY_SKILL_ID,
          prerequisites: [
            `Swap ${toSwap.length} obstacle(s): ${shortNames.join(", ")}`,
          ],
          applyModifiers: (m) => {
            for (const obs of toSwap) {
              const prev = builtByCat.get(obs.cat);
              if (prev) prev.apply(m, -1);
              obs.apply(m, 1);
            }
          },
          rationale: preset.rationale,
          navTarget: { kind: "skill", skillId: AGILITY_SKILL_ID, label: "Go to Agility" },
        },
        {
          setup: [preset.name],
          prerequisites: toSwap.flatMap((obs) => [
            { kind: "level" as const, skillId: AGILITY_SKILL_ID, level: obs.levelReq },
            ...(obs.gpCost > 0 ? [{ kind: "gp" as const, quantity: obs.gpCost }] : []),
            ...itemRequirements(obs.itemCosts),
          ]),
          skillIds: undefined,
          effects: toSwap.map((obs) => ({
            kind: "agilityObstacle" as const,
            obstacleId: obs.id,
            category: obs.cat,
            ...(builtByCat.get(obs.cat) ? { replacesId: builtByCat.get(obs.cat)!.id } : {}),
          })),
        },
      ),
    );
  }
  return out;
}

interface PotionPrepSpec {
  id: string;
  actionId: string;
  name: string;
  targetSkillId: string;
  /** Per-tier [I, II, III, IV] modifier magnitudes. */
  tierValues: readonly [number, number, number, number];
  /** Per-tier [I, II, III, IV] charges per potion. */
  chargesByTier: readonly [number, number, number, number];
  kind: "intervalPct" | "doublingPct" | "stealth";
  stardustCostPerBrew?: number;
  rationale: string;
}

const POTION_PREP_SPECS: readonly PotionPrepSpec[] = [
  {
    id: "prep-potion-secret-stardust",
    actionId: "melvorF:Secret_Stardust_Potion",
    name: "Pre-craft Secret Stardust Potions",
    targetSkillId: ASTROLOGY_SKILL_ID,
    tierValues: [-3, -5, -10, -15],
    chargesByTier: [5, 10, 15, 25],
    kind: "intervalPct",
    stardustCostPerBrew: 1,
    rationale: "-10% to -15% Astrology interval cuts remaining constellation time (also trains Herblore Mastery 99).",
  },
  {
    id: "prep-potion-performance",
    actionId: "melvorF:Performance_Enhancing_Potion",
    name: "Pre-craft Performance Enhancing Potions",
    targetSkillId: AGILITY_SKILL_ID,
    tierValues: [-4, -6, -8, -12],
    chargesByTier: [10, 20, 30, 50],
    kind: "intervalPct",
    rationale: "-8% to -12% Agility interval speeds up remaining obstacle Mastery and Lv 99.",
  },
  {
    id: "prep-potion-gentle-hands",
    actionId: "melvorF:Gentle_Hands_Potion",
    name: "Pre-craft Gentle Hands Potions",
    targetSkillId: "melvorD:Thieving",
    tierValues: [15, 30, 50, 75],
    chargesByTier: [20, 30, 40, 50],
    kind: "stealth",
    rationale: "+50 to +75 Stealth raises Thieving success rate, GP/hr, and unique drop rate.",
  },
  {
    id: "prep-potion-crafting",
    actionId: "melvorF:Crafting_Potion",
    name: "Pre-craft Crafting Potions",
    targetSkillId: "melvorD:Crafting",
    tierValues: [5, 10, 15, 25],
    chargesByTier: [10, 10, 10, 15],
    kind: "doublingPct",
    rationale: "+15% to +25% Crafting doubling saves huge leather/dragonhide/gem supply hours.",
  },
  {
    id: "prep-potion-fletching",
    actionId: "melvorF:Fletching_Potion",
    name: "Pre-craft Skilled Fletching Potions",
    targetSkillId: "melvorD:Fletching",
    tierValues: [5, 10, 15, 25],
    chargesByTier: [20, 30, 40, 50],
    kind: "doublingPct",
    rationale: "+15% to +25% Fletching doubling lowers bowstring and log bottlenecks.",
  },
  {
    id: "prep-potion-cooking",
    actionId: "melvorF:Generous_Cook_Potion",
    name: "Pre-craft Generous Cook Potions",
    targetSkillId: "melvorD:Cooking",
    tierValues: [10, 20, 30, 50],
    chargesByTier: [15, 30, 40, 60],
    kind: "doublingPct",
    rationale: "+30% to +50% Cooking doubling reduces raw fish gathering needed for Cooking Mastery.",
  },
  {
    id: "prep-potion-fishing",
    actionId: "melvorF:Fishermans_Potion",
    name: "Pre-craft Fishermans Potions",
    targetSkillId: FISHING_SKILL_ID,
    tierValues: [3, 5, 8, 12],
    chargesByTier: [5, 10, 15, 20],
    kind: "doublingPct",
    rationale: "+5% to +12% Fishing doubling cuts downstream fish supply work.",
  },
];

function potionRouteMetadata(
  targetSkillId: string | undefined,
  actionId: string,
  levelReq: number,
  tierThreshold: number,
  tierItemId: string,
  effectiveChargesPerPotion: number,
  tierName: string,
): Omit<RoutedUnlockMeta, "conflictGroup"> {
  return {
    setup: [tierName],
    prerequisites: [
      { kind: "level", skillId: HERBLORE_SKILL_ID, level: levelReq },
      ...(tierThreshold > 1
        ? [{ kind: "mastery" as const, skillId: HERBLORE_SKILL_ID, actionId, level: tierThreshold }]
        : []),
    ],
    skillIds: targetSkillId ? [targetSkillId] : undefined,
    recurring: {
      skillIds: targetSkillId ? [targetSkillId] : undefined,
      items: [
        {
          itemId: tierItemId,
          quantityPerAction: 1 / effectiveChargesPerPotion,
          firstActionQuantity: 1,
        },
      ],
    },
  };
}

function buildPotionPrepCandidates(
  ctx: UnlockPlannerContext,
  routeOnly = false,
): UnlockCandidate[] {
  const herb = ctx.snapshot.skills[HERBLORE_SKILL_ID];
  if (!herb) return [];
  const out: UnlockCandidate[] = [];
  const herbPres = effectivePreservationRatio(herb.preservationPct, herb.preservationCapPct - BASE_PRESERVATION_CAP_PCT, false);

  const catalogPotions = ctx.snapshot.potionCatalog ?? [];
  if (routeOnly) {
    const tierLevels = ctx.snapshot.skillCatalog?.herbloreTierMasteryLevels ?? [1, 20, 50, 90];
    const flatExtraCharges = ctx.snapshot.globalModifiers.flatPotionCharges ?? 0;
    const potPresFrac = Math.min(0.8, Math.max(0, (ctx.snapshot.globalModifiers.potionPreservationPct ?? 0) / 100));
    if (catalogPotions.length > 0) {
      for (const pot of catalogPotions) {
        const act = herb.masteryActions.find((a) => a.id === pot.actionId);
        if (!act) continue;
        const targetSkillId = pot.targetSkillId;
        const active = targetSkillId ? ctx.snapshot.activePotions?.[targetSkillId] : undefined;
        let activeTierToSub: (typeof pot.tiers)[number] | undefined;
        if (active) {
          for (const otherPot of catalogPotions) {
            const match = otherPot.tiers.find((t) => t.itemId === active.itemId);
            if (match) {
              activeTierToSub = match;
              break;
            }
          }
        }
        const isDiamondLuck = pot.actionId.includes("Diamond_Luck");
        const baseId = pot.actionId === "melvorF:Secret_Stardust_Potion"
          ? "prep-potion-secret-stardust"
          : `prep-potion-${pot.actionId.replace(/^melvor[DF]:/, "").toLowerCase().replace(/_potion$/, "").replace(/_/g, "-")}`;
        for (let tierIdx = 0; tierIdx < pot.tiers.length; tierIdx += 1) {
          const tier = pot.tiers[tierIdx]!;
          if (active && active.itemId === tier.itemId) continue;
          const testMods = emptySimModifiers();
          let anyModeled = false;
          if (isDiamondLuck) {
            testMods.diamondLuckActive = true;
            anyModeled = true;
          }
          for (const eff of tier.modifiers) {
            if (applyModEffect(eff, 1, testMods)) anyModeled = true;
          }
          if (!anyModeled) continue;
          if (activeTierToSub) {
            for (const eff of activeTierToSub.modifiers) applyModEffect(eff, -1, testMods);
          }
          const chargesPerPotion = Math.max(1, tier.charges + flatExtraCharges);
          const effectiveChargesPerPotion = chargesPerPotion / Math.max(0.2, 1 - potPresFrac);
          const tierLabel = ["I", "II", "III", "IV"][tierIdx] ?? String(tierIdx + 1);
          const tierThreshold = tierLevels[tierIdx] ?? 1;
          const candidate = withRoute(
            {
              id: `${baseId}-tier-${tierIdx + 1}`,
              name: `Pre-craft ${pot.name}s (Tier ${tierLabel})`,
              category: "Consumable Prep",
              acquisitionHours: 0,
              earlyPenaltyHours: 0,
              scaleByRemainingFraction: false,
              prepTargetSkillId: targetSkillId,
              prerequisites: [`Brew ${pot.name} (Tier ${tierLabel})`],
              applyModifiers: (m) => {
                if (isDiamondLuck) m.diamondLuckActive = true;
                for (const eff of tier.modifiers) applyModEffect(eff, 1, m);
                if (activeTierToSub) {
                  for (const eff of activeTierToSub.modifiers) applyModEffect(eff, -1, m);
                }
              },
              rationale: `Brew ${pot.name}s using live Herblore tier modifiers.`,
              navTarget: { kind: "skill", skillId: HERBLORE_SKILL_ID, label: "Go to Herblore" },
            },
            potionRouteMetadata(
              targetSkillId,
              pot.actionId,
              Math.max(pot.levelReq, act.levelReq),
              tierThreshold,
              tier.itemId,
              effectiveChargesPerPotion,
              `${pot.name} (Tier ${tierLabel})`,
            ),
          );
          out.push(candidate);
        }
      }
      return out;
    }

    for (const spec of POTION_PREP_SPECS) {
      const act = herb.masteryActions.find((a) => a.id === spec.actionId);
      if (!act || !act.potionIds || act.potionIds.length === 0) continue;
      const active = ctx.snapshot.activePotions?.[spec.targetSkillId];
      const activeTierIdx = active ? act.potionIds.indexOf(active.itemId) : -1;
      const tierLevelsFallback = ctx.snapshot.skillCatalog?.herbloreTierMasteryLevels ?? [1, 20, 50, 90];
      for (
        let tierIdx = 0;
        tierIdx < act.potionIds.length && tierIdx < spec.tierValues.length && tierIdx < spec.chargesByTier.length;
        tierIdx += 1
      ) {
        const targetTierId = act.potionIds[tierIdx]!;
        if (active && active.itemId === targetTierId) continue;
        const activeVal = activeTierIdx >= 0 ? (spec.tierValues[activeTierIdx] ?? 0) : 0;
        const netVal = spec.tierValues[tierIdx]! - activeVal;
        if (Math.abs(netVal) < 1e-6) continue;
        const chargesPerPotion = Math.max(
          1,
          spec.chargesByTier[tierIdx]! + (ctx.snapshot.globalModifiers.flatPotionCharges ?? 0),
        );
        const potPresFrac = Math.min(0.8, Math.max(0, (ctx.snapshot.globalModifiers.potionPreservationPct ?? 0) / 100));
        const effectiveChargesPerPotion = chargesPerPotion / Math.max(0.2, 1 - potPresFrac);
        const tierLabel = ["I", "II", "III", "IV"][tierIdx] ?? String(tierIdx + 1);
        const tierThreshold = tierLevelsFallback[tierIdx] ?? 1;
        out.push(
          withRoute(
            {
              id: `${spec.id}-tier-${tierIdx + 1}`,
              name: `${spec.name} (Tier ${tierLabel})`,
              category: "Consumable Prep",
              acquisitionHours: 0,
              earlyPenaltyHours: 0,
              scaleByRemainingFraction: false,
              prepTargetSkillId: spec.targetSkillId,
              prerequisites: [`Brew ${act.name} (Tier ${tierLabel})`],
              applyModifiers: (m) => {
                if (spec.kind === "intervalPct") addSkillRec(m.skillIntervalBonusPct, spec.targetSkillId, netVal);
                else if (spec.kind === "doublingPct") addSkillRec(m.skillDoublingBonusPct, spec.targetSkillId, netVal);
                else if (spec.kind === "stealth") m.thievingStealthBonus += netVal;
              },
              rationale: spec.rationale,
              navTarget: { kind: "skill", skillId: HERBLORE_SKILL_ID, label: "Go to Herblore" },
            },
            potionRouteMetadata(
              spec.targetSkillId,
              spec.actionId,
              act.levelReq,
              tierThreshold,
              targetTierId,
              effectiveChargesPerPotion,
              `${act.name} (Tier ${tierLabel})`,
            ),
          ),
        );
      }
    }
    return out;
  }

  if (catalogPotions.length > 0) {
    const tierLevels = ctx.snapshot.skillCatalog?.herbloreTierMasteryLevels ?? [1, 20, 50, 90];
    // Shared game-faithful formula inputs (rates.masteryFormulaCounts).
    const herbCounts = masteryFormulaCounts(herb);

    for (const pot of catalogPotions) {
      if (herb.level < pot.levelReq) continue;
      const targetSkillId = pot.targetSkillId;
      const targetRem = targetSkillId ? skillRemainingTotal(ctx, targetSkillId) : ctx.baselineCombatSkillHours + ctx.baselineMonstersHours;
      if (targetRem < 2) continue;
      const act = herb.masteryActions.find((a) => a.id === pot.actionId);
      if (!act) continue;

      let tierIdx = 0;
      for (let i = 1; i < tierLevels.length; i += 1) {
        if (act.masteryLevel >= tierLevels[i]!) tierIdx = i;
      }
      const tier = pot.tiers[tierIdx] ?? pot.tiers[pot.tiers.length - 1];
      if (!tier) continue;

      const netMods = emptySimModifiers();
      let anyModeled = false;
      const isDiamondLuck = pot.actionId.includes("Diamond_Luck");
      if (isDiamondLuck) {
        netMods.diamondLuckActive = true;
        anyModeled = true;
      }
      for (const eff of tier.modifiers) {
        if (applyModEffect(eff, 1, netMods)) anyModeled = true;
      }
      if (!anyModeled) continue;

      // Subtract already-active potion on the same skill (even if it is a different potion type).
      const active = targetSkillId ? ctx.snapshot.activePotions?.[targetSkillId] : undefined;
      let activeTierToSub: (typeof pot.tiers)[number] | undefined;
      if (active) {
        for (const otherPot of catalogPotions) {
          const match = otherPot.tiers.find((t) => t.itemId === active.itemId);
          if (match) {
            activeTierToSub = match;
            break;
          }
        }
        if (activeTierToSub) {
          for (const eff of activeTierToSub.modifiers) {
            applyModEffect(eff, -1, netMods);
          }
        }
      }

      const flatExtraCharges = ctx.snapshot.globalModifiers.flatPotionCharges ?? 0;
      const potPresFrac = Math.min(0.8, Math.max(0, (ctx.snapshot.globalModifiers.potionPreservationPct ?? 0) / 100));
      const chargesPerPotion = Math.max(1, tier.charges + flatExtraCharges);
      const effectiveChargesPerPotion = chargesPerPotion / Math.max(0.2, 1 - potPresFrac);
      // Count only same-or-higher tier banked potions rather than lumping weak Tier I stocks with Tier IV.
      const potionsBanked = pot.tiers
        .slice(tierIdx)
        .reduce((sum, t) => sum + (ctx.snapshot.items[t.itemId]?.bankQty ?? 0), 0);
      const targetPlan = targetSkillId ? ctx.baselineMasteryPlans.get(targetSkillId) : undefined;
      const planActions = targetPlan ? targetPlan.steps.reduce((s, st) => s + st.actionsCount, 0) : 0;
      const estTargetActions = planActions > 0 ? planActions : Math.ceil((targetRem * 3600) / 2.5);
      const potionsNeeded = Math.ceil(estTargetActions / effectiveChargesPerPotion);
      if (active && active.itemId === tier.itemId && active.charges + potionsBanked * effectiveChargesPerPotion >= estTargetActions) {
        continue;
      }

      const brewsDesired = Math.max(0, potionsNeeded - potionsBanked);
      const herbDbl = effectiveDoublingMultiplier(herb.doublingPct);
      const isStardust = pot.actionId === "melvorF:Secret_Stardust_Potion";
      const stardustCap = isStardust
        ? Math.floor(((ctx.snapshot.items["melvorF:Stardust"]?.bankQty ?? 0) / Math.max(0.2, 1 - herbPres)) * herbDbl)
        : brewsDesired;
      const cappedBrews = Math.min(brewsDesired, Math.max(potionsBanked > 0 ? 0 : 1, stardustCap));
      if (cappedBrews <= 0 && potionsBanked <= 0) continue;

      const brewsRequired = Math.ceil(cappedBrews / herbDbl);
      const intervalMs = act.currentIntervalMs ?? act.baseIntervalMs;
      const brewHours = (brewsRequired * (intervalMs / 1000)) / 3600;

      let missingGatherHours = 0;
      for (const inp of act.inputs) {
        if (inp.itemId === "melvorF:Stardust") continue;
        const bankQty = ctx.snapshot.items[inp.itemId]?.bankQty ?? 0;
        const neededQty = brewsRequired * inp.quantity * (1 - herbPres);
        const deficit = Math.max(0, neededQty - bankQty);
        if (deficit > 0) missingGatherHours += deficit * (ctx.unitHours.get(inp.itemId) ?? 0.002);
      }

      const totalPotionsAvailable = potionsBanked + cappedBrews;
      const coverage = Math.min(1, (totalPotionsAvailable * effectiveChargesPerPotion) / Math.max(1, estTargetActions));
      const mxpPerBrew = masteryXpPerAction({
        unlockedActions: herbCounts.unlockedActions,
        totalCurrentMasteryLevels: herbCounts.totalCurrentLevels,
        trueMaxMasteryLevels: herbCounts.trueTotalActions * 99,
        trueTotalActions: herbCounts.trueTotalActions,
        actionMasteryLevel: act.masteryLevel,
        modifiedIntervalMs: herb.masteryModifiedIntervalMs ?? 1700,
        masteryXpModPct: herb.masteryXpModPct,
        skillLevel: herb.level,
        halveMasteryXp: ctx.snapshot.globalModifiers.halveMasteryXp,
      }).actionMasteryXp;
      const masteryRemActions = act.masteryLevel < 99 ? Math.ceil(xpRemaining(act.masteryXp, 99) / Math.max(1, mxpPerBrew)) : 0;
      const nonOverlapFraction =
        brewsRequired <= masteryRemActions ? 0.05 : Math.max(0.1, (brewsRequired - masteryRemActions) / Math.max(1, brewsRequired));

      let rawSavingsAddonHours = 0;
      let stardustOpportunity = 0;
      if (isStardust) {
        const astIntBonus = netMods.skillIntervalBonusPct[ASTROLOGY_SKILL_ID] ?? 0;
        if (astIntBonus < 0) {
          const baseB = planAstrologyFutureBudget(ctx, 1);
          const potionB = planAstrologyFutureBudget(ctx, 1 / Math.max(0.25, 1 + astIntBonus / 100));
          rawSavingsAddonHours =
            Math.max(0, baseB.alloc.extraFarmHours - potionB.alloc.extraFarmHours) +
            Math.max(0, potionB.alloc.totalMarginalHours - baseB.alloc.totalMarginalHours);
          const avgDustMarginal =
            baseB.alloc.grouped.length > 0
              ? baseB.alloc.totalMarginalHours / Math.max(1, baseB.alloc.grouped.reduce((s, g) => s + g.dustSpent, 0))
              : 0.00005;
          stardustOpportunity = brewsRequired * (1 - herbPres) * avgDustMarginal;
        }
      }

      const acqHours = Math.max(0.05, brewHours + missingGatherHours);
      const penaltyHours = brewHours * nonOverlapFraction + missingGatherHours + stardustOpportunity;
      const candId = isStardust
        ? "prep-potion-secret-stardust"
        : `prep-potion-${pot.actionId.replace(/^melvor[DF]:/, "").toLowerCase().replace(/_potion$/, "").replace(/_/g, "-")}`;

      const tierLabel = ["I", "II", "III", "IV"][tierIdx] ?? String(tierIdx + 1);
      out.push(
        withRoute(
          {
            id: candId,
            name: `Pre-craft ${pot.name}s (Tier ${tierLabel})`,
            category: "Consumable Prep",
            acquisitionHours: acqHours,
            earlyPenaltyHours: penaltyHours,
            scaleByRemainingFraction: false,
            rawSavingsScale: coverage,
            rawSavingsAddonHours,
            prepTargetSkillId: targetSkillId,
            prerequisites: [
              `Brew ~${formatCount(brewsRequired)}x ${act.name} (${chargesPerPotion} charges each)` +
                (act.masteryLevel < 99 ? ` — also levels ${act.name} Mastery` : ""),
            ],
            actionPlan: [
              `Brew ~${formatCount(brewsRequired)} ${act.name} (Tier ${tierLabel} at Lv ${act.masteryLevel} Mastery)`,
              `Equip potion in ${targetSkillId ? (ctx.snapshot.skills[targetSkillId]?.name ?? targetSkillId) : "Combat"} before grinding it`,
            ],
            applyModifiers: (m) => {
              if (isDiamondLuck) m.diamondLuckActive = true;
              for (const eff of tier.modifiers) applyModEffect(eff, 1, m);
              if (activeTierToSub) {
                for (const eff of activeTierToSub.modifiers) applyModEffect(eff, -1, m);
              }
            },
            rationale: `Pre-craft ${pot.name}s using live Herblore tier modifiers and target action counts.`,
            navTarget: { kind: "skill", skillId: HERBLORE_SKILL_ID, label: "Go to Herblore" },
          },
          potionRouteMetadata(
            targetSkillId,
            pot.actionId,
            Math.max(pot.levelReq, act.levelReq),
            tierLevels[tierIdx] ?? 1,
            tier.itemId,
            effectiveChargesPerPotion,
            `${pot.name} (Tier ${tierLabel})`,
          ),
        ),
      );
    }
    return out;
  }

  for (const spec of POTION_PREP_SPECS) {
    const targetRem = skillRemainingTotal(ctx, spec.targetSkillId);
    if (targetRem < 2) continue;
    const act = herb.masteryActions.find((a) => a.id === spec.actionId);
    if (!act) continue;
    if (herb.level < act.levelReq) continue;

    // Best craftable tier index (0..3) at current mastery; subtract any tier already baked into live baseline.
    const tierIdx = act.masteryLevel >= 90 ? 3 : act.masteryLevel >= 50 ? 2 : act.masteryLevel >= 20 ? 1 : 0;
    const active = ctx.snapshot.activePotions?.[spec.targetSkillId];
    const targetTierId = act.potionIds?.[tierIdx];
    const activeTierIdx = active && act.potionIds ? act.potionIds.indexOf(active.itemId) : -1;
    const val = spec.tierValues[tierIdx]!;
    const activeVal = activeTierIdx >= 0 ? (spec.tierValues[activeTierIdx] ?? 0) : 0;
    const netVal = val - activeVal;
    if (Math.abs(netVal) < 1e-6) continue;

    const chargesPerPotion = spec.chargesByTier[tierIdx]!;
    const potionsBanked = (act.potionIds ?? []).reduce(
      (sum, pid) => sum + (ctx.snapshot.items[pid]?.bankQty ?? 0),
      0
    );

    const estTargetActions = Math.ceil((targetRem * 3600) / 2.5);
    const potionsNeeded = Math.ceil(estTargetActions / chargesPerPotion);
    if (active && active.itemId === targetTierId && active.charges + potionsBanked * chargesPerPotion >= estTargetActions) {
      continue;
    }

    const brewsDesired = Math.max(0, potionsNeeded - potionsBanked);
    const herbDbl = effectiveDoublingMultiplier(herb.doublingPct);
    const stardustCap = spec.stardustCostPerBrew
      ? Math.floor(((ctx.snapshot.items["melvorF:Stardust"]?.bankQty ?? 0) / Math.max(0.2, 1 - herbPres)) * herbDbl)
      : brewsDesired;
    const cappedBrews = Math.min(brewsDesired, Math.max(potionsBanked > 0 ? 0 : 1, stardustCap));
    if (cappedBrews <= 0 && potionsBanked <= 0) continue;

    const brewsRequired = Math.ceil(cappedBrews / herbDbl);
    const intervalSec = (act.currentIntervalMs ?? act.baseIntervalMs) / 1000;
    const brewHours = (brewsRequired * intervalSec) / 3600;

    let missingGatherHours = 0;
    for (const inp of act.inputs) {
      if (inp.itemId === "melvorF:Stardust") continue;
      const bankQty = ctx.snapshot.items[inp.itemId]?.bankQty ?? 0;
      const neededQty = brewsRequired * inp.quantity * (1 - herbPres);
      const deficit = Math.max(0, neededQty - bankQty);
      if (deficit > 0) {
        missingGatherHours += deficit * (ctx.unitHours.get(inp.itemId) ?? 0.002);
      }
    }

    const totalPotionsAvailable = potionsBanked + cappedBrews;
    const coverage = Math.min(1, (totalPotionsAvailable * chargesPerPotion) / Math.max(1, estTargetActions));
    // Required Herblore Mastery 99 absorbs brew time up to remaining recipe mastery actions (~0 detour).
    const masteryRemActions = act.masteryLevel < 99 ? Math.ceil(xpRemaining(act.masteryXp, 99) / 120) : 0;
    const nonOverlapFraction =
      brewsRequired <= masteryRemActions ? 0.05 : Math.max(0.1, (brewsRequired - masteryRemActions) / Math.max(1, brewsRequired));
    const stardustOpportunity = spec.stardustCostPerBrew ? brewsRequired * (1 - herbPres) * 0.00005 : 0;
    const acqHours = Math.max(0.05, brewHours + missingGatherHours);
    const penaltyHours = brewHours * nonOverlapFraction + missingGatherHours + stardustOpportunity;

    // Credit Secret Stardust Potions for speeding up Stardust acquisition during Astrology Mastery 99 / farming.
    let rawSavingsAddonHours = 0;
    if (spec.id === "prep-potion-secret-stardust" && netVal < 0) {
      const baseB = planAstrologyFutureBudget(ctx, 1);
      const potionB = planAstrologyFutureBudget(ctx, 1 / Math.max(0.25, 1 + netVal / 100));
      const farmSaved = Math.max(0, baseB.alloc.extraFarmHours - potionB.alloc.extraFarmHours);
      const extraBuffSaved = Math.max(0, potionB.alloc.totalMarginalHours - baseB.alloc.totalMarginalHours) * 0.65;
      rawSavingsAddonHours = farmSaved + extraBuffSaved;
    }

    const mechanicsNotes: string[] = [];
    let mechanicsNoteLabel: string | undefined;
    if (spec.id === "prep-potion-secret-stardust") {
      const astLvl = ctx.snapshot.skills[ASTROLOGY_SKILL_ID]?.level ?? 1;
      const helpsDust = rawSavingsAddonHours > 0.1;
      mechanicsNoteLabel =
        astLvl >= 99 ? "Why does Secret Stardust Potion help so little?" : "How does Secret Stardust Potion help?";
      mechanicsNotes.push(
        astLvl >= 99
          ? helpsDust
            ? "Base Mastery XP/action scales with interval (0% direct Mastery XP/hr gain at Lv 99), so faster intervals mainly help Mastery Tokens/hr & Stardust/hr."
            : "Base Mastery XP/action scales with interval (0% direct Mastery XP/hr at Lv 99) and Stardust already caps remaining buffs, so faster intervals mainly help Mastery Tokens/hr."
          : helpsDust
            ? "Base Mastery XP/action scales with interval (0% direct Mastery XP/hr gain), so the speedup comes from faster Lv 99, Mastery Tokens/hr, & Stardust/hr."
            : "Base Mastery XP/action scales with interval (0% direct Mastery XP/hr gain) and Stardust already caps remaining buffs, so the speedup comes from faster Lv 99 & Mastery Tokens/hr."
      );
    }
    if (act.masteryLevel < 99 && nonOverlapFraction < 0.5) {
      mechanicsNoteLabel ??= "Why is brewing nearly free?";
      mechanicsNotes.push(
        "Brewing is nearly free overhead because you need Lv 99 Herblore Mastery on this recipe anyway."
      );
    }

    const tierLabel = ["I", "II", "III", "IV"][tierIdx] ?? String(tierIdx + 1);
    const fallbackCandidate: UnlockCandidate = {
      id: spec.id,
      name: `${spec.name} (Tier ${tierLabel})`,
      category: "Consumable Prep",
      acquisitionHours: acqHours,
      earlyPenaltyHours: penaltyHours,
      scaleByRemainingFraction: false,
      rawSavingsScale: coverage,
      rawSavingsAddonHours,
      prepTargetSkillId: spec.targetSkillId,
      mechanicsNoteLabel,
      mechanicsNote: mechanicsNotes.length > 0 ? mechanicsNotes.join(" ") : undefined,
      prerequisites: [
        `Brew ~${formatCount(brewsRequired)}x ${act.name} (${chargesPerPotion} charges each)` +
          (act.masteryLevel < 99 ? ` — also levels ${act.name} Mastery` : ""),
      ],
      actionPlan: [
        `Brew ~${formatCount(brewsRequired)} ${act.name} (Tier ${tierLabel} at Lv ${act.masteryLevel} Mastery)`,
        `Equip potion in ${ctx.snapshot.skills[spec.targetSkillId]?.name ?? spec.targetSkillId} before grinding it`,
      ],
      applyModifiers: (m) => {
        if (spec.kind === "intervalPct") addSkillRec(m.skillIntervalBonusPct, spec.targetSkillId, netVal);
        else if (spec.kind === "doublingPct") addSkillRec(m.skillDoublingBonusPct, spec.targetSkillId, netVal);
        else if (spec.kind === "stealth") m.thievingStealthBonus += netVal;
      },
      rationale: spec.rationale,
      navTarget: { kind: "skill", skillId: HERBLORE_SKILL_ID, label: "Go to Herblore" },
    };
    const fallbackTierThreshold = (ctx.snapshot.skillCatalog?.herbloreTierMasteryLevels ?? [1, 20, 50, 90])[tierIdx] ?? 1;
    out.push(
      targetTierId
        ? withRoute(
            fallbackCandidate,
            potionRouteMetadata(
              spec.targetSkillId,
              spec.actionId,
              act.levelReq,
              fallbackTierThreshold,
              targetTierId,
              chargesPerPotion / Math.max(
                0.2,
                1 - Math.min(0.8, Math.max(0, (ctx.snapshot.globalModifiers.potionPreservationPct ?? 0) / 100)),
              ),
              `${act.name} (Tier ${tierLabel})`,
            ),
          )
        : fallbackCandidate,
    );
  }
  return out;
}

interface SynergyPrepSpec {
  id: string;
  f1: string;
  f2: string;
  t1: number;
  t2: number;
  name: string;
  reqSummoningLevel: number;
  targetSkillIds: readonly string[];
  apply: (m: SimModifiers) => void;
  rationale: string;
}

const SYNERGY_PREP_SPECS: readonly SynergyPrepSpec[] = [
  {
    id: "prep-syn-pig-devil",
    f1: "melvorF:Pig",
    f2: "melvorF:Devil",
    t1: 2,
    t2: 3,
    name: "Equip Pig + Devil Synergy",
    reqSummoningLevel: 90,
    targetSkillIds: ["melvorD:Cooking", FIREMAKING_SKILL_ID],
    apply: (m) => {
      addSkillRec(m.skillMasteryBonusPct, "melvorD:Cooking", 8);
      addSkillRec(m.skillMasteryBonusPct, FIREMAKING_SKILL_ID, 8);
      addSkillRec(m.skillPreservationBonusPct, "melvorD:Cooking", -10);
      addSkillRec(m.skillPreservationBonusPct, FIREMAKING_SKILL_ID, -10);
    },
    rationale: "+8% Firemaking & Cooking Mastery XP cuts dozens of hours off two huge Mastery queues.",
  },
  {
    id: "prep-syn-pig-salamander",
    f1: "melvorF:Pig",
    f2: "melvorF:Salamander",
    t1: 2,
    t2: 3,
    name: "Craft & Equip Pig + Salamander Synergy",
    reqSummoningLevel: 65,
    targetSkillIds: ["melvorD:Cooking", "melvorD:Smithing"],
    apply: (m) => {
      addSkillRec(m.skillFlatIntervalMs, "melvorD:Cooking", -300);
      addSkillRec(m.skillFlatIntervalMs, "melvorD:Smithing", -300);
    },
    rationale: "-0.30s Cooking and Smithing interval speeds up two slow artisan Mastery queues while leveling Summoning.",
  },
  {
    id: "prep-syn-crow-salamander",
    f1: "melvorF:Crow",
    f2: "melvorF:Salamander",
    t1: 2,
    t2: 3,
    name: "Craft & Equip Crow + Salamander Synergy",
    reqSummoningLevel: 65,
    targetSkillIds: ["melvorD:Smithing", "melvorD:Runecrafting"],
    apply: (m) => {
      addSkillRec(m.skillPreservationBonusPct, "melvorD:Smithing", 10);
      addSkillRec(m.skillPreservationBonusPct, "melvorD:Runecrafting", 10);
    },
    rationale: "+10% Smithing & Runecrafting preservation reduces bar and rune-essence bottlenecks.",
  },
  {
    id: "prep-syn-ent-octopus",
    f1: "melvorF:Ent",
    f2: "melvorF:Octopus",
    t1: 1,
    t2: 1,
    name: "Craft & Equip Ent + Octopus Synergy",
    reqSummoningLevel: 15,
    targetSkillIds: [FISHING_SKILL_ID],
    apply: (m) => {
      m.fishingSpecialBonusPct += 6;
    },
    rationale: "+6% Fishing Special chance more than doubles base Secret Area special drops (including AROM/AROS).",
  },
];

/**
 * Expected hours to discover a familiar's marks from `fromCount` to `toCount`. Each undiscovered
 * mark has its own tier (index = marks already held) and its discovery chance falls off as
 * 1/(tier+1)^2, so the exact per-mark expectations are summed over the shortfall rather than
 * approximated by one average. The equipped-tablet multiplier branches on combat (2) vs mastery
 * (2.5) source skills; a missing source-skill interval falls back to 2500 ms. Overlap with the
 * source skill's remaining Mastery hours is credited at 20% when it exceeds the raw expectation.
 */
export function markGapHoursFor(ctx: UnlockPlannerContext, famId: string, fromCount: number, toCount: number): number {
  const cur = ctx.snapshot.summoningMarkCounts[famId] ?? 0;
  const start = Math.max(fromCount, cur);
  if (toCount <= start) return 0;
  const markDet = ctx.snapshot.summoningMarks?.find((md) => md.id === famId);
  const srcSkillId = markDet?.skillIds?.[0];
  const srcSkill = srcSkillId ? ctx.snapshot.skills[srcSkillId] : undefined;
  const avgIntMs =
    srcSkill && srcSkill.masteryActions.length > 0
      ? srcSkill.masteryActions.reduce((s, a) => s + (a.currentIntervalMs ?? a.baseIntervalMs), 0) / srcSkill.masteryActions.length
      : 2500;
  // Exact Melvor mark discovery probability per action (`Summoning.getChanceForMark`), with the
  // equipped-tablet multiplier branching on combat (2) vs mastery (2.5) source skills.
  const equippedMod = markEquippedModifier(Boolean(srcSkill?.isCombat), cur >= 1);
  let rawHrs = 0;
  for (let k = start; k < toCount; k += 1) {
    const pMark = Math.max(1e-5, markDiscoveryChancePct(equippedMod, avgIntMs, k) / 100);
    rawHrs += (1 / pMark) * (avgIntMs / 3_600_000);
  }
  // Credit overlap if the familiar's source skill already has remaining Mastery hours.
  const srcRem = srcSkillId ? skillRemainingTotal(ctx, srcSkillId) : 0;
  return srcRem > rawHrs ? rawHrs * 0.2 : rawHrs;
}

function buildSynergyPrepCandidates(
  ctx: UnlockPlannerContext,
  routeOnly = false,
): UnlockCandidate[] {
  const sum = ctx.snapshot.skills[SUMMONING_SKILL_ID];
  if (!sum) return [];
  const out: UnlockCandidate[] = [];
  const unlockedSet = new Set(ctx.snapshot.unlockedSummoningSynergies ?? []);

  const catalogSynergies = ctx.snapshot.synergyCatalog ?? [];
  if (catalogSynergies.length > 0) {
    const markLevels = ctx.snapshot.skillCatalog?.summoningMarkLevels ?? SUMMONING_MARK_LEVELS;
    const summDbl = effectiveDoublingMultiplier(sum.doublingPct);
    const summPres = effectivePreservationRatio(sum.preservationPct, sum.preservationCapPct - BASE_PRESERVATION_CAP_PCT, false);
    const summMasteryRemHrs = ctx.baselineMasteryResidualBySkill[SUMMONING_SKILL_ID] ?? 0;

    const activeSynObj = ctx.snapshot.activeSummoningSynergyKey
      ? catalogSynergies.find((s) => s.key === ctx.snapshot.activeSummoningSynergyKey)
      : undefined;
    const summChargePres = Math.min(0.8, Math.max(0, (ctx.snapshot.globalModifiers.summoningChargePreservationPct ?? 0) / 100));
    for (const syn of catalogSynergies) {
      if (ctx.snapshot.activeSummoningSynergyKey === syn.key) continue;
      const testMods = emptySimModifiers();
      if (!syn.modifiers.some((eff) => applyModEffect(eff, 1, testMods))) continue;

      const remTarget =
        syn.skillIds.length > 0
          ? syn.skillIds.reduce((s, id) => s + skillRemainingTotal(ctx, id), 0)
          : ctx.baselineCombatSkillHours + ctx.baselineMonstersHours;
      if (!routeOnly && remTarget < 8) continue;

      const reqSummoningLevel = Math.max(syn.levelA, syn.levelB);
      const lvlGap = sum.level < reqSummoningLevel ? ctx.estimateSkillHours(SUMMONING_SKILL_ID, reqSummoningLevel) : 0;
      const isSynUnlocked = unlockedSet.has(syn.key);
      const m1 = ctx.snapshot.summoningMarkCounts[syn.familiarAId] ?? 0;
      const m2 = ctx.snapshot.summoningMarkCounts[syn.familiarBId] ?? 0;
      // Live unlock predicate (verified against game source `Summoning.isSynergyUnlocked` +
      // `getMarkLevel`): a synergy unlocks when EACH familiar holds at least
      // `markLevels[partnerTier]` discovered marks — the tier cross-over is intentional and the
      // requirement is a discovery count, not a mark-level threshold.
      const reqM1 = markLevels[syn.tierB] ?? SUMMONING_MARK_LEVELS[syn.tierB]!;
      const reqM2 = markLevels[syn.tierA] ?? SUMMONING_MARK_LEVELS[syn.tierA]!;
      const markGap = isSynUnlocked
        ? 0
        : markGapHoursFor(ctx, syn.familiarAId, m1, reqM1) + markGapHoursFor(ctx, syn.familiarBId, m2, reqM2);

      const findTabletAction = (famId: string) =>
        sum.masteryActions.find((a) => a.productId === famId || a.id === famId);
      const a1 = findTabletAction(syn.familiarAId);
      const a2 = findTabletAction(syn.familiarBId);
      const estTargetActions = syn.skillIds.reduce((acc, sid) => {
        const plan = ctx.baselineMasteryPlans.get(sid);
        const planActs = plan ? plan.steps.reduce((s, st) => s + st.actionsCount, 0) : 0;
        if (planActs > 0) return acc + planActs;
        const remHrs = skillRemainingTotal(ctx, sid);
        return acc + (remHrs * 3600) / 2.5;
      }, 0);

      // Exact charge consumption: 2 primary + 1 secondary per action, scaled by charge preservation.
      const tablets1Needed = Math.max(25, Math.ceil(estTargetActions * 2 * (1 - summChargePres)));
      const tablets2Needed = Math.max(25, Math.ceil(estTargetActions * 1 * (1 - summChargePres)));
      const bankT1 = ctx.snapshot.items[syn.familiarAId]?.bankQty ?? 0;
      const bankT2 = ctx.snapshot.items[syn.familiarBId]?.bankQty ?? 0;
      const missingT1 = Math.max(0, tablets1Needed - bankT1);
      const missingT2 = Math.max(0, tablets2Needed - bankT2);
      const tabletsPerCraft1 = ((a1?.productQty ?? 25) + sum.flatPrimaryQty) * summDbl;
      const tabletsPerCraft2 = ((a2?.productQty ?? 25) + sum.flatPrimaryQty) * summDbl;
      const crafts1 = Math.ceil(missingT1 / tabletsPerCraft1);
      const crafts2 = Math.ceil(missingT2 / tabletsPerCraft2);
      const interval1Ms = a1?.currentIntervalMs ?? a1?.baseIntervalMs ?? 5000;
      const interval2Ms = a2?.currentIntervalMs ?? a2?.baseIntervalMs ?? 5000;
      const rawCraftHrs = (crafts1 * (interval1Ms / 1000) + crafts2 * (interval2Ms / 1000)) / 3600;

      let shardOrInputHours = 0;
      for (const [act, crafts] of [[a1, crafts1], [a2, crafts2]] as const) {
        if (!act || crafts <= 0) continue;
        for (const inp of act.inputs) {
          const need = crafts * inp.quantity * (1 - summPres);
          const def = Math.max(0, need - (ctx.snapshot.items[inp.itemId]?.bankQty ?? 0));
          if (def > 0) shardOrInputHours += def * (ctx.unitHours.get(inp.itemId) ?? 0.000015);
        }
      }

      // Compute clean Summoning mastery overlap using remaining mastery hours for these two tablet actions.
      const rem1 = a1 && a1.masteryLevel < 99 ? xpRemaining(a1.masteryXp, 99) : 0;
      const rem2 = a2 && a2.masteryLevel < 99 ? xpRemaining(a2.masteryXp, 99) : 0;
      const overlapFrac = summMasteryRemHrs > 1 && (rem1 > 0 || rem2 > 0) ? 0.15 : summMasteryRemHrs > 1 ? 0.35 : 0.85;
      const craftPenaltyHours = rawCraftHrs * overlapFrac + shardOrInputHours;
      const acqHours = Math.max(0.25, lvlGap + markGap + rawCraftHrs + shardOrInputHours);
      const n1 = shortId(syn.familiarAId);
      const n2 = shortId(syn.familiarBId);
      const knownId =
        syn.key === "melvorF:Devil|melvorF:Pig"
          ? "prep-syn-pig-devil"
          : syn.key === "melvorF:Pig|melvorF:Salamander"
            ? "prep-syn-pig-salamander"
            : syn.key === "melvorF:Crow|melvorF:Salamander"
              ? "prep-syn-crow-salamander"
              : syn.key === "melvorF:Ent|melvorF:Octopus"
                ? "prep-syn-ent-octopus"
                : `prep-syn-${n1.toLowerCase()}-${n2.toLowerCase()}`;
      const replacesActiveSameSkill =
        activeSynObj &&
        activeSynObj.skillIds.some((sid) => syn.skillIds.includes(sid));

      out.push(
        withRoute(
          {
            id: knownId,
            name: `Craft & Equip ${n1} + ${n2} Synergy`,
            category: "Summoning Synergy",
            acquisitionHours: acqHours,
            earlyPenaltyHours: markGap + craftPenaltyHours,
            scaleByRemainingFraction: lvlGap + markGap > 2,
            prepTargetSkillId: syn.skillIds[0],
            prerequisites: [
              ...(lvlGap > 0.2 ? [`Reach Summoning Lv ${reqSummoningLevel}`] : []),
              ...(markGap > 0
                ? [
                    `Discover ${reqM1} ${shortId(syn.familiarAId)} + ${reqM2} ${shortId(syn.familiarBId)} Marks for the synergy`,
                  ]
                : []),
              `Craft ~${formatCount(missingT1 + missingT2)} tablets (2+1 charges, ~${formatHoursShort(rawCraftHrs)} Summoning + shards)`,
            ],
            applyModifiers: (m) => {
              for (const eff of syn.modifiers) applyModEffect(eff, 1, m);
              if (replacesActiveSameSkill && activeSynObj) {
                for (const eff of activeSynObj.modifiers) applyModEffect(eff, -1, m);
              }
            },
            rationale: `Auto-discovered ${n1} + ${n2} Summoning synergy from live game data.`,
            navTarget: { kind: "skill", skillId: SUMMONING_SKILL_ID, label: "Go to Summoning" },
          },
          {
            setup: [`Craft & Equip ${n1} + ${n2} Synergy`],
            prerequisites: [
              { kind: "level", skillId: SUMMONING_SKILL_ID, level: reqSummoningLevel },
              { kind: "mark", familiarId: syn.familiarAId, count: reqM1 },
              { kind: "mark", familiarId: syn.familiarBId, count: reqM2 },
            ],
            skillIds: syn.skillIds.length > 0 ? syn.skillIds : undefined,
            recurring: {
              skillIds: syn.skillIds.length > 0 ? syn.skillIds : undefined,
              items: [
                {
                  itemId: a1?.productId ?? syn.familiarAId,
                  quantityPerAction: 2 * (1 - summChargePres),
                  firstActionQuantity: 2,
                },
                {
                  itemId: a2?.productId ?? syn.familiarBId,
                  quantityPerAction: 1 * (1 - summChargePres),
                  firstActionQuantity: 1,
                },
              ],
            },
          },
        ),
      );
    }
    return out;
  }

  for (const spec of SYNERGY_PREP_SPECS) {
    const key = [spec.f1, spec.f2].sort().join("|");
    if (ctx.snapshot.activeSummoningSynergyKey === key) continue;
    const remTarget = spec.targetSkillIds.reduce((s, id) => s + skillRemainingTotal(ctx, id), 0);
    if (!routeOnly && remTarget < 8) continue;

    const lvlGap = sum.level < spec.reqSummoningLevel ? ctx.estimateSkillHours(SUMMONING_SKILL_ID, spec.reqSummoningLevel) : 0;
    const isSynUnlocked = unlockedSet.has(key);
    const m1 = ctx.snapshot.summoningMarkCounts[spec.f1] ?? 0;
    const m2 = ctx.snapshot.summoningMarkCounts[spec.f2] ?? 0;
    // Cross-tier requirement verified against the live unlock predicate (see catalog path):
    // f1 needs `markLevels[t2]` discovered marks and f2 needs `markLevels[t1]`. The flat
    // 0.25 h/mark is a mock-only heuristic; the catalog path sums exact per-mark expectations.
    const reqM1 = SUMMONING_MARK_LEVELS[spec.t2] ?? 16;
    const reqM2 = SUMMONING_MARK_LEVELS[spec.t1] ?? 16;
    const markGap = isSynUnlocked ? 0 : Math.max(0, reqM1 - m1) * 0.25 + Math.max(0, reqM2 - m2) * 0.25;

    // Real tablet & Summoning Shard crafting costs against remaining target actions.
    const findTabletAction = (famId: string) =>
      sum.masteryActions.find((a) => a.productId === famId || a.id === famId);
    const a1 = findTabletAction(spec.f1);
    const a2 = findTabletAction(spec.f2);
    const estTargetActions = spec.targetSkillIds.reduce((acc, sid) => {
      const remHrs = skillRemainingTotal(ctx, sid);
      const baseIntSec = sid === ASTROLOGY_SKILL_ID || sid === FISHING_SKILL_ID ? 3.0 : 2.2;
      return acc + (remHrs * 3600) / baseIntSec;
    }, 0);
    // Synergy consumes ~1 tablet per ~2 actions (~0.5/action with Base Charge Preservation).
    const tabletsEachNeeded = Math.max(25, Math.ceil(estTargetActions * 0.45));
    const bankT1 = ctx.snapshot.items[spec.f1]?.bankQty ?? 0;
    const bankT2 = ctx.snapshot.items[spec.f2]?.bankQty ?? 0;
    const missingT1 = Math.max(0, tabletsEachNeeded - bankT1);
    const missingT2 = Math.max(0, tabletsEachNeeded - bankT2);
    const summDbl = effectiveDoublingMultiplier(sum.doublingPct);
    const summPres = effectivePreservationRatio(sum.preservationPct, sum.preservationCapPct - BASE_PRESERVATION_CAP_PCT, false);
    const tabletsPerCraft = (25 + (a1 && sum.level >= 99 ? 10 : 0)) * summDbl;
    const crafts1 = Math.ceil(missingT1 / tabletsPerCraft);
    const crafts2 = Math.ceil(missingT2 / tabletsPerCraft);
    const interval1Sec = ((a1?.currentIntervalMs ?? a1?.baseIntervalMs ?? 5000) / 1000);
    const interval2Sec = ((a2?.currentIntervalMs ?? a2?.baseIntervalMs ?? 5000) / 1000);
    const rawCraftHrs = (crafts1 * interval1Sec + crafts2 * interval2Sec) / 3600;
    let shardOrInputHours = 0;
    for (const [act, crafts] of [[a1, crafts1], [a2, crafts2]] as const) {
      if (!act || crafts <= 0) continue;
      for (const inp of act.inputs) {
        const need = crafts * inp.quantity * (1 - summPres);
        const def = Math.max(0, need - (ctx.snapshot.items[inp.itemId]?.bankQty ?? 0));
        if (def > 0) shardOrInputHours += def * (ctx.unitHours.get(inp.itemId) ?? 0.000015);
      }
    }
    const summMasteryRemHrs = ctx.baselineMasteryResidualBySkill[SUMMONING_SKILL_ID] ?? 0;
    const overlapFrac = summMasteryRemHrs > 1 ? 0.2 : 0.85;
    const craftPenaltyHours = rawCraftHrs * overlapFrac + shardOrInputHours;
    const acqHours = Math.max(0.25, lvlGap + markGap + rawCraftHrs + shardOrInputHours);
    const summChargePres = Math.min(
      0.8,
      Math.max(0, (ctx.snapshot.globalModifiers.summoningChargePreservationPct ?? 0) / 100),
    );

    out.push(
      withRoute(
        {
          id: spec.id,
          name: spec.name,
          category: "Summoning Synergy",
          acquisitionHours: acqHours,
          earlyPenaltyHours: markGap + craftPenaltyHours,
          scaleByRemainingFraction: lvlGap + markGap > 2,
          prepTargetSkillId: spec.targetSkillIds[0],
          prerequisites: [
            ...(lvlGap > 0.2 ? [`Reach Summoning Lv ${spec.reqSummoningLevel}`] : []),
            ...(markGap > 0
              ? [`Discover ${reqM1} ${shortId(spec.f1)} + ${reqM2} ${shortId(spec.f2)} Marks for the synergy`]
              : []),
            `Craft ~${formatCount(missingT1 + missingT2)} tablet pairs (~${formatHoursShort(rawCraftHrs)} Summoning + shards)`,
          ],
          applyModifiers: spec.apply,
          rationale: spec.rationale,
          navTarget: { kind: "skill", skillId: SUMMONING_SKILL_ID, label: "Go to Summoning" },
        },
        {
          setup: [spec.name],
          prerequisites: [
            { kind: "level", skillId: SUMMONING_SKILL_ID, level: spec.reqSummoningLevel },
            { kind: "mark", familiarId: spec.f1, count: reqM1 },
            { kind: "mark", familiarId: spec.f2, count: reqM2 },
          ],
          skillIds: spec.targetSkillIds,
          recurring: {
            skillIds: spec.targetSkillIds,
            items: [
              {
                itemId: a1?.productId ?? spec.f1,
                quantityPerAction: 2 * (1 - summChargePres),
                firstActionQuantity: 2,
              },
              {
                itemId: a2?.productId ?? spec.f2,
                quantityPerAction: 1 * (1 - summChargePres),
                firstActionQuantity: 1,
              },
            ],
          },
        },
      ),
    );
  }
  return out;
}

const DYNAMIC_MASTERY_INTERVAL_SKILLS = new Set([
  "melvorD:Woodcutting",
  "melvorD:Fishing",
  "melvorD:Mining",
  "melvorD:Thieving",
  "melvorD:Agility",
  ASTROLOGY_SKILL_ID,
]);

interface StoredCandidateResult {
  cand: UnlockCandidate;
  rec: UnlockRecommendation & { _targetSkillId?: string };
}

export interface UnlockRecommendationResult {
  bestLongTerm: UnlockRecommendation | null;
  bestRoi: UnlockRecommendation | null;
  runnersUp: UnlockRecommendation[];
  unlockRoadmap: UnlockRoadmapStep[];
  fidelityTier: "full" | "balanced" | "fast";
}

export interface UnlockRecommendationEvaluator {
  stepBatch: (budgetMs?: number) => boolean;
  isDone: () => boolean;
  /** True if the evaluator reached its own fidelity time limit. */
  readonly searchStopped: boolean;
  /** Rank only scored candidates and include only committed roadmap steps. */
  snapshot: () => UnlockRecommendationResult;
  finalize: () => UnlockRecommendationResult;
}

function nowMs(): number {
  return typeof performance !== "undefined" ? performance.now() : Date.now();
}

function evaluateSingleUnlockCandidate(
  ctx: UnlockPlannerContext,
  cand: UnlockCandidate,
  uptimeScale: number
): (UnlockRecommendation & { _targetSkillId?: string }) | null {
  const mods = emptySimModifiers();
  cand.applyModifiers(mods);
  const patchedTotal = ctx.evaluatePatched(mods);
  const rawSaved =
    Math.max(0, ctx.baselineTotalExpectedHours - patchedTotal) * (cand.rawSavingsScale ?? 1) +
    (cand.rawSavingsAddonHours ?? 0) * (cand.rawSavingsScale ?? 1);
  if (rawSaved <= 0.05) return null;

  const acqScaled = cand.acquisitionHours * uptimeScale;
  const penaltyScaled = cand.earlyPenaltyHours * uptimeScale;

  // Arrival-timing gating: delayed unlocks can only accelerate work remaining after they arrive.
  let grossSaved = Math.min(rawSaved, Math.max(0, ctx.baselineTotalExpectedHours - acqScaled));
  if (cand.scaleByRemainingFraction && ctx.baselineTotalExpectedHours > 0) {
    const postUnlockFraction = Math.max(
      0.05,
      1 - Math.min(0.92, acqScaled / Math.max(1, ctx.baselineTotalExpectedHours))
    );
    grossSaved = Math.min(grossSaved, rawSaved * postUnlockFraction);
  }

  const netSaved = Math.max(0, grossSaved - penaltyScaled);
  if (netSaved <= 0.02) return null;

  let mechanicsNote = cand.mechanicsNote;
  let mechanicsNoteLabel = cand.mechanicsNoteLabel;
  if (!mechanicsNote) {
    const intervalSkills = Object.keys(mods.skillIntervalBonusPct);
    const onlyIntervalOnMaxedSkills =
      intervalSkills.length > 0 &&
      mods.globalSkillXpPct === 0 &&
      mods.globalMasteryXpPct === 0 &&
      mods.globalDoublingPct === 0 &&
      Object.keys(mods.skillDoublingBonusPct).length === 0 &&
      intervalSkills.every(
        (sk) => DYNAMIC_MASTERY_INTERVAL_SKILLS.has(sk) && (ctx.baselineSkillHoursBySkill[sk] ?? 0) < 0.5
      );

    if (cand.id === "max-skillcape") {
      mechanicsNoteLabel = "Why does Max Skillcape take so long?";
      mechanicsNote =
        "Unlock effort includes finishing all remaining Skills (Lv 99) + 23M GP first — and only multi-cape stacking beyond single capes is credited afterward.";
    } else if (onlyIntervalOnMaxedSkills) {
      mechanicsNoteLabel = "Why is the time saved smaller at Lv 99?";
      mechanicsNote =
        "Base Mastery XP/action scales with interval, so once these skills hit Lv 99, shorter intervals mainly speed up supply gathering & Mastery Tokens/hr.";
    } else if (
      cand.id === "firemaking-95-pool" &&
      (ctx.snapshot.skills[FIREMAKING_SKILL_ID]?.masteryActions.filter((a) => a.masteryLevel < 99).length ?? 0) >= 2
    ) {
      mechanicsNoteLabel = "Why does log order matter?";
      mechanicsNote =
        "Order matters: burning higher-XP logs (like Magic/Yew) builds Firemaking's global Mastery Pool faster, cutting time on slower/lower logs afterward.";
    } else if (cand.scaleByRemainingFraction && grossSaved < rawSaved * 0.8 && rawSaved > 1) {
      mechanicsNoteLabel = "Why is gross speedup scaled down?";
      mechanicsNote =
        "Delayed unlocks are arrival-time gated: they can only speed up the completion work remaining after you earn them.";
    }
  }

  const roi = grossSaved / Math.max(0.05, acqScaled);
  return {
    id: cand.id,
    name: cand.name,
    category: cand.category,
    acquisitionHours: acqScaled,
    earlyPenaltyHours: penaltyScaled,
    grossTimeSavedHours: grossSaved,
    netTimeSavedHours: netSaved,
    roiHoursPerHour: roi,
    prerequisites: cand.prerequisites,
    rationale: cand.rationale,
    navTarget: cand.navTarget,
    actionPlan: cand.actionPlan,
    ...(cand.actionPlanTooltips ? { actionPlanTooltips: cand.actionPlanTooltips } : {}),
    whyOrderNote: cand.whyOrderNote,
    prepNote: cand.prepNote,
    mechanicsNoteLabel,
    mechanicsNote,
    ...(cand.prepTargetSkillId ? { _targetSkillId: cand.prepTargetSkillId } : {}),
  };
}

function mergeSimModifiers(base: SimModifiers, delta: SimModifiers): SimModifiers {
  const out = emptySimModifiers();
  const addNumRec = (dst: Record<string, number>, a: Record<string, number>, b: Record<string, number>): void => {
    for (const [k, v] of Object.entries(a)) if (v) dst[k] = (dst[k] ?? 0) + v;
    for (const [k, v] of Object.entries(b)) if (v) dst[k] = (dst[k] ?? 0) + v;
  };
  const addBoolRec = (dst: Record<string, boolean>, a: Record<string, boolean>, b: Record<string, boolean>): void => {
    for (const [k, v] of Object.entries(a)) if (v) dst[k] = true;
    for (const [k, v] of Object.entries(b)) if (v) dst[k] = true;
  };
  out.globalSkillXpPct = base.globalSkillXpPct + delta.globalSkillXpPct;
  out.nonCombatSkillXpPct = base.nonCombatSkillXpPct + delta.nonCombatSkillXpPct;
  out.globalMasteryXpPct = base.globalMasteryXpPct + delta.globalMasteryXpPct;
  out.globalIntervalPct = base.globalIntervalPct + delta.globalIntervalPct;
  out.globalDoublingPct = base.globalDoublingPct + delta.globalDoublingPct;
  out.globalPreservationPct = base.globalPreservationPct + delta.globalPreservationPct;
  out.offItemChancePct = base.offItemChancePct + delta.offItemChancePct;
  out.combatDpsBoostPct = base.combatDpsBoostPct + delta.combatDpsBoostPct;
  out.flatAttackIntervalMs = base.flatAttackIntervalMs + delta.flatAttackIntervalMs;
  addNumRec(out.skillIntervalBonusPct, base.skillIntervalBonusPct, delta.skillIntervalBonusPct);
  addNumRec(out.skillFlatIntervalMs, base.skillFlatIntervalMs, delta.skillFlatIntervalMs);
  addNumRec(out.skillXpBonusPct, base.skillXpBonusPct, delta.skillXpBonusPct);
  addNumRec(out.skillMasteryBonusPct, base.skillMasteryBonusPct, delta.skillMasteryBonusPct);
  addNumRec(out.skillDoublingBonusPct, base.skillDoublingBonusPct, delta.skillDoublingBonusPct);
  addNumRec(out.skillPreservationBonusPct, base.skillPreservationBonusPct, delta.skillPreservationBonusPct);
  addBoolRec(out.skillDoubleItemsFlag, base.skillDoubleItemsFlag, delta.skillDoubleItemsFlag);
  out.currencyGainPct = base.currencyGainPct + delta.currencyGainPct;
  out.combatAccuracyPct = base.combatAccuracyPct + delta.combatAccuracyPct;
  out.combatMinHitFromMaxPct = base.combatMinHitFromMaxPct + delta.combatMinHitFromMaxPct;
  out.meleeAccuracyPct = base.meleeAccuracyPct + delta.meleeAccuracyPct;
  out.meleeMaxHitPct = base.meleeMaxHitPct + delta.meleeMaxHitPct;
  out.rangedAccuracyPct = base.rangedAccuracyPct + delta.rangedAccuracyPct;
  out.rangedMaxHitPct = base.rangedMaxHitPct + delta.rangedMaxHitPct;
  out.magicAccuracyPct = base.magicAccuracyPct + delta.magicAccuracyPct;
  out.magicMaxHitPct = base.magicMaxHitPct + delta.magicMaxHitPct;
  out.slayerAreaDamagePct = base.slayerAreaDamagePct + delta.slayerAreaDamagePct;
  out.combatReflectPct = base.combatReflectPct + delta.combatReflectPct;
  out.flatMeleeStrengthBonus = (base.flatMeleeStrengthBonus ?? 0) + (delta.flatMeleeStrengthBonus ?? 0);
  out.flatRangedStrengthBonus = (base.flatRangedStrengthBonus ?? 0) + (delta.flatRangedStrengthBonus ?? 0);
  out.flatMagicDamageBonus = (base.flatMagicDamageBonus ?? 0) + (delta.flatMagicDamageBonus ?? 0);
  out.lifestealPct = (base.lifestealPct ?? 0) + (delta.lifestealPct ?? 0);
  if (base.flatHiddenSkillLevel || delta.flatHiddenSkillLevel) {
    out.flatHiddenSkillLevel = {};
    addNumRec(out.flatHiddenSkillLevel, base.flatHiddenSkillLevel ?? {}, delta.flatHiddenSkillLevel ?? {});
  }
  out.slayerCoinGainPct = base.slayerCoinGainPct + delta.slayerCoinGainPct;
  out.agilityGpGainPct = base.agilityGpGainPct + delta.agilityGpGainPct;
  out.combatGpGainPct = base.combatGpGainPct + delta.combatGpGainPct;
  out.miningGemChanceBonusPct = base.miningGemChanceBonusPct + delta.miningGemChanceBonusPct;
  out.firemakingDiamondChancePct = base.firemakingDiamondChancePct + delta.firemakingDiamondChancePct;
  addNumRec(out.noMiningNodeDamageBonusByCategory, base.noMiningNodeDamageBonusByCategory, delta.noMiningNodeDamageBonusByCategory);
  addNumRec(out.skillAdditionalProductPct, base.skillAdditionalProductPct, delta.skillAdditionalProductPct);
  addNumRec(out.skillFlatBasePrimaryQty, base.skillFlatBasePrimaryQty, delta.skillFlatBasePrimaryQty);
  addNumRec(out.skillFlatAdditionalPrimaryQty, base.skillFlatAdditionalPrimaryQty, delta.skillFlatAdditionalPrimaryQty);
  out.miningBonusCoal = base.miningBonusCoal + delta.miningBonusCoal;
  out.smithingCoalCostPct = base.smithingCoalCostPct + delta.smithingCoalCostPct;
  out.thievingGpGainPct = base.thievingGpGainPct + delta.thievingGpGainPct;
  out.magicDoubleRuneProvision = base.magicDoubleRuneProvision || delta.magicDoubleRuneProvision;
  out.farmingYieldBonusPct = base.farmingYieldBonusPct + delta.farmingYieldBonusPct;
  out.foodSavingPct = base.foodSavingPct + delta.foodSavingPct;
  out.potionPreservationPct = base.potionPreservationPct + delta.potionPreservationPct;
  out.summoningChargePreservationPct = base.summoningChargePreservationPct + delta.summoningChargePreservationPct;
  out.prayerPointPreservationPct = base.prayerPointPreservationPct + delta.prayerPointPreservationPct;
  out.elementalRuneChancePct = base.elementalRuneChancePct + delta.elementalRuneChancePct;
  out.multiTreeBonus = base.multiTreeBonus + delta.multiTreeBonus;
  out.thievingStealthBonus = base.thievingStealthBonus + delta.thievingStealthBonus;
  out.fishingSpecialBonusPct = base.fishingSpecialBonusPct + delta.fishingSpecialBonusPct;
  out.autoEatBonusPct = base.autoEatBonusPct + delta.autoEatBonusPct;
  out.hasSlayerBypass = base.hasSlayerBypass || delta.hasSlayerBypass;
  out.damageReductionPct = (base.damageReductionPct ?? 0) + (delta.damageReductionPct ?? 0);
  out.monsterRespawnMs = (base.monsterRespawnMs ?? 0) + (delta.monsterRespawnMs ?? 0);
  out.combatLootDoublingPct = (base.combatLootDoublingPct ?? 0) + (delta.combatLootDoublingPct ?? 0);
  out.slayerAreaNegationFlat = (base.slayerAreaNegationFlat ?? 0) + (delta.slayerAreaNegationFlat ?? 0);
  out.damageDealtToSlayerTasksPct = (base.damageDealtToSlayerTasksPct ?? 0) + (delta.damageDealtToSlayerTasksPct ?? 0);
  out.attackIntervalPct = (base.attackIntervalPct ?? 0) + (delta.attackIntervalPct ?? 0);
  out.townshipBuildingCostPct = (base.townshipBuildingCostPct ?? 0) + (delta.townshipBuildingCostPct ?? 0);
  out.diamondLuckActive = Boolean(base.diamondLuckActive || delta.diamondLuckActive);
  out.runePreservationPct = (base.runePreservationPct ?? 0) + (delta.runePreservationPct ?? 0);
  out.ammoPreservationPct = (base.ammoPreservationPct ?? 0) + (delta.ammoPreservationPct ?? 0);
  out.flatPrayerCost = (base.flatPrayerCost ?? 0) + (delta.flatPrayerCost ?? 0);
  out.prayerPointCostPct = (base.prayerPointCostPct ?? 0) + (delta.prayerPointCostPct ?? 0);
  out.successfulCookChancePct = (base.successfulCookChancePct ?? 0) + (delta.successfulCookChancePct ?? 0);
  out.perfectCookChancePct = (base.perfectCookChancePct ?? 0) + (delta.perfectCookChancePct ?? 0);
  out.thievingAreaUniquePct = (base.thievingAreaUniquePct ?? 0) + (delta.thievingAreaUniquePct ?? 0);
  out.thievingStunIntervalPct = (base.thievingStunIntervalPct ?? 0) + (delta.thievingStunIntervalPct ?? 0);
  out.miningNodeRespawnIntervalPct = (base.miningNodeRespawnIntervalPct ?? 0) + (delta.miningNodeRespawnIntervalPct ?? 0);
  out.flatMiningNodeHp = (base.flatMiningNodeHp ?? 0) + (delta.flatMiningNodeHp ?? 0);
  out.flatSummoningShardCost = (base.flatSummoningShardCost ?? 0) + (delta.flatSummoningShardCost ?? 0);
  out.flatPotionCharges = (base.flatPotionCharges ?? 0) + (delta.flatPotionCharges ?? 0);
  out.skillPetLocationChancePct = (base.skillPetLocationChancePct ?? 0) + (delta.skillPetLocationChancePct ?? 0);
  if (base.unlockedSynergyKeys || delta.unlockedSynergyKeys) {
    out.unlockedSynergyKeys = new Set([
      ...(base.unlockedSynergyKeys ?? []),
      ...(delta.unlockedSynergyKeys ?? []),
    ]);
  }
  if (base.firemaking99LogsCredited || delta.firemaking99LogsCredited) {
    out.firemaking99LogsCredited = true;
  }
  if (base.excludedSkillLevelingIds === "all" || delta.excludedSkillLevelingIds === "all") {
    out.excludedSkillLevelingIds = "all";
  } else if (base.excludedSkillLevelingIds || delta.excludedSkillLevelingIds) {
    out.excludedSkillLevelingIds = new Set([
      ...(base.excludedSkillLevelingIds ?? []),
      ...(delta.excludedSkillLevelingIds ?? []),
    ]);
  }
  return out;
}

function negateSimModifiers(src: SimModifiers): SimModifiers {
  const inv = emptySimModifiers();
  const invRec = inv as unknown as Record<string, unknown>;
  for (const [k, v] of Object.entries(src)) {
    if (typeof v === "number") {
      invRec[k] = -v;
    } else if (v && typeof v === "object" && !(v instanceof Set)) {
      const copy: Record<string, unknown> = {};
      for (const [sk, sv] of Object.entries(v as Record<string, unknown>)) {
        if (typeof sv === "number") copy[sk] = -sv;
      }
      invRec[k] = copy;
    }
  }
  return inv;
}

function conflictGroup(cand: Pick<UnlockCandidate, "id" | "prepTargetSkillId">): string {
  const { id, prepTargetSkillId } = cand;
  if (id.startsWith("agility-course-")) return "agility-course";
  if (id.startsWith("agility-pillar-")) return "slot-10-pillar";
  if (id.startsWith("prep-potion-")) return `potion:${prepTargetSkillId ?? "combat"}`;
  if (id.startsWith("prep-syn-") || id.startsWith("gp-syn-")) return `synergy:${prepTargetSkillId ?? "combat"}`;
  if (id === "ancient-ring-of-mastery" || id === "ancient-ring-of-skills" || id === "aorpheats-signet-ring") {
    return "slot:ring";
  }
  if (
    id === "slayer-99-cape" ||
    id === "prayer-99-cape" ||
    id === "magic-99-cape" ||
    id === "attack-99-cape" ||
    id === "strength-99-cape" ||
    id === "defence-99-cape" ||
    id === "hitpoints-99-cape" ||
    id === "ranged-99-cape"
  ) {
    return "slot:cape";
  }
  return id;
}

function finalizeUnlockRecommendations(
  ctx: UnlockPlannerContext,
  candidates: StoredCandidateResult["rec"][],
  unlockRoadmap: UnlockRoadmapStep[],
  fidelityTier: "full" | "balanced" | "fast"
): UnlockRecommendationResult {
  // Attach cross-card prep hints (e.g. Secret Stardust Potion onto Astrology, Performance Potion onto Agility).
  const bestPrepBySkill = new Map<string, UnlockRecommendation>();
  for (const rec of candidates) {
    if (!rec.id.startsWith("prep-potion-") && !rec.id.startsWith("prep-syn-")) continue;
    const targetSkill = rec._targetSkillId;
    if (!targetSkill) continue;
    const prev = bestPrepBySkill.get(targetSkill);
    if (!prev || rec.netTimeSavedHours > prev.netTimeSavedHours) {
      bestPrepBySkill.set(targetSkill, rec);
    }
  }
  const bankedAstRec = candidates.find((r) => r.id === "astrology-spend-banked");
  for (const rec of candidates) {
    if (rec.id.startsWith("prep-potion-") || rec.id.startsWith("prep-syn-")) continue;
    if (rec.id === "astrology-mastery-max" && rec.actionPlan) {
      const bankedH = Math.min(rec.netTimeSavedHours, bankedAstRec?.netTimeSavedHours ?? 0);
      const earnedRaw = Math.max(0, rec.netTimeSavedHours - bankedH);
      const earnedDisplayH =
        bankedH >= 48 && earnedRaw >= 48
          ? Math.max(1, Math.round(rec.netTimeSavedHours) - Math.round(bankedH))
          : earnedRaw;
      const bankedTag = bankedH > 0.05 ? `~${formatHoursShort(bankedH)} saved` : "quickest wins first";
      const earnedTag =
        bankedH > 0.05 && earnedRaw >= 0.25
          ? `+~${formatHoursShort(earnedDisplayH)} more`
          : earnedRaw > 0.05
            ? `~${formatHoursShort(earnedDisplayH)} saved`
            : "remaining ROI ranks";
      rec.actionPlan = rec.actionPlan.map((step) =>
        step.replace("__ASTRO_BANKED__", bankedTag).replace("__ASTRO_EARNED__", earnedTag)
      );
    }
    const targetSkill =
      rec.id === "astrology-mastery-max"
        ? ASTROLOGY_SKILL_ID
        : rec.id === "agility-pillar-skilling"
          ? AGILITY_SKILL_ID
          : undefined;
    if (targetSkill) {
      const prep = bestPrepBySkill.get(targetSkill);
      if (prep && prep.netTimeSavedHours > 0.2) {
        rec.prepNote = `Prep tip: ${prep.name} first (~${formatHoursShort(prep.acquisitionHours)}, saves ~${formatHoursShort(prep.netTimeSavedHours)} net).`;
      }
    }
    if (rec.id === "astrology-mastery-max" && !rec.prepNote && !rec.mechanicsNote) {
      const astLvl = ctx.snapshot.skills[ASTROLOGY_SKILL_ID]?.level ?? 1;
      const constellations = ctx.snapshot.astrologyConstellations ?? [];
      const baseB = constellations.length > 0 ? planAstrologyFutureBudget(ctx, 1) : null;
      const tier4B = constellations.length > 0 ? planAstrologyFutureBudget(ctx, 1 / 0.85) : null;
      const dustSurplus =
        baseB !== null &&
        tier4B !== null &&
        baseB.alloc.extraFarmHours <= 0.25 &&
        tier4B.alloc.totalMarginalHours - baseB.alloc.totalMarginalHours <= 0.1;

      if (astLvl >= 99) {
        rec.mechanicsNoteLabel = "Why no Secret Stardust Potion?";
        rec.mechanicsNote = dustSurplus
          ? "Base Mastery XP/action scales with interval (0% direct Mastery XP/hr at Lv 99), and 99/99 Astrology already earns enough Stardust for remaining buffs, so the tiny Mastery Token/hr gain doesn't beat brewing overhead."
          : "Base Mastery XP/action scales with interval, so at Lv 99 faster Astrology intervals only help Mastery Tokens/hr & Stardust/hr, not direct Mastery XP/hr, which is too little gain here to offset brewing overhead.";
      } else if (dustSurplus) {
        rec.mechanicsNoteLabel = "Why no Secret Stardust Potion?";
        rec.mechanicsNote =
          "Astrology already earns enough Stardust for remaining buffs and Base Mastery XP/action scales with interval, so faster intervals won't save enough Lv 99 or Token time to beat brewing overhead.";
      }
    }
    delete rec._targetSkillId;
  }
  for (const rec of candidates) {
    delete rec._targetSkillId;
  }

  if (candidates.length === 0) {
    return { bestLongTerm: null, bestRoi: null, runnersUp: [], unlockRoadmap: [], fidelityTier };
  }

  const byNet = [...candidates].sort((a, b) => b.netTimeSavedHours - a.netTimeSavedHours);
  const byRoi = [...candidates].sort((a, b) => b.roiHoursPerHour - a.roiHoursPerHour);

  const bestLongTerm = byNet[0] ?? null;
  const bestRoi = byRoi[0] ?? null;
  const excluded = new Set([bestLongTerm?.id, bestRoi?.id].filter(Boolean));
  const runnersUp = byNet.filter((c) => !excluded.has(c.id));

  return { bestLongTerm, bestRoi, runnersUp, unlockRoadmap, fidelityTier };
}

interface UnlockAssemblyOptions {
  routeOnly?: boolean;
  maxConsumables?: number;
  agilityTopK?: number;
}

/**
 * Shared definition assembly for completion ranking and routed detours. Completion supplies
 * measured baselines and the active fidelity tier; routing supplies a neutral context and only
 * consumes the structured `routed` payload, never `acquisitionHours` or recommendation scores.
 */
function assembleUnlockCandidates(
  ctx: UnlockPlannerContext,
  options: UnlockAssemblyOptions = {},
): UnlockCandidate[] {
  const routeOnly = options.routeOnly === true;
  const bankedAst = routeOnly ? null : buildAstrologyBankedCandidate(ctx);
  const fullAst = routeOnly ? null : buildAstrologyRemainingCandidate(ctx);
  const potions = buildPotionPrepCandidates(ctx, routeOnly).sort((a, b) => {
    const remA = a.prepTargetSkillId ? skillRemainingTotal(ctx, a.prepTargetSkillId) : ctx.baselineCombatSkillHours;
    const remB = b.prepTargetSkillId ? skillRemainingTotal(ctx, b.prepTargetSkillId) : ctx.baselineCombatSkillHours;
    return remB - remA;
  });
  const synergies = buildSynergyPrepCandidates(ctx, routeOnly).sort((a, b) => {
    const remA = a.prepTargetSkillId ? skillRemainingTotal(ctx, a.prepTargetSkillId) : ctx.baselineCombatSkillHours;
    const remB = b.prepTargetSkillId ? skillRemainingTotal(ctx, b.prepTargetSkillId) : ctx.baselineCombatSkillHours;
    return remB - remA;
  });
  const maxConsumables = routeOnly
    ? Number.POSITIVE_INFINITY
    : options.maxConsumables ?? 24;
  return [
    ...(bankedAst ? [bankedAst] : []),
    ...(fullAst ? [fullAst] : []),
    ...(routeOnly ? buildAstrologyRouteCandidates(ctx) : []),
    ...buildFiremakingCandidates(ctx, routeOnly),
    ...buildStaticGearAndFeatureCandidates(ctx, routeOnly),
    ...buildSkillcapeCandidates(ctx, routeOnly),
    ...buildGodDungeonCandidates(ctx, routeOnly),
    ...buildTownshipOutfitCandidates(ctx),
    ...buildAgilityPresetCandidates(ctx, options.agilityTopK ?? 3, routeOnly),
    ...potions.slice(0, maxConsumables),
    ...synergies.slice(0, maxConsumables),
  ];
}

function createRouteBuildContext(
  snapshot: CompletionSnapshot,
  config: EstimatorConfig,
): UnlockPlannerContext {
  return {
    snapshot,
    config,
    baselineTotalExpectedHours: 0,
    baselineSkillActiveTotalHours: 0,
    baselineSkillHoursBySkill: {},
    baselineCombatSkillHours: 0,
    baselineMonstersHours: 0,
    baselineMasteryPlans: new Map(),
    baselineMasteryResidualBySkill: {},
    unitHours: new Map(),
    longAlloc: { mode: "longTerm", bank: new Map(), reserved: new Map(), surplus: new Map() },
    gpPerHour: 1,
    slayerCoinsPerHour: 0,
    activeGpFarmHours: 0,
    // Route assembly must never touch completion evaluation or baseline hours.
    evaluatePatched: () => {
      throw new Error("Route unlock context must not run completion evaluation");
    },
    estimateSkillHours: () => 0,
    estimateDungeonHours: () => 0,
    estimateMonsterSeconds: () => ({ seconds: 0, isGatekeeperBlocked: false }),
  };
}

export interface RoutedUnlockJob {
  stepBatch(budgetMs?: number): boolean;
  finalize(): RoutedUnlock[];
}

export function createRoutedUnlockJob(
  snapshot: CompletionSnapshot,
  config: EstimatorConfig,
): RoutedUnlockJob {
  const ctx = createRouteBuildContext(snapshot, config);
  let routed: RoutedUnlock[] | null = null;
  let index = 0;

  const ensureRouted = (): RoutedUnlock[] => {
    if (routed) return routed;
    const candidates = assembleUnlockCandidates(ctx, { routeOnly: true });
    routed = [];
    for (const candidate of candidates) {
      if (!candidate.routed) continue;
      const { conflictGroup: group, ...meta } = candidate.routed;
      routed.push({
        id: candidate.id,
        name: candidate.name,
        applyModifiers: candidate.applyModifiers,
        ...meta,
        conflictGroup: group,
      });
    }
    return routed;
  };

  return {
    stepBatch(budgetMs = 12): boolean {
      const list = ensureRouted();
      if (index >= list.length) return true;
      const start = performance.now();
      do {
        index += 1;
      } while (index < list.length && performance.now() - start < budgetMs);
      return index >= list.length;
    },
    finalize(): RoutedUnlock[] {
      const list = ensureRouted();
      index = list.length;
      return list;
    },
  };
}

export function buildRoutedUnlocks(
  snapshot: CompletionSnapshot,
  config: EstimatorConfig,
): RoutedUnlock[] {
  return createRoutedUnlockJob(snapshot, config).finalize();
}

/**
 * Creates a chunkable unlock evaluator so callers can spread Astrology slot marginals and
 * unlock-candidate simulations across frame-friendly async slices.
 */
export function createUnlockRecommendationEvaluator(
  ctx: UnlockPlannerContext
): UnlockRecommendationEvaluator {
  const astrologyMap = ASTROLOGY_SLOT_MARGINAL_CACHE.get(ctx) ?? new Map<string, number>();
  const pendingAstrologySlots: Array<{ key: string; probeRanks: number; mods: SimModifiers }> = [];
  if (!ASTROLOGY_SLOT_MARGINAL_CACHE.has(ctx)) {
    for (const c of ctx.snapshot.astrologyConstellations ?? []) {
      for (const s of c.slots) {
        const key = `${c.id}:${s.kind}:${s.index}`;
        if (s.bought >= s.maxCount) {
          astrologyMap.set(key, 0);
          continue;
        }
        const probeRanks = Math.min(4, Math.max(1, s.maxCount - s.bought));
        const mods = emptySimModifiers();
        let anyModeled = false;
        for (const eff of s.effects) {
          if (applyAstrologyEffect(eff, probeRanks, mods)) anyModeled = true;
        }
        if (anyModeled) {
          pendingAstrologySlots.push({ key, probeRanks, mods });
        } else {
          astrologyMap.set(key, 0);
        }
      }
    }
    if (pendingAstrologySlots.length === 0) {
      ASTROLOGY_SLOT_MARGINAL_CACHE.set(ctx, astrologyMap);
    }
  }

  let astroIdx = 0;
  let defs: UnlockCandidate[] = [];
  let defsBuilt = false;
  let candIdx = 0;
  const storedResults: StoredCandidateResult[] = [];
  const uptimeScale = 24 / Math.max(1, Math.min(24, ctx.config.dailyUptimeHours));

  let roadmapPrepared = false;
  let roadmapDone = false;
  let roadmapPool: StoredCandidateResult[] = [];
  const usedGroups = new Set<string>();
  const unlockRoadmap: UnlockRoadmapStep[] = [];
  let accumMods = emptySimModifiers();
  let stepReuse: unknown = undefined;
  let bankedAstroAppliedDelta: SimModifiers | null = null;
  let accumEvalHours = ctx.baselineTotalExpectedHours;
  let currentTotal = ctx.baselineTotalExpectedHours;
  let cumulativeSaved = 0;
  let stepBest: {
    entry: StoredCandidateResult;
    mods: SimModifiers;
    evalHours: number;
    netSaved: number;
    score: number;
    newTotal: number;
  } | null = null;
  let poolScanIdx = 0;
  let roadmapStepsPicked = 0;
  const roadmapOrder: HintMetric = ctx.roadmapOrder ?? ctx.config.roadmapOrder ?? "roi";
  const fidelityMode = ctx.fidelityMode ?? ctx.config.simulationFidelity ?? "auto";
  let activeTier: "full" | "balanced" | "fast" = ctx.initialFidelityTier ?? (fidelityMode === "fast" ? "fast" : "full");
  const runStartMs = ctx.runStartMs ?? nowMs();
  const softBudgetMs = ctx.softBudgetMs ?? (fidelityMode === "full" ? Number.POSITIVE_INFINITY : fidelityMode === "fast" ? 250 : 800);
  const hardCutoffMs = ctx.hardCutoffMs ?? (fidelityMode === "full" ? Number.POSITIVE_INFINITY : fidelityMode === "fast" ? 400 : 850);
  let evalCount = 0;
  let evalTimeMs = 0;
  let searchStopped = false;

  const currentMaxRoadmapSteps = (): number =>
    activeTier === "full" ? 8 : activeTier === "balanced" ? 6 : 4;
  const currentRoadmapPoolCap = (): number =>
    activeTier === "full" ? 12 : activeTier === "balanced" ? 8 : 6;
  const currentAgilityTopK = (): number =>
    activeTier === "full" ? 3 : activeTier === "balanced" ? 2 : 1;

  const checkAdaptiveTier = (remainingEvalsEst: number): boolean => {
    if (fidelityMode === "full") return false;
    const elapsed = nowMs() - runStartMs;
    if (elapsed >= hardCutoffMs) {
      if (activeTier === "full") activeTier = "balanced";
      if (!defsBuilt || candIdx < defs.length) activeTier = "fast";
      return true;
    }
    if (fidelityMode === "auto" && evalCount >= 4) {
      const avgMs = evalTimeMs / evalCount;
      const projected = elapsed + remainingEvalsEst * avgMs;
      if (projected > softBudgetMs * 1.15 && activeTier === "full") {
        activeTier = "balanced";
      } else if (projected > softBudgetMs * 1.6 && activeTier === "balanced") {
        activeTier = "fast";
      }
    }
    return false;
  };

  const ensureDefsBuilt = (): void => {
    if (defsBuilt) return;
    if (!ASTROLOGY_SLOT_MARGINAL_CACHE.has(ctx)) {
      ASTROLOGY_SLOT_MARGINAL_CACHE.set(ctx, astrologyMap);
    }
    // Order unlock families by expected impact so any anytime cutoff preserves highest-value unlocks.
    const maxConsumables = activeTier === "full" ? 24 : activeTier === "balanced" ? 12 : 6;
    defs = assembleUnlockCandidates(ctx, {
      maxConsumables,
      agilityTopK: currentAgilityTopK(),
    });
    defsBuilt = true;
  };

  const prepareRoadmapPool = (): void => {
    if (roadmapPrepared) return;
    roadmapPrepared = true;
    const positive = storedResults.filter((r) => r.rec.netTimeSavedHours > 0.25);
    const byNet = [...positive].sort((a, b) => b.rec.netTimeSavedHours - a.rec.netTimeSavedHours);
    const byRoi = [...positive].sort((a, b) => {
      const aQual = a.rec.netTimeSavedHours >= 1 || a.rec.acquisitionHours <= 0.25 ? 1 : 0;
      const bQual = b.rec.netTimeSavedHours >= 1 || b.rec.acquisitionHours <= 0.25 ? 1 : 0;
      if (aQual !== bQual) return bQual - aQual;
      return b.rec.roiHoursPerHour - a.rec.roiHoursPerHour;
    });
    const poolCap = currentRoadmapPoolCap();
    const seen = new Set<string>();
    const picked: StoredCandidateResult[] = [];
    const primary = roadmapOrder === "roi" ? byRoi : byNet;
    const secondary = roadmapOrder === "roi" ? byNet : byRoi;
    for (const r of [...primary.slice(0, Math.ceil(poolCap * 0.7)), ...secondary.slice(0, Math.ceil(poolCap * 0.5))]) {
      if (seen.has(r.cand.id)) continue;
      seen.add(r.cand.id);
      picked.push(r);
      if (picked.length >= poolCap) break;
    }
    if (picked.length === 0) {
      roadmapDone = true;
      return;
    }
    roadmapPool = picked;
    poolScanIdx = 0;
  };

  const commitRoadmapStep = (): void => {
    if (!stepBest || stepBest.netSaved <= 0.25) {
      roadmapDone = true;
      return;
    }
    const { entry, mods, evalHours, netSaved, newTotal } = stepBest;
    roadmapStepsPicked += 1;
    usedGroups.add(conflictGroup(entry.cand));
    if (entry.cand.id === "astrology-spend-banked") {
      const d = emptySimModifiers();
      entry.cand.applyModifiers(d);
      bankedAstroAppliedDelta = d;
    } else if (entry.cand.id === "astrology-mastery-max") {
      usedGroups.add("astrology-spend-banked");
    } else if (entry.cand.id === "max-skillcape") {
      usedGroups.add("slot:cape");
    }
    accumMods = mods;
    stepReuse = ctx.buildReuseContext ? ctx.buildReuseContext(accumMods) : undefined;
    accumEvalHours = evalHours;
    cumulativeSaved += netSaved;
    currentTotal = newTotal;
    unlockRoadmap.push({
      step: roadmapStepsPicked,
      id: entry.rec.id,
      name: entry.rec.name,
      category: entry.rec.category,
      acquisitionHours: entry.rec.acquisitionHours,
      netTimeSavedHours: netSaved,
      cumulativeSavedHours: cumulativeSaved,
      projectedTotalHours: currentTotal,
      rationale: entry.rec.rationale,
      navTarget: entry.rec.navTarget,
    });
    stepBest = null;
    poolScanIdx = 0;
    if (roadmapStepsPicked >= currentMaxRoadmapSteps()) {
      roadmapDone = true;
    }
  };

  const isDone = (): boolean => defsBuilt && candIdx >= defs.length && roadmapDone;

  const stepBatch = (budgetMs = 12): boolean => {
    const start = nowMs();
    let steps = 0;
    while (true) {
      if (astroIdx < pendingAstrologySlots.length) {
        const item = pendingAstrologySlots[astroIdx]!;
        const t0 = nowMs();
        const patched = ctx.evaluatePatched(item.mods);
        evalTimeMs += nowMs() - t0;
        evalCount += 1;
        const marginal = Math.max(0, ctx.baselineTotalExpectedHours - patched) / item.probeRanks;
        astrologyMap.set(item.key, marginal);
        astroIdx += 1;
        if (astroIdx >= pendingAstrologySlots.length) {
          ASTROLOGY_SLOT_MARGINAL_CACHE.set(ctx, astrologyMap);
        }
        checkAdaptiveTier(pendingAstrologySlots.length - astroIdx + 30);
      } else if (!defsBuilt || candIdx < defs.length) {
        if (!defsBuilt) {
          ensureDefsBuilt();
        }
        if (candIdx < defs.length) {
          if (candIdx >= 6 && checkAdaptiveTier(defs.length - candIdx + 12)) {
            searchStopped = true;
            candIdx = defs.length;
            continue;
          }
          const cand = defs[candIdx]!;
          const t0 = nowMs();
          const rec = evaluateSingleUnlockCandidate(ctx, cand, uptimeScale);
          evalTimeMs += nowMs() - t0;
          evalCount += 1;
          if (rec) storedResults.push({ cand, rec });
          candIdx += 1;
        }
      } else {
        if (!roadmapPrepared) {
          prepareRoadmapPool();
        }
        if (roadmapDone) {
          return true;
        }
        if (checkAdaptiveTier(Math.max(0, currentMaxRoadmapSteps() - roadmapStepsPicked) * roadmapPool.length)) {
          searchStopped = true;
          if (stepBest) commitRoadmapStep();
          roadmapDone = true;
          return true;
        }
        if (poolScanIdx >= roadmapPool.length) {
          commitRoadmapStep();
          if (roadmapDone) return true;
        } else {
          const entry = roadmapPool[poolScanIdx]!;
          poolScanIdx += 1;
          if (!usedGroups.has(conflictGroup(entry.cand))) {
            const delta = emptySimModifiers();
            entry.cand.applyModifiers(delta);
            // If banked Stardust is already applied, negate ALL SimModifiers fields generically and replace with full Astrology.
            let evalDelta = delta;
            let baseForStep = accumMods;
            if (entry.cand.id === "astrology-mastery-max" && bankedAstroAppliedDelta) {
              const invBanked = negateSimModifiers(bankedAstroAppliedDelta);
              baseForStep = mergeSimModifiers(accumMods, invBanked);
              evalDelta = mergeSimModifiers(invBanked, delta);
            }
            const nextMods = mergeSimModifiers(baseForStep, delta);
            const t0 = nowMs();
            const patched = ctx.evaluatePatchedWithReuse
              ? ctx.evaluatePatchedWithReuse(nextMods, stepReuse, evalDelta)
              : ctx.evaluatePatched(nextMods);
            evalTimeMs += nowMs() - t0;
            evalCount += 1;
            const rawSaved =
              Math.max(0, accumEvalHours - patched) * (entry.cand.rawSavingsScale ?? 1) +
              (entry.cand.rawSavingsAddonHours ?? 0) * (entry.cand.rawSavingsScale ?? 1);
            const acqScaled = entry.cand.acquisitionHours * uptimeScale;
            const penaltyScaled = entry.cand.earlyPenaltyHours * uptimeScale;
            let gross = Math.min(rawSaved, Math.max(0, currentTotal - acqScaled));
            if (entry.cand.scaleByRemainingFraction && currentTotal > 0) {
              const postFrac = Math.max(0.05, 1 - Math.min(0.92, acqScaled / Math.max(1, currentTotal)));
              gross = Math.min(gross, rawSaved * postFrac);
            }
            const netSaved = Math.max(0, gross - penaltyScaled);
            if (netSaved > 0.25) {
              // Payback-first (Smith's rule) prioritizes ROI among candidates saving >= 1h net (or instant <= 15m wins).
              const qualifiesSmith = netSaved >= 1 || acqScaled <= 0.25;
              const score =
                roadmapOrder === "roi"
                  ? qualifiesSmith
                    ? 1_000_000 + netSaved / Math.max(0.02, acqScaled)
                    : netSaved
                  : netSaved;
              if (
                roadmapOrder === "netTimeSaved" &&
                roadmapStepsPicked === 0 &&
                entry.rec.acquisitionHours <= 0.15 &&
                entry.rec.roiHoursPerHour >= 50
              ) {
                stepBest = {
                  entry,
                  mods: nextMods,
                  evalHours: patched,
                  netSaved,
                  score: Number.POSITIVE_INFINITY,
                  newTotal: Math.max(0, currentTotal - netSaved),
                };
                commitRoadmapStep();
              } else if (!stepBest || score > stepBest.score) {
                stepBest = {
                  entry,
                  mods: nextMods,
                  evalHours: patched,
                  netSaved,
                  score,
                  newTotal: Math.max(0, currentTotal - netSaved),
                };
              }
            }
          }
          if (poolScanIdx >= roadmapPool.length && !roadmapDone) {
            commitRoadmapStep();
            if (roadmapDone) return true;
          }
        }
      }
      steps += 1;
      if (steps >= 1 && nowMs() - start >= budgetMs) {
        return isDone();
      }
    }
  };

  const snapshot = (): UnlockRecommendationResult => finalizeUnlockRecommendations(
    ctx,
    storedResults.map(({ rec }) => ({ ...rec })),
    unlockRoadmap.map((step) => ({ ...step })),
    activeTier,
  );

  return {
    stepBatch,
    isDone,
    get searchStopped() { return searchStopped; },
    snapshot,
    finalize: () => {
      while (!isDone()) {
        stepBatch(Number.POSITIVE_INFINITY);
      }
      return snapshot();
    },
  };
}

export function computeUnlockRecommendations(ctx: UnlockPlannerContext): UnlockRecommendationResult {
  const evaluator = createUnlockRecommendationEvaluator(ctx);
  evaluator.stepBatch(Number.POSITIVE_INFINITY);
  return evaluator.finalize();
}
