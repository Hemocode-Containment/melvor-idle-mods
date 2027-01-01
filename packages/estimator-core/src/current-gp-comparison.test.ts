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
    gp: 1_000_000,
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
      // The source below replenishes food; the saved item makes it a selectable food plan.
      "melvorD:Shrimp": makeItem("melvorD:Shrimp", { bankQty: 1 }),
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

describe("Standard Woodcutting log sales", () => {
  const wood = "melvorD:Woodcutting";
  const oak = "melvorD:Oak_Logs";
  const normal = "melvorD:Normal_Logs";
  const prices = [
    ["Normal", 1, 1, 3], ["Oak", 5, 7, 15], ["Willow", 10, 15, 30],
    ["Teak", 20, 30, 60], ["Maple", 35, 52, 105], ["Mahogany", 50, 75, 150],
    ["Yew", 75, 112, 225], ["Magic", 400, 600, 1200], ["Redwood", 25, 37, 75],
  ] as const;

  function woodSnapshot(masteryPoolXp: number) {
    const items: Record<string, BaseItemSnapshot> = {};
    for (const [tree, sellsForGp] of prices) {
      const id = `melvorD:${tree}_Logs`;
      items[id] = makeItem(id, { sellsForGp });
    }
    return makeSnapshot({
      [wood]: makeSkill(wood, "Woodcutting", 98, {
        masteryPoolXp, baseMasteryPoolCap: 10_000_000, effectiveMasteryPoolCap: 12_000_000,
      }),
    }, items, { gamemodeId: "melvorD:Standard", gp: 0 });
  }

  it("quotes one and two logs per stack below, at and above 50% of base capacity", () => {
    for (const pool of [4_999_999.5, 5_000_000, 6_500_000]) {
      const methods = indexCurrentMethods(woodSnapshot(pool), []);
      for (const [tree, base, one, two] of prices) {
        const id = `melvorD:${tree}_Logs`;
        expect(methods.saleValue({ [id]: 1 }), tree).toBe(pool < 5_000_000 ? base : one);
        expect(methods.saleValue({ [id]: 2 }), tree).toBe(pool < 5_000_000 ? base * 2 : two);
      }
    }
  });

  it("rounds each species separately and does not quote fractional stacks or boost other items", () => {
    const snap = woodSnapshot(5_000_000);
    const other = "melvorTotH:Carrion_Logs";
    snap.items[other] = makeItem(other, { sellsForGp: 9 });
    const methods = indexCurrentMethods(snap, []);
    expect(methods.saleValue({ [oak]: 1, [normal]: 1, [other]: 1 })).toBe(17);
    expect(methods.saleValue({ [oak]: 1.05, [normal]: 2 })).toBe(3);
    expect(methods.saleValue({ [oak]: 1.05, [normal]: 2 }, "recurring")).toBeCloseTo(10.875);
    const hardcore = indexCurrentMethods({ ...snap, gamemodeId: "melvorD:Hardcore" }, []);
    expect(hardcore.saleValue({ [oak]: 2 })).toBe(10);
  });

  it("discloses parity uncertainty when the log value comes from opening a chest", () => {
    const snap = woodSnapshot(5_000_000);
    const chest = "melvorD:Chest";
    snap.items[chest] = makeItem(chest, { sellsForGp: 1 });
    snap.items[oak]!.sources = [{
      kind: "chest", sourceId: chest, sourceName: "Open chest", probability: 0.5, quantity: 1,
    }];
    const farm = makeMethod("chest-farm", { leadSkillIds: [wood], outputs: { [chest]: 1 } });
    const result = compareGp(snap, indexCurrentMethods(snap, [farm]));
    expect(result.active?.pick.gpPerHour).toBe(3.75);
    expect(result.active?.pick.setup.join(" ")).toContain("stack parity distribution");
  });

  it("ranks pooled sales without spending expected logs on the first purchase", () => {
    const snap = woodSnapshot(5_000_000);
    const cut = makeMethod("cut", {
      leadSkillIds: [wood], outputs: { [oak]: 1.05 }, guaranteedOutputs: { [oak]: 1 }, gpCost: 1,
    });
    const blocked = compareGp(snap, indexCurrentMethods(snap, [cut]));
    expect(blocked.active).toBeUndefined();
    expect(blocked.comparison.rows.find((row) => row.skillId === wood)?.reason).toBe("Insufficient startup GP");
    const funded = { ...snap, gp: 1 };
    const result = compareGp(funded, indexCurrentMethods(funded, [cut]));
    expect(result.active?.pick.gpPerHour).toBeCloseTo(6.875);
    expect(result.active?.pick.setup.join(" ")).toContain("Sell logs in bulk");
  });
});

describe("Step 2 GP comparison", () => {
  it("requires the whole charge-pack purchase but uses saved charges before buying", () => {
    const mining = "melvorD:Mining";
    const snap = makeSnapshot({ [mining]: makeSkill(mining, "Mining") }, {}, { gp: 499_999 });
    const glove = makeMethod("glove", {
      leadSkillIds: [mining], gp: 1000, inputs: { "charge:melvorD:Gem_Gloves": 1 },
    });
    const indexed = indexCurrentMethods(snap, [glove]);
    const blocked = compareGp(snap, indexed);
    expect(blocked.active).toBeUndefined();
    expect(blocked.comparison.rows.find((row) => row.skillId === mining)?.reason).toBe("Insufficient startup GP");

    const funded = { ...snap, gp: 500_000 };
    const result = compareGp(funded, indexCurrentMethods(funded, [glove]));
    expect(result.active?.pick.gpPerHour).toBe(750);
    const owned = { ...snap, gp: 0, gemGloveCharges: 1 };
    expect(compareGp(owned, indexCurrentMethods(owned, [glove])).active).toBeUndefined();
    const enoughToReplace = { ...snap, gp: 500_000, gemGloveCharges: 1 };
    const stocked = compareGp(enoughToReplace, indexCurrentMethods(enoughToReplace, [glove]));
    expect(stocked.active?.pick.gpPerHour).toBe(750);
  });

  it("prices recurring Mining Gloves in whole 500-charge packs", () => {
    const mining = "melvorD:Mining";
    const snap = makeSnapshot({ [mining]: makeSkill(mining, "Mining") }, {}, {
      gp: 74_999, miningGloveCharges: 1,
    });
    const glove = makeMethod("mining-glove", {
      leadSkillIds: [mining], gp: 1000, inputs: { "charge:melvorD:Mining_Gloves": 1 },
    });
    expect(compareGp(snap, indexCurrentMethods(snap, [glove])).active).toBeUndefined();
    const funded = { ...snap, gp: 75_000 };
    expect(compareGp(funded, indexCurrentMethods(funded, [glove])).active?.pick.gpPerHour).toBe(850);
  });

  it("never ranks manual combat repeats or blocked passive supply", () => {
    const snap = makeSnapshot({ [FISHING]: makeSkill(FISHING, "Fishing") });
    const safe = makeMethod("safe", { leadSkillIds: [FISHING], gp: 100 });
    const manualCombat = makeMethod("combat:boss", {
      leadSkillIds: [FISHING], gp: 1000, idleSafe: false, sourceKind: "dungeon",
    });
    const blocked = makeMethod("passive:blocked", {
      leadSkillIds: [FISHING], gp: 2000, lane: "passive", progressionBlocker: "Unverified tick",
    });
    const result = compareGp(snap, indexCurrentMethods(snap, [safe, manualCombat, blocked]));
    expect(result.active?.method.id).toBe("safe");
    expect(result.manual).toBeUndefined();
    expect(result.passive).toBeUndefined();
  });
  it("keeps partial snapshots detached while continuing the same ranking", () => {
    const { snapshot, methods } = fishermanFixture();
    const job = createGpComparisonJob(snapshot, methods, DEFAULT_ESTIMATOR_CONFIG);
    job.stepBatch(0);
    const early = job.snapshot();
    const saved = structuredClone(early);
    expect(early.comparison.searchStopped).toBeDefined();
    job.stepBatch(Infinity);
    expect(early).toEqual(saved);
    expect(job.snapshot()).toEqual(compareGp(snapshot, methods));
    expect(job.revision).toBeGreaterThan(0);
  });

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

  it("skips an entire dominated supplier tree but keeps the exact frontier available to other callers", () => {
    const snapshot = makeSnapshot({ [FISHING]: makeSkill(FISHING, "Fishing") });
    const winner = makeMethod("winner", { gp: 200, leadSkillIds: [FISHING] });
    const ore = makeMethod("ore", { outputs: { ore: 1 }, gp: 10 });
    const bar = makeMethod("bar", { outputs: { bar: 1 }, inputs: { ore: 2 } });
    const root = makeMethod("root", { inputs: { bar: 1 }, gp: 120, leadSkillIds: [FISHING] });
    const index = indexCurrentMethods(snapshot, [winner, ore, bar, root]);
    const solved: string[] = [];
    const bounded = compareGp(snapshot, { ...index, *solve(method, options) {
      solved.push(method.id);
      return yield* index.solve(method, options);
    } });
    expect(solved).not.toContain(root.id);
    const full = indexCurrentMethods(snapshot, [winner, ore, bar, root]);
    expect(bounded).toEqual(compareGp(snapshot, { ...full, gpSuppliers: undefined }));
    const search = index.solve(root, { economy: true });
    let step = search.next();
    while (!step.done) step = search.next();
    expect(step.value[0]!.steps.map(({ method }) => method.id)).toEqual(["ore", "bar", "root"]);
  });

  it("keeps a new indirect row, manual supplier, zero-hour joint loot and a stable rate tie", () => {
    const snapshot = makeSnapshot({ [FISHING]: makeSkill(FISHING, "Fishing"),
      [SUMMONING]: makeSkill(SUMMONING, "Summoning") }, { loot: makeItem("loot", { sellsForGp: 500 }) });
    const winner = makeMethod("winner", { gp: 200, leadSkillIds: [FISHING] });
    const root = makeMethod("root", { inputs: { bar: 1 }, gp: 100, leadSkillIds: [FISHING] });
    const bar = makeMethod("bar", { inputs: { ore: 1 }, outputs: { bar: 1 } });
    for (const ore of [
      makeMethod("support", { outputs: { ore: 1 }, xp: { [SUMMONING]: 1 } }),
      makeMethod("manual", { outputs: { ore: 1 }, idleSafe: false, xp: { [SUMMONING]: 1 } }),
      makeMethod("joint", { outputs: { ore: 1, loot: 1 }, hours: 0, sourceKind: "shop" }),
    ]) {
      const all = [winner, root, bar, ore];
      const index = indexCurrentMethods(snapshot, all);
      const full = indexCurrentMethods(snapshot, all);
      const cfg = { ...DEFAULT_ESTIMATOR_CONFIG, allowManualBossClears: true };
      const bounded = compareGp(snapshot, index, cfg);
      expect(bounded).toEqual(compareGp(snapshot, { ...full, gpSuppliers: undefined }, cfg));
      if (ore.id === "support") expect(bounded.comparison.rows.find(r => r.skillId === SUMMONING)?.best?.name).toBe("root");
      if (ore.id === "manual") expect(bounded.comparison.rows.find(r => r.skillId === SUMMONING)?.manual?.name).toBe("root");
      if (ore.id === "joint") expect(bounded.active?.pick.gpPerHour).toBe(300);
    }
    const tie = makeMethod("a", { inputs: { bar: 1 }, gp: 200, leadSkillIds: [FISHING] });
    const prior = makeMethod("z", { inputs: { bar: 1 }, gp: 200, leadSkillIds: [FISHING] });
    const supplier = makeMethod("provider", { outputs: { bar: 1 }, gp: 200 });
    const result = compareGp(snapshot, indexCurrentMethods(snapshot, [prior, tie, supplier]));
    expect(result.comparison.rows.find(r => r.skillId === FISHING)?.direct)
      .toMatchObject({ name: "a", gpPerHour: 200 });
  });

  it("bounds full supplier proceeds while retaining indirect, manual and equal-rate winners", () => {
    const mining = "melvorD:Mining";
    const snapshot = makeSnapshot({
      [FISHING]: makeSkill(FISHING, "Fishing"),
      [mining]: makeSkill(mining, "Mining"),
    });
    const target = makeMethod("target", { leadSkillIds: [FISHING], gp: 1 });
    const miner = makeMethod("miner", { xp: { [mining]: 1 } });
    const manualSupplier = makeMethod("manual", { idleSafe: false });
    const plans = [
      supplyPlan([target], 1, 90),
      { ...supplyPlan([miner, target], 1, 20), stock: { byproduct: 90 } },
      { ...supplyPlan([manualSupplier, target], 1, 120), idleSafe: false },
      { ...supplyPlan([target], 1, 120), idleSafe: false },
    ];
    const methods = fixedPlanMethods([target], { [target.id]: plans });
    methods.saleValue = (stock) => stock.byproduct ?? 0;
    const reference = compareGp(snapshot, methods);
    let invoices = 0;
    const counted = {
      ...snapshot,
      get gemGloveCharges() { invoices++; return snapshot.gemGloveCharges; },
    };
    const optimized = compareGp(counted, { ...methods, hasAcyclicOpeningPrices: () => true });
    expect(optimized).toEqual(reference);
    expect(invoices).toBe(2);
    expect(optimized.active?.pick.gpPerHour).toBe(110);
    expect(optimized.comparison.rows.find((row) => row.skillId === mining)?.best?.gpPerHour).toBe(110);
    expect(optimized.comparison.rows.find((row) => row.skillId === mining)?.direct).toBeUndefined();
    expect(optimized.manual?.supply.steps.map(({ method }) => method.id)).toEqual(["target"]);
    const noManual = { ...DEFAULT_ESTIMATOR_CONFIG, allowManualBossClears: false };
    const withoutManual = compareGp(snapshot, { ...methods, hasAcyclicOpeningPrices: () => true }, noManual);
    expect(withoutManual).toEqual(compareGp(snapshot, methods, noManual));
    expect(withoutManual.manual).toBeUndefined();
  });

  it("keeps an indirect skill winner below the overall and direct incumbents", () => {
    const mining = "melvorD:Mining";
    const snapshot = makeSnapshot({
      [FISHING]: makeSkill(FISHING, "Fishing"),
      [mining]: makeSkill(mining, "Mining"),
    });
    const faster = makeMethod("faster", { leadSkillIds: [FISHING], gp: 200 });
    const target = makeMethod("target", { leadSkillIds: [FISHING], gp: 1 });
    const miner = makeMethod("miner", { xp: { [mining]: 1 }, gp: 60 });
    const methods = fixedPlanMethods([faster, target], {
      [faster.id]: [supplyPlan([faster], 1, 200)],
      [target.id]: [supplyPlan([target], 1, 50), supplyPlan([miner, target], 1, 110)],
    });
    const result = compareGp(snapshot, { ...methods, hasAcyclicOpeningPrices: () => true });
    expect(result).toEqual(compareGp(snapshot, methods));
    expect(result.active?.method.id).toBe("faster");
    expect(result.comparison.rows.find((row) => row.skillId === FISHING)?.direct?.gpPerHour).toBe(200);
    expect(result.comparison.rows.find((row) => row.skillId === mining)?.best?.gpPerHour).toBe(110);
  });

  it("falls back from unresolved and unaffordable leaders without losing classifications", () => {
    const snapshot = makeSnapshot({ [FISHING]: makeSkill(FISHING, "Fishing") }, {}, { gp: 10 });
    const target = makeMethod("target", { leadSkillIds: [FISHING], gp: 1 });
    const broken = makeMethod("broken", { inputs: { "unresolved:ingredient": 1 } });
    const shop = makeMethod("shop", { sourceKind: "shop", gpCost: 11 });
    const resolved = supplyPlan([target], 1, 20);
    const missing = supplyPlan([broken, target], 1, 100);
    const unfunded = supplyPlan([shop, target], 1, 80);
    const losingUnfunded = supplyPlan([shop, target], 1, 0);
    for (const paths of [[missing, unfunded, resolved], [missing, unfunded], [unfunded], [losingUnfunded]]) {
      const methods = fixedPlanMethods([target], { [target.id]: paths });
      const expected = compareGp(snapshot, methods);
      const actual = compareGp(snapshot, { ...methods, hasAcyclicOpeningPrices: () => true });
      expect(actual).toEqual(expected);
      const row = actual.comparison.rows.find((entry) => entry.skillId === FISHING)!;
      if (paths.includes(resolved)) expect(row.best?.gpPerHour).toBe(20);
      else expect(row.reason).toBe(paths.includes(missing) ? "Missing supply data" : "Insufficient startup GP");
    }
  });

  it("checks whole charge-pack startup when the optimistic winner is unaffordable", () => {
    const snapshot = makeSnapshot({ [FISHING]: makeSkill(FISHING, "Fishing") }, {}, {
      gp: 499_999, gemGloveCharges: 1,
    });
    const target = makeMethod("target", { leadSkillIds: [FISHING], gp: 1 });
    const glove = makeMethod("glove", { inputs: { "charge:melvorD:Gem_Gloves": 1 } });
    const fallback = supplyPlan([target], 1, 20);
    const leader = supplyPlan([glove, target], 1, 100);
    const methods = fixedPlanMethods([target], { [target.id]: [leader, fallback] });
    const optimized = { ...methods, hasAcyclicOpeningPrices: () => true };
    expect(compareGp(snapshot, optimized)).toEqual(compareGp(snapshot, methods));
    expect(compareGp(snapshot, optimized).active?.pick.gpPerHour).toBe(20);
    const funded = { ...snapshot, gp: 500_000 };
    expect(compareGp(funded, optimized).active?.pick.gpPerHour).toBe(100);
  });

  it("matches the ordered scan across mixed safety, funding and diagnostic frontiers", () => {
    const snapshot = makeSnapshot({ [FISHING]: makeSkill(FISHING, "Fishing") }, {}, { gp: 10 });
    for (let seed = 0; seed < 40; seed++) {
      const target = makeMethod("target", {
        leadSkillIds: [FISHING], gp: 1, lane: seed % 2 ? "passive" : "active",
      });
      const steps = [
        makeMethod("safe"),
        makeMethod("unresolved", { inputs: { "unresolved:x": 1 } }),
        makeMethod("shop", { sourceKind: "shop", gpCost: 11 }),
        makeMethod("manual", { idleSafe: false }),
      ];
      const paths = Array.from({ length: 6 }, (_, i) => {
        const kind = (seed + i * 3) % steps.length;
        return {
          ...supplyPlan([steps[kind]!, target], 1, (seed * 7 + i * 11) % 5 * 10),
          idleSafe: kind !== 3,
        };
      });
      const methods = fixedPlanMethods([target], { [target.id]: paths });
      for (const allowManualBossClears of [false, true]) {
        const config = { ...DEFAULT_ESTIMATOR_CONFIG, allowManualBossClears };
        expect(compareGp(snapshot, { ...methods, hasAcyclicOpeningPrices: () => true }, config))
          .toEqual(compareGp(snapshot, methods, config));
      }
    }
  });

  it("preserves ordered pricing for unknown or cyclic chest values", () => {
    const snapshot = makeSnapshot({ [FISHING]: makeSkill(FISHING, "Fishing") });
    const target = makeMethod("target", { leadSkillIds: [FISHING], gp: 1 });
    const bad = makeMethod("bad", { inputs: { "unresolved:ingredient": 1 } });
    const paths = [
      { ...supplyPlan([bad, target], 1, 1), stock: { chest: 1 } },
      { ...supplyPlan([target], 1, 1), stock: { chest: 1 } },
    ];
    function priced() {
      let quotes = 0;
      const methods = fixedPlanMethods([target], { [target.id]: paths });
      methods.saleValue = (stock) => stock.chest ? ++quotes : 0;
      return methods;
    }
    const expected = compareGp(snapshot, priced());
    expect(compareGp(snapshot, { ...priced(), hasAcyclicOpeningPrices: () => false })).toEqual(expected);
    expect(expected.active?.pick.gpPerHour).toBe(2);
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
    const shortcutSnapshot = makeSnapshot({ [FISHING]: makeSkill(FISHING, "Fishing") });
    const shortcutMethods = fixedPlanMethods([shortcut], { [shortcut.id]: shortcutPlans });
    const shortcutResult = compareGp(shortcutSnapshot, {
      ...shortcutMethods, hasAcyclicOpeningPrices: () => true,
    });
    expect(shortcutResult).toEqual(compareGp(shortcutSnapshot, shortcutMethods));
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
    const stableSnapshot = makeSnapshot({ [FISHING]: makeSkill(FISHING, "Fishing") });
    const stableMethods = fixedPlanMethods([stable], { [stable.id]: stablePlans });
    const stableResult = compareGp(stableSnapshot, {
      ...stableMethods, hasAcyclicOpeningPrices: () => true,
    });
    expect(stableResult).toEqual(compareGp(stableSnapshot, stableMethods));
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
