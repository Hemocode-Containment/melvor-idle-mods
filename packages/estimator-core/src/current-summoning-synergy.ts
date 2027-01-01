import type { SimModifiers } from "./mastery-sim.ts";
import { addQuantities, type Quantities } from "./current-method-model.ts";
import { modifyXp, summoningTabletUseXp } from "./rates.ts";
import type { CompletionSnapshot, MasteryActionSnapshot } from "./types.ts";

const SUMMONING_ID = "melvorD:Summoning";

interface FamiliarInfo {
  action: MasteryActionSnapshot;
  productId: string;
  level: number;
}

interface SynergyInfo {
  primary: FamiliarInfo;
  secondary: FamiliarInfo;
  minimumLevel: number;
}

function summoningFamiliar(snapshot: CompletionSnapshot, id: string): FamiliarInfo | undefined {
  const sum = snapshot.skills[SUMMONING_ID];
  if (!sum?.unlocked) return undefined;
  const suffix = id.split(":")[1] ?? id;
  const action = sum.masteryActions.find(
    (candidate) => candidate.id === id || candidate.productId === id || candidate.id.endsWith(`:${suffix}`)
  );
  if (!action) return undefined;
  const productId = action.productId ?? `melvorF:Summoning_Familiar_${action.name.replace(/[^A-Za-z0-9]/g, "_")}`;
  return { action, productId, level: action.levelReq };
}

export function resolveSummoningSynergy(
  snapshot: CompletionSnapshot,
  key: string,
  primaryId: string,
  secondaryId: string,
  mods: SimModifiers
): SynergyInfo | undefined {
  const sum = snapshot.skills[SUMMONING_ID];
  if (!sum?.unlocked) return undefined;
  const unlocked = (snapshot.unlockedSummoningSynergies ?? []).includes(key) || (mods.unlockedSynergyKeys?.has(key) ?? false);
  if (!unlocked) return undefined;
  const primary = summoningFamiliar(snapshot, primaryId);
  const secondary = summoningFamiliar(snapshot, secondaryId);
  if (!primary || !secondary) return undefined;
  const minimumLevel = Math.max(primary.level, secondary.level);
  // The Shrimp controls used an already-equipped, unlocked pair below the tablet crafting levels.
  const cookingPairActive = key === "melvorF:Mole|melvorF:Pig" && snapshot.activeSummoningSynergyKey === key;
  if (minimumLevel > sum.level && !cookingPairActive) return undefined;
  return { primary, secondary, minimumLevel };
}

export function summoningSynergyUse(
  snapshot: CompletionSnapshot,
  synergy: SynergyInfo,
  intervalMs: number,
  primaryCharges: number,
  secondaryCharges: number,
  mods: SimModifiers
): { inputs: Quantities; xp: number } {
  const sum = snapshot.skills[SUMMONING_ID];
  if (!sum) return { inputs: {}, xp: 0 };
  const preservePct = (snapshot.globalModifiers.summoningChargePreservationPct ?? 0) + (mods.summoningChargePreservationPct ?? 0);
  const preserved = Math.min(0.8, Math.max(0, preservePct / 100));
  const primaryUsed = primaryCharges * (1 - preserved);
  const secondaryUsed = secondaryCharges * (1 - preserved);
  const inputs: Record<string, number> = {};
  addQuantities(inputs, { [synergy.primary.productId]: primaryUsed }, 1);
  addQuantities(inputs, { [synergy.secondary.productId]: secondaryUsed }, 1);
  const baseXp = summoningTabletUseXp(synergy.primary.level, intervalMs) * primaryUsed + summoningTabletUseXp(synergy.secondary.level, intervalMs) * secondaryUsed;
  const xpPct = sum.xpModPct + mods.globalSkillXpPct + mods.nonCombatSkillXpPct + (mods.skillXpBonusPct[SUMMONING_ID] ?? 0);
  return { inputs, xp: modifyXp(baseXp, xpPct, snapshot.globalModifiers.halveSkillXp) };
}
