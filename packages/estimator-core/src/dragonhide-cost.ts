import type { MasteryActionSnapshot } from "./types.ts";

export const PIG_MONKEY_SYNERGY = "melvorF:Monkey|melvorF:Pig";

/** The base-game Dragonhide ingredients to which the Pig + Monkey synergy applies. */
const DRAGONHIDES: Readonly<Record<string, true>> = {
  "melvorD:Green_Dragonhide": true,
  "melvorD:Blue_Dragonhide": true,
  "melvorD:Red_Dragonhide": true,
  "melvorD:Black_Dragonhide": true,
};

/** Apply the active synergy before preservation without mutating the captured recipe. */
export function dragonhideInputQuantity(
  active: boolean,
  skillId: string,
  action: MasteryActionSnapshot,
  itemId: string,
  quantity: number
): number {
  return active && skillId === "melvorD:Crafting" && action.category === "melvorF:Dragonhide" && DRAGONHIDES[itemId]
    ? Math.max(1, quantity - 1)
    : quantity;
}

export function isDragonhideCraft(action: MasteryActionSnapshot): boolean {
  return action.category === "melvorF:Dragonhide" && action.inputs.some((input) => DRAGONHIDES[input.itemId]);
}
