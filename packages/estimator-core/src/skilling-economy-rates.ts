import type { SimModifiers } from "./mastery-sim.ts";
import {
  BASE_PRESERVATION_CAP_PCT,
  DEFAULT_THIEVING_PERCEPTION,
  effectiveDoublingMultiplier,
  effectivePreservationRatio,
  evaluateThievingCycleSeconds,
} from "./rates.ts";
import type {
  CompletionSnapshot,
  MasteryActionSnapshot,
  SkillSnapshot,
} from "./types.ts";

export const GEM_GLOVES_GP_PER_CHARGE = 500_000 / 2_000;
export const GEM_GLOVES_SETUP = "Equip Gem Gloves (500,000 GP per 2,000 charges)";

/** Live Thieving action interval used by the owned/milestone economy and current-method variants. */
export function thievingEconomyIntervalMs(
  skill: SkillSnapshot,
  action: MasteryActionSnapshot,
  mods: SimModifiers,
): number {
  return action.currentIntervalMs !== undefined
    ? Math.max(250, action.currentIntervalMs * (1 + (mods.globalIntervalPct + (mods.skillIntervalBonusPct["melvorD:Thieving"] ?? 0)) / 100))
    : Math.max(250, action.baseIntervalMs * (1 + (skill.intervalModPct + mods.globalIntervalPct + (mods.skillIntervalBonusPct["melvorD:Thieving"] ?? 0)) / 100));
}

/** Global-plus-action currency multiplier, clamped at the game's 25% floor. */
export function economyCurrencyGainMultiplier(
  snapshot: CompletionSnapshot,
  extraPct = 0,
  mods?: SimModifiers,
): number {
  return Math.max(0.25, 1 + (snapshot.globalModifiers.currencyGainPct + (mods?.currencyGainPct ?? 0) + extraPct) / 100);
}

/** Economy item-doubling multiplier for one skill under optional additive route modifiers. */
export function economySkillDoubling(
  snapshot: CompletionSnapshot,
  skillId: string,
  mods?: SimModifiers,
): number {
  const gDbl = snapshot.globalModifiers.globalDoublingPct + (mods?.globalDoublingPct ?? 0);
  return effectiveDoublingMultiplier(
    (snapshot.skills[skillId]?.doublingPct ?? 0) + gDbl + (mods?.skillDoublingBonusPct[skillId] ?? 0),
  );
}

/** Economy preservation ratio for one skill under optional additive route modifiers. */
export function economySkillPreservation(
  snapshot: CompletionSnapshot,
  skillId: string,
  mods?: SimModifiers,
): number {
  const sk = snapshot.skills[skillId];
  if (!sk) return 0;
  return effectivePreservationRatio(
    sk.preservationPct + (mods?.globalPreservationPct ?? 0) + (mods?.skillPreservationBonusPct[skillId] ?? 0),
    sk.preservationCapPct - BASE_PRESERVATION_CAP_PCT,
    false,
  );
}

/** Stun-adjusted time, before any supply replacement, for one successful pickpocket. */
export function thievingEconomyCycle(
  snapshot: CompletionSnapshot,
  skill: SkillSnapshot,
  action: MasteryActionSnapshot,
  mods: SimModifiers,
  level: number,
  intervalMs: number,
  milestone = false,
) {
  const stealth =
    level + action.masteryLevel + (action.masteryLevel >= 99 ? 75 : 0) +
    snapshot.globalModifiers.thievingStealth + mods.thievingStealthBonus + (milestone ? 40 : 0);
  const perception = action.perception ?? DEFAULT_THIEVING_PERCEPTION;
  const stunMs = (skill.baseStunIntervalMs ?? 3000) * Math.max(
    0.25, 1 + (snapshot.globalModifiers.thievingStunIntervalPct + (mods.thievingStunIntervalPct ?? 0)) / 100,
  );
  return {
    ...evaluateThievingCycleSeconds({
      actionIntervalMs: intervalMs,
      stunIntervalMs: stunMs,
      stealth,
      npcPerception: perception,
      stunAvoidancePct: snapshot.globalModifiers.thievingStunAvoidancePct,
    }),
    stealth,
    perception,
  };
}

/** Direct GP rewards for each Leprechaun+Devil outcome, before item loot or upkeep. */
export function leprechaunDevilCurrency(currencyGp: number, currencyMultiplier: number): number {
  return currencyGp * (0.85 * currencyMultiplier + 0.5);
}
