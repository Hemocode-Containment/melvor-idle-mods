import { describe, expect, it } from "vitest";
import { currentGpActivities } from "./current-gp-activities.ts";
import { selectCurrentFoodPlans } from "./current-combat-methods.ts";
import { emptySimModifiers } from "./mastery-sim.ts";
import { DEFAULT_ESTIMATOR_CONFIG } from "./types.ts";
import type {
  BaseItemSnapshot,
  CompletionSnapshot,
  MasteryActionSnapshot,
  SkillSnapshot,
} from "./types.ts";

function makeSkill(
  id: string,
  name: string,
  level: number,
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

function makeItem(
  id: string,
  sources: BaseItemSnapshot["sources"] = [],
  sellsForGp = 0
): BaseItemSnapshot {
  return {
    id,
    name: id,
    discovered: false,
    bankQty: 0,
    equipped: false,
    sellsForGp,
    type: "Misc",
    category: "Misc",
    sources,
  };
}

function makeSnapshot(
  skills: Record<string, SkillSnapshot>,
  items: Record<string, BaseItemSnapshot>,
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
      damageReductionPct: 0,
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

const KNIGHT_EXPECTED_DAMAGE = (547 / 373) * 121;
const KNIGHT_FOOD_HEAL = 48 * 10;
const KNIGHT_FOOD_PER_BATCH = KNIGHT_EXPECTED_DAMAGE / KNIGHT_FOOD_HEAL;

function knightCurrency(multiplier: number, familiar = 0, flat = 0, reward = 0, min = 1): number {
  return Array.from({ length: 751 - min }, (_, i) =>
    Math.floor((min + i + familiar + flat) * multiplier) + reward
  ).reduce((sum, gp) => sum + gp, 0) / (751 - min);
}

function thievingSnapshot() {
  const summoning = makeSkill("melvorD:Summoning", "Summoning", 90, {
    masteryActions: [
      makeAction({
        id: "melvorF:Leprechaun",
        name: "Leprechaun",
        levelReq: 45,
        productId: "melvorF:Summoning_Familiar_Leprechaun",
        baseIntervalMs: 5000,
      }),
      makeAction({
        id: "melvorF:Monkey",
        name: "Monkey",
        levelReq: 55,
        productId: "melvorF:Summoning_Familiar_Monkey",
        baseIntervalMs: 5000,
      }),
      makeAction({
        id: "melvorF:Devil",
        name: "Devil",
        levelReq: 90,
        productId: "melvorF:Summoning_Familiar_Devil",
        baseIntervalMs: 5000,
      }),
    ],
  });
  const thieving = makeSkill("melvorD:Thieving", "Thieving", 99, {
    masteryActions: [
      makeAction({
        id: "melvorF:KNIGHT",
        name: "Knight",
        levelReq: 88,
        masteryLevel: 99,
        baseIntervalMs: 3000,
        baseXp: 107,
        perception: 820,
        maxCurrencyGp: 750,
        expectedLootGp: 6,
        thievingGpGainPct: 10,
        thievingFlatGp: 0,
        thievingMinGpPct: 0,
      }),
    ],
  });
  const cooking = makeSkill("melvorD:Cooking", "Cooking", 99, {
    masteryActions: [
      makeAction({
        id: "melvorD:Whale",
        name: "Whale",
        levelReq: 1,
        productId: "melvorD:Whale",
        healsFor: 48,
        inputs: [{ itemId: "melvorD:Raw_Whale", quantity: 1 }],
      }),
    ],
  });
  const items = {
    "melvorD:Whale": { ...makeItem("melvorD:Whale", [], 1000), bankQty: 100 },
    "melvorF:Steel_Bar": makeItem(
      "melvorF:Steel_Bar",
      [
        {
          kind: "skill",
          sourceId: "melvorD:Thieving",
          sourceName: "Thieving: Knight",
          probability: 0.3,
          quantity: 2,
          requiresSkillId: "melvorD:Thieving",
          requiresLevel: 88,
        },
      ],
      10
    ),
    "melvorF:Knight_Defender": makeItem(
      "melvorF:Knight_Defender",
      [
        {
          kind: "skill",
          sourceId: "melvorD:Thieving",
          sourceName: "Thieving Unique: Knight",
          probability: 1 / (820 * 100),
          quantity: 1,
          requiresSkillId: "melvorD:Thieving",
          requiresLevel: 88,
        },
      ],
      100_000
    ),
    "melvorF:Knights_Cape": makeItem(
      "melvorF:Knights_Cape",
      [
        {
          kind: "skill",
          sourceId: "melvorD:Thieving",
          sourceName: "Thieving Area (Fort): Squire",
          probability: 0.002,
          quantity: 1,
          requiresSkillId: "melvorD:Thieving",
          requiresLevel: 66,
        },
      ],
      5_000
    ),
    "melvorF:Bobbys_Pocket": makeItem(
      "melvorF:Bobbys_Pocket",
      [
        {
          kind: "skill",
          sourceId: "melvorD:Thieving",
          sourceName: "Thieving: General rare drop",
          probability: 1 / 120,
          quantity: 1,
          requiresSkillId: "melvorD:Thieving",
          requiresLevel: 1,
        },
      ],
      4_000
    ),
  };
  const snapshot = makeSnapshot(
    {
      "melvorD:Summoning": summoning,
      "melvorD:Thieving": thieving,
      "melvorD:Cooking": cooking,
    },
    items,
    {
      unlockedSummoningSynergies: [
        "melvorF:Leprechaun|melvorF:Monkey",
        "melvorF:Devil|melvorF:Leprechaun",
      ],
    }
  );
  snapshot.globalModifiers.currencyGainPct = 20;
  return snapshot;
}

describe("currentGpActivities", () => {
  it("applies captured flat, minimum and percentage GP bonuses before rounding each roll", () => {
    const snapshot = thievingSnapshot();
    const action = snapshot.skills["melvorD:Thieving"]!.masteryActions[0]!;
    Object.assign(action, { thievingFlatGp: 10, thievingFlatRewardGp: 3, thievingMinGpPct: 20 });
    const methods = [...currentGpActivities(snapshot, DEFAULT_ESTIMATOR_CONFIG)];
    const plain = methods.find((method) => method.id === "skill:melvorD:Thieving:melvorF:KNIGHT")!;
    const monkey = methods.find((method) => method.id === "skill:melvorD:Thieving:melvorF:KNIGHT:leprechaun-monkey")!;
    const devil = methods.find((method) => method.id === "skill:melvorD:Thieving:melvorF:KNIGHT:leprechaun-devil")!;
    expect(plain.gp).toBeCloseTo(knightCurrency(1.3, 0, 10, 3, 150), 9);
    expect(monkey.gp).toBeCloseTo(knightCurrency(1.3, 50, 10, 3, 150) + 90, 9);
    expect(devil.gp).toBeCloseTo(knightCurrency(1.3, 50, 10, 3, 150) * 1.35, 9);
  });

  it("extracts plain Thieving loot with real IDs, current GP, and unique/area drops", () => {
    const methods = [...currentGpActivities(thievingSnapshot(), DEFAULT_ESTIMATOR_CONFIG)];
    const plain = methods.find((method) => method.id === "skill:melvorD:Thieving:melvorF:KNIGHT");
    expect(plain).toBeDefined();
    expect(plain!.gp).toBeCloseTo(knightCurrency(1.3), 9);
    expect(plain!.outputs["melvorF:Steel_Bar"]).toBeCloseTo(0.6, 9);
    const stealth = 99 + 99 + 75;
    expect(plain!.outputs["melvorF:Knight_Defender"]).toBeCloseTo(
      ((100 + stealth) / (10000 * 820)),
      9
    );
    expect(plain!.outputs["melvorF:Knights_Cape"]).toBeCloseTo(0.002, 9);
    expect(plain!.outputs["melvorF:Bobbys_Pocket"]).toBeCloseTo(1 / 120, 9);
    expect(plain!.inputs["melvorD:Whale"]).toBeCloseTo(KNIGHT_FOOD_PER_BATCH, 9);
    expect(Object.keys(plain!.inputs)).toEqual(["melvorD:Whale"]);
    expect(plain!.setup).toContain("Food: melvorD:Whale");
    expect(plain!.hours).toBeGreaterThan(0);
    expect(plain!.idleSafe).toBe(true);
  });

  it("adds eligible Leprechaun+Monkey and Leprechaun+Devil variants with tablet costs and XP", () => {
    const methods = [...currentGpActivities(thievingSnapshot(), DEFAULT_ESTIMATOR_CONFIG)];
    const monkey = methods.find((method) =>
      method.id.endsWith(":leprechaun-monkey")
    );
    expect(monkey).toBeDefined();
    expect(monkey!.inputs["melvorF:Summoning_Familiar_Leprechaun"]).toBeCloseTo(2, 9);
    expect(monkey!.inputs["melvorF:Summoning_Familiar_Monkey"]).toBeCloseTo(1, 9);
    expect(monkey!.inputs["melvorD:Whale"]).toBeCloseTo(KNIGHT_FOOD_PER_BATCH, 9);
    expect(monkey!.gp).toBeCloseTo(knightCurrency(1.3, 50) + 15 * 6, 9);
    expect(monkey!.outputs["melvorF:Steel_Bar"]).toBeUndefined();
    expect(monkey!.outputs["melvorF:Knight_Defender"]).toBeGreaterThan(0);
    expect(monkey!.outputs["melvorF:Knights_Cape"]).toBeCloseTo(0.002, 9);
    expect(monkey!.xp["melvorD:Summoning"]).toBeGreaterThan(0);
    expect(monkey!.minimumLevels).toEqual({
      "melvorD:Thieving": 88,
      "melvorD:Summoning": 55,
    });

    const devil = methods.find((method) =>
      method.id.endsWith(":leprechaun-devil")
    );
    expect(devil).toBeDefined();
    expect(devil!.inputs["melvorF:Summoning_Familiar_Leprechaun"]).toBeCloseTo(2, 9);
    expect(devil!.inputs["melvorF:Summoning_Familiar_Devil"]).toBeCloseTo(1, 9);
    expect(devil!.inputs["melvorD:Whale"]).toBeCloseTo(KNIGHT_FOOD_PER_BATCH, 9);
    expect(devil!.gp).toBeCloseTo(knightCurrency(1.3, 50) * 1.35, 9);
    expect(devil!.outputs["melvorF:Steel_Bar"]).toBeCloseTo(0.6 * 1.9, 9);
    expect(devil!.outputs["melvorF:Knight_Defender"]).toBeCloseTo(
      (1.9 * (100 + 99 + 99 + 75)) / (10000 * 820),
      9
    );
    expect(devil!.xp["melvorD:Summoning"]).toBeGreaterThan(0);
    expect(devil!.minimumLevels?.["melvorD:Summoning"]).toBe(90);
  });

  it("omits synergies that are not unlocked or whose Summoning level is too low", () => {
    const snapshot = thievingSnapshot();
    snapshot.skills["melvorD:Summoning"]!.level = 70;
    const ids = [...currentGpActivities(snapshot, DEFAULT_ESTIMATOR_CONFIG)].map(
      (method) => method.id
    );
    expect(ids.some((id) => id.endsWith(":leprechaun-monkey"))).toBe(true);
    expect(ids.some((id) => id.endsWith(":leprechaun-devil"))).toBe(false);

    snapshot.unlockedSummoningSynergies = [];
    const lockedIds = [...currentGpActivities(snapshot, DEFAULT_ESTIMATOR_CONFIG)].map(
      (method) => method.id
    );
    expect(lockedIds).toEqual(["skill:melvorD:Thieving:melvorF:KNIGHT"]);
  });

  it("excludes unsafe manual Thieving repeats and lethal failure hits", () => {
    const snapshot = thievingSnapshot();
    snapshot.combat.autoEatThresholdPct = 0;
    const methods = [...currentGpActivities(snapshot, DEFAULT_ESTIMATOR_CONFIG)].filter(
      (method) => method.leadSkillIds.includes("melvorD:Thieving")
    );
    expect(methods).toEqual([]);

    const noManual = [
      ...currentGpActivities(snapshot, {
        ...DEFAULT_ESTIMATOR_CONFIG,
        allowManualBossClears: false,
      }),
    ];
    expect(noManual).toEqual([]);

    const lethal = thievingSnapshot();
    lethal.combat.maxHitpoints = 241;
    expect([...currentGpActivities(lethal, DEFAULT_ESTIMATOR_CONFIG)]).toEqual([]);
  });

  it("uses captured sub-100 HP for Thieving safety", () => {
    const snapshot = thievingSnapshot();
    const action = snapshot.skills["melvorD:Thieving"]!.masteryActions[0]!;
    // Man's 22 HP failure is lethal at 20 HP but below Auto Eat III at 100 HP.
    action.id = "melvorD:Man";
    action.name = "Man";
    snapshot.combat.maxHitpoints = 100;
    expect([...currentGpActivities(snapshot, DEFAULT_ESTIMATOR_CONFIG)]
      .some((method) => method.leadSkillIds.includes("melvorD:Thieving"))).toBe(true);
    snapshot.combat.maxHitpoints = 20;
    expect([...currentGpActivities(snapshot, DEFAULT_ESTIMATOR_CONFIG)]
      .filter((method) => method.leadSkillIds.includes("melvorD:Thieving"))).toEqual([]);
  });

  it("treats fully avoided stuns as no failure damage or food need", () => {
    const snapshot = thievingSnapshot();
    snapshot.combat.autoEatThresholdPct = 0;
    snapshot.globalModifiers.thievingStunAvoidancePct = 100;
    const plain = [...currentGpActivities(snapshot, DEFAULT_ESTIMATOR_CONFIG)].find(
      (method) => method.id === "skill:melvorD:Thieving:melvorF:KNIGHT"
    );
    expect(plain).toBeDefined();
    expect(plain!.idleSafe).toBe(true);
    expect(plain!.inputs).toEqual({});
  });

  it("prefers renewable Fishing/Cooking food over banked nonrenewable food and keeps a conditional bank-food variant", () => {
    const snap = thievingSnapshot();
    snap.skills["melvorD:Fishing"] = makeSkill("melvorD:Fishing", "Fishing", 80, {
      masteryActions: [
        makeAction({
          id: "melvorD:Raw_Shark",
          name: "Raw Shark",
          levelReq: 70,
          baseIntervalMs: 11000,
          baseXp: 110,
          productId: "melvorD:Raw_Shark",
        }),
      ],
    });
    snap.skills["melvorD:Cooking"]!.masteryActions.push(
      makeAction({
        id: "melvorD:Shark",
        name: "Shark",
        levelReq: 70,
        productId: "melvorD:Shark",
        healsFor: 20,
        inputs: [{ itemId: "melvorD:Raw_Shark", quantity: 1 }],
      })
    );
    snap.items["melvorD:Raw_Shark"] = makeItem("melvorD:Raw_Shark", [], 50);
    snap.items["melvorD:Shark"] = makeItem("melvorD:Shark", [], 600);
    snap.items["melvorD:Whale"] = {
      ...makeItem("melvorD:Whale", [
        {
          kind: "chest",
          sourceId: "melvorF:Some_Chest",
          sourceName: "Open: Some Chest",
          probability: 0.1,
          quantity: 1,
          inputs: [{ itemId: "melvorF:Some_Chest", quantity: 1 }],
        },
      ], 1000),
      discovered: true,
      bankQty: 100,
    };
    snap.skillCatalog = {
      fishingAreas: [
        {
          id: "melvorD:Test_Ocean",
          name: "Test Ocean",
          isSecret: false,
          fishChance: 100,
          junkChance: 0,
          specialChance: 0,
          fishIds: ["melvorD:Raw_Shark", "melvorD:Raw_Whale"],
        },
      ],
      fishingSpecialWeights: [],
      miningGemWeights: [],
      herbloreTierMasteryLevels: [1, 20, 50, 90],
      summoningMarkLevels: [1, 6, 16, 31, 46, 61],
    };
    for (const action of snap.skills["melvorD:Cooking"]!.masteryActions) action.successChancePct = 90;
    const plans = selectCurrentFoodPlans(snap, emptySimModifiers(), DEFAULT_ESTIMATOR_CONFIG);
    expect(plans.primary?.itemId).toBe("melvorD:Shark");
    expect(plans.renewable?.itemId).toBe("melvorD:Shark");
    expect(plans.bank?.itemId).toBe("melvorD:Whale");
    expect(plans.renewable?.hoursPerFood).toBeGreaterThan(0);
    expect(plans.renewable?.rawInputs?.["melvorD:Raw_Shark"]).toBeGreaterThan(0);

    const methods = [...currentGpActivities(snap, DEFAULT_ESTIMATOR_CONFIG)];
    const plain = methods.find((method) => method.id === "skill:melvorD:Thieving:melvorF:KNIGHT");
    expect(plain?.inputs["melvorD:Shark"]).toBeCloseTo(
      KNIGHT_FOOD_PER_BATCH * (48 / 20),
      9
    );
    expect(plain?.inputs["melvorD:Whale"]).toBeUndefined();
    const bankPlain = methods.find(
      (method) => method.id === "skill:melvorD:Thieving:melvorF:KNIGHT:bank-food"
    );
    expect(bankPlain?.inputs["melvorD:Whale"]).toBeCloseTo(KNIGHT_FOOD_PER_BATCH, 9);
    expect(bankPlain?.inputs["melvorD:Shark"]).toBeUndefined();
    expect(bankPlain?.setup).toContain("Food: melvorD:Whale");
    expect(methods.some((method) => method.id.endsWith(":leprechaun-monkey:bank-food"))).toBe(true);
    expect(methods.some((method) => method.id.endsWith(":leprechaun-devil:bank-food"))).toBe(true);

    // No duplicate bank-food variant when stun avoidance removes all positive food demand.
    const noFood = thievingSnapshot();
    noFood.globalModifiers.thievingStunAvoidancePct = 100;
    noFood.skills["melvorD:Fishing"] = snap.skills["melvorD:Fishing"]!;
    noFood.skills["melvorD:Cooking"] = snap.skills["melvorD:Cooking"]!;
    noFood.items = { ...noFood.items, ...snap.items };
    noFood.skillCatalog = snap.skillCatalog;
    const noFoodMethods = [...currentGpActivities(noFood, DEFAULT_ESTIMATOR_CONFIG)];
    expect(noFoodMethods.every((method) => !method.id.includes(":bank-food"))).toBe(true);

    // When the banked item is itself renewable, no distinct bank-only alternative is emitted.
    snap.skills["melvorD:Fishing"]!.level = 99;
    snap.skills["melvorD:Fishing"]!.masteryActions.push(
      makeAction({
        id: "melvorD:Raw_Whale",
        name: "Raw Whale",
        levelReq: 95,
        baseIntervalMs: 17500,
        baseXp: 190,
        productId: "melvorD:Raw_Whale",
      })
    );
    snap.items["melvorD:Raw_Whale"] = makeItem("melvorD:Raw_Whale", [], 500);
    const sameItemPlans = selectCurrentFoodPlans(snap, emptySimModifiers(), DEFAULT_ESTIMATOR_CONFIG);
    expect(sameItemPlans.renewable?.itemId).toBe("melvorD:Whale");
    expect(sameItemPlans.bank?.itemId).toBe("melvorD:Whale");
    const sameItemMethods = [...currentGpActivities(snap, DEFAULT_ESTIMATOR_CONFIG)];
    expect(sameItemMethods.every((method) => !method.id.includes(":bank-food"))).toBe(true);

    // Discovered-only food is not treated as current stock when no renewable path exists.
    const noRenewable = thievingSnapshot();
    noRenewable.items["melvorD:Whale"] = {
      ...makeItem("melvorD:Whale", [], 1000),
      discovered: true,
      bankQty: 0,
    };
    const noPlan = selectCurrentFoodPlans(noRenewable, emptySimModifiers(), DEFAULT_ESTIMATOR_CONFIG);
    expect(noPlan.primary).toBeUndefined();
    expect(noPlan.bank).toBeUndefined();
    expect(noPlan.renewable).toBeUndefined();
  });

  it("rounds 297 HP down to 267 HP per serving at 90% Auto Eat efficiency for Thieving upkeep", () => {
    const snapshot = thievingSnapshot();
    snapshot.combat.autoEatEfficiencyPct = 90;
    const cakeId = "melvorD:Strawberry_Cake_Perfect";
    snapshot.skills["melvorD:Cooking"]!.masteryActions.push(
      makeAction({
        id: "melvorD:Strawberry_Cake",
        name: "Strawberry Cake",
        levelReq: 1,
        perfectProductId: cakeId,
        healsFor: 27,
      })
    );
    delete snapshot.items["melvorD:Whale"];
    snapshot.items[cakeId] = { ...makeItem(cakeId, [], 100), bankQty: 100 };

    const plain = [...currentGpActivities(snapshot, DEFAULT_ESTIMATOR_CONFIG)].find(
      (method) => method.id === "skill:melvorD:Thieving:melvorF:KNIGHT"
    );
    expect(plain?.inputs[cakeId]).toBeCloseTo(KNIGHT_EXPECTED_DAMAGE / 267, 9);
  });

  it("prices Thieving failure HP as food or unresolved demand and applies Auto Eat efficiency", () => {
    const unresolvedSnapshot = thievingSnapshot();
    delete unresolvedSnapshot.skills["melvorD:Cooking"];
    delete unresolvedSnapshot.items["melvorD:Whale"];
    const unresolved = [...currentGpActivities(unresolvedSnapshot, DEFAULT_ESTIMATOR_CONFIG)].find(
      (method) => method.id === "skill:melvorD:Thieving:melvorF:KNIGHT"
    );
    expect(unresolved).toBeUndefined();

    const efficient = thievingSnapshot();
    efficient.combat.autoEatEfficiencyPct = 60;
    const fed = [...currentGpActivities(efficient, DEFAULT_ESTIMATOR_CONFIG)].find(
      (method) => method.id === "skill:melvorD:Thieving:melvorF:KNIGHT"
    );
    expect(fed).toBeDefined();
    expect(fed!.inputs["melvorD:Whale"]).toBeCloseTo(KNIGHT_FOOD_PER_BATCH / 0.6, 9);

    const threshold = thievingSnapshot();
    threshold.combat.autoEatThresholdPct = 20;
    const manual = [...currentGpActivities(threshold, DEFAULT_ESTIMATOR_CONFIG)].find(
      (method) => method.id === "skill:melvorD:Thieving:melvorF:KNIGHT:manual"
    );
    expect(manual).toBeUndefined();
    const boosted = [...currentGpActivities(
      threshold,
      DEFAULT_ESTIMATOR_CONFIG,
      undefined,
      { ...emptySimModifiers(), autoEatBonusPct: 20 }
    )].find((method) => method.id === "skill:melvorD:Thieving:melvorF:KNIGHT");
    expect(boosted).toBeDefined();
    expect(boosted!.idleSafe).toBe(true);
  });

  it("respects affected filtering and additive modifiers for Thieving variants", () => {
    const snapshot = thievingSnapshot();
    const onlySummoning = [...currentGpActivities(
      snapshot,
      DEFAULT_ESTIMATOR_CONFIG,
      new Set(["melvorD:Summoning"])
    )].map((method) => method.id);
    expect(onlySummoning).toContain("skill:melvorD:Thieving:melvorF:KNIGHT:leprechaun-monkey");
    expect(onlySummoning).not.toContain("skill:melvorD:Thieving:melvorF:KNIGHT");

    const unrelated = [...currentGpActivities(
      snapshot,
      DEFAULT_ESTIMATOR_CONFIG,
      new Set(["melvorD:Agility"])
    )];
    expect(unrelated).toEqual([]);

    const upgraded = [...currentGpActivities(
      snapshot,
      DEFAULT_ESTIMATOR_CONFIG,
      undefined,
      { ...emptySimModifiers(), currencyGainPct: 30 }
    )].find((method) => method.id === "skill:melvorD:Thieving:melvorF:KNIGHT");
    expect(upgraded!.gp).toBeCloseTo(knightCurrency(1.6), 9);
  });

  it("extracts only the Fishing Pig+Octopus raw and cooked variant", () => {
    const summoning = makeSkill("melvorD:Summoning", "Summoning", 25, {
      masteryActions: [
        makeAction({
          id: "melvorF:Octopus",
          name: "Octopus",
          levelReq: 15,
          productId: "melvorF:Summoning_Familiar_Octopus",
          baseIntervalMs: 5000,
        }),
        makeAction({
          id: "melvorF:Pig",
          name: "Pig",
          levelReq: 25,
          productId: "melvorF:Summoning_Familiar_Pig",
          baseIntervalMs: 5000,
        }),
      ],
    });
    const fishing = makeSkill("melvorD:Fishing", "Fishing", 99, {
      masteryActions: [
        makeAction({
          id: "melvorD:Raw_Whale",
          name: "Raw Whale",
          levelReq: 95,
          baseIntervalMs: 6000,
          baseXp: 190,
          productId: "melvorD:Raw_Whale",
        }),
      ],
    });
    const cooking = makeSkill("melvorD:Cooking", "Cooking", 99, {
      masteryActions: [
        makeAction({
          id: "melvorD:Cooked_Whale",
          name: "Cooked Whale",
          levelReq: 95,
          productId: "melvorD:Cooked_Whale",
          inputs: [{ itemId: "melvorD:Raw_Whale", quantity: 1 }],
        }),
      ],
    });
    const items = {
      "melvorD:Raw_Whale": makeItem("melvorD:Raw_Whale", [], 500),
      "melvorD:Cooked_Whale": makeItem("melvorD:Cooked_Whale", [], 1000),
    };
    const snapshot = makeSnapshot(
      {
        "melvorD:Summoning": summoning,
        "melvorD:Fishing": fishing,
        "melvorD:Cooking": cooking,
      },
      items,
      {
        unlockedSummoningSynergies: ["melvorF:Octopus|melvorF:Pig"],
        skillCatalog: {
          fishingAreas: [
            {
              id: "melvorD:BarrenOcean",
              name: "Barren Ocean",
              isSecret: false,
              fishChance: 90,
              junkChance: 10,
              specialChance: 0,
              fishIds: ["melvorD:Raw_Whale"],
            },
          ],
          fishingSpecialWeights: [],
          miningGemWeights: [],
          herbloreTierMasteryLevels: [1, 20, 50, 90],
          summoningMarkLevels: [1, 6, 16, 31, 46, 61],
        },
      }
    );
    const methods = [...currentGpActivities(snapshot, DEFAULT_ESTIMATOR_CONFIG)];
    expect(methods.map((method) => method.id)).toEqual([
      "skill:melvorD:Fishing:melvorD:Raw_Whale:pig-octopus",
    ]);
    const variant = methods[0]!;
    expect(variant.outputs["melvorD:Raw_Whale"]).toBeCloseTo(1.004 * 0.9, 9);
    expect(variant.outputs["melvorD:Cooked_Whale"]).toBeCloseTo(0.75 * 0.9, 9);
    expect(variant.inputs).toEqual({
      "melvorF:Summoning_Familiar_Octopus": 2,
      "melvorF:Summoning_Familiar_Pig": 1,
    });
    expect(variant.xp["melvorD:Fishing"]).toBeCloseTo(190 * 0.9 + 0.1, 9);
    expect(variant.xp["melvorD:Summoning"]).toBeGreaterThan(0);
    expect(variant.hours).toBeCloseTo(6000 / 3_600_000, 9);
    expect(variant.gp).toBe(0);
    expect(variant.idleSafe).toBe(true);

    const affected = [...currentGpActivities(
      snapshot,
      DEFAULT_ESTIMATOR_CONFIG,
      new Set(["melvorD:Summoning"])
    )].map((method) => method.id);
    expect(affected).toEqual(["skill:melvorD:Fishing:melvorD:Raw_Whale:pig-octopus"]);
  });

  it("does not invent cooked fish when the raw fish has no cooking recipe", () => {
    const snapshot = thievingSnapshot();
    snapshot.skills["melvorD:Summoning"] = makeSkill("melvorD:Summoning", "Summoning", 25, {
      masteryActions: [
        makeAction({
          id: "melvorF:Octopus",
          name: "Octopus",
          levelReq: 15,
          productId: "melvorF:Summoning_Familiar_Octopus",
          baseIntervalMs: 5000,
        }),
        makeAction({
          id: "melvorF:Pig",
          name: "Pig",
          levelReq: 25,
          productId: "melvorF:Summoning_Familiar_Pig",
          baseIntervalMs: 5000,
        }),
      ],
    });
    snapshot.skills["melvorD:Fishing"] = makeSkill("melvorD:Fishing", "Fishing", 99, {
      masteryActions: [
        makeAction({
          id: "melvorD:Uncooked_Fish",
          name: "Uncooked Fish",
          levelReq: 1,
          baseIntervalMs: 1000,
          baseXp: 10,
          productId: "melvorD:Uncooked_Fish",
        }),
      ],
    });
    snapshot.items["melvorD:Uncooked_Fish"] = makeItem("melvorD:Uncooked_Fish", [], 10_000);
    snapshot.skillCatalog = {
      fishingAreas: [{
        id: "test:FishArea", name: "Fish Area", isSecret: false,
        fishChance: 100, junkChance: 0, specialChance: 0,
        fishIds: ["melvorD:Uncooked_Fish"],
      }],
      fishingSpecialWeights: [],
      miningGemWeights: [],
      herbloreTierMasteryLevels: [1, 20, 50, 90],
      summoningMarkLevels: [1, 6, 16, 31, 46, 61],
    };
    snapshot.unlockedSummoningSynergies = ["melvorF:Octopus|melvorF:Pig"];
    const variant = [...currentGpActivities(snapshot, DEFAULT_ESTIMATOR_CONFIG)].find((method) =>
      method.id.includes(":pig-octopus")
    );
    expect(variant).toBeDefined();
    expect(variant!.outputs).toEqual({ "melvorD:Uncooked_Fish": 1.004 });
  });

  it("extracts eligible Mining Gem Gloves variants with normalized real gem outputs", () => {
    const mining = makeSkill("melvorD:Mining", "Mining", 99, {
      masteryActions: [
        makeAction({
          id: "melvorD:Dragonite_Ore",
          name: "Dragonite",
          levelReq: 95,
          baseIntervalMs: 3000,
          baseXp: 150,
          productId: "melvorD:Dragonite_Ore",
          respawnMs: 120_000,
          category: "melvorD:Ore",
          giveGems: true,
        }),
        makeAction({
          id: "melvorD:Rune_Essence",
          name: "Rune Essence",
          levelReq: 1,
          baseIntervalMs: 3000,
          productId: "melvorD:Rune_Essence",
          giveGems: false,
        }),
      ],
    });
    const items = {
      "melvorD:Dragonite_Ore": makeItem("melvorD:Dragonite_Ore", [], 1),
      "melvorD:Topaz": makeItem(
        "melvorD:Topaz",
        [
          {
            kind: "skill",
            sourceId: "melvorD:Mining",
            sourceName: "Mining: Gem drop",
            probability: 0.01,
            quantity: 1,
          },
        ],
        350
      ),
      "melvorD:Sapphire": makeItem("melvorD:Sapphire", [], 350),
      "melvorD:Ruby": makeItem("melvorD:Ruby", [], 350),
      "melvorD:Emerald": makeItem("melvorD:Emerald", [], 350),
      "melvorD:Diamond": makeItem("melvorD:Diamond", [], 350),
    };
    const snapshot = makeSnapshot(
      { "melvorD:Mining": mining },
      items,
      {
        skillCatalog: {
          fishingAreas: [],
          fishingSpecialWeights: [],
          miningGemWeights: [
            { itemId: "melvorD:Topaz", weight: 20, totalWeight: 40 },
            { itemId: "melvorD:Sapphire", weight: 7, totalWeight: 40 },
            { itemId: "melvorD:Ruby", weight: 7, totalWeight: 40 },
            { itemId: "melvorD:Emerald", weight: 4, totalWeight: 40 },
            { itemId: "melvorD:Diamond", weight: 2, totalWeight: 40 },
          ],
          herbloreTierMasteryLevels: [1, 20, 50, 90],
          summoningMarkLevels: [1, 6, 16, 31, 46, 61],
        },
      }
    );
    const methods = [...currentGpActivities(snapshot, DEFAULT_ESTIMATOR_CONFIG)];
    expect(methods.map((method) => method.id)).toEqual([
      "skill:melvorD:Mining:melvorD:Dragonite_Ore:gem-gloves",
      "skill:melvorD:Mining:melvorD:Dragonite_Ore:mining-gloves",
    ]);
    const variant = methods[0]!;
    const doubling = 1;
    expect(variant.outputs["melvorD:Dragonite_Ore"]).toBeCloseTo(doubling, 9);
    expect(variant.outputs["melvorD:Topaz"]).toBeCloseTo(0.5 * doubling, 9);
    expect(variant.outputs["melvorD:Sapphire"]).toBeCloseTo(0.175 * doubling, 9);
    expect(variant.outputs["melvorD:Diamond"]).toBeCloseTo(0.05 * doubling, 9);
    expect(variant.gpCost).toBe(0);
    expect(variant.inputs).toEqual({ "charge:melvorD:Gem_Gloves": 1 });
    expect(variant.guaranteedOutputs).toEqual({ "melvorD:Dragonite_Ore": 1 });
    expect(variant.hours).toBeGreaterThan(0);

    // Rock mastery affects ore, not the separate gem roll.
    mining.masteryActions[0]!.masteryLevel = 99;
    const masteryVariant = [...currentGpActivities(snapshot, DEFAULT_ESTIMATOR_CONFIG)][0]!;
    expect(masteryVariant.outputs["melvorD:Dragonite_Ore"]).toBeCloseTo(1.15);
    expect(masteryVariant.outputs["melvorD:Topaz"]).toBeCloseTo(0.5);

    // A negative modifier can bring the charged normal chance below 100%.
    snapshot.globalModifiers.miningGemChanceBonusPct = -51;
    const reduced = [...currentGpActivities(snapshot, DEFAULT_ESTIMATOR_CONFIG)][0]!;
    expect(reduced.outputs["melvorD:Topaz"]).toBeCloseTo(0.25);
    mining.doublingPct = 20;
    const skillDouble = [...currentGpActivities(snapshot, DEFAULT_ESTIMATOR_CONFIG)][0]!;
    expect(skillDouble.outputs["melvorD:Topaz"]).toBeCloseTo(0.3);
    snapshot.globalModifiers.miningGemChanceBonusPct = -101;
    const zero = [...currentGpActivities(snapshot, DEFAULT_ESTIMATOR_CONFIG)][0]!;
    expect(zero.outputs["melvorD:Topaz"] ?? 0).toBe(0);
    snapshot.globalModifiers.miningGemChanceBonusPct = 25;
    const capped = [...currentGpActivities(snapshot, DEFAULT_ESTIMATOR_CONFIG)][0]!;
    expect(capped.outputs["melvorD:Topaz"]).toBeCloseTo(0.6);
    snapshot.globalModifiers.miningGemChanceBonusPct = 0;
    const miningGloves = [...currentGpActivities(snapshot, DEFAULT_ESTIMATOR_CONFIG)]
      .find((method) => method.id.endsWith(":mining-gloves"))!;
    expect(miningGloves.outputs["melvorD:Dragonite_Ore"]).toBeCloseTo(2.7);
    expect(miningGloves.outputs["melvorD:Topaz"]).toBeCloseTo(0.006);
    expect(miningGloves.inputs).toEqual({ "charge:melvorD:Mining_Gloves": 1 });
    expect(miningGloves.guaranteedOutputs).toEqual({ "melvorD:Dragonite_Ore": 2 });
    expect(miningGloves.inputs["charge:melvorD:Gem_Gloves"]).toBeUndefined();

    const affected = [...currentGpActivities(
      snapshot,
      DEFAULT_ESTIMATOR_CONFIG,
      new Set(["melvorD:Mining"])
    )].map((method) => method.id);
    expect(affected).toEqual([
      "skill:melvorD:Mining:melvorD:Dragonite_Ore:gem-gloves",
      "skill:melvorD:Mining:melvorD:Dragonite_Ore:mining-gloves",
    ]);
  });
});
