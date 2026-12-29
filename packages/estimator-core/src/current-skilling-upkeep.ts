import { emptySimModifiers } from "./mastery-sim.ts";
import type { SimModifiers } from "./mastery-sim.ts";
import { BASE_PRESERVATION_CAP_PCT } from "./rates.ts";
import { thievingEconomyCycle, thievingEconomyIntervalMs } from "./skilling-economy-rates.ts";
import { addQuantities, type CurrentMethod, type Quantities } from "./current-method-model.ts";
import type { CompletionSnapshot, SkillSnapshot } from "./types.ts";

const THIEVING_ID = "melvorD:Thieving";
const AGILITY_ID = "melvorD:Agility";
const FARMING_ID = "melvorD:Farming";

interface SkillingPotionRule {
  /** Pinned v1.3.1 PotionItem `consumesOn` event type. */
  event: string;
  actionIds?: readonly string[];
  categories?: readonly string[];
  realms?: readonly string[];
  /** Events that are not one-per-method-batch and whose trigger state is not in the snapshot. */
  conditionalEvent?: boolean;
}

/**
 * Pinned Melvor Idle v1.3.1 Base Game `PotionItem.consumesOn` rules for skilling skills.
 * The snapshot does not carry `consumesOn` itself, so this table is the verified source of truth.
 */
const SKILLING_POTION_RULES: Readonly<Record<string, SkillingPotionRule>> = {
  "melvorD:Woodcutting": {
    event: "WoodcuttingAction",
    realms: ["melvorD:Melvor"],
  },
  "melvorD:Fishing": { event: "FishingAction" },
  "melvorD:Firemaking": {
    event: "BonfireLit",
    realms: ["melvorD:Melvor"],
    conditionalEvent: true,
  },
  "melvorD:Cooking": { event: "CookingAction" },
  "melvorD:Mining": {
    event: "MiningAction",
    categories: ["melvorD:Essence", "melvorD:Ore"],
  },
  "melvorD:Smithing": {
    event: "SmithingAction",
    actionIds: ["melvorD:Silver_Bar"],
  },
  "melvorD:Thieving": { event: "ThievingAction" },
  "melvorD:Farming": { event: "FarmingHarvestAction" },
  "melvorD:Fletching": { event: "FletchingAction" },
  "melvorD:Crafting": { event: "CraftingAction" },
  "melvorD:Runecrafting": {
    event: "RunecraftingAction",
    categories: ["melvorF:StandardRunes", "melvorF:CombinationRunes"],
  },
  "melvorD:Herblore": { event: "HerbloreAction" },
  "melvorD:Agility": { event: "AgilityAction" },
  "melvorD:Summoning": { event: "SummoningAction" },
  "melvorD:Astrology": { event: "AstrologyAction" },
};

interface PotionTierInfo {
  targetSkillId?: string;
  charges: number;
}

interface TriggerCount {
  known: boolean;
  count: number;
}

function potionTierInfo(snapshot: CompletionSnapshot, itemId: string): PotionTierInfo | undefined {
  for (const entry of snapshot.potionCatalog ?? []) {
    for (const tier of entry.tiers) {
      if (tier.itemId !== itemId) continue;
      return {
        ...(entry.targetSkillId ? { targetSkillId: entry.targetSkillId } : {}),
        charges: Math.max(1, tier.charges),
      };
    }
  }
  return undefined;
}

function methodSkillIds(snapshot: CompletionSnapshot, method: CurrentMethod): string[] {
  if (method.sourceKind !== "skill" || !(method.hours > 0)) return [];
  const ids = new Set<string>();
  if (method.sourceId && snapshot.skills[method.sourceId] && !snapshot.skills[method.sourceId]!.isCombat) {
    ids.add(method.sourceId);
  }
  for (const id of method.leadSkillIds) {
    if (snapshot.skills[id] && !snapshot.skills[id]!.isCombat) ids.add(id);
  }
  return [...ids];
}

function methodActionIds(snapshot: CompletionSnapshot, method: CurrentMethod, skillId: string): string[] {
  const ids = new Set<string>();
  for (const roll of method.skillPetRolls ?? []) {
    if (roll.skillId === skillId && roll.actionId) ids.add(roll.actionId);
  }
  if (ids.size === 0) {
    for (const action of snapshot.skills[skillId]?.masteryActions ?? []) {
      if (method.id.includes(action.id)) ids.add(action.id);
    }
  }
  return [...ids];
}

function triggerCountForMethod(
  snapshot: CompletionSnapshot,
  method: CurrentMethod,
  skill: SkillSnapshot,
  mods: SimModifiers
): TriggerCount {
  if (skill.id === THIEVING_ID) {
    const actionId = methodActionIds(snapshot, method, skill.id)[0];
    const action = actionId
      ? snapshot.skills[skill.id]?.masteryActions.find((candidate) => candidate.id === actionId)
      : undefined;
    if (!action) return { known: false, count: 1 };
    const intervalMs = thievingEconomyIntervalMs(skill, action, mods);
    const cycle = thievingEconomyCycle(snapshot, skill, action, mods, skill.level, intervalMs, false);
    const successRate = Math.max(0.0001, Math.min(1, cycle.successRate));
    return { known: true, count: 1 / successRate };
  }
  if (skill.id === AGILITY_ID || skill.id === FARMING_ID) {
    const rolls =
      method.skillPetRolls
        ?.filter((roll) => roll.skillId === skill.id)
        .reduce((sum, roll) => sum + roll.rolls, 0) ?? 0;
    return rolls > 0 ? { known: true, count: rolls } : { known: false, count: 1 };
  }
  return { known: true, count: 1 };
}

function matcherResult(
  snapshot: CompletionSnapshot,
  method: CurrentMethod,
  skillId: string,
  rule: SkillingPotionRule
): "match" | "no-match" | "unknown" {
  if (rule.conditionalEvent) return "unknown";
  // The snapshot only models the Base Game Melvor realm (`melvorD` / `melvorF`),
  // so `realms: ["melvorD:Melvor"]` is satisfied by every candidate here.
  if (rule.realms && !rule.realms.includes("melvorD:Melvor")) return "unknown";
  if (!rule.actionIds && !rule.categories) return "match";
  const actionIds = methodActionIds(snapshot, method, skillId);
  if (actionIds.length === 0) return "unknown";
  if (rule.actionIds) {
    return actionIds.some((id) => rule.actionIds!.includes(id)) ? "match" : "no-match";
  }
  let matched = false;
  for (const actionId of actionIds) {
    const action = snapshot.skills[skillId]?.masteryActions.find(
      (candidate) => candidate.id === actionId
    );
    if (!action?.category) return "unknown";
    if (rule.categories!.includes(action.category)) matched = true;
  }
  return matched ? "match" : "no-match";
}

/**
 * Per-batch extra inputs for the save's active skilling potion(s).
 * Known recurring usage becomes a fractional potion-item input. Unknown trigger data or
 * an unknown potion definition becomes positive `unresolved:potion` charge demand.
 */
export function currentSkillingPotionInputs(
  snapshot: CompletionSnapshot,
  method: CurrentMethod,
  mods: SimModifiers = emptySimModifiers()
): Quantities {
  const extra: Record<string, number> = {};
  for (const skillId of methodSkillIds(snapshot, method)) {
    const active = snapshot.activePotions?.[skillId];
    if (!active || !(active.charges > 0)) continue;
    const skill = snapshot.skills[skillId];
    if (!skill) continue;
    const rule = SKILLING_POTION_RULES[skillId];
    const tier = potionTierInfo(snapshot, active.itemId);
    const triggers = triggerCountForMethod(snapshot, method, skill, mods);
    const preservationPct =
      (snapshot.globalModifiers.potionPreservationPct ?? 0) +
      (mods.potionPreservationPct ?? 0);
    const preservation =
      Math.max(0, Math.min(BASE_PRESERVATION_CAP_PCT, preservationPct)) / 100;
    const expectedCharges = triggers.count * (1 - preservation);
    const unresolved = () => {
      if (expectedCharges > 0) addQuantities(extra, { "unresolved:potion": expectedCharges }, 1);
    };
    if (!rule || !tier || (tier.targetSkillId && tier.targetSkillId !== skillId) || !triggers.known) {
      unresolved();
      continue;
    }
    const match = matcherResult(snapshot, method, skillId, rule);
    if (match === "no-match") continue;
    if (match === "unknown") {
      unresolved();
      continue;
    }
    const flatCharges =
      (snapshot.globalModifiers.flatPotionCharges ?? 0) +
      (mods.flatPotionCharges ?? 0);
    const chargesPerPotion = Math.max(1, tier.charges + flatCharges);
    const potionItems = expectedCharges / chargesPerPotion;
    if (potionItems > 0) addQuantities(extra, { [active.itemId]: potionItems }, 1);
  }
  return extra;
}

/**
 * Returns a copy of `method` with recurring active-skilling-potion replacement inputs merged.
 * Call once before indexing/generating a candidate; non-skilling methods and methods without
 * an active potion are returned unchanged.
 */
export function withCurrentSkillingPotionUpkeep(
  snapshot: CompletionSnapshot,
  method: CurrentMethod,
  mods: SimModifiers = emptySimModifiers()
): CurrentMethod {
  const extra = currentSkillingPotionInputs(snapshot, method, mods);
  if (Object.keys(extra).length === 0) return method;
  const inputs: Record<string, number> = {};
  for (const id in method.inputs) addQuantities(inputs, { [id]: method.inputs[id]! }, 1);
  for (const id in extra) addQuantities(inputs, { [id]: extra[id]! }, 1);
  return { ...method, inputs };
}
