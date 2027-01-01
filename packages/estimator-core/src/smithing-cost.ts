import type { MasteryActionSnapshot } from "./types.ts";

// v1.3.1 Standard controls: smithing-coal.md. Never extrapolate to expansion bars.
const LISTED_COAL: Readonly<Record<string, number>> = {
  "melvorD:Steel_Bar": 2,
  "melvorD:Mithril_Bar": 4,
  "melvorD:Adamantite_Bar": 6,
  "melvorD:Runite_Bar": 8,
  "melvorD:Dragonite_Bar": 12,
};

/** Confirm the base cost before applying an earned, not already equipped, ordinary cape. */
export function verifiedCoalRecipe(id: string, quantity: number): boolean {
  return LISTED_COAL[id] === quantity;
}

/** Replace only the snapshot's own input, never the shared recipe or the catalog. */
export function applySmithingCape(
  id: string, level: number, inputs: MasteryActionSnapshot["inputs"],
  effects: NonNullable<MasteryActionSnapshot["smithingModifiers"]>,
): boolean {
  if (effects.itemCostModified || effects.skillCostReductionPct || effects.removeCoalCosts || effects.flatCoalCost) return false;
  const coal = inputs.find((input) => input.itemId === "melvorD:Coal_Ore");
  const superior = effects.additionalProductChancePct === 50 && level >= 120;
  if (!coal) return superior && (id === "melvorD:Iron_Bar" || id === "melvorD:Bronze_Bar" ||
    id === "melvorD:Gold_Bar" || id === "melvorD:Silver_Bar");
  if (!verifiedCoalRecipe(id, coal.quantity) || level < 99) return false;
  if (superior ? effects.coalCostPct !== -75 : effects.coalCostPct !== -50 || effects.additionalProductChancePct !== 0) return false;
  coal.quantity = Math.ceil(coal.quantity / (superior ? 4 : 2));
  return true;
}
