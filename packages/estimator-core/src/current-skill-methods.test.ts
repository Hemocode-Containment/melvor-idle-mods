import { describe, expect, it } from "vitest";
import { currentSkillMethods } from "./current-skill-methods.ts";
import { agilityCourseHasGap } from "./agility.ts";
import { emptySimModifiers } from "./mastery-sim.ts";
import { DEFAULT_ESTIMATOR_CONFIG } from "./types.ts";
import type {
  CompletionSnapshot,
  MasteryActionSnapshot,
  SkillSnapshot,
} from "./types.ts";

/** Builds a skill snapshot with neutral modifiers for focused enumerator tests. */
function makeSkill(id: string, name: string, overrides: Partial<SkillSnapshot> = {}): SkillSnapshot {
  return {
    id,
    name,
    level: 99,
    virtualLevel: 99,
    xp: 0,
    unlocked: true,
    isCombat: false,
    hasMastery: true,
    masteryPoolXp: 0,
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

/** Builds a mastery action with default timing and output fields for focused tests. */
function makeAction(
  id: string,
  name: string,
  overrides: Partial<MasteryActionSnapshot> = {}
): MasteryActionSnapshot {
  return {
    id,
    name,
    levelReq: 1,
    masteryLevel: 1,
    masteryXp: 0,
    baseIntervalMs: 3000,
    baseXp: 10,
    productQty: 1,
    inputs: [],
    ...overrides,
  };
}

/** Builds the minimal completion snapshot needed to enumerate current skilling methods. */
function makeSnapshot(
  skills: Record<string, SkillSnapshot>,
  overrides: Partial<CompletionSnapshot> = {}
): CompletionSnapshot {
  return {
    gamemodeId: "melvorD:Standard",
    gamemodeName: "Standard",
    isHardcore: false,
    isSupportedMode: true,
    hasExpansionsActive: false,
    gp: 0,
    slayerCoins: 0,
    skills,
    items: {},
    monsters: {},
    dungeons: {},
    pets: {},
    shopPurchasedIds: [],
    agilityBuiltObstacleIds: [],
    astrologyPurchasedLevels: {},
    summoningMarkCounts: Object.fromEntries((skills["melvorD:Summoning"]?.masteryActions ?? []).map((action) => [action.id, 1])),
    unlockedSummoningSynergies: [],
    townshipTasksCompleted: 0,
    townshipBuildingCount: 0,
    farmingPlotCount: 0,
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
    ...overrides,
  } as CompletionSnapshot;
}

/** Builds an unlocked Summoning skill around the supplied recipe actions. */
function summoningSkill(actions: MasteryActionSnapshot[], overrides: Partial<SkillSnapshot> = {}): SkillSnapshot {
  return makeSkill("melvorD:Summoning", "Summoning", {
    level: 99,
    masteryActions: actions,
    ...overrides,
  });
}

/** Builds a base Summoning tablet recipe with one shard input. */
function summoningAction(
  id: string,
  overrides: Record<string, unknown> = {}
): MasteryActionSnapshot {
  return makeAction(id, id.replace(/^.*:/, "").replace(/_/g, " "), {
    baseIntervalMs: 4850,
    baseXp: 5,
    productId: `${id}_Tablet`,
    productQty: 25,
    inputs: [{ itemId: "melvorF:Summoning_Shard_Red", quantity: 6 }],
    ...overrides,
  });
}

describe("currentSkillMethods", () => {
  it("prices Summoning shards and non-shards at their own mastery and pool thresholds", () => {
    const tablet = summoningAction("melvorF:Mole", {
      masteryLevel: 50, tier: 1, nonShardOptions: [{ itemId: "melvorD:Ore", quantity: 10 }],
      inputs: [{ itemId: "melvorF:Summoning_Shard_Green", quantity: 6 }],
    });
    const skill = summoningSkill([tablet], { masteryPoolXp: 3_125_000 });
    const snapshot = makeSnapshot({ [skill.id]: skill }, {
      items: { "melvorD:Ore": { id: "melvorD:Ore", name: "Ore", discovered: true,
        bankQty: 0, equipped: false, sellsForGp: 100, type: "Item", category: "Ore", sources: [] } },
    } as Partial<CompletionSnapshot>);
    const method = [...currentSkillMethods(snapshot, DEFAULT_ESTIMATOR_CONFIG)][0]!;
    expect(method.firstBatchInputs).toEqual({
      "melvorF:Summoning_Shard_Green": 4, "melvorD:Ore": 8,
    });
    expect(method.guaranteedOutputs).toEqual({ "melvorF:Mole_Tablet": 25 });
  });
  it("applies the equipped Pig and Monkey synergy to dragonhide costs and usage only", () => {
    const body = makeAction("melvorF:Red_Dhide_Body", "Red Body", {
      category: "melvorF:Dragonhide",
      productId: "melvorD:Red_Dhide_Body",
      inputs: [{ itemId: "melvorD:Red_Dragonhide", quantity: 3 }],
    });
    const vambraces = makeAction("melvorF:Red_Dhide_Vambraces", "Red Vambraces", {
      category: "melvorF:Dragonhide",
      inputs: [{ itemId: "melvorD:Red_Dragonhide", quantity: 1 }],
    });
    const jewellery = makeAction("melvorF:Gold_Ring", "Gold Ring", {
      category: "melvorF:Jewellery",
      inputs: [{ itemId: "melvorD:Gold_Bar", quantity: 1 }],
    });
    const crafting = makeSkill("melvorD:Crafting", "Crafting", {
      preservationPct: 20,
      masteryActions: [body, vambraces, jewellery],
    });
    const summoning = summoningSkill([
      summoningAction("melvorF:Monkey", { levelReq: 55, productId: "melvorF:Summoning_Familiar_Monkey" }),
      summoningAction("melvorF:Pig", { levelReq: 25, productId: "melvorF:Summoning_Familiar_Pig" }),
    ]);
    const key = "melvorF:Monkey|melvorF:Pig";
    const snapshot = makeSnapshot(
      { [crafting.id]: crafting, [summoning.id]: summoning },
      { activeSummoningSynergyKey: key, unlockedSummoningSynergies: [key] }
    );
    snapshot.globalModifiers.summoningChargePreservationPct = 25;
    const get = (id: string) => [...currentSkillMethods(snapshot, DEFAULT_ESTIMATOR_CONFIG)]
      .find((method) => method.id === `skill:melvorD:Crafting:${id}`)!;
    const active = get(body.id);
    expect(active.firstBatchInputs).toEqual({ "melvorD:Red_Dragonhide": 2 });
    expect(active.inputs["melvorD:Red_Dragonhide"]).toBeCloseTo(2 * (1 - 0.202));
    expect(active.inputs["melvorF:Summoning_Familiar_Monkey"]).toBe(1.5);
    expect(active.inputs["melvorF:Summoning_Familiar_Pig"]).toBe(0.75);
    expect(active.xp["melvorD:Summoning"]).toBeGreaterThan(0);
    expect(body.inputs[0]!.quantity).toBe(3);
    expect(get(vambraces.id).firstBatchInputs).toEqual({ "melvorD:Red_Dragonhide": 1 });
    expect(get(jewellery.id).firstBatchInputs).toEqual({ "melvorD:Gold_Bar": 1 });
    expect(get(jewellery.id).inputs["melvorF:Summoning_Familiar_Pig"]).toBeUndefined();

    snapshot.activeSummoningSynergyKey = undefined;
    expect(get(body.id).firstBatchInputs).toEqual({ "melvorD:Red_Dragonhide": 3 });
    expect(get(body.id).inputs["melvorF:Summoning_Familiar_Pig"]).toBeUndefined();

    snapshot.activeSummoningSynergyKey = key;
    snapshot.unlockedSummoningSynergies = [];
    expect(get(body.id).firstBatchInputs).toEqual({ "melvorD:Red_Dragonhide": 3 });
  });

  it("emits exclusive Summoning tablet alternatives and applies live discounts once", () => {
    const snapshot = makeSnapshot(
      {
        "melvorD:Summoning": summoningSkill(
          [
            summoningAction("melvorF:Leprechaun", {
              masteryLevel: 50,
              inputs: [{ itemId: "melvorF:Summoning_Shard_Red", quantity: 6 }],
              currencyCosts: [{ currencyId: "melvorD:GP", quantity: 1000 }],
              nonShardOptions: [],
              summoningCostModifiers: {
                shardCostReductionPct: 10,
                nonShardCostReductionPct: 25,
                flatShardCost: -1,
              },
            }),
            summoningAction("melvorF:Monkey", {
              masteryLevel: 20,
              inputs: [{ itemId: "melvorF:Summoning_Shard_Green", quantity: 8 }],
              nonShardOptions: [
                { itemId: "melvorD:Banana", quantity: 10 },
                { itemId: "melvorD:Shark", quantity: 2 },
              ],
              summoningCostModifiers: {
                shardCostReductionPct: 20,
                nonShardCostReductionPct: 20,
                flatShardCost: 0,
              },
            }),
          ],
          { preservationPct: 25 }
        ),
      },
      {
        items: {
          "melvorD:Banana": {
            id: "melvorD:Banana",
            name: "Banana",
            discovered: true,
            bankQty: 0,
            equipped: false,
            sellsForGp: 100,
            type: "Item",
            category: "Food",
            sources: [],
          },
          "melvorD:Shark": {
            id: "melvorD:Shark",
            name: "Shark",
            discovered: true,
            bankQty: 0,
            equipped: false,
            sellsForGp: 500,
            type: "Item",
            category: "Food",
            sources: [],
          },
        } as CompletionSnapshot["items"],
      }
    );
    const methods = [...currentSkillMethods(snapshot, DEFAULT_ESTIMATOR_CONFIG)];
    const lep = methods.find((method) => method.id === "skill:melvorD:Summoning:melvorF:Leprechaun:none");
    expect(lep).toBeUndefined();
    const summoning = snapshot.skills["melvorD:Summoning"]!;
    summoning.preservationPct = 0;
    const unpreserved = [...currentSkillMethods(snapshot, DEFAULT_ESTIMATOR_CONFIG)]
      .find((method) => method.id === "skill:melvorD:Summoning:melvorF:Leprechaun:none")!;
    expect(unpreserved.inputs).toEqual({ "melvorF:Summoning_Shard_Red": 5 });
    expect(unpreserved.firstBatchInputs).toEqual({ "melvorF:Summoning_Shard_Red": 5 });
    expect(unpreserved.gpCost).toBe(750);
    expect(unpreserved.outputs["melvorF:Leprechaun_Tablet"]).toBe(25);
    summoning.preservationPct = 25;

    const monkey = methods
      .filter((method) => method.id.includes("melvorF:Monkey:"))
      .sort((a, b) => a.id.localeCompare(b.id));
    expect(monkey).toHaveLength(2);
    expect(monkey[0]!.id).toBe("skill:melvorD:Summoning:melvorF:Monkey:melvorD:Banana");
    expect(monkey[0]!.inputs).toEqual({
      "melvorF:Summoning_Shard_Green": 5.25,
      "melvorD:Banana": 6,
    });
    expect(monkey[0]!.firstBatchInputs).toEqual({
      "melvorF:Summoning_Shard_Green": 7,
      "melvorD:Banana": 8,
    });
    expect(monkey[1]!.id).toBe("skill:melvorD:Summoning:melvorF:Monkey:melvorD:Shark");
    expect(monkey[1]!.inputs).toEqual({
      "melvorF:Summoning_Shard_Green": 5.25,
      "melvorD:Shark": 1.5,
    });
    expect(monkey[1]!.firstBatchInputs).toEqual({
      "melvorF:Summoning_Shard_Green": 7,
      "melvorD:Shark": 2,
    });
  });

  it("requires the corresponding Summoning mark before offering a tablet craft", () => {
    const missing = makeSnapshot({
      "melvorD:Summoning": summoningSkill([
        summoningAction("melvorF:Pig", { nonShardOptions: [] }),
      ]),
    }, { summoningMarkCounts: {} });
    expect([...currentSkillMethods(missing, DEFAULT_ESTIMATOR_CONFIG)]).toEqual([]);
    const id = "melvorF:Monkey";
    const snapshot = makeSnapshot({
      "melvorD:Summoning": summoningSkill([
        summoningAction(id, { nonShardOptions: [{ itemId: "melvorD:Banana", quantity: 3 }] }),
      ]),
    }, { summoningMarkCounts: { [id]: 0 } });
    expect([...currentSkillMethods(snapshot, DEFAULT_ESTIMATOR_CONFIG)]).toEqual([]);
    snapshot.summoningMarkCounts[id] = 1;
    expect([...currentSkillMethods(snapshot, DEFAULT_ESTIMATOR_CONFIG)][0]?.outputs).toEqual({
      [`${id}_Tablet`]: 25,
    });
  });

  it("skips unknown tablet inputs, locked Cooking categories and inaccessible Fishing areas", () => {
    const snapshot = makeSnapshot(
      {
        "melvorD:Summoning": summoningSkill([
          summoningAction("melvorF:Unknown", { nonShardOptions: undefined }),
        ]),
        "melvorD:Cooking": makeSkill("melvorD:Cooking", "Cooking", {
          masteryActions: [
            makeAction("melvorD:Bread", "Bread", {
              category: "melvorD:Furnace",
              cookingBaseSuccessPct: 70,
              baseIntervalMs: 2000,
              productId: "melvorD:Bread",
              inputs: [{ itemId: "melvorD:Dough", quantity: 1 }],
            }),
          ],
        }),
        "melvorD:Fishing": makeSkill("melvorD:Fishing", "Fishing", {
          masteryActions: [
            makeAction("melvorD:Raw_Magic_Fish", "Raw Magic Fish", {
              productId: "melvorD:Raw_Magic_Fish",
            }),
          ],
        }),
      },
      {
        items: {
          "melvorD:Message_In_A_Bottle": {
            id: "melvorD:Message_In_A_Bottle",
            name: "Message in a Bottle",
            discovered: true,
            bankQty: 1,
            equipped: false,
            sellsForGp: 0,
            type: "Special",
            category: "Fishing",
            sources: [],
          },
        } as CompletionSnapshot["items"],
        skillCatalog: {
          fishingAreas: [
            {
              id: "melvorD:SecretArea",
              name: "Secret Area",
              isSecret: true,
              fishChance: 95,
              junkChance: 0,
              specialChance: 5,
              fishIds: ["melvorD:Raw_Magic_Fish"],
            },
          ],
          fishingSpecialWeights: [],
          miningGemWeights: [],
          herbloreTierMasteryLevels: [1, 20, 50, 90],
          summoningMarkLevels: [1, 6, 16, 31, 46, 61],
        },
        shopCatalog: [
          {
            id: "melvorD:Basic_Furnace",
            name: "Basic Furnace",
            gpCost: 0,
            scCost: 0,
            itemCosts: [],
            containsItemIds: [],
            modifiers: [{ modifierId: "melvorD:perfectCookChance", value: 1, categoryId: "melvorD:Furnace" }],
          },
        ],
        shopPurchasedIds: [],
      }
    );
    let methods = [...currentSkillMethods(snapshot, DEFAULT_ESTIMATOR_CONFIG)];
    expect(methods.some((method) => method.id.includes("melvorF:Unknown"))).toBe(false);
    expect(methods.some((method) => method.id.includes("melvorD:Summoning"))).toBe(false);
    expect(methods.some((method) => method.id === "skill:melvorD:Cooking:melvorD:Bread")).toBe(false);
    expect(methods.some((method) => method.id === "skill:melvorD:Fishing:melvorD:Raw_Magic_Fish")).toBe(false);

    const unlocked = makeSnapshot(snapshot.skills, {
      ...snapshot,
      shopPurchasedIds: ["melvorD:Basic_Furnace"],
      fishingSecretAreaUnlocked: true,
    });
    methods = [...currentSkillMethods(unlocked, DEFAULT_ESTIMATOR_CONFIG)];
    expect(methods.some((method) => method.id === "skill:melvorD:Cooking:melvorD:Bread")).toBe(true);
    expect(methods.some((method) => method.id === "skill:melvorD:Fishing:melvorD:Raw_Magic_Fish")).toBe(true);
  });

  it("accounts for Pig+Mole on active Cooking failures and consumes tablets", () => {
    const key = "melvorF:Mole|melvorF:Pig";
    const snapshot = makeSnapshot({
      "melvorD:Cooking": makeSkill("melvorD:Cooking", "Cooking", {
        doublingPct: 100,
        masteryActions: [
          makeAction("melvorD:Salmon", "Salmon", {
            baseXp: 40, productId: "melvorD:Salmon", successChancePct: 70.6,
            inputs: [{ itemId: "melvorD:Raw_Salmon", quantity: 1 }],
          }),
          makeAction("melvorD:Bread", "Bread", {
            baseXp: 13, productId: "melvorD:Bread", successChancePct: 75,
            productQty: 3, perfectProductId: "melvorD:Bread_Perfect", perfectChancePct: 20,
          }),
        ],
      }),
      "melvorD:Summoning": summoningSkill([
        summoningAction("melvorF:Pig", { levelReq: 25, productId: "melvorF:Summoning_Familiar_Pig" }),
        summoningAction("melvorF:Mole", { levelReq: 5, productId: "melvorF:Summoning_Familiar_Mole" }),
      ]),
    }, { activeSummoningSynergyKey: key, unlockedSummoningSynergies: [key] });

    const extra = emptySimModifiers();
    extra.successfulCookChancePct = 10;
    const methods = [...currentSkillMethods(snapshot, DEFAULT_ESTIMATOR_CONFIG, new Set(["melvorD:Cooking"]), extra)];
    const salmon = methods.find((method) => method.id.endsWith(":Salmon"))!;
    expect(salmon.outputs["melvorD:Salmon"]).toBeCloseTo(1.5);
    expect(salmon.outputs["melvorD:Coal_Ore"]).toBeCloseTo(25);
    expect(salmon.xp["melvorD:Cooking"]).toBeCloseTo(30.25);
    expect(salmon.inputs["melvorF:Summoning_Familiar_Pig"]).toBe(2);
    expect(salmon.inputs["melvorF:Summoning_Familiar_Mole"]).toBe(1);
    expect(salmon.firstBatchInputs?.["melvorF:Summoning_Familiar_Pig"]).toBe(2);
    expect(salmon.firstBatchInputs?.["melvorF:Summoning_Familiar_Mole"]).toBe(1);
    expect(salmon.xp["melvorD:Summoning"]).toBeCloseTo(3 * (2 * 250 / 35 + 50 / 15));
    const bread = methods.find((method) => method.id.endsWith(":Bread"))!;
    expect(bread.outputs["melvorD:Coal_Ore"]).toBeCloseTo(25);
    expect(bread.outputs["melvorD:Bread"]).toBeCloseTo(3.6);
    expect(bread.outputs["melvorD:Bread_Perfect"]).toBeCloseTo(0.9);

    const belowCap = [...currentSkillMethods(snapshot, DEFAULT_ESTIMATOR_CONFIG, new Set(["melvorD:Cooking"]))]
      .find((method) => method.id.endsWith(":Salmon"))!;
    expect(belowCap.outputs["melvorD:Coal_Ore"]).toBeCloseTo(29.4);
    expect(belowCap.xp["melvorD:Cooking"]).toBeCloseTo(28.534);
    snapshot.globalModifiers.summoningChargePreservationPct = 25;
    const preserved = [...currentSkillMethods(snapshot, DEFAULT_ESTIMATOR_CONFIG, new Set(["melvorD:Cooking"]))]
      .find((method) => method.id.endsWith(":Salmon"))!;
    expect(preserved.inputs["melvorF:Summoning_Familiar_Pig"]).toBe(1.5);
    expect(preserved.inputs["melvorF:Summoning_Familiar_Mole"]).toBe(0.75);
    expect(preserved.outputs["melvorD:Coal_Ore"]).toBeCloseTo(29.4);
    snapshot.activeSummoningSynergyKey = undefined;
    const inactive = [...currentSkillMethods(snapshot, DEFAULT_ESTIMATOR_CONFIG, new Set(["melvorD:Cooking"]), extra)]
      .find((method) => method.id.endsWith(":Salmon"))!;
    expect(inactive.outputs["melvorD:Coal_Ore"]).toBeUndefined();
    expect(inactive.inputs["melvorF:Summoning_Familiar_Pig"]).toBeUndefined();
    expect(inactive.outputs["melvorD:Salmon"]).toBeCloseTo(1.612);
  });

  it("supports Cooking success/perfect outputs and Barbarian Fishing Strength XP", () => {
    const snapshot = makeSnapshot(
      {
        "melvorD:Cooking": makeSkill("melvorD:Cooking", "Cooking", {
          masteryActions: [
            makeAction("melvorD:Shrimp", "Shrimp", {
              category: "melvorD:Fire",
              baseIntervalMs: 2000,
              baseXp: 5,
              productId: "melvorD:Shrimp",
              perfectProductId: "melvorD:Shrimp_Perfect",
              perfectChancePct: 20,
              successChancePct: 50,
              inputs: [{ itemId: "melvorD:Raw_Shrimp", quantity: 1 }],
            }),
          ],
        }),
        "melvorD:Fishing": makeSkill("melvorD:Fishing", "Fishing", {
          level: 20,
          masteryActions: [
            makeAction("melvorD:Leaping_Trout", "Leaping Trout", {
              baseIntervalMs: 6000,
              baseXp: 20,
              productId: "melvorD:Leaping_Trout",
            }),
          ],
        }),
        "melvorD:Strength": makeSkill("melvorD:Strength", "Strength", { isCombat: true }),
      },
      {
        items: {
          "melvorD:Burnt_Shrimp": {
            id: "melvorD:Burnt_Shrimp",
            name: "Burnt Shrimp",
            discovered: true,
            bankQty: 0,
            equipped: false,
            sellsForGp: 1,
            type: "Item",
            category: "Food",
            sources: [],
          },
        } as CompletionSnapshot["items"],
        skillCatalog: {
          fishingAreas: [
            {
              id: "melvorD:BarbarianFishing",
              name: "Barbarian Fishing",
              isSecret: false,
              fishChance: 100,
              junkChance: 0,
              specialChance: 0,
              fishIds: ["melvorD:Leaping_Trout"],
            },
          ],
          fishingSpecialWeights: [],
          miningGemWeights: [],
          herbloreTierMasteryLevels: [1, 20, 50, 90],
          summoningMarkLevels: [1, 6, 16, 31, 46, 61],
        },
      }
    );
    const methods = [...currentSkillMethods(snapshot, DEFAULT_ESTIMATOR_CONFIG)];
    const cooking = methods.find((method) => method.id === "skill:melvorD:Cooking:melvorD:Shrimp")!;
    expect(cooking.outputs["melvorD:Shrimp"]).toBeCloseTo(0.4, 9);
    expect(cooking.outputs["melvorD:Shrimp_Perfect"]).toBeCloseTo(0.1, 9);
    expect(cooking.outputs["melvorD:Burnt_Shrimp"]).toBeUndefined();
    expect(cooking.xp["melvorD:Cooking"]).toBeCloseTo(3, 9);

    const fishing = methods.find(
      (method) => method.id === "skill:melvorD:Fishing:melvorD:Leaping_Trout"
    )!;
    expect(fishing.xp["melvorD:Fishing"]).toBeCloseTo(20, 9);
    expect(fishing.xp["melvorD:Strength"]).toBeCloseTo(10, 9);
    expect(fishing.outputs["melvorD:Leaping_Trout"]).toBeCloseTo(1.004, 9);
  });

  it("selects concurrent Woodcutting trees and retains every selected log ID", () => {
    const snapshot = makeSnapshot(
      {
        "melvorD:Woodcutting": makeSkill("melvorD:Woodcutting", "Woodcutting", {
          masteryActions: [
            makeAction("melvorD:Normal_Tree", "Normal Tree", {
              baseIntervalMs: 3000,
              baseXp: 10,
              productId: "melvorD:Normal_Logs",
            }),
            makeAction("melvorD:Oak_Tree", "Oak Tree", {
              levelReq: 10,
              baseIntervalMs: 6000,
              baseXp: 25,
              productId: "melvorD:Oak_Logs",
            }),
          ],
        }),
      },
      {
        globalModifiers: {
          ...makeSnapshot({}).globalModifiers,
          woodcuttingTreeLimit: 2,
        },
      }
    );
    const methods = [...currentSkillMethods(snapshot, DEFAULT_ESTIMATOR_CONFIG)].filter((method) =>
      method.id.startsWith("skill:melvorD:Woodcutting:")
    );
    const combo = methods.find(
      (method) =>
        method.outputs["melvorD:Normal_Logs"] !== undefined &&
        method.outputs["melvorD:Oak_Logs"] !== undefined
    );
    expect(combo).toBeDefined();
    expect(combo!.hours).toBeCloseTo(6 / 3600, 9);
    expect(combo!.xp["melvorD:Woodcutting"]).toBeCloseTo(35, 9);
    expect(combo!.outputs["melvorD:Normal_Logs"]).toBeCloseTo(1, 9);
    expect(combo!.outputs["melvorD:Oak_Logs"]).toBeCloseTo(1, 9);
    expect(combo!.guaranteedOutputs).toEqual({ "melvorD:Normal_Logs": 1, "melvorD:Oak_Logs": 1 });
    expect(combo!.masteryByAction?.["melvorD:Normal_Tree"]).toBeGreaterThan(0);
    expect(combo!.masteryByAction?.["melvorD:Oak_Tree"]).toBeGreaterThan(0);
  });

  it("runs the complete built Agility course as one sequential cycle", () => {
    const snapshot = makeSnapshot(
      {
        "melvorD:Agility": makeSkill("melvorD:Agility", "Agility", {
          masteryModifiedIntervalMs: 99_000,
          masteryActions: [
            makeAction("melvorF:CargoNet", "Cargo Net", { baseIntervalMs: 4000, baseXp: 8 }),
            makeAction("melvorF:RopeSwing", "Rope Swing", { baseIntervalMs: 6000, baseXp: 12 }),
          ],
        }),
      },
      {
        agilityBuiltObstacleIds: ["melvorF:CargoNet", "melvorF:RopeSwing"],
        agilityCatalog: {
          obstacles: [
            {
              id: "melvorF:CargoNet",
              name: "Cargo Net",
              category: 0,
              level: 1,
              baseIntervalMs: 4000,
              baseXp: 8,
              gpReward: 4,
              liveGpCost: 0,
              liveItemCosts: [],
              modifiers: [],
            },
            {
              id: "melvorF:RopeSwing",
              name: "Rope Swing",
              category: 1,
              level: 1,
              baseIntervalMs: 6000,
              baseXp: 12,
              gpReward: 6,
              liveGpCost: 0,
              liveItemCosts: [],
              modifiers: [],
            },
          ],
          pillars: [],
        },
      }
    );
    const agility = [
      ...currentSkillMethods(snapshot, DEFAULT_ESTIMATOR_CONFIG),
    ].find((method) => method.id === "skill:melvorD:Agility:built-course");
    expect(agility).toBeDefined();
    expect(agility!.hours).toBeCloseTo(10 / 3600, 9);
    expect(agility!.xp["melvorD:Agility"]).toBeCloseTo(20, 9);
    expect(agility!.gp).toBeCloseTo(10, 9);
    expect(agility!.skillPetRolls).toHaveLength(2);
    expect(agility!.masteryByAction?.["melvorF:CargoNet"]).toBeGreaterThan(0);
    expect(agility!.masteryByAction?.["melvorF:RopeSwing"]).toBeGreaterThan(0);
    const [first, second] = agility!.agilityObstacles!;
    expect(first).toMatchObject({
      hours: 4 / 3600, xp: { "melvorD:Agility": 8 }, gp: 4, guaranteedGp: 4,
      masteryByAction: { "melvorF:CargoNet": agility!.masteryByAction!["melvorF:CargoNet"] },
    });
    expect(second).toMatchObject({
      hours: 6 / 3600, xp: { "melvorD:Agility": 12 }, gp: 6, guaranteedGp: 6,
      masteryByAction: { "melvorF:RopeSwing": agility!.masteryByAction!["melvorF:RopeSwing"] },
    });
    expect(first!.skillPetRolls).toHaveLength(1);
    expect(second!.skillPetRolls).toHaveLength(1);
    expect(first!.masteryByAction!["melvorF:CargoNet"]! /
      second!.masteryByAction!["melvorF:RopeSwing"]!).toBeCloseTo(4 / 6, 9);

    // Catalog iteration order must never change the course order.
    snapshot.agilityCatalog!.obstacles.reverse();
    const reversed = [...currentSkillMethods(snapshot, DEFAULT_ESTIMATOR_CONFIG)]
      .find((method) => method.id === "skill:melvorD:Agility:built-course")!;
    expect(reversed.agilityObstacles!.map((event) => event.setup[0])).toEqual(["Cargo Net", "Rope Swing"]);
    snapshot.agilityCatalog!.obstacles.reverse();

    snapshot.globalModifiers.currencyGainPct = 20;
    Object.assign(snapshot.skills["melvorD:Agility"]!.masteryActions[0]!, {
      agilityGpGainPct: 10,
      agilityFlatGp: 3,
    });
    const boosted = [...currentSkillMethods(snapshot, DEFAULT_ESTIMATOR_CONFIG)]
      .find((method) => method.id === "skill:melvorD:Agility:built-course")!;
    expect(boosted.gp).toBe(15); // floor(4 * 1.3) + 3 + floor(6 * 1.2)

    // The pool bonus changes after the crossing; it is applied before rounding.
    const skill = snapshot.skills["melvorD:Agility"]!;
    for (const action of skill.masteryActions) action.capturedPoolPct = 0;
    skill.masteryPoolXp = skill.baseMasteryPoolCap / 4;
    snapshot.agilityCatalog!.obstacles[1]!.gpReward = 41;
    const pool25 = [...currentSkillMethods(snapshot, DEFAULT_ESTIMATOR_CONFIG)]
      .find((method) => method.id === "skill:melvorD:Agility:built-course")!;
    expect(pool25.agilityObstacles![1]!.gp).toBe(Math.floor(41 * 1.3));
    skill.masteryPoolXp = 0;
    snapshot.agilityCatalog!.obstacles[1]!.gpReward = 6;

    // A later built obstacle stays owned but is not run past an empty slot.
    snapshot.agilityCatalog!.obstacles[1]!.category = 2;
    expect(agilityCourseHasGap(snapshot)).toBe(true);
    const gap = [...currentSkillMethods(snapshot, DEFAULT_ESTIMATOR_CONFIG)]
      .find((method) => method.id === "skill:melvorD:Agility:built-course")!;
    expect(gap.skillPetRolls).toHaveLength(1);
    expect(gap.agilityObstacles).toHaveLength(1);
    expect(gap.agilityObstacles![0]!.xp["melvorD:Agility"]).toBe(8);
    expect(gap.xp["melvorD:Agility"]).toBe(8);
    snapshot.agilityCatalog!.obstacles[1]!.category = 1;
    expect(agilityCourseHasGap(snapshot)).toBe(false);
    snapshot.agilityCatalog!.pillars = [{ id: "melvorF:Pillar", name: "Pillar", level: 99,
      liveGpCost: 0, liveItemCosts: [], modifiers: [] }];
    snapshot.agilityBuiltPillarId = "melvorF:Pillar";
    expect(agilityCourseHasGap(snapshot)).toBe(true);
  });

  it("reports the controlled immediate planting as a one-shot funded method", () => {
    const farm = makeSkill("melvorD:Farming", "Farming", {
      level: 1,
      masteryActions: [makeAction("melvorD:Potatoes", "Potatoes", {
        category: "melvorD:Allotment", baseIntervalMs: 7_200_000, growthMs: 7_200_000, baseXp: 8,
        productId: "melvorD:Potatoes", seedItemId: "melvorD:Potato_Seed", seedCostQty: 3,
        inputs: [{ itemId: "melvorD:Potato_Seed", quantity: 3 }],
      })],
    });
    const item = (id: string, bankQty: number) => ({
      id, name: id, bankQty, discovered: true, equipped: false, sellsForGp: 0, type: "", category: "", sources: [],
    });
    const snapshot = makeSnapshot({ [farm.id]: farm }, {
      lockedItemIds: [],
      standardPlantingCost: true,
      items: {
        "melvorD:Potato_Seed": item("melvorD:Potato_Seed", 3),
        "melvorD:Compost": item("melvorD:Compost", 5),
      },
      townshipCatalog: { townHallMaxUpgrades: 0, townHallGpCost: 0, incompleteTasksCount: 0, incompleteTasks: [] },
      farmingSavedPlots: [{ id: "melvorD:AllotmentPlot1", state: 1, compostLevel: 0, growthSeconds: 0 }],
    });
    const getMethod = () => [...currentSkillMethods(snapshot, DEFAULT_ESTIMATOR_CONFIG)]
      .find((method) => method.id === "skill:melvorD:Farming:saved:melvorD:AllotmentPlot1");
    expect(getMethod()).toMatchObject({
      name: "Farming: Plant melvorD:AllotmentPlot1", hours: 0,
      inputs: { "melvorD:Potato_Seed": 3, "melvorD:Compost": 5 },
      xp: { "melvorD:Farming": 8 }, outputs: {},
    });
    snapshot.lockedItemIds = ["melvorD:Compost"];
    expect(getMethod()).toBeUndefined();
    snapshot.lockedItemIds = [];
    snapshot.farmingSavedPlots![0] = { id: "melvorD:AllotmentPlot1", state: 3,
      plantedId: "melvorD:Potatoes", compostId: "melvorD:Compost", compostLevel: 100, growthSeconds: 7200 };
    expect(getMethod()).toMatchObject({
      name: "Farming: Harvest melvorD:AllotmentPlot1", xp: { "melvorD:Farming": 88 },
      inputs: { "melvorD:Potato_Seed": 3, "melvorD:Compost": 5 }, outputs: { "melvorD:Potatoes": 10 },
    });
  });

  it("prices only the first Farming payout before mastery can change and yields an hourly Township tick", () => {
    const farm = makeSkill("melvorD:Farming", "Farming", {
      level: 75,
      masteryActions: [
        makeAction("melvorD:Potatoes", "Potatoes", {
          category: "melvorD:Allotment",
          baseIntervalMs: 7_200_000,
          growthMs: 7_200_000,
          baseXp: 8,
          productId: "melvorD:Potatoes",
          productQty: 5,
          seedItemId: "melvorD:Potato_Seed",
          seedCostQty: 3,
          inputs: [{ itemId: "melvorD:Potato_Seed", quantity: 3 }],
        }),
      ],
    });
    const township = makeSkill("melvorD:Township", "Township", {
      level: 80,
      hasMastery: false,
    });
    const snapshot = makeSnapshot(
      { "melvorD:Farming": farm, "melvorD:Township": township },
      {
        farmingPlotCount: 12,
        farmingPlotsByCategory: { allotment: 12, herb: 0, tree: 0 },
        farmingEmptyPlotsByCategory: { allotment: 12, herb: 0, tree: 0 },
        farmingCatalog: {
          plotUnlockLevels: {
            allotment: [1, 1, 1, 10, 20, 30, 40, 50, 60, 70, 80, 90],
            herb: [5, 5, 15, 35, 45, 55, 65, 75, 85],
            tree: [15, 30, 60, 80],
          },
          categories: {
            "melvorD:Allotment": {
              masteryXPDivider: 3,
              returnSeeds: true,
              scaleXPWithQuantity: true,
              harvestMultiplier: 2,
            },
          },
          composts: [],
        },
        townshipPopulation: 10_000,
        townshipGpPerHour: 500,
        townshipCatalog: { townHallMaxUpgrades: 8, townHallGpCost: 100_000_000,
          incompleteTasksCount: 0, educationPct: 50 },
        globalModifiers: {
          ...makeSnapshot({}).globalModifiers,
          farmingCropsCannotDiePct: 100,
        },
      }
    );
    const methods = [...currentSkillMethods(snapshot, DEFAULT_ESTIMATOR_CONFIG)];
    const farmMethod = methods.find((method) => method.id === "skill:melvorD:Farming:melvorD:Potatoes")!;
    expect(farmMethod.lane).toBe("passive");
    expect(farmMethod.hours).toBeCloseTo(2, 9);
    expect(farmMethod.activityHours).toBeGreaterThan(0);
    expect(farmMethod.activityHours).toBeLessThan(0.25);
    expect(farmMethod.outputs["melvorD:Potatoes"]).toBe(10);
    expect(farmMethod.inputs["melvorD:Potato_Seed"]).toBe(3);
    expect(farmMethod.firstBatchInputs?.["melvorD:Potato_Seed"]).toBe(3);
    expect(farmMethod.plantingXp?.["melvorD:Farming"]).toBe(8);
    expect(farmMethod.masteryByAction?.["melvorD:Potatoes"]).toBeGreaterThan(0);
    expect(farmMethod.progressionBlocker).toContain("funded seed replacement");

    const tick = methods.find((method) => method.id === "skill:melvorD:Township:tick")!;
    expect(tick.lane).toBe("passive");
    expect(tick.hours).toBe(1);
    expect(tick.gp).toBe(0);
    expect(tick.xp["melvorD:Township"]).toBeCloseTo(10_000, 9);
    expect(tick.activityHours).toBeCloseTo(0.0005, 9);
    expect(tick.progressionBlocker).toContain("repairs");

    const onlyFarm = [...currentSkillMethods(snapshot, DEFAULT_ESTIMATOR_CONFIG, new Set([farm.id]))];
    expect(onlyFarm.every((method) => method.sourceId === "melvorD:Farming")).toBe(true);
    expect(onlyFarm).toHaveLength(1);
  });

  it("enumerates every Arrow Shaft log alternative with that log's cost and output multiplier", () => {
    const snapshot = makeSnapshot(
      {
        "melvorD:Fletching": makeSkill("melvorD:Fletching", "Fletching", {
          preservationPct: 25,
          masteryActions: [
            makeAction("melvorF:Arrow_Shafts", "Arrow Shafts", {
              masteryLevel: 25,
              baseIntervalMs: 3000,
              baseXp: 5,
              productId: "melvorF:Arrow_Shafts",
              productQty: 15,
              alternativeCosts: [
                {
                  itemCosts: [{ itemId: "melvorD:Normal_Logs", quantity: 1 }],
                  quantityMultiplier: 1,
                },
                {
                  itemCosts: [{ itemId: "melvorD:Redwood_Logs", quantity: 1 }],
                  quantityMultiplier: 9,
                },
              ],
            }),
          ],
        }),
      }
    );
    const methods = [...currentSkillMethods(snapshot, DEFAULT_ESTIMATOR_CONFIG)].filter((method) =>
      method.id.startsWith("skill:melvorD:Fletching:melvorF:Arrow_Shafts:")
    );
    expect(methods.map((method) => method.id)).toEqual([
      "skill:melvorD:Fletching:melvorF:Arrow_Shafts:melvorD:Normal_Logs:1x1",
      "skill:melvorD:Fletching:melvorF:Arrow_Shafts:melvorD:Redwood_Logs:1x9",
    ]);
    const normal = methods[0]!;
    expect(normal.outputs).toEqual({ "melvorF:Arrow_Shafts": 15 });
    expect(normal.inputs["melvorD:Normal_Logs"]).toBeCloseTo(0.702);
    expect(normal.firstBatchInputs).toEqual({ "melvorD:Normal_Logs": 1 });
    expect(normal.xp["melvorD:Fletching"]).toBeCloseTo(5, 9);
    expect(normal.hours).toBeCloseTo(3000 / 3_600_000, 9);
    expect(normal.masteryByAction?.["melvorF:Arrow_Shafts"]).toBeGreaterThan(0);
    const redwood = methods[1]!;
    expect(redwood.outputs).toEqual({ "melvorF:Arrow_Shafts": 135 });
    expect(redwood.inputs["melvorD:Redwood_Logs"]).toBeCloseTo(0.702);
    expect(redwood.firstBatchInputs).toEqual({ "melvorD:Redwood_Logs": 1 });
    expect(redwood.xp["melvorD:Fletching"]).toBeCloseTo(5, 9);
  });

  it("keeps ordinary Mining and Fishing helpers on their current action timing and excludes Thieving", () => {
    const snapshot = makeSnapshot(
      {
        "melvorD:Mining": makeSkill("melvorD:Mining", "Mining", {
          masteryActions: [
            makeAction("melvorD:Copper_Ore", "Copper Ore", {
              baseIntervalMs: 3000,
              baseXp: 17,
              productId: "melvorD:Copper_Ore",
              productQty: 1,
              category: "melvorD:Ore",
              respawnMs: 4000,
              giveGems: true,
            }),
          ],
        }),
        "melvorD:Fishing": makeSkill("melvorD:Fishing", "Fishing", {
          masteryActions: [
            makeAction("melvorD:Raw_Shrimp", "Raw Shrimp", {
              baseIntervalMs: 6000,
              baseXp: 5,
              productId: "melvorD:Raw_Shrimp",
            }),
          ],
        }),
        "melvorD:Thieving": makeSkill("melvorD:Thieving", "Thieving", {
          masteryActions: [
            makeAction("melvorD:Man", "Man", {
              category: "melvorD:Thieving",
              baseIntervalMs: 3000,
              baseXp: 5,
            }),
          ],
        }),
      },
      {
        items: {
          "melvorD:Topaz": {
            id: "melvorD:Topaz",
            name: "Topaz",
            discovered: true,
            bankQty: 0,
            equipped: false,
            sellsForGp: 225,
            type: "Gem",
            category: "Gem",
            sources: [
              {
                kind: "skill",
                sourceId: "melvorD:Mining",
                sourceName: "Mining: Gem drop",
                probability: 0.005,
                quantity: 1,
              },
            ],
          },
        } as CompletionSnapshot["items"],
        skillCatalog: {
          fishingAreas: [
            {
              id: "melvorD:ShallowShores",
              name: "Shallow Shores",
              isSecret: false,
              fishChance: 75,
              junkChance: 25,
              specialChance: 0,
              fishIds: ["melvorD:Raw_Shrimp"],
            },
          ],
          fishingSpecialWeights: [],
          miningGemWeights: [{ itemId: "melvorD:Topaz", weight: 1, totalWeight: 1 }],
          herbloreTierMasteryLevels: [1, 20, 50, 90],
          summoningMarkLevels: [1, 6, 16, 31, 46, 61],
        },
      }
    );
    const methods = [...currentSkillMethods(snapshot, DEFAULT_ESTIMATOR_CONFIG)];
    expect(methods.some((method) => method.sourceId === "melvorD:Thieving")).toBe(false);
    const mining = methods.find((method) => method.id === "skill:melvorD:Mining:melvorD:Copper_Ore")!;
    expect(mining.outputs["melvorD:Copper_Ore"]).toBeCloseTo(1, 9);
    expect(mining.outputs["melvorD:Topaz"]).toBeCloseTo(0.005, 9);
    const fishing = methods.find((method) => method.id === "skill:melvorD:Fishing:melvorD:Raw_Shrimp")!;
    expect(fishing.outputs["melvorD:Raw_Shrimp"]).toBeCloseTo(0.753, 9);
    expect(fishing.xp["melvorD:Fishing"]).toBeCloseTo(4, 9);
  });

  it("separates certain Cooking XP from normal, perfect and conditional inventory", () => {
    const act = makeAction("melvorD:Shrimp", "Shrimp", {
      masteryLevel: 49, cookingBaseSuccessPct: 70, baseXp: 5,
      productId: "melvorD:Shrimp", perfectProductId: "melvorD:Shrimp_Perfect",
      perfectChancePct: 20, perfectCookingEnabled: true,
      inputs: [{ itemId: "melvorD:Raw_Shrimp", quantity: 1 }],
    });
    const skill = makeSkill("melvorD:Cooking", "Cooking", { masteryActions: [act], preservationPct: 80 });
    const snapshot = makeSnapshot({ [skill.id]: skill });
    const method = () => [...currentSkillMethods(snapshot, DEFAULT_ESTIMATOR_CONFIG)]
      .find((entry) => entry.sourceId === skill.id)!;
    expect(method().guaranteedXp).toBeUndefined();
    act.masteryLevel = 50;
    expect(method().guaranteedXp).toEqual({ [skill.id]: 5 });
    expect(method().guaranteedOutputs).toBeUndefined();
    expect(method().firstBatchInputs).toEqual({ "melvorD:Raw_Shrimp": 1 });
    act.perfectCookingEnabled = false;
    expect(method().guaranteedOutputs).toEqual({ "melvorD:Shrimp": 1 });
    act.perfectCookingEnabled = true;
    act.perfectChancePct = 100;
    expect(method().guaranteedOutputs).toEqual({ "melvorD:Shrimp_Perfect": 1 });
    act.perfectChancePct = undefined;
    expect(method().guaranteedOutputs).toBeUndefined();
    act.perfectCookingEnabled = false;
    skill.primaryQtyPct = -10;
    expect(method().guaranteedOutputs).toBeUndefined();
  });

  it("provides Fishing guaranteed XP and bounded neutral Salmon mastery, not expected fish", () => {
    const id = "melvorD:Raw_Salmon";
    const act = makeAction(id, "Salmon", {
      masteryLevel: 49, baseIntervalMs: 7000, baseXp: 40, productId: id,
    });
    const skill = makeSkill("melvorD:Fishing", "Fishing", {
      masteryActions: [act], baseMasteryPoolCap: 20_000_000, masteryPoolXp: 4_999_999,
      realmTotalMasteryActions: 40, realmUnlockedMasteryActions: 30, realmCurrentMasteryLevels: 1000,
    });
    const snapshot = makeSnapshot({ [skill.id]: skill }, {
      skillCatalog: {
        fishingAreas: [{ id: "melvorD:LemvorPier", name: "Pier", isSecret: false,
          fishChance: 70, junkChance: 29, specialChance: 1, fishIds: [id] }],
        fishingSpecialWeights: [], miningGemWeights: [], herbloreTierMasteryLevels: [], summoningMarkLevels: [],
      },
    });
    const method = () => [...currentSkillMethods(snapshot, DEFAULT_ESTIMATOR_CONFIG)]
      .find((entry) => entry.sourceId === skill.id)!;
    expect(method().guaranteedXp).toBeUndefined();
    expect(method().verifiedCrossing).toEqual({ masteryLevels: [50, 65], poolPcts: [25] });
    expect(method().masteryPerActionRange!.max / method().masteryPerActionRange!.min).toBeCloseTo(2.5);
    skill.masteryPoolXp = 5_000_000;
    expect(method().guaranteedXp).toEqual({ [skill.id]: 40 });
    expect(method().guaranteedOutputs).toBeUndefined();
    skill.masteryPoolXp = 0;
    act.masteryLevel = 65;
    expect(method().guaranteedXp).toEqual({ [skill.id]: 40 });
    skill.intervalModPct = -5;
    expect(method().masteryPerActionRange).toBeUndefined();
    expect(method().verifiedCrossing).toBeUndefined();
  });

  it("adds the active Net's separate Trench roll even for a level-locked fish", () => {
    const cave = "melvorD:Raw_Cave_Fish";
    const angler = "melvorD:Raw_Anglerfish";
    const blowfish = "melvorD:Raw_Blowfish";
    const poison = "melvorD:Raw_Poison_Fish";
    const skill = makeSkill("melvorD:Fishing", "Fishing", {
      level: 72,
      masteryActions: [
        makeAction(angler, "Anglerfish", { levelReq: 50, productId: angler, productQty: 2 }),
        makeAction(cave, "Cave Fish", { levelReq: 75, productId: cave }),
      ],
    });
    const trench = { id: "melvorD:TrenchOfDespair", name: "Trench of Despair", isSecret: false,
      fishChance: 70, junkChance: 28, specialChance: 2, fishIds: [blowfish, poison, angler, cave] };
    const net = { id: "melvorAoD:Fishing_Net", name: "Fishing Net", discovered: true,
      bankQty: 1, equipped: true, inactiveSetOnly: false, sellsForGp: 0, type: "Equipment", category: "",
      sources: [] };
    const snapshot = makeSnapshot({ [skill.id]: skill }, {
      items: { [net.id]: net },
      skillCatalog: {
        fishingAreas: [trench], fishingSpecialWeights: [], miningGemWeights: [],
        herbloreTierMasteryLevels: [], summoningMarkLevels: [],
      },
    });
    for (const [gamemodeId, isHardcore] of [["melvorD:Standard", false], ["melvorF:Hardcore", true]] as const) {
      const methods = [...currentSkillMethods({ ...snapshot, gamemodeId, isHardcore }, DEFAULT_ESTIMATOR_CONFIG)];
      expect(methods.map((method) => method.id)).toEqual([`skill:${skill.id}:${angler}`]);
      expect(methods[0]!.outputs).toEqual({
        [angler]: expect.closeTo(1.4306, 10), [blowfish]: 0.025, [poison]: 0.025, [cave]: 0.025,
      });
      expect(methods[0]!.guaranteedOutputs).toBeUndefined();
    }

    skill.level = 75;
    const caveMethod = [...currentSkillMethods(snapshot, DEFAULT_ESTIMATOR_CONFIG)]
      .find((method) => method.id === `skill:${skill.id}:${cave}`)!;
    expect(caveMethod.outputs[cave]).toBeCloseTo(0.7278, 10);
    expect(caveMethod.guaranteedOutputs).toBeUndefined();

    for (const [equipped, inactiveSetOnly] of [[false, false], [true, true]] as const) {
      net.equipped = equipped;
      net.inactiveSetOnly = inactiveSetOnly;
      expect([...currentSkillMethods(snapshot, DEFAULT_ESTIMATOR_CONFIG)][0]!.outputs)
        .toEqual({ [angler]: expect.closeTo(1.4056, 10) });
    }

    net.inactiveSetOnly = false;
    trench.id = "melvorD:DeepSea";
    expect([...currentSkillMethods(snapshot, DEFAULT_ESTIMATOR_CONFIG)][0]!.outputs)
      .toEqual({ [angler]: expect.closeTo(1.4056, 10) });

    trench.id = "melvorD:TrenchOfDespair";
    snapshot.gamemodeId = "melvorF:Adventure";
    snapshot.isSupportedMode = false;
    expect([...currentSkillMethods(snapshot, DEFAULT_ESTIMATOR_CONFIG)][0]!.outputs)
      .toEqual({ [angler]: expect.closeTo(1.4056, 10) });
  });

  it("uses the selected fish mastery and Melvor pool for junk and special XP", () => {
    const fishId = "melvorD:Raw_Salmon";
    const skill = makeSkill("melvorD:Fishing", "Fishing", {
      masteryActions: [makeAction(fishId, "Salmon", { baseXp: 40, productId: fishId })],
      baseMasteryPoolCap: 20_000_000,
    });
    const snapshot = makeSnapshot({ [skill.id]: skill }, {
      skillCatalog: {
        fishingAreas: [{ id: "melvorD:LemvorPier", name: "Lemvor Pier", isSecret: false,
          fishChance: 70, junkChance: 29, specialChance: 1, fishIds: [fishId] }],
        fishingSpecialWeights: [], miningGemWeights: [], herbloreTierMasteryLevels: [], summoningMarkLevels: [],
      },
    });
    const method = () => [...currentSkillMethods(snapshot, DEFAULT_ESTIMATOR_CONFIG)]
      .find((entry) => entry.id === `skill:${skill.id}:${fishId}`);
    expect(method()?.xp[skill.id]).toBeCloseTo(40 * 0.71 + 0.29);
    skill.masteryPoolXp = 4_999_999;
    expect(method()?.outputs[fishId]).toBeCloseTo(0.7 * 1.004);
    skill.masteryPoolXp = 5_000_000;
    expect(method()?.xp[skill.id]).toBeCloseTo(40);
    expect(method()?.outputs[fishId]).toBeCloseTo(0.99 * 1.004);
    // Raw Salmon controls, v1.3.1: 40 XP for fish and specials, 1 for junk.
    for (const [level, belowXp, belowFish, atFish] of [
      [49, 28.69, 0.70, 0.99],
      [50, 29.86, 0.70, 0.96],
      [64, 29.86, 0.70, 0.96],
      [65, 40, 0.96, 0.96],
    ] as const) {
      skill.masteryActions[0]!.masteryLevel = level;
      skill.masteryPoolXp = 4_999_999;
      const below = method();
      expect(below?.xp[skill.id]).toBeCloseTo(belowXp, 9);
      expect(below?.outputs[fishId]).toBeCloseTo(belowFish * (1 + level * 0.004), 9);
      skill.masteryPoolXp = 5_000_000;
      const at = method();
      expect(at?.xp[skill.id]).toBeCloseTo(40, 9);
      expect(at?.outputs[fishId]).toBeCloseTo(atFish * (1 + level * 0.004), 9);
    }
    skill.masteryPoolXp = 0;
    skill.masteryActions[0]!.masteryLevel = 99;
    expect(method()?.outputs[fishId]).toBeCloseTo(0.96 * 2);
    skill.doublingPct = 20;
    expect(method()?.outputs[fishId]).toBeCloseTo(0.96 * 2 * 1.2);

    const area = snapshot.skillCatalog!.fishingAreas[0]!;
    skill.masteryActions[0]!.masteryLevel = 50;
    snapshot.globalModifiers.fishingSpecialShiftPct = 5;
    expect(method()?.xp[skill.id]).toBeCloseTo(29.86);
    expect(method()?.outputs[fishId]).toBeCloseTo(0.65 * 1.4);
    const cancellingShift = emptySimModifiers();
    cancellingShift.fishingSpecialBonusPct = -5;
    expect([...currentSkillMethods(snapshot, DEFAULT_ESTIMATOR_CONFIG, undefined, cancellingShift)]
      .find((entry) => entry.id === `skill:${skill.id}:${fishId}`)).toBeUndefined();
    snapshot.globalModifiers.fishingSpecialShiftPct = 0;
    area.fishChance = 97;
    area.junkChance = 2;
    expect(method()).toBeUndefined();
    area.fishChance = 99;
    area.junkChance = 0;
    expect(method()?.xp[skill.id]).toBeCloseTo(40, 9);
    expect(method()?.outputs[fishId]).toBeCloseTo(0.96 * 1.4, 9);
  });

  it("shifts raw fish and both Barbarian Fishing XP rates using live and simulated special chance", () => {
    const snapshot = makeSnapshot(
      {
        "melvorD:Fishing": makeSkill("melvorD:Fishing", "Fishing", {
          masteryActions: [
            makeAction("melvorD:Leaping_Trout", "Leaping Trout", {
              baseXp: 20,
              productId: "melvorD:Leaping_Trout",
            }),
          ],
        }),
        "melvorD:Strength": makeSkill("melvorD:Strength", "Strength", { isCombat: true }),
      },
      {
        skillCatalog: {
          fishingAreas: [
            {
              id: "melvorD:BarbarianFishing",
              name: "Barbarian Fishing",
              isSecret: false,
              fishChance: 75,
              junkChance: 15,
              specialChance: 10,
              fishIds: ["melvorD:Leaping_Trout"],
            },
          ],
          fishingSpecialWeights: [],
          miningGemWeights: [],
          herbloreTierMasteryLevels: [1, 20, 50, 90],
          summoningMarkLevels: [1, 6, 16, 31, 46, 61],
        },
      }
    );
    snapshot.globalModifiers.fishingSpecialShiftPct = 5;
    const mods = emptySimModifiers();
    mods.fishingSpecialBonusPct = 10;

    const [method] = [...currentSkillMethods(snapshot, DEFAULT_ESTIMATOR_CONFIG, undefined, mods)];
    // Both shifts come out of the 75% raw catch chance; level 1 mastery adds 0.4% doubling on a catch.
    expect(method?.outputs["melvorD:Leaping_Trout"]).toBeCloseTo(0.6024, 9);
    expect(method?.xp["melvorD:Fishing"]).toBeCloseTo(17.15, 9);
    expect(method?.xp["melvorD:Strength"]).toBeCloseTo(6, 9);
  });
});
