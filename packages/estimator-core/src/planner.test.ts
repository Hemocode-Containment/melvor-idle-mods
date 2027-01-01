import { describe, expect, it } from "vitest";
import {
  bestMultiTreeXpPerHour,
  buildCompletionEstimatePlan,
  createCompletionPlanJob,
  createCompletionProjectionJob,
  createOverviewJob,
  evaluateRemainingCompletion,
} from "./planner.ts";
import { BASE_SKILLS } from "./base-skills.ts";
import { combatSkillArrival, evaluateBestMonsterFight, evaluateDetailedDungeonClear } from "./combat-sim.ts";
import { createSupplyFrontierStats, type CurrentMethod } from "./current-method-model.ts";
import { createCurrentMethodsJob, finishSupplySearch, indexCurrentMethods } from "./current-methods.ts";
import { emptySimModifiers } from "./mastery-sim.ts";
import type { SimModifiers } from "./mastery-sim.ts";
import { buildRoutedUnlocks, computeUnlockRecommendations, createRoutedUnlockJob, markGapHoursFor } from "./unlocks.ts";
import type { UnlockPlannerContext } from "./unlocks.ts";
import { xpForLevel } from "./rates.ts";
import { DEFAULT_ESTIMATOR_CONFIG } from "./types.ts";
import type {
  AnalysisResult,
  BaseItemSnapshot,
  CompletionEstimatePlan,
  CompletionSnapshot,
  MasteryActionSnapshot,
  SkillSnapshot,
} from "./types.ts";

/** Measured search milliseconds differ per run; zero them so two plans compare strictly. */
function stablePlan(plan: CompletionEstimatePlan): CompletionEstimatePlan {
  for (const timing of [
    plan.searchTimings?.gp,
    plan.searchTimings?.pets,
    plan.searchTimings?.routes,
    plan.searchTimings?.max,
    plan.skillcapes?.timings?.routes,
    plan.skillcapes?.timings?.max,
  ]) {
    if (timing) timing.ms = 0;
  }
  return plan;
}

function makeBaseSnapshot(overrides: Partial<CompletionSnapshot> = {}): CompletionSnapshot {
  return {
    gamemodeId: "melvorD:Standard",
    gamemodeName: "Standard",
    isHardcore: false,
    isSupportedMode: true,
    hasExpansionsActive: false,
    gp: 5_000_000,
    slayerCoins: 20_000,
    combat: {
      maxHitpoints: 990,
      autoEatThresholdPct: 40,
      autoEatEfficiencyPct: 100,
      damageReductionPct: 42,
      attackIntervalMs: 2400,
      attackType: "melee",
      accuracy: 18_000,
      minHit: 80,
      maxHit: 420,
      evasionMelee: 12_000,
      evasionRanged: 12_000,
      evasionMagic: 12_000,
      monsterRespawnMs: 3000,
      hasSlayerBypass: false,
      slayerAreaNegation: 0,
    },
    skills: {
      "melvorD:Woodcutting": {
        id: "melvorD:Woodcutting",
        name: "Woodcutting",
        level: 70,
        virtualLevel: 70,
        xp: 737_627,
        unlocked: true,
        isCombat: false,
        hasMastery: true,
        masteryPoolXp: 500_000,
        baseMasteryPoolCap: 4_500_000,
        effectiveMasteryPoolCap: 4_500_000,
        masteryActions: [
          {
            id: "melvorD:Normal_Tree",
            name: "Normal Tree",
            levelReq: 1,
            masteryLevel: 50,
            masteryXp: 101_333,
            baseIntervalMs: 3000,
            baseXp: 10,
            productId: "melvorD:Normal_Logs",
            productQty: 1,
            inputs: [],
          },
          {
            id: "melvorD:Redwood_Tree",
            name: "Redwood Tree",
            levelReq: 90,
            masteryLevel: 1,
            masteryXp: 0,
            baseIntervalMs: 12_000,
            baseXp: 180,
            productId: "melvorD:Redwood_Logs",
            productQty: 1,
            inputs: [],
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
        realmTotalMasteryActions: 9,
        realmUnlockedMasteryActions: 5,
        realmCurrentMasteryLevels: 100,
        masteryTokenChancePct: 0.05,
      },
      "melvorD:Firemaking": {
        id: "melvorD:Firemaking",
        name: "Firemaking",
        level: 60,
        virtualLevel: 60,
        xp: 273_742,
        unlocked: true,
        isCombat: false,
        hasMastery: true,
        masteryPoolXp: 200_000,
        baseMasteryPoolCap: 4_500_000,
        effectiveMasteryPoolCap: 4_500_000,
        masteryActions: [
          {
            id: "melvorD:Yew_Logs",
            name: "Yew Logs",
            levelReq: 60,
            masteryLevel: 10,
            masteryXp: 1154,
            baseIntervalMs: 6000,
            baseXp: 200,
            productId: "melvorD:Ash",
            productQty: 1,
            inputs: [{ itemId: "melvorD:Yew_Logs", quantity: 1 }],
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
        realmTotalMasteryActions: 9,
        realmUnlockedMasteryActions: 5,
        realmCurrentMasteryLevels: 100,
        masteryTokenChancePct: 0.05,
      },
      "melvorD:Attack": {
        id: "melvorD:Attack",
        name: "Attack",
        level: 75,
        virtualLevel: 75,
        xp: 1_210_421,
        unlocked: true,
        isCombat: true,
        hasMastery: false,
        masteryPoolXp: 0,
        baseMasteryPoolCap: 0,
        effectiveMasteryPoolCap: 0,
        masteryActions: [],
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
        realmTotalMasteryActions: 9,
        realmUnlockedMasteryActions: 5,
        realmCurrentMasteryLevels: 100,
        masteryTokenChancePct: 0.05,
      },
      "melvorD:Farming": {
        id: "melvorD:Farming",
        name: "Farming",
        level: 65,
        virtualLevel: 65,
        xp: 449_428,
        unlocked: true,
        isCombat: false,
        hasMastery: true,
        masteryPoolXp: 100_000,
        baseMasteryPoolCap: 12_000_000,
        effectiveMasteryPoolCap: 12_000_000,
        masteryActions: [
          {
            id: "melvorD:Potato",
            name: "Potato",
            levelReq: 1,
            masteryLevel: 20,
            masteryXp: 4470,
            baseIntervalMs: 300_000,
            baseXp: 20,
            productId: "melvorD:Potato",
            productQty: 5,
            inputs: [],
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
        realmTotalMasteryActions: 9,
        realmUnlockedMasteryActions: 5,
        realmCurrentMasteryLevels: 100,
        masteryTokenChancePct: 0.05,
      },
    },
    items: {
      "melvorD:Clue_Chasers_Insignia": {
        id: "melvorD:Clue_Chasers_Insignia",
        name: "Clue Chasers Insignia",
        discovered: false,
        bankQty: 0,
        equipped: false,
        sellsForGp: 100,
        type: "Armour",
        category: "Combat",
        sources: [{ kind: "special", sourceId: "clue", sourceName: "Bank Tab 0", probability: 1, quantity: 1 }],
      },
      "melvorD:Ancient_Ring_Of_Mastery": {
        id: "melvorD:Ancient_Ring_Of_Mastery",
        name: "Ancient Ring of Mastery",
        discovered: false,
        bankQty: 0,
        equipped: false,
        sellsForGp: 50_000,
        type: "Ring",
        category: "Misc",
        sources: [{ kind: "skill", sourceId: "melvorD:Fishing", sourceName: "Fishing", probability: 0.0005, quantity: 1 }],
      },
      "melvorF:God_Chest_Drop": {
        id: "melvorF:God_Chest_Drop",
        name: "Aeris Platebody",
        discovered: false,
        bankQty: 0,
        equipped: false,
        sellsForGp: 10_000,
        type: "Armour",
        category: "Combat",
        sources: [{ kind: "chest", sourceId: "melvorF:Air_Chest", sourceName: "Open Air Chest", probability: 0.05, quantity: 1 }],
      },
    },
    monsters: {
      "melvorD:Golbin": {
        id: "melvorD:Golbin",
        name: "Golbin",
        combatLevel: 5,
        killCount: 0,
        isBoss: false,
        maxHitpoints: 50,
        attackType: "melee",
        maxHit: 12,
        attackIntervalMs: 2400,
        evasionMelee: 200,
        evasionRanged: 200,
        evasionMagic: 200,
        accuracy: 200,
        damageReductionPct: 0,
        slayerLevelReq: 0,
        inSlayerArea: false,
        dropItems: [],
      },
    },
    dungeons: {
      "melvorF:Air_God_Dungeon": {
        id: "melvorF:Air_God_Dungeon",
        name: "Air God Dungeon",
        completions: 0,
        monsterIds: ["melvorD:Golbin"],
        rewardChestId: "melvorF:Air_Chest",
        isGatekeeper: true,
      },
    },
    pets: {
      "melvorD:Beavis": {
        id: "melvorD:Beavis",
        name: "Beavis",
        unlocked: false,
        acquiredBy: "Woodcutting",
        sourceKind: "skill",
        skillId: "melvorD:Woodcutting",
      },
      "melvorF:B": {
        id: "melvorF:B",
        name: "B",
        unlocked: false,
        acquiredBy: "Township",
        sourceKind: "townshipTick",
      },
    },
    shopPurchasedIds: [],
    agilityBuiltObstacleIds: [],
    astrologyPurchasedLevels: {},
    summoningMarkCounts: {},
    townshipTasksCompleted: 5,
    townshipBuildingCount: 10,
    farmingPlotCount: 6,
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
      skillLevelsCurrent: 1200,
      skillLevelsMax: 2376,
      masteryCurrent: 10_000,
      masteryMax: 54_945,
      itemsCurrent: 500,
      itemsMax: 1281,
      monstersCurrent: 80,
      monstersMax: 161,
      petsCurrent: 12,
      petsMax: 56,
      totalPercent: 45.2,
    },
    ...overrides,
  };
}

function makeReuseSnapshot(): CompletionSnapshot {
  const snap = makeBaseSnapshot({ gp: 0 });
  // Distinguish unpriced training from repeatable, idle-safe clears.
  const base = { ...snap.monsters["melvorD:Golbin"]!, maxHit: 1 };
  snap.monsters = {
    "melvorD:Training": {
      ...base, id: "melvorD:Training", name: "Training", combatLevel: 70,
      maxHitpoints: 500, killCount: 1, gpDrop: { min: 100, max: 100 },
    },
    "melvorD:DungeonBoss": {
      ...base, id: "melvorD:DungeonBoss", name: "Dungeon Boss", isBoss: true,
      dungeonId: "melvorF:Air_God_Dungeon", gpDrop: { min: 10_000, max: 10_000 },
    },
  };
  snap.dungeons["melvorF:Air_God_Dungeon"] = {
    ...snap.dungeons["melvorF:Air_God_Dungeon"]!,
    monsterIds: ["melvorD:DungeonBoss"],
    isGatekeeper: false,
    fixedPetClears: true,
  };
  // One guaranteed first-clear reward and four further pet clears. A random
  // chest's expected clear count cannot be deducted from a fixed pet target.
  snap.items = {
    "melvorF:First_Clear": {
      ...makeAdviceItem("melvorF:First_Clear"),
      discovered: false,
      sources: [{ kind: "dungeon", sourceId: "melvorF:Air_God_Dungeon", sourceName: "Air God Dungeon", probability: 1, quantity: 1 }],
    },
  };
  snap.pets = {
    "melvorD:DungeonPet": {
      id: "melvorD:DungeonPet", name: "Dungeon Pet", unlocked: false,
      acquiredBy: "Dungeon", sourceKind: "dungeon", sourceId: "melvorF:Air_God_Dungeon", weight: 5,
    },
  };
  return snap;
}

const ADVICE_COMBAT_SKILLS: Record<string, true> = {
  "melvorD:Attack": true,
  "melvorD:Strength": true,
  "melvorD:Defence": true,
  "melvorD:Hitpoints": true,
  "melvorD:Ranged": true,
  "melvorD:Magic": true,
  "melvorD:Prayer": true,
  "melvorD:Slayer": true,
};

function makeAdviceSkill(
  id: string,
  name: string,
  overrides: Partial<SkillSnapshot> = {},
): SkillSnapshot {
  return {
    id,
    name,
    level: 99,
    virtualLevel: 120,
    xp: xpForLevel(120) + 1,
    unlocked: true,
    isCombat: ADVICE_COMBAT_SKILLS[id] === true,
    hasMastery: ADVICE_COMBAT_SKILLS[id] !== true,
    masteryPoolXp: 12_500_000,
    baseMasteryPoolCap: 12_500_000,
    effectiveMasteryPoolCap: 12_500_000,
    masteryActions: [],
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
    realmTotalMasteryActions: 0,
    realmUnlockedMasteryActions: 0,
    realmCurrentMasteryLevels: 0,
    masteryTokenChancePct: 0,
    ...overrides,
  };
}

function makeAdviceAction(
  id: string,
  name: string,
  overrides: Partial<MasteryActionSnapshot> = {},
): MasteryActionSnapshot {
  return {
    id,
    name,
    levelReq: 1,
    masteryLevel: 99,
    masteryXp: 999_999_999,
    baseIntervalMs: 2000,
    baseXp: 50,
    productQty: 1,
    inputs: [],
    ...overrides,
  };
}

function makeAdviceItem(
  id: string,
  options: { name?: string; bankQty?: number; sellsForGp?: number } = {},
): BaseItemSnapshot {
  return {
    id,
    name: options.name ?? id,
    discovered: true,
    bankQty: options.bankQty ?? 0,
    equipped: false,
    sellsForGp: options.sellsForGp ?? 0,
    type: "Misc",
    category: "Misc",
    sources: [],
  };
}

/** Cheap advisory fixture: all skills at 120 XP except one stocked near-99 Firemaking target. */
function makeAdviceSnapshot(complete = false): CompletionSnapshot {
  const skills: Record<string, SkillSnapshot> = {};
  for (const [id, name] of BASE_SKILLS) {
    if (id === "melvorD:Woodcutting") {
      skills[id] = makeAdviceSkill(id, name, {
        masteryActions: [
          makeAdviceAction("melvorD:Normal_Tree", "Normal Tree", {
            productId: "melvorD:Normal_Logs",
          }),
        ],
        realmTotalMasteryActions: 1,
        realmUnlockedMasteryActions: 1,
        realmCurrentMasteryLevels: 99,
      });
    } else if (id === "melvorD:Firemaking" && !complete) {
      skills[id] = makeAdviceSkill(id, name, {
        level: 98,
        virtualLevel: 98,
        xp: xpForLevel(99) - 500_000,
        masteryActions: [
          makeAdviceAction("melvorD:Yew_Logs", "Yew Logs", {
            levelReq: 60,
            baseIntervalMs: 6000,
            baseXp: 10_000_000,
            productId: "melvorD:Ash",
            inputs: [{ itemId: "melvorD:Yew_Logs", quantity: 1 }],
          }),
        ],
        realmTotalMasteryActions: 1,
        realmUnlockedMasteryActions: 1,
        realmCurrentMasteryLevels: 99,
      });
    } else {
      skills[id] = makeAdviceSkill(id, name);
    }
  }

  return makeBaseSnapshot({
    gp: complete ? 250_000_000 : 5_000_000,
    skills,
    items: {
      "melvorD:Normal_Logs": makeAdviceItem("melvorD:Normal_Logs", {
        name: "Normal Logs",
        sellsForGp: 10,
      }),
      "melvorD:Yew_Logs": makeAdviceItem("melvorD:Yew_Logs", {
        name: "Yew Logs",
        bankQty: 100,
      }),
      "melvorD:Ash": makeAdviceItem("melvorD:Ash", { name: "Ash" }),
    },
    monsters: {},
    dungeons: {},
    pets: {
      "melvorD:Beavis": {
        id: "melvorD:Beavis",
        name: "Beavis",
        unlocked: complete,
        acquiredBy: "Woodcutting",
        sourceKind: "skill",
        skillId: "melvorD:Woodcutting",
      },
    },
    shopPurchasedIds: [],
    agilityBuiltObstacleIds: [],
    astrologyPurchasedLevels: {},
    summoningMarkCounts: {},
    townshipTasksCompleted: 0,
    townshipBuildingCount: 0,
    farmingPlotCount: 0,
    currentProgress: complete
      ? {
          skillLevelsCurrent: 2376,
          skillLevelsMax: 2376,
          masteryCurrent: 54_945,
          masteryMax: 54_945,
          itemsCurrent: 1281,
          itemsMax: 1281,
          monstersCurrent: 161,
          monstersMax: 161,
          petsCurrent: 56,
          petsMax: 56,
          totalPercent: 100,
        }
      : {
          skillLevelsCurrent: 2375,
          skillLevelsMax: 2376,
          masteryCurrent: 54_945,
          masteryMax: 54_945,
          itemsCurrent: 1281,
          itemsMax: 1281,
          monstersCurrent: 161,
          monstersMax: 161,
          petsCurrent: 55,
          petsMax: 56,
          totalPercent: 99.5,
        },
  });
}

function buildProjectionEstimate(
  snapshot: CompletionSnapshot,
  config = DEFAULT_ESTIMATOR_CONFIG,
): CompletionEstimatePlan {
  const job = createCompletionProjectionJob(snapshot, config);
  job.stepBatch(Infinity);
  return job.finalize();
}

describe("bounded overview", () => {
  const config = { ...DEFAULT_ESTIMATOR_CONFIG, simulationFidelity: "full" as const };
  const goal = { kind: "skill", skillId: "melvorD:Firemaking" } as const;

  /** Woodcutting's sellable output is unrelated to the Firemaking stock previews. */
  function monitorLogPricing(snapshot: CompletionSnapshot): () => number {
    const logs = snapshot.items["melvorD:Normal_Logs"]!;
    const price = logs.sellsForGp;
    let reads = 0;
    Object.defineProperty(logs, "sellsForGp", { get: () => { reads++; return price; } });
    return () => reads;
  }

  function finishSkillAnalysis(work: Generator<AnalysisResult | undefined, AnalysisResult>) {
    for (let i = 0; i < 1_000; i++) {
      const step = work.next();
      if (step.done) {
        if (step.value.kind !== "skill") throw new Error("Expected a skill analysis.");
        return step.value.targets;
      }
    }
    throw new Error("Skill analysis did not finish within the fixture's step limit.");
  }

  it("delegates unstarted pets and restores local work after a worker failure", () => {
    const job = createOverviewJob(makeAdviceSnapshot(true), config, 100, () => 0);
    expect(job.methodsReady).toBe(false);
    const before = job.revision;
    expect(job.takePets()).toBe(true);
    expect(job.takePets()).toBe(false);
    expect(job.snapshot().phases.pets).toBe("complete");
    expect(job.revision).toBeGreaterThan(before);
    job.returnPets();
    expect(job.snapshot().phases.pets).toBe("pending");
    for (let i = 0; !job.methodsReady; i++) {
      expect(i).toBeLessThan(1_000);
      job.stepBatch(0.000001);
    }
    for (let i = 0; job.snapshot().phases.pets !== "complete"; i++) {
      expect(i).toBeLessThan(1_000);
      job.stepBatch(0.000001);
    }
    expect(job.takePets()).toBe(false);
  });

  it("gives unfinished phases turns without charging time between slices", () => {
    let clock = 100;
    const job = createOverviewJob(makeAdviceSnapshot(), config, 100, () => clock);
    expect(job.stepBatch(0)).toBe(true);
    for (let i = 0; job.snapshot().phases.methods !== "complete"; i++) {
      expect(i).toBeLessThan(1_000);
      job.refineBatch(0.000001);
    }
    const phases = new Set<string>();
    for (let i = 0; i < 8; i++) {
      clock += 120_000; // queued time is not active search time
      job.refineBatch(0.000001);
      const state = job.snapshot().phases;
      for (const phase of ["roadmap", "gp", "pets", "routes"] as const) {
        if (state[phase] === "running" || state[phase] === "complete") phases.add(phase);
      }
    }
    expect([...phases].sort()).toEqual(["gp", "pets", "roadmap", "routes"]);
    expect(job.canRefine).toBe(true);
  });

  it("keeps searching when a GP pick stabilizes but other eligible picks are empty", () => {
    let clock = 100;
    let tick = 0;
    const snapshot = makeAdviceSnapshot(true);
    for (let i = 0; i < 20; i++) {
      snapshot.skills["melvorD:Woodcutting"]!.masteryActions.push(
        makeAdviceAction(`melvorD:Slow_Tree_${i}`, `Slow Tree ${i}`, {
          productId: "melvorD:Normal_Logs", baseIntervalMs: 10_000,
        }),
      );
    }
    const job = createOverviewJob(snapshot, { ...config, allowManualBossClears: false }, 100, () => {
      const value = clock;
      clock += tick;
      return value;
    });
    job.stepBatch(0);
    job.prioritizeSupplies();
    for (let i = 0; job.snapshot().phases.methods !== "complete"; i++) {
      expect(i).toBeLessThan(1_000);
      job.refineBatch(0.000001);
    }
    tick = 60_000;
    job.refineBatch(0.000001);
    job.refineBatch(0.000001);
    expect(job.suppliesReady).toBe(false);
    let sawActiveWhileSearching = false;
    for (let i = 0; !job.suppliesReady; i++) {
      expect(i).toBeLessThan(1_000);
      job.refineBatch(0.000001);
      if (!job.suppliesReady && job.snapshot().plan.gpComparison?.active) sawActiveWhileSearching = true;
    }
    expect(sawActiveWhileSearching).toBe(true);
    expect(job.snapshot().phases.gp).toBe("complete");
    expect(job.snapshot().plan.gpComparison?.active).toBeDefined();
    expect(job.snapshot().plan.gpComparison?.searchStopped).toBeUndefined();
  });

  it("hands an in-progress initial overview to a focused supply request", () => {
    const job = createOverviewJob(makeAdviceSnapshot(), config, 100, () => 0);
    job.stepBatch(0.000001);
    expect(job.activePhase).toBe("roadmap");
    job.prioritizeSupplies();
    expect(job.stepBatch(1)).toBe(true);
    expect(job.canRefine).toBe(true);
    for (let i = 0; !job.suppliesReady; i++) {
      expect(i).toBeLessThan(10_000);
      job.refineBatch(0.000001);
    }
    expect(job.snapshot().phases.gp).toBe("complete");
    expect(job.snapshot().phases.roadmap).toBe("partial");
  });

  it("resumes an expired initial overview, prioritizes GP and gates supply analysis", () => {
    let clock = 100;
    const job = createOverviewJob(makeAdviceSnapshot(true), config, 100, () => clock);
    expect(job.stepBatch(0)).toBe(true);
    expect(job.canRefine).toBe(true);
    expect(job.suppliesReady).toBe(false);
    const initialRevision = job.revision;
    job.prioritizeSupplies();
    for (let i = 0; !job.suppliesReady; i++) {
      expect(i).toBeLessThan(10_000);
      job.refineBatch(0.000001);
      if (job.snapshot().phases.methods === "complete" && !job.suppliesReady) {
        expect(() => job.analysis({
          kind: "supplies", skillId: goal.skillId, level: 99, methodId: "missing",
        })).toThrow("GP comparison has not settled");
        expect(job.analysis(goal)).toBeDefined();
      }
      clock += 1;
    }
    expect(job.revision).toBeGreaterThan(initialRevision);
    expect(job.snapshot().phases.gp).toBe("complete");
    expect(job.snapshot().plan.gpComparison?.searchStopped).toBeUndefined();
    for (let i = 0; job.canRefine; i++) {
      expect(i).toBeLessThan(10_000);
      job.refineBatch(0.000001);
      clock += 1;
    }
    expect(job.refineBatch(1)).toBe(true);
    expect(job.snapshot().phases.routes).toBe("complete");
  });

  it("exposes independent baseline skill statuses and settles an inherited expired deadline without work", () => {
    const snap = makeAdviceSnapshot(true);
    snap.skills["melvorD:Firemaking"]!.xp = xpForLevel(99) + 0.25;
    snap.skills["melvorD:Firemaking"]!.unlocked = false;
    const job = createOverviewJob(snap, config, 50, () => 50);
    const first = job.snapshot();
    expect(first.plan.isComplete).toBe(true);
    expect(first.skills.map((row) => row.skillId)).toEqual(BASE_SKILLS.map(([id]) => id));
    expect(first.skills.find((row) => row.skillId === "melvorD:Firemaking")).toMatchObject({
      locked: true,
      targets: [
        { level: 99, reached: true },
        { level: 120, reached: false, fastest: { blockedBy: "Firemaking is locked in this save." } },
      ],
    });
    first.skills[0]!.targets.length = 0;
    expect(job.snapshot().skills[0]!.targets).toHaveLength(2);
    expect(job.stepBatch(0)).toBe(true);
    expect(job.snapshot().phases).toEqual({
      roadmap: "complete", methods: "partial", gp: "notRun", pets: "notRun", routes: "notRun",
    });
    expect(job.snapshot().plan).toMatchObject({ isComplete: true, advicePending: false, unlocksPending: false });
    expect(job.snapshot().plan.gpComparison).toBeUndefined();
  });

  it("takes non-draining roadmap snapshots and marks a started roadmap partial at its absolute boundary", () => {
    let clock = 80;
    const job = createOverviewJob(makeAdviceSnapshot(), config, 100, () => clock);
    expect(job.stepBatch(0)).toBe(false);
    expect(job.snapshot().phases.roadmap).toBe("running");
    expect(job.stepBatch(0.000001)).toBe(false);
    const before = job.snapshot();
    expect(before.phases.roadmap).toBe("running");
    expect(job.snapshot()).toEqual(before);
    clock = 82;
    expect(job.stepBatch(1)).toBe(false);
    const cutoff = job.snapshot();
    expect(cutoff.phases.roadmap).toBe("partial");
    expect(cutoff.plan.unlocksPending).toBe(false);
    expect(cutoff.plan.unlockRoadmap).toEqual(before.plan.unlockRoadmap);
    clock = 100;
    expect(job.stepBatch(0)).toBe(true);
    expect(job.snapshot().phases).toEqual({
      roadmap: "partial", methods: "partial", gp: "notRun", pets: "notRun", routes: "notRun",
    });
  });

  it("takes non-draining snapshots without promoting a partial objective into an unlock score", () => {
    const observed = createCompletionProjectionJob(makeBaseSnapshot(), config);
    for (let i = 0; i < 1_000; i++) {
      const done = observed.stepBatch(0);
      const first = observed.snapshot();
      const second = observed.snapshot();
      expect(second).toEqual(first);
      expect(first.bestLongTermUnlock).toBeNull();
      expect(first.bestRoiUnlock).toBeNull();
      if (done) break;
      expect(i).toBeLessThan(999);
    }
    const withSnapshots = observed.finalize();
    expect(withSnapshots.blockers?.length).toBeGreaterThan(0);
    const uninterrupted = createCompletionProjectionJob(makeBaseSnapshot(), config);
    uninterrupted.stepBatch(Infinity);
    const direct = uninterrupted.finalize();
    expect({
      bestLongTermUnlock: withSnapshots.bestLongTermUnlock,
      bestRoiUnlock: withSnapshots.bestRoiUnlock,
      runnerUpUnlocks: withSnapshots.runnerUpUnlocks,
      unlockRoadmap: withSnapshots.unlockRoadmap,
    }).toEqual({
      bestLongTermUnlock: direct.bestLongTermUnlock,
      bestRoiUnlock: direct.bestRoiUnlock,
      runnerUpUnlocks: direct.runnerUpUnlocks,
      unlockRoadmap: direct.unlockRoadmap,
    });
  });

  it("allows a started method index to spill and skips expired GP without publishing a partial index", () => {
    let clock = 0;
    const job = createOverviewJob(makeAdviceSnapshot(true), config, 100, () => clock);
    job.stepBatch(0.000001);
    expect(job.snapshot().phases.methods).toBe("running");
    clock = 50;
    for (let i = 0; job.snapshot().phases.methods === "running"; i++) {
      expect(i).toBeLessThan(1_000);
      job.stepBatch(0.000001);
    }
    expect(job.snapshot().phases.methods).toBe("complete");
    expect(job.snapshot().phases.gp).toBe("notRun");
    expect(job.snapshot().plan.gpComparison).toBeUndefined();
    expect(job.snapshot().phases.pets).toBe("running");
    job.stepBatch(0.000001);
    clock = 100;
    expect(job.stepBatch(0)).toBe(true);
    const end = job.snapshot();
    expect(end.phases).toEqual({
      roadmap: "complete", methods: "complete", gp: "notRun", pets: "partial", routes: "notRun",
    });
    expect(end.plan.petFarms?.searchStopped).toBe(true);
    expect(job.stepBatch(100)).toBe(true);
    expect(job.snapshot()).toEqual(end);
  });

  it("settles a promoted but unstarted phase without publishing untouched results", () => {
    let clock = 0;
    const job = createOverviewJob(makeAdviceSnapshot(true), config, 100, () => clock);
    expect(job.snapshot().phases.methods).toBe("running");
    clock = 100;
    expect(job.stepBatch(0)).toBe(true);
    expect(job.snapshot().phases).toEqual({
      roadmap: "complete", methods: "partial", gp: "notRun", pets: "notRun", routes: "notRun",
    });
    expect(job.snapshot().plan.gpComparison).toBeUndefined();
  });

  it("marks a started but incomplete index partial without consuming it", () => {
    let clock = 0;
    const job = createOverviewJob(makeAdviceSnapshot(true), config, 100, () => clock);
    job.stepBatch(0.000001);
    expect(job.snapshot().phases.methods).toBe("running");
    clock = 100;
    expect(job.stepBatch(0)).toBe(true);
    expect(job.snapshot().phases).toEqual({
      roadmap: "complete", methods: "partial", gp: "notRun", pets: "notRun", routes: "notRun",
    });
    expect(job.snapshot().plan.gpComparison).toBeUndefined();
    expect(job.snapshot().plan.petFarms).toBeUndefined();
    expect(() => job.analysis(goal)).toThrow("Method indexing did not finish");
  });

  it("can analyze an unexamined skill after a pet cutoff without starting routes", () => {
    let clock = 0;
    const snapshot = makeAdviceSnapshot();
    const job = createOverviewJob(snapshot, config, 100, () => clock);
    const logPriceReads = monitorLogPricing(snapshot);
    clock = 10;
    job.stepBatch(1);
    job.stepBatch(0.000001);
    clock = 50;
    for (let i = 0; job.activePhase === "methods"; i++) {
      expect(i).toBeLessThan(1_000);
      job.stepBatch(0.000001);
    }
    expect(job.activePhase).toBe("pets");
    job.stepBatch(0.000001);
    clock = 100;
    expect(job.stepBatch(0)).toBe(true);
    const cutoff = job.snapshot();
    expect(cutoff.phases).toMatchObject({ methods: "complete", gp: "notRun", pets: "partial", routes: "notRun" });
    expect(cutoff.plan.gpComparison).toBeUndefined();
    expect(cutoff.skills.find((row) => row.skillId === goal.skillId)?.targets).toEqual([]);
    const work = job.analysis(goal);
    expect(job.snapshot()).toEqual(cutoff);
    const targets = finishSkillAnalysis(work);
    expect(targets.map((target) => target.level)).toEqual([99, 120]);
    expect(targets[0]?.stock.currentStock).toMatchObject({
      prepHours: 0,
      steps: [expect.objectContaining({ kind: "train" })],
    });
    expect(logPriceReads()).toBe(0);
    expect(job.snapshot().plan.gpComparison).toBeUndefined();
  });

  it("publishes stock previews while the GP scan still has work", () => {
    const job = createOverviewJob(makeAdviceSnapshot(), config, 100, () => 0);
    for (let i = 0; job.activePhase !== "gp"; i++) {
      expect(i).toBeLessThan(1_000);
      job.stepBatch(1);
    }
    job.stepBatch(0.000001);
    job.stepBatch(12);
    const early = job.snapshot();
    expect(early.phases.gp).toBe("running");
    expect(early.skills.find(row => row.skillId === "melvorD:Firemaking")?.targets[0]?.currentStock)
      .toMatchObject({ prepHours: 0, steps: [expect.objectContaining({ kind: "train" })] });
    expect(job.suppliesReady).toBe(false);
  });
  it("freezes started GP once and retains it across pets and complete routes", () => {
    let clock = 0;
    const snapshot = makeAdviceSnapshot(true);
    const job = createOverviewJob(snapshot, config, 100, () => clock);
    const logPriceReads = monitorLogPricing(snapshot);
    for (let i = 0; job.snapshot().phases.methods !== "complete"; i++) {
      expect(i).toBeLessThan(1_000);
      job.stepBatch(0.000001);
    }
    expect(logPriceReads()).toBe(0);
    for (let i = 0; logPriceReads() === 0; i++) {
      expect(i).toBeLessThan(1_000);
      job.stepBatch(0.000001);
    }
    expect(job.snapshot().phases.gp).toBe("running");
    clock = 45;
    job.stepBatch(1);
    const gp = job.snapshot().plan.gpComparison;
    expect(job.snapshot().phases.gp).toBe("partial");
    expect(gp?.searchStopped).toBeDefined();
    for (let i = 0; job.snapshot().phases.pets !== "complete"; i++) {
      expect(i).toBeLessThan(1_000);
      job.stepBatch(0.000001);
    }
    if (job.activePhase === "routes") expect(job.stepBatch(1)).toBe(true);
    const result = job.snapshot();
    expect(job.activePhase).toBeUndefined();
    expect(result.phases.routes).toBe("complete");
    expect(result.plan.gpComparison).toEqual(gp);
    expect(result.plan.petFarms).toEqual({});
    expect(result.skills.every((row) => row.reached && !row.summaryStopped)).toBe(true);
    expect(result.plan.skillcapes).toBeUndefined();
    expect(result.plan.searchTimings?.max).toBeUndefined();
  });

  it("publishes the actual ranking when the GP phase completes", () => {
    let clock = 0;
    const snapshot = makeAdviceSnapshot(true);
    const job = createOverviewJob(snapshot, config, 100, () => clock);
    const logPriceReads = monitorLogPricing(snapshot);
    for (let i = 0; job.snapshot().phases.gp !== "complete"; i++) {
      expect(i).toBeLessThan(1_000);
      job.stepBatch(0.000001);
    }
    const ranked = job.snapshot().plan.gpComparison;
    expect(logPriceReads()).toBeGreaterThan(0);
    expect(ranked?.active?.name).toContain("Normal Tree");
    expect(ranked?.active?.gpPerHour).toBeGreaterThan(0);
    expect(ranked?.searchStopped).toBeUndefined();
    clock = 100;
    expect(job.stepBatch(0)).toBe(true);
    expect(job.snapshot().plan.gpComparison).toEqual(ranked);
  });

  it("keeps a finished 99 when the 120 preview is cut off, without publishing skipped GP", () => {
    const deadline = 10_000;
    let clock = 0;
    let tick = 0;
    const snapshot = makeAdviceSnapshot();
    const job = createOverviewJob(snapshot, { ...config, routeDetours: true }, deadline, () => (clock += tick));
    const logPriceReads = monitorLogPricing(snapshot);
    clock = 1_000;
    expect(job.stepBatch(1)).toBe(false);
    expect(job.activePhase).toBe("methods");
    job.stepBatch(0.000001);
    clock = 6_500;
    for (let i = 0; job.activePhase === "methods"; i++) {
      expect(i).toBeLessThan(1_000);
      expect(job.stepBatch(0.000001)).toBe(false);
    }
    expect(job.activePhase).toBe("routes");
    const before = job.snapshot();
    expect(before.phases).toEqual({
      roadmap: "notRun", methods: "complete", gp: "notRun", pets: "notRun", routes: "running",
    });
    const firemaking = (skills: typeof before.skills) => skills.find((row) => row.skillId === "melvorD:Firemaking")!;
    expect(firemaking(before.skills).targets).toEqual([]);
    expect(job.analysis(goal)).toBeDefined();
    tick = 1;
    for (let i = 0; !firemaking(job.snapshot().skills).targets.length; i++) {
      expect(i).toBeLessThan(100);
      expect(job.stepBatch(4)).toBe(false);
    }
    const partial = firemaking(job.snapshot().skills);
    expect(partial.targets).toEqual([expect.objectContaining({
      level: 99,
      currentStock: expect.objectContaining({ prepHours: 0, steps: [expect.objectContaining({ kind: "train" })] }),
    })]);
    clock = deadline;
    expect(job.stepBatch(0)).toBe(true);
    const result = job.snapshot();
    expect(job.activePhase).toBeUndefined();
    expect(result.phases).toEqual({ ...before.phases, routes: "partial" });
    expect(firemaking(result.skills)).toEqual({ ...partial, summaryStopped: true });
    expect(result.plan).toEqual({ ...before.plan, advicePending: false, unlocksPending: false });
    expect(result.plan.gpComparison).toBeUndefined();
    const targets = finishSkillAnalysis(job.analysis(goal));
    expect(targets.map((target) => target.level)).toEqual([99, 120]);
    expect(targets[0]?.stock).toEqual(partial.targets[0]);
    expect(targets[1]?.stock.currentStock?.steps[0]?.kind).toBe("train");
    expect(logPriceReads()).toBe(0);
  });
});

describe("current-save supplies", () => {
  const logs = "melvorD:Normal_Logs";
  const coal = "melvorD:Coal_Ore";
  const ore = "melvorD:Copper_Ore";

  function activity(id: string, overrides: Partial<CurrentMethod> = {}): CurrentMethod {
    return {
      id, name: id, hours: 1, lane: "active", setup: [], leadSkillIds: [],
      xp: {}, inputs: {}, outputs: {}, gp: 0, gpCost: 0, idleSafe: true,
      ...overrides,
    };
  }

  it("adds newly unlocked methods without resampling an unaffected skill", () => {
    const snapshot = makeBaseSnapshot();
    const job = createCurrentMethodsJob(snapshot, DEFAULT_ESTIMATOR_CONFIG);
    expect(job.stepBatch(0)).toBe(false);
    expect(job.stepBatch(Infinity)).toBe(true);
    const woodcutting = "melvorD:Woodcutting";
    const firemaking = "melvorD:Firemaking";
    const original = job.methods.forSkill(firemaking)[0];
    expect(original?.name).toBeTruthy();
    expect(job.methods.forSkill(woodcutting).some((method) => method.outputs["melvorD:Redwood_Logs"])).toBe(false);
    const higher = {
      ...snapshot,
      skills: { ...snapshot.skills, [woodcutting]: { ...snapshot.skills[woodcutting]!, level: 90 } },
    };
    const next = createCurrentMethodsJob(higher, DEFAULT_ESTIMATOR_CONFIG, {
      previous: job.methods, skills: new Set([woodcutting]), combat: false,
    });
    expect(next.stepBatch(Infinity)).toBe(true);
    expect(next.methods.forSkill(woodcutting).some((method) => method.outputs["melvorD:Redwood_Logs"])).toBe(true);
    expect(next.methods.forSkill(firemaking)[0]).toBe(original);
  });

  it("rejects a cyclic source while retaining the valid supplier and its actual input chain", () => {
    const furnace = activity("furnace", { inputs: { [logs]: 1 }, outputs: { [coal]: 1 } });
    const cycle = activity("cycle", { inputs: { [coal]: 1 }, outputs: { [logs]: 1 } });
    const forest = activity("forest", { outputs: { [logs]: 2 } });
    const methods = indexCurrentMethods(makeBaseSnapshot(), [cycle, furnace, forest]);
    const [plan] = finishSupplySearch(methods.solve(furnace));
    expect(plan?.steps.map(({ method, batches }) => [method.id, batches])).toEqual([
      ["forest", 0.5],
      ["furnace", 1],
    ]);
    expect(plan?.stock).toEqual({ [coal]: 1 });
  });

  it("preserves the time-versus-GP frontier and credits shared replacement output just once", () => {
    const producer = activity("producer", { inputs: { [logs]: 1, [ore]: 1 }, gp: 1100 });
    const fast = activity("fast", { hours: 0.5, gpCost: 100, outputs: { [logs]: 1, [ore]: 1 } });
    const free = activity("free", { hours: 1, outputs: { [logs]: 1, [ore]: 1 } });
    const methods = indexCurrentMethods(makeBaseSnapshot(), [producer, fast, free]);
    const frontier = finishSupplySearch(methods.solve(producer));
    expect(frontier.map((plan) => [plan.activeHours, plan.gp - plan.gpCost, plan.steps.length])).toEqual([
      [1.5, 1000, 2],
      [2, 1100, 2],
    ]);
    expect(frontier.map((plan) => plan.stock)).toEqual([{}, {}]);
  });

  it.each([
    { opening: "acyclic", cyclic: false },
    { opening: "cyclic", cyclic: true },
  ])("keeps ordered cash, sale, reserve and XP alternatives with a $opening opening graph", ({ cyclic }) => {
    const woodcutting = "melvorD:Woodcutting";
    const gem = "melvorD:Topaz";
    const snapshot = makeBaseSnapshot();
    snapshot.items[ore] = makeAdviceItem(ore, { sellsForGp: 2 });
    snapshot.items[gem] = makeAdviceItem(gem, { sellsForGp: 4 });
    const outputs = { [logs]: 1 };
    const consumer = activity("consumer", { inputs: { [logs]: 2 }, gpCost: 1 });
    const methods = indexCurrentMethods(snapshot, [
      // The disconnected cycle exercises opening-price fallback without affecting ordered plans.
      ...(cyclic ? [
        activity("open-a", {
          sourceKind: "chest", sourceId: "melvorD:ChestA", hours: 0, outputs: { "melvorD:ChestB": 1 },
        }),
        activity("open-b", {
          sourceKind: "chest", sourceId: "melvorD:ChestB", hours: 0, outputs: { "melvorD:ChestA": 1 },
        }),
      ] : []),
      // The byproducts both sell for 4 GP; the earlier method ID wins, not the first indexed supplier.
      activity("z-tied", { outputs: { ...outputs, [gem]: 1 }, gp: 5 }),
      activity("a-tied", { outputs: { ...outputs, [ore]: 2 }, gp: 5 }),
      activity("more-cash", { outputs, hours: 2, gp: 9 }),
      activity("more-sale-value", { outputs: { ...outputs, [gem]: 2 }, hours: 2, gp: 3 }),
      // These out-earn more-sale-value in cash so stock and XP rejections reach the cash partition.
      activity("reserves-coal", { outputs: { ...outputs, [coal]: 1 }, hours: 3, gp: 4 }),
      activity("trains", { outputs, hours: 4, gp: 4, xp: { [woodcutting]: 25 } }),
    ]);
    const options = { stock: { [logs]: 1 }, discrete: true };
    const tradeoffs = [
      [[["a-tied", 1], ["consumer", 1]], 2, { [ore]: 2 }, 4, {}],
      [[["more-cash", 1], ["consumer", 1]], 3, {}, 8, {}],
      [[["more-sale-value", 1], ["consumer", 1]], 3, { [gem]: 2 }, 2, {}],
    ];

    const unreserved = finishSupplySearch(methods.solve(consumer, options));
    const unreservedStats = createSupplyFrontierStats();
    expect(finishSupplySearch(methods.solve(consumer, { ...options, frontierStats: unreservedStats }))).toEqual(unreserved);
    expect(unreservedStats.cashRejectAfterBasic).toBeGreaterThan(0);
    expect(unreserved.map((plan) => [
      plan.steps.map(({ method, batches }) => [method.id, batches]),
      plan.activeHours,
      plan.stock,
      plan.gp - plan.gpCost,
      plan.xp,
    ])).toEqual(tradeoffs);
    const reservedOptions = { ...options, reserve: new Set([coal]), goals: new Set([woodcutting]) };
    const baseline = finishSupplySearch(methods.solve(consumer, reservedOptions));

    const stats = createSupplyFrontierStats();
    const measured = finishSupplySearch(methods.solve(consumer, { ...reservedOptions, frontierStats: stats }));

    expect(measured).toEqual(baseline);
    expect(measured.map((plan) => [
      plan.steps.map(({ method, batches }) => [method.id, batches]),
      plan.activeHours,
      plan.stock,
      plan.gp - plan.gpCost,
      plan.xp,
    ])).toEqual([
      ...tradeoffs,
      [[["reserves-coal", 1], ["consumer", 1]], 4, { [coal]: 1 }, 3, {}],
      [[["trains", 1], ["consumer", 1]], 5, {}, 3, { [woodcutting]: 25 }],
    ]);
    expect(stats.economyComparisons).toBe(0);
    expect(stats.comparisons).toBe(
      stats.rejectBasic + stats.rejectStock + stats.rejectXp + stats.rejectValue + stats.passes,
    );
    expect(stats.cashRejectAfterBasic).toBe(
      stats.cashRejectAlsoStock + stats.cashRejectAlsoXp + stats.cashRejectWithSale,
    );
    expect(stats.cashRejectAlsoStock).toBeGreaterThan(0);
    expect(stats.cashRejectAlsoXp).toBeGreaterThan(0);
    expect(stats.cashRejectWithSale).toBeGreaterThan(0);
    expect(stats.saleLookups).toBe(2 * (stats.rejectValue + stats.passes));
    expect(stats.avoidableStockStrictChecks).toBeGreaterThan(0);
    expect(stats.stockStrictChecks).toBeGreaterThanOrEqual(stats.avoidableStockStrictChecks);
  });

  it("prefers more zero-sale stock on an otherwise exact tie only when reserved", () => {
    const woodcutting = "melvorD:Woodcutting";
    const reserveItem = "melvorD:Yew_Logs";
    const snapshot = makeBaseSnapshot();
    snapshot.items[reserveItem] = makeAdviceItem(reserveItem, { sellsForGp: 0 });
    const consumer = activity("consumer", { inputs: { [logs]: 1 }, gpCost: 1 });
    const methods = indexCurrentMethods(snapshot, [
      activity("a-source", {
        outputs: { [logs]: 1, [reserveItem]: 1 }, gp: 5, xp: { [woodcutting]: 25 },
      }),
      activity("z-source", {
        outputs: { [logs]: 1, [reserveItem]: 2 }, gp: 5, xp: { [woodcutting]: 25 },
      }),
    ]);
    const options = { discrete: true, goals: new Set([woodcutting]) };
    const reserved = finishSupplySearch(methods.solve(consumer, { ...options, reserve: new Set([reserveItem]) }));
    const unreserved = finishSupplySearch(methods.solve(consumer, options));

    expect(reserved).toHaveLength(1);
    expect(reserved[0]!.steps.map(({ method, batches }) => [method.id, batches]))
      .toEqual([["z-source", 1], ["consumer", 1]]);
    expect(reserved[0]!.stock).toEqual({ [reserveItem]: 2 });
    expect({
      activeHours: reserved[0]!.activeHours,
      netGp: reserved[0]!.gp - reserved[0]!.gpCost,
      xp: reserved[0]!.xp,
    }).toEqual({ activeHours: 2, netGp: 4, xp: { [woodcutting]: 25 } });

    expect(unreserved).toHaveLength(1);
    expect(unreserved[0]!.steps.map(({ method, batches }) => [method.id, batches]))
      .toEqual([["a-source", 1], ["consumer", 1]]);
    expect(unreserved[0]!.stock).toEqual({ [reserveItem]: 1 });
    expect({
      activeHours: unreserved[0]!.activeHours,
      netGp: unreserved[0]!.gp - unreserved[0]!.gpCost,
      xp: unreserved[0]!.xp,
    }).toEqual({ activeHours: 2, netGp: 4, xp: { [woodcutting]: 25 } });
  });

  it("keeps stocked supply alternatives in insertion order after pruning a wide frontier", () => {
    const outputs = { [logs]: 1 };
    const consumer = activity("consumer", { inputs: { [logs]: 2, [ore]: 1 }, gpCost: 2 });
    const tradeoffs = Array.from({ length: 240 }, (_, i) => 240 - i);
    const methods = indexCurrentMethods(makeBaseSnapshot(), [
      // Higher payouts take longer, so the entire descending ladder survives the initial offers.
      ...tradeoffs.map((hours) => activity(`source-${hours}`, { outputs, hours, gp: hours })),
      // Replace every source from 120 through 210 hours, then settle ties by method ID.
      activity("z-replacement", { outputs, hours: 120, gp: 210 }),
      activity("a-replacement", { outputs, hours: 120, gp: 210 }),
      activity("b-replacement", { outputs, hours: 120, gp: 210 }),
      // This faster source replaces the cheapest rung and rejects the next offer.
      activity("quick", { outputs, hours: 0.5, gp: 1 }),
      activity("later-quick", { outputs, hours: 0.75, gp: 1 }),
      activity("slower-for-same-cash", { outputs, hours: 300, gp: 240 }),
    ]);
    const result = finishSupplySearch(methods.solve(consumer, {
      stock: { [logs]: 1, [ore]: 3 }, discrete: true,
    }));
    const expected = (id: string, activeHours: number, gp: number, startingGp = 0) => ({
      steps: [[id, 1], ["consumer", 1]],
      activeHours,
      gp,
      gpCost: 2,
      startingGp,
      stock: { [ore]: 2 },
    });

    expect(result.map(({ steps, activeHours, gp, gpCost, startingGp, stock }) => ({
      steps: steps.map(({ method, batches }) => [method.id, batches]),
      activeHours, gp, gpCost, startingGp, stock,
    }))).toEqual([
      ...tradeoffs.filter((hours) => hours > 210 || (hours >= 2 && hours < 120))
        .map((hours) => expected(`source-${hours}`, hours + 1, hours)),
      expected("a-replacement", 121, 210),
      expected("quick", 1.5, 1, 1),
    ]);
  });

  it("requires a full first batch without charging the same preserved units twice", () => {
    const oven = activity("oven", { inputs: { [ore]: 1 }, firstBatchInputs: { [ore]: 10 } });
    const methods = indexCurrentMethods(makeBaseSnapshot(), [oven]);
    expect(finishSupplySearch(methods.solve(oven, { stock: { [ore]: 9 }, discrete: true }))).toEqual([]);
    const stock = { [ore]: 10 };
    const [plan] = finishSupplySearch(methods.solve(oven, { stock, discrete: true }));
    expect(plan?.stock).toEqual({ [ore]: 9 });
    expect(stock).toEqual({ [ore]: 10 });
  });

  it("reuses a supplied byproduct and preserves inventory outside the dependency graph", () => {
    const reserve = "melvorD:Unrelated";
    const gather = activity("gather", { outputs: { [logs]: 1, [ore]: 2 } });
    const refine = activity("refine", { inputs: { [ore]: 1 }, outputs: { [coal]: 1 } });
    const consumer = activity("consumer", { inputs: { [logs]: 1, [coal]: 1 }, outputs: { [reserve]: 1 } });
    const methods = indexCurrentMethods(makeBaseSnapshot(), [consumer, refine, gather]);
    const inputStock = { [reserve]: 80 };
    const [plan] = finishSupplySearch(methods.solve(consumer, { stock: inputStock, discrete: true }));
    expect(plan?.steps.map(({ method }) => method.id)).toEqual(["gather", "refine", "consumer"]);
    expect(plan?.stock).toEqual({ [ore]: 1, [reserve]: 81 });
    expect(inputStock).toEqual({ [reserve]: 80 });
  });

  it("keeps a byproduct needed by a later supplier even when it cannot be sold", () => {
    const logger = activity("logger", { outputs: { [logs]: 1 } });
    const gather = activity("gather", { hours: 2, outputs: { [logs]: 1, [ore]: 2 } });
    const refine = activity("refine", { inputs: { [ore]: 2 }, outputs: { [coal]: 1 } });
    const consumer = activity("consumer", { inputs: { [logs]: 1, [coal]: 1 }, gp: 1000 });
    const methods = indexCurrentMethods(makeBaseSnapshot(), [logger, gather, refine]);
    const [plan] = finishSupplySearch(methods.solve(consumer, { economy: true }));
    expect(plan?.batchHours).toBe(4);
    expect(plan?.steps.map(({ method }) => method.id)).toEqual(["gather", "refine", "consumer"]);
  });

  it("uses shared output up to its next useful breakpoint regardless of input order", () => {
    const logger = activity("logger", { outputs: { [logs]: 1 } });
    const gather = activity("gather", { hours: 2, outputs: { [logs]: 1, [ore]: 2 } });
    const methods = indexCurrentMethods(makeBaseSnapshot(), [logger, gather]);
    for (const inputs of [{ [logs]: 2, [ore]: 2 }, { [ore]: 2, [logs]: 2 }]) {
      const consumer = activity("consumer", { inputs, gp: 1000 });
      const [plan] = finishSupplySearch(methods.solve(consumer, { economy: true }));
      expect(plan?.batchHours).toBe(4);
      expect(plan?.steps.filter(({ method }) => method.id !== "consumer").map(({ batches }) => batches)).toEqual([1, 1]);
    }
  });

  it("preserves fractional stocked cycles and their ordered byproduct alternatives", () => {
    const fuel = "melvorD:Cycle_Fuel";
    const convert = activity("convert", { inputs: { [coal]: 0.5, [fuel]: 0.25 }, outputs: { [logs]: 1, [ore]: 1 } });
    const recover = activity("recover", { inputs: { [logs]: 1 }, outputs: { [coal]: 0.5 } });
    const mine = activity("mine", { hours: 2, outputs: { [coal]: 0.5 } });
    const gather = activity("gather", { outputs: { [logs]: 1 } });
    const consumer = activity("consumer", { inputs: { [logs]: 2, [coal]: 0.5 } });
    const plans = finishSupplySearch(indexCurrentMethods(makeBaseSnapshot(), [convert, recover, mine, gather])
      .solve(consumer, { stock: { [logs]: 1, [coal]: 0.5, [fuel]: 0.75 }, discrete: true, reserve: new Set([ore]) }));
    expect(plans.map((plan) => [plan.steps.map(({ method }) => method.id), plan.stock, plan.batchHours])).toEqual([
      [["convert", "recover", "convert", "recover", "convert", "mine", "consumer"], { [ore]: 3 }, 8],
      [["convert", "recover", "convert", "mine", "consumer"], { [ore]: 2, [fuel]: 0.25 }, 6],
      [["convert", "mine", "consumer"], { [ore]: 1, [fuel]: 0.5 }, 4],
      [["gather", "consumer"], { [fuel]: 0.75 }, 2],
    ]);
  });

  it("finishes deep residual demand after a joint supply consumes a filled ingredient", () => {
    // Only one batch fits initially, so the first conversion must use the ore
    // breakpoint. Each conversion/recovery pair then gains just one log and one ore.
    const size = 1536;
    const convert = activity("convert", { inputs: { [coal]: size }, outputs: { [logs]: size, [ore]: 2 } });
    const recover = activity("recover", { inputs: { [logs]: size - 1, [ore]: 1 }, outputs: { [coal]: size } });
    const consumer = activity("consumer", { inputs: { [coal]: size, [logs]: 2 * size + 1, [ore]: 3 } });
    const methods = indexCurrentMethods(makeBaseSnapshot(), [convert, recover]);
    const stock = { [logs]: size, [coal]: size, [ore]: 1 };
    const plans = finishSupplySearch(methods.solve(consumer, { stock, discrete: true }));
    expect(plans).toHaveLength(1);
    const plan = plans[0]!;
    const pairs = size + 1;
    expect(plan.batchHours).toBe(2 * pairs + 1);
    expect(plan.stock).toEqual({ [ore]: pairs - 2 });
    expect(plan.steps).toHaveLength(2 * pairs + 1);
    expect(plan.steps.every(({ method, batches }, index) =>
      batches === 1 && method === (index === 2 * pairs ? consumer : index % 2 === 0 ? convert : recover),
    )).toBe(true);
  });

  it("keeps ordered plans on the economy frontier and preserves distinct stock and XP benefits", () => {
    const woodcutting = "melvorD:Woodcutting";
    const outputs = { [logs]: 1 };
    const candidates = [
      activity("fast", { outputs, gp: 1 }),
      activity("profitable", { outputs, hours: 3, gp: 9 }),
      activity("below-hull", { outputs, hours: 2, gp: 2 }),
      activity("dominated", { outputs, hours: 4 }),
      activity("reserves-ore", { outputs: { ...outputs, [ore]: 1 }, hours: 4 }),
      activity("trains", { outputs, hours: 4, xp: { [woodcutting]: 1 } }),
    ];
    const snapshot = makeBaseSnapshot();
    const consumer = activity("consumer", { inputs: { [logs]: 1 } });
    const options = { discrete: true, economy: true, reserve: new Set([ore]), goals: new Set([woodcutting]) };
    const baseline = finishSupplySearch(indexCurrentMethods(snapshot, candidates).solve(consumer, options));
    const stats = createSupplyFrontierStats();
    const measured = finishSupplySearch(
      indexCurrentMethods(snapshot, candidates).solve(consumer, { ...options, frontierStats: stats }),
    );

    expect(measured).toEqual(baseline);
    expect(measured.map(({ steps }) => steps[0]!.method.id)).toEqual(["fast", "profitable", "reserves-ore", "trains"]);
    expect(stats.sizeMax).toBe(3);
    expect(stats.sizeSum).toBeGreaterThan(stats.sizeMax);
    expect(stats.size0To31).toBe(stats.candidateCount);
    expect(stats.size0To31 + stats.size32To255 + stats.size256To2047 + stats.size2048Plus).toBe(stats.candidateCount);
    expect(stats.candidateRejectDominated).toBeGreaterThan(0);
    expect(stats.candidateRejectHull).toBeGreaterThan(0);
    const outcomes = [stats.rejectBasic, stats.rejectStock, stats.rejectXp, stats.rejectValue, stats.passes];
    for (const count of outcomes) expect(count).toBeGreaterThan(0);
    expect(stats.comparisons).toBe(outcomes.reduce((sum, count) => sum + count, 0));
    expect(stats.economyComparisons).toBe(stats.comparisons);
    expect(stats.saleLookups).toBe(2 * (stats.comparisons - stats.rejectBasic));
    expect(stats.saleCacheMisses).toBeGreaterThan(0);
    expect(stats.saleCacheMisses).toBeLessThan(stats.saleLookups);
    expect(stats.cashRejectAfterBasic).toBe(0);
    expect(stats.cashRejectAlsoStock).toBe(0);
    expect(stats.cashRejectAlsoXp).toBe(0);
    expect(stats.cashRejectWithSale).toBe(0);
    expect(stats.stockStrictChecks).toBe(0);
    expect(stats.avoidableStockStrictChecks).toBe(0);
    expect(stats.sameStockSalePairs).toBe(0);
  });

  it("can use preserved first-batch stock across preparation actions without locking it", () => {
    const logger = activity("logger", { inputs: { [ore]: 1 }, firstBatchInputs: { [ore]: 10 }, outputs: { [logs]: 1 } });
    const farm = activity("farm", { firstBatchInputs: { [ore]: 10 }, outputs: { [coal]: 1 } });
    const consumer = activity("consumer", {
      inputs: { [ore]: 1, [logs]: 1, [coal]: 1 },
      firstBatchInputs: { [ore]: 10 },
    });
    const methods = indexCurrentMethods(makeBaseSnapshot(), [logger, farm]);
    const [plan] = finishSupplySearch(methods.solve(consumer, { stock: { [ore]: 11 }, discrete: true }));
    expect(plan?.steps.map(({ method }) => method.id)).toEqual(["logger", "farm", "consumer"]);
    expect(plan?.stock).toEqual({ [ore]: 9 });
    expect(finishSupplySearch(methods.solve(consumer, { stock: { [ore]: 10 }, discrete: true }))).toEqual([]);
  });

  it("replaces net steady-state inputs without letting an unseeded loop start itself", () => {
    const coins = "melvorD:SlayerCoins";
    const extended = activity("extended", { inputs: { [coins]: 10 }, outputs: { [coins]: 20 } });
    const bootstrap = activity("bootstrap", { hours: 10, outputs: { [coins]: 10 } });
    const consumer = activity("consumer", { inputs: { [coins]: 10 }, gp: 1000 });
    const unseeded = indexCurrentMethods(makeBaseSnapshot({ slayerCoins: 0 }), [extended]);
    expect(finishSupplySearch(unseeded.solve(consumer, { economy: true }))).toEqual([]);
    const methods = indexCurrentMethods(makeBaseSnapshot(), [extended, bootstrap]);
    const [plan] = finishSupplySearch(methods.solve(consumer, { economy: true }));
    expect(plan?.batchHours).toBe(2);
    expect(plan?.steps.map(({ method }) => method.id)).toEqual(["extended", "consumer"]);
    expect(plan?.stock).toEqual({});
    const [fromStock] = finishSupplySearch(unseeded.solve(extended, {
      stock: { [coins]: 10 }, discrete: true, batches: 3,
    }));
    expect(fromStock?.steps.map(({ batches }) => batches)).toEqual([3]);
    expect(fromStock?.stock).toEqual({ [coins]: 40 });
  });

  it("keeps primary activities in cycles but sources their inputs independently", () => {
    const sourceLogs = activity("source-logs", { hours: 10, outputs: { [logs]: 1 } });
    const sourceCoal = activity("source-coal", { hours: 2, outputs: { [coal]: 1 } });
    const sourceOre = activity("source-ore", { hours: 0.25, outputs: { [ore]: 1 } });
    const logsFromCoal = activity("logs-from-coal", { inputs: { [coal]: 1 }, outputs: { [logs]: 1 } });
    const coalFromOre = activity("coal-from-ore", { hours: 0.25, inputs: { [ore]: 1 }, outputs: { [coal]: 1 } });
    const oreFromLogs = activity("ore-from-logs", { hours: 0.25, inputs: { [logs]: 1 }, outputs: { [ore]: 1 } });
    const methods = indexCurrentMethods(makeBaseSnapshot(), [
      sourceLogs, sourceCoal, sourceOre, logsFromCoal, coalFromOre, oreFromLogs,
    ]);
    const orderLogs = activity("order-logs", { inputs: { [logs]: 1 }, gp: 1000 });
    const [logsPlan] = finishSupplySearch(methods.solve(orderLogs, { economy: true }));
    expect(logsPlan?.steps.map(({ method }) => method.id)).toEqual(["source-logs", "order-logs"]);
    const [logsFromCoalPlan] = finishSupplySearch(methods.solve(logsFromCoal, { economy: true }));
    const [coalFromOrePlan] = finishSupplySearch(methods.solve(coalFromOre, { economy: true }));
    expect(logsFromCoalPlan?.steps.map(({ method }) => method.id)).toEqual(["source-coal", "logs-from-coal"]);
    expect(coalFromOrePlan?.steps.map(({ method }) => method.id)).toEqual(["source-ore", "coal-from-ore"]);
  });

  it("keeps a grounded cyclic anchor source when a faster cyclic producer depends on the cycle", () => {
    const raw = "melvorF:Raw_Anchor_Fish";
    const fish = "melvorF:Anchor_Fish";
    const familiar = "melvorF:Anchor_Familiar";
    const gather = activity("gather-anchor", { hours: 2, outputs: { [raw]: 1 } });
    const cook = activity("cook-anchor", { hours: 3, inputs: { [raw]: 1 }, outputs: { [fish]: 1 } });
    const summon = activity("summon-anchor", { hours: 1, inputs: { [fish]: 1 }, outputs: { [familiar]: 1 } });
    const boosted = activity("boosted-anchor", {
      hours: 0.5, inputs: { [familiar]: 1 }, outputs: { [fish]: 0.5, [raw]: 0.5 },
    });
    const consumer = activity("consume-anchor", { inputs: { [fish]: 1 }, gp: 1000 });
    const methods = indexCurrentMethods(makeBaseSnapshot(), [gather, cook, summon, boosted]);
    const [plan] = finishSupplySearch(methods.solve(consumer, { economy: true }));
    expect(plan?.steps.map(({ method }) => method.id)).toEqual(["gather-anchor", "cook-anchor", "consume-anchor"]);
  });

  it("retains a joint output through a cyclic supply chain when the parent reserves it", () => {
    const beef = "melvorF:Joint_Beef";
    const leather = "melvorF:Joint_Leather";
    const potion = "melvorF:Joint_Potion";
    const cow = activity("cow-joint", { hours: 10, outputs: { [leather]: 1, [beef]: 1 } });
    const leatherOnly = activity("a-leather-only", { hours: 9, outputs: { [leather]: 1 } });
    const beefOnly = activity("beef-only", { hours: 9, outputs: { [beef]: 1 } });
    const brew = activity("brew-potion", { hours: 1, inputs: { [leather]: 1 }, outputs: { [potion]: 1 } });
    const recycle = activity("recycle-leather", {
      hours: 0.1, inputs: { [potion]: 1 }, outputs: { [leather]: 1 },
    });
    const meal = activity("joint-meal", {
      hours: 1, inputs: { [potion]: 1, [beef]: 1 }, gp: 1000,
    });
    const methods = indexCurrentMethods(makeBaseSnapshot(), [
      cow, leatherOnly, beefOnly, brew, recycle, meal,
    ]);
    const plans = finishSupplySearch(methods.solve(meal, { economy: true }));
    const best = [...plans].sort((a, b) => a.batchHours - b.batchHours)[0];
    expect(best?.steps.map(({ method }) => method.id)).toEqual(["cow-joint", "brew-potion", "joint-meal"]);
  });

  it("allows saved stock to start a self-replenishing method without liquidating it", () => {
    const seed = "melvorD:Starter_Seed";
    const snapshot = makeBaseSnapshot();
    snapshot.items[seed] = {
      id: seed, name: "Starter seed", bankQty: 2, discovered: true, equipped: false,
      type: "", category: "", sellsForGp: 10_000, sources: [],
    };
    const harvest = activity("harvest", { lane: "passive", firstBatchInputs: { [seed]: 2 }, outputs: { [ore]: 1 } });
    const [plan] = finishSupplySearch(indexCurrentMethods(snapshot, [harvest]).solve(harvest, { economy: true }));
    expect(plan?.stock).toEqual({ [ore]: 1 });
    const short = { ...snapshot, items: { ...snapshot.items, [seed]: { ...snapshot.items[seed]!, bankQty: 1 } } };
    expect(finishSupplySearch(indexCurrentMethods(short, [harvest]).solve(harvest, { economy: true }))).toEqual([]);
  });

  it("retains a slower supplier when the route can use its incidental XP", () => {
    const skill = "melvorD:Woodcutting";
    const consumer = activity("consumer", { inputs: { [logs]: 1 } });
    const fast = activity("fast", { outputs: { [logs]: 1 } });
    const trainer = activity("trainer", { hours: 2, xp: { [skill]: 25 }, outputs: { [logs]: 1 } });
    const methods = indexCurrentMethods(makeBaseSnapshot(), [consumer, fast, trainer]);
    expect(finishSupplySearch(methods.solve(consumer)).map((plan) => plan.activeHours)).toEqual([2]);
    expect(finishSupplySearch(methods.solve(consumer, { goals: new Set([skill]) })).map((plan) => [
      plan.activeHours,
      plan.xp[skill] ?? 0,
    ])).toEqual([[2, 0], [3, 25]]);
  });

  it("does not use a locked or limited shop purchase as a recurring supplier", () => {
    const itemId = "melvorD:Iron_Ore";
    const unlimited = "melvorD:Unlimited";
    const snapshot = makeBaseSnapshot();
    snapshot.items[itemId] = {
      id: itemId, name: "Iron Ore", bankQty: 1000, discovered: true, equipped: false,
      type: "", category: "", sellsForGp: 1,
      sources: [
        { kind: "shop", sourceId: unlimited, sourceName: "Unlimited", quantity: 1, probability: 1, gpCost: 5 },
        { kind: "shop", sourceId: "melvorD:Locked", sourceName: "Locked", quantity: 1, probability: 1, gpCost: 1, requiresTownshipTasks: 99 },
        { kind: "shop", sourceId: "melvorD:Limited", sourceName: "Limited", quantity: 1, probability: 1, gpCost: 2 },
      ],
    };
    snapshot.shopCatalog = [{
      id: "melvorD:Limited", name: "Limited", gpCost: 2, scCost: 0,
      itemCosts: [], containsItemIds: [itemId], modifiers: [], buyLimit: 1,
    }];
    const consumer = activity("consumer", { inputs: { [itemId]: 1 } });
    const methods = indexCurrentMethods(snapshot, [consumer]);
    const [plan] = finishSupplySearch(methods.solve(consumer));
    expect(plan?.steps[0]?.method.sourceId).toBe(unlimited);
    expect(plan?.gpCost).toBe(5);
  });

  it("requires renewable Slayer Coins to price an item that costs Slayer Coins", () => {
    const sc = "melvorD:SlayerCoins";
    const bolt = "melvorD:Shop_Bolt";
    const snapshot = makeBaseSnapshot({ slayerCoins: 2000 });
    snapshot.items[bolt] = {
      id: bolt, name: "Shop bolt", bankQty: 0, discovered: false, equipped: false,
      type: "", category: "", sellsForGp: 3,
      sources: [{
        kind: "shop", sourceId: "melvorD:Buy_Shop_Bolt", sourceName: "Buy shop bolt",
        quantity: 1, probability: 1, slayerCoinCost: 10,
      }],
    };
    const consumer = activity("consumer", { inputs: { [bolt]: 1 }, gp: 100 });
    const task = activity("task", { outputs: { [sc]: 20 } });
    expect(finishSupplySearch(indexCurrentMethods(snapshot, []).solve(consumer))).toEqual([]);
    const methods = indexCurrentMethods(snapshot, [task]);
    const [plan] = finishSupplySearch(methods.solve(consumer));
    expect(plan?.steps.map(({ method, batches }) => [method.sourceKind ?? method.id, batches])).toEqual([
      ["task", 0.5], ["shop", 1], ["consumer", 1],
    ]);
    expect(plan?.stock).toEqual({});
  });

  it("can sell a chest or its expected contents, but not both", () => {
    const chest = "melvorD:Chest";
    const snapshot = makeBaseSnapshot();
    snapshot.items[chest] = {
      id: chest, name: "Chest", bankQty: 0, discovered: false, equipped: false,
      type: "Openable", category: "", sellsForGp: 10, sources: [],
    };
    snapshot.items[ore] = {
      id: ore, name: "Ore", bankQty: 0, discovered: false, equipped: false,
      type: "", category: "", sellsForGp: 20,
      sources: [{ kind: "chest", sourceId: chest, sourceName: "Open Chest", probability: 0.5, quantity: 2 }],
    };
    const source = activity("source", { outputs: { [chest]: 1 } });
    const consumer = activity("consumer", { inputs: { [ore]: 1 } });
    const methods = indexCurrentMethods(snapshot, [source, consumer]);
    expect(methods.saleValue({ [chest]: 1 })).toBe(20);
    const [plan] = finishSupplySearch(methods.solve(consumer));
    expect(plan?.steps.map(({ method }) => method.name)).toEqual(["source", "Open Chest", "consumer"]);
    expect(plan?.stock).toEqual({});
  });

  it("does not promote an unsafe supplier into an idle-safe route", () => {
    const oven = activity("oven", { inputs: { [ore]: 1 } });
    const dungeon = activity("dungeon", { outputs: { [ore]: 1 }, idleSafe: false });
    const methods = indexCurrentMethods(makeBaseSnapshot(), [oven, dungeon]);
    expect(finishSupplySearch(methods.solve(oven))).toEqual([]);
    const [plan] = finishSupplySearch(methods.solve(oven, { manual: true }));
    expect(plan?.idleSafe).toBe(false);
    expect(plan?.steps[0]?.method.id).toBe("dungeon");
  });
});

describe("bestMultiTreeXpPerHour", () => {
  it("anchors the slowest cycle instead of rate-sorting trees", () => {
    const trees = [
      { intervalSec: 1, xpPerAct: 100 },
      { intervalSec: 100, xpPerAct: 100 },
      { intervalSec: 2, xpPerAct: 1 },
    ];
    // Rate-sorting would pair the 100s tree with the 1s tree (7,200 xp/h); the best achievable
    // here is solo cutting of the 1s tree (360,000 xp/h), and the best pair is (1s+2s) = 181,800.
    expect(bestMultiTreeXpPerHour(trees, 2)).toBeCloseTo(360_000, 9);
    // When the fast tree is weak, the optimum pairs it with the mid tree anchored at 2s.
    const weak = [
      { intervalSec: 1, xpPerAct: 10 },
      { intervalSec: 2, xpPerAct: 100 },
      { intervalSec: 100, xpPerAct: 10 },
    ];
    expect(bestMultiTreeXpPerHour(weak, 2)).toBeCloseTo(((10 + 100) * 3600) / 2, 9);
    expect(bestMultiTreeXpPerHour([], 2)).toBe(0);
  });
});

describe("planner", () => {
  function makeZeroUpkeepSlayerSnapshot(): CompletionSnapshot {
    const snap = makeBaseSnapshot();
    snap.skills["melvorD:Slayer"] = {
      ...snap.skills["melvorD:Attack"]!,
      id: "melvorD:Slayer",
      name: "Slayer",
      level: 80,
      virtualLevel: 80,
      xp: xpForLevel(80),
    };
    const target = snap.monsters["melvorD:Golbin"]!;
    target.combatLevel = 100;
    target.maxHitpoints = 1_000;
    target.minHit = target.maxHit = 0;
    target.canSlayer = true;
    snap.combatCatalog = {
      equipment: {},
      ownedEquipmentIds: [],
      prayers: [],
      spells: [],
      slayerCategories: [
        { id: "melvorD:Easy", name: "Easy", levelReq: 1, currencyPercent: 10, monsterIds: [target.id] },
      ],
    };
    return snap;
  }

  it("does not turn excluded, unpriced Attack training into credit for a missing monster", () => {
    const snap = makeReuseSnapshot();
    const id = "melvorD:Training";
    snap.monsters[id]!.killCount = 0;
    const excluded = emptySimModifiers();
    excluded.excludedSkillLevelingIds = new Set(["melvorD:Attack"]);
    for (const mods of [emptySimModifiers(), excluded]) {
      const { reuseContext: base, evidence } = evaluateRemainingCompletion(snap, DEFAULT_ESTIMATOR_CONFIG, mods);
      expect(evidence.skills.length).toBeGreaterThan(0);
      expect(base.combatSim.bySkillHours["melvorD:Attack"]).toBeUndefined();
      expect(base.combatGrindCredit.killsByMonster[id]).toBe(1);
      expect(base.monstersHours).toBeCloseTo(base.monsterLog.fights.get(id)!.secondsPerKill / 3600, 8);
    }
  });

  it("keeps resupply evidence for a required log fight after combat levels are capped", () => {
    const snap = makeBaseSnapshot({ items: {}, dungeons: {}, pets: {} });
    snap.skills["melvorD:Attack"] = makeAdviceSkill("melvorD:Attack", "Attack");
    const monster = snap.monsters["melvorD:Golbin"]!;
    monster.maxHitpoints = 1_000;
    monster.minHit = 40;
    monster.maxHit = 80;
    monster.accuracy = 100_000;
    const result = evaluateRemainingCompletion(snap, DEFAULT_ESTIMATOR_CONFIG, emptySimModifiers());
    expect(result.reuseContext.combatGrindCredit.foodHpUsed).toBeGreaterThan(0);
    expect(result.evidence.skills.join(" ")).toMatch(/food/i);
    const job = createCompletionProjectionJob(snap, DEFAULT_ESTIMATOR_CONFIG);
    expect(job.initialPlan.combatSummary?.upkeepHours).toBeUndefined();
    expect(job.initialPlan.blockers?.join(" ")).toMatch(/food/i);
    expect(job.finalize().combatXpDetail?.blockers?.join(" ")).toMatch(/food/i);
  });

  it("keeps genuine zero combat hours when all combat skills are capped and no fights are needed", () => {
    const snap = makeBaseSnapshot({ items: {}, monsters: {}, dungeons: {}, pets: {} });
    snap.skills["melvorD:Attack"] = makeAdviceSkill("melvorD:Attack", "Attack");
    const plan = createCompletionProjectionJob(snap, DEFAULT_ESTIMATOR_CONFIG).initialPlan;
    expect(plan.combatXpDetail?.blockers).toBeUndefined();
    expect(plan.combatSummary?.combatSkillsHours).toBe(0);
    expect(plan.combatSummary?.upkeepHours).toBe(0);
    expect(plan.combatSummary?.ownedLoadouts.every(loadout => loadout.upkeepHours === 0)).toBe(true);
  });

  it("does not infer a safe combat-gated unlock from a projected arrival time", () => {
    const plan = buildProjectionEstimate(makeBaseSnapshot());
    expect(plan.categories.find(row => row.key === "monsters")?.notes).toBeTruthy();
    expect(plan.totalExpectedHours).toBeUndefined();
    expect(plan.unlockRoadmap).toEqual([]);
  });

  it("reports only attained Slayer levels without a verified XP award sequence", () => {
    const snap = makeZeroUpkeepSlayerSnapshot();
    const baseline = evaluateRemainingCompletion(snap, DEFAULT_ESTIMATOR_CONFIG, emptySimModifiers());
    const creditedGrindHours =
      baseline.reuseContext.monstersHours + baseline.reuseContext.combatPetsRng.expectedHours;
    const sim = baseline.reuseContext.combatSim;

    expect(combatSkillArrival(sim, snap, "melvorD:Slayer", 80, creditedGrindHours)?.hours).toBe(0);
    expect(combatSkillArrival(sim, snap, "melvorD:Slayer", 90, creditedGrindHours)).toBeUndefined();
    expect(combatSkillArrival(sim, snap, "melvorD:Slayer", 99, creditedGrindHours)).toBeUndefined();
  });

  it("separates pending work from evidence blockers and never publishes a subtotal", () => {
    const job = createCompletionProjectionJob(makeBaseSnapshot(), DEFAULT_ESTIMATOR_CONFIG);
    expect(job.initialPlan.capePending).toBe(true);
    for (const plan of [job.initialPlan, job.finalize()]) {
      expect(plan.totalExpectedHours).toBeUndefined();
      expect(plan.totalActiveHours).toBeUndefined();
      expect(plan.totalConcurrentWallHours).toBeUndefined();
      expect(plan.categories).toHaveLength(5);
      expect(plan.bestLongTermUnlock).toBeNull();
      expect(plan.bestRoiUnlock).toBeNull();
    }
    expect(job.finalize().capePending).toBe(false);
    expect(job.finalize().blockers?.length).toBeGreaterThan(0);
  });

  it("populates the five detail sets with rows reconciling against categories", () => {
    const snap = makeZeroUpkeepSlayerSnapshot();
    const plan = createCompletionProjectionJob(snap, DEFAULT_ESTIMATOR_CONFIG).initialPlan;

    expect(plan.combatXpDetail?.blockers?.join(" ")).toMatch(/XP/);
    expect(plan.combatXpDetail?.bySkillHours).toEqual({});
    expect(plan.combatXpDetail?.xpSegments).toEqual([]);
    expect(plan.combatXpDetail?.remainingXpBySkill["melvorD:Slayer"]).toBe(xpForLevel(99) - xpForLevel(80));
    expect(plan.combatSummary?.combatSkillsHours).toBeUndefined();
    expect(plan.combatSummary?.upkeepHours).toBeUndefined();
    expect(plan.combatSummary?.slayerCoinsPerHour).toBeGreaterThan(0);
    for (const loadout of [...plan.combatSummary!.ownedLoadouts, ...plan.combatSummary!.milestoneLoadouts]) {
      expect(loadout.upkeepHours).toBeUndefined();
    }

    expect(plan.grindCreditDetail).toBeDefined();
    expect(typeof plan.grindCreditDetail!.grindCredit.earnedXp.attack).toBe("number");
    expect(plan.grindCreditDetail!.dungeonClearsCredited).not.toBeInstanceOf(Map);
    expect(plan.grindCreditDetail!.slayerAreaKillsCredited).not.toBeInstanceOf(Map);

    // Unpriced pet rolls cannot turn into a zero-hour completion result.
    expect(plan.categories.find(row => row.key === "pets")?.remainingActiveHours).toBeUndefined();
    for (const row of plan.petRows!) {
      if (row.wallHours !== undefined && row.wallHours > 0) expect(row.expectedHours).toBe(0);
    }

    // Item + monster rows match the missing (undiscovered / unkilled) entries of the snapshot.
    const missingItemIds = Object.values(snap.items)
      .filter((i) => !i.discovered)
      .map((i) => i.id)
      .sort();
    expect(plan.itemDemandRows!.map((r) => r.itemId).sort()).toEqual(missingItemIds);
    const missingMonsterIds = Object.values(snap.monsters)
      .filter((m) => (m.killCount ?? 0) < 1)
      .map((m) => m.id)
      .sort();
    expect(plan.monsterRows!.map((r) => r.monsterId).sort()).toEqual(missingMonsterIds);
    for (const row of plan.monsterRows!) {
      expect(["melee", "ranged", "magic"]).toContain(row.bestStyle);
      expect(row.killsNeeded).toBeGreaterThanOrEqual(1);
    }
  });

  it("prices a final funded tree-cutting stretch and scales elapsed, not active work", () => {
    const snap = makeAdviceSnapshot(true);
    const wood = snap.skills["melvorD:Woodcutting"]!;
    wood.level = wood.virtualLevel = 98;
    wood.xp = xpForLevel(99) - 1;
    snap.currentProgress.skillLevelsCurrent--;
    snap.currentProgress.totalPercent = 99.99;
    const run = (dailyUptimeHours: number) => buildProjectionEstimate(snap, {
      ...DEFAULT_ESTIMATOR_CONFIG, dailyUptimeHours, routeDetours: false,
    });
    const full = run(24);
    const half = run(12);
    expect(full.nextStretch?.quantity).toBe(1);
    expect(full.totalExpectedHours).toBeGreaterThan(0);
    expect(half.totalExpectedHours).toBeCloseTo(full.totalExpectedHours! * 2, 8);
    expect(half.totalActiveHours).toBe(full.totalActiveHours);
  });

  it("adds current-save advice without adding completion time at 100%", () => {
    const snap = makeAdviceSnapshot(true);
    const job = createCompletionPlanJob(snap, DEFAULT_ESTIMATOR_CONFIG);
    expect(job.initialPlan).toMatchObject({
      isComplete: true,
      advicePending: true,
      unlocksPending: false,
      totalExpectedHours: 0,
    });
    expect(job.initialPlan.gpComparison).toBeUndefined();
    expect(job.initialPlan.skillcapes).toBeUndefined();
    expect(job.initialPlan.petFarms).toBeUndefined();
    let zeroSlices = 0;
    while (!job.stepBatch(0)) {
      zeroSlices += 1;
      expect(zeroSlices).toBeLessThan(1_000);
    }
    expect(zeroSlices).toBeGreaterThan(0);

    const plan = job.finalize();
    expect(job.finalize()).toBe(plan);
    expect(plan).toMatchObject({
      isComplete: true,
      advicePending: false,
      unlocksPending: false,
      totalExpectedHours: 0,
      totalActiveHours: 0,
      totalConcurrentWallHours: 0,
      bestLongTermUnlock: null,
      bestRoiUnlock: null,
      runnerUpUnlocks: [],
      categories: job.initialPlan.categories,
    });
    expect(plan.fidelityTier).toBeUndefined();
    expect(plan.economySummary).toBeUndefined();
    expect(plan.gpComparison?.active?.leadSkillIds).toEqual(["melvorD:Woodcutting"]);
    expect(plan.skillcapes?.skills.find(({ skillId }) => skillId === "melvorD:Woodcutting")?.targets)
      .toMatchObject([{ level: 99, reached: true }, { level: 120, reached: true }]);
    expect(plan.petFarms).toEqual({});

    const drained = createCompletionPlanJob(snap, DEFAULT_ESTIMATOR_CONFIG);
    expect(drained.stepBatch(Infinity)).toBe(true);
    expect(stablePlan({ ...drained.finalize(), computedAt: plan.computedAt })).toStrictEqual(stablePlan(plan));
  });

  type Components = ReturnType<typeof evaluateRemainingCompletion>;

  function componentHours(result: Components, key: Components["categories"][number]["key"]): number {
    const hours = result.categories.find((category) => category.key === key)?.remainingActiveHours;
    if (hours === undefined) throw new Error(`Missing diagnostic component: ${key}`);
    return hours;
  }

  function trainingAndMastery(result: Components): number {
    return componentHours(result, "skills") + componentHours(result, "mastery");
  }

  // Price a specified workload, never the diagnostic Cape subtotal. In particular,
  // spending Stardust on training doesn't get credit for unrelated GP or pet rolls.
  function componentScores(
    snapshot: CompletionSnapshot,
    workload: (result: Components) => number = trainingAndMastery,
    config = DEFAULT_ESTIMATOR_CONFIG,
  ) {
    const mods = emptySimModifiers();
    const baseline = evaluateRemainingCompletion(snapshot, config, mods);
    const base = baseline.reuseContext;
    const scores = computeUnlockRecommendations({
      snapshot,
      config,
      fidelityMode: config.simulationFidelity === "fast" ? "fast" : "full",
      hardCutoffMs: Infinity,
      softBudgetMs: Infinity,
      baselineTotalExpectedHours: workload(baseline),
      baselineSkillActiveTotalHours: componentHours(baseline, "skills"),
      baselineSkillHoursBySkill: base.baselineSkillBySkill,
      baselineCombatSkillHours: base.baselineCombatSkillHours,
      baselineMonstersHours: base.monstersHours,
      baselineMasteryPlans: new Map(baseline.masteryPlans.map((plan) => [plan.skillId, plan])),
      baselineMasteryResidualBySkill: base.masteryRemainingBySkill,
      unitHours: base.unitHours,
      longAlloc: base.allocation,
      gpPerHour: base.gpPerHour,
      activeGpFarmHours: base.finalGpEconomy.activeGpFarmHours,
      slayerCoinsPerHour: base.scEconomy.slayerCoinsPerHour,
      evaluatePatched: (patch) => workload(evaluateRemainingCompletion(snapshot, config, patch, base)),
      estimateSkillHours: (id) => base.baselineSkillBySkill[id] ?? base.combatSim.bySkillHours[id] ?? Infinity,
      estimateDungeonHours: (dungeonId) => {
        const clear = evaluateDetailedDungeonClear({ snapshot, dungeonId, mods, allowManualClears: false });
        return clear.allIdleSafe ? clear.seconds / 3600 : Infinity;
      },
      estimateMonsterSeconds: (id) => {
        const monster = snapshot.monsters[id];
        const fight = monster && evaluateBestMonsterFight({ snapshot, monster, mods, allowManualClears: false });
        return { seconds: fight?.isIdleSafe ? fight.secondsPerKill : Infinity, isGatekeeperBlocked: !fight?.isIdleSafe };
      },
    });
    const all = [scores.bestLongTerm, scores.bestRoi, ...scores.runnersUp].filter((rec) => rec !== null);
    return { all, baseline, scores };
  }

  // Explicit component workload: these inputs are independent of the blocked
  // completion diagnostic and must not be interpreted as a Cape projection.
  function syntheticScores(
    snapshot: CompletionSnapshot,
    workload: (mods: SimModifiers) => number,
    masterySkills: string[] = [],
    observed: SimModifiers[] = [],
  ) {
    const masteryPlans: UnlockPlannerContext["baselineMasteryPlans"] = new Map();
    for (const skillId of masterySkills) {
      const skill = snapshot.skills[skillId]!;
      masteryPlans.set(skillId, {
        skillId,
        skillName: skill.name,
        totalActiveHours: 100,
        totalGatherHours: 0,
        totalWallHours: 0,
        remainingActionsCount: 1,
        currentPoolPct: 50,
        targetPoolPct: 95,
        steps: [],
        poolTargets: [],
        nextActionSummary: `Train ${skill.name}`,
        poolSummary: "Spend pool XP",
      });
    }
    const skillHours = Object.fromEntries(Object.keys(snapshot.skills).map((id) => [id, 100]));
    const residual = Object.fromEntries(masterySkills.map((id) => [id, 100]));
    const ctx: UnlockPlannerContext = {
      snapshot,
      config: DEFAULT_ESTIMATOR_CONFIG,
      fidelityMode: "full",
      baselineTotalExpectedHours: workload(emptySimModifiers()),
      baselineSkillActiveTotalHours: 100,
      baselineSkillHoursBySkill: skillHours,
      baselineCombatSkillHours: 100,
      baselineMonstersHours: 0,
      baselineMasteryPlans: masteryPlans,
      baselineMasteryResidualBySkill: residual,
      unitHours: new Map(),
      longAlloc: { mode: "longTerm", bank: new Map(), reserved: new Map(), surplus: new Map() },
      gpPerHour: 1_000_000,
      activeGpFarmHours: 100,
      evaluatePatched: (mods) => {
        observed.push(mods);
        return workload(mods);
      },
      estimateSkillHours: (id) => skillHours[id] ?? 0,
      estimateDungeonHours: () => Infinity,
      estimateMonsterSeconds: () => ({ seconds: Infinity, isGatekeeperBlocked: true }),
    };
    const scores = computeUnlockRecommendations(ctx);
    return [scores.bestLongTerm, scores.bestRoi, ...scores.runnersUp].filter((rec) => rec !== null);
  }

  it("returns sorted supported mastery plans with a concrete first action", () => {
    const snap = makeBaseSnapshot();
    const fire = snap.skills["melvorD:Firemaking"]!;
    fire.masteryPoolXp = 0;
    fire.baseMasteryPoolCap = fire.effectiveMasteryPoolCap = 1_000_000_000;
    const thief = structuredClone(fire);
    thief.id = "melvorD:Thieving";
    thief.name = "Thieving";
    thief.masteryActions[0] = {
      ...thief.masteryActions[0]!, id: "melvorD:Man", name: "Man", inputs: [], levelReq: 1,
      perception: 100, maxCurrencyGp: 100,
    };
    snap.skills = { [fire.id]: fire, [thief.id]: thief };
    snap.items["melvorD:Yew_Logs"] = makeAdviceItem("melvorD:Yew_Logs", { bankQty: 100_000_000 });
    const diagnostic = evaluateRemainingCompletion(snap, DEFAULT_ESTIMATOR_CONFIG, emptySimModifiers());
    expect(diagnostic.evidence.mastery).toEqual([]);
    const plan = createCompletionProjectionJob(snap, DEFAULT_ESTIMATOR_CONFIG).initialPlan;
    expect(plan.skillMasteryPlans.length).toBeGreaterThan(1);
    const totals = plan.skillMasteryPlans.map((p) => p.totalActiveHours + p.totalGatherHours + p.totalWallHours);
    expect([...totals].sort((a, b) => b - a)).toEqual(totals);
    const firePlan = plan.skillMasteryPlans.find((p) => p.skillId === "melvorD:Firemaking");
    expect(firePlan?.nextActionSummary).toContain("Yew Logs");
  });

  it("never offers Firemaking 10% pool globally since 10% is Firemaking-only", () => {
    const snap = makeBaseSnapshot();
    snap.skills["melvorD:Firemaking"]!.masteryPoolXp = 0;
    const ids = syntheticScores(snap, (mods) => 10_000 - 20 * mods.globalMasteryXpPct).map((r) => r.id);
    expect(ids).toContain("firemaking-95-pool");
    expect(ids).not.toContain("firemaking-10-pool");
  });

  it("only credits +5% global Mastery XP for the Firemaking 95% pool checkpoint", () => {
    const snap = makeBaseSnapshot();
    snap.skills["melvorD:Firemaking"]!.masteryPoolXp = 1_000_000;
    const observed: SimModifiers[] = [];
    const pool95 = syntheticScores(snap, (mods) => 10_000 - 20 * mods.globalMasteryXpPct, [], observed)
      .find((r) => r.id === "firemaking-95-pool");
    expect(pool95?.rationale).toContain("+5% global Mastery XP");
    expect(observed.some((mods) =>
      mods.globalMasteryXpPct === 5 && mods.skillMasteryBonusPct["melvorD:Firemaking"] === -5)).toBe(true);
  });

  it("prices Max Skillcape from real Skills (Lv 99) hours plus 23M GP and credits only multi-cape stacking", () => {
    const snap = makeBaseSnapshot({ gp: 25_000_000 });
    snap.skills["melvorD:Farming"]!.level = 99;
    snap.skills["melvorD:Farming"]!.xp = 13_500_000;
    snap.skills["melvorD:Farming"]!.masteryActions[0]!.masteryLevel = 99;
    snap.skills["melvorD:Magic"] = {
      ...snap.skills["melvorD:Attack"]!,
      id: "melvorD:Magic",
      name: "Magic",
      level: 50,
      xp: 101_333,
    };
    snap.skills["melvorD:Crafting"] = {
      ...snap.skills["melvorD:Woodcutting"]!,
      id: "melvorD:Crafting",
      name: "Crafting",
      level: 99,
      xp: 13_500_000,
      masteryActions: Array.from({ length: 6 }, (_, i) => ({
        id: `melvorD:Leather_Item_${i}`,
        name: `Leather Item ${i}`,
        levelReq: 1,
        masteryLevel: 10,
        masteryXp: 1154,
        baseIntervalMs: 3000,
        baseXp: 35,
        productQty: 1,
        inputs: [],
      })),
    };
    snap.monsters["melvorD:Slayer_Test_Monster"] = {
      id: "melvorD:Slayer_Test_Monster",
      name: "Slayer Test Monster",
      combatLevel: 120,
      killCount: 0,
      isBoss: false,
      maxHitpoints: 5000,
      attackType: "melee",
      maxHit: 120,
      attackIntervalMs: 2400,
      evasionMelee: 24_000,
      evasionRanged: 24_000,
      evasionMagic: 24_000,
      accuracy: 1000,
      damageReductionPct: 0,
      slayerLevelReq: 50,
      inSlayerArea: true,
      slayerAreaItemReq: "melvorD:Mirror_Shield",
      slayerAreaEffect: {
        accuracyPct: -40,
        evasionPct: 0,
        magicEvasionIfNotMagicPct: 0,
        attackIntervalPct: 0,
        prayerCostPct: 0,
        autoEatEfficiencyPct: 0,
        hpRegenPct: 0,
      },
      dropItems: [{ itemId: "melvorD:Slayer_Drop_Test", probability: 0.005, quantity: 1 }],
    };
    snap.items["melvorD:Slayer_Drop_Test"] = {
      id: "melvorD:Slayer_Drop_Test",
      name: "Slayer Drop Test",
      discovered: false,
      bankQty: 0,
      equipped: false,
      sellsForGp: 100,
      type: "Misc",
      category: "Combat",
      sources: [
        {
          kind: "monster",
          sourceId: "melvorD:Slayer_Test_Monster",
          sourceName: "Slayer Test Monster",
          probability: 0.005,
          quantity: 1,
        },
      ],
    };
    // A separate, fixed 100-hour tablet bill after training isolates the
    // incremental charge preservation, without pricing a speculative Slayer drop.
    const { all, baseline } = componentScores(snap, (result) =>
      componentHours(result, "skills") + 100 * (1 - result.reuseContext.mods.summoningChargePreservationPct / 100));
    const skillsHours = componentHours(baseline, "skills");
    expect(skillsHours).toBeGreaterThan(0);
    const maxCape = all.find((r) => r.id === "max-skillcape");
    expect(maxCape?.acquisitionHours).toBeCloseTo(skillsHours);
    expect(maxCape?.grossTimeSavedHours).toBeCloseTo(10);
    expect(maxCape?.prerequisites.some((p) => p.includes("23M GP"))).toBe(true);
    const routed = buildRoutedUnlocks(snap, DEFAULT_ESTIMATOR_CONFIG).find((r) => r.id === "max-skillcape");
    expect(routed?.prerequisites).toContainEqual({ kind: "gp", quantity: 23_000_000 });
    const mods = emptySimModifiers();
    routed!.applyModifiers(mods);
    expect(mods.excludedSkillLevelingIds).toBe("all");
    expect(mods.hasSlayerBypass).toBe(true);
  });

  it("prioritizes banked Stardust into cheap high-leverage incomplete skill slots first", () => {
    const snap = makeBaseSnapshot();
    snap.items["melvorF:Stardust"] = {
      id: "melvorF:Stardust",
      name: "Stardust",
      discovered: true,
      bankQty: 200,
      equipped: false,
      sellsForGp: 1,
      type: "Misc",
      category: "Astrology",
      sources: [],
    };
    snap.astrologyConstellations = [
      {
        id: "melvorF:Ameria",
        name: "Ameria",
        levelReq: 20,
        masteryLevel: 99,
        skillIds: ["melvorD:Firemaking"],
        slots: [
          {
            kind: "standard",
            index: 0,
            bought: 0,
            maxCount: 8,
            unlockMasteryLevel: 1,
            costs: [10, 20, 40, 80, 160, 320, 640, 1280],
            effects: [{ modifierId: "melvorD:masteryXP", valuePerRank: 1, skillId: "melvorD:Firemaking" }],
          },
          {
            kind: "standard",
            index: 1,
            bought: 0,
            maxCount: 8,
            unlockMasteryLevel: 40,
            costs: [10, 20, 40, 80, 160, 320, 640, 1280],
            effects: [{ modifierId: "melvorD:skillXP", valuePerRank: 1, skillId: "melvorD:Firemaking" }],
          },
        ],
      },
    ];
    const { all } = componentScores(snap);
    const banked = all.find((r) => r.id === "astrology-spend-banked");
    expect(banked).toBeDefined();
    expect(banked!.acquisitionHours).toBeLessThan(0.1);
    expect(banked!.actionPlan?.[0]).toContain("Ameria");
  });

  it("models Secret Stardust Potion prep and attaches a prep tip to Astrology when beneficial", () => {
    const snap = makeBaseSnapshot();
    snap.skills["melvorD:Farming"]!.level = 99;
    snap.skills["melvorD:Farming"]!.xp = 13_500_000;
    snap.skills["melvorD:Farming"]!.masteryActions[0]!.masteryLevel = 99;
    snap.skills["melvorD:Astrology"] = {
      ...snap.skills["melvorD:Woodcutting"]!,
      id: "melvorD:Astrology",
      name: "Astrology",
      level: 65,
      xp: 450_000,
      masteryPoolXp: 500_000,
      baseMasteryPoolCap: 5_000_000,
      effectiveMasteryPoolCap: 5_000_000,
      masteryActions: [
        {
          id: "melvorF:Qimican",
          name: "Qimican",
          levelReq: 1,
          masteryLevel: 20,
          masteryXp: 4700,
          baseIntervalMs: 3000,
          baseXp: 120,
          productQty: 1,
          inputs: [],
        },
      ],
      realmTotalMasteryActions: 1,
      realmUnlockedMasteryActions: 1,
      realmCurrentMasteryLevels: 20,
    };
    snap.skills["melvorD:Woodcutting"]!.level = 99;
    snap.skills["melvorD:Woodcutting"]!.xp = 13_500_000;
    snap.skills["melvorD:Woodcutting"]!.masteryActions = Array.from({ length: 5 }, (_, i) => ({
      id: `melvorD:Tree_${i}`,
      name: `Tree ${i}`,
      levelReq: 1,
      masteryLevel: 20,
      masteryXp: 4500,
      baseIntervalMs: 4000,
      baseXp: 50,
      productQty: 1,
      inputs: [],
    }));
    snap.astrologyConstellations = [
      {
        id: "melvorF:Qimican",
        name: "Qimican",
        levelReq: 85,
        masteryLevel: 20,
        skillIds: ["melvorD:Woodcutting"],
        slots: [
          {
            kind: "standard",
            index: 0,
            bought: 0,
            maxCount: 8,
            unlockMasteryLevel: 1,
            costs: [10, 20, 40, 80, 160, 320, 640, 1280],
            effects: [{ modifierId: "melvorD:masteryXP", valuePerRank: 1, skillId: "melvorD:Woodcutting" }],
          },
        ],
      },
    ];
    snap.skills["melvorD:Herblore"] = {
      ...snap.skills["melvorD:Woodcutting"]!,
      id: "melvorD:Herblore",
      name: "Herblore",
      level: 67,
      xp: 594_000,
      masteryPoolXp: 500_000,
      baseMasteryPoolCap: 5_000_000,
      effectiveMasteryPoolCap: 5_000_000,
      masteryActions: [
        {
          id: "melvorF:Secret_Stardust_Potion",
          name: "Secret Stardust Potion",
          levelReq: 47,
          masteryLevel: 77,
          masteryXp: 1_500_000,
          baseIntervalMs: 2000,
          baseXp: 90,
          productQty: 1,
          potionIds: [
            "melvorF:Secret_Stardust_Potion_I",
            "melvorF:Secret_Stardust_Potion_II",
            "melvorF:Secret_Stardust_Potion_III",
            "melvorF:Secret_Stardust_Potion_IV",
          ],
          inputs: [
            { itemId: "melvorD:Lemontyle_Herb", quantity: 2 },
            { itemId: "melvorF:Stardust", quantity: 1 },
          ],
        },
      ],
      realmTotalMasteryActions: 1,
      realmUnlockedMasteryActions: 1,
      realmCurrentMasteryLevels: 77,
    };
    snap.items["melvorD:Lemontyle_Herb"] = {
      id: "melvorD:Lemontyle_Herb",
      name: "Lemontyle Herb",
      discovered: true,
      bankQty: 20000,
      equipped: false,
      sellsForGp: 10,
      type: "Herb",
      category: "Farming",
      sources: [],
    };
    snap.items["melvorF:Stardust"] = {
      id: "melvorF:Stardust",
      name: "Stardust",
      discovered: true,
      bankQty: 10000,
      equipped: false,
      sellsForGp: 1,
      type: "Misc",
      category: "Astrology",
      sources: [],
    };

    const all = syntheticScores(snap, (mods) =>
      10_000 - 20 * (mods.skillMasteryBonusPct["melvorD:Woodcutting"] ?? 0) +
        20 * (mods.skillIntervalBonusPct["melvorD:Astrology"] ?? 0),
      ["melvorD:Astrology", "melvorD:Woodcutting"]);
    const potionPrep = all.find((r) => r.id === "prep-potion-secret-stardust");
    const astro = all.find((r) => r.id === "astrology-mastery-max");
    expect(potionPrep).toBeDefined();
    expect(astro?.prepNote).toContain("Secret Stardust Potions");
  });

  it("accounts for already owning Circlet of Rhaelyx when pricing Crown of Rhaelyx", () => {
    const prepFarmDone = (s: CompletionSnapshot) => {
      s.skills["melvorD:Farming"]!.level = 99;
      s.skills["melvorD:Farming"]!.xp = 13_500_000;
      s.skills["melvorD:Farming"]!.masteryActions[0]!.masteryLevel = 99;
      s.skills["melvorD:Smithing"] = {
        ...s.skills["melvorD:Woodcutting"]!,
        id: "melvorD:Smithing",
        name: "Smithing",
        level: 99,
        xp: 13_500_000,
        masteryActions: Array.from({ length: 4 }, (_, i) => ({
          id: `melvorD:Bar_${i}`,
          name: `Bar ${i}`,
          levelReq: 1,
          masteryLevel: 10,
          masteryXp: 1154,
          baseIntervalMs: 2000,
          baseXp: 25,
          productQty: 1,
          inputs: [{ itemId: "melvorD:Runite_Ore", quantity: 2 }],
        })),
      };
      return s;
    };
    const missingBoth = prepFarmDone(makeBaseSnapshot());
    const hasCirclet = prepFarmDone(makeBaseSnapshot());
    hasCirclet.items["melvorD:Circlet_of_Rhaelyx"] = {
      id: "melvorD:Circlet_of_Rhaelyx",
      name: "Circlet of Rhaelyx",
      discovered: true,
      bankQty: 2,
      equipped: false,
      sellsForGp: 1,
      type: "Armor",
      category: "Misc",
      sources: [],
    };
    const getCrown = (snapshot: CompletionSnapshot) =>
      syntheticScores(snapshot, (mods) => 1000 - 10 * mods.globalPreservationPct)
        .find((r) => r.id === "crown-of-rhaelyx");
    const cBoth = getCrown(missingBoth);
    const cOne = getCrown(hasCirclet);
    expect(cBoth).toBeDefined();
    expect(cOne).toBeDefined();
    expect(cOne!.acquisitionHours).toBeLessThan(cBoth!.acquisitionHours);
  });

  it("caps Astrology buffs to earned Stardust + profitable farming and notes BaseMXP behavior at Lv 99", () => {
    const snap = makeBaseSnapshot();
    snap.skills["melvorD:Farming"]!.level = 99;
    snap.skills["melvorD:Farming"]!.xp = 13_500_000;
    snap.skills["melvorD:Farming"]!.masteryActions[0]!.masteryLevel = 99;
    snap.skills["melvorD:Astrology"] = {
      ...snap.skills["melvorD:Woodcutting"]!,
      id: "melvorD:Astrology",
      name: "Astrology",
      level: 99,
      xp: 13_500_000,
      masteryPoolXp: 500_000,
      baseMasteryPoolCap: 5_000_000,
      effectiveMasteryPoolCap: 5_000_000,
      masteryActions: [
        {
          id: "melvorF:Qimican",
          name: "Qimican",
          levelReq: 1,
          masteryLevel: 40,
          masteryXp: 38_000,
          baseIntervalMs: 3000,
          baseXp: 120,
          productQty: 1,
          inputs: [],
        },
      ],
      realmTotalMasteryActions: 9,
      realmUnlockedMasteryActions: 9,
      realmCurrentMasteryLevels: 832,
    };
    const astroBaseAction = snap.skills["melvorD:Astrology"]!.masteryActions[0]!;
    snap.skills["melvorD:Astrology"]!.masteryActions.push(
      ...Array.from({ length: 8 }, (_, i) => ({
        ...astroBaseAction,
        id: `melvorF:Astrology_Action_${i + 1}`,
        name: `Astrology Action ${i + 1}`,
        masteryLevel: 99,
        masteryXp: xpForLevel(99),
      }))
    );
    snap.skills["melvorD:Woodcutting"]!.masteryActions = Array.from({ length: 6 }, (_, i) => ({
      id: `melvorD:Tree_${i}`,
      name: `Tree ${i}`,
      levelReq: 1,
      masteryLevel: 10,
      masteryXp: 1200,
      baseIntervalMs: 4000,
      baseXp: 50,
      productQty: 1,
      inputs: [],
    }));
    snap.astrologyRandomItems = { stardustPerAction: 0.05, goldenStardustPerAction: 0.005 };
    snap.astrologyConstellations = [
      {
        id: "melvorF:Qimican",
        name: "Qimican",
        levelReq: 85,
        masteryLevel: 40,
        skillIds: ["melvorD:Woodcutting"],
        slots: [
          {
            kind: "standard",
            index: 0,
            bought: 0,
            maxCount: 8,
            unlockMasteryLevel: 1,
            costs: [10, 20, 40, 80, 160, 320, 640, 1280],
            effects: [{ modifierId: "melvorD:masteryXP", valuePerRank: 1, skillId: "melvorD:Woodcutting" }],
          },
          {
            kind: "unique",
            index: 0,
            bought: 0,
            maxCount: 5,
            unlockMasteryLevel: 1,
            costs: [50, 100, 200, 400, 80000],
            effects: [{ modifierId: "melvorD:skillInterval", valuePerRank: -1, skillId: "melvorD:Woodcutting" }],
          },
        ],
      },
    ];

    const { all } = componentScores(snap);
    const astro = all.find((r) => r.id === "astrology-mastery-max");
    expect(astro).toBeDefined();
    expect(astro!.actionPlan?.some((l) => l.includes("Stardust"))).toBe(true);
    expect(astro!.mechanicsNote).toContain("Base Mastery XP/action scales with interval");
    // The 60 h guard limits optional farming, not the time to master Astrology itself.
    snap.astrologyConstellations[0]!.slots[1]!.maxCount = 4;
    const withoutProhibitiveRank = componentScores(snap).all.find((r) => r.id === "astrology-mastery-max")!;
    expect(astro!.acquisitionHours).toBe(withoutProhibitiveRank.acquisitionHours);
    expect(astro!.netTimeSavedHours).toBe(withoutProhibitiveRank.netTimeSavedHours);
  });

  it("aligns full Astrology Stardust priority order with banked Stardust ROI instead of maxed constellations", () => {
    const snap = makeBaseSnapshot();
    snap.skills["melvorD:Farming"]!.level = 99;
    snap.skills["melvorD:Farming"]!.xp = 13_500_000;
    snap.skills["melvorD:Farming"]!.masteryActions[0]!.masteryLevel = 99;
    snap.skills["melvorD:Astrology"] = {
      ...snap.skills["melvorD:Woodcutting"]!,
      id: "melvorD:Astrology",
      name: "Astrology",
      level: 99,
      xp: 13_500_000,
      masteryPoolXp: 500_000,
      baseMasteryPoolCap: 5_000_000,
      effectiveMasteryPoolCap: 5_000_000,
      masteryActions: [
        {
          id: "melvorF:Qimican",
          name: "Qimican",
          levelReq: 1,
          masteryLevel: 97,
          masteryXp: 11_000_000,
          baseIntervalMs: 3000,
          baseXp: 120,
          productQty: 1,
          inputs: [],
        },
        {
          id: "melvorF:Arachi",
          name: "Arachi",
          levelReq: 1,
          masteryLevel: 64,
          masteryXp: 400_000,
          baseIntervalMs: 3000,
          baseXp: 120,
          productQty: 1,
          inputs: [],
        },
      ],
    };
    snap.skills["melvorD:Woodcutting"]!.level = 99;
    snap.skills["melvorD:Woodcutting"]!.xp = 13_500_000;
    snap.skills["melvorD:Woodcutting"]!.masteryActions = Array.from({ length: 8 }, (_, i) => ({
      id: `melvorD:Tree_${i}`,
      name: `Tree ${i}`,
      levelReq: 1,
      masteryLevel: 10,
      masteryXp: 1200,
      baseIntervalMs: 4000,
      baseXp: 50,
      productQty: 1,
      inputs: [],
    }));
    snap.skills["melvorD:Runecrafting"] = {
      ...snap.skills["melvorD:Woodcutting"]!,
      id: "melvorD:Runecrafting",
      name: "Runecrafting",
      level: 70,
      xp: 750_000,
      masteryActions: Array.from({ length: 6 }, (_, i) => ({
        id: `melvorD:Rune_${i}`,
        name: `Rune ${i}`,
        levelReq: 1,
        masteryLevel: 10,
        masteryXp: 1200,
        baseIntervalMs: 2000,
        baseXp: 40,
        productQty: 1,
        inputs: [],
      })),
    };
    snap.items["melvorF:Stardust"] = {
      id: "melvorF:Stardust",
      name: "Stardust",
      discovered: true,
      bankQty: 1000,
      equipped: false,
      sellsForGp: 1,
      type: "Misc",
      category: "Astrology",
      sources: [],
    };
    snap.items["melvorF:Golden_Stardust"] = {
      id: "melvorF:Golden_Stardust",
      name: "Golden Stardust",
      discovered: true,
      bankQty: 2000,
      equipped: false,
      sellsForGp: 1,
      type: "Misc",
      category: "Astrology",
      sources: [],
    };
    snap.astrologyRandomItems = { stardustPerAction: 0.2, goldenStardustPerAction: 0.16 };
    snap.astrologyConstellations = [
      {
        id: "melvorF:Qimican",
        name: "Qimican",
        levelReq: 85,
        masteryLevel: 97,
        skillIds: ["melvorD:Woodcutting"],
        slots: [
          {
            kind: "standard",
            index: 0,
            bought: 8,
            maxCount: 8,
            unlockMasteryLevel: 1,
            costs: [10, 20, 40, 80, 160, 320, 640, 1280],
            effects: [{ modifierId: "melvorD:masteryXP", valuePerRank: 1, skillId: "melvorD:Woodcutting" }],
          },
          {
            kind: "standard",
            index: 1,
            bought: 0,
            maxCount: 8,
            unlockMasteryLevel: 80,
            costs: [10, 20, 40, 80, 160, 320, 640, 1280],
            effects: [{ modifierId: "melvorD:skillItemDoublingChance", valuePerRank: 1, skillId: "melvorD:Woodcutting" }],
          },
        ],
      },
      {
        id: "melvorF:Arachi",
        name: "Arachi",
        levelReq: 60,
        masteryLevel: 64,
        skillIds: ["melvorD:Runecrafting"],
        slots: [
          {
            kind: "standard",
            index: 1,
            bought: 0,
            maxCount: 8,
            unlockMasteryLevel: 40,
            costs: [10, 20, 40, 80, 160, 320, 640, 1280],
            effects: [
              { modifierId: "melvorD:skillXP", valuePerRank: 1, skillId: "melvorD:Runecrafting" },
              { modifierId: "melvorD:masteryXP", valuePerRank: 1, skillId: "melvorD:Runecrafting" },
            ],
          },
        ],
      },
    ];

    const { all } = componentScores(snap);
    const banked = all.find((r) => r.id === "astrology-spend-banked");
    const full = all.find((r) => r.id === "astrology-mastery-max");
    expect(banked).toBeDefined();
    expect(full).toBeDefined();
    expect(banked!.actionPlan?.[0]).toContain("Arachi — Runecrafting Skill & Mastery XP");
    expect(full!.actionPlan?.[0]).toMatch(/^Spend banked Stardust now \(~.*saved\): Arachi/);
    expect(full!.actionPlan?.some((l) => l.includes("Spend earned Stardust en route to 99/99"))).toBe(true);
    expect(full!.actionPlan?.join(" ")).not.toContain("__ASTRO_");
  });

  it("ranks genuine speedups ahead of Ko Thieving Doubling instead of inflating doubling by Thieving queue hours", () => {
    const snap = makeBaseSnapshot({ gp: 500_000 });
    snap.skills["melvorD:Thieving"] = {
      ...snap.skills["melvorD:Woodcutting"]!,
      id: "melvorD:Thieving",
      name: "Thieving",
      level: 75,
      xp: 1_210_421,
      masteryActions: Array.from({ length: 12 }, (_, i) => ({
        id: `melvorF:NPC_${i}`,
        name: `NPC ${i}`,
        levelReq: 1 + i * 5,
        masteryLevel: 20,
        masteryXp: 4_000,
        baseIntervalMs: 3000,
        baseXp: 60 + i * 20,
        perception: 150 + i * 30,
        productQty: 1,
        inputs: [],
      })),
    };
    snap.skills["melvorD:Mining"] = {
      ...snap.skills["melvorD:Woodcutting"]!,
      id: "melvorD:Mining",
      name: "Mining",
      level: 70,
      xp: 737_627,
      masteryActions: [
        {
          id: "melvorD:Runite_Ore",
          name: "Runite Ore",
          levelReq: 70,
          masteryLevel: 20,
          masteryXp: 4_000,
          baseIntervalMs: 3000,
          baseXp: 90,
          productId: "melvorD:Runite_Ore",
          productQty: 1,
          inputs: [],
        },
      ],
    };
    snap.items["melvorD:Runite_Ore"] = {
      id: "melvorD:Runite_Ore",
      name: "Runite Ore",
      discovered: true,
      bankQty: 0,
      equipped: false,
      sellsForGp: 20,
      type: "Ore",
      category: "Mining",
      sources: [],
    };
    snap.items["melvorF:Jadestone"] = {
      id: "melvorF:Jadestone",
      name: "Jadestone",
      discovered: false,
      bankQty: 0,
      equipped: false,
      sellsForGp: 4_600,
      type: "Gem",
      category: "Thieving",
      sources: [
        {
          kind: "skill",
          sourceId: "melvorD:Thieving",
          sourceName: "Thieving Unique: NPC 0",
          probability: 1 / 300,
          quantity: 300,
        },
      ],
    };
    snap.items["melvorF:Stardust"] = {
      id: "melvorF:Stardust",
      name: "Stardust",
      discovered: true,
      bankQty: 30,
      equipped: false,
      sellsForGp: 1,
      type: "Misc",
      category: "Astrology",
      sources: [],
    };
    snap.astrologyConstellations = [
      {
        id: "melvorF:Ko",
        name: "Ko",
        levelReq: 70,
        masteryLevel: 85,
        skillIds: ["melvorD:Thieving"],
        slots: [
          {
            kind: "standard",
            index: 2,
            bought: 0,
            maxCount: 8,
            unlockMasteryLevel: 60,
            costs: [10, 20, 40, 80, 160, 320, 640, 1280],
            effects: [{ modifierId: "melvorD:skillItemDoublingChance", valuePerRank: 1, skillId: "melvorD:Thieving" }],
          },
        ],
      },
      {
        id: "melvorF:Terra",
        name: "Terra",
        levelReq: 25,
        masteryLevel: 70,
        skillIds: ["melvorD:Mining"],
        slots: [
          {
            kind: "standard",
            index: 1,
            bought: 0,
            maxCount: 8,
            unlockMasteryLevel: 40,
            costs: [10, 20, 40, 80, 160, 320, 640, 1280],
            effects: [
              { modifierId: "melvorD:skillXP", valuePerRank: 1, skillId: "melvorD:Mining" },
              { modifierId: "melvorD:masteryXP", valuePerRank: 1, skillId: "melvorD:Mining" },
            ],
          },
        ],
      },
    ];

    const { all } = componentScores(snap);
    const banked = all.find((r) => r.id === "astrology-spend-banked");
    expect(banked).toBeDefined();
    expect(banked!.actionPlan?.[0]).toContain("Terra — Mining Skill & Mastery XP");
  });

  it("assigns zero simulator value to Firemaking Doubling in Ameria instead of scaling by Firemaking queue", () => {
    const snap = makeBaseSnapshot({ gp: 300_000_000 });
    snap.skills["melvorD:Firemaking"]!.level = 99;
    snap.skills["melvorD:Firemaking"]!.xp = 13_500_000;
    snap.items["melvorF:Stardust"] = {
      id: "melvorF:Stardust",
      name: "Stardust",
      discovered: true,
      bankQty: 150,
      equipped: false,
      sellsForGp: 1,
      type: "Misc",
      category: "Astrology",
      sources: [],
    };
    snap.astrologyConstellations = [
      {
        id: "melvorF:Ameria",
        name: "Ameria",
        levelReq: 15,
        masteryLevel: 70,
        skillIds: ["melvorD:Firemaking"],
        slots: [
          {
            kind: "standard",
            index: 2,
            bought: 0,
            maxCount: 8,
            unlockMasteryLevel: 60,
            costs: [10, 20, 40, 80, 160, 320, 640, 1280],
            effects: [{ modifierId: "melvorD:skillItemDoublingChance", valuePerRank: 1, skillId: "melvorD:Firemaking" }],
          },
        ],
      },
    ];

    const { all } = componentScores(snap);
    const banked = all.find((r) => r.id === "astrology-spend-banked");
    expect(banked).toBeUndefined();
  });

  const dustSnapshot = (slots: Array<{ id: string; name: string; slotEffects: Array<{ modifierId: string; valuePerRank: number; skillId?: string; itemId?: string }>; kind?: "standard" | "unique" }>) => {
    const snap = makeBaseSnapshot({ gp: 300_000_000 });
    snap.items["melvorF:Stardust"] = {
      id: "melvorF:Stardust",
      name: "Stardust",
      discovered: true,
      bankQty: 600,
      equipped: false,
      sellsForGp: 1,
      type: "Misc",
      category: "Astrology",
      sources: [],
    };
    snap.astrologyConstellations = slots.map((s) => ({
      id: s.id,
      name: s.name,
      levelReq: 1,
      masteryLevel: 99,
      skillIds: [],
      slots: [
        {
          kind: s.kind ?? "standard",
          index: 0,
          bought: 0,
          maxCount: 8,
          unlockMasteryLevel: 1,
          costs: [10, 20, 40, 80, 160, 320, 640, 1280],
          effects: s.slotEffects,
        },
      ],
    }));
    return snap;
  };
  const bankedPlan = (snap: CompletionSnapshot, workload: (result: Components) => number = trainingAndMastery) =>
    componentScores(snap, workload).all.find((r) => r.id === "astrology-spend-banked");

  it("scores Deedree Magic Tree Stardust and unrelated Agility GP at zero instead of guessing", () => {
    const snap = dustSnapshot([
      {
        id: "melvorF:Deedree",
        name: "Deedree",
        slotEffects: [
          { modifierId: "melvorD:additionalItemBasedOnPrimaryQuantityChance", valuePerRank: 1, skillId: "melvorD:Woodcutting" },
        ],
      },
      {
        id: "melvorF:Ko",
        name: "Ko",
        slotEffects: [{ modifierId: "melvorD:currencyGain", valuePerRank: 1, skillId: "melvorD:Agility" }],
      },
    ]);
    expect(bankedPlan(snap)).toBeUndefined();
  });

  it("labels paired combat slots with both effects", () => {
    const snap = dustSnapshot([
      {
        id: "melvorF:Vale",
        name: "Vale",
        slotEffects: [
          { modifierId: "melvorD:skillXP", valuePerRank: 1, skillId: "melvorD:Hitpoints" },
          { modifierId: "melvorD:accuracyRating", valuePerRank: 1 },
        ],
      },
      {
        id: "melvorF:Arachi",
        name: "Arachi",
        slotEffects: [
          { modifierId: "melvorD:flatHiddenSkillLevel", valuePerRank: 1, skillId: "melvorD:Magic" },
          { modifierId: "melvorD:magicDamageBonus", valuePerRank: 1 },
        ],
      },
    ]);
    snap.skills["melvorD:Magic"] = {
      ...snap.skills["melvorD:Attack"]!,
      id: "melvorD:Magic",
      name: "Magic",
      level: 50,
      xp: 100_000,
    };
    // Two independent, deliberately specified combat components let both
    // paired effects be inspected without inventing an eligible combat route.
    const banked = bankedPlan(snap, ({ reuseContext: { mods } }) =>
      1000 - 5 * mods.combatAccuracyPct - 5 * (mods.flatMagicDamageBonus ?? 0));
    const text = (banked?.actionPlan ?? []).join(" | ");
    expect(text).toContain("Hitpoints XP + Accuracy");
    expect(text).toContain("Magic Hidden Lv + Dmg");
  });

  it("does not give a Defence slot a DPS credit in a controlled accuracy workload", () => {
    const snap = dustSnapshot([
      {
        id: "melvorF:Tellus",
        name: "Tellus",
        slotEffects: [
          { modifierId: "melvorD:skillXP", valuePerRank: 1, skillId: "melvorD:Defence" },
          { modifierId: "melvorD:flatHiddenSkillLevel", valuePerRank: 1, skillId: "melvorD:Defence" },
        ],
      },
      {
        id: "melvorF:Vale",
        name: "Vale",
        slotEffects: [{ modifierId: "melvorD:accuracyRating", valuePerRank: 1 }],
      },
    ]);
    snap.skills["melvorD:Defence"] = {
      ...snap.skills["melvorD:Attack"]!,
      id: "melvorD:Defence",
      name: "Defence",
      level: 99,
      xp: 13_500_000,
    };
    const banked = bankedPlan(snap, ({ reuseContext: { mods } }) => 1000 - 5 * mods.combatAccuracyPct);
    expect(banked?.actionPlan?.[0]).toContain("Vale");
    const text = (banked?.actionPlan ?? []).join(" | ");
    expect(text).not.toContain("Tellus");
  });

  it("credits combat skill XP slots only while that skill is below 99", () => {
    const prayerSlot = [
      {
        id: "melvorF:Hyden",
        name: "Hyden",
        slotEffects: [{ modifierId: "melvorD:skillXP", valuePerRank: 1, skillId: "melvorD:Prayer" }],
      },
    ];
    const withPrayer = (level: number, xp: number) => {
      const snap = dustSnapshot(prayerSlot);
      snap.skills["melvorD:Prayer"] = {
        ...snap.skills["melvorD:Attack"]!,
        id: "melvorD:Prayer",
        name: "Prayer",
        level,
        xp,
      };
      return snap;
    };
    const prayerScore = (snap: CompletionSnapshot) =>
      syntheticScores(snap, (mods) =>
        1000 - (snap.skills["melvorD:Prayer"]!.level < 99 ? 10 * (mods.skillXpBonusPct["melvorD:Prayer"] ?? 0) : 0))
        .find((r) => r.id === "astrology-spend-banked");
    expect(prayerScore(withPrayer(50, 100_000))).toBeDefined();
    expect(prayerScore(withPrayer(99, 13_500_000))).toBeUndefined();
  });

  it("scopes Tellus Slayer Coins to Slayer Coin shop items instead of global GP", () => {
    const slot = {
      id: "melvorF:Tellus",
      name: "Tellus",
      kind: "unique" as const,
      slotEffects: [{ modifierId: "melvorD:currencyGain", valuePerRank: 1, currencyId: "melvorD:SlayerCoins" }],
    };
    const withShop = dustSnapshot([slot]);
    withShop.items["melvorF:Golden_Stardust"] = {
      id: "melvorF:Golden_Stardust",
      name: "Golden Stardust",
      discovered: true,
      bankQty: 900,
      equipped: false,
      sellsForGp: 1,
      type: "Misc",
      category: "Astrology",
      sources: [],
    };
    const noShop = structuredClone(withShop);
    withShop.items["melvorF:Slayer_Shop_Item"] = {
      id: "melvorF:Slayer_Shop_Item",
      name: "Slayer Shop Item",
      discovered: false,
      bankQty: 0,
      equipped: false,
      sellsForGp: 1,
      type: "Misc",
      category: "Combat",
      sources: [{ kind: "shop", sourceId: "shop", sourceName: "Slayer Shop", probability: 1, quantity: 1, slayerCoinCost: 8_000_000 }],
    };
    // A controlled 100-hour Slayer Coin bill versus an unchanged GP-only bill.
    const gpOnly = () => 100;
    const scBill = ({ reuseContext: { mods } }: Components) => 100 / (1 + mods.slayerCoinGainPct / 100);
    expect(bankedPlan(noShop, gpOnly)).toBeUndefined();
    expect(bankedPlan(withShop, scBill)?.actionPlan?.join(" ")).toContain("Tellus");
  });

  it("selects Magic buffs over Melee buffs for a controlled Magic-only workload", () => {
    const snap = dustSnapshot([
      {
        id: "melvorF:Arachi",
        name: "Arachi",
        slotEffects: [
          { modifierId: "melvorD:flatHiddenSkillLevel", valuePerRank: 1, skillId: "melvorD:Magic" },
          { modifierId: "melvorD:magicDamageBonus", valuePerRank: 1 },
        ],
      },
      {
        id: "melvorF:Terra",
        name: "Terra",
        slotEffects: [
          { modifierId: "melvorD:flatHiddenSkillLevel", valuePerRank: 1, skillId: "melvorD:Strength" },
          { modifierId: "melvorD:meleeStrengthBonus", valuePerRank: 1 },
        ],
      },
    ]);
    snap.skills["melvorD:Attack"]!.level = 99;
    snap.skills["melvorD:Attack"]!.xp = 13_500_000;
    snap.monsters["melvorD:Golbin"]!.maxHitpoints = 2_000_000;
    // A controlled Magic-only encounter workload doesn't grant value to melee stats.
    const monster = bankedPlan(snap, ({ reuseContext: { mods } }) => 1000 - 5 * (mods.flatMagicDamageBonus ?? 0));
    const text = (monster?.actionPlan ?? []).join(" | ");
    expect(text).toContain("Arachi");
    expect(text).not.toContain("Terra");
  });

  it("recognizes owned melvorF Skillcapes and exposes Smithing Coal savings", () => {
    const snap = makeBaseSnapshot({ gp: 5_000_000 });
    snap.skills["melvorD:Crafting"] = {
      ...snap.skills["melvorD:Woodcutting"]!,
      id: "melvorD:Crafting",
      name: "Crafting",
      level: 99,
      xp: 13_500_000,
    };
    snap.items["melvorF:Crafting_Skillcape"] = {
      id: "melvorF:Crafting_Skillcape",
      name: "Crafting Skillcape",
      discovered: true,
      bankQty: 1,
      equipped: false,
      sellsForGp: 1,
      type: "Cape",
      category: "Skillcape",
      sources: [],
    };
    snap.skills["melvorD:Smithing"] = {
      ...snap.skills["melvorD:Woodcutting"]!,
      id: "melvorD:Smithing",
      name: "Smithing",
      level: 99,
      xp: 13_500_000,
      masteryActions: [
        {
          id: "melvorD:Runite_Bar",
          name: "Runite Bar",
          levelReq: 85,
          masteryLevel: 10,
          masteryXp: 1200,
          baseIntervalMs: 2000,
          baseXp: 50,
          productId: "melvorD:Runite_Bar",
          productQty: 1,
          inputs: [
            { itemId: "melvorD:Runite_Ore", quantity: 1 },
            { itemId: "melvorD:Coal_Ore", quantity: 8 },
          ],
        },
      ],
    };
    snap.items["melvorD:Coal_Ore"] = {
      id: "melvorD:Coal_Ore",
      name: "Coal Ore",
      discovered: true,
      bankQty: 0,
      equipped: false,
      sellsForGp: 10,
      type: "Ore",
      category: "Mining",
      sources: [{ kind: "skill", sourceId: "melvorD:Mining", sourceName: "Mining: Coal", probability: 1, quantity: 1 }],
    };

    const routes = buildRoutedUnlocks(snap, DEFAULT_ESTIMATOR_CONFIG);
    expect(routes.map((r) => r.id)).not.toContain("crafting-99-cape");
    const smithing = routes.find((r) => r.id === "smithing-99-cape");
    expect(smithing?.prerequisites).toContainEqual({ kind: "gp", quantity: 1_000_000 });
    const mods = emptySimModifiers();
    smithing!.applyModifiers(mods);
    expect(mods.smithingCoalCostPct).toBe(-50);
  });

  it("does not credit Clue Chasers Insignia on Dungeon Chest drops", () => {
    const snap = makeBaseSnapshot({ gp: 300_000_000 });
    snap.skills["melvorD:Woodcutting"]!.level = 99;
    snap.skills["melvorD:Woodcutting"]!.xp = 13_500_000;
    snap.skills["melvorD:Woodcutting"]!.masteryActions.forEach((a) => {
      a.masteryLevel = 99;
      a.masteryXp = 13_500_000;
    });
    snap.skills["melvorD:Firemaking"]!.level = 99;
    snap.skills["melvorD:Firemaking"]!.xp = 13_500_000;
    snap.skills["melvorD:Firemaking"]!.masteryActions.forEach((a) => {
      a.masteryLevel = 99;
      a.masteryXp = 13_500_000;
    });
    snap.skills["melvorD:Farming"]!.level = 99;
    snap.skills["melvorD:Farming"]!.xp = 13_500_000;
    snap.skills["melvorD:Farming"]!.masteryActions.forEach((a) => {
      a.masteryLevel = 99;
      a.masteryXp = 13_500_000;
    });
    snap.skills["melvorD:Attack"]!.level = 99;
    snap.skills["melvorD:Attack"]!.xp = 13_500_000;
    snap.monsters["melvorD:Golbin"]!.killCount = 1;
    snap.pets = {};
    snap.shopPurchasedIds = ["melvorD:Multi_Tree"];

    const clue = buildRoutedUnlocks(snap, DEFAULT_ESTIMATOR_CONFIG).find((r) => r.id === "clue-chasers-insignia");
    const mods = emptySimModifiers();
    clue!.applyModifiers(mods);
    expect(mods.offItemChancePct).toBe(10);
    const clears = (patch: SimModifiers) =>
      evaluateRemainingCompletion(snap, DEFAULT_ESTIMATOR_CONFIG, patch).reuseContext.dungeonClearsCredited["melvorF:Air_God_Dungeon"];
    expect(clears(emptySimModifiers())).toBeCloseTo(20);
    expect(clears(mods)).toBeCloseTo(20);
  });

  it("uses Jewel of Rhaelyx (not Mysterious Stone) and tier-accurate potion/synergy prerequisites", () => {
    const snap = makeBaseSnapshot({ gp: 60_000_000 });
    snap.skills["melvorD:Summoning"] = {
      ...snap.skills["melvorD:Woodcutting"]!,
      id: "melvorD:Summoning",
      name: "Summoning",
      level: 95,
      xp: 9_000_000,
    };
    snap.summoningMarkCounts = { "melvorF:Pig": 16, "melvorF:Devil": 10 };
    snap.skills["melvorD:Cooking"] = {
      ...snap.skills["melvorD:Woodcutting"]!,
      id: "melvorD:Cooking",
      name: "Cooking",
      level: 99,
      xp: 13_500_000,
      masteryActions: Array.from({ length: 5 }, (_, i) => ({
        id: `melvorD:Food_${i}`,
        name: `Food ${i}`,
        levelReq: 1,
        masteryLevel: 10,
        masteryXp: 1200,
        baseIntervalMs: 3000,
        baseXp: 50,
        productQty: 1,
        inputs: [],
      })),
    };
    snap.items["melvorD:Circlet_of_Rhaelyx"] = {
      id: "melvorD:Circlet_of_Rhaelyx",
      name: "Circlet of Rhaelyx",
      discovered: true,
      bankQty: 1,
      equipped: false,
      sellsForGp: 1,
      type: "Armor",
      category: "Misc",
      sources: [],
    };
    snap.skills["melvorD:Herblore"] = {
      ...snap.skills["melvorD:Woodcutting"]!,
      id: "melvorD:Herblore",
      name: "Herblore",
      level: 80,
      xp: 2_000_000,
      masteryActions: [
        {
          id: "melvorF:Generous_Cook_Potion",
          name: "Generous Cook Potion",
          levelReq: 32,
          masteryLevel: 50,
          masteryXp: 105_000,
          baseIntervalMs: 2000,
          baseXp: 90,
          productQty: 1,
          potionIds: [
            "melvorF:Generous_Cook_Potion_I",
            "melvorF:Generous_Cook_Potion_II",
            "melvorF:Generous_Cook_Potion_III",
            "melvorF:Generous_Cook_Potion_IV",
          ],
          inputs: [{ itemId: "melvorD:Mantalyme_Herb", quantity: 1 }],
        },
      ],
    };
    snap.dungeons["melvorD:Volcanic_Cave"] = {
      id: "melvorD:Volcanic_Cave",
      name: "Volcanic Cave",
      completions: 0,
      monsterIds: ["melvorD:Golbin"],
      isGatekeeper: false,
    };
    // The target clear is already earned; no unpriced repeat combat is assumed.
    snap.dungeons["melvorF:Air_God_Dungeon"]!.completions = 1;

    const { all } = componentScores(snap, ({ reuseContext }) => 200 * (1 - reuseContext.mods.globalPreservationPct / 100));
    const crown = all.find((r) => r.id === "crown-of-rhaelyx");
    expect(crown?.prerequisites[0]).toContain("Jewel of Rhaelyx");
    const routes = buildRoutedUnlocks(snap, DEFAULT_ESTIMATOR_CONFIG);
    const cookPot = routes.find((r) => r.id === "prep-potion-cooking-tier-3");
    expect(cookPot?.prerequisites).toContainEqual({
      kind: "mastery", skillId: "melvorD:Herblore", actionId: "melvorF:Generous_Cook_Potion", level: 50,
    });
    expect(cookPot?.recurring?.items[0]).toMatchObject({
      itemId: "melvorF:Generous_Cook_Potion_III", quantityPerAction: 1 / 40,
    });
    const pigDevil = routes.find((r) => r.id === "prep-syn-pig-devil");
    expect(pigDevil?.prerequisites).toContainEqual({ kind: "mark", familiarId: "melvorF:Pig", count: 31 });
    expect(pigDevil?.prerequisites).toContainEqual({ kind: "mark", familiarId: "melvorF:Devil", count: 16 });
    const airGod = routes.find((r) => r.id === "god-perpetual-haste");
    expect(airGod?.prerequisites).toContainEqual({ kind: "clear", dungeonId: "melvorD:Volcanic_Cave", count: 1 });

    // Equipping Pig + Devil skips recommending it on top of itself.
    snap.activeSummoningSynergyKey = "melvorF:Devil|melvorF:Pig";
    const equippedIds = buildRoutedUnlocks(snap, DEFAULT_ESTIMATOR_CONFIG).map((r) => r.id);
    expect(equippedIds).not.toContain("prep-syn-pig-devil");
  });

  it("produces identical completion and current-save advice in chunked slices and synchronously", () => {
    const snap = makeAdviceSnapshot();
    const config = { ...DEFAULT_ESTIMATOR_CONFIG, simulationFidelity: "full" as const };
    const syncPlan = buildCompletionEstimatePlan(snap, config);
    const job = createCompletionPlanJob(snap, config);
    const baseline = job.initialPlan;
    expect(baseline).toMatchObject({ isComplete: false, capePending: true, unlocksPending: true, advicePending: true });
    expect(baseline.totalExpectedHours).toBeUndefined();
    expect(baseline.totalActiveHours).toBeUndefined();
    expect(baseline.totalConcurrentWallHours).toBeUndefined();
    expect(baseline).not.toHaveProperty("rngRange");
    expect(baseline.gpComparison).toBeUndefined();
    expect(baseline.skillcapes).toBeUndefined();
    expect(baseline.petFarms).toBeUndefined();
    expect(baseline.economySummary?.currentGpMethod).toBeUndefined();

    // A zero-budget slice advances at least one boundary without draining the job.
    expect(job.stepBatch(0)).toBe(false);
    let chunks = 0;
    while (!job.stepBatch(0)) {
      chunks += 1;
      expect(chunks).toBeLessThan(200_000);
    }
    expect(chunks).toBeGreaterThan(0);

    const chunkedPlan = job.finalize();
    expect(job.finalize()).toBe(chunkedPlan);
    expect(job.stepBatch(0)).toBe(true);
    expect(stablePlan({ ...chunkedPlan, computedAt: syncPlan.computedAt })).toStrictEqual(stablePlan(syncPlan));
    expect(chunkedPlan).toMatchObject({ capePending: false, unlocksPending: false, advicePending: false });
    expect(chunkedPlan.blockers?.some((blocker) => blocker.includes("Beavis"))).toBe(true);
    expect(chunkedPlan.totalExpectedHours).toBeUndefined();
    expect(chunkedPlan.totalActiveHours).toBeUndefined();
    expect(chunkedPlan.totalConcurrentWallHours).toBeUndefined();
    expect(chunkedPlan).not.toHaveProperty("rngRange");
    expect(chunkedPlan.bestLongTermUnlock).toBeNull();
    expect(chunkedPlan.bestRoiUnlock).toBeNull();
    expect(chunkedPlan.runnerUpUnlocks).toEqual([]);
    expect(chunkedPlan.combatSummary).toStrictEqual(baseline.combatSummary);
    expect(chunkedPlan.skillMasteryPlans).toStrictEqual(baseline.skillMasteryPlans);
    expect(chunkedPlan.petRows).toStrictEqual(baseline.petRows);

    const active = chunkedPlan.gpComparison?.active;
    expect(active?.leadSkillIds).toEqual(["melvorD:Woodcutting"]);
    expect(active?.gpPerHour).toBeGreaterThan(0);
    expect(chunkedPlan.economySummary).toStrictEqual({
      ...baseline.economySummary,
      currentGpMethod: { name: active!.name, gpPerHour: active!.gpPerHour, setup: active!.setup },
    });
    expect(chunkedPlan.skillcapes?.skills).toHaveLength(BASE_SKILLS.length);
    expect(chunkedPlan.skillcapes?.skills.find(({ skillId }) => skillId === "melvorD:Firemaking")?.targets)
      .toMatchObject([{ level: 99, reached: false }, { level: 120, reached: false }]);
    expect(chunkedPlan.petFarms?.active).toMatchObject({
      petId: "melvorD:Beavis",
      petName: "Beavis",
    });
    expect(chunkedPlan.petFarms?.active?.expectedHours).toBeGreaterThan(0);
  });

  it("stops every advice phase at a zero budget and reports partial results", () => {
    const job = createCompletionPlanJob(makeAdviceSnapshot(), { ...DEFAULT_ESTIMATOR_CONFIG, searchBudgetMs: 0 });
    expect(job.stepBatch(Infinity)).toBe(true);
    const plan = job.finalize();
    expect(plan.searchTimings).toMatchObject({
      gp: { stopped: true },
      pets: { stopped: true },
      routes: { stopped: true },
      max: { stopped: true },
    });
    expect(plan.gpComparison?.searchStopped).toMatchObject({ evaluatedMethods: 0, totalMethods: expect.any(Number) });
    expect(plan.petFarms?.searchStopped).toBe(true);
    expect(plan.skillcapes?.skills).toHaveLength(BASE_SKILLS.length);
    expect(plan.skillcapes?.skills.every((skill) => skill.summaryStopped && skill.targets.length === 0)).toBe(true);
    expect(plan.skillcapes?.max.searchStopped).toBe("safe");
  });

  it("deepSearch before completion throws", () => {
    const job = createCompletionPlanJob(makeAdviceSnapshot(), DEFAULT_ESTIMATOR_CONFIG);
    expect(() => job.deepSearch("melvorD:Firemaking")).toThrow("Deep search is available after the estimate completes.");
    job.stepBatch(Infinity);
    const deep = job.deepSearch("melvorD:Firemaking");
    expect(deep.stepBatch(Infinity)).toBe("done");
    expect(deep.finalize()).toMatchObject({ skillId: "melvorD:Firemaking", deepSearch: "complete" });
  });

  it("isolates outfit and Charge Stone economics from a blocked Cape projection", () => {
    const snap = makeBaseSnapshot({
      gp: 5_000_000,
      townshipTasksCompleted: 40,
      agilityBuiltObstacleIds: ["melvorF:CargoNet", "melvorF:HeatTrap", "melvorF:TreeClimb"],
    });
    snap.skills["melvorD:Woodcutting"]!.level = 70;
    snap.skills["melvorD:Woodcutting"]!.xp = 750_000;
    snap.skills["melvorD:Firemaking"]!.level = 70;
    snap.skills["melvorD:Firemaking"]!.xp = 750_000;
    snap.skills["melvorD:Agility"] = {
      ...snap.skills["melvorD:Woodcutting"]!,
      id: "melvorD:Agility",
      name: "Agility",
      level: 95,
      xp: 9_000_000,
    };
    snap.skills["melvorD:Smithing"] = {
      ...snap.skills["melvorD:Woodcutting"]!,
      id: "melvorD:Smithing",
      name: "Smithing",
      level: 85,
      xp: 3_500_000,
      masteryActions: Array.from({ length: 10 }, (_, i) => ({
        id: `melvorD:Bar_${i}`,
        name: `Bar ${i}`,
        levelReq: 1,
        masteryLevel: 10,
        masteryXp: 1200,
        baseIntervalMs: 2000,
        baseXp: 40,
        productQty: 1,
        inputs: [{ itemId: "melvorD:Coal_Ore", quantity: 4 }],
      })),
    };
    snap.items["melvorD:Crown_of_Rhaelyx"] = {
      id: "melvorD:Crown_of_Rhaelyx",
      name: "Crown of Rhaelyx",
      discovered: true,
      bankQty: 1,
      equipped: false,
      sellsForGp: 1,
      type: "Armor",
      category: "Misc",
      sources: [],
    };
    snap.items["melvorD:Charge_Stone_of_Rhaelyx"] = {
      id: "melvorD:Charge_Stone_of_Rhaelyx",
      name: "Charge Stone of Rhaelyx",
      discovered: true,
      bankQty: 25,
      equipped: false,
      sellsForGp: 1,
      type: "Misc",
      category: "Misc",
      sources: [],
    };

    const routes = buildRoutedUnlocks(snap, DEFAULT_ESTIMATOR_CONFIG);
    const outfits = routes.find((r) => r.id === "township-outfits-unlocked");
    expect(outfits?.prerequisites).toContainEqual(expect.objectContaining({ kind: "gp" }));
    const outfitMods = emptySimModifiers();
    outfits!.applyModifiers(outfitMods);
    expect(outfitMods.skillXpBonusPct["melvorD:Woodcutting"]).toBeGreaterThan(0);

    // Test finite Charge Stone coverage on an explicit 100-hour artisan bill.
    const all = syntheticScores(snap, (mods) => 100 * (1 - mods.globalPreservationPct / 100), ["melvorD:Smithing"]);
    const stone = all.find((r) => r.id === "charge-stone-rhaelyx");
    expect(stone?.acquisitionHours).toBeCloseTo(0.03);
    expect(stone?.grossTimeSavedHours).toBeGreaterThan(0);
    expect(stone?.grossTimeSavedHours).toBeLessThanOrEqual(15);

    const plan = buildProjectionEstimate(snap, DEFAULT_ESTIMATOR_CONFIG);
    expect(plan.capePending).toBe(false);
    expect(plan.blockers?.length).toBeGreaterThan(0);
    expect(plan.totalExpectedHours).toBeUndefined();
    expect(plan.bestLongTermUnlock).toBeNull();
    expect(plan.bestRoiUnlock).toBeNull();
    expect(plan.runnerUpUnlocks).toEqual([]);
    expect(plan.combatSummary?.ownedLoadouts).toHaveLength(3);
    expect(plan.combatSummary?.milestoneLoadouts).toHaveLength(3);
    expect(plan.economySummary?.activeGpPerHour).toBeGreaterThan(0);
  });

  it("prices fresh and reused combat income once, including partial item reuse", () => {
    const snap = makeReuseSnapshot();
    const baseline = evaluateRemainingCompletion(snap, DEFAULT_ESTIMATOR_CONFIG, emptySimModifiers());
    const base = baseline.reuseContext;
    expect(base.combatSim.killsByMonster["melvorD:Training"]).toBeUndefined();
    expect(base.combatGrindCredit.killsByMonster["melvorD:DungeonBoss"]).toBeCloseTo(5);
    expect(base.monstersHours).toBe(0);
    expect(base.finalGpEconomy.activeGpFarmHours).toBeGreaterThan(0);
    expect(base.finalGpEconomy.activeGpFarmHours).toBeLessThan(base.gpEconomy.activeGpFarmHours);
    expect(base.preliminaryItemsRng.expectedHours).toBeGreaterThan(base.gpEconomy.activeGpFarmHours);

    const compare = (mods: SimModifiers) => {
      const fresh = evaluateRemainingCompletion(snap, DEFAULT_ESTIMATOR_CONFIG, mods);
      const reused = evaluateRemainingCompletion(snap, DEFAULT_ESTIMATOR_CONFIG, mods, base);
      expect(reused.categories).toEqual(fresh.categories);
      expect(reused).not.toHaveProperty("rngRange");
      expect(reused.reuseContext.finalGpEconomy.netGpToFarm).toBeCloseTo(fresh.reuseContext.finalGpEconomy.netGpToFarm, 4);
      expect(reused.reuseContext.combatGrindCredit.killsByMonster["melvorD:DungeonBoss"]).toBeCloseTo(5);
      return reused;
    };

    const unrelated = emptySimModifiers();
    unrelated.skillIntervalBonusPct["melvorD:Woodcutting"] = -5;
    compare(unrelated);

    const gpOnly = emptySimModifiers();
    gpOnly.combatGpGainPct = 10;
    gpOnly.thievingGpGainPct = 10; // Reprice items without changing the combat fight rates.
    const gpResult = compare(gpOnly);
    expect(gpResult.reuseContext.finalGpEconomy.netGpToFarm).toBeLessThan(base.finalGpEconomy.netGpToFarm);

    const fasterXp = emptySimModifiers();
    fasterXp.skillXpBonusPct["melvorD:Attack"] = 5;
    const xpResult = compare(fasterXp);
    expect(xpResult.reuseContext.combatSim.killsByMonster["melvorD:Training"]).toBeUndefined();
    expect(xpResult.reuseContext.finalGpEconomy.netGpToFarm).toBe(base.finalGpEconomy.netGpToFarm);
    expect(xpResult.reuseContext.finalGpEconomy.activeGpFarmHours).toBe(base.finalGpEconomy.activeGpFarmHours);
  });

  it("keeps Fishing XP unchanged when specials displace fish", () => {
    const fishingId = "melvorD:Fishing";
    const fishId = "melvorD:Raw_Shrimp";
    const remainingXp = 80_000;
    const action = makeAdviceAction(fishId, "Shrimp", {
      baseXp: 100,
      baseIntervalMs: 3600,
      masteryLevel: 1,
      masteryXp: 0,
      productId: fishId,
    });
    const snapshot = makeAdviceSnapshot(true);
    snapshot.skills = {
      [fishingId]: makeAdviceSkill(fishingId, "Fishing", {
        level: 98,
        virtualLevel: 98,
        xp: xpForLevel(99) - remainingXp,
        masteryPoolXp: 0,
        masteryActions: [action],
        realmTotalMasteryActions: 1,
        realmUnlockedMasteryActions: 1,
        realmCurrentMasteryLevels: 1,
      }),
    };
    snapshot.globalModifiers.fishingSpecialShiftPct = 10;
    snapshot.skillCatalog = {
      fishingAreas: [{
        id: "melvorD:ShallowShores",
        name: "Shallow Shores",
        isSecret: false,
        fishChance: 90,
        junkChance: 10,
        specialChance: 0,
        fishIds: [fishId],
      }],
      fishingSpecialWeights: [],
      miningGemWeights: [],
      herbloreTierMasteryLevels: [],
      summoningMarkLevels: [],
    };
    const config = { ...DEFAULT_ESTIMATOR_CONFIG, dailyUptimeHours: 24 };
    const mods = { ...emptySimModifiers(), fishingSpecialBonusPct: 10 };
    const baseline = evaluateRemainingCompletion(snapshot, config, emptySimModifiers());
    const fresh = evaluateRemainingCompletion(snapshot, config, mods);
    const reused = evaluateRemainingCompletion(snapshot, config, mods, baseline.reuseContext);
    // Specials and fish award full XP; the 10% junk roll awards 1 XP.
    // Level 1 shifts are priced, but combining a shift with the mastery 50 bonus is unverified.
    expect(componentHours(baseline, "skills")).toBeCloseTo(remainingXp / 90_100);
    expect(componentHours(fresh, "skills")).toBeCloseTo(remainingXp / 90_100);
    expect(componentHours(reused, "skills")).toBeCloseTo(componentHours(fresh, "skills"));
    expect(fresh.reuseContext.unitHours.get(fishId)).toBeCloseTo(0.001 / (0.70 * 1.004), 9);
    expect(reused.reuseContext.unitHours.get(fishId)).toEqual(fresh.reuseContext.unitHours.get(fishId));
    expect(fresh.evidence.mastery.join(" ")).toContain("Fishing");
    expect(reused.evidence.mastery).toEqual(fresh.evidence.mastery);
  });

  it("reprices fewer passive pickpockets on the fast reuse path", () => {
    const snap = makeReuseSnapshot();
    snap.skills["melvorD:Thieving"] = {
      ...snap.skills["melvorD:Firemaking"]!,
      id: "melvorD:Thieving",
      name: "Thieving",
      level: 99,
      xp: xpForLevel(99),
      masteryActions: [{
        id: "melvorD:Man",
        name: "Man",
        levelReq: 1,
        masteryLevel: 1,
        masteryXp: 0,
        baseIntervalMs: 3000,
        baseXp: 5,
        perception: 100,
        maxCurrencyGp: 100,
        expectedLootGp: 0,
        inputs: [],
        productQty: 1,
      }],
    };
    const baseline = evaluateRemainingCompletion(snap, DEFAULT_ESTIMATOR_CONFIG, emptySimModifiers());
    const mods = emptySimModifiers();
    mods.skillMasteryBonusPct["melvorD:Thieving"] = 50;
    const fresh = evaluateRemainingCompletion(snap, DEFAULT_ESTIMATOR_CONFIG, mods);
    const reused = evaluateRemainingCompletion(snap, DEFAULT_ESTIMATOR_CONFIG, mods, baseline.reuseContext);
    expect(fresh.reuseContext.finalGpEconomy.netGpToFarm)
      .toBeGreaterThan(baseline.reuseContext.finalGpEconomy.netGpToFarm);
    expect(reused.reuseContext.finalGpEconomy.netGpToFarm).toBeCloseTo(fresh.reuseContext.finalGpEconomy.netGpToFarm, 4);
    expect(reused.reuseContext.finalGpEconomy.activeGpFarmHours).toBeCloseTo(fresh.reuseContext.finalGpEconomy.activeGpFarmHours, 6);
    expect(reused.categories).toEqual(fresh.categories);
  });

  it("covers dungeon rooms with the same planned clears rather than separate log fights", () => {
    const snap = makeReuseSnapshot();
    const boss = snap.monsters["melvorD:DungeonBoss"]!;
    snap.monsters["melvorD:DungeonRoom"] = {
      ...boss, id: "melvorD:DungeonRoom", name: "Dungeon Room", isBoss: false, gpDrop: undefined,
    };
    snap.dungeons["melvorF:Air_God_Dungeon"]!.monsterIds.unshift("melvorD:DungeonRoom");
    const result = evaluateRemainingCompletion(snap, DEFAULT_ESTIMATOR_CONFIG, emptySimModifiers());
    expect(result.reuseContext.monstersHours).toBe(0);
    expect(result.reuseContext.combatGrindCredit.killsByMonster["melvorD:DungeonBoss"]).toBeCloseTo(5);
    // The kill tally records the final monster for GP, while the planned
    // dungeon clears discharge the room's separate log fight.
    expect(result.reuseContext.combatGrindCredit.killsByMonster["melvorD:DungeonRoom"] ?? 0).toBe(0);
  });

  it("withholds Saki from pet times and upgrade comparisons until mastery is earned", () => {
    const snap = makeAdviceSnapshot(true);
    snap.currentProgress.petsCurrent--;
    snap.currentProgress.totalPercent = 99.5;
    snap.pets = {
      "melvorF:Saki": {
        id: "melvorF:Saki", name: "Saki", unlocked: false,
        acquiredBy: "Mastery 120", sourceKind: "mastery120",
      },
    };
    const tree = snap.skills["melvorD:Woodcutting"]!.masteryActions[0]!;
    tree.masteryXp = xpForLevel(120) - 1;
    const plan = () => createCompletionProjectionJob(snap, DEFAULT_ESTIMATOR_CONFIG).initialPlan;
    const blocked = plan();
    expect(blocked.petRows).toEqual([{
      petId: "melvorF:Saki",
      petName: "Saki",
      sourceKind: "mastery120",
      blocker: "mastery progression and recurring supplies through virtual Mastery 120 are unverified.",
    }]);
    expect(blocked.blockers).toContainEqual(expect.stringContaining("Saki"));
    expect(blocked.categories.find((row) => row.key === "pets")?.remainingActiveHours).toBeUndefined();
    expect(blocked.totalExpectedHours).toBeUndefined();
    const scores = syntheticScores(snap, (mods) => 10_000 - 100 * mods.globalMasteryXpPct);
    expect(scores.map((row) => row.id)).not.toContain("pet-saki");

    tree.masteryXp = xpForLevel(120) + 1;
    const earned = plan();
    expect(earned.petRows).toMatchObject([{ petId: "melvorF:Saki", expectedHours: 0 }]);
    expect(earned.blockers?.some((blocker) => blocker.includes("Saki"))).toBe(false);
    // The overview only marks the whole category complete from saved progress.
    expect(earned.categories.find((row) => row.key === "pets")?.remainingActiveHours).toBeUndefined();
  });

  it("counts coins from remaining kills with the live drop bonuses, and nothing where no coins drop", () => {
    const deficit = (gpDrop?: { min: number; max: number }, dropGainPct = 0, flatPerDrop = 0) => {
      const snap = makeBaseSnapshot({ gp: 0 });
      // Only the independently scheduled kills can contribute coin drops.
      const monster = Object.values(snap.monsters)[0]!;
      snap.monsters = { [monster.id]: { ...monster, killCount: 0, ...(gpDrop ? { gpDrop } : {}) } };
      snap.combatGp = { dropGainPct, flatPerDrop, flatPerReward: 0 };
      return evaluateRemainingCompletion(snap, DEFAULT_ESTIMATOR_CONFIG, emptySimModifiers()).reuseContext.finalGpEconomy
        .netGpToFarm;
    };
    const noCoins = deficit();
    const base = noCoins - deficit({ min: 10, max: 30 });
    expect(base).toBeGreaterThan(0);
    expect(noCoins - deficit({ min: 10, max: 30 }, 100)).toBeCloseTo(base * 2);
    expect(noCoins - deficit({ min: 10, max: 30 }, 0, 20)).toBeCloseTo(base * 2);
  });

  it("credits only built Agility laps, timing each obstacle without reapplying live bonuses", () => {
    const skillId = "melvorD:Agility";
    const estimate = (built: boolean, agilityGpGainPct = 0) => {
      const snap = makeBaseSnapshot({ gp: 0 });
      const net = {
        id: "melvorF:CargoNet",
        name: "Cargo Net",
        category: 0,
        level: 1,
        gpReward: 1,
        baseIntervalMs: 700,
        baseXp: 10,
        liveGpCost: 0,
        liveItemCosts: [],
        modifiers: [],
      };
      const climb = { ...net, id: "melvorF:TreeClimb", name: "Tree Climb", category: 1, baseIntervalMs: 3000 };
      snap.agilityCatalog = { obstacles: [net, climb], pillars: [] };
      snap.agilityBuiltObstacleIds = built ? [net.id, climb.id] : [];
      snap.skills[skillId] = {
        ...snap.skills["melvorD:Firemaking"]!,
        id: skillId,
        name: "Agility",
        level: 98,
        xp: xpForLevel(98),
        intervalModPct: -10,
        flatIntervalModMs: -200,
        masteryActions: [
          {
            id: climb.id,
            name: climb.name,
            levelReq: climb.level,
            masteryLevel: 99,
            masteryXp: xpForLevel(99),
            baseIntervalMs: climb.baseIntervalMs,
            currentIntervalMs: 1250,
            baseXp: climb.baseXp,
            productQty: 1,
            inputs: [],
          },
        ],
      };
      const mods = { ...emptySimModifiers(), agilityGpGainPct };
      mods.skillIntervalBonusPct[skillId] = -10;
      mods.skillFlatIntervalMs[skillId] = -200;
      return evaluateRemainingCompletion(snap, DEFAULT_ESTIMATOR_CONFIG, mods).reuseContext;
    };
    const unbuilt = estimate(false);
    const deficit = unbuilt.gpEconomy.netGpToFarm;
    // Net: 700 × 0.8 − 400 clamps to 250 ms. Captured climb: 1250 × 0.9 − 200 ticks down to 900 ms.
    const laps = (xpForLevel(99) - xpForLevel(98)) / 20;
    expect(unbuilt.baselineSkillBySkill[skillId]).toBeCloseTo(laps * (250 + 900) / 3_600_000, 6);
    const credit = laps * 2;
    expect(deficit - estimate(true).gpEconomy.netGpToFarm).toBeCloseTo(credit);
    expect(deficit - estimate(true, 100).gpEconomy.netGpToFarm).toBeCloseTo(credit * 2);
    expect(estimate(false, 100).gpEconomy.netGpToFarm).toBeCloseTo(deficit);
  });

  it("credits base and bonus pickpocketed GP without item doubling", () => {
    const deficit = (
      thievingGpGainPct: number,
      doublingPct: number,
      bonuses: { maxCurrencyGp?: number; thievingFlatGp?: number; thievingFlatRewardGp?: number; thievingMinGpPct?: number } = {}
    ) => {
      const snap = makeBaseSnapshot({ gp: 0 });
      snap.skills["melvorD:Thieving"] = {
        ...snap.skills["melvorD:Firemaking"]!,
        id: "melvorD:Thieving",
        name: "Thieving",
        level: 99,
        xp: 13_034_431,
        doublingPct,
        masteryActions: [
          {
            id: "melvorD:Man",
            name: "Man",
            levelReq: 1,
            masteryLevel: 1,
            masteryXp: 0,
            baseIntervalMs: 3000,
            baseXp: 5,
            perception: 100,
            maxCurrencyGp: 100,
            expectedLootGp: 0,
            inputs: [],
            productQty: 1,
            ...bonuses,
          },
        ],
      };
      const mods = { ...emptySimModifiers(), thievingGpGainPct };
      return evaluateRemainingCompletion(snap, DEFAULT_ESTIMATOR_CONFIG, mods).reuseContext.gpEconomy.netGpToFarm;
    };
    expect(deficit(100, 0)).toBeLessThan(deficit(0, 0));
    expect(deficit(100, 100)).toBeCloseTo(deficit(100, 0));
    // Base GP is credited with no bonus at all, and +100% adds exactly that much again.
    expect(deficit(0, 0, { maxCurrencyGp: 0 }) - deficit(0, 0)).toBeGreaterThan(0);
    expect(deficit(0, 0, { maxCurrencyGp: 0 }) - deficit(0, 0)).toBeCloseTo(deficit(0, 0) - deficit(100, 0));
    // Mean 5.5 unaided; +100% adds 6 rolled + 10 Thieving GP but not the general +3.
    const small = { maxCurrencyGp: 10 };
    const boosted = { ...small, thievingFlatGp: 10, thievingFlatRewardGp: 3, thievingMinGpPct: 20 };
    const perGp = (deficit(0, 0, small) - deficit(100, 0, small)) / 5.5;
    expect(deficit(0, 0, boosted) - deficit(100, 0, boosted)).toBeCloseTo(perGp * 16);
    expect(deficit(0, 0, { ...boosted, thievingFlatRewardGp: 0 }) - deficit(0, 0, boosted)).toBeCloseTo(perGp * 3);
  });

  it("notes Stardust surplus when a Secret Stardust Potion does not help", () => {
    const snap = makeBaseSnapshot();
    snap.skills["melvorD:Farming"]!.level = 99;
    snap.skills["melvorD:Farming"]!.xp = 13_500_000;
    snap.skills["melvorD:Farming"]!.masteryActions[0]!.masteryLevel = 99;
    // The component comparison below specifies its Crafting workload independently
    // of the unfinished mastery simulation.
    snap.skills["melvorD:Crafting"] = {
      ...snap.skills["melvorD:Woodcutting"]!,
      id: "melvorD:Crafting",
      name: "Crafting",
      level: 99,
      xp: 13_500_000,
      masteryActions: Array.from({ length: 4 }, (_, i) => ({
        id: `melvorD:Hide_Body_${i}`,
        name: `Hide Body ${i}`,
        levelReq: 60,
        masteryLevel: 10,
        masteryXp: 1200,
        baseIntervalMs: 2000,
        baseXp: 50,
        productId: `melvorD:Hide_Body_Item_${i}`,
        productQty: 1,
        inputs: [],
      })),
    };
    for (let i = 0; i < 4; i += 1) {
      snap.items[`melvorD:Hide_Body_Item_${i}`] = {
        id: `melvorD:Hide_Body_Item_${i}`,
        name: `Hide Body ${i}`,
        discovered: true,
        bankQty: 0,
        equipped: false,
        sellsForGp: 5000,
        type: "Armor",
        category: "Crafting",
        sources: [],
      };
    }
    snap.items["melvorD:Expensive_Cape"] = {
      id: "melvorD:Expensive_Cape",
      name: "Expensive Cape",
      discovered: false,
      bankQty: 0,
      equipped: false,
      sellsForGp: 1,
      type: "Cape",
      category: "Shop",
      sources: [{ kind: "shop", sourceId: "melvorD:Shop", sourceName: "Shop", probability: 1, quantity: 1, gpCost: 500_000_000 }],
    };
    snap.skills["melvorD:Astrology"] = {
      ...snap.skills["melvorD:Woodcutting"]!,
      id: "melvorD:Astrology",
      name: "Astrology",
      level: 99,
      xp: 13_500_000,
      masteryPoolXp: 5_000_000,
      baseMasteryPoolCap: 5_000_000,
      effectiveMasteryPoolCap: 5_000_000,
      masteryTokenChancePct: 0.05,
      masteryActions: [
        {
          id: "melvorF:Qimican",
          name: "Qimican",
          levelReq: 1,
          masteryLevel: 50,
          masteryXp: 101_333,
          baseIntervalMs: 3000,
          baseXp: 120,
          productQty: 1,
          inputs: [],
        },
      ],
    };
    snap.astrologyRandomItems = { stardustPerAction: 0.2, goldenStardustPerAction: 0.16 };
    snap.astrologyConstellations = [
      {
        id: "melvorF:Qimican",
        name: "Qimican",
        levelReq: 85,
        masteryLevel: 50,
        skillIds: ["melvorD:Crafting"],
        slots: [
          {
            kind: "standard",
            index: 0,
            bought: 0,
            maxCount: 8,
            unlockMasteryLevel: 1,
            costs: [10, 20, 40, 80, 160, 320, 640, 1280],
            effects: [{ modifierId: "melvorD:masteryXP", valuePerRank: 1, skillId: "melvorD:Crafting" }],
          },
        ],
      },
    ];
    snap.skills["melvorD:Herblore"] = {
      ...snap.skills["melvorD:Woodcutting"]!,
      id: "melvorD:Herblore",
      name: "Herblore",
      level: 68,
      xp: 610_000,
      masteryPoolXp: 500_000,
      baseMasteryPoolCap: 5_000_000,
      effectiveMasteryPoolCap: 5_000_000,
      masteryActions: [
        {
          id: "melvorF:Secret_Stardust_Potion",
          name: "Secret Stardust Potion",
          levelReq: 47,
          masteryLevel: 78,
          masteryXp: 1_650_000,
          baseIntervalMs: 2000,
          baseXp: 90,
          productQty: 1,
          potionIds: [
            "melvorF:Secret_Stardust_Potion_I",
            "melvorF:Secret_Stardust_Potion_II",
            "melvorF:Secret_Stardust_Potion_III",
            "melvorF:Secret_Stardust_Potion_IV",
          ],
          inputs: [
            { itemId: "melvorD:Lemontyle_Herb", quantity: 2 },
            { itemId: "melvorF:Stardust", quantity: 1 },
          ],
        },
      ],
    };
    snap.items["melvorD:Lemontyle_Herb"] = {
      id: "melvorD:Lemontyle_Herb",
      name: "Lemontyle Herb",
      discovered: true,
      bankQty: 2000,
      equipped: false,
      sellsForGp: 10,
      type: "Herb",
      category: "Farming",
      sources: [],
    };
    snap.items["melvorF:Stardust"] = {
      id: "melvorF:Stardust",
      name: "Stardust",
      discovered: true,
      bankQty: 6600,
      equipped: false,
      sellsForGp: 1,
      type: "Misc",
      category: "Astrology",
      sources: [],
    };

    const all = syntheticScores(snap, (mods) =>
      10_000 - 20 * (mods.skillMasteryBonusPct["melvorD:Crafting"] ?? 0),
      ["melvorD:Astrology", "melvorD:Crafting"]);
    expect(all.find((r) => r.id === "prep-potion-secret-stardust")).toBeUndefined();
    const astro = all.find((r) => r.id === "astrology-mastery-max");
    expect(astro).toBeDefined();
    expect(astro?.prepNote).toBeUndefined();
    expect(astro?.mechanicsNoteLabel).toBe("Why no Secret Stardust Potion?");
    expect(astro?.mechanicsNote).toContain("already earns enough Stardust");
  });

  it("uses dynamic GP/hr in economySummary and respects live miningGemWeights", () => {
    const snap = makeBaseSnapshot();
    snap.gp = 0;
    snap.skillCatalog = {
      fishingAreas: [],
      fishingSpecialWeights: [],
      miningGemWeights: [{ itemId: "melvorD:Diamond", weight: 40, totalWeight: 40 }],
      herbloreTierMasteryLevels: [1, 20, 50, 90],
      summoningMarkLevels: [1, 6, 16, 31, 46, 61],
    };
    snap.items["melvorD:Diamond"] = {
      id: "melvorD:Diamond",
      name: "Diamond",
      discovered: true,
      bankQty: 0,
      equipped: false,
      sellsForGp: 750,
      type: "Gem",
      category: "Mining",
      sources: [],
    };
    const plan = createCompletionProjectionJob(snap, DEFAULT_ESTIMATOR_CONFIG).initialPlan;
    expect(plan.economySummary?.activeGpPerHour).toBeGreaterThan(0);
    expect(plan.economySummary?.bestGpMethodName.length).toBeGreaterThan(0);
    expect(plan.economySummary?.passiveGpPerHour).toBeUndefined();
    snap.townshipGpPerHour = 0;
    const zero = createCompletionProjectionJob(snap, DEFAULT_ESTIMATOR_CONFIG).initialPlan;
    expect(zero.economySummary?.passiveGpPerHour).toBe(0);
  });

  it("builds per-slot Agility, potion and synergy definitions from live catalogs", () => {
    const snap = makeBaseSnapshot({
      gp: 60_000_000,
      agilityBuiltObstacleIds: ["melvorF:WeakObs"],
    });
    snap.skills["melvorD:Agility"] = {
      ...snap.skills["melvorD:Woodcutting"]!,
      id: "melvorD:Agility",
      name: "Agility",
      level: 99,
      xp: 13_500_000,
    };
    snap.skills["melvorD:Herblore"] = {
      ...snap.skills["melvorD:Woodcutting"]!,
      id: "melvorD:Herblore",
      name: "Herblore",
      level: 90,
      xp: 6_000_000,
      masteryActions: [
        {
          id: "melvorF:Custom_Speed_Potion",
          name: "Custom Speed Potion",
          levelReq: 10,
          masteryLevel: 90,
          masteryXp: 6_000_000,
          baseIntervalMs: 2000,
          baseXp: 90,
          productQty: 1,
          inputs: [],
        },
      ],
    };
    snap.skills["melvorD:Summoning"] = {
      ...snap.skills["melvorD:Woodcutting"]!,
      id: "melvorD:Summoning",
      name: "Summoning",
      level: 90,
      xp: 6_000_000,
    };
    snap.agilityCatalog = {
      obstacles: [
        {
          id: "melvorF:WeakObs",
          name: "Weak Obstacle",
          category: 0,
          level: 1,
          baseIntervalMs: 3000,
          baseXp: 10,
          gpReward: 0,
          liveGpCost: 0,
          liveItemCosts: [],
          modifiers: [{ modifierId: "melvorD:masteryXP", value: 1 }],
        },
        {
          id: "melvorF:StrongObs",
          name: "Strong Obstacle",
          category: 0,
          level: 1,
          baseIntervalMs: 3000,
          baseXp: 10,
          gpReward: 0,
          liveGpCost: 0,
          liveItemCosts: [],
          modifiers: [{ modifierId: "melvorD:masteryXP", value: 15 }],
        },
      ],
      pillars: [
        {
          id: "melvorF:PillarofSkilling",
          name: "Pillar of Skilling",
          level: 99,
          liveGpCost: 1_000_000,
          liveItemCosts: [],
          modifiers: [{ modifierId: "melvorD:masteryXP", value: 5 }],
        },
      ],
    };
    snap.potionCatalog = [
      {
        actionId: "melvorF:Custom_Speed_Potion",
        name: "Custom Speed Potion",
        targetSkillId: "melvorD:Firemaking",
        levelReq: 10,
        itemCosts: [],
        tiers: [
          { itemId: "melvorF:CSP_I", tier: 0, charges: 10, modifiers: [{ modifierId: "melvorD:masteryXP", value: 2, skillId: "melvorD:Firemaking" }] },
          { itemId: "melvorF:CSP_II", tier: 1, charges: 20, modifiers: [{ modifierId: "melvorD:masteryXP", value: 4, skillId: "melvorD:Firemaking" }] },
          { itemId: "melvorF:CSP_III", tier: 2, charges: 30, modifiers: [{ modifierId: "melvorD:masteryXP", value: 6, skillId: "melvorD:Firemaking" }] },
          { itemId: "melvorF:CSP_IV", tier: 3, charges: 50, modifiers: [{ modifierId: "melvorD:masteryXP", value: 10, skillId: "melvorD:Firemaking" }] },
        ],
      },
    ];
    snap.synergyCatalog = [
      {
        key: "melvorF:FamA|melvorF:FamB",
        familiarAId: "melvorF:FamA",
        familiarBId: "melvorF:FamB",
        tierA: 1,
        tierB: 1,
        levelA: 1,
        levelB: 1,
        skillIds: ["melvorD:Firemaking"],
        modifiers: [{ modifierId: "melvorD:masteryXP", value: 10, skillId: "melvorD:Firemaking" }],
      },
    ];

    const routes = buildRoutedUnlocks(snap, DEFAULT_ESTIMATOR_CONFIG);
    const ids = routes.map((r) => r.id);
    expect(ids).toContain("agility-slot-0-strong-obs");
    // A pillar needs all ten preceding slots, not merely a captured catalog entry.
    expect(ids).not.toContain("agility-pillar-skilling");
    expect(ids).toContain("prep-potion-custom-speed-tier-4");
    expect(ids).toContain("prep-syn-fama-famb");
  });

  it("builds shop, GP synergy, and mutually exclusive potion definitions", () => {
    const snap = makeBaseSnapshot({ gp: 5_000_000 });
    snap.shopCatalog = [
      {
        id: "melvorD:Auto_Eat_Tier_II",
        name: "Auto Eat - Tier II",
        gpCost: 5_000_000,
        scCost: 0,
        itemCosts: [],
        containsItemIds: [],
        modifiers: [{ modifierId: "melvorD:autoEatThreshold", value: 10 }],
      },
      {
        id: "melvorD:Dragon_Axe",
        name: "Dragon Axe",
        gpCost: 2_000_000,
        scCost: 0,
        itemCosts: [],
        containsItemIds: [],
        modifiers: [{ modifierId: "melvorD:skillInterval", value: -25, skillId: "melvorD:Woodcutting" }],
      },
    ];
    // Add high-loot Thieving NPC + Summoning skill so locked Leprechaun+Monkey GP synergy shows up when GP deficit exists.
    snap.skills["melvorD:Thieving"] = {
      ...snap.skills["melvorD:Firemaking"]!,
      id: "melvorD:Thieving",
      name: "Thieving",
      level: 99,
      xp: 13_034_431,
      masteryActions: [
        {
          id: "melvorD:Knight",
          name: "Knight",
          levelReq: 85,
          masteryLevel: 99,
          masteryXp: 13_034_431,
          baseIntervalMs: 3000,
          baseXp: 120,
          perception: 300,
          maxCurrencyGp: 1200,
          expectedLootGp: 1500,
          inputs: [],
          productQty: 1,
        },
      ],
    };
    snap.skills["melvorD:Summoning"] = {
      ...snap.skills["melvorD:Firemaking"]!,
      id: "melvorD:Summoning",
      name: "Summoning",
      level: 60,
      xp: 300_000,
      masteryActions: [],
    };
    // Add two competing potions on Firemaking to test potion:melvorD:Firemaking mutual exclusion in roadmap.
    snap.skills["melvorD:Herblore"] = {
      ...snap.skills["melvorD:Firemaking"]!,
      id: "melvorD:Herblore",
      name: "Herblore",
      level: 99,
      xp: 13_034_431,
      masteryActions: [
        { id: "melvorF:Fm_Pot_A", name: "FM Pot A", levelReq: 1, masteryLevel: 90, masteryXp: 6_000_000, baseIntervalMs: 2000, baseXp: 50, inputs: [], productQty: 1 },
        { id: "melvorF:Fm_Pot_B", name: "FM Pot B", levelReq: 1, masteryLevel: 90, masteryXp: 6_000_000, baseIntervalMs: 2000, baseXp: 50, inputs: [], productQty: 1 },
      ],
    };
    snap.potionCatalog = [
      {
        actionId: "melvorF:Fm_Pot_A",
        name: "FM Pot A",
        targetSkillId: "melvorD:Firemaking",
        levelReq: 1,
        itemCosts: [],
        tiers: [
          { itemId: "melvorF:FPA_IV", tier: 3, charges: 50, modifiers: [{ modifierId: "melvorD:masteryXP", value: 12, skillId: "melvorD:Firemaking" }] },
        ],
      },
      {
        actionId: "melvorF:Fm_Pot_B",
        name: "FM Pot B",
        targetSkillId: "melvorD:Firemaking",
        levelReq: 1,
        itemCosts: [],
        tiers: [
          { itemId: "melvorF:FPB_IV", tier: 3, charges: 50, modifiers: [{ modifierId: "melvorD:masteryXP", value: 10, skillId: "melvorD:Firemaking" }] },
        ],
      },
    ];

    const routes = buildRoutedUnlocks(snap, DEFAULT_ESTIMATOR_CONFIG);
    const axe = routes.find((r) => r.id === "shop-dragon-axe");
    expect(axe?.prerequisites).toContainEqual({ kind: "gp", quantity: 2_000_000 });
    const synergy = routes.find((r) => r.id === "gp-syn-leprechaun-monkey");
    expect(synergy?.prerequisites).toContainEqual({ kind: "mark", familiarId: "melvorF:Monkey", count: 16 });
    const potions = routes.filter((r) => r.id.startsWith("prep-potion-fm-pot-"));
    expect(potions).toHaveLength(2);
    expect(new Set(potions.map((r) => r.conflictGroup))).toEqual(new Set(["potion:melvorD:Firemaking"]));
    for (const potion of potions) {
      expect(potion.recurring?.items[0]).toMatchObject({ firstActionQuantity: 1, quantityPerAction: 1 / 50 });
    }
  });

  it("scores Deedree Bird Nest randomProductChance at 0h and emits verbatim Astrology step tooltips", () => {
    const snap = makeBaseSnapshot();
    snap.items["melvorF:Stardust"] = {
      id: "melvorF:Stardust",
      name: "Stardust",
      discovered: true,
      bankQty: 150,
      equipped: false,
      sellsForGp: 1,
      type: "Misc",
      category: "Astrology",
      sources: [],
    };
    snap.items["melvorF:Golden_Stardust"] = {
      id: "melvorF:Golden_Stardust",
      name: "Golden Stardust",
      discovered: true,
      bankQty: 500,
      equipped: false,
      sellsForGp: 1,
      type: "Misc",
      category: "Astrology",
      sources: [],
    };
    snap.astrologyConstellations = [
      {
        id: "melvorF:Deedree",
        name: "Deedree",
        levelReq: 1,
        masteryLevel: 99,
        skillIds: ["melvorD:Woodcutting", "melvorD:Farming"],
        slots: [
          {
            kind: "standard",
            index: 0,
            bought: 0,
            maxCount: 8,
            unlockMasteryLevel: 1,
            costs: [10, 20, 40, 80, 160, 320, 640, 1280],
            description: "+1% Woodcutting Skill XP and +1% Farming Skill XP",
            effects: [
              { modifierId: "melvorD:skillXP", valuePerRank: 1, skillId: "melvorD:Woodcutting" },
              { modifierId: "melvorD:skillXP", valuePerRank: 1, skillId: "melvorD:Farming" },
            ],
          },
          {
            kind: "unique",
            index: 0,
            bought: 0,
            maxCount: 5,
            unlockMasteryLevel: 1,
            costs: [50, 100, 200, 400, 800],
            description: "+1% chance to gain Bird Nest in Woodcutting",
            effects: [
              {
                modifierId: "melvorD:randomProductChance",
                valuePerRank: 1,
                skillId: "melvorD:Woodcutting",
                itemId: "melvorD:Bird_Nest",
              },
            ],
          },
        ],
      },
    ];

    const { all } = componentScores(snap);
    const banked = all.find((r) => r.id === "astrology-spend-banked");
    expect(banked).toBeDefined();
    const stepsText = (banked?.actionPlan ?? []).join(" | ");
    expect(stepsText).not.toContain("Random Drop");
    expect(stepsText).not.toContain("Bird Nest");
    expect(stepsText).toContain("Woodcutting/Farming Skill XP");
    expect(banked?.actionPlanTooltips?.[0]).toBe("+1% Woodcutting Skill XP and +1% Farming Skill XP");
  });

  it("skips owned melvorF:Chapeau_Noir, re-recommends discarded gear, and applies live item modifiers", () => {
    const snap = makeBaseSnapshot();
    snap.skills["melvorD:Thieving"] = {
      ...snap.skills["melvorD:Woodcutting"]!,
      id: "melvorD:Thieving",
      name: "Thieving",
      level: 80,
      xp: 2_000_000,
      masteryActions: [
        {
          id: "melvorD:Knight",
          name: "Knight",
          levelReq: 70,
          masteryLevel: 10,
          masteryXp: 1200,
          baseIntervalMs: 3000,
          baseXp: 90,
          productQty: 1,
          inputs: [],
          perception: 300,
          maxCurrencyGp: 1000,
          expectedLootGp: 500,
        },
      ],
    };
    snap.monsters["melvorD:Loot_Test_Monster"] = {
      id: "melvorD:Loot_Test_Monster",
      name: "Loot Test Monster",
      combatLevel: 80,
      killCount: 0,
      isBoss: false,
      maxHitpoints: 2000,
      attackType: "melee",
      maxHit: 40,
      attackIntervalMs: 2400,
      evasionMelee: 500,
      evasionRanged: 500,
      evasionMagic: 500,
      accuracy: 500,
      damageReductionPct: 0,
      slayerLevelReq: 0,
      inSlayerArea: false,
      dropItems: [{ itemId: "melvorD:Rare_Drop_A", probability: 0.01, quantity: 1 }],
    };
    snap.items["melvorD:Rare_Drop_A"] = {
      id: "melvorD:Rare_Drop_A",
      name: "Rare Drop A",
      discovered: false,
      bankQty: 0,
      equipped: false,
      sellsForGp: 10,
      type: "Misc",
      category: "Combat",
      sources: [
        {
          kind: "monster",
          sourceId: "melvorD:Loot_Test_Monster",
          sourceName: "Loot Test Monster",
          probability: 0.01,
          quantity: 1,
        },
      ],
    };
    snap.items["melvorF:Chapeau_Noir"] = {
      id: "melvorF:Chapeau_Noir",
      name: "Chapeau Noir",
      discovered: true,
      bankQty: 4,
      equipped: false,
      sellsForGp: 1000,
      type: "Helmet",
      category: "Thieving",
      sources: [
        { kind: "skill", sourceId: "melvorD:Thieving", sourceName: "Thieving: General rare", probability: 1 / 5000, quantity: 1 },
      ],
      modifiers: [
        { modifierId: "melvorD:combatLootDoublingChance", value: 10 },
        { modifierId: "melvorD:skillItemDoublingChance", value: 10, skillId: "melvorD:Thieving" },
      ],
    };

    // 1. Owned in bank (4 copies) -> must NOT be recommended.
    const ownedIds = componentScores(snap).all.map((r) => r.id);
    expect(ownedIds).not.toContain("chapeau-noir");

    // 2. Discovered previously but discarded (bankQty: 0, equipped: false) -> re-recommended if it saves net time!
    // Use Woodcutting Skillcape (discovered: true, bankQty: 0, equipped: false) on an unmaxed Woodcutting queue.
    snap.skills["melvorD:Woodcutting"]!.level = 99;
    snap.skills["melvorD:Woodcutting"]!.xp = 13_500_000;
    snap.items["melvorD:Woodcutting_Skillcape"] = {
      id: "melvorD:Woodcutting_Skillcape",
      name: "Woodcutting Skillcape",
      discovered: true,
      bankQty: 0,
      equipped: false,
      sellsForGp: 1000,
      type: "Cape",
      category: "Skillcape",
      sources: [],
      modifiers: [{ modifierId: "melvorD:skillInterval", value: -15, skillId: "melvorD:Woodcutting" }],
    };
    snap.gp = 5_000_000;
    const discardedCape = buildRoutedUnlocks(snap, DEFAULT_ESTIMATOR_CONFIG).find((r) => r.id === "woodcutting-99-cape");
    expect(discardedCape?.prerequisites).toContainEqual({ kind: "gp", quantity: 1_000_000 });
    const capeMods = emptySimModifiers();
    discardedCape!.applyModifiers(capeMods);
    expect(capeMods.skillIntervalBonusPct["melvorD:Woodcutting"]).toBe(-15);

    // 3. Unowned Chapeau Noir uses real live modifiers (combat loot + Thieving doubling), NOT global doubling.
    snap.items["melvorF:Chapeau_Noir"]!.bankQty = 0;
    snap.items["melvorF:Chapeau_Noir"]!.discovered = false;
    snap.items["melvorD:Woodcutting_Skillcape"]!.bankQty = 1;
    snap.gp = 500_000_000;
    // With only Firemaking + Woodcutting left (no GP deficit, no Thieving, no combat drops), Chapeau Noir must not save time via fake global doubling.
    delete snap.monsters["melvorD:Loot_Test_Monster"];
    delete snap.items["melvorD:Rare_Drop_A"];
    snap.skills["melvorD:Thieving"]!.level = 99;
    snap.skills["melvorD:Thieving"]!.xp = 13_500_000;
    snap.skills["melvorD:Thieving"]!.masteryActions[0]!.masteryLevel = 99;
    snap.skills["melvorD:Thieving"]!.masteryActions[0]!.masteryXp = 13_500_000;
    const noGlobalIds = componentScores(snap).all.map((r) => r.id);
    expect(noGlobalIds).not.toContain("chapeau-noir");
  });

  it("uses live god-shop modifiers and Township skillcape effects, with fallback for unmodelled effects", () => {
    const snap = makeBaseSnapshot();
    snap.skills["melvorD:Township"] = {
      ...snap.skills["melvorD:Woodcutting"]!,
      id: "melvorD:Township",
      name: "Township",
      level: 99,
      virtualLevel: 99,
      xp: xpForLevel(99),
      masteryActions: [],
    };
    snap.items["melvorF:Township_Skillcape"] = {
      id: "melvorF:Township_Skillcape",
      name: "Township Skillcape",
      discovered: true,
      bankQty: 0,
      equipped: false,
      sellsForGp: 0,
      type: "Cape",
      category: "Skillcape",
      sources: [],
      modifiers: [{ modifierId: "melvorD:townshipBuildingCost", value: -23 }],
    };
    // A completed dungeon needs no speculative first-clear safety estimate.
    snap.dungeons["melvorF:Air_God_Dungeon"]!.completions = 1;
    snap.shopCatalog = [
      {
        id: "melvorF:Perpetual_Haste",
        name: "Perpetual Haste",
        gpCost: 50_000_000,
        scCost: 0,
        itemCosts: [],
        containsItemIds: [],
        modifiers: [{ modifierId: "melvorD:skillInterval", value: -23, skillId: "melvorD:Crafting" }],
      },
    ];

    const observed: SimModifiers[] = [];
    const makeContext = (): UnlockPlannerContext => ({
      snapshot: snap,
      config: DEFAULT_ESTIMATOR_CONFIG,
      baselineTotalExpectedHours: 100,
      baselineSkillActiveTotalHours: 0,
      baselineSkillHoursBySkill: {},
      baselineCombatSkillHours: 0,
      baselineMonstersHours: 0,
      baselineMasteryPlans: new Map(),
      baselineMasteryResidualBySkill: {},
      unitHours: new Map(),
      longAlloc: { mode: "longTerm", bank: new Map(), reserved: new Map(), surplus: new Map() },
      gpPerHour: 1_000_000,
      evaluatePatched: (mods) => {
        observed.push(mods);
        return 0;
      },
      estimateSkillHours: () => 1,
      estimateDungeonHours: () => 1,
      estimateMonsterSeconds: () => ({ seconds: 1, isGatekeeperBlocked: false }),
    });

    computeUnlockRecommendations(makeContext());
    expect(observed.some((mods) => mods.skillIntervalBonusPct["melvorD:Crafting"] === -23)).toBe(true);
    expect(observed.some((mods) => mods.townshipBuildingCostPct === -23)).toBe(true);

    // An entirely unmodelled live item modifier still uses the documented Township cost fallback.
    observed.length = 0;
    snap.items["melvorF:Township_Skillcape"]!.modifiers = [{ modifierId: "melvorD:unmodelledModifier", value: 100 }];
    computeUnlockRecommendations(makeContext());
    expect(observed.some((mods) => mods.townshipBuildingCostPct === -15)).toBe(true);
  });
});

describe("markGapHoursFor", () => {
  // Hours per action at the 2000 ms interval these fixtures use.
  const U = 2000 / 3_600_000;

  function makeMarkCtx(opts: {
    markCount: number;
    isCombat: boolean;
    intervalMs: number;
    residual?: number;
  }): UnlockPlannerContext {
    const srcSkillId = "melvorD:MarkSource";
    return {
      snapshot: {
        summoningMarkCounts: { "melvorD:Pig": opts.markCount },
        summoningMarks: [
          {
            id: "melvorD:Pig",
            tier: 1,
            count: opts.markCount,
            skillIds: [srcSkillId],
            levelReq: 1,
            tabletDiscovered: false,
          },
        ],
        skills: {
          [srcSkillId]: {
            id: srcSkillId,
            isCombat: opts.isCombat,
            masteryActions: [
              { id: `${srcSkillId}_act`, currentIntervalMs: opts.intervalMs, baseIntervalMs: opts.intervalMs },
            ],
          },
        },
      },
      baselineSkillHoursBySkill: {},
      baselineMasteryResidualBySkill: { [srcSkillId]: opts.residual ?? 0 },
    } as unknown as UnlockPlannerContext;
  }

  it("sums per-mark expectations with 1/(tier+1)^2 tier decay", () => {
    // Non-combat source, no marks held, tablet unequipped → equippedMod 1. At a 2000 ms interval,
    // markDiscoveryChancePct = (1 * 2000) / (2000 * (k+1)^2) = 1/(k+1)^2 percent, so the discovery
    // fraction is 1/(100*(k+1)^2) and the expected action count is 100*(k+1)^2: mark 0 → 100,
    // mark 1 → 400, mark 2 → 900 actions.
    const ctx = makeMarkCtx({ markCount: 0, isCombat: false, intervalMs: 2000 });
    const h1 = markGapHoursFor(ctx, "melvorD:Pig", 0, 1);
    const h2 = markGapHoursFor(ctx, "melvorD:Pig", 0, 2);
    const h3 = markGapHoursFor(ctx, "melvorD:Pig", 0, 3);
    expect(h1).toBeCloseTo(100 * U, 9);
    expect(h2).toBeCloseTo((100 + 400) * U, 9);
    expect(h3).toBeCloseTo((100 + 400 + 900) * U, 9);
    // Each undiscovered mark is priced at its own tier, so the marginal cost grows as (k+1)^2:
    // mark 1 costs 4× mark 0 and mark 2 costs 9× mark 0 — not one averaged mark.
    expect(h2 - h1).toBeCloseTo(4 * h1, 9);
    expect(h3 - h2).toBeCloseTo(9 * h1, 9);
    // Zero shortfall: an empty range, or a requirement already met by owned marks, costs nothing.
    expect(markGapHoursFor(ctx, "melvorD:Pig", 1, 1)).toBe(0);
    const ownedCtx = makeMarkCtx({ markCount: 2, isCombat: false, intervalMs: 2000 });
    expect(markGapHoursFor(ownedCtx, "melvorD:Pig", 0, 2)).toBe(0);
  });

  it("branches the equipped-tablet multiplier (2.5 mastery vs 2 combat) and the unequipped baseline", () => {
    // One mark at tier index 1: chancePct = (mod * 2000) / (2000 * 4) = mod/4 percent.
    const ncEquipped = markGapHoursFor(
      makeMarkCtx({ markCount: 1, isCombat: false, intervalMs: 2000 }),
      "melvorD:Pig",
      1,
      2
    );
    const cEquipped = markGapHoursFor(
      makeMarkCtx({ markCount: 1, isCombat: true, intervalMs: 2000 }),
      "melvorD:Pig",
      1,
      2
    );
    const ncUnequipped = markGapHoursFor(
      makeMarkCtx({ markCount: 0, isCombat: false, intervalMs: 2000 }),
      "melvorD:Pig",
      1,
      2
    );
    // mod 2.5 → p 0.00625 → 160 actions; mod 2 → p 0.005 → 200; mod 1 → p 0.0025 → 400.
    expect(ncEquipped).toBeCloseTo(160 * U, 9);
    expect(cEquipped).toBeCloseTo(200 * U, 9);
    expect(ncUnequipped).toBeCloseTo(400 * U, 9);
    expect(cEquipped / ncEquipped).toBeCloseTo(1.25, 9); // combat (2) is weaker than mastery (2.5)
    expect(ncUnequipped / ncEquipped).toBeCloseTo(2.5, 9); // the equipped-tablet multiplier itself
  });

  it("credits 20% of the gap when the source skill already has more remaining hours", () => {
    const raw = 100 * U;
    const noOverlap = markGapHoursFor(
      makeMarkCtx({ markCount: 0, isCombat: false, intervalMs: 2000 }),
      "melvorD:Pig",
      0,
      1
    );
    const withOverlap = markGapHoursFor(
      makeMarkCtx({ markCount: 0, isCombat: false, intervalMs: 2000, residual: raw * 2 }),
      "melvorD:Pig",
      0,
      1
    );
    expect(noOverlap).toBeCloseTo(raw, 9);
    // Source-skill residual (2×raw) exceeds the raw mark gap (raw), so only 20% is charged.
    expect(withOverlap).toBeCloseTo(raw * 0.2, 9);
  });

  it("clamps the discovery probability to a 1e-5 floor at high tiers", () => {
    // Tier index 31 (the 32nd mark), unequipped: chancePct = 1/32^2 ≈ 0.000977 percent →
    // fraction ≈ 9.77e-6, below the 1e-5 floor, so the floor applies (100,000 actions).
    const ctx = makeMarkCtx({ markCount: 0, isCombat: false, intervalMs: 2000 });
    expect(markGapHoursFor(ctx, "melvorD:Pig", 31, 32)).toBeCloseTo(100_000 * U, 9);
  });
});

describe("routed unlock definitions", () => {
  it("builds structured unlock metadata without completion evaluation or baseline hours", () => {
    const snap = makeBaseSnapshot();
    snap.dungeons["melvorF:Air_God_Dungeon"]!.isGatekeeper = false;
    snap.dungeons["melvorF:Air_God_Dungeon"]!.completions = 1;
    snap.dungeons["melvorD:Volcanic_Cave"] = {
      id: "melvorD:Volcanic_Cave", name: "Volcanic Cave", completions: 0,
      monsterIds: ["melvorD:Golbin"], isGatekeeper: false,
    };
    const job = createRoutedUnlockJob(snap, DEFAULT_ESTIMATOR_CONFIG);
    expect(job.stepBatch(0)).toBe(false);
    const routed = job.finalize();
    expect(routed.length).toBeGreaterThan(0);
    expect(buildRoutedUnlocks(snap, DEFAULT_ESTIMATOR_CONFIG).map((entry) => entry.id)).toEqual(
      routed.map((entry) => entry.id),
    );

    const cape = routed.find((entry) => entry.id === "woodcutting-99-cape");
    expect(cape).toBeDefined();
    expect(cape!.setup).toEqual(["Woodcutting Skillcape"]);
    expect(cape!.conflictGroup).toBe("woodcutting-99-cape");
    expect(cape!.prerequisites).toContainEqual({
      kind: "level",
      skillId: "melvorD:Woodcutting",
      level: 99,
    });
    expect(cape!.prerequisites).toContainEqual({ kind: "gp", quantity: 1_000_000 });
    expect(cape!.effects).toContainEqual({
      kind: "ownedItem",
      itemId: "melvorD:Woodcutting_Skillcape",
    });
    const capeMods = emptySimModifiers();
    cape!.applyModifiers(capeMods);
    expect(capeMods.skillIntervalBonusPct["melvorD:Woodcutting"]).toBe(-15);

    const clue = routed.find((entry) => entry.id === "clue-chasers-insignia");
    expect(clue).toBeDefined();
    expect(clue!.prerequisites.filter((requirement) => requirement.kind === "item")).toHaveLength(6);
    expect(clue!.prerequisites.every((requirement) => requirement.kind !== "item" || requirement.consume === false)).toBe(true);

    const dungeonUpgrade = routed.find((entry) => entry.id === "god-perpetual-haste");
    expect(dungeonUpgrade).toBeDefined();
    expect(dungeonUpgrade!.prerequisites).toContainEqual({
      kind: "clear",
      dungeonId: "melvorD:Volcanic_Cave",
      count: 1,
    });
    expect(dungeonUpgrade!.prerequisites).toContainEqual({
      kind: "clear",
      dungeonId: "melvorF:Air_God_Dungeon",
      count: 1,
    });
    expect(dungeonUpgrade!.prerequisites).toContainEqual({ kind: "gp", quantity: 50_000_000 });
  });

  it("emits evaluator-free per-slot Agility swaps with slot conflict groups", () => {
    const snap = makeBaseSnapshot();
    snap.skills["melvorD:Agility"] = {
      ...snap.skills["melvorD:Woodcutting"]!,
      id: "melvorD:Agility",
      name: "Agility",
      level: 30,
      virtualLevel: 30,
      masteryActions: [],
    };
    snap.agilityBuiltObstacleIds = ["melvorF:CargoNet"];
    snap.agilityCatalog = {
      obstacles: [
        {
          id: "melvorF:CargoNet",
          name: "Cargo Net",
          category: 0,
          level: 1,
          baseIntervalMs: 5000,
          baseXp: 10,
          gpReward: 0,
          liveGpCost: 0,
          liveItemCosts: [],
          modifiers: [{ modifierId: "melvorD:skillXP", value: 5, skillId: "melvorD:Woodcutting" }],
        },
        {
          id: "melvorF:RopeJump",
          name: "Rope Jump",
          category: 0,
          level: 10,
          baseIntervalMs: 5000,
          baseXp: 12,
          gpReward: 0,
          liveGpCost: 1000,
          liveItemCosts: [{ itemId: "melvorD:Oak_Logs", quantity: 250 }],
          modifiers: [{ modifierId: "melvorD:skillInterval", value: -4, skillId: "melvorD:Firemaking" }],
        },
        {
          id: "melvorF:MonkeyBars",
          name: "Monkey Bars",
          category: 1,
          level: 10,
          baseIntervalMs: 5000,
          baseXp: 15,
          gpReward: 0,
          liveGpCost: 0,
          liveItemCosts: [],
          modifiers: [{ modifierId: "melvorD:skillXP", value: 3, skillId: "melvorD:Woodcutting" }],
        },
      ],
      pillars: [],
    };

    const routed = buildRoutedUnlocks(snap, DEFAULT_ESTIMATOR_CONFIG);
    const swap = routed.find((entry) => entry.id === "agility-slot-0-rope-jump");
    expect(swap).toBeDefined();
    expect(swap!.conflictGroup).toBe("agility-slot:0");
    expect(swap!.effects).toContainEqual({
      kind: "agilityObstacle",
      obstacleId: "melvorF:RopeJump",
      category: 0,
      replacesId: "melvorF:CargoNet",
    });
    expect(swap!.prerequisites).toContainEqual({
      kind: "level",
      skillId: "melvorD:Agility",
      level: 10,
    });
    expect(swap!.prerequisites).toContainEqual({ kind: "gp", quantity: 1000 });
    expect(swap!.prerequisites).toContainEqual({
      kind: "item",
      itemId: "melvorD:Oak_Logs",
      quantity: 250,
      consume: true,
    });
    expect(routed.some((entry) => entry.id === "agility-slot-0-cargo-net")).toBe(false);
    const slotOne = routed.find((entry) => entry.id === "agility-slot-1-monkey-bars");
    expect(slotOne?.conflictGroup).toBe("agility-slot:1");

    // A later built obstacle with a missing first slot cannot supply effects.
    snap.agilityBuiltObstacleIds = ["melvorF:MonkeyBars"];
    const gapped = buildRoutedUnlocks(snap, DEFAULT_ESTIMATOR_CONFIG);
    expect(gapped.some((entry) => entry.id.startsWith("agility-slot-"))).toBe(false);
  });

  it("models mastery-gated potion tiers and Summoning mark synergies as structured prerequisites", () => {
    const snap = makeBaseSnapshot();
    snap.skills["melvorD:Herblore"] = {
      ...snap.skills["melvorD:Woodcutting"]!,
      id: "melvorD:Herblore",
      name: "Herblore",
      level: 50,
      virtualLevel: 50,
      masteryActions: [
        {
          id: "melvorF:Crafting_Potion",
          name: "Crafting Potion",
          levelReq: 50,
          masteryLevel: 60,
          masteryXp: 200_000,
          baseIntervalMs: 2000,
          baseXp: 0,
          productId: "melvorF:Crafting_Potion_I",
          productQty: 1,
          inputs: [{ itemId: "melvorD:Herb", quantity: 1 }],
        },
      ],
    };
    snap.skills["melvorD:Summoning"] = {
      ...snap.skills["melvorD:Woodcutting"]!,
      id: "melvorD:Summoning",
      name: "Summoning",
      level: 60,
      virtualLevel: 60,
      masteryActions: [],
    };
    snap.potionCatalog = [
      {
        actionId: "melvorF:Crafting_Potion",
        name: "Crafting Potion",
        targetSkillId: "melvorD:Crafting",
        levelReq: 50,
        itemCosts: [],
        tiers: [
          {
            itemId: "melvorF:Crafting_Potion_I",
            tier: 1,
            charges: 10,
            modifiers: [{ modifierId: "melvorD:skillItemDoublingChance", value: 5, skillId: "melvorD:Crafting" }],
          },
          {
            itemId: "melvorF:Crafting_Potion_II",
            tier: 2,
            charges: 10,
            modifiers: [{ modifierId: "melvorD:skillItemDoublingChance", value: 10, skillId: "melvorD:Crafting" }],
          },
        ],
      },
    ];
    snap.synergyCatalog = [
      {
        key: "melvorF:Devil|melvorF:Pig",
        familiarAId: "melvorF:Pig",
        familiarBId: "melvorF:Devil",
        tierA: 2,
        tierB: 3,
        levelA: 25,
        levelB: 90,
        skillIds: ["melvorD:Cooking"],
        modifiers: [{ modifierId: "melvorD:masteryXP", value: 8, skillId: "melvorD:Cooking" }],
      },
    ];

    const routed = buildRoutedUnlocks(snap, DEFAULT_ESTIMATOR_CONFIG);
    const potion = routed.find((entry) => entry.id === "prep-potion-crafting-tier-2");
    expect(potion).toBeDefined();
    expect(potion!.skillIds).toEqual(["melvorD:Crafting"]);
    expect(potion!.prerequisites).toContainEqual({
      kind: "level",
      skillId: "melvorD:Herblore",
      level: 50,
    });
    expect(potion!.prerequisites).toContainEqual({
      kind: "mastery",
      skillId: "melvorD:Herblore",
      actionId: "melvorF:Crafting_Potion",
      level: 20,
    });
    expect(potion!.recurring?.items[0]).toMatchObject({
      itemId: "melvorF:Crafting_Potion_II",
      firstActionQuantity: 1,
    });
    const potionMods = emptySimModifiers();
    potion!.applyModifiers(potionMods);
    expect(potionMods.skillDoublingBonusPct["melvorD:Crafting"]).toBe(10);

    const synergy = routed.find((entry) => entry.id === "prep-syn-pig-devil");
    expect(synergy).toBeDefined();
    expect(synergy!.skillIds).toEqual(["melvorD:Cooking"]);
    expect(synergy!.prerequisites).toContainEqual({
      kind: "level",
      skillId: "melvorD:Summoning",
      level: 90,
    });
    expect(synergy!.prerequisites).toContainEqual(
      expect.objectContaining({ kind: "mark", familiarId: "melvorF:Pig" }),
    );
    expect(synergy!.prerequisites).toContainEqual(
      expect.objectContaining({ kind: "mark", familiarId: "melvorF:Devil" }),
    );
    expect(synergy!.recurring?.items).toEqual([
      { itemId: "melvorF:Pig", quantityPerAction: 2, firstActionQuantity: 2 },
      { itemId: "melvorF:Devil", quantityPerAction: 1, firstActionQuantity: 1 },
    ]);
    const synergyMods = emptySimModifiers();
    synergy!.applyModifiers(synergyMods);
    expect(synergyMods.skillMasteryBonusPct["melvorD:Cooking"]).toBe(8);
  });
});
