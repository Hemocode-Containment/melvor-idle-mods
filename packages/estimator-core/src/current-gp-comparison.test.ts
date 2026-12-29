import { describe, expect, it } from "vitest";
import { currentGpActivities } from "./current-gp-activities.ts";
import { createGpComparisonJob, type CurrentGpResult } from "./current-gp-comparison.ts";
import { indexCurrentMethods, type CurrentMethods } from "./current-methods.ts";
import type { CurrentMethod, CurrentSupplyPlan } from "./current-method-model.ts";
import {
  DEFAULT_ESTIMATOR_CONFIG,
  type BaseItemSnapshot,
  type CompletionSnapshot,
  type MasteryActionSnapshot,
  type SkillSnapshot,
} from "./types.ts";

/** Runs one GP comparison to completion synchronously. */
function compareGp(
  snapshot: CompletionSnapshot,
  methods: CurrentMethods,
  config = DEFAULT_ESTIMATOR_CONFIG
): CurrentGpResult {
  const job = createGpComparisonJob(snapshot, methods, config);
  job.stepBatch(Infinity);
  return job.finalize();
}

const THIEVING = "melvorD:Thieving";
const FISHING = "melvorD:Fishing";
const SUMMONING = "melvorD:Summoning";

/** Minimal unlocked skill fixture for comparison tests. */
function makeSkill(
  id: string,
  name: string,
  level = 99,
  overrides: Partial<SkillSnapshot> = {}
): SkillSnapshot {
  return {
    id,
    name,
    level,
    virtualLevel: level,
    xp: 0,
    unlocked: true,
    isCombat: false,
    hasMastery: true,
    masteryPoolXp: 0,
    baseMasteryPoolCap: 4_500_000,
    effectiveMasteryPoolCap: 4_500_000,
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
    realmUnlockedMasteryActions: 9,
    realmCurrentMasteryLevels: 200,
    masteryTokenChancePct: 0.05,
    ...overrides,
  };
}

/** Minimal mastery action defaults for generated GP activity fixtures. */
function makeAction(
  overrides: Partial<MasteryActionSnapshot> &
    Pick<MasteryActionSnapshot, "id" | "name" | "levelReq">
): MasteryActionSnapshot {
  return {
    masteryLevel: 1,
    masteryXp: 0,
    baseIntervalMs: 3000,
    baseXp: 100,
    productQty: 1,
    inputs: [],
    ...overrides,
  };
}

/** Minimal item fixture with optional unlimited shop purchase price. */
function makeItem(
  id: string,
  options: { sellsForGp?: number; bankQty?: number; gpCost?: number } = {}
): BaseItemSnapshot {
  return {
    id,
    name: id,
    discovered: true,
    bankQty: options.bankQty ?? 0,
    equipped: false,
    sellsForGp: options.sellsForGp ?? 0,
    type: "Misc",
    category: "Misc",
    sources:
      options.gpCost === undefined
        ? []
        : [
            {
              kind: "shop",
              sourceId: "melvorD:Shop",
              sourceName: "Test Shop",
              probability: 1,
              quantity: 1,
              gpCost: options.gpCost,
            },
          ],
  };
}

/** Completion snapshot stub carrying only fields read by method generation. */
function makeSnapshot(
  skills: Record<string, SkillSnapshot>,
  items: Record<string, BaseItemSnapshot> = {},
  overrides: Partial<CompletionSnapshot> = {}
): CompletionSnapshot {
  return {
    gp: 0,
    slayerCoins: 0,
    skills,
    items,
    monsters: {},
    dungeons: {},
    pets: {},
    shopPurchasedIds: [],
    agilityBuiltObstacleIds: [],
    astrologyPurchasedLevels: {},
    summoningMarkCounts: {},
    townshipTasksCompleted: 0,
    townshipBuildingCount: 0,
    farmingPlotCount: 0,
    combat: {
      maxHitpoints: 1000,
      autoEatThresholdPct: 40,
      autoEatEfficiencyPct: 100,
      damageReductionPct: 40,
    },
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
      thievingStunAvoidancePct: 0,
      thievingAreaUniquePct: 0,
      flatMiningNodeHp: 0,
      noMiningNodeDamagePct: 0,
      noMiningNodeDamageOrePct: 0,
      noMiningNodeDamageEssencePct: 0,
      miningNodeRespawnIntervalPct: 0,
      summoningChargePreservationPct: 0,
    },
    ...overrides,
  } as unknown as CompletionSnapshot;
}

/** Direct or supplied activity fixture used to exercise ranking without UI state. */
function makeMethod(id: string, overrides: Partial<CurrentMethod> = {}): CurrentMethod {
  return {
    id,
    name: id,
    setup: [],
    leadSkillIds: [],
    hours: 1,
    lane: "active",
    xp: {},
    outputs: {},
    inputs: {},
    gp: 0,
    gpCost: 0,
    idleSafe: true,
    ...overrides,
  };
}

/** Tablet crafting activities that consume purchased Summoning shards. */
function tabletMethod(familiar: string, productId: string): CurrentMethod {
  return makeMethod(`summon:${familiar}`, {
    name: `Summoning: ${familiar}`,
    setup: [`${familiar} tablet batch`],
    leadSkillIds: [SUMMONING],
    hours: 5 / 3_600_000,
    xp: { [SUMMONING]: 10 },
    outputs: { [productId]: 25 },
    inputs: { "melvorF:Summoning_Shard": 20 },
  });
}

/** Fisherman fixture with a real synergy, purchased tablet inputs, and direct alternatives. */
function fishermanFixture(bankShards = 0) {
  const snapshot = makeSnapshot(
    {
      [THIEVING]: makeSkill(THIEVING, "Thieving", 99, {
        masteryActions: [
          makeAction({
            id: "melvorD:Fisherman",
            name: "Fisherman",
            levelReq: 85,
            perception: 300,
            maxCurrencyGp: 10_000,
            expectedLootGp: 200,
          }),
        ],
      }),
      [SUMMONING]: makeSkill(SUMMONING, "Summoning", 90, {
        masteryActions: [
          makeAction({
            id: "melvorF:Leprechaun",
            name: "Leprechaun",
            levelReq: 80,
            productId: "melvorF:Summoning_Familiar_Leprechaun",
            productQty: 25,
            baseIntervalMs: 5000,
          }),
          makeAction({
            id: "melvorF:Monkey",
            name: "Monkey",
            levelReq: 40,
            productId: "melvorF:Summoning_Familiar_Monkey",
            productQty: 25,
            baseIntervalMs: 5000,
          }),
        ],
      }),
      "melvorD:Cooking": makeSkill("melvorD:Cooking", "Cooking", 99, {
        masteryActions: [
          makeAction({
            id: "melvorD:Shrimp",
            name: "Shrimp",
            levelReq: 1,
            productId: "melvorD:Shrimp",
            healsFor: 100,
          }),
        ],
      }),
      [FISHING]: makeSkill(FISHING, "Fishing"),
      "melvorD:Woodcutting": makeSkill("melvorD:Woodcutting", "Woodcutting"),
      "melvorD:Firemaking": makeSkill("melvorD:Firemaking", "Firemaking"),
      "melvorD:Township": makeSkill("melvorD:Township", "Township"),
      "melvorD:Mining": makeSkill("melvorD:Mining", "Mining", 40, { unlocked: false }),
      "melvorD:Agility": makeSkill("melvorD:Agility", "Agility"),
      "melvorAoD:Cartography": makeSkill("melvorAoD:Cartography", "Cartography"),
    },
    {
      "melvorF:Summoning_Shard": makeItem("melvorF:Summoning_Shard", { bankQty: bankShards, gpCost: 200 }),
      "melvorD:Shrimp": makeItem("melvorD:Shrimp"),
      "melvorD:Banked_Sword": makeItem("melvorD:Banked_Sword", { bankQty: 100, sellsForGp: 1000 }),
    },
    { unlockedSummoningSynergies: ["melvorF:Leprechaun|melvorF:Monkey"] }
  );
  const candidates: CurrentMethod[] = [
    ...currentGpActivities(snapshot, DEFAULT_ESTIMATOR_CONFIG),
    tabletMethod("Leprechaun", "melvorF:Summoning_Familiar_Leprechaun"),
    tabletMethod("Monkey", "melvorF:Summoning_Familiar_Monkey"),
    makeMethod("supply:cooking", {
      name: "Cooking: Shrimp",
      leadSkillIds: ["melvorD:Cooking"],
      hours: 1 / 3600,
      xp: { "melvorD:Cooking": 1 },
      outputs: { "melvorD:Shrimp": 1 },
    }),
    makeMethod("direct:fishing", {
      name: "Fishing: Direct",
      setup: ["Sell a fish directly"],
      leadSkillIds: [FISHING],
      gp: 120_000,
    }),
    makeMethod("direct:sword", {
      name: "Woodcutting: Banked Sword",
      leadSkillIds: ["melvorD:Woodcutting"],
      outputs: { "melvorD:Banked_Sword": 1 },
    }),
    makeMethod("passive:township", {
      name: "Township: Hourly passive tick",
      setup: ["Collect taxes"],
      leadSkillIds: ["melvorD:Township"],
      lane: "passive",
      xp: { "melvorD:Township": 10 },
      gp: 12_000,
      activityHours: 0.0005,
    }),
    makeMethod("missing:firemaking", {
      name: "Firemaking: Unsupplied Burn",
      leadSkillIds: ["melvorD:Firemaking"],
      inputs: { "melvorD:Missing_Logs": 1 },
      gp: 100_000,
    }),
  ];
  return { snapshot, methods: indexCurrentMethods(snapshot, candidates) };
}

/** Empty, safe supply plan with explicit totals for deterministic comparator tests. */
function supplyPlan(steps: CurrentMethod[], activeHours: number, gp: number): CurrentSupplyPlan {
  return {
    steps: steps.map((method) => ({ method, batches: 1 })),
    activeHours,
    passiveHours: 0,
    batchHours: activeHours,
    gp,
    gpCost: 0,
    startingGp: 0,
    stock: {},
    xp: {},
    idleSafe: true,
  };
}

/** CurrentMethods stub returning preselected nondominated plans unchanged. */
function fixedPlanMethods(
  candidates: CurrentMethod[],
  plans: Record<string, CurrentSupplyPlan[]>
): CurrentMethods {
  return {
    candidates,
    forSkill: () => [],
    producing: () => [],
    saleValue: () => 0,
    /** Yield once, then return the exact frontier supplied by the test. */
    *solve(method) {
      yield;
      return plans[method.id] ?? [];
    },
  };
}

describe("Step 2 GP comparison", () => {
  it("reports searched method counts when stopped early", () => {
    const { snapshot, methods } = fishermanFixture();
    expect(methods.candidates.length).toBeGreaterThan(0);
    const cut = createGpComparisonJob(snapshot, methods, DEFAULT_ESTIMATOR_CONFIG);
    expect(cut.stepBatch(0)).toBe(false);
    expect(cut.finalize().comparison.searchStopped).toEqual({
      evaluatedMethods: 0,
      totalMethods: methods.candidates.length,
    });
    expect(compareGp(snapshot, methods).comparison.searchStopped).toBeUndefined();
  });

  it("Step 2 ranks Fisherman+Monkey with purchased tablets, support skills, direct picks and finite stock", () => {
    const { snapshot, methods } = fishermanFixture(0);
    const result = compareGp(snapshot, methods);

    const route = result.active!;
    expect(route).toBeDefined();
    expect(route.method.id).toContain("leprechaun-monkey");
    expect(route.method.name).toContain("Fisherman");
    expect(route.pick.gpPerHour).toBeGreaterThan(120_000);
    expect(route.supply.gpCost).toBeCloseTo(480, 9);
    expect(route.supply.steps.some(({ method }) => method.id === "summon:Leprechaun")).toBe(true);
    expect(route.supply.steps.some(({ method }) => method.id === "summon:Monkey")).toBe(true);
    const shopSteps = route.supply.steps.filter(
      ({ method }) => method.id === "shop:melvorD:Shop"
    );
    expect(shopSteps.length).toBeGreaterThan(0);
    expect(shopSteps.every(({ method }) => method.hours === 0)).toBe(true);
    expect(
      route.supply.steps.reduce(
        (hours, { method, batches }) => hours + method.hours * batches,
        0
      )
    ).toBeCloseTo(route.supply.activeHours, 9);
    expect(route.pick.gpPerHour).toBeCloseTo(
      (route.supply.gp + methods.saleValue(route.supply.stock) - route.supply.gpCost) /
        route.supply.activeHours,
      9
    );
    expect(route.pick.leadSkillIds).toEqual([THIEVING]);
    expect([...route.pick.skillIds].sort()).toEqual([
      "melvorD:Cooking",
      SUMMONING,
      THIEVING,
    ]);
    expect(route.pick.setup).toContain("Resupply: Summoning: Leprechaun");
    expect(route.pick.setup).toContain("Resupply: Summoning: Monkey");

    const thievingRow = result.comparison.rows.find((row) => row.skillId === THIEVING)!;
    expect(thievingRow.best).toEqual(route.pick);
    expect(thievingRow.direct).toEqual(route.pick);
    const summoningRow = result.comparison.rows.find((row) => row.skillId === SUMMONING)!;
    expect(summoningRow.best).toEqual(route.pick);
    expect(summoningRow.direct).toBeUndefined();
    const fishingRow = result.comparison.rows.find((row) => row.skillId === FISHING)!;
    expect(fishingRow.best?.name).toBe("Fishing: Direct");
    expect(fishingRow.direct).toEqual(fishingRow.best);
    expect(fishingRow.best?.skillIds).toEqual([FISHING]);
    const woodcuttingRow = result.comparison.rows.find(
      (row) => row.skillId === "melvorD:Woodcutting"
    )!;
    expect(woodcuttingRow.best?.gpPerHour).toBeCloseTo(1000, 9);

    const stocked = fishermanFixture(1000);
    const stockedResult = compareGp(stocked.snapshot, stocked.methods);
    expect(stocked.snapshot.items["melvorF:Summoning_Shard"]?.bankQty).toBe(1000);
    expect(stockedResult.comparison).toEqual(result.comparison);
    expect(stockedResult.active?.supply.gpCost).toBeCloseTo(480, 9);
  });

  it("Step 2 separates passive, missing, locked, empty and support rows across base skills", () => {
    const { snapshot, methods } = fishermanFixture();
    const result = compareGp(snapshot, methods);
    const { comparison } = result;
    const rows = comparison.rows;

    expect(rows).toHaveLength(24);
    expect(new Set(rows.map((row) => row.skillId)).size).toBe(24);
    expect(rows.some((row) => row.skillId === "melvorAoD:Cartography")).toBe(false);

    expect(comparison.passive?.name).toBe("Township: Hourly passive tick");
    expect(comparison.passive?.gpPerHour).toBeCloseTo(12_000, 9);
    expect(result.passive?.method.id).toBe("passive:township");
    const townshipRow = rows.find((row) => row.skillId === "melvorD:Township")!;
    expect(townshipRow.lane).toBe("passive");
    expect(townshipRow.best?.name).toBe("Township: Hourly passive tick");

    const firemakingRow = rows.find((row) => row.skillId === "melvorD:Firemaking")!;
    expect(firemakingRow.best).toBeUndefined();
    expect(firemakingRow.reason).toBe("Missing supply data");
    const miningRow = rows.find((row) => row.skillId === "melvorD:Mining")!;
    expect(miningRow.reason).toBe("Locked");
    const agilityRow = rows.find((row) => row.skillId === "melvorD:Agility")!;
    expect(agilityRow.reason).toBe("No profitable method");
    expect(rows.find((row) => row.skillId === "melvorD:Attack")?.reason).toBe("Locked");
    expect(result.active?.pick.skillIds).not.toContain("melvorD:Astrology");
  });

  it("Step 2 keeps opt-in manual routes out of safe active winners and honors manual configuration", () => {
    const snapshot = makeSnapshot({
      [THIEVING]: makeSkill(THIEVING, "Thieving"),
      "melvorD:Smithing": makeSkill("melvorD:Smithing", "Smithing"),
      "melvorD:Runecrafting": makeSkill("melvorD:Runecrafting", "Runecrafting"),
    });
    const methods = indexCurrentMethods(snapshot, [
      makeMethod("safe:thieving", {
        name: "Safe Thieving",
        leadSkillIds: [THIEVING],
        gp: 60_000,
      }),
      makeMethod("safe:smithing", {
        name: "Safe Smithing",
        leadSkillIds: ["melvorD:Smithing"],
        gp: 40_000,
      }),
      makeMethod("manual:smithing", {
        name: "Manual Smithing",
        leadSkillIds: ["melvorD:Smithing"],
        gp: 50_000,
        idleSafe: false,
        manualReason: "Manual hammer timing",
      }),
      makeMethod("manual:runecrafting", {
        name: "Manual Runecrafting",
        leadSkillIds: ["melvorD:Runecrafting"],
        gp: 70_000,
        idleSafe: false,
        manualReason: "Manual essence handling",
      }),
    ]);

    const allowed = compareGp(snapshot, methods);
    expect(allowed.comparison.active?.name).toBe("Safe Thieving");
    expect(allowed.active?.method.idleSafe).toBe(true);
    expect(allowed.comparison.manual?.name).toBe("Manual Runecrafting");
    expect(allowed.manual?.method.id).toBe("manual:runecrafting");
    const smithingRow = allowed.comparison.rows.find(
      (row) => row.skillId === "melvorD:Smithing"
    )!;
    expect(smithingRow.best?.name).toBe("Safe Smithing");
    expect(smithingRow.manual?.name).toBe("Manual Smithing");
    expect(smithingRow.manual?.setup).toContain(
      "Manual Smithing: Manual hammer timing"
    );
    const runecraftingRow = allowed.comparison.rows.find(
      (row) => row.skillId === "melvorD:Runecrafting"
    )!;
    expect(runecraftingRow.best).toBeUndefined();
    expect(runecraftingRow.manual?.name).toBe("Manual Runecrafting");

    const disallowed = compareGp(snapshot, methods, { ...DEFAULT_ESTIMATOR_CONFIG, allowManualBossClears: false });
    expect(disallowed.comparison.active?.name).toBe("Safe Thieving");
    expect(disallowed.comparison.manual).toBeUndefined();
    expect(disallowed.manual).toBeUndefined();
    const manualRow = disallowed.comparison.rows.find(
      (row) => row.skillId === "melvorD:Runecrafting"
    )!;
    expect(manualRow.manual).toBeUndefined();
    expect(manualRow.reason).toBe("No profitable method");
  });

  it("Step 2 breaks equal net GP/h by fewer steps and then stable method IDs", () => {
    const shortcut = makeMethod("target:shortcut", {
      leadSkillIds: [FISHING],
      gp: 1000,
      outputs: { "melvorD:Unused": 1 },
    });
    const longSupplier = makeMethod("supplier:long");
    const shortcutPlans = [
      supplyPlan([longSupplier, shortcut], 1, 1000),
      supplyPlan([shortcut], 1, 1000),
    ];
    const shortcutResult = compareGp(
      makeSnapshot({ [FISHING]: makeSkill(FISHING, "Fishing") }),
      fixedPlanMethods([shortcut], { [shortcut.id]: shortcutPlans })
    );
    expect(shortcutResult.active?.pick.gpPerHour).toBe(1000);
    expect(shortcutResult.active?.supply.steps.map(({ method }) => method.id)).toEqual([
      "target:shortcut",
    ]);

    const stable = makeMethod("target:stable", {
      leadSkillIds: [FISHING],
      gp: 2000,
      outputs: { "melvorD:Unused": 1 },
    });
    const supplierZ = makeMethod("z:supplier");
    const supplierA = makeMethod("a:supplier");
    const stablePlans = [
      supplyPlan([supplierZ, stable], 1, 2000),
      supplyPlan([supplierA, stable], 1, 2000),
    ];
    const stableResult = compareGp(
      makeSnapshot({ [FISHING]: makeSkill(FISHING, "Fishing") }),
      fixedPlanMethods([stable], { [stable.id]: stablePlans })
    );
    expect(stableResult.active?.supply.steps.map(({ method }) => method.id)).toEqual([
      "a:supplier",
      "target:stable",
    ]);
  });

  it("Step 2 rejects positive unresolved inputs in methods and returned supply plans", () => {
    const snapshot = makeSnapshot({ [FISHING]: makeSkill(FISHING, "Fishing") });
    const unresolvedMethod = makeMethod("target:unresolved", {
      name: "Unresolved Method",
      leadSkillIds: [FISHING],
      inputs: { "unresolved:foodHp": 5 },
      gp: 100_000,
    });
    const resolvedMethod = makeMethod("target:resolved", {
      name: "Resolved Method",
      leadSkillIds: [FISHING],
      gp: 50_000,
    });
    const methods = indexCurrentMethods(snapshot, [unresolvedMethod, resolvedMethod]);
    const result = compareGp(snapshot, methods);
    expect(result.active?.method.id).toBe("target:resolved");
    expect(result.comparison.active?.gpPerHour).toBeCloseTo(50_000, 9);

    const onlyUnresolved = indexCurrentMethods(snapshot, [unresolvedMethod]);
    const missing = compareGp(snapshot, onlyUnresolved);
    expect(missing.active).toBeUndefined();
    expect(
      missing.comparison.rows.find((row) => row.skillId === FISHING)?.reason
    ).toBe("Missing supply data");

    const base = makeMethod("target:base", {
      name: "Base Method",
      leadSkillIds: [FISHING],
      gp: 40_000,
    });
    const badSupplier = makeMethod("supplier:unresolved", {
      inputs: { "unresolved:foodHp": 1 },
    });
    const badPlan = compareGp(
      snapshot,
      fixedPlanMethods([base], {
        [base.id]: [supplyPlan([badSupplier, base], 1, 40_000)],
      })
    );
    expect(badPlan.active).toBeUndefined();
    expect(
      badPlan.comparison.rows.find((row) => row.skillId === FISHING)?.reason
    ).toBe("Missing supply data");
  });

  it("Step 2 produces identical resumable and synchronous results and finalizes idempotently", () => {
    const { snapshot, methods } = fishermanFixture();
    const chunked = createGpComparisonJob(snapshot, methods, DEFAULT_ESTIMATOR_CONFIG);
    let batches = 0;
    while (!chunked.stepBatch(0)) {
      batches += 1;
      expect(batches).toBeLessThan(500);
    }
    const first = chunked.finalize();
    expect(batches).toBeGreaterThan(0);
    expect(chunked.stepBatch(0)).toBe(true);
    expect(chunked.finalize()).toBe(first);

    const synchronous = createGpComparisonJob(snapshot, methods, DEFAULT_ESTIMATOR_CONFIG);
    expect(synchronous.stepBatch(Infinity)).toBe(true);
    expect(synchronous.finalize()).toEqual(first);
    expect(synchronous.finalize()).toBe(synchronous.finalize());
  });
});
