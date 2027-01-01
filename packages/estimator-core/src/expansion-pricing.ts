import { xpForLevel } from "./rates.ts";
import type { ModEffectSpec } from "./types.ts";

/** Exact v1.3.1 consumable preservation clamp read from `Player.prototype.getConsumablePreservationChance`. */
export const MAX_CONSUMABLE_PRESERVATION_PCT = 80;

/** Exact v1.3.1 Ancient Relics Smithing drop IDs (`ancientRelicSets.get('melvorD:Melvor').relicDrops`). */
export const SMITHING_MELVOR_RELIC_IDS = [
  "melvorAoD:SmithingRelic1",
  "melvorAoD:SmithingRelic2",
  "melvorAoD:SmithingRelic3",
  "melvorAoD:SmithingRelic4",
  "melvorAoD:SmithingRelic5",
] as const;

/** Game modes with `allowAncientRelicDrops === true` in Melvor Idle v1.3.1. */
export const ANCIENT_RELIC_GAMEMODES = new Set<string>([
  "melvorAoD:AncientRelics",
  "melvorAoD:HardcoreAncientRelicsSpeedrun",
  "melvorAoD:HCCOARSpeedrun",
]);

export interface ExpansionItemUpgradeSpec {
  fromItemId: string;
  toItemId: string;
  upgradedQuantity: number;
  itemCosts: Array<{ itemId: string; quantity: number }>;
  currencyCosts: Array<{ id: string; quantity: number }>;
}

export interface ExpansionConsumableSpec {
  id: string;
  name?: string;
  sellsForGp?: number;
  consumesOn?: string[];
  modifiers: ModEffectSpec[];
  upgradeRecipe?: ExpansionItemUpgradeSpec;
}

export interface ConsumableUpkeepEstimate {
  itemId: string;
  actionEventType: string;
  chargesPerAction: number;
  preservationPct: number;
  modifiers: ModEffectSpec[];
  upgradeRecipe?: ExpansionItemUpgradeSpec;
  /** Expected artefact rolls of the bottleneck ingredient size per crafted item, when sourced by Archaeology. */
  expectedArtefactsPerUnit?: number;
  bottleneckSiteId?: string;
  bottleneckSize?: string;
  /** False until runtime depletion and preservation order are confirmed on a zero-mod test account. */
  runtimeVerified: false;
  notes: string[];
}

export interface DigSiteArtefactTable {
  totalWeight?: number;
  drops: Array<{ itemId: string; weight: number; minQty?: number; maxQty?: number }>;
}

export interface DigSiteSpec {
  id: string;
  name?: string;
  level?: number;
  poiId?: string;
  baseXp?: number;
  artefacts: Record<string, DigSiteArtefactTable>;
  mapCreationCost?: { gp?: number; currencies?: Array<{ id: string; quantity: number }>; items: Array<{ itemId: string; quantity: number }> };
  mapUpgradeCost?: Array<{ gp?: number; currencies?: Array<{ id: string; quantity: number }>; items: Array<{ itemId: string; quantity: number }> }>;
}

export interface ArtefactDropExpectation {
  digSiteId: string;
  size: string;
  itemId: string;
  probabilityPerSizeRoll: number;
  expectedRollsPerDrop: number;
  baseDigXp: number;
  artefactXp: number;
  mapPaperCost: number;
  runtimeVerified: false;
}

/** Exact v1.3.1 `Archaeology.prototype.getBaseSkillXPForDigSite` when a charged map is selected. */
export function archaeologyBaseXpForDigSite(level: number): number {
  return Math.max(1, 0.12 * level);
}

/** Exact v1.3.1 `Archaeology.prototype.getArtefactSkillXPForDigSite`. */
export function archaeologyArtefactXpForDigSite(level: number): number {
  return archaeologyBaseXpForDigSite(level) * 50;
}

/** Exact conditional probability and expected rolls within one artefact size table. */
export function estimateDigSiteArtefactExpectation(
  site: DigSiteSpec,
  size: "tiny" | "small" | "medium" | "large",
  itemId: string,
): ArtefactDropExpectation | undefined {
  const table = site.artefacts[size];
  const drop = table?.drops.find((entry) => entry.itemId === itemId);
  const totalWeight = table?.totalWeight ?? table?.drops.reduce((sum, entry) => sum + entry.weight, 0) ?? 0;
  if (!drop || !(drop.weight > 0) || !(totalWeight > 0)) return undefined;
  const level = site.level ?? 1;
  const probability = drop.weight / totalWeight;
  const mapPaperCost = site.mapCreationCost?.items
    .filter((entry) => entry.itemId === "melvorAoD:Paper")
    .reduce((sum, entry) => sum + entry.quantity, 0) ?? 0;
  return {
    digSiteId: site.id,
    size,
    itemId,
    probabilityPerSizeRoll: probability,
    expectedRollsPerDrop: 1 / probability,
    baseDigXp: archaeologyBaseXpForDigSite(level),
    artefactXp: archaeologyArtefactXpForDigSite(level),
    mapPaperCost,
    runtimeVerified: false,
  };
}

/**
 * Price per-action consumable depletion using captured `consumesOn` matchers, clamped
 * `consumablePreservationChance` (0..80%), and Archaeology artefact sourcing bottlenecks.
 */
export function estimateConsumableUpkeep(
  consumable: ExpansionConsumableSpec,
  actionEventType: string,
  consumablePreservationPct: number,
  digsites: readonly DigSiteSpec[] = [],
): ConsumableUpkeepEstimate | undefined {
  if (!consumable.consumesOn?.includes(actionEventType)) return undefined;
  const preservationPct = Math.max(0, Math.min(MAX_CONSUMABLE_PRESERVATION_PCT, consumablePreservationPct));
  const chargesPerAction = 1 - preservationPct / 100;
  const notes: string[] = [
    `Triggered by ${actionEventType}; consumes ${chargesPerAction.toFixed(4)} charges/action at ${preservationPct}% preservation (capped at ${MAX_CONSUMABLE_PRESERVATION_PCT}%).`,
    "Runtime depletion and preservation order require zero-mod slot #8 verification.",
  ];
  let expectedArtefactsPerUnit: number | undefined;
  let bottleneckSiteId: string | undefined;
  let bottleneckSize: string | undefined;
  if (consumable.upgradeRecipe && consumable.upgradeRecipe.upgradedQuantity > 0 && digsites.length > 0) {
    for (const site of digsites) {
      for (const size of ["tiny", "small", "medium", "large"] as const) {
        const table = site.artefacts[size];
        const total = table?.totalWeight ?? 0;
        if (!(total > 0) || !table) continue;
        let maxNeeded = 0;
        let coversAll = true;
        for (const cost of consumable.upgradeRecipe.itemCosts) {
          const drop = table.drops.find((entry) => entry.itemId === cost.itemId);
          if (!drop || !(drop.weight > 0)) {
            coversAll = false;
            break;
          }
          maxNeeded = Math.max(maxNeeded, (cost.quantity / consumable.upgradeRecipe.upgradedQuantity) / (drop.weight / total));
        }
        if (coversAll && maxNeeded > 0 && (expectedArtefactsPerUnit === undefined || maxNeeded < expectedArtefactsPerUnit)) {
          expectedArtefactsPerUnit = maxNeeded;
          bottleneckSiteId = site.id;
          bottleneckSize = size;
        }
      }
    }
    if (expectedArtefactsPerUnit !== undefined && bottleneckSiteId && bottleneckSize) {
      notes.push(
        `Upgrade ingredients come together from ${bottleneckSiteId} (${bottleneckSize} artefacts): ~${expectedArtefactsPerUnit.toFixed(3)} expected ${bottleneckSize} artefacts per unit before excavation preservation.`
      );
    }
  }
  return {
    itemId: consumable.id,
    actionEventType,
    chargesPerAction,
    preservationPct,
    modifiers: consumable.modifiers,
    ...(consumable.upgradeRecipe ? { upgradeRecipe: consumable.upgradeRecipe } : {}),
    ...(expectedArtefactsPerUnit !== undefined ? { expectedArtefactsPerUnit, bottleneckSiteId, bottleneckSize } : {}),
    runtimeVerified: false,
    notes,
  };
}

export interface BarrierEncounterSpec {
  id: string;
  name?: string;
  barrierPercent?: number;
  levels?: Record<string, number>;
  passives?: Array<{ id: string; description?: string }>;
  specialAttacks?: Array<{ id: string; chance: number }>;
  lootChance?: number;
  lootTable?: Array<{ itemId: string; weight: number; minQty?: number; maxQty?: number }>;
}

export interface BarrierEncounterModel {
  monsterId: string;
  maxHp: number;
  maxBarrier: number;
  barrierRegenPerCycle: number;
  barrierRegenEveryTurns: number;
  hasGhostlyPassive: boolean;
  /** Exact per-kill probability for each loot table entry (`(lootChance / 100) * (weight / totalWeight)`). */
  dropProbabilities: Record<string, number>;
  expectedKillsFor: (itemId: string) => number | undefined;
  /** Always false until special-attack reachability and Barrier damage order are verified zero-mod. */
  idleSafeVerified: false;
  notes: string[];
}

/**
 * Exact static Barrier parameters read from Melvor Idle v1.3.1:
 * `maxBarrier = floor(maxHp * barrierPercent / 100)`; Barrier damage requires
 * `SummonAttack`, `BarrierBleed`, `BarrierBurn`, or `flatBarrierDamage`.
 */
export function evaluateBarrierEncounterModel(
  encounter: BarrierEncounterSpec,
  numberMultiplier = 10,
): BarrierEncounterModel | undefined {
  const hpLevel = encounter.levels?.Hitpoints;
  if (!(typeof hpLevel === "number" && hpLevel > 0)) return undefined;
  const maxHp = Math.floor(hpLevel * numberMultiplier);
  const barrierPct = encounter.barrierPercent ?? 0;
  const maxBarrier = barrierPct > 0 ? Math.floor((maxHp * barrierPct) / 100) : 0;
  const hasBarrierRegen = encounter.passives?.some((p) => p.id === "melvorAoD:BarrierRegen") ?? false;
  const hasGhostlyPassive = encounter.passives?.some((p) => p.id === "melvorAoD:Ghostly") ?? false;
  const barrierRegenPerCycle = hasBarrierRegen && maxBarrier > 0 ? Math.floor(maxBarrier * 0.25) : 0;
  const totalWeight = encounter.lootTable?.reduce((sum, entry) => sum + entry.weight, 0) ?? 0;
  const lootProb = Math.max(0, Math.min(1, (encounter.lootChance ?? 0) / 100));
  const dropProbabilities: Record<string, number> = {};
  if (totalWeight > 0 && lootProb > 0) {
    for (const drop of encounter.lootTable ?? []) {
      dropProbabilities[drop.itemId] = (dropProbabilities[drop.itemId] ?? 0) + lootProb * (drop.weight / totalWeight);
    }
  }
  const notes = [
    `Barrier pool: ${maxBarrier} HP (${barrierPct}% of ${maxHp} HP).`,
    "Only SummonAttack, BarrierBleed, BarrierBurn, or flatBarrierDamage reduce Barrier.",
  ];
  if (hasBarrierRegen) {
    notes.push(`BarrierRegen restores ${barrierRegenPerCycle} Barrier (25% of max) every 7 enemy turns.`);
  }
  if (hasGhostlyPassive) {
    notes.push("Ghostly applies -10% DR and heals 4% of max HP every 2 turns.");
  }
  if (encounter.specialAttacks?.length) {
    notes.push("Special-attack reachability and idle safety require zero-mod slot #8 verification.");
  }
  return {
    monsterId: encounter.id,
    maxHp,
    maxBarrier,
    barrierRegenPerCycle,
    barrierRegenEveryTurns: hasBarrierRegen ? 7 : 0,
    hasGhostlyPassive,
    dropProbabilities,
    expectedKillsFor: (itemId: string) => {
      const p = dropProbabilities[itemId];
      return p && p > 0 ? 1 / p : undefined;
    },
    idleSafeVerified: false,
    notes,
  };
}

export interface SuperiorSkillcapeQuote {
  purchaseId: string;
  skillId: string;
  gpCost: number;
  requiredLevel: number;
  xpGapToUnlock: number;
  eligibleNow: boolean;
  blockers: string[];
}

/** Price a Superior Skillcape shop purchase strictly from captured `cape-expansion-v1` metadata. */
export function priceSuperiorSkillcapeDescriptor(
  purchase: {
    id: string;
    currencies: Array<{ currencyId: string; type: string; cost?: number }>;
    purchaseRequirements: string[];
  },
  options: {
    hasTotH: boolean;
    currentGp: number;
    skillXp: number;
    skillId: string;
    bankFreeSlots?: number;
  },
): SuperiorSkillcapeQuote {
  const gpCost = purchase.currencies.find((c) => c.currencyId === "melvorD:GP" && c.type === "Fixed")?.cost ?? 0;
  let requiredLevel = 120;
  for (const raw of purchase.purchaseRequirements) {
    try {
      const parsed = JSON.parse(raw) as { type?: string; level?: number };
      if (parsed.type === "SkillLevel" && typeof parsed.level === "number") requiredLevel = parsed.level;
    } catch {
      // Keep strict default 120 when a requirement string cannot be parsed.
    }
  }
  const threshold = xpForLevel(requiredLevel) + 1;
  const xpGapToUnlock = Math.max(0, threshold - options.skillXp);
  const blockers: string[] = [];
  if (!options.hasTotH) blockers.push("Requires Throne of the Herald entitlement.");
  if (xpGapToUnlock > 0) blockers.push(`Requires level ${requiredLevel} (${Math.ceil(xpGapToUnlock).toLocaleString("en-US")} XP remaining).`);
  if (options.currentGp < gpCost) blockers.push(`Short ${(gpCost - options.currentGp).toLocaleString("en-US")} GP of ${gpCost.toLocaleString("en-US")} GP.`);
  if (options.bankFreeSlots !== undefined && options.bankFreeSlots < 1) blockers.push("Requires 1 free bank slot to purchase before equipping.");
  return {
    purchaseId: purchase.id,
    skillId: options.skillId,
    gpCost,
    requiredLevel,
    xpGapToUnlock,
    eligibleNow: blockers.length === 0,
    blockers,
  };
}
