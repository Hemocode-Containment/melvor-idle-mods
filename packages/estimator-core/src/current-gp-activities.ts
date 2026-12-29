import {
  GEM_GLOVES_GP_PER_CHARGE,
  GEM_GLOVES_SETUP,
  economyCurrencyGainMultiplier,
  economySkillDoubling,
  thievingEconomyCycle,
  thievingEconomyIntervalMs,
} from "./skilling-economy-rates.ts";
import {
  actionDoublingMultiplier,
  emptySimModifiers,
  type SimModifiers,
} from "./mastery-sim.ts";
import {
  NORMAL_RESISTANCE_CAP_PCT,
  modifyXp,
  summoningTabletUseXp,
  thievingGpPerSuccess,
} from "./rates.ts";
import {
  resolveCurrentFoodInput,
  selectCurrentFoodPlans,
} from "./current-combat-methods.ts";
import {
  fishingActionBatch,
  miningActionBatch,
  miningGemDropTable,
} from "./current-skill-methods.ts";
import { addQuantities, SUPPLY_EPSILON, type CurrentMethod, type Quantities } from "./current-method-model.ts";
import type {
  CompletionSnapshot,
  EstimatorConfig,
  MasteryActionSnapshot,
  SkillSnapshot,
} from "./types.ts";

const THIEVING_ID = "melvorD:Thieving";
const FISHING_ID = "melvorD:Fishing";
const MINING_ID = "melvorD:Mining";
const SUMMONING_ID = "melvorD:Summoning";

interface ThievingTarget {
  area: string;
  maxHit: number;
}

/** Verified v1.3.1 Base Game Thieving targets (wiki `Thieving`/target tables). */
const THIEVING_TARGETS: Readonly<Record<string, ThievingTarget>> = {
  Man: { area: "Low Town", maxHit: 22 },
  Woman: { area: "Low Town", maxHit: 32 },
  Golbin: { area: "Golbin Village", maxHit: 40 },
  "Bandit Thug": { area: "Bandit Hideout", maxHit: 54 },
  "Golbin Chief": { area: "Golbin Village", maxHit: 101 },
  Marauder: { area: "Bandit Hideout", maxHit: 68 },
  "Assistant Cook": { area: "Banquet", maxHit: 86 },
  Merchant: { area: "Farmer's Market", maxHit: 97 },
  Chef: { area: "Banquet", maxHit: 108 },
  "Bob the Farmer": { area: "Farmer's Market", maxHit: 137 },
  "Dock Hand": { area: "Port of Lemvor", maxHit: 119 },
  Troll: { area: "Cave of Giants", maxHit: 151 },
  Fisherman: { area: "Port of Lemvor", maxHit: 101 },
  Cyclops: { area: "Cave of Giants", maxHit: 173 },
  Lumberjack: { area: "Outskirts", maxHit: 155 },
  Squire: { area: "Fort", maxHit: 169 },
  Miner: { area: "Outskirts", maxHit: 180 },
  Acolyte: { area: "Wizard Tower", maxHit: 162 },
  "Court Jester": { area: "Royal Castle", maxHit: 198 },
  Wizard: { area: "Wizard Tower", maxHit: 216 },
  Knight: { area: "Fort", maxHit: 241 },
  Princess: { area: "Royal Castle", maxHit: 266 },
  King: { area: "Royal Castle", maxHit: 306 },
};

interface LootDrop {
  itemId: string;
  probability: number;
  quantity: number;
  requiresLevel?: number;
}

interface ThievingLootIndex {
  common: Map<string, LootDrop[]>;
  unique: Map<string, LootDrop[]>;
  area: Map<string, LootDrop[]>;
  general: LootDrop[];
}

interface ThievingLootEntry extends LootDrop {
  isCommon: boolean;
}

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

function indexThievingLoot(snapshot: CompletionSnapshot): ThievingLootIndex {
  const common = new Map<string, LootDrop[]>();
  const unique = new Map<string, LootDrop[]>();
  const area = new Map<string, LootDrop[]>();
  const general: LootDrop[] = [];
  const push = (map: Map<string, LootDrop[]>, key: string, drop: LootDrop) => {
    const list = map.get(key);
    if (list) list.push(drop);
    else map.set(key, [drop]);
  };
  for (const item of Object.values(snapshot.items)) {
    for (const source of item.sources) {
      if (source.kind !== "skill" || source.sourceId !== THIEVING_ID) continue;
      const drop: LootDrop = {
        itemId: item.id,
        probability: source.probability,
        quantity: source.quantity,
        ...(source.requiresLevel !== undefined ? { requiresLevel: source.requiresLevel } : {}),
      };
      const name = source.sourceName;
      if (name === "Thieving: General rare drop") {
        general.push(drop);
      } else if (name.startsWith("Thieving Unique: ")) {
        push(unique, name.slice("Thieving Unique: ".length), drop);
      } else if (name.startsWith("Thieving: ")) {
        push(common, name.slice("Thieving: ".length), drop);
      } else if (name.startsWith("Thieving Area (")) {
        const end = name.indexOf(")");
        if (end > "Thieving Area (".length) push(area, name.slice("Thieving Area (".length, end), drop);
      }
    }
  }
  return { common, unique, area, general };
}

function summoningFamiliar(snapshot: CompletionSnapshot, id: string): FamiliarInfo | undefined {
  const sum = snapshot.skills[SUMMONING_ID];
  if (!sum?.unlocked) return undefined;
  const suffix = id.split(":")[1] ?? id;
  const action = sum.masteryActions.find(
    (candidate) =>
      candidate.id === id ||
      candidate.productId === id ||
      candidate.id.endsWith(`:${suffix}`)
  );
  if (!action) return undefined;
  const productId =
    action.productId ??
    `melvorF:Summoning_Familiar_${action.name.replace(/[^A-Za-z0-9]/g, "_")}`;
  return { action, productId, level: action.levelReq };
}

function resolveSummoningSynergy(
  snapshot: CompletionSnapshot,
  key: string,
  primaryId: string,
  secondaryId: string,
  mods: SimModifiers
): SynergyInfo | undefined {
  const sum = snapshot.skills[SUMMONING_ID];
  if (!sum?.unlocked) return undefined;
  const unlocked =
    (snapshot.unlockedSummoningSynergies ?? []).includes(key) ||
    (mods.unlockedSynergyKeys?.has(key) ?? false);
  if (!unlocked) return undefined;
  const primary = summoningFamiliar(snapshot, primaryId);
  const secondary = summoningFamiliar(snapshot, secondaryId);
  if (!primary || !secondary) return undefined;
  const minimumLevel = Math.max(primary.level, secondary.level);
  if (minimumLevel > sum.level) return undefined;
  return { primary, secondary, minimumLevel };
}

function summoningSynergyUse(
  snapshot: CompletionSnapshot,
  synergy: SynergyInfo,
  intervalMs: number,
  primaryCharges: number,
  secondaryCharges: number,
  mods: SimModifiers
): { inputs: Quantities; xp: number } {
  const sum = snapshot.skills[SUMMONING_ID];
  if (!sum) return { inputs: {}, xp: 0 };
  const preservePct =
    (snapshot.globalModifiers.summoningChargePreservationPct ?? 0) +
    (mods.summoningChargePreservationPct ?? 0);
  const preserved = Math.min(0.8, Math.max(0, preservePct / 100));
  const primaryUsed = primaryCharges * (1 - preserved);
  const secondaryUsed = secondaryCharges * (1 - preserved);
  const inputs: Record<string, number> = {};
  addQuantities(inputs, { [synergy.primary.productId]: primaryUsed }, 1);
  addQuantities(inputs, { [synergy.secondary.productId]: secondaryUsed }, 1);
  const baseXp =
    summoningTabletUseXp(synergy.primary.level, intervalMs) * primaryUsed +
    summoningTabletUseXp(synergy.secondary.level, intervalMs) * secondaryUsed;
  const xpPct =
    sum.xpModPct +
    mods.globalSkillXpPct +
    mods.nonCombatSkillXpPct +
    (mods.skillXpBonusPct[SUMMONING_ID] ?? 0);
  return {
    inputs,
    xp: modifyXp(baseXp, xpPct, snapshot.globalModifiers.halveSkillXp),
  };
}

function thievingBaseXp(
  snapshot: CompletionSnapshot,
  skill: SkillSnapshot,
  act: MasteryActionSnapshot,
  mods: SimModifiers
): number {
  const xpPct =
    skill.xpModPct +
    mods.globalSkillXpPct +
    mods.nonCombatSkillXpPct +
    (mods.skillXpBonusPct[skill.id] ?? 0);
  return modifyXp(act.baseXp, xpPct, snapshot.globalModifiers.halveSkillXp);
}

interface ThievingFailureProfile {
  lethal: boolean;
  idleSafe: boolean;
  manualReason?: string;
  maxHitAfterDr: number;
  expectedDamagePerSuccess: number;
  autoEatThresholdHp: number;
}

/**
 * Verified v1.3.1 failure profile: uniform 1..maxHit rolls, floor DR for Melvor-realm NPCs,
 * stun avoidance prevents both stun and damage, and Auto Eat is safe only when the post-DR
 * hit fits the Auto Eat threshold while staying strictly below maximum HP.
 */
function thievingFailureProfile(
  snapshot: CompletionSnapshot,
  target: ThievingTarget | undefined,
  successRate: number,
  mods: SimModifiers
): ThievingFailureProfile {
  const effectiveMaxHp = Math.max(100, snapshot.combat?.maxHitpoints ?? 100);
  const autoEatPct = Math.max(
    0,
    (snapshot.combat?.autoEatThresholdPct ?? 0) + mods.autoEatBonusPct
  );
  const autoEatThresholdHp =
    (effectiveMaxHp * Math.min(100, autoEatPct)) / 100;
  if (!target || !(target.maxHit > 0)) {
    return {
      lethal: false,
      idleSafe: true,
      maxHitAfterDr: 0,
      expectedDamagePerSuccess: 0,
      autoEatThresholdHp,
    };
  }
  const drCap =
    snapshot.combat?.damageReductionCapPct ?? NORMAL_RESISTANCE_CAP_PCT;
  const reductionPct = Math.max(
    0,
    Math.min(
      drCap,
      (snapshot.combat?.damageReductionPct ?? 0) + (mods.damageReductionPct ?? 0)
    )
  );
  const damageKeep = Math.max(0, 1 - reductionPct / 100);
  const hitCount = Math.max(0, Math.floor(target.maxHit));
  const maxHitAfterDr = Math.floor(target.maxHit * damageKeep);
  let totalHitAfterDr = 0;
  for (let roll = 1; roll <= hitCount; roll += 1) {
    totalHitAfterDr += Math.floor(roll * damageKeep);
  }
  const expectedHitAfterDr = hitCount > 0 ? totalHitAfterDr / hitCount : 0;
  const avoidPct = Math.max(
    0,
    Math.min(100, snapshot.globalModifiers.thievingStunAvoidancePct ?? 0)
  );
  const success = Math.max(0.0001, Math.min(1, successRate));
  const failuresPerSuccess = success >= 1 ? 0 : (1 - success) / success;
  const damagingFailuresPerSuccess =
    failuresPerSuccess * (1 - avoidPct / 100);
  const expectedDamagePerSuccess =
    damagingFailuresPerSuccess * expectedHitAfterDr;
  const damageRisk = damagingFailuresPerSuccess > 0 && maxHitAfterDr > 0;
  const lethal = damageRisk && maxHitAfterDr >= effectiveMaxHp;
  const idleSafe =
    !damageRisk || (autoEatPct > 0 && maxHitAfterDr <= autoEatThresholdHp);
  return {
    lethal,
    idleSafe,
    ...(!idleSafe && !lethal
      ? {
          manualReason:
            autoEatPct > 0
              ? `Manual eating required: failure hit ${maxHitAfterDr} exceeds auto-eat threshold ${Math.floor(autoEatThresholdHp)}`
              : "Manual eating required: Auto Eat is not active",
        }
      : {}),
    maxHitAfterDr,
    expectedDamagePerSuccess,
    autoEatThresholdHp,
  };
}

function mergeQuantities(...parts: readonly Quantities[]): Record<string, number> {
  const result: Record<string, number> = {};
  for (const part of parts) {
    for (const id in part) addQuantities(result, { [id]: part[id]! }, 1);
  }
  return result;
}

function* thievingMethods(
  snapshot: CompletionSnapshot,
  skill: SkillSnapshot,
  mods: SimModifiers,
  config: EstimatorConfig,
  affected?: ReadonlySet<string>
): Generator<CurrentMethod> {
  const includePlain = !affected || affected.has(THIEVING_ID);
  const includeSynergies = !affected || affected.has(THIEVING_ID) || affected.has(SUMMONING_ID);
  if (!includePlain && !includeSynergies) return;
  const lootIndex = indexThievingLoot(snapshot);
  const leprechaunMonkey = includeSynergies
    ? resolveSummoningSynergy(
        snapshot,
        "melvorF:Leprechaun|melvorF:Monkey",
        "melvorF:Leprechaun",
        "melvorF:Monkey",
        mods
      )
    : undefined;
  const leprechaunDevil = includeSynergies
    ? resolveSummoningSynergy(
        snapshot,
        "melvorF:Devil|melvorF:Leprechaun",
        "melvorF:Leprechaun",
        "melvorF:Devil",
        mods
      )
    : undefined;
  if (!leprechaunMonkey && !leprechaunDevil && !includePlain) return;
  const thievDbl = economySkillDoubling(snapshot, THIEVING_ID, mods);
  const leprechaunGp = snapshot.leprechaunEquipped ? 0 : 50;
  const foodPlans = selectCurrentFoodPlans(snapshot, mods, config);
  const primaryFoodPlan = foodPlans.primary;
  const bankFoodPlan =
    foodPlans.bank &&
    primaryFoodPlan &&
    (foodPlans.bank.itemId !== primaryFoodPlan.itemId ||
      foodPlans.bank.heal !== primaryFoodPlan.heal)
      ? foodPlans.bank
      : undefined;
  const foodHealingMultiplier = Math.max(
    0.5,
    1 + (snapshot.combat.passiveModifiers?.foodHealingValuePct ?? 0) / 100
  );
  const autoEatEfficiency =
    snapshot.combat.autoEatEfficiencyPct > 0
      ? Math.max(0.1, snapshot.combat.autoEatEfficiencyPct / 100)
      : 1;

  for (const act of skill.masteryActions) {
    if (act.levelReq > skill.level) continue;
    const intervalMs = thievingEconomyIntervalMs(skill, act, mods);
    const cyc = thievingEconomyCycle(snapshot, skill, act, mods, skill.level, intervalMs, false);
    const target = THIEVING_TARGETS[act.name];
    const areaName = target?.area;
    const lootEntries: ThievingLootEntry[] = [];
    const addEntries = (
      drops: readonly LootDrop[],
      isCommon: boolean,
      probabilityOverride?: number
    ) => {
      for (const drop of drops) {
        const probability = probabilityOverride ?? drop.probability;
        lootEntries.push({
          ...drop,
          probability,
          isCommon,
        });
      }
    };
    addEntries(lootIndex.common.get(act.name) ?? [], true);
    const uniqueProbability = (100 + cyc.stealth) / (10000 * Math.max(1, cyc.perception));
    addEntries(lootIndex.unique.get(act.name) ?? [], false, uniqueProbability);
    if (areaName) addEntries(lootIndex.area.get(areaName) ?? [], false);
    addEntries(
      lootIndex.general.filter((drop) => act.levelReq >= (drop.requiresLevel ?? 1)),
      false
    );
    const commonEntries = lootEntries.filter((entry) => entry.isCommon);
    const commonValue = commonEntries.reduce(
      (sum, entry) =>
        sum +
        entry.probability *
          entry.quantity *
          Math.max(0, snapshot.items[entry.itemId]?.sellsForGp ?? 0),
      0
    );
    const expectedCommonGp = act.expectedLootGp ?? commonValue;
    const gainPct = snapshot.globalModifiers.currencyGainPct + mods.currencyGainPct + mods.thievingGpGainPct;
    const currencyGp = thievingGpPerSuccess(act, gainPct);
    const familiarGp = leprechaunGp ? thievingGpPerSuccess(act, gainPct, leprechaunGp) : currencyGp;
    const baseXp = thievingBaseXp(snapshot, skill, act, mods);
    const hours = cyc.expectedSecondsPerSuccess / 3600;
    const profile = thievingFailureProfile(snapshot, target, cyc.successRate, mods);
    if (profile.lethal) continue;
    const manual = !profile.idleSafe;
    if (manual && !config.allowManualBossClears) continue;
    const modeSuffix = manual ? ":manual" : "";
    const modeName = manual ? " (manual)" : "";
    const eatEfficiency = manual ? 1 : autoEatEfficiency;
    const foodHp =
      profile.expectedDamagePerSuccess / (eatEfficiency * foodHealingMultiplier);
    const foodVariants = [
      { plan: primaryFoodPlan, suffix: "", nameSuffix: "" },
      ...(foodHp > SUPPLY_EPSILON && bankFoodPlan
        ? [{ plan: bankFoodPlan, suffix: ":bank-food", nameSuffix: " (bank food)" }]
        : []),
    ];
    const modeFields = {
      idleSafe: profile.idleSafe,
      ...(manual
        ? { manualReason: profile.manualReason ?? "Manual eating required" }
        : {}),
    };
    const baseFields = {
      leadSkillIds: [THIEVING_ID],
      hours,
      lane: "active" as const,
      gpCost: 0,
      skillPetRolls: [
        {
          skillId: THIEVING_ID,
          actionId: act.id,
          intervalMs: cyc.expectedSecondsPerSuccess * 1000,
          rolls: 1,
        },
      ],
      sourceKind: "skill" as const,
      sourceId: THIEVING_ID,
    };

    for (const foodVariant of foodVariants) {
      const foodInputs = resolveCurrentFoodInput(snapshot, mods, foodHp, foodVariant.plan);
      const setupFood = foodVariant.plan ? [`Food: ${foodVariant.plan.itemId}`] : [];
    if (includePlain) {
      const outputs: Record<string, number> = {};
      for (const entry of lootEntries) {
        addQuantities(
          outputs,
          { [entry.itemId]: entry.probability * entry.quantity * thievDbl },
          1
        );
      }
      const gp =
        currencyGp +
        (commonEntries.length === 0 && expectedCommonGp > 0
          ? expectedCommonGp * thievDbl
          : 0);
      yield {
        ...baseFields,
        ...modeFields,
        id: `skill:${THIEVING_ID}:${act.id}${modeSuffix}${foodVariant.suffix}`,
        name: `${skill.name}: ${act.name}${modeName}${foodVariant.nameSuffix}`,
        setup: [act.name, ...setupFood],
        xp: { [THIEVING_ID]: baseXp },
        outputs,
        inputs: mergeQuantities(foodInputs),
        gp,
        minimumLevels: { [THIEVING_ID]: act.levelReq },
      };
    }

    if (leprechaunMonkey) {
      const use = summoningSynergyUse(snapshot, leprechaunMonkey, intervalMs, 2, 1, mods);
      const outputs: Record<string, number> = {};
      let autoSaleCommonValue = 0;
      for (const entry of lootEntries) {
        if (entry.isCommon) {
          const sell = Math.max(0, snapshot.items[entry.itemId]?.sellsForGp ?? 0);
          if (sell > 0) {
            autoSaleCommonValue += entry.probability * entry.quantity * sell;
          } else {
            addQuantities(
              outputs,
              { [entry.itemId]: entry.probability * entry.quantity * thievDbl },
              1
            );
          }
        } else {
          addQuantities(
            outputs,
            { [entry.itemId]: entry.probability * entry.quantity * thievDbl },
            1
          );
        }
      }
      const autoSaleGp =
        15 *
        (commonEntries.length > 0
          ? Math.max(autoSaleCommonValue, expectedCommonGp)
          : expectedCommonGp);
      const xp: Record<string, number> = { [THIEVING_ID]: baseXp };
      addQuantities(xp, { [SUMMONING_ID]: use.xp }, 1);
      yield {
        ...baseFields,
        ...modeFields,
        id: `skill:${THIEVING_ID}:${act.id}:leprechaun-monkey${modeSuffix}${foodVariant.suffix}`,
        name: `${skill.name}: ${act.name} (Leprechaun+Monkey)${modeName}${foodVariant.nameSuffix}`,
        setup: [
          act.name,
          "Craft and equip Leprechaun and Monkey tablets",
          ...setupFood,
        ],
        xp,
        outputs,
        inputs: mergeQuantities(use.inputs, foodInputs),
        gp: familiarGp + autoSaleGp,
        minimumLevels: {
          [THIEVING_ID]: act.levelReq,
          [SUMMONING_ID]: leprechaunMonkey.minimumLevel,
        },
      };
    }

    if (leprechaunDevil) {
      const use = summoningSynergyUse(snapshot, leprechaunDevil, intervalMs, 2, 1, mods);
      const outputs: Record<string, number> = {};
      const itemFactor = 1.9 * thievDbl;
      for (const entry of lootEntries) {
        addQuantities(
          outputs,
          { [entry.itemId]: entry.probability * entry.quantity * itemFactor },
          1
        );
      }
      const gp =
        familiarGp * 1.35 +
        (commonEntries.length === 0 && expectedCommonGp > 0
          ? expectedCommonGp * itemFactor
          : 0);
      const xp: Record<string, number> = { [THIEVING_ID]: baseXp };
      addQuantities(xp, { [SUMMONING_ID]: use.xp }, 1);
      yield {
        ...baseFields,
        ...modeFields,
        id: `skill:${THIEVING_ID}:${act.id}:leprechaun-devil${modeSuffix}${foodVariant.suffix}`,
        name: `${skill.name}: ${act.name} (Leprechaun+Devil)${modeName}${foodVariant.nameSuffix}`,
        setup: [
          act.name,
          "Craft and equip Leprechaun and Devil tablets",
          ...setupFood,
        ],
        xp,
        outputs,
        inputs: mergeQuantities(use.inputs, foodInputs),
        gp,
        minimumLevels: {
          [THIEVING_ID]: act.levelReq,
          [SUMMONING_ID]: leprechaunDevil.minimumLevel,
        },
      };
    }
    }
  }
}

function cookedFishByRaw(
  snapshot: CompletionSnapshot
): Map<string, { productId: string; sellGp: number }> {
  const result = new Map<string, { productId: string; sellGp: number }>();
  for (const act of snapshot.skills["melvorD:Cooking"]?.masteryActions ?? []) {
    if (!act.productId) continue;
    const sellGp = snapshot.items[act.productId]?.sellsForGp ?? 0;
    if (!(sellGp > 0)) continue;
    for (const input of act.inputs) {
      const previous = result.get(input.itemId);
      if (!previous || previous.sellGp < sellGp) {
        result.set(input.itemId, { productId: act.productId, sellGp });
      }
    }
  }
  return result;
}

function* pigOctopusMethods(
  snapshot: CompletionSnapshot,
  skill: SkillSnapshot,
  mods: SimModifiers
): Generator<CurrentMethod> {
  const synergy = resolveSummoningSynergy(
    snapshot,
    "melvorF:Octopus|melvorF:Pig",
    "melvorF:Octopus",
    "melvorF:Pig",
    mods
  );
  if (!synergy) return;
  const cookedByRaw = cookedFishByRaw(snapshot);

  for (const act of skill.masteryActions) {
    if (act.levelReq > skill.level || !act.productId) continue;
    const rawSell = snapshot.items[act.productId]?.sellsForGp ?? 0;
    if (!(rawSell > 0)) continue;
    const batch = fishingActionBatch(snapshot, skill, act, mods);
    if (!batch) continue;
    const fishChance = batch.fishChance ?? 1;
    const outputs: Record<string, number> = {};
    for (const id in batch.outputs) addQuantities(outputs, { [id]: batch.outputs[id]! }, 1);
    const cooked = cookedByRaw.get(act.productId);
    if (cooked) {
      addQuantities(outputs, { [cooked.productId]: 0.75 * fishChance }, 1);
    }
    const use = summoningSynergyUse(snapshot, synergy, batch.intervalMs, 2, 1, mods);
    const xp: Record<string, number> = {};
    for (const id in batch.xp) addQuantities(xp, { [id]: batch.xp[id]! }, 1);
    addQuantities(xp, { [SUMMONING_ID]: use.xp }, 1);
    yield {
      id: `skill:${FISHING_ID}:${act.id}:pig-octopus`,
      name: `${skill.name}: ${act.name} (Pig+Octopus)`,
      setup: [act.name, "Craft and equip Pig and Octopus tablets"],
      leadSkillIds: [FISHING_ID],
      hours: batch.hours,
      lane: "active",
      xp,
      outputs,
      inputs: use.inputs,
      ...(batch.firstBatchInputs ? { firstBatchInputs: batch.firstBatchInputs } : {}),
      gp: batch.gp,
      gpCost: batch.gpCost,
      idleSafe: true,
      skillPetRolls: [
        {
          skillId: FISHING_ID,
          actionId: act.id,
          intervalMs: batch.intervalMs,
          rolls: 1,
        },
      ],
      sourceKind: "skill",
      sourceId: FISHING_ID,
      minimumLevels: {
        [FISHING_ID]: act.levelReq,
        [SUMMONING_ID]: synergy.minimumLevel,
      },
    };
  }
}

function* gemGloveMethods(
  snapshot: CompletionSnapshot,
  skill: SkillSnapshot,
  mods: SimModifiers
): Generator<CurrentMethod> {
  const gemTable = miningGemDropTable(snapshot);
  const gemIds = new Set(Object.keys(gemTable));
  if (gemIds.size === 0) return;

  for (const act of skill.masteryActions) {
    if (act.giveGems === false) continue;
    const batch = miningActionBatch(snapshot, skill, act, mods);
    if (!batch) continue;
    const outputs: Record<string, number> = {};
    for (const id in batch.outputs) {
      if (!gemIds.has(id)) addQuantities(outputs, { [id]: batch.outputs[id]! }, 1);
    }
    const doubling = actionDoublingMultiplier(skill, act, mods);
    for (const id of gemIds) {
      addQuantities(outputs, { [id]: gemTable[id]! * doubling }, 1);
    }
    yield {
      id: `skill:${MINING_ID}:${act.id}:gem-gloves`,
      name: `${skill.name}: ${act.name} (Gem Gloves)`,
      setup: [act.name, GEM_GLOVES_SETUP],
      leadSkillIds: [MINING_ID],
      hours: batch.hours,
      lane: "active",
      xp: batch.xp,
      outputs,
      inputs: batch.inputs,
      ...(batch.firstBatchInputs ? { firstBatchInputs: batch.firstBatchInputs } : {}),
      gp: batch.gp,
      gpCost: batch.gpCost + GEM_GLOVES_GP_PER_CHARGE,
      idleSafe: true,
      skillPetRolls: [
        {
          skillId: MINING_ID,
          actionId: act.id,
          intervalMs: batch.intervalMs,
          rolls: 1,
        },
      ],
      sourceKind: "skill",
      sourceId: MINING_ID,
      minimumLevels: { [MINING_ID]: act.levelReq },
    };
  }
}

/**
 * Specialized current-save GP/skilling candidates owned outside the ordinary skill enumerator:
 * Thieving plain plus eligible Leprechaun synergies, Fishing Pig+Octopus, and Mining Gem Gloves.
 */
export function* currentGpActivities(
  snapshot: CompletionSnapshot,
  config: EstimatorConfig,
  affected?: ReadonlySet<string>,
  mods: SimModifiers = emptySimModifiers()
): Generator<CurrentMethod> {
  const thieving = snapshot.skills[THIEVING_ID];
  if (
    thieving?.unlocked &&
    (!affected || affected.has(THIEVING_ID) || affected.has(SUMMONING_ID))
  ) {
    yield* thievingMethods(snapshot, thieving, mods, config, affected);
  }
  const fishing = snapshot.skills[FISHING_ID];
  if (
    fishing?.unlocked &&
    (!affected || affected.has(FISHING_ID) || affected.has(SUMMONING_ID))
  ) {
    yield* pigOctopusMethods(snapshot, fishing, mods);
  }
  const mining = snapshot.skills[MINING_ID];
  if (mining?.unlocked && (!affected || affected.has(MINING_ID))) {
    yield* gemGloveMethods(snapshot, mining, mods);
  }
}
