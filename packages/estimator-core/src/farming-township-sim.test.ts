import { describe, expect, it } from "vitest";
import {
  currentFarmingCropBatch,
  currentTownshipTick,
  nextPassiveEvent,
  passiveStretch,
  simulateFarmingLeveling,
  simulateFarmingMastery,
  simulateTownshipProgression,
} from "./farming-township-sim.ts";
import { emptySimModifiers } from "./mastery-sim.ts";
import { xpForLevel } from "./rates.ts";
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
    masteryPoolXp: 0,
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
    standardPlantingCost: true,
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
    farmingEmptyPlotsByCategory: { allotment: 3, herb: 0, tree: 0 },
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
      masteryMax: 54_945,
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

function setFarmRealm(farm: SkillSnapshot) {
  farm.baseMasteryPoolCap = farm.effectiveMasteryPoolCap = 19_500_000;
  farm.realmTotalMasteryActions = 39;
  farm.realmUnlockedMasteryActions = 1;
  farm.realmMasteryUnlockLevels = [1, 5, 7, 12, 20, 31, 47, 61, 15, 30, 45, 60, 75, 69, 5, 15, 25, 35, 50,
    40, 60, 70, 80, 70, 100, 105, 115, 118, 102, 106, 112, 118, 100, 105, 110, 120, 20, 50, 69];
}

describe("farming-township-sim", () => {
  it("advances the three controlled Potato cycles with separate paid and timed events", () => {
    const snap = makeFarmSnapshot({
      lockedItemIds: [],
      standardPlantingCost: true,
      farmingSavedPlots: [{ id: "melvorD:AllotmentPlot1", state: 1, compostLevel: 0, growthSeconds: 0 }],
    });
    snap.standardPotatoGrowth = true;
    const farm = snap.skills["melvorD:Farming"]!;
    farm.level = 1;
    farm.xp = 0;
    farm.masteryPoolXp = 200;
    setFarmRealm(farm);
    farm.realmCurrentMasteryLevels = 39;
    farm.masteryActions[0]!.masteryLevel = 1;
    farm.masteryActions[0]!.masteryXp = 0;
    const stock = { "melvorD:Potato_Seed": 9, "melvorD:Compost": 15 };
    const result = passiveStretch(snap, farm, emptySimModifiers(), stock);
    expect(result.reachedTarget).toBe(false);
    expect(result.wallHours).toBe(6);
    expect(result.events.map((event) => event.kind)).toEqual([
      "plant", "growth", "harvest", "plant", "growth", "harvest", "plant", "growth", "harvest",
    ]);
    expect(result.events.filter((event) => event.kind === "plant").map((event) => event.inputs)).toEqual([{
      "melvorD:Potato_Seed": 3, "melvorD:Compost": 5,
    }, { "melvorD:Potato_Seed": 3, "melvorD:Compost": 5 }, { "melvorD:Potato_Seed": 3, "melvorD:Compost": 5 }]);
    const harvests = result.events.filter((event) => event.kind === "harvest");
    expect(harvests.map((event) => event.quantity)).toEqual([10, 10, 10]);
    expect(harvests.reduce((sum, event) => sum + event.actionMasteryXp!, 0)).toBeCloseTo(187.56674436674436, 10);
    expect(harvests.reduce((sum, event) => sum + event.poolMasteryXp!, 200)).toBeCloseTo(246.89168609168607, 10);
    expect(result.events.reduce((sum, event) => sum + (event.xp ?? 0), 0)).toBe(264);
    expect(result.blocker).toContain("Reserve three Potato Seeds");

    const target = passiveStretch(snap, farm, emptySimModifiers(), stock, 3);
    expect(target.reachedTarget).toBe(true);
    expect(target.wallHours).toBe(4);
    expect(target.events).toHaveLength(6);
    expect(target.blocker).toBeUndefined();
    const item = (id: string, bankQty: number) => ({
      id, name: id, bankQty, discovered: true, equipped: false, sellsForGp: 0, type: "", category: "", sources: [],
    });
    snap.items = {
      "melvorD:Potato_Seed": item("melvorD:Potato_Seed", 9),
      "melvorD:Compost": item("melvorD:Compost", 15),
    };
    snap.townshipCatalog = { townHallMaxUpgrades: 0, townHallGpCost: 0, incompleteTasksCount: 0, incompleteTasks: [] };
    expect(simulateFarmingLeveling(snap, farm, emptySimModifiers(), 3))
      .toEqual({ activeHours: 0, wallHours: 4 });
    snap.townshipCatalog.incompleteTasks = [{ id: "task", itemGoals: [{ itemId: "melvorD:Potato_Seed", quantity: 4 }] }];
    snap.townshipCatalog.incompleteTasksCount = 1;
    expect(simulateFarmingLeveling(snap, farm, emptySimModifiers(), 3).blocker).toContain("Reserve three Potato Seeds");
    const short = passiveStretch(snap, farm, emptySimModifiers(), { ...stock, "melvorD:Compost": 9 });
    expect(short.events.map((event) => event.kind)).toEqual(["plant", "growth", "harvest"]);
    expect(short.blocker).toContain("five Compost");
    farm.baseMasteryPoolCap = 2_000;
    expect(passiveStretch(snap, farm, emptySimModifiers(), stock).events).toEqual([]);
    farm.baseMasteryPoolCap = 19_500_000;

    snap.standardPotatoGrowth = false;
    const unknownTimer = passiveStretch(snap, farm, emptySimModifiers(), stock);
    expect(unknownTimer.events.map((event) => event.kind)).toEqual(["plant"]);
    expect(unknownTimer.wallHours).toBe(0);
    expect(unknownTimer.blocker).toContain("growth timer");
    snap.standardPotatoGrowth = true;
    snap.farmingSavedPlots![0] = { id: "melvorD:AllotmentPlot1", state: 2, plantedId: "melvorD:Potatoes",
      compostId: "melvorD:Compost", compostLevel: 100, growthSeconds: 7200,
      timer: { ticksLeft: 2, maxTicks: 144_000 } };
    farm.xp = 8;
    const boundary = passiveStretch(snap, farm, emptySimModifiers(), stock, 3);
    expect(boundary.events[0]).toMatchObject({ kind: "growth", wallHours: 100 / 3_600_000 });
    expect(boundary.events[1]).toMatchObject({ kind: "harvest", xp: 80, quantity: 10 });
    expect(boundary.wallHours).toBeCloseTo(2 + 100 / 3_600_000, 12);
    snap.farmingSavedPlots![0]!.timer!.ticksLeft = 0;
    expect(passiveStretch(snap, farm, emptySimModifiers(), stock).events).toEqual([]);
  });

  it.each([
    { level: 2, xp: 88, masteryLevel: 1, masteryXp: 46.92121212121212,
      pool: 211.73030303030302, realmLevels: 39, remaining: 2 },
    { level: 3, xp: 176, masteryLevel: 2, masteryXp: 93.84242424242424,
      pool: 223.46060606060604, realmLevels: 40, remaining: 1 },
  ])("continues the funded Potato sequence from level $level", (checkpoint) => {
    const snap = makeFarmSnapshot({
      lockedItemIds: [], standardPlantingCost: true, standardPotatoGrowth: true,
      farmingSavedPlots: [{ id: "melvorD:AllotmentPlot1", state: 1, compostLevel: 0, growthSeconds: 0 }],
    });
    const farm = snap.skills["melvorD:Farming"]!;
    farm.level = checkpoint.level;
    farm.xp = checkpoint.xp;
    farm.masteryPoolXp = checkpoint.pool;
    setFarmRealm(farm);
    farm.realmCurrentMasteryLevels = checkpoint.realmLevels;
    farm.masteryActions[0]!.masteryLevel = checkpoint.masteryLevel;
    farm.masteryActions[0]!.masteryXp = checkpoint.masteryXp;
    const stock = { "melvorD:Potato_Seed": checkpoint.remaining * 3, "melvorD:Compost": checkpoint.remaining * 5 };
    const mods = emptySimModifiers();
    const stretch = passiveStretch(snap, farm, mods, stock);
    expect(stretch.events.map((e) => e.kind)).toEqual(
      Array.from({ length: checkpoint.remaining }, () => ["plant", "growth", "harvest"]).flat());
    expect(stretch.wallHours).toBe(2 * checkpoint.remaining);
    expect(stretch.events.reduce((sum, e) => sum + (e.xp ?? 0), farm.xp)).toBe(264);
    expect(stretch.events.filter((e) => e.kind === "harvest").map((e) => e.actionMasteryXp)).toEqual(
      checkpoint.remaining === 2 ? [46.92121212121212, 93.72432012432012] : [93.72432012432012]);
    expect(stretch.events.filter((e) => e.kind === "plant").every((e) =>
      e.inputs?.["melvorD:Potato_Seed"] === 3 && e.inputs?.["melvorD:Compost"] === 5)).toBe(true);
    expect(stretch.blocker).toContain("Reserve three Potato Seeds");
    if (checkpoint.remaining === 2) {
      const target = passiveStretch(snap, farm, mods, stock, 3);
      expect(target.reachedTarget).toBe(true);
      expect(target.wallHours).toBe(2);
      expect(target.events.map((e) => e.kind)).toEqual(["plant", "growth", "harvest"]);
    }
    snap.standardPotatoGrowth = false;
    const unknownTimer = passiveStretch(snap, farm, mods, stock);
    expect(unknownTimer.events.map((e) => e.kind)).toEqual(["plant"]);
    expect(unknownTimer.blocker).toContain("growth timer");
    snap.standardPotatoGrowth = true;

    snap.farmingSavedPlots![0] = { id: "melvorD:AllotmentPlot1", state: 2, plantedId: "melvorD:Potatoes",
      compostId: "melvorD:Compost", compostLevel: 100, growthSeconds: 7200,
      timer: { ticksLeft: 1, maxTicks: 144_000 } };
    farm.xp += 8;
    const occupied = passiveStretch(snap, farm, mods, { "melvorD:Potato_Seed": 0, "melvorD:Compost": 0 });
    expect(occupied.events.map((e) => e.kind)).toEqual(["growth", "harvest"]);
    expect(occupied.wallHours).toBe(50 / 3_600_000);
    expect(occupied.events[1]).toMatchObject({ xp: 80, quantity: 10 });
    expect(occupied.blocker).toContain("Reserve three Potato Seeds");

    snap.farmingSavedPlots![0]!.state = 3;
    const grown = passiveStretch(snap, farm, mods, { "melvorD:Potato_Seed": 0, "melvorD:Compost": 0 });
    expect(grown.events).toHaveLength(1);
    expect(grown.events[0]).toMatchObject({ kind: "harvest", xp: 80, wallHours: 0 });
    expect(grown.events[0]!.inputs).toBeUndefined();

    farm.masteryPoolXp += 0.01;
    const altered = passiveStretch(snap, farm, mods, stock);
    expect(altered.events.filter((event) => event.kind === "harvest")).toHaveLength(1 + checkpoint.remaining);
    expect(altered.blocker).toContain("Reserve three Potato Seeds");
    farm.masteryPoolXp = checkpoint.pool;
    snap.farmingSavedPlots![0]!.state = 1;
    delete snap.farmingSavedPlots![0]!.plantedId;
    delete snap.farmingSavedPlots![0]!.compostId;
    snap.farmingSavedPlots![0]!.compostLevel = 0;
    snap.farmingSavedPlots![0]!.growthSeconds = 0;
    farm.xp -= 8;
    expect(passiveStretch(snap, farm, mods, { ...stock, "melvorD:Compost": 4 }).events).toEqual([]);
    expect(passiveStretch(snap, farm, mods).events).toEqual([]);
    snap.lockedItemIds = ["melvorD:Potato_Seed"];
    expect(passiveStretch(snap, farm, mods, stock).events).toEqual([]);
  });

  it.each([
    { mastery: 49, pct: 10, quantity: 48, seconds: 7200, natural: false },
    { mastery: 49, pct: 24.999, quantity: 48, seconds: 7200, natural: false },
    { mastery: 49, pct: 25, quantity: 48, seconds: 7200, natural: true },
    { mastery: 50, pct: 0, quantity: 50, seconds: 7200, natural: true },
    { mastery: 99, pct: 50, quantity: 110, seconds: 6480, natural: true },
    { mastery: 99, pct: 95, quantity: 110, seconds: 5760, natural: true },
  ])("replays mastery $mastery at pool $pct with only guaranteed inputs", (row) => {
    const snap = makeFarmSnapshot({
      lockedItemIds: [], standardPotatoGrowth: true,
      farmingSavedPlots: [{ id: "melvorD:AllotmentPlot1", state: 1, compostLevel: 0, growthSeconds: 0 }],
    });
    const farm = snap.skills["melvorD:Farming"]!;
    setFarmRealm(farm);
    farm.level = 1;
    farm.xp = 0;
    farm.masteryPoolXp = farm.baseMasteryPoolCap * row.pct / 100;
    farm.masteryXpModPct = row.pct >= 10 ? 5 : 0;
    farm.primaryQtyPct = row.pct >= 50 ? 5 : 0;
    farm.intervalModPct = row.pct >= 95 ? -10 : 0;
    snap.globalModifiers.farmingCropsCannotDiePct = row.pct >= 25 ? 1 : 0;
    farm.masteryActions[0]!.masteryLevel = row.mastery;
    farm.masteryActions[0]!.masteryXp = xpForLevel(row.mastery) + 1;
    farm.realmCurrentMasteryLevels = 38 + row.mastery;
    const stock = { "melvorD:Potato_Seed": 3, "melvorD:Compost": 0 };
    const replay = passiveStretch(snap, farm, emptySimModifiers(), stock);
    if (!row.natural) {
      expect(replay.events).toEqual([]);
      expect(replay.blocker).toContain("five Compost");
    } else {
      expect(replay.events.map((event) => event.kind)).toEqual(["plant", "growth", "harvest"]);
      expect(replay.events[0]!.inputs).toEqual({ "melvorD:Potato_Seed": 3 });
      expect(replay.events[1]!.wallHours).toBe(row.seconds / 3600);
      expect(replay.events[2]!.quantity).toBe(row.quantity);
      expect(replay.blocker).toContain("do not count expected seed returns");
      snap.lockedItemIds = ["melvorD:Compost"];
      expect(passiveStretch(snap, farm, emptySimModifiers(), stock).events[0]!.inputs)
        .toEqual({ "melvorD:Potato_Seed": 3 });
    }
  });

  it("keeps the saved duration and only funds naturally safe repeats after a mastery crossing", () => {
    const snap = makeFarmSnapshot({
      lockedItemIds: [], standardPotatoGrowth: true,
      farmingSavedPlots: [{ id: "melvorD:AllotmentPlot1", state: 2, plantedId: "melvorD:Potatoes",
        compostId: "melvorD:Compost", compostLevel: 100, growthSeconds: 7200,
        timer: { ticksLeft: 2, maxTicks: 144_000 } }],
    });
    const farm = snap.skills["melvorD:Farming"]!;
    setFarmRealm(farm);
    farm.level = 1;
    farm.xp = 8;
    farm.masteryPoolXp = 0;
    farm.masteryActions[0]!.masteryLevel = 98;
    farm.masteryActions[0]!.masteryXp = xpForLevel(99) - 1;
    farm.realmCurrentMasteryLevels = 136;
    const replay = passiveStretch(snap, farm, emptySimModifiers(), { "melvorD:Potato_Seed": 3 });
    const harvests = replay.events.filter((event) => event.kind === "harvest");
    expect(harvests.map((event) => event.quantity)).toEqual([88, 106]);
    expect(replay.events.filter((event) => event.kind === "growth").map((event) => event.wallHours))
      .toEqual([100 / 3_600_000, 6480 / 3600]);
    expect(replay.events.find((event) => event.kind === "plant")!.inputs).toEqual({ "melvorD:Potato_Seed": 3 });
    expect(harvests[0]!.actionMasteryXp).toBeGreaterThan(harvests[1]!.actionMasteryXp! * 0.5);

    snap.farmingSavedPlots![0]!.timer!.maxTicks = 129600;
    expect(passiveStretch(snap, farm, emptySimModifiers(), { "melvorD:Potato_Seed": 3 }).events.map((event) => event.kind))
      .toEqual(["growth"]);
  });

  it("rejects an unprotected saved crop and unrelated modifiers", () => {
    const snap = makeFarmSnapshot({
      lockedItemIds: [], standardPotatoGrowth: true,
      farmingSavedPlots: [{ id: "melvorD:AllotmentPlot1", state: 2, plantedId: "melvorD:Potatoes",
        compostLevel: 0, growthSeconds: 7200, timer: { ticksLeft: 1, maxTicks: 144000 } }],
    });
    const farm = snap.skills["melvorD:Farming"]!;
    setFarmRealm(farm);
    farm.level = 1;
    farm.xp = 8;
    farm.masteryPoolXp = 0;
    farm.realmCurrentMasteryLevels = 39;
    farm.masteryActions[0]!.masteryLevel = 1;
    farm.masteryActions[0]!.masteryXp = 0;
    const stock = { "melvorD:Potato_Seed": 3, "melvorD:Compost": 5 };
    expect(passiveStretch(snap, farm, emptySimModifiers(), stock).events.map((event) => event.kind)).toEqual(["growth"]);
    snap.farmingSavedPlots![0]!.compostId = "melvorD:Compost";
    snap.farmingSavedPlots![0]!.compostLevel = 100;
    const mods = emptySimModifiers();
    mods.skillAdditionalProductPct[farm.id] = 1;
    expect(passiveStretch(snap, farm, mods, stock).events.map((event) => event.kind)).toEqual(["growth"]);
    mods.skillAdditionalProductPct[farm.id] = 0;
    farm.masteryXpModPct = 5;
    expect(passiveStretch(snap, farm, mods, stock).events.map((event) => event.kind)).toEqual(["growth"]);
  });

  it.each([1, 2])("finishes one saved, fully composted Potato crop outside the replay counters at mastery %i", (level) => {
    const snap = makeFarmSnapshot({
      lockedItemIds: [], standardPotatoGrowth: true,
      farmingSavedPlots: [{ id: "melvorD:AllotmentPlot1", state: 2, plantedId: "melvorD:Potatoes",
        compostId: "melvorD:Compost", compostLevel: 100, growthSeconds: 7200,
        timer: { ticksLeft: 2, maxTicks: 144_000 } }],
    });
    const farm = snap.skills["melvorD:Farming"]!;
    farm.level = 98;
    farm.xp = 13_034_431 - 80;
    const potato = farm.masteryActions[0]!;
    potato.masteryLevel = level;
    potato.masteryXp = level === 1 ? 0 : 100;
    const mods = emptySimModifiers();
    const stock = { "melvorD:Potato_Seed": 9, "melvorD:Compost": 15 };
    const result = passiveStretch(snap, farm, mods, stock);
    expect(result.events.map((e) => e.kind)).toEqual(["growth", "harvest"]);
    expect(result.events[0]).toMatchObject({ wallHours: 100 / 3_600_000, reaches99: false });
    expect(result.events[0]!.xp).toBeUndefined();
    expect(result.events[0]!.quantity).toBeUndefined();
    expect(result.events[1]).toMatchObject({ wallHours: 0, quantity: 10, xp: 80, reaches99: false });
    expect(result.events[1]!.actionMasteryXp).toBeUndefined();
    expect(result.events[1]!.poolMasteryXp).toBeUndefined();
    expect(result.events.every((e) => !e.inputs)).toBe(true);
    expect(result.reachedTarget).toBe(false);
    expect(result.blocker).toContain("all realm unlocks");
    farm.xp += 0.5;
    expect(simulateFarmingLeveling(snap, farm, mods)).toEqual({ activeHours: 0, wallHours: 100 / 3_600_000 });
    const plot = snap.farmingSavedPlots![0]!;
    plot.state = 3;
    expect(nextPassiveEvent(snap, farm, mods)).toMatchObject({ kind: "harvest", quantity: 10, xp: 80, reaches99: true });
    plot.state = 2;
    plot.compostLevel = 80;
    expect(passiveStretch(snap, farm, mods, stock).events.map((e) => e.kind)).toEqual(["growth"]);
    plot.compostLevel = 100;
    plot.timer!.maxTicks = 143_999;
    expect(passiveStretch(snap, farm, mods, stock).events.map((e) => e.kind)).toEqual(["growth"]);
    plot.timer!.maxTicks = 144_000;
    snap.standardPlantingCost = false;
    expect(passiveStretch(snap, farm, mods, stock).events.map((e) => e.kind)).toEqual(["growth"]);
    snap.standardPlantingCost = true;
    potato.masteryLevel = 3;
    expect(passiveStretch(snap, farm, mods, stock).events.at(-1)).toMatchObject({ kind: "harvest", xp: 96, quantity: 12 });
  });

  it("keeps Township to one observed update even when the target needs two", () => {
    const snap = makeFarmSnapshot({
      townshipPopulation: 126_035,
      townshipSavedClock: { active: true, ticksLeft: 2, maxTicks: 72_000, created: true, populationKnown: true,
        worship: "melvorD:None", season: "melvorF:Spring", seasonTicksRemaining: 72 },
    });
    const town = snap.skills["melvorD:Township"]!;
    const result = passiveStretch(snap, town, emptySimModifiers());
    expect(result.events).toHaveLength(1);
    expect(result.events[0]).toMatchObject({ kind: "township", xp: 126_035, wallHours: 100 / 3_600_000 });
    expect(result.reachedTarget).toBe(false);
    expect(result.blocker).toContain("recheck population, health, building efficiencies, season, and timer");
    snap.townshipSavedClock!.active = false;
    const invalid = passiveStretch(snap, town, emptySimModifiers());
    expect(invalid.events).toEqual([]);
    expect(invalid.blocker).toContain("valid active timer");
  });

  it("bounds Township to one saved tick and requires strictly more than the level threshold", () => {
    const snap = makeFarmSnapshot({
      townshipPopulation: 126_035,
      townshipSavedClock: { active: true, ticksLeft: 2, maxTicks: 72_000, created: true, populationKnown: true,
        worship: "melvorD:None", season: "melvorF:Spring", seasonTicksRemaining: 72 },
    });
    const town = snap.skills["melvorD:Township"]!;
    town.xp = 13_034_431 - 126_035;
    const equal = nextPassiveEvent(snap, town, emptySimModifiers())!;
    expect(equal).toMatchObject({ kind: "township", xp: 126_035, reaches99: false, wallHours: 100 / 3_600_000 });
    expect(equal.instruction).toContain("without repairs, construction, or modifier changes");
    expect(simulateTownshipProgression(snap, town, emptySimModifiers()).blocker).toContain("one Township update");
    town.xp += 0.5;
    expect(nextPassiveEvent(snap, town, emptySimModifiers())?.reaches99).toBe(true);
    expect(simulateTownshipProgression(snap, town, emptySimModifiers()).wallHours).toBe(100 / 3_600_000);
    snap.townshipSavedClock!.seasonTicksRemaining = 1;
    expect(nextPassiveEvent(snap, town, emptySimModifiers())?.xp).toBe(126_035);
    snap.townshipSavedClock!.season = "melvorF:Summer";
    expect(nextPassiveEvent(snap, town, emptySimModifiers())).toBeUndefined();
    snap.townshipSavedClock!.seasonTicksRemaining = 72;
    snap.townshipSavedClock!.active = false;
    expect(nextPassiveEvent(snap, town, emptySimModifiers())).toBeUndefined();
    snap.townshipSavedClock!.active = true;
    snap.townshipSavedClock!.populationKnown = false;
    expect(nextPassiveEvent(snap, town, emptySimModifiers())).toBeUndefined();
    delete snap.townshipSavedClock;
    expect(nextPassiveEvent(snap, town, emptySimModifiers())).toBeUndefined();
  });

  it("separates an occupied Potato harvest from growth and future seed funding", () => {
    const snap = makeFarmSnapshot({ farmingEmptyPlotsByCategory: { allotment: 0, herb: 0, tree: 0 },
      farmingSavedPlots: [{ id: "plot", state: 3, plantedId: "melvorD:Potatoes",
        compostId: "melvorD:Compost", compostLevel: 100, growthSeconds: 7200 }] });
    const farm = snap.skills["melvorD:Farming"]!;
    farm.masteryActions[0]!.masteryLevel = 1;
    farm.xp = 13_034_431 - 80;
    const event = nextPassiveEvent(snap, farm, emptySimModifiers())!;
    expect(event).toMatchObject({ kind: "harvest", xp: 80, quantity: 10, reaches99: false, wallHours: 0 });
    expect(event.instruction).toContain("separately funded seeds");
    farm.xp += 0.5;
    expect(nextPassiveEvent(snap, farm, emptySimModifiers())?.reaches99).toBe(true);
    snap.farmingSavedPlots![0]!.state = 2;
    snap.farmingSavedPlots![0]!.timer = { ticksLeft: 2, maxTicks: 144_000 };
    expect(nextPassiveEvent(snap, farm, emptySimModifiers())).toMatchObject({
      kind: "growth", wallHours: 100 / 3_600_000, reaches99: false,
    });
    delete snap.farmingSavedPlots![0]!.timer;
    expect(nextPassiveEvent(snap, farm, emptySimModifiers())).toBeUndefined();
  });
  it("plants only the controlled empty Potato plot with spendable seeds and Compost", () => {
    const item = (id: string, bankQty: number) => ({
      id, name: id, bankQty, discovered: true, equipped: false, sellsForGp: 0, type: "", category: "", sources: [],
    });
    const snap = makeFarmSnapshot({
      lockedItemIds: [],
      standardPlantingCost: true,
      items: {
        "melvorD:Potato_Seed": item("melvorD:Potato_Seed", 3),
        "melvorD:Compost": item("melvorD:Compost", 5),
      },
      townshipCatalog: { townHallMaxUpgrades: 0, townHallGpCost: 0, incompleteTasksCount: 0, incompleteTasks: [] },
      farmingSavedPlots: [{ id: "melvorD:AllotmentPlot1", state: 1, compostLevel: 0, growthSeconds: 0 }],
    });
    const farm = snap.skills["melvorD:Farming"]!;
    farm.masteryActions[0]!.masteryLevel = 1;
    farm.level = 98;
    farm.xp = 13_034_431 - 8;
    const mods = emptySimModifiers();
    const event = nextPassiveEvent(snap, farm, mods)!;
    expect(event).toMatchObject({
      kind: "plant", xp: 8, reaches99: false, wallHours: 0,
      inputs: { "melvorD:Potato_Seed": 3, "melvorD:Compost": 5 },
    });
    expect(event.productId).toBeUndefined();
    expect(event.quantity).toBeUndefined();
    expect(event.actionMasteryXp).toBeUndefined();
    snap.standardPlantingCost = false;
    expect(nextPassiveEvent(snap, farm, mods)).toBeUndefined();
    snap.standardPlantingCost = true;
    expect(simulateFarmingLeveling(snap, farm, mods).blocker).toContain("funded seed replacement");
    farm.xp += 0.5;
    expect(nextPassiveEvent(snap, farm, mods)?.reaches99).toBe(true);
    expect(simulateFarmingLeveling(snap, farm, mods)).toEqual({ activeHours: 0, wallHours: 0 });

    expect(nextPassiveEvent(snap, farm, mods, { "melvorD:Potato_Seed": 2, "melvorD:Compost": 5 })).toBeUndefined();
    expect(nextPassiveEvent(snap, farm, mods, { "melvorD:Potato_Seed": 3, "melvorD:Compost": 4 })).toBeUndefined();
    snap.lockedItemIds = ["melvorD:Potato_Seed"];
    expect(nextPassiveEvent(snap, farm, mods, { "melvorD:Potato_Seed": 3, "melvorD:Compost": 5 })).toBeUndefined();
    snap.lockedItemIds = [];
    snap.townshipCatalog!.incompleteTasks = [{ id: "task", itemGoals: [{ itemId: "melvorD:Compost", quantity: 1 }] }];
    snap.townshipCatalog!.incompleteTasksCount = 1;
    expect(nextPassiveEvent(snap, farm, mods)).toBeUndefined();
    snap.townshipCatalog!.incompleteTasksCount = 2;
    expect(nextPassiveEvent(snap, farm, mods)).toBeUndefined();
    snap.townshipCatalog!.incompleteTasksCount = 1;
    snap.farmingSavedPlots![0]!.compostLevel = 20;
    expect(nextPassiveEvent(snap, farm, mods, { "melvorD:Potato_Seed": 3, "melvorD:Compost": 5 })).toBeUndefined();
  });

  it("harvests before a funded replant, without treating the next crop as grown", () => {
    const snap = makeFarmSnapshot({
      lockedItemIds: [],
      standardPlantingCost: true,
      farmingSavedPlots: [{ id: "melvorD:AllotmentPlot1", state: 3, plantedId: "melvorD:Potatoes",
        compostId: "melvorD:Compost", compostLevel: 100, growthSeconds: 7200 }],
    });
    const farm = snap.skills["melvorD:Farming"]!;
    farm.masteryActions[0]!.masteryLevel = 1;
    farm.level = 98;
    farm.xp = 13_034_431 - 88;
    const mods = emptySimModifiers();
    const stock = { "melvorD:Potato_Seed": 3, "melvorD:Compost": 5 };
    expect(nextPassiveEvent(snap, farm, mods, stock)).toMatchObject({
      kind: "harvest", xp: 88, quantity: 10, productId: "melvorD:Potatoes",
      inputs: stock, reaches99: false,
    });
    farm.xp += 0.5;
    expect(nextPassiveEvent(snap, farm, mods, stock)?.reaches99).toBe(true);
    farm.xp = 13_034_431 - 79;
    expect(nextPassiveEvent(snap, farm, mods, stock)).toMatchObject({ xp: 80, reaches99: true });
    expect(nextPassiveEvent(snap, farm, mods, stock)?.inputs).toBeUndefined();
    farm.xp = 13_034_431 - 87;
    expect(nextPassiveEvent(snap, farm, mods, { ...stock, "melvorD:Potato_Seed": 2 }))
      .toMatchObject({ xp: 80, reaches99: false });
    expect(nextPassiveEvent(snap, farm, mods, { ...stock, "melvorD:Potato_Seed": 2 })?.inputs).toBeUndefined();
    farm.masteryActions[0]!.masteryLevel = 3;
    expect(nextPassiveEvent(snap, farm, mods, stock)).toMatchObject({ xp: 96, quantity: 12 });
    farm.masteryActions[0]!.masteryLevel = 16;
    expect(nextPassiveEvent(snap, farm, mods, stock)).toMatchObject({ quantity: 22, xp: 176 });
    farm.masteryActions[0]!.masteryLevel = 1;
    snap.standardPlantingCost = false;
    expect(nextPassiveEvent(snap, farm, mods, stock)).toMatchObject({ kind: "harvest" });
    expect(nextPassiveEvent(snap, farm, mods, stock)?.xp).toBeUndefined();
    snap.standardPlantingCost = true;
    farm.level = 1;
    farm.xp = 0;
    expect(nextPassiveEvent(snap, farm, mods, stock, 2)).toMatchObject({ xp: 88, inputs: stock });
    farm.xp = 4;
    expect(nextPassiveEvent(snap, farm, mods, stock, 2)).toMatchObject({ xp: 80 });
    expect(nextPassiveEvent(snap, farm, mods, stock, 2)?.inputs).toBeUndefined();
  });

  it("retains harvest mastery XP only when the underlying counters are available", () => {
    const snap = makeFarmSnapshot({
      farmingSavedPlots: [{ id: "melvorD:AllotmentPlot1", state: 3, plantedId: "melvorD:Potatoes",
        compostId: "melvorD:Compost", compostLevel: 100, growthSeconds: 7200 }],
    });
    const farm = snap.skills["melvorD:Farming"]!;
    farm.level = 1;
    farm.xp = 8;
    farm.masteryActions[0]!.masteryLevel = 1;
    farm.masteryActions[0]!.masteryXp = 0;
    farm.masteryPoolXp = 200;
    setFarmRealm(farm);
    farm.realmCurrentMasteryLevels = 39;
    expect(nextPassiveEvent(snap, farm, emptySimModifiers())).toMatchObject({
      xp: 80, actionMasteryXp: 46.92121212121212, poolMasteryXp: 11.73030303030302,
    });
    delete farm.realmMasteryUnlockLevels;
    expect(nextPassiveEvent(snap, farm, emptySimModifiers())?.actionMasteryXp).toBeUndefined();
  });

  it("requires a full pool purchase at exact mastery equality and cannot reuse the same pool XP", () => {
    const snap = makeFarmSnapshot();
    const farm = snap.skills["melvorD:Farming"]!;
    for (const action of farm.masteryActions) {
      action.masteryLevel = 98;
      action.masteryXp = xpForLevel(99);
    }
    const run = () => simulateFarmingMastery({ snapshot: snap, skill: farm, mods: emptySimModifiers() });
    farm.masteryPoolXp = 2.5;
    expect(run()).toMatchObject({ reachedTarget: false, plan: { poolTargets: [] } });
    farm.masteryPoolXp = 3;
    const funded = run();
    expect(funded).toMatchObject({ reachedTarget: true, residualWallHours: 0, finalPoolPct: 0 });
    expect(funded.plan.poolTargets.map(target => [target.actionId, target.poolXpSpent, target.toLevel]))
      .toEqual([
        ["melvorD:Potatoes", 1, 99], ["melvorD:Garum_Herb", 1, 99], ["melvorD:Magic_Logs", 1, 99],
      ]);
  });

  it("blocks unsupported future work while preserving true completion", () => {
    const snap = makeFarmSnapshot();
    const farm = snap.skills["melvorD:Farming"]!;
    const town = snap.skills["melvorD:Township"]!;
    expect(simulateFarmingLeveling(snap, farm, emptySimModifiers()).blocker).toContain("funded seed replacement");
    expect(simulateTownshipProgression(snap, town, emptySimModifiers()).blocker).toContain("repairs");
    expect(simulateFarmingMastery({ snapshot: snap, skill: farm, mods: emptySimModifiers() }).reachedTarget).toBe(false);
    expect(simulateFarmingLeveling(snap, { ...farm, level: 99 }, emptySimModifiers()).wallHours).toBe(0);
    expect(simulateTownshipProgression(snap, { ...town, level: 99 }, emptySimModifiers()).wallHours).toBe(0);
    const complete = { ...farm, masteryActions: farm.masteryActions.map((a) => ({ ...a, masteryLevel: 99 })) };
    expect(simulateFarmingMastery({ snapshot: snap, skill: complete, mods: emptySimModifiers() }).reachedTarget).toBe(true);
  });

  it("uses only empty plots and full seeds, and reports planting XP separately", () => {
    const snap = makeFarmSnapshot();
    const farm = snap.skills["melvorD:Farming"]!;
    const crop = farm.masteryActions[0]!;
    const batch = currentFarmingCropBatch(snap, farm, crop, emptySimModifiers())!;
    expect(batch.plots).toBe(3);
    expect(batch.seedCostQty).toBe(3);
    expect(batch.netSeedsPerHarvest).toBe(3);
    expect(batch.plantingXp).toBe(8);
    expect(batch.harvestQty).toBe(66);
    expect(batch.xpPerHarvest).toBe(8 + 8 * 66);
    expect(batch.blocker).toContain("seed replacement");
    snap.farmingEmptyPlotsByCategory!.allotment = 0;
    expect(currentFarmingCropBatch(snap, farm, crop, emptySimModifiers())).toBeUndefined();
    delete snap.farmingEmptyPlotsByCategory;
    expect(currentFarmingCropBatch(snap, farm, crop, emptySimModifiers())).toBeUndefined();
  });

  it("reports import-time growth checks without crediting a harvest", () => {
    const plot = { id: "melvorD:AllotmentPlot1", state: 2, plantedId: "melvorD:Potatoes", timer: { ticksLeft: 2, maxTicks: 144000 } };
    const snap = makeFarmSnapshot({ farmingSavedPlots: [plot] });
    const farm = snap.skills["melvorD:Farming"]!;
    const leveling = simulateFarmingLeveling(snap, farm, emptySimModifiers());
    expect(leveling.blocker).toContain("At import, wait 100 ms (2 ticks)");
    expect(leveling.blocker).toContain("survival is not established");
    const mastery = simulateFarmingMastery({ snapshot: snap, skill: farm, mods: emptySimModifiers() });
    expect(mastery.plan.supplyWarning).toBe(leveling.blocker);
    expect(mastery.reachedTarget).toBe(false);
    expect(mastery.produced?.size).toBe(0);

    snap.farmingSavedPlots = [plot, { id: "unknown", state: 2 }];
    expect(simulateFarmingLeveling(snap, farm, emptySimModifiers()).blocker).toContain("next growth check is unknown");
    snap.farmingSavedPlots = [{ ...plot, timer: { ticksLeft: 0, maxTicks: 144000 } }];
    expect(simulateFarmingLeveling(snap, farm, emptySimModifiers()).blocker).toContain("next growth check is unknown");
    snap.farmingSavedPlots = [plot, { id: "grown", state: 3 }];
    const grown = simulateFarmingMastery({ snapshot: snap, skill: farm, mods: emptySimModifiers() });
    expect(grown.plan.supplyWarning).toContain("harvest grown grown first");
    expect(grown.plan.supplyWarning).not.toContain("wait 100 ms");
    expect(grown.produced?.size).toBe(0);
  });

  it("uses the observed realm counts and growth seconds for Potato mastery at harvest", () => {
    const snap = makeFarmSnapshot();
    snap.globalModifiers.farmingCropsCannotDiePct = 100;
    const farm = {
      ...snap.skills["melvorD:Farming"]!,
      level: 1,
      xp: 0,
      realmTotalMasteryActions: 39,
      realmUnlockedMasteryActions: 1,
      realmCurrentMasteryLevels: 39,
      masteryPoolXp: 200,
    };
    const potato = { ...farm.masteryActions[0]!, masteryLevel: 1, masteryXp: 0 };
    const first = currentFarmingCropBatch(snap, farm, potato, emptySimModifiers())!;
    expect(first.harvestQty).toBe(10);
    expect(first.xpPerHarvest).toBe(88);
    expect(first.actionMxpPerHarvest).toBeCloseTo(46.92121212121212, 10);
    expect(first.poolMxpPerHarvest).toBeCloseTo(11.73030303030302, 10);
    expect(first.blocker).toContain("funded seed replacement");

    const spent = { ...farm, realmCurrentMasteryLevels: 41, masteryPoolXp: 25 };
    const atHarvest = currentFarmingCropBatch(snap, spent, { ...potato, masteryLevel: 3, masteryXp: 175 }, emptySimModifiers())!;
    expect(atHarvest.harvestQty).toBe(12);
    expect(atHarvest.xpPerHarvest).toBe(104);
    expect(atHarvest.actionMxpPerHarvest).toBeCloseTo(168.63291375291374, 10);
    expect(atHarvest.poolMxpPerHarvest).toBeCloseTo(42.15822843822843, 10);
  });

  it("does not treat an occupied saved plot as available for planting", () => {
    const snap = makeFarmSnapshot({ farmingEmptyPlotsByCategory: { allotment: 0, herb: 0, tree: 0 } });
    const farm = snap.skills["melvorD:Farming"]!;
    expect(currentFarmingCropBatch(snap, farm, farm.masteryActions[0]!, emptySimModifiers())).toBeUndefined();
  });

  it("preserves missing Township readings and genuine zero", () => {
    const snap = makeFarmSnapshot({ townshipPopulation: undefined, townshipGpPerHour: undefined });
    const tick = currentTownshipTick(snap, snap.skills["melvorD:Township"]!, emptySimModifiers());
    expect(tick.xp).toBeUndefined();
    expect(tick.gp).toBeUndefined();
    expect(tick.blocker).toContain("valid active timer");
    const zero = currentTownshipTick({ ...snap, townshipPopulation: 0, townshipGpPerHour: 0 },
      snap.skills["melvorD:Township"]!, emptySimModifiers());
    expect(zero.xp).toBe(0);
    expect(zero.gp).toBe(0);
  });

  it.each([
    [126_035, 50, 366_761],
    [108_030, 25, 392_959],
    [125_494, 50, 365_187],
  ])("reports current XP per citizen at population %i and education %i", (population, education, gp) => {
    const snap = makeFarmSnapshot({ townshipPopulation: population, townshipGpPerHour: gp });
    snap.townshipCatalog = { townHallMaxUpgrades: 8, townHallGpCost: 100_000_000,
      incompleteTasksCount: 0, educationPct: education };
    const tick = currentTownshipTick(snap, snap.skills["melvorD:Township"]!, emptySimModifiers());
    expect(tick.xp).toBe(population);
    expect(tick.gp).toBe(gp);
    expect(tick.blocker).toContain("valid active timer");
  });
});
