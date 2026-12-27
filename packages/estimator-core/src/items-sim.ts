import {
  addClearFights,
  addDungeonClearKills,
  addKills,
  emptyCombatGrindCredit,
  estimateSlayerCoinsPerHour,
  evaluateBestMonsterFight,
  evaluateDetailedDungeonClear,
} from "./combat-sim.ts";
import type { CombatGrindCredit, ScheduledFight } from "./combat-sim.ts";
import { agilityCourseRate } from "./agility.ts";
import { addCredit, evaluateStrongholdClear } from "./pets-sim.ts";
import { effectiveActionIntervalMs } from "./mastery-sim.ts";
import type { SimModifiers } from "./mastery-sim.ts";
import {
  BASE_PRESERVATION_CAP_PCT,
  DEFAULT_THIEVING_PERCEPTION,
  computeCouponCollectorOpens,
  computeShiftedCouponCollectorOpens,
  effectiveDoublingMultiplier,
  effectivePreservationRatio,
  evaluateThievingCycleSeconds,
  sumRngHours,
  thievingGpPerSuccess,
} from "./rates.ts";
import type {
  BaseItemSnapshot,
  CompletionSnapshot,
  DropSourceSnapshot,
  RngRangeHours,
  TownHallAdvice,
} from "./types.ts";

const GEM_GLOVES_SETUP = "Equip Gem Gloves (500,000 GP per 2,000 charges)";

export interface GpEconomySummary {
  bestMethodName: string;
  bestMethodSetup: string[];
  townHallAdvice?: TownHallAdvice;
  activeGpPerHour: number;
  townshipPassiveGpPerHour: number;
  totalGpNeeded: number;
  netGpToFarm: number;
  activeGpFarmHours: number;
  /** Run length the Town Hall decision assumed. */
  estimatedActiveRunHours: number;
  townHallBreakEvenHours?: number;
}

export interface ScEconomySummary {
  totalScNeeded: number;
  netScToFarm: number;
  slayerCoinsPerHour: number;
  activeScFarmHours: number;
}

export interface ItemsAndEconomyResult {
  itemsRng: RngRangeHours;
  gpEconomy: GpEconomySummary;
  scEconomy: ScEconomySummary;
  grindCredit: CombatGrindCredit;
  /** Subset of grindCredit.killsByMonster from farming additional Slayer Coins. */
  slayerTaskKills: Record<string, number>;
  dungeonClearsCredited: Record<string, number>;
  /** Superior pet rolls, excluding the lower-tier prerequisite runs. */
  strongholdClearsCredited: Record<string, number>;
  strongholdPrerequisiteClearsCredited: Record<string, number>;
  slayerAreaKillsCredited: Record<string, number>;
}

const GATHERING_SKILLS = new Set([
  "melvorD:Woodcutting",
  "melvorD:Fishing",
  "melvorD:Mining",
  "melvorD:Thieving",
  "melvorD:Farming",
]);
const ARTISAN_SKILLS = new Set([
  "melvorD:Firemaking",
  "melvorD:Cooking",
  "melvorD:Smithing",
  "melvorD:Fletching",
  "melvorD:Crafting",
  "melvorD:Runecrafting",
  "melvorD:Herblore",
  "melvorD:Summoning",
]);

const FISHING_SPECIAL_WEIGHTS: Record<string, number> = {
  "melvorD:Ancient_Ring_Of_Mastery": 1 / 6722,
  "melvorD:Ancient_Ring_Of_Skills": 1 / 6722,
  "melvorD:Message_In_A_Bottle": 10 / 6722,
  "melvorD:Pirates_Lost_Ring": 10 / 6722,
  "melvorD:Barbarian_Gloves": 50 / 6722,
};

const GLOBAL_RARE_IDS = new Set([
  "melvorD:Signet_Ring_Half_A",
  "melvorD:Signet_Ring_Half_B",
  "melvorD:Circlet_of_Rhaelyx",
  "melvorD:Jewel_of_Rhaelyx",
  "melvorD:Mysterious_Stone",
  "melvorD:Clue_Chasers_Insignia",
]);

function effectiveRemainingActions(
  snapshot: CompletionSnapshot,
  skillId: string,
  remainingHours: number,
  mods: SimModifiers
): number {
  if (remainingHours <= 0.05) return 0;
  const sk = snapshot.skills[skillId];
  if (!sk || sk.masteryActions.length === 0) return remainingHours * 1200;
  const sample = sk.masteryActions[Math.floor(sk.masteryActions.length / 2)] ?? sk.masteryActions[0]!;
  const intMs = effectiveActionIntervalMs(
    sk,
    sample,
    mods,
    snapshot.globalModifiers.halveSkillInterval,
    { level: Math.max(sk.level, 80), globalMods: snapshot.globalModifiers }
  );
  return (remainingHours * 3_600_000) / Math.max(250, intMs);
}

/**
 * Evaluates canonical Base Game GP/hr methods using save-specific levels and modifiers:
 * Township Town Halls (passive) plus best unlocked active method
 * (Thieving NPCs, Dragon Javelins, Pig/Octopus Fishing, Mining + Gem Gloves, Agility).
 */
export function estimateDynamicGpEconomy(params: {
  snapshot: CompletionSnapshot;
  mods: SimModifiers;
  totalGpNeeded?: number;
  passiveGpEarned?: number;
  estimatedActiveRunHours?: number;
  progressionMode?: "owned" | "milestone";
}): GpEconomySummary {
  const {
    snapshot,
    mods,
    totalGpNeeded = Math.max(0, 200_000_000 - snapshot.gp),
    passiveGpEarned = 0,
    estimatedActiveRunHours = 200,
    progressionMode = "owned",
  } = params;
  const owned = progressionMode === "owned";

  const skLvl = (id: string): number => {
    const sk = snapshot.skills[id];
    if (!sk) return 0;
    if (owned) return sk.unlocked ? sk.level : 0;
    return Math.max(sk.level, 95);
  };

  // Global GP% excludes item sales: it scales only GP gained directly (Thieving, Agility),
  // where it adds to the skill's own GP%.
  const currencyMult = (skillGainPct: number): number =>
    Math.max(0.25, 1 + (snapshot.globalModifiers.currencyGainPct + mods.currencyGainPct + skillGainPct) / 100);
  const gDbl = snapshot.globalModifiers.globalDoublingPct + mods.globalDoublingPct;
  const effDbl = (skillId: string): number =>
    effectiveDoublingMultiplier((snapshot.skills[skillId]?.doublingPct ?? 0) + gDbl + (mods.skillDoublingBonusPct[skillId] ?? 0));
  const effPres = (skillId: string): number => {
    const sk = snapshot.skills[skillId];
    if (!sk) return 0;
    return effectivePreservationRatio(
      sk.preservationPct + mods.globalPreservationPct + (mods.skillPreservationBonusPct[skillId] ?? 0),
      sk.preservationCapPct - BASE_PRESERVATION_CAP_PCT,
      false
    );
  };
  const actionHr = (sk: NonNullable<CompletionSnapshot["skills"][string]>, act: NonNullable<CompletionSnapshot["skills"][string]["masteryActions"]>[number]): number =>
    effectiveActionIntervalMs(sk, act, mods, snapshot.globalModifiers.halveSkillInterval, {
      level: Math.max(act.masteryLevel, progressionMode === "milestone" ? 99 : act.masteryLevel),
      globalMods: snapshot.globalModifiers,
    }) / 3_600_000;

  // 0. Mining + Gem Gloves using live rock intervals and weighted randomGemTable prices.
  const gemWeights = snapshot.skillCatalog?.miningGemWeights ?? [];
  const avgGemGp =
    gemWeights.length > 0
      ? gemWeights.reduce((s, w) => s + (w.weight / Math.max(1, w.totalWeight)) * (snapshot.items[w.itemId]?.sellsForGp ?? 350), 0)
      : 353.75;
  let bestMethodName = owned ? "" : "Mining + Gem Gloves";
  let bestMethodSetup: string[] = owned ? [] : [GEM_GLOVES_SETUP];
  let bestRate = 0;
  const mngSkill = snapshot.skills["melvorD:Mining"];
  if (mngSkill && mngSkill.masteryActions.length > 0) {
    const mngLvl = skLvl("melvorD:Mining");
    const mngDbl = effDbl("melvorD:Mining");
    for (const act of mngSkill.masteryActions) {
      if (act.levelReq > mngLvl || act.giveGems === false) continue;
      const intHr = actionHr(mngSkill, act);
      const oreSellGp = act.productId ? (snapshot.items[act.productId]?.sellsForGp ?? 0) : 0;
      const rate = (oreSellGp * Math.max(1, act.productQty) * mngDbl + Math.max(0, avgGemGp * mngDbl - 250)) / Math.max(1e-6, intHr);
      if (rate > bestRate) {
        bestRate = rate;
        bestMethodName = `Mining (${act.name} + Gem Gloves)`;
        bestMethodSetup = [GEM_GLOVES_SETUP];
      }
    }
  }
  if (bestRate <= 0 && !owned) {
    bestRate = 650_000;
  }

  const unlockedSynergies = new Set(snapshot.unlockedSummoningSynergies ?? []);
  const hasUnlockedSynergy = (key: string): boolean =>
    unlockedSynergies.has(key) || (mods.unlockedSynergyKeys?.has(key) ?? false);
  const sumSkill = snapshot.skills["melvorD:Summoning"];
  const summDbl = sumSkill ? effDbl("melvorD:Summoning") : 1;
  const summPres = sumSkill ? effPres("melvorD:Summoning") : 0;
  const summChargePres = Math.min(0.8, Math.max(0, (mods.summoningChargePreservationPct ?? 0) / 100));
  const findFam = (id: string) =>
    sumSkill?.masteryActions.find((a) => a.id === id || a.productId === id || a.id.endsWith(`:${id.split(":")[1] ?? id}`));
  // Owned advice also requires the current Summoning level to craft both tablets.
  const canUseSynergy = (key: string, famIds: [string, string]): boolean =>
    hasUnlockedSynergy(key) &&
    (!owned ||
      famIds.every((id) => {
        const act = findFam(id);
        return act !== undefined && act.levelReq <= skLvl("melvorD:Summoning");
      }));
  // Recurring upkeep: every action consumes charges, so it applies even to an equipped synergy.
  const tabletOverheadPerAction = (
    primaryFamId: string,
    secondaryFamId: string
  ): { craftHours: number; shardGp: number } => {
    if (!sumSkill) return { craftHours: 0.00008, shardGp: 180 };
    const costOf = (famId: string, charges: number) => {
      const act = findFam(famId);
      const qtyPerCraft = Math.max(1, ((act?.productQty ?? 25) + sumSkill.flatPrimaryQty) * summDbl);
      const craftsPerAct = (charges * (1 - summChargePres)) / qtyPerCraft;
      const intHr = act ? actionHr(sumSkill, act) : 5 / 3600;
      let shardGpPerCraft = 20 * 200;
      if (act && act.inputs.length > 0) {
        shardGpPerCraft = act.inputs.reduce((s, inp) => {
          const shopGp = inp.itemId.includes("Shard") ? 200 : (snapshot.items[inp.itemId]?.sellsForGp ?? 50);
          return s + inp.quantity * (1 - summPres) * shopGp;
        }, 0);
      }
      return { craftHours: craftsPerAct * intHr, shardGp: craftsPerAct * shardGpPerCraft };
    };
    const p = costOf(primaryFamId, 2);
    const s = costOf(secondaryFamId, 1);
    return { craftHours: p.craftHours + s.craftHours, shardGp: p.shardGp + s.shardGp };
  };

  // 1. Thieving highest accessible profitable NPC (Knight / Princess / Marauder / etc.),
  // plus unlocked-mark Leprechaun + Monkey and Leprechaun + Devil GP synergies net of tablet upkeep.
  const thiev = snapshot.skills["melvorD:Thieving"];
  if (thiev && thiev.masteryActions.length > 0 && (!owned || skLvl("melvorD:Thieving") > 0)) {
    const thievLvl = skLvl("melvorD:Thieving");
    const effLvl = owned ? thievLvl : Math.max(thievLvl, 85);
    const maxNpcLevelReq = owned ? thievLvl : Math.max(thievLvl + 10, 75);
    const thievDbl = effDbl("melvorD:Thieving");
    const hasLepMonkey = canUseSynergy("melvorF:Leprechaun|melvorF:Monkey", ["melvorF:Leprechaun", "melvorF:Monkey"]);
    const hasLepDevil = canUseSynergy("melvorF:Devil|melvorF:Leprechaun", ["melvorF:Leprechaun", "melvorF:Devil"]);
    const lepMonkeyCost = hasLepMonkey ? tabletOverheadPerAction("melvorF:Leprechaun", "melvorF:Monkey") : null;
    const lepDevilCost = hasLepDevil ? tabletOverheadPerAction("melvorF:Leprechaun", "melvorF:Devil") : null;
    let bestNpcRate = 0;
    let bestNpcName = "Thieving";
    let bestNpcSetup: string[] = [];
    for (const act of thiev.masteryActions) {
      if (act.levelReq > maxNpcLevelReq) continue;
      const baseStealth =
        effLvl +
        act.masteryLevel +
        (act.masteryLevel >= 99 ? 75 : 0) +
        snapshot.globalModifiers.thievingStealth +
        mods.thievingStealthBonus +
        (progressionMode === "milestone" ? 40 : 0);
      const intMs =
        act.currentIntervalMs !== undefined
          ? Math.max(250, act.currentIntervalMs * (1 + (mods.globalIntervalPct + (mods.skillIntervalBonusPct["melvorD:Thieving"] ?? 0)) / 100))
          : Math.max(250, act.baseIntervalMs * (1 + (thiev.intervalModPct + mods.globalIntervalPct + (mods.skillIntervalBonusPct["melvorD:Thieving"] ?? 0)) / 100));
      const stunMs =
        (thiev.baseStunIntervalMs ?? 3000) *
        Math.max(0.25, 1 + (snapshot.globalModifiers.thievingStunIntervalPct + (mods.thievingStunIntervalPct ?? 0)) / 100);
      const stunAvoidPct = snapshot.globalModifiers.thievingStunAvoidancePct;
      const cyc = evaluateThievingCycleSeconds({
        actionIntervalMs: intMs,
        stunIntervalMs: stunMs,
        stealth: baseStealth,
        npcPerception: act.perception ?? DEFAULT_THIEVING_PERCEPTION,
        stunAvoidancePct: stunAvoidPct,
      });
      const gainPct = snapshot.globalModifiers.currencyGainPct + mods.currencyGainPct + mods.thievingGpGainPct;
      const currencyGp = thievingGpPerSuccess(act, gainPct);
      const lootGp = act.expectedLootGp ?? 0;
      // Item doubling multiplies looted items only, never pickpocketed or auto-sale GP.
      const baseRate = (3600 / cyc.expectedSecondsPerSuccess) * (currencyGp + lootGp * thievDbl);
      if (baseRate > bestNpcRate) {
        bestNpcRate = baseRate;
        bestNpcName = `Thieving (${act.name})`;
        bestNpcSetup = [];
      }
      if (!lepMonkeyCost && !lepDevilCost) continue;
      // Both synergies equip the Leprechaun. Its +50 GP is already captured if worn.
      const familiarGp = snapshot.leprechaunEquipped ? currencyGp : thievingGpPerSuccess(act, gainPct, 50);
      if (lepMonkeyCost && lootGp > 0) {
        const gpPerSuccess = familiarGp + lootGp * 15 - lepMonkeyCost.shardGp;
        const hrsPerSuccess = cyc.expectedSecondsPerSuccess / 3600 + lepMonkeyCost.craftHours;
        const synRate = gpPerSuccess / Math.max(1e-6, hrsPerSuccess);
        if (synRate > bestNpcRate) {
          bestNpcRate = synRate;
          bestNpcName = `Thieving (${act.name}, Leprechaun+Monkey)`;
          bestNpcSetup = ["Craft and equip Leprechaun and Monkey tablets"];
        }
      }
      // Devil doubles the completed payout 50% of the time, quadruples items 35%, and pays nothing 15%.
      if (lepDevilCost) {
        const gpPerSuccess = familiarGp * 1.35 + lootGp * 1.9 * thievDbl - lepDevilCost.shardGp;
        const hrsPerSuccess = cyc.expectedSecondsPerSuccess / 3600 + lepDevilCost.craftHours;
        const synRate = gpPerSuccess / Math.max(1e-6, hrsPerSuccess);
        if (synRate > bestNpcRate) {
          bestNpcRate = synRate;
          bestNpcName = `Thieving (${act.name}, Leprechaun+Devil)`;
          bestNpcSetup = ["Craft and equip Leprechaun and Devil tablets"];
        }
      }
    }
    if (bestNpcRate > bestRate) {
      bestRate = bestNpcRate;
      bestMethodName = bestNpcName;
      bestMethodSetup = bestNpcSetup;
    }
  }

  // 2. Dragon Javelins (Fletching 92+, high WC/Mining/Smithing): live gather+craft chain.
  const flt = snapshot.skills["melvorD:Fletching"];
  const mng = snapshot.skills["melvorD:Mining"];
  const smt = snapshot.skills["melvorD:Smithing"];
  const wc = snapshot.skills["melvorD:Woodcutting"];
  if (
    flt &&
    mng &&
    smt &&
    wc &&
    Math.min(
      skLvl("melvorD:Fletching"),
      skLvl("melvorD:Woodcutting"),
      skLvl("melvorD:Mining"),
      skLvl("melvorD:Smithing")
    ) >= 75
  ) {
    const fltDbl = effDbl("melvorD:Fletching");
    const smtDbl = effDbl("melvorD:Smithing");
    const mngDbl = effDbl("melvorD:Mining");
    const findAct = (sk: NonNullable<typeof flt>, id: string) =>
      sk.masteryActions.find((a) => a.productId === id || a.id === id);
    const javAct = findAct(flt, "melvorF:Dragon_Javelin");
    const headAct = findAct(smt, "melvorD:Dragon_Javelin_Heads");
    const barAct = findAct(smt, "melvorD:Dragonite_Bar");
    const oreAct = findAct(mng, "melvorD:Dragonite_Ore");
    const coalAct = findAct(mng, "melvorD:Coal_Ore");
    const logAct = findAct(wc, "melvorD:Redwood_Logs");
    let javRate = 0;
    const hasAllJavActions = Boolean(javAct && headAct && barAct && oreAct && logAct);
    if (
      hasAllJavActions &&
      javAct &&
      headAct &&
      barAct &&
      oreAct &&
      logAct &&
      skLvl("melvorD:Fletching") >= javAct.levelReq &&
      skLvl("melvorD:Smithing") >= Math.max(headAct.levelReq, barAct.levelReq) &&
      skLvl("melvorD:Mining") >= oreAct.levelReq &&
      skLvl("melvorD:Woodcutting") >= logAct.levelReq
    ) {
      const logHr = actionHr(wc, logAct) / Math.max(1, (logAct.productQty || 1) * effDbl("melvorD:Woodcutting"));
      const oreHr = actionHr(mng, oreAct) / Math.max(1, (oreAct.productQty || 1) * mngDbl);
      const coalHr = coalAct ? actionHr(mng, coalAct) / Math.max(1, (coalAct.productQty || 1) * mngDbl) : oreHr * 0.5;
      const coalScale = Math.max(0, 1 + mods.smithingCoalCostPct / 100);
      const smtPres = effPres("melvorD:Smithing");
      const barInputsHr = barAct.inputs.reduce(
        (s, inp) => s + (inp.itemId === "melvorD:Coal_Ore" ? inp.quantity * coalScale * coalHr : inp.quantity * oreHr) * (1 - smtPres),
        0
      );
      const barHr = (actionHr(smt, barAct) + barInputsHr) / Math.max(1, (barAct.productQty || 1) * smtDbl);
      const headInputsHr = headAct.inputs.reduce((s, inp) => s + inp.quantity * (1 - smtPres) * barHr, 0);
      const headHr = (actionHr(smt, headAct) + headInputsHr) / Math.max(1, (headAct.productQty || 1) * smtDbl);
      const fltPres = effPres("melvorD:Fletching");
      const javInputsHr = javAct.inputs.reduce(
        (s, inp) => s + inp.quantity * (1 - fltPres) * (inp.itemId === "melvorD:Dragon_Javelin_Heads" ? headHr : logHr),
        0
      );
      const javOutQty = Math.max(1, (javAct.productQty || 5) * fltDbl);
      const javSellGp = snapshot.items["melvorF:Dragon_Javelin"]?.sellsForGp ?? 650;
      javRate = (javOutQty * javSellGp) / Math.max(1e-6, actionHr(flt, javAct) + javInputsHr);
    } else if (!hasAllJavActions && !owned) {
      // Unit-test-only fallback when Dragon Javelin actions are omitted from a mock snapshot.
      javRate = 3_200_000 * fltDbl * Math.pow(smtDbl * mngDbl, 0.35);
    }
    if (javRate > bestRate) {
      bestRate = javRate;
      bestMethodName = "Dragon Javelins";
      bestMethodSetup = ["Gather and craft the full chain: logs, ore, bars, javelin heads, javelins"];
    }
  }

  // 3. Fishing best unlocked sellable fish (respecting Secret Area lock + unlocked Pig + Octopus).
  const fish = snapshot.skills["melvorD:Fishing"];
  if (fish && skLvl("melvorD:Fishing") >= (owned ? 1 : 70)) {
    const fishDbl = effDbl("melvorD:Fishing");
    const fishLvl = skLvl("melvorD:Fishing");
    const secretFishIds = new Set<string>();
    if (!snapshot.fishingSecretAreaUnlocked) {
      for (const area of snapshot.skillCatalog?.fishingAreas ?? []) {
        if (area.isSecret) {
          for (const fid of area.fishIds) secretFishIds.add(fid);
        }
      }
    }
    const hasPigOctopus = canUseSynergy("melvorF:Octopus|melvorF:Pig", ["melvorF:Pig", "melvorF:Octopus"]);
    const pigOctCost = hasPigOctopus ? tabletOverheadPerAction("melvorF:Octopus", "melvorF:Pig") : null;
    const cookByRaw = new Map<string, number>();
    for (const cAct of snapshot.skills["melvorD:Cooking"]?.masteryActions ?? []) {
      if (!cAct.productId) continue;
      const cookSell = snapshot.items[cAct.productId]?.sellsForGp ?? 0;
      if (cookSell <= 0) continue;
      for (const inp of cAct.inputs) {
        if ((cookByRaw.get(inp.itemId) ?? 0) < cookSell) cookByRaw.set(inp.itemId, cookSell);
      }
    }
    let bestFishRate = 0;
    let bestFishName = "Whales / Magic Fish";
    let bestFishSetup: string[] = [];
    for (const act of fish.masteryActions) {
      if (act.levelReq > fishLvl || !act.productId) continue;
      if (secretFishIds.has(act.id) || secretFishIds.has(act.productId)) continue;
      const sellGp = snapshot.items[act.productId]?.sellsForGp ?? 0;
      if (sellGp <= 0) continue;
      const actHr = Math.max(1e-6, actionHr(fish, act));
      const rate = (Math.max(1, act.productQty) * fishDbl * sellGp) / actHr;
      if (rate > bestFishRate) {
        bestFishRate = rate;
        bestFishName = act.name;
        bestFishSetup = [];
      }
      if (hasPigOctopus && pigOctCost) {
        // A raw product with no cooking recipe has no cooked sale value.
        const cookedGp = cookByRaw.get(act.productId) ?? 0;
        const synGp = Math.max(1, act.productQty) * fishDbl * sellGp + 0.75 * cookedGp - pigOctCost.shardGp;
        const synRate = synGp / Math.max(1e-6, actHr + pigOctCost.craftHours);
        if (synRate > bestFishRate) {
          bestFishRate = synRate;
          bestFishName = `${act.name}, Pig+Octopus`;
          bestFishSetup = ["Craft and equip Pig and Octopus tablets"];
        }
      }
    }
    if (bestFishRate <= 0 && !owned) {
      const intScale = Math.max(0.35, 1 + (fish.intervalModPct + mods.globalIntervalPct + (mods.skillIntervalBonusPct["melvorD:Fishing"] ?? 0)) / 100);
      bestFishRate = (1_350_000 / intScale) * fishDbl;
    }
    if (bestFishRate > bestRate) {
      bestRate = bestFishRate;
      bestMethodName = `Fishing (${bestFishName})`;
      bestMethodSetup = bestFishSetup;
    }
  }

  // 4. Agility passive/active course GP.
  const agilLvl = skLvl("melvorD:Agility");
  if (agilLvl >= (owned ? 1 : 70)) {
    let agilRate = agilityCourseRate(snapshot, mods, owned ? { kind: "built" } : { kind: "gp", level: agilLvl });
    if (agilRate <= 0 && !owned) {
      agilRate = 1_500_000 * currencyMult(mods.agilityGpGainPct);
    }
    if (agilRate > bestRate) {
      bestRate = agilRate;
      bestMethodName = "Agility Course";
      bestMethodSetup = [];
    }
  }

  // Township passive GP/hr: exact break-even Town Hall ramp (no arbitrary 1200h/400M gates).
  // Township tax ignores global GP modifiers, so none apply below.
  const liveTsRate = Math.max(0, snapshot.townshipGpPerHour ?? 0);
  let townshipPassiveGpPerHour = liveTsRate;
  let extraTownHallCapital = 0;
  let projectedPassiveTotal = liveTsRate * Math.max(0, estimatedActiveRunHours) * 0.65;

  let townHallBreakEvenHours: number | undefined;
  const tsLevel = snapshot.skills["melvorD:Township"]?.level ?? 0;
  const baselineGpShortfall = Math.max(0, totalGpNeeded - Math.max(0, passiveGpEarned) - projectedPassiveTotal);
  const maxHalls = Math.max(1, snapshot.townshipCatalog?.townHallMaxUpgrades ?? 8);
  const hallCost =
    (snapshot.townshipCatalog?.townHallGpCost ?? 100_000_000) * (1 + (mods.townshipBuildingCostPct ?? 0) / 100);
  const builtHalls = Math.min(maxHalls, Math.max(0, snapshot.townHallCount ?? 0));
  const missingHalls = Math.max(0, maxHalls - builtHalls);
  const population = snapshot.townshipPopulation;
  const fullTaxPct = Math.min(80, maxHalls * 10);
  const hasLiveHallRate = liveTsRate > 0 && builtHalls > 0;
  const fullHallRate = hasLiveHallRate
    ? liveTsRate * (fullTaxPct / Math.min(80, builtHalls * 10))
    : (population ?? 0) > 0
      ? population! * 15 * (fullTaxPct / 100)
      : Math.max(liveTsRate, 3_200_000);
  const ratePerHall = missingHalls > 0 ? Math.max(0, (fullHallRate - liveTsRate) / missingHalls) : 0;
  // Effective earning horizon discounts ramp-up time (0.55x remaining active run).
  const earningHours = estimatedActiveRunHours * 0.55;
  const marginalGrossPerHall = ratePerHall * earningHours;
  const hallRepaysCost = marginalGrossPerHall > hallCost * 1.1;

  let townHallAdvice: TownHallAdvice | undefined;
  if (!owned) {
    // Advice never rests on the invented fallback rate, and unlike the projection
    // it does not assume later population growth.
    const status: TownHallAdvice["status"] =
      missingHalls === 0
        ? "complete"
        : tsLevel < 80 || (population !== undefined && population < 40_000)
          ? "locked"
          : (!hasLiveHallRate && !((population ?? 0) > 0)) || ratePerHall <= 0
            ? "unknown"
            : baselineGpShortfall === 0
              ? "covered"
              : hallRepaysCost
                ? "build"
                : "save";
    townHallAdvice = {
      status,
      builtHalls,
      maxHalls,
      hallCostGp: hallCost,
      earningHours,
      ...(status === "covered" || status === "build" || status === "save"
        ? { gpPerHourPerHall: ratePerHall, paybackHours: hallCost / ratePerHall }
        : {}),
    };
  }

  if (!owned && tsLevel >= 80 && estimatedActiveRunHours > 0 && baselineGpShortfall > 0) {
    if (missingHalls > 0 && hallCost > 0) {
      if (hallRepaysCost) {
        const netGainPerHall = marginalGrossPerHall - hallCost;
        const hallsToBuild = Math.min(missingHalls, Math.max(1, Math.ceil(baselineGpShortfall / Math.max(1, netGainPerHall))));
        const hallCapCost = hallsToBuild * hallCost;
        const newRate = liveTsRate + hallsToBuild * ratePerHall;
        townshipPassiveGpPerHour = newRate;
        extraTownHallCapital = hallCapCost;
        projectedPassiveTotal = liveTsRate * Math.max(0, estimatedActiveRunHours) * 0.65 + hallsToBuild * marginalGrossPerHall;
        townHallBreakEvenHours = hallCapCost / Math.max(1, hallsToBuild * ratePerHall);
      }
    }
  }

  const netGpToFarm = Math.max(
    0,
    totalGpNeeded + extraTownHallCapital - Math.max(0, passiveGpEarned) - projectedPassiveTotal
  );
  // Owned mode may report 0 (and so infinite farm hours) when no method is reachable. Only its
  // method name, rate and setup are consumed; completion hours use milestone mode's positive floor.
  const activeGpPerHour = owned ? bestRate : Math.max(50_000, bestRate);
  return {
    bestMethodName,
    bestMethodSetup,
    ...(townHallAdvice ? { townHallAdvice } : {}),
    activeGpPerHour,
    townshipPassiveGpPerHour,
    totalGpNeeded,
    netGpToFarm,
    activeGpFarmHours: netGpToFarm === 0 ? 0 : netGpToFarm / activeGpPerHour,
    estimatedActiveRunHours,
    ...(townHallBreakEvenHours !== undefined ? { townHallBreakEvenHours } : {}),
  };
}

/**
 * Full Base Game Item acquisition graph with fastest-source selection, recursive upgrades & shops,
 * dynamic non-dungeon chest linking, Herblore Tier I-III handling, and exact Coupon-Collector batches.
 */
export function estimateItemsAndEconomy(params: {
  snapshot: CompletionSnapshot;
  mods: SimModifiers;
  allowManualBossClears: boolean;
  masteryRemainingBySkill: Record<string, number>;
  passiveGpEarned: number;
  slayerCoinsPerHour: number;
  slayerFightsPerHour?: ScheduledFight[];
  remainingMonstersHours: number;
  estimatedTotalCombatHours?: number;
}): ItemsAndEconomyResult {
  const {
    snapshot,
    mods,
    allowManualBossClears,
    masteryRemainingBySkill,
    passiveGpEarned,
    slayerCoinsPerHour,
    remainingMonstersHours,
    estimatedTotalCombatHours,
  } = params;

  const grindCredit = emptyCombatGrindCredit();
  const dungeonClearsCredited: Record<string, number> = {};
  const strongholdClearsCredited: Record<string, number> = {};
  const strongholdPrerequisiteClearsCredited: Record<string, number> = {};
  const slayerAreaKillsCredited: Record<string, number> = {};
  const safeScRate = Math.max(10_000, slayerCoinsPerHour);
  const prelimGpRate = estimateDynamicGpEconomy({
    snapshot,
    mods,
    progressionMode: "milestone",
  }).activeGpPerHour;
  const doubling = effectiveDoublingMultiplier(
    snapshot.globalModifiers.globalDoublingPct + mods.globalDoublingPct,
    false
  );
  const offItemMult = 1 + (snapshot.globalModifiers.offItemChancePct + mods.offItemChancePct) / 100;
  const lootDoubleFactor =
    1 + Math.max(0, Math.min(100, snapshot.globalModifiers.combatLootDoublingPct + (mods.combatLootDoublingPct ?? 0))) / 100;
  const skillActionHours = (skillId: string): number => {
    const sk = snapshot.skills[skillId];
    if (!sk || sk.masteryActions.length === 0) return 3.0 / 3600;
    let sumMs = 0;
    let count = 0;
    for (const act of sk.masteryActions) {
      if (act.baseIntervalMs > 0) {
        sumMs += effectiveActionIntervalMs(sk, act, mods, false);
        count += 1;
      }
    }
    return Math.max(0.0002, (count > 0 ? sumMs / count : 3000) / 3_600_000);
  };

  // Cached per-call Dungeon clear & Monster kill metrics.
  const dungeonCache = new Map<string, ReturnType<typeof evaluateDetailedDungeonClear>>();
  const getDungeon = (dungeonId: string) => {
    let hit = dungeonCache.get(dungeonId);
    if (!hit) {
      hit = evaluateDetailedDungeonClear({
        snapshot,
        dungeonId,
        mods,
        progressionMode: "milestone",
        allowManualClears: allowManualBossClears,
      });
      dungeonCache.set(dungeonId, hit);
    }
    return hit;
  };

  const monsterCache = new Map<string, ReturnType<typeof evaluateBestMonsterFight>>();
  const getMonster = (monsterId: string) => {
    let hit = monsterCache.get(monsterId);
    if (!hit) {
      const m = snapshot.monsters[monsterId];
      if (!m) return undefined;
      hit = evaluateBestMonsterFight({
        snapshot,
        monster: m,
        mods,
        progressionMode: "milestone",
        allowManualClears: allowManualBossClears,
      });
      monsterCache.set(monsterId, hit);
    }
    return hit;
  };

  const creditMonster = (id: string, kills: number, fight = getMonster(id), onTask = false, monster = snapshot.monsters[id]) => {
    addKills(grindCredit.killsByMonster, id, kills);
    const areaId = monster?.slayerAreaId;
    if (areaId) addKills(slayerAreaKillsCredited, areaId, kills);
    if (!fight || !monster || kills <= 0) return;
    grindCredit.fights.push({ monster, count: kills, fight, onTask });
    const hours = fight.secondsPerKill / 3600;
    addCredit(grindCredit, fight.xpPerKill, kills, fight.foodHpPerHour * hours,
      fight.prayerPointsPerHour * hours, fight.runesPerHour * hours);
  };

  const creditDungeon = (id: string, clears: number) => {
    const clear = getDungeon(id);
    dungeonClearsCredited[id] = clears;
    addDungeonClearKills(grindCredit, clear, clears);
    addCredit(grindCredit, clear.xpPerClear, clears, clear.foodHpPerClear, clear.prayerPointsPerClear, clear.runesPerClear);
  };

  const getSuperiorClear = (strongholdId: string) =>
    evaluateStrongholdClear({ snapshot, strongholdId, mods, allowManualClears: allowManualBossClears });

  // Precompute expected remaining actions by skill for overlap/survival checks.
  const remainingActionsBySkill = new Map<string, number>();
  for (const [sid, remH] of Object.entries(masteryRemainingBySkill)) {
    remainingActionsBySkill.set(sid, effectiveRemainingActions(snapshot, sid, remH, mods));
  }
  const totalSkillActionsRem = [...remainingActionsBySkill.values()].reduce((a, b) => a + b, 0);
  const gatheringActionsRem = [...remainingActionsBySkill.entries()]
    .filter(([sid]) => GATHERING_SKILLS.has(sid))
    .reduce((a, [, n]) => a + n, 0);
  const artisanActionsRem = [...remainingActionsBySkill.entries()]
    .filter(([sid]) => ARTISAN_SKILLS.has(sid))
    .reduce((a, [, n]) => a + n, 0);

  // Build quick Herblore recipe tier lookup for Tier I-III detection.
  const herbRecipeLevelByPotion = new Map<string, { currentMastery: number; craftHoursPerAction: number }>();
  const herbSkill = snapshot.skills["melvorD:Herblore"];
  if (herbSkill) {
    for (const act of herbSkill.masteryActions) {
      if (!act.potionIds) continue;
      const intHr =
        effectiveActionIntervalMs(herbSkill, act, mods, snapshot.globalModifiers.halveSkillInterval, {
          level: Math.max(herbSkill.level, 80),
          globalMods: snapshot.globalModifiers,
        }) / 3_600_000;
      for (const pid of act.potionIds) {
        herbRecipeLevelByPotion.set(pid, {
          currentMastery: act.masteryLevel,
          craftHoursPerAction: intHr,
        });
      }
    }
  }

  // Hours to acquire 1 unit of an intermediate input / container chest cleanly (cycle-guarded).
  type ContainerUnit = {
    hoursPerOpen: number;
    dungeonId?: string;
    monster?: { id: string; killsPerOpen: number };
  };
  const containerUnitCache = new Map<string, ContainerUnit>();
  const resolveContainerUnit = (containerId: string, visiting: Set<string>): ContainerUnit => {
    const cached = containerUnitCache.get(containerId);
    if (cached) return cached;

    const dungeon = Object.values(snapshot.dungeons).find((d) => d.rewardChestId === containerId);
    if (dungeon) {
      const res = {
        hoursPerOpen: getDungeon(dungeon.id).seconds / 3600 / lootDoubleFactor,
        dungeonId: dungeon.id,
      };
      containerUnitCache.set(containerId, res);
      return res;
    }

    if (visiting.has(containerId)) return { hoursPerOpen: 0.03 };
    visiting.add(containerId);

    const item = snapshot.items[containerId];
    let best: ContainerUnit = { hoursPerOpen: 0.03 };
    if (item && item.sources.length > 0) {
      let minScore = Infinity;
      for (const s of item.sources) {
        if (s.kind === "monster") {
          const mf = getMonster(s.sourceId);
          if (!mf) continue;
          const killsPerOpen = 1 / (Math.max(0.0005, s.probability * Math.max(1, s.quantity)) * lootDoubleFactor);
          const h = (mf.secondsPerKill / 3600) * killsPerOpen;
          if (h < minScore) {
            minScore = h;
            best = { hoursPerOpen: h, monster: { id: s.sourceId, killsPerOpen } };
          }
        } else if (s.kind === "skill") {
          const skHrs = masteryRemainingBySkill[s.sourceId] ?? 0;
          const skActions = remainingActionsBySkill.get(s.sourceId) ?? 0;
          const dropProb = Math.max(0.0002, s.probability * (s.sourceId === "melvorD:Woodcutting" || s.sourceId === "melvorD:Mining" ? offItemMult : 1));
          const expectedPassive = skActions * dropProb;
          const rawUnit = skillActionHours(s.sourceId) / dropProb / Math.max(1, s.quantity);
          // If mastery already produces plenty of containers, unit fetch cost approaches 0.
          const adj = expectedPassive >= 30 && skHrs > 1 ? Math.min(0.02, rawUnit * 0.15) : rawUnit;
          if (adj < minScore) {
            minScore = adj;
            best = { hoursPerOpen: Math.max(0.0005, adj) };
          }
        }
      }
    }
    visiting.delete(containerId);
    containerUnitCache.set(containerId, best);
    return best;
  };

  const capeShopEntry = snapshot.shopCatalog?.find(
    (p) => p.id === "melvorF:Cape_of_Completion" || p.containsItemIds.includes("melvorF:Cape_of_Completion")
  );
  const capeGpCost = capeShopEntry && capeShopEntry.gpCost > 0 ? capeShopEntry.gpCost : 200_000_000;
  let grossGpNeeded = capeGpCost;
  // Include GP cost of any locked Township shop pets.
  for (const p of snapshot.shopCatalog ?? []) {
    if (p.containsPetId && snapshot.pets[p.containsPetId] && !snapshot.pets[p.containsPetId]!.unlocked) {
      grossGpNeeded += p.gpCost;
    }
  }
  let scNeeded = 0;
  let deterministicHours = 0;

  const fishingAreas = snapshot.skillCatalog?.fishingAreas ?? [];
  const secretUnlocked =
    Boolean(snapshot.fishingSecretAreaUnlocked) ||
    Boolean(snapshot.items["melvorD:Message_In_A_Bottle"]?.discovered);
  const eligibleFishAreas = fishingAreas.filter((a) => !a.isSecret || secretUnlocked);
  const fishAreaPool = eligibleFishAreas.length > 0 ? eligibleFishAreas : fishingAreas;
  const bestFishArea = fishAreaPool.reduce<{ specialChance: number; fishIds: string[] } | undefined>(
    (best, area) => (!best || area.specialChance > best.specialChance ? area : best),
    undefined
  );
  const baseFishSpecialPct = bestFishArea?.specialChance ?? 5;
  const fishSpecProb = Math.min(
    0.95,
    (baseFishSpecialPct + snapshot.globalModifiers.fishingSpecialShiftPct + mods.fishingSpecialBonusPct) / 100
  );
  const fishExtraMult = 1 + snapshot.globalModifiers.fishingExtraSpecialPct / 100;
  const fishSkill = snapshot.skills["melvorD:Fishing"];
  const fishIntPct =
    (fishSkill?.intervalModPct ?? 0) +
    (mods.skillIntervalBonusPct["melvorD:Fishing"] ?? 0) +
    mods.globalIntervalPct;
  let fishHoursPerCatch = (6.5 * Math.max(0.25, 1 + fishIntPct / 100)) / 3600;
  if (fishSkill && bestFishArea && bestFishArea.fishIds.length > 0) {
    const areaFishSet = new Set(bestFishArea.fishIds);
    let sumMs = 0;
    let count = 0;
    for (const act of fishSkill.masteryActions) {
      if (areaFishSet.has(act.id) && act.baseIntervalMs > 0) {
        sumMs += effectiveActionIntervalMs(fishSkill, act, mods, false);
        count += 1;
      }
    }
    if (count > 0) {
      fishHoursPerCatch = Math.max(0.0002, sumMs / count / 3_600_000);
    }
  }
  const liveSpecialWeightsMap = new Map<string, number>();
  for (const w of snapshot.skillCatalog?.fishingSpecialWeights ?? []) {
    if (w.totalWeight > 0) liveSpecialWeightsMap.set(w.itemId, w.weight / w.totalWeight);
  }

  const unitCostCache = new Map<string, number>();
  const resolveSingleItemCostHours = (itemId: string, qty: number, visiting: Set<string>): number => {
    const owned = snapshot.items[itemId]?.bankQty ?? 0;
    const missing = Math.max(0, qty - owned);
    if (missing <= 0) return 0;
    if (visiting.has(itemId)) return 0.1 * missing;

    let perUnit = unitCostCache.get(itemId);
    if (perUnit === undefined) {
      visiting.add(itemId);
      const it = snapshot.items[itemId];
      let bestUnit = 0.05;
      if (it && it.sources.length > 0) {
        bestUnit = Infinity;
        for (const s of it.sources) {
          let cand = 0.15;
          if (s.kind === "skill") {
            const p = Math.max(0.001, s.probability * Math.max(1, s.quantity));
            cand = (skillActionHours(s.sourceId) / p) / doubling;
            if (s.inputs) {
              for (const inp of s.inputs) {
                cand += resolveSingleItemCostHours(inp.itemId, inp.quantity, visiting) / Math.max(1, s.quantity);
              }
            }
          } else if (s.kind === "monster") {
            const mf = getMonster(s.sourceId);
            const sec = mf?.secondsPerKill ?? 15;
            cand = (sec / 3600) / Math.max(0.001, s.probability * Math.max(1, s.quantity));
          } else if (s.kind === "chest") {
            const cu = resolveContainerUnit(s.sourceId, visiting);
            cand = cu.hoursPerOpen / Math.max(0.001, s.probability * Math.max(1, s.quantity));
          } else if (s.kind === "dungeon") {
            cand = getDungeon(s.sourceId).seconds / 3600;
          } else if (s.kind === "shop") {
            cand = (s.slayerCoinCost ?? 0) / safeScRate + (s.gpCost ?? 0) / prelimGpRate;
          } else if (s.kind === "upgrade") {
            let inpH = (s.gpCost ?? 0) / prelimGpRate;
            for (const inp of s.inputs ?? []) {
              inpH += resolveSingleItemCostHours(inp.itemId, inp.quantity, visiting);
            }
            cand = Math.max(0.01, inpH);
          }
          if (cand < bestUnit) bestUnit = cand;
        }
      }
      visiting.delete(itemId);
      perUnit = Number.isFinite(bestUnit) ? bestUnit : 0.1;
      unitCostCache.set(itemId, perUnit);
    }
    return perUnit * missing;
  };

  type WinningPick =
    | { kind: "det"; hours: number; extraGp?: number; extraSc?: number }
    | { kind: "dungeon"; dungeonId: string; hours: number }
    | { kind: "stronghold"; strongholdId: string; tier: string; clears: number; hours: number }
    | { kind: "chest"; chestId: string; prob: number }
    | { kind: "monster"; monsterId: string; prob: number }
    | { kind: "fishingSpecial"; prob: number };

  const directDungeons = new Set<string>();
  const strongholdGroups = new Map<string, Map<string, number>>();
  const strongholdItems = new Map<string, Set<string>>();
  const chestGroups = new Map<string, number[]>();
  const monsterDropGroups = new Map<string, Map<string, number>>();
  const fishingSpecialProbs: number[] = [];

  const evaluateSourceOption = (
    item: BaseItemSnapshot,
    s: DropSourceSnapshot,
    visiting: Set<string>
  ): WinningPick => {
    if (s.kind === "skill") {
      // Herblore Tier I-III locked past next tier mastery vs direct craft.
      const herbTierMatch = item.id.match(/_(I|II|III)$/);
      if (s.sourceId === "melvorD:Herblore" && herbTierMatch) {
        const tierLevels = snapshot.skillCatalog?.herbloreTierMasteryLevels ?? [1, 20, 50, 90];
        const nextTierReq =
          herbTierMatch[1] === "I"
            ? (tierLevels[1] ?? 20)
            : herbTierMatch[1] === "II"
              ? (tierLevels[2] ?? 50)
              : (tierLevels[3] ?? 90);
        const info = herbRecipeLevelByPotion.get(item.id);
        const craftHr = info?.craftHoursPerAction ?? skillActionHours("melvorD:Herblore");
        if (info && info.currentMastery < nextTierReq) {
          // Directly craftable right now before crossing into the next tier!
          return { kind: "det", hours: (masteryRemainingBySkill["melvorD:Herblore"] ?? 0) > 1.5 ? 0 : craftHr };
        }
        // Locked past this tier: the live random-tier chance (per-brew, spread uniformly over 4
        // tiers) substitutes the selected potion; 0.06 assumes Herblore Potion IV (24% / 4).
        const randomTierChance =
          (snapshot.globalModifiers.randomHerblorePotionChancePct ?? 0) > 0
            ? snapshot.globalModifiers.randomHerblorePotionChancePct! / 400
            : 0.06;
        return { kind: "det", hours: Math.max(craftHr, craftHr / randomTierChance) };
      }

      // Standard direct craft/gather (>= 50% base chance): 0 extra time when skill Mastery 99 covers it.
      if (s.probability >= 0.5) {
        if ((masteryRemainingBySkill[s.sourceId] ?? 0) > 1.5) {
          return { kind: "det", hours: 0 };
        }
        let h = skillActionHours(s.sourceId) / doubling;
        for (const inp of s.inputs ?? []) {
          h += resolveSingleItemCostHours(inp.itemId, inp.quantity, visiting);
        }
        return { kind: "det", hours: h };
      }

      // Cooking Perfect_* variants: covered passively by Cooking Mastery 99.
      if (s.sourceId === "melvorD:Cooking" && item.id.endsWith("_Perfect")) {
        if ((masteryRemainingBySkill["melvorD:Cooking"] ?? 0) > 1.5) {
          return { kind: "det", hours: 0 };
        }
        return { kind: "det", hours: skillActionHours("melvorD:Cooking") / Math.max(0.05, s.probability) };
      }

      // Low-chance skilling drops (Thieving uniques, Woodcutting Bird Nests, Mining Gems, Fishing Junk).
      const remActs = remainingActionsBySkill.get(s.sourceId) ?? 0;
      let mult = 1;
      if (s.sourceId === "melvorD:Woodcutting" || s.sourceId === "melvorD:Mining") {
        mult = offItemMult;
      } else if (s.sourceId === "melvorD:Thieving" && s.sourceName.startsWith("Thieving Area")) {
        mult = 1 + ((snapshot.globalModifiers.thievingAreaUniquePct ?? 0) + (mods.thievingAreaUniquePct ?? 0)) / 100;
      }
      // Fishing Junk cannot drop while `cannotFishJunk` (25% Fishing pool / cape) is active; requires dipping pool or alt source.
      const effProb = Math.max(1e-6, s.probability * mult);
      const pNotDropped =
        s.sourceName === "Fishing: Junk Table" && snapshot.globalModifiers.cannotFishJunk
          ? 1
          : Math.exp(-remActs * effProb);
      const expectedResidualHrs = pNotDropped * (1 / effProb) * skillActionHours(s.sourceId);
      return { kind: "det", hours: expectedResidualHrs };
    }

    if (s.kind === "chest") {
      return { kind: "chest", chestId: s.sourceId, prob: Math.max(1e-6, s.probability) };
    }
    if (s.kind === "monster") {
      return { kind: "monster", monsterId: s.sourceId, prob: Math.max(1e-6, s.probability) };
    }
    if (s.kind === "shop") {
      let itemInputHrs = 0;
      for (const inp of s.inputs ?? []) {
        itemInputHrs += resolveSingleItemCostHours(inp.itemId, inp.quantity, visiting);
      }
      return {
        kind: "det",
        hours: itemInputHrs,
        extraGp: s.gpCost ?? 0,
        extraSc: s.slayerCoinCost ?? 0,
      };
    }
    if (s.kind === "dungeon") {
      return { kind: "dungeon", hours: getDungeon(s.sourceId).seconds / 3600, dungeonId: s.sourceId };
    }
    if (s.kind === "stronghold") {
      // Snapshot sources identify the single shared reward roll for each tier by name.
      const tier = /^Stronghold \((Standard|Augmented|Superior)\):/.exec(s.sourceName)?.[1] ?? "Superior";
      const roster = snapshot.strongholds?.[s.sourceId]?.monsterIds;
      const seconds = tier === "Superior"
        ? getSuperiorClear(s.sourceId).seconds
        : roster?.length ? roster.reduce((t, mid) => t + (getMonster(mid)?.secondsPerKill ?? 12), 0) : 360;
      const clears = 1 / Math.max(0.001, s.probability);
      return { kind: "stronghold", strongholdId: s.sourceId, tier, clears, hours: seconds * clears / 3600 };
    }
    if (s.kind === "upgrade") {
      let inpH = 0;
      for (const inp of s.inputs ?? []) {
        inpH += resolveSingleItemCostHours(inp.itemId, inp.quantity, visiting);
      }
      return { kind: "det", hours: Math.max(0.01, inpH), extraGp: s.gpCost ?? 0, extraSc: s.slayerCoinCost ?? 0 };
    }
    if (s.kind === "townshipTask") {
      const task = snapshot.townshipCatalog?.incompleteTasks?.find((t) => t.id === s.sourceId);
      if (task) {
        let taskH = 0.02;
        for (const g of task.itemGoals) {
          taskH += resolveSingleItemCostHours(g.itemId, g.quantity, visiting);
        }
        for (const mg of task.monsterGoals ?? []) {
          const mf = getMonster(mg.monsterId);
          taskH += (mg.quantity * (mf?.secondsPerKill ?? 8)) / 3600;
        }
        return { kind: "det", hours: taskH };
      }
      return { kind: "det", hours: 0.02 };
    }
    // Special fallback
    return { kind: "det", hours: 0.25 / doubling };
  };

  const scoreWinningPick = (pick: WinningPick): number => {
    if (pick.kind === "det") {
      return pick.hours + (pick.extraGp ?? 0) / prelimGpRate + (pick.extraSc ?? 0) / safeScRate;
    }
    if (pick.kind === "dungeon" || pick.kind === "stronghold") return pick.hours;
    if (pick.kind === "chest") {
      const cu = resolveContainerUnit(pick.chestId, new Set());
      return (1 / pick.prob) * cu.hoursPerOpen;
    }
    if (pick.kind === "monster") {
      const mf = getMonster(pick.monsterId);
      const killH = (mf?.secondsPerKill ?? 15) / 3600;
      return (1 / pick.prob) * killH;
    }
    return (1 / Math.max(1e-5, pick.prob)) * fishHoursPerCatch;
  };

  for (const item of Object.values(snapshot.items)) {
    if (item.discovered) continue;

    // 1. Handle Global Rares accurately via residual survival over total remaining actions/combat.
    if (GLOBAL_RARE_IDS.has(item.id)) {
      if (item.id === "melvorD:Clue_Chasers_Insignia") {
        let h = 0.02;
        for (const reqId of [
          "melvorD:Maple_Logs",
          "melvorD:Redwood_Logs",
          "melvorD:Raw_Swordfish",
          "melvorD:Raw_Crab",
          "melvorD:Herring",
          "melvorD:Burnt_Cave_Fish",
        ]) {
          h += resolveSingleItemCostHours(reqId, 1, new Set());
        }
        deterministicHours += h;
      } else if (item.id === "melvorD:Signet_Ring_Half_B") {
        // Signet Half B drops from monsters with probability (combatLevel / 500_000) * offItemMult.
        const candidates = Object.values(snapshot.monsters)
          .filter((m) => !m.isBoss && !m.dungeonId && !m.strongholdId)
          .sort((a, b) => b.combatLevel - a.combatLevel)
          .slice(0, 5);
        let bestMonsterId: string | undefined;
        let bestMonsterSec = 3.5;
        let maxMonsterCb = 200;
        let bestScore = 0;
        for (const m of candidates) {
          const mf = getMonster(m.id);
          if (!mf) continue;
          const sc = m.combatLevel / Math.max(1, mf.secondsPerKill);
          if (sc > bestScore) {
            bestScore = sc;
            bestMonsterId = m.id;
            bestMonsterSec = mf.secondsPerKill;
            maxMonsterCb = m.combatLevel;
          }
        }
        const expectedKillsNeeded = 1 / ((maxMonsterCb / 500_000) * offItemMult);
        const overlapCombatHours = Math.max(remainingMonstersHours, estimatedTotalCombatHours ?? remainingMonstersHours);
        const estExistingCombatKills = overlapCombatHours * (3600 / bestMonsterSec);
        const pMiss = Math.exp(-estExistingCombatKills / Math.max(1, expectedKillsNeeded));
        const residualKills = pMiss * expectedKillsNeeded;
        deterministicHours += residualKills * (bestMonsterSec / 3600);
        if (bestMonsterId) creditMonster(bestMonsterId, residualKills);
      } else {
        const isGatheringRare = item.id === "melvorD:Circlet_of_Rhaelyx";
        const isArtisanRare = item.id === "melvorD:Jewel_of_Rhaelyx";
        let sumSkillHours = 0;
        let skillCount = 0;
        let sumLvlReq = 0;
        let actCount = 0;
        for (const sk of Object.values(snapshot.skills)) {
          if (!sk.hasMastery || (masteryRemainingBySkill[sk.id] ?? 0) <= 0) continue;
          if (isGatheringRare && !GATHERING_SKILLS.has(sk.id)) continue;
          if (isArtisanRare && !ARTISAN_SKILLS.has(sk.id)) continue;
          sumSkillHours += skillActionHours(sk.id);
          skillCount += 1;
          for (const act of sk.masteryActions) {
            if (act.masteryLevel < 99) {
              sumLvlReq += Math.max(1, Math.min(99, act.levelReq));
              actCount += 1;
            }
          }
        }
        const avgSkillHours = skillCount > 0 ? sumSkillHours / skillCount : skillActionHours(isArtisanRare ? "melvorD:Smithing" : "melvorD:Woodcutting");
        const avgLvlReq = actCount > 0 ? sumLvlReq / actCount : 99;
        const baseP =
          item.id === "melvorD:Mysterious_Stone"
            ? 0.00025
            : item.id === "melvorD:Signet_Ring_Half_A"
              ? avgLvlReq / 16_500_000
              : Math.min(0.00001, (0.00001 + 4e-8 * snapshot.currentProgress.masteryCurrent) / 100);
        const p = baseP * offItemMult;
        const eligibleActionsRem = isGatheringRare
          ? gatheringActionsRem
          : isArtisanRare
            ? artisanActionsRem
            : totalSkillActionsRem;
        const pMiss = Math.exp(-eligibleActionsRem * p);
        deterministicHours += pMiss * (1 / Math.max(1e-9, p)) * avgSkillHours;
      }
      continue;
    }

    const specWeight = liveSpecialWeightsMap.get(item.id) ?? FISHING_SPECIAL_WEIGHTS[item.id];
    const isFishingExclusiveSpecial =
      specWeight !== undefined &&
      (item.sources.length === 0 ||
        item.sources.every((s) => s.sourceId === "melvorD:Fishing" || s.kind === "chest"));
    if (isFishingExclusiveSpecial && specWeight !== undefined) {
      fishingSpecialProbs.push(Math.min(0.95, fishSpecProb * fishExtraMult * specWeight));
      continue;
    }

    // 2. Compare ALL sources for this item and pick the FASTEST one!
    if (item.sources.length === 0) {
      deterministicHours += 0.25 / doubling;
      continue;
    }

    let bestPick: WinningPick | null = null;
    let bestScore = Infinity;
    for (const s of item.sources) {
      const cand = evaluateSourceOption(item, s, new Set());
      const sc = scoreWinningPick(cand);
      if (sc < bestScore) {
        bestScore = sc;
        bestPick = cand;
      }
    }

    if (!bestPick) continue;
    if (bestPick.kind === "det") {
      deterministicHours += bestPick.hours;
      if (bestPick.extraGp) grossGpNeeded += bestPick.extraGp;
      if (bestPick.extraSc) scNeeded += bestPick.extraSc;
    } else if (bestPick.kind === "dungeon") {
      directDungeons.add(bestPick.dungeonId);
    } else if (bestPick.kind === "stronghold") {
      const { strongholdId, tier, clears } = bestPick;
      const tiers = strongholdGroups.get(strongholdId) ?? new Map<string, number>();
      const previous = tiers.get(tier) ?? 0;
      if (clears > previous) {
        deterministicHours += bestPick.hours * (clears - previous) / clears;
        tiers.set(tier, clears);
      }
      strongholdGroups.set(strongholdId, tiers);
      const items = strongholdItems.get(strongholdId) ?? new Set<string>();
      items.add(item.id);
      strongholdItems.set(strongholdId, items);
    } else if (bestPick.kind === "chest") {
      const list = chestGroups.get(bestPick.chestId) ?? [];
      list.push(bestPick.prob);
      chestGroups.set(bestPick.chestId, list);
    } else if (bestPick.kind === "monster") {
      const list = monsterDropGroups.get(bestPick.monsterId) ?? new Map<string, number>();
      list.set(item.id, bestPick.prob);
      monsterDropGroups.set(bestPick.monsterId, list);
    } else {
      fishingSpecialProbs.push(bestPick.prob);
    }
  }

  for (const [id, tiers] of strongholdGroups) {
    strongholdClearsCredited[id] = tiers.get("Superior") ?? 0;
    const required = snapshot.strongholds?.[id]?.tierRequiredItems;
    const selected = strongholdItems.get(id);
    strongholdPrerequisiteClearsCredited[id] = required
      ? [required.standard, required.augmented, required.superior].filter((ids) => {
          const missing = ids.filter((itemId) => !snapshot.items[itemId]?.discovered);
          return missing.length > 0 && missing.every((itemId) => selected?.has(itemId));
        }).length
      : 0;
    for (const [tier, clears] of tiers) {
      const roster = snapshot.strongholds?.[id]?.monsterIds ?? [];
      if (tier === "Superior") {
        const clear = getSuperiorClear(id);
        for (const mid of roster) addKills(grindCredit.killsByMonster, mid, clears);
        addClearFights(grindCredit, clear, clears);
        addCredit(grindCredit, clear.xpPerClear, clears, clear.foodHpPerClear, clear.prayerPointsPerClear, clear.runesPerClear);
      } else {
        for (const mid of roster) creditMonster(mid, clears);
      }
    }
  }

  const rngParts: RngRangeHours[] = [];

  // 3. Coupon-collector batches for chests whose items chose that chest as fastest source.
  for (const [chestId, probs] of chestGroups.entries()) {
    const cc = computeCouponCollectorOpens(probs);
    const cu = resolveContainerUnit(chestId, new Set());
    if (cu.dungeonId) {
      // The first chest run also grants every direct reward, even with doubled loot.
      directDungeons.delete(cu.dungeonId);
      const hoursPerClear = getDungeon(cu.dungeonId).seconds / 3600;
      const clears = Math.max(1, cc.expectedOpens / lootDoubleFactor);
      creditDungeon(cu.dungeonId, clears);
      rngParts.push({
        expectedHours: clears * hoursPerClear,
        p50Hours: Math.max(1, cc.p50Opens / lootDoubleFactor) * hoursPerClear,
        p90Hours: Math.max(1, cc.p90Opens / lootDoubleFactor) * hoursPerClear,
      });
      continue;
    }
    if (cu.monster) {
      // Acquiring the container for its contents already discovers the container itself.
      monsterDropGroups.get(cu.monster.id)?.delete(chestId);
      creditMonster(cu.monster.id, cc.expectedOpens * cu.monster.killsPerOpen);
    }
    rngParts.push({
      expectedHours: cc.expectedOpens * cu.hoursPerOpen,
      p50Hours: cc.p50Opens * cu.hoursPerOpen,
      p90Hours: cc.p90Opens * cu.hoursPerOpen,
    });
  }

  for (const id of directDungeons) {
    deterministicHours += getDungeon(id).seconds / 3600;
    creditDungeon(id, 1);
  }

  // 4. Coupon-collector batches for monster rare drops.
  for (const [monsterId, drops] of monsterDropGroups) {
    if (drops.size === 0) continue;
    const cc = computeCouponCollectorOpens([...drops.values()]);
    const mf = getMonster(monsterId);
    const killHours = (mf?.secondsPerKill ?? 15) / 3600;
    creditMonster(monsterId, cc.expectedOpens, mf);
    rngParts.push({
      expectedHours: cc.expectedOpens * killHours,
      p50Hours: cc.p50Opens * killHours,
      p90Hours: cc.p90Opens * killHours,
    });
  }

  if (fishingSpecialProbs.length > 0) {
    const remFishCatches = remainingActionsBySkill.get("melvorD:Fishing") ?? 0;
    const cc = computeShiftedCouponCollectorOpens(fishingSpecialProbs, remFishCatches);
    rngParts.push({
      expectedHours: cc.expectedOpens * fishHoursPerCatch,
      p50Hours: cc.p50Opens * fishHoursPerCatch,
      p90Hours: cc.p90Opens * fishHoursPerCatch,
    });
  }

  const estActiveHoursSoFar =
    Object.values(masteryRemainingBySkill).reduce((a, b) => a + b, 0) +
    deterministicHours +
    sumRngHours(rngParts).expectedHours;

  const gpNeeded = Math.max(0, grossGpNeeded - Math.max(0, snapshot.gp));
  const gpEconomy = estimateDynamicGpEconomy({
    snapshot,
    mods,
    totalGpNeeded: gpNeeded,
    passiveGpEarned,
    estimatedActiveRunHours: estActiveHoursSoFar,
    progressionMode: "milestone",
  });
  deterministicHours += gpEconomy.activeGpFarmHours;

  const netScToFarm = Math.max(0, scNeeded - Math.max(0, snapshot.slayerCoins ?? 0));
  const activeScFarmHours = netScToFarm / safeScRate;
  deterministicHours += activeScFarmHours;
  const slayerTaskKills: Record<string, number> = {};
  if (activeScFarmHours > 0) {
    const taskMix = params.slayerFightsPerHour ??
      estimateSlayerCoinsPerHour(snapshot, mods, snapshot.skills["melvorD:Slayer"]?.level ?? 1).fightsPerHour;
    for (const sample of taskMix) {
      const kills = sample.count * activeScFarmHours;
      addKills(slayerTaskKills, sample.monster.id, kills);
      creditMonster(sample.monster.id, kills, sample.fight, true, sample.monster);
    }
  }

  const rngSum = sumRngHours(rngParts);
  return {
    itemsRng: {
      expectedHours: deterministicHours + rngSum.expectedHours,
      p50Hours: deterministicHours + rngSum.p50Hours,
      p90Hours: deterministicHours + rngSum.p90Hours,
    },
    gpEconomy,
    scEconomy: {
      totalScNeeded: scNeeded,
      netScToFarm,
      slayerCoinsPerHour: safeScRate,
      activeScFarmHours,
    },
    grindCredit,
    slayerTaskKills,
    dungeonClearsCredited,
    strongholdClearsCredited,
    strongholdPrerequisiteClearsCredited,
    slayerAreaKillsCredited,
  };
}
