import { foodHealingById } from "./current-combat-methods.ts";
import { FISHERMAN_MAX_HIT, thievingFailureProfile } from "./current-gp-activities.ts";
import { fishingActionBatch } from "./current-skill-methods.ts";
import { emptySimModifiers } from "./mastery-sim.ts";
import {
  TICK_INTERVAL_MS,
  evaluateThievingCycleSeconds,
  fishingActionChances,
  fishingAreaAccessible,
  fishingAreaForAction,
  fishingNetEquipped,
  modifyInterval,
  trenchNetFishChance,
  xpForLevel,
} from "./rates.ts";
import type { CompletionSnapshot } from "./types.ts";

export const CAVE_FISH_ITEM_ID = "melvorD:Raw_Cave_Fish";
const FISHING = "melvorD:Fishing";
const THIEVING = "melvorD:Thieving";
const FISHING_NET_ID = "melvorAoD:Fishing_Net";
const FISHERMAN_CAVE_FISH_PER_SUCCESS = 23 / 508;
const FISHERMAN_THIEVING_XP_PER_SUCCESS = 46;
const TARGET_FISHING_LEVEL = 75;

export interface CaveFishDiscoveryRoute {
  id: "net" | "fisherman";
  label: string;
  /** Expected active seconds to the first accepted Raw Cave Fish (mean only). */
  expectedSeconds: number;
  perAttemptSuccess: number;
  /** Dynamic safe attempt cap derived from `floor(budgetedFoodQty / worstCaseFoodPerFail)`. */
  attemptCap?: number;
  /** Worst-case whole servings consumed on an unavoided failed pickpocket. */
  worstCaseFoodPerFail?: number;
  /** Food item funding the safe attempt cap. */
  foodItemId?: string;
  /** Human-readable name of `foodItemId`. */
  foodItemName?: string;
  /** Whether `foodItemId` came from equipped slots or remaining bank stock. */
  foodSource?: "equipped" | "bank";
  /** Whole servings reserved by the cap (`attemptCap * worstCaseFoodPerFail`). */
  budgetedFoodQty?: number;
  /** Expected seconds for level-75 Fishing training (if below 75) plus direct Cave Fish catch. */
  fallbackExpectedSeconds?: number;
  /** Probability of exhausting `attemptCap` without discovering Cave Fish. */
  fallbackProbability?: number;
  /** Fishing XP earned along the fallback path when Fishing starts below 75. */
  fallbackFishingXp?: number;
  /** Expected Thieving XP earned during Fisherman attempts before discovery or cap. */
  expectedThievingXp?: number;
  conditions: string[];
}

export interface CaveFishDiscoveryOptions {
  /** Override banked food quantities when projecting after earlier ledger steps. */
  availableStock?: Readonly<Record<string, number>>;
  /** Override equipped food quantities (defaults to `snapshot.combat.equippedFood`). */
  equippedFood?: ReadonlyArray<{ itemId: string; quantity: number }>;
  /** Override budgeted food count directly when callers restrict spending to a sub-budget. */
  foodBudgetOverride?: { itemId: string; quantity: number; source: "equipped" | "bank" };
  /** Skip Fisherman pre-training XP overlap when the caller has already trained Fishing to 75+. */
  fishingAlreadyAt75?: boolean;
}

export interface CaveFishDiscovery {
  routes: CaveFishDiscoveryRoute[];
  blockers: string[];
}

function synergyAffectsSkill(snapshot: CompletionSnapshot, skillId: string): boolean {
  const key = snapshot.activeSummoningSynergyKey;
  if (!key) return false;
  const synergy = snapshot.synergyCatalog?.find((entry) => entry.key === key);
  if (!synergy) return true;
  return synergy.skillIds.includes(skillId) ||
    synergy.modifiers.some((mod) => mod.skillId === skillId || (!mod.skillId && synergy.skillIds.length === 0));
}

function fishingNetOwned(snapshot: CompletionSnapshot): boolean {
  return Boolean(
    snapshot.expansion?.acquiredItemIds.includes(FISHING_NET_ID) ||
    (snapshot.items[FISHING_NET_ID]?.bankQty ?? 0) > 0 ||
    snapshot.items[FISHING_NET_ID]?.equipped
  );
}

function meanFishingSeconds(
  snapshot: CompletionSnapshot,
  fishingInterval: { minMs: number; maxMs: number; modifierPct: number; flatMs: number },
): number {
  const halve = snapshot.globalModifiers.halveSkillInterval;
  const minTicks = modifyInterval(fishingInterval.minMs, fishingInterval.modifierPct, fishingInterval.flatMs, halve) / TICK_INTERVAL_MS;
  const maxTicks = modifyInterval(fishingInterval.maxMs, fishingInterval.modifierPct, fishingInterval.flatMs, halve) / TICK_INTERVAL_MS;
  return ((minTicks + maxTicks) * TICK_INTERVAL_MS) / 2000;
}

/** Price the native 10% side roll after the primary reward, not expected primary fish output. */
function netRoute(snapshot: CompletionSnapshot): CaveFishDiscoveryRoute | string {
  if (!fishingNetEquipped(snapshot)) {
    return fishingNetOwned(snapshot)
      ? "Fishing Net + Blowfish: Fishing Net is in your bank or another set, not equipped in the active set; equip it to price this setup."
      : "Fishing Net + Blowfish: equip a Fishing Net; acquisition is not priced.";
  }
  const fishing = snapshot.skills[FISHING];
  const blowfish = fishing?.masteryActions.find(({ id }) => id === "melvorD:Raw_Blowfish");
  if (!fishing?.unlocked || !blowfish || blowfish.levelReq > fishing.level) {
    return "Fishing Net + Blowfish: Blowfish fishing must be unlocked.";
  }
  const area = fishingAreaForAction(snapshot, blowfish);
  const chance = area?.fishIds.includes(CAVE_FISH_ITEM_ID) && fishingAreaAccessible(snapshot, area)
    ? trenchNetFishChance(snapshot, area) : 0;
  if (!chance || !blowfish.fishingInterval) {
    return "Fishing Net + Blowfish: Trench access, side catch or cast timing is unverified.";
  }
  if (snapshot.activePotions?.[FISHING]?.charges || synergyAffectsSkill(snapshot, FISHING)) {
    return "Fishing Net + Blowfish: potion or synergy effects are outside the verified setup.";
  }
  const meanSeconds = meanFishingSeconds(snapshot, blowfish.fishingInterval);
  const bank = (snapshot.bankFreeSlotsLowerBound ?? 0) < 2
    ? "The import does not establish two free slots. Make room before casting, including for the primary reward."
    : "Keep room for both the primary reward and the Cave Fish; the primary reward is deposited first.";
  return {
    id: "net",
    label: "Fishing Net + Blowfish",
    expectedSeconds: meanSeconds / chance,
    perAttemptSuccess: chance,
    conditions: [bank],
  };
}

interface FishingFallback {
  expectedSeconds: number;
  fishingXp: number;
  label: string;
}

/**
 * Fixed-rate fallback to reach Fishing 75 (when below 75) and catch Raw Cave Fish directly.
 * Uses verified catch/junk/special probabilities and exact tick-floored Fishing intervals.
 */
function estimateFishingFallback(
  snapshot: CompletionSnapshot,
  fishingAlreadyAt75: boolean,
): FishingFallback | string {
  const fishing = snapshot.skills[FISHING];
  const caveFish = fishing?.masteryActions.find(({ id }) => id === CAVE_FISH_ITEM_ID);
  if (!fishing?.unlocked || !caveFish || !caveFish.fishingInterval) {
    return "Fishing fallback to Raw Cave Fish is unavailable because Fishing or Cave Fish timing is missing.";
  }
  const area = fishingAreaForAction(snapshot, caveFish);
  if (!area || !fishingAreaAccessible(snapshot, area)) {
    return "Fishing fallback to Raw Cave Fish requires verified Trench of Despair access.";
  }
  if (snapshot.activePotions?.[FISHING]?.charges || synergyAffectsSkill(snapshot, FISHING)) {
    return "Fishing fallback is unavailable because active Fishing potions or synergies are outside the verified setup.";
  }
  const caveChances = fishingActionChances(snapshot, fishing, caveFish, area);
  if (!caveChances || !(caveChances.fish > 0)) {
    return "Fishing fallback could not verify a positive Raw Cave Fish catch chance.";
  }
  const directSeconds = meanFishingSeconds(snapshot, caveFish.fishingInterval) / caveChances.fish;
  const effectiveLevel = fishingAlreadyAt75 ? Math.max(TARGET_FISHING_LEVEL, fishing.level) : fishing.level;
  if (effectiveLevel >= TARGET_FISHING_LEVEL) {
    return {
      expectedSeconds: directSeconds,
      fishingXp: 0,
      label: `direct ${caveFish.name}`,
    };
  }
  // Strictly exceed the level-75 threshold (bank-and-progression.md).
  const xpGap = Math.max(0, xpForLevel(TARGET_FISHING_LEVEL) - fishing.xp);
  let best: FishingFallback | undefined;
  for (const act of fishing.masteryActions) {
    if (act.id === CAVE_FISH_ITEM_ID || act.levelReq > fishing.level || !act.fishingInterval) continue;
    const batch = fishingActionBatch(snapshot, fishing, act, emptySimModifiers());
    const xpPerCast = batch?.xp[FISHING] ?? 0;
    if (!(xpPerCast > 0) || !Number.isFinite(xpPerCast)) continue;
    const casts = Math.floor(xpGap / xpPerCast) + 1;
    const meanCastSec = meanFishingSeconds(snapshot, act.fishingInterval);
    const totalSeconds = casts * meanCastSec + directSeconds;
    if (!best || totalSeconds < best.expectedSeconds) {
      best = {
        expectedSeconds: totalSeconds,
        fishingXp: casts * xpPerCast,
        label: `${casts.toLocaleString("en-US")} casts of ${act.name} then ${caveFish.name}`,
      };
    }
  }
  return best ?? "Fishing fallback has no verified unlocked fish to train to level 75.";
}

interface SafeFoodSelection {
  itemId: string;
  itemName: string;
  source: "equipped" | "bank";
  availableQty: number;
  worstCaseFoodPerFail: number;
  attemptCap: number;
}

function selectSafeFoodBudget(
  snapshot: CompletionSnapshot,
  autoEatThresholdHp: number,
  autoEatTargetHp: number,
  maxHitAfterDr: number,
  options: CaveFishDiscoveryOptions,
): SafeFoodSelection | string {
  const heals = foodHealingById(snapshot);
  if (heals.size === 0) {
    return "Fisherman: no Cooking food healing data is available to derive a safe attempt cap.";
  }
  const foodMult = Math.max(0.5, 1 + (snapshot.combat.passiveModifiers?.foodHealingValuePct ?? 0) / 100);
  const effPct = snapshot.combat.autoEatEfficiencyPct > 0 ? Math.max(10, snapshot.combat.autoEatEfficiencyPct) : 0;
  if (!(effPct > 0)) {
    return "Fisherman: Auto Eat efficiency is required to derive a safe food budget.";
  }
  const minPostHitHp = Math.floor(autoEatThresholdHp) + 1 - maxHitAfterDr;
  const candidates: Array<{ itemId: string; quantity: number; source: "equipped" | "bank" }> = [];
  if (options.foodBudgetOverride) {
    candidates.push(options.foodBudgetOverride);
  } else {
    for (const slot of options.equippedFood ?? snapshot.combat.equippedFood ?? []) {
      if (slot.quantity > 0) candidates.push({ ...slot, source: "equipped" });
    }
    const stock = options.availableStock;
    for (const item of Object.values(snapshot.items)) {
      if (!heals.has(item.id)) continue;
      const qty = stock ? (stock[item.id] ?? 0) : item.bankQty;
      if (qty > 0 && !candidates.some((entry) => entry.itemId === item.id)) {
        candidates.push({ itemId: item.id, quantity: qty, source: "bank" });
      }
    }
  }
  let best: SafeFoodSelection | undefined;
  for (const candidate of candidates) {
    const rawHeal = heals.get(candidate.itemId);
    if (!rawHeal || !(rawHeal > 0)) continue;
    const effectiveHeal = Math.max(1, Math.floor((rawHeal * foodMult * effPct) / 100));
    const worstCaseFoodPerFail = Math.max(1, Math.ceil((autoEatTargetHp - minPostHitHp) / effectiveHeal));
    const attemptCap = Math.floor(candidate.quantity / worstCaseFoodPerFail);
    if (attemptCap < 1) continue;
    const selection: SafeFoodSelection = {
      itemId: candidate.itemId,
      itemName: snapshot.items[candidate.itemId]?.name ?? candidate.itemId,
      source: candidate.source,
      availableQty: Math.floor(candidate.quantity),
      worstCaseFoodPerFail,
      attemptCap,
    };
    if (!best ||
        (best.source !== "equipped" && selection.source === "equipped") ||
        (best.source === selection.source && (
          selection.attemptCap > best.attemptCap ||
          (selection.attemptCap === best.attemptCap && selection.worstCaseFoodPerFail < best.worstCaseFoodPerFail)
        ))) {
      best = selection;
    }
  }
  return best ?? "Fisherman: insufficient safe healing food to fund even one guaranteed non-lethal attempt.";
}

/** Price ordinary Fisherman common loot, unavoided stun wait, and a dynamic food-bounded fallback. */
function fishermanRoute(
  snapshot: CompletionSnapshot,
  options: CaveFishDiscoveryOptions,
): CaveFishDiscoveryRoute | string {
  const thieving = snapshot.skills[THIEVING];
  const fisherman = thieving?.masteryActions.find(({ id }) => id === "melvorF:FISHERMAN");
  if (!thieving?.unlocked || !fisherman || fisherman.levelReq > thieving.level) {
    return "Fisherman: requires level 54 Thieving and access to the target.";
  }
  if (snapshot.activePotions?.[THIEVING]?.charges || synergyAffectsSkill(snapshot, THIEVING)) {
    return "Fisherman: potion or synergy effects are outside the verified ordinary-loot setup.";
  }
  if (fisherman.perception !== 400 || !fisherman.currentIntervalMs) {
    return "Fisherman: target perception or attempt timing is unverified.";
  }
  const { thievingStealth, thievingStunIntervalPct, thievingStunAvoidancePct } = snapshot.globalModifiers;
  const stunIntervalMs = modifyInterval(thieving.baseStunIntervalMs ?? 3000, thievingStunIntervalPct, 0);
  const { successRate, expectedSecondsPerSuccess } = evaluateThievingCycleSeconds({
    actionIntervalMs: fisherman.currentIntervalMs,
    stunIntervalMs,
    stealth: thieving.level + fisherman.masteryLevel + (fisherman.masteryLevel >= 99 ? 75 : 0) + thievingStealth,
    npcPerception: fisherman.perception,
    stunAvoidancePct: thievingStunAvoidancePct,
  });
  const risk = thievingFailureProfile(snapshot, FISHERMAN_MAX_HIT, successRate, emptySimModifiers());
  const needsFood = risk.expectedDamagePerSuccess > 0;
  if (risk.lethal || !risk.idleSafe || (needsFood && !(snapshot.combat.autoEatEfficiencyPct > 0))) {
    return "Fisherman: the current setup does not have verified safe Auto Eat for failures.";
  }
  const p = successRate * FISHERMAN_CAVE_FISH_PER_SUCCESS;
  const r = 1 - p;
  const qFail = (1 - successRate) * (1 - Math.max(0, Math.min(1, (thievingStunAvoidancePct ?? 0) / 100)));
  const meanStepSec = expectedSecondsPerSuccess * successRate;
  const conditions = ["Enable Continue Thieving on Stun and leave a bank slot available before every pickpocket."];

  if (!needsFood) {
    const expectedAttempts = 1 / p;
    return {
      id: "fisherman",
      label: "Pickpocket Fisherman",
      expectedSeconds: meanStepSec * expectedAttempts,
      perAttemptSuccess: p,
      expectedThievingXp: expectedAttempts * successRate * FISHERMAN_THIEVING_XP_PER_SUCCESS,
      conditions,
    };
  }

  const limitPct = snapshot.combat.autoEatHPLimitPct;
  if (!(typeof limitPct === "number" && limitPct > 0)) {
    return "Fisherman: Auto Eat target HP limit is unavailable to derive a safe food budget.";
  }
  const autoEatTargetHp = ((snapshot.combat.maxHitpoints ?? 100) * Math.min(100, limitPct)) / 100;
  const food = selectSafeFoodBudget(snapshot, risk.autoEatThresholdHp, autoEatTargetHp, risk.maxHitAfterDr, options);
  if (typeof food === "string") return food;

  const cap = food.attemptCap;
  const budgetedFoodQty = cap * food.worstCaseFoodPerFail;
  const tailProb = Math.pow(r, cap);
  const sumWeights = (1 - tailProb) / p;
  const finalStunGapSec = tailProb > 0 ? Math.pow(r, cap - 1) * qFail * (TICK_INTERVAL_MS / 1000) : 0;
  const fallback = tailProb > 0
    ? estimateFishingFallback(snapshot, Boolean(options.fishingAlreadyAt75))
    : undefined;
  if (typeof fallback === "string") {
    return `Fisherman: safe cap of ${cap} attempts leaves ${(tailProb * 100).toFixed(4)}% miss probability, and ${fallback}`;
  }

  const expectedSeconds =
    sumWeights * meanStepSec +
    finalStunGapSec +
    (fallback ? tailProb * fallback.expectedSeconds : 0);
  const expectedThievingXp = sumWeights * successRate * FISHERMAN_THIEVING_XP_PER_SUCCESS;
  conditions.push(
    `Start above the Auto Eat threshold with ${budgetedFoodQty.toLocaleString("en-US")} × ${food.itemName} (${food.source}; up to ${food.worstCaseFoodPerFail} per unavoided failure).`
  );
  if (fallback) {
    conditions.push(
      `If still missing after ${cap.toLocaleString("en-US")} pickpockets, switch to ${fallback.label} (fixed-rate fallback, excludes bank/food-switch time).`
    );
  }
  return {
    id: "fisherman",
    label: "Pickpocket Fisherman",
    expectedSeconds,
    perAttemptSuccess: p,
    attemptCap: cap,
    worstCaseFoodPerFail: food.worstCaseFoodPerFail,
    foodItemId: food.itemId,
    foodItemName: food.itemName,
    foodSource: food.source,
    budgetedFoodQty,
    ...(fallback ? {
      fallbackExpectedSeconds: fallback.expectedSeconds,
      fallbackProbability: tailProb,
      fallbackFishingXp: fallback.fishingXp,
    } : {}),
    expectedThievingXp,
    conditions,
  };
}

/**
 * Mean-only first-discovery routes at fixed imported rates, conditional on keeping bank room
 * and maintaining the setup. Fisherman caps attempts dynamically from the save's safe food budget.
 * Evidence: .agents/references/cave-fish-discovery-controls.md and fisherman-discovery.md.
 */
export function estimateCaveFishDiscovery(
  snapshot: CompletionSnapshot,
  options: CaveFishDiscoveryOptions = {},
): CaveFishDiscovery | undefined {
  const fish = snapshot.items[CAVE_FISH_ITEM_ID];
  if (!fish || fish.discovered || !snapshot.isSupportedMode ||
    (snapshot.gamemodeId !== "melvorD:Standard" && snapshot.gamemodeId !== "melvorF:Hardcore")) return undefined;

  const routes: CaveFishDiscoveryRoute[] = [];
  const blockers: string[] = [];
  for (const result of [netRoute(snapshot), fishermanRoute(snapshot, options)]) {
    if (typeof result === "string") blockers.push(result);
    else routes.push(result);
  }
  routes.sort((a, b) => a.expectedSeconds - b.expectedSeconds);
  return { routes, blockers };
}
