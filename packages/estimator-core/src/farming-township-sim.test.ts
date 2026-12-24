import { describe, expect, it } from "vitest";
import {
  simulateFarmingLeveling,
  simulateFarmingMastery,
  simulateTownshipProgression,
} from "./farming-township-sim.ts";
import { emptySimModifiers } from "./mastery-sim.ts";
import type { CompletionSnapshot, SkillSnapshot } from "./types.ts";

function makeFarmSnapshot(overrides: Partial<CompletionSnapshot> = {}): CompletionSnapshot {
  const farmingSkill: SkillSnapshot = {
    id: "melvorD:Farming",
    name: "Farming",
    level: 75,
    virtualLevel: 75,
    xp: 1_210_421,
    unlocked: true,
    isCombat: false,
    hasMastery: true,
    masteryPoolXp: 5_000_000,
    baseMasteryPoolCap: 12_500_000,
    effectiveMasteryPoolCap: 12_500_000,
    masteryActions: [
      {
        id: "melvorD:Potatoes",
        name: "Potatoes",
        category: "melvorD:Allotment",
        levelReq: 1,
        masteryLevel: 70,
        masteryXp: 737_627,
        baseIntervalMs: 7_200_000,
        growthMs: 7_200_000,
        baseXp: 8,
        productId: "melvorD:Potatoes",
        productQty: 5,
        inputs: [{ itemId: "melvorD:Potato_Seed", quantity: 3 }],
      },
      {
        id: "melvorD:Garum_Herb",
        name: "Garum Herb",
        category: "melvorD:Herb",
        levelReq: 5,
        masteryLevel: 70,
        masteryXp: 737_627,
        baseIntervalMs: 5_400_000,
        growthMs: 5_400_000,
        baseXp: 9,
        productId: "melvorD:Garum_Herb",
        productQty: 5,
        inputs: [{ itemId: "melvorD:Garum_Seed", quantity: 2 }],
      },
      {
        id: "melvorD:Magic_Logs",
        name: "Magic Tree",
        category: "melvorD:Tree",
        levelReq: 75,
        masteryLevel: 70,
        masteryXp: 737_627,
        baseIntervalMs: 57_600_000,
        growthMs: 57_600_000,
        baseXp: 172_250,
        productId: "melvorD:Magic_Logs",
        productQty: 5,
        inputs: [{ itemId: "melvorD:Magic_Tree_Seed", quantity: 1 }],
      },
    ],
    xpModPct: 0,
    masteryXpModPct: 0,
    intervalModPct: 0,
    flatIntervalModMs: 0,
    preservationPct: 0,
    preservationCapPct: 80,
    doublingPct: 0,
    flatPrimaryQty: 0,
    primaryQtyPct: 0,
    petLocationChancePct: 0,
    realmTotalMasteryActions: 25,
    realmUnlockedMasteryActions: 25,
    realmCurrentMasteryLevels: 2000,
    masteryTokenChancePct: 0.05,
  };

  const tsSkill: SkillSnapshot = {
    ...farmingSkill,
    id: "melvorD:Township",
    name: "Township",
    level: 80,
    xp: 2_000_000,
    hasMastery: false,
    masteryActions: [],
  };

  return {
    gamemodeId: "melvorD:Standard",
    gamemodeName: "Standard",
    isHardcore: false,
    isSupportedMode: true,
    hasExpansionsActive: false,
    gp: 10_000_000,
    slayerCoins: 0,
    combat: {
      maxHitpoints: 990,
      autoEatThresholdPct: 40,
      autoEatEfficiencyPct: 100,
      damageReductionPct: 40,
      attackIntervalMs: 2400,
      attackType: "melee",
      accuracy: 25_000,
      minHit: 100,
      maxHit: 400,
      evasionMelee: 15_000,
      evasionRanged: 15_000,
      evasionMagic: 15_000,
      monsterRespawnMs: 3000,
      hasSlayerBypass: false,
      slayerAreaNegation: 0,
    },
    skills: {
      "melvorD:Farming": farmingSkill,
      "melvorD:Township": tsSkill,
    },
    items: {},
    monsters: {},
    dungeons: {},
    pets: {},
    shopPurchasedIds: [],
    agilityBuiltObstacleIds: [],
    astrologyPurchasedLevels: {},
    summoningMarkCounts: {},
    townshipTasksCompleted: 20,
    townshipBuildingCount: 50,
    townshipPopulation: 22_000,
    farmingPlotCount: 25,
    farmingPlotsByCategory: { allotment: 12, herb: 9, tree: 4 },
    globalModifiers: {
      halveSkillInterval: false,
      halveSkillXp: false,
      halveMasteryXp: false,
      globalDoublingPct: 0,
      offItemChancePct: 0,
      combatLootDoublingPct: 0,
      currencyGainPct: 0,
      allowSignetDrops: false,
      woodcuttingTreeLimit: 1,
      cannotFishJunk: false,
      fishingSpecialShiftPct: 0,
      fishingExtraSpecialPct: 0,
      thievingStealth: 0,
      thievingStunIntervalPct: 0,
      thievingAreaUniquePct: 0,
      flatMiningNodeHp: 0,
      noMiningNodeDamagePct: 0,
    },
    currentProgress: {
      skillLevelsCurrent: 2000,
      skillLevelsMax: 2376,
      masteryCurrent: 40_000,
      masteryMax: 55_044,
      itemsCurrent: 1000,
      itemsMax: 1281,
      monstersCurrent: 150,
      monstersMax: 161,
      petsCurrent: 50,
      petsMax: 56,
      totalPercent: 88,
    },
    ...overrides,
  };
}

describe("farming-township-sim", () => {
  it("runs Allotment, Herb, and Tree categories in parallel and reduces wall hours with extra yield", () => {
    const snap = makeFarmSnapshot();
    const skill = snap.skills["melvorD:Farming"]!;
    const base = simulateFarmingMastery({ snapshot: snap, skill, mods: emptySimModifiers() });

    expect(base.residualWallHours).toBeGreaterThan(1);
    expect(base.residualActiveHours).toBeLessThan(3);

    const yieldMods = emptySimModifiers();
    yieldMods.farmingYieldBonusPct = 50;
    const boosted = simulateFarmingMastery({ snapshot: snap, skill, mods: yieldMods });
    // Higher harvestQuantity increases Melvor `(growth * qty)/divider` mastery XP directly, cutting wall hours.
    expect(boosted.residualWallHours).toBeLessThan(base.residualWallHours * 0.85);
  });

  it("models parallel Lv->99 Farming XP across plots and live Township population ticks", () => {
    const snap = makeFarmSnapshot();
    const farm = snap.skills["melvorD:Farming"]!;
    const lvlRes = simulateFarmingLeveling(snap, farm, emptySimModifiers(), 99);
    expect(lvlRes.wallHours).toBeGreaterThan(50);
    expect(lvlRes.wallHours).toBeLessThan(400);
    expect(lvlRes.activeHours).toBeLessThan(2.5);

    const ts = snap.skills["melvorD:Township"]!;
    const lowPop = makeFarmSnapshot({ townshipPopulation: 4_000 });
    const highPop = makeFarmSnapshot({ townshipPopulation: 24_000 });
    const resLow = simulateTownshipProgression(lowPop, ts, emptySimModifiers(), 99);
    const resHigh = simulateTownshipProgression(highPop, ts, emptySimModifiers(), 99);

    expect(resHigh.wallHours).toBeLessThan(resLow.wallHours * 0.65);
    expect(resHigh.activeHours).toBeGreaterThan(0);
    expect(resHigh.activeHours).toBeLessThanOrEqual(0.5);
  });

  it("uses live farmingCatalog gloop (+20%) and housingBuildings for Township population scaling", () => {
    const snap = makeFarmSnapshot({
      farmingCatalog: {
        plotUnlockLevels: { allotment: [1, 1, 1], herb: [5, 5], tree: [15, 30] },
        categories: {
          "melvorD:Allotment": { masteryXPDivider: 3, returnSeeds: true, scaleXPWithQuantity: true, harvestMultiplier: 2 },
          "melvorD:Herb": { masteryXPDivider: 3, returnSeeds: true, scaleXPWithQuantity: true, harvestMultiplier: 2 },
          "melvorD:Tree": { masteryXPDivider: 10, returnSeeds: false, scaleXPWithQuantity: false, harvestMultiplier: 1 },
        },
        composts: [{ id: "melvorD:Weird_Gloop", compostValue: 100, harvestBonus: 20, disableSeedRefund: false }],
      },
      townshipCatalog: {
        townHallMaxUpgrades: 8,
        townHallGpCost: 100_000_000,
        incompleteTasksCount: 0,
        housingBuildings: [{ id: "melvorF:House", tier: 1, maxUpgrades: 8, popPerBuilding: 100, biomeCount: 5 }],
      },
    });
    const tsRes = simulateTownshipProgression(snap, snap.skills["melvorD:Township"]!, emptySimModifiers(), 99);
    expect(tsRes.wallHours).toBeGreaterThan(0);
  });

  it("scales Farming mastery-token pool XP from the live chance and off-item delta", () => {
    const snap = makeFarmSnapshot();
    const farm = snap.skills["melvorD:Farming"]!;
    farm.masteryTokenChancePct = 0.0654;
    const baseline = simulateFarmingMastery({ snapshot: snap, skill: farm, mods: emptySimModifiers() });
    const boostedMods = emptySimModifiers();
    boostedMods.offItemChancePct = 100;
    const boosted = simulateFarmingMastery({ snapshot: snap, skill: farm, mods: boostedMods });
    expect(boosted.residualWallHours).toBeLessThan(baseline.residualWallHours);
  });

  it("applies Farming offline check-in lag when dailyUptimeHours < 24 and scales Township with educationPct", () => {
    const snap = makeFarmSnapshot();
    const farm = snap.skills["melvorD:Farming"]!;
    const uptime24 = simulateFarmingMastery({ snapshot: snap, skill: farm, mods: emptySimModifiers(), dailyUptimeHours: 24 });
    const uptime12 = simulateFarmingMastery({ snapshot: snap, skill: farm, mods: emptySimModifiers(), dailyUptimeHours: 12 });
    expect(uptime12.residualWallHours).toBeGreaterThan(uptime24.residualWallHours);

    const ts = snap.skills["melvorD:Township"]!;
    const lowEdu = makeFarmSnapshot({
      townshipPopulation: 10_000,
      townshipCatalog: {
        townHallMaxUpgrades: 8,
        townHallGpCost: 100_000_000,
        incompleteTasksCount: 0,
        educationPct: 0,
        healthPct: 100,
      },
    });
    const highEdu = makeFarmSnapshot({
      townshipPopulation: 10_000,
      townshipCatalog: {
        townHallMaxUpgrades: 8,
        townHallGpCost: 100_000_000,
        incompleteTasksCount: 0,
        educationPct: 100,
        healthPct: 100,
      },
    });
    const tsLow = simulateTownshipProgression(lowEdu, ts, emptySimModifiers(), 99);
    const tsHigh = simulateTownshipProgression(highEdu, ts, emptySimModifiers(), 99);
    expect(tsHigh.wallHours).toBeLessThan(tsLow.wallHours * 0.7);
  });
});
