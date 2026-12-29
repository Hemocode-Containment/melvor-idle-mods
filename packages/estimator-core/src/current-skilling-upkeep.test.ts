import { describe, expect, it } from "vitest";
import {
  currentSkillingPotionInputs,
  withCurrentSkillingPotionUpkeep,
} from "./current-skilling-upkeep.ts";
import { emptySimModifiers } from "./mastery-sim.ts";
import type { CurrentMethod } from "./current-method-model.ts";
import type {
  CompletionSnapshot,
  MasteryActionSnapshot,
  SkillSnapshot,
} from "./types.ts";

function makeSkill(
  id: string,
  name: string,
  level: number,
  masteryActions: MasteryActionSnapshot[],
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
    masteryActions,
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
    realmTotalMasteryActions: masteryActions.length,
    realmUnlockedMasteryActions: masteryActions.length,
    realmCurrentMasteryLevels: masteryActions.length,
    masteryTokenChancePct: 0.05,
    ...overrides,
  };
}

function makeAction(
  id: string,
  overrides: Partial<MasteryActionSnapshot> = {}
): MasteryActionSnapshot {
  return {
    id,
    name: id,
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

function makeSnapshot(
  skills: Record<string, SkillSnapshot>,
  overrides: Partial<CompletionSnapshot> = {}
): CompletionSnapshot {
  return {
    skills,
    items: {},
    activePotions: {},
    potionCatalog: [],
    globalModifiers: {
      potionPreservationPct: 0,
      flatPotionCharges: 0,
      thievingStealth: 0,
      thievingStunIntervalPct: 0,
      thievingStunAvoidancePct: 0,
    },
    ...overrides,
  } as unknown as CompletionSnapshot;
}

function makeMethod(overrides: Partial<CurrentMethod> = {}): CurrentMethod {
  return {
    id: "method",
    name: "Method",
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
    sourceKind: "skill",
    ...overrides,
  };
}

function potionEntry(
  targetSkillId: string,
  itemId: string,
  charges: number
) {
  return {
    actionId: `melvorF:${itemId.split("_").slice(0, -1).join("_")}`,
    name: itemId,
    targetSkillId,
    levelReq: 1,
    itemCosts: [],
    tiers: [{ itemId, tier: 3, charges, modifiers: [] }],
  };
}

describe("current-skilling-upkeep", () => {
  it("charges known per-action potion usage once with preservation and flat charges", () => {
    const snapshot = makeSnapshot(
      {
        "melvorD:Fishing": makeSkill("melvorD:Fishing", "Fishing", 99, [
          makeAction("melvorD:Raw_Whale"),
        ]),
      },
      {
        activePotions: {
          "melvorD:Fishing": { itemId: "melvorF:Fishermans_Potion_IV", charges: 20 },
        },
        potionCatalog: [potionEntry("melvorD:Fishing", "melvorF:Fishermans_Potion_IV", 20)],
      }
    );
    snapshot.globalModifiers.potionPreservationPct = 20;
    snapshot.globalModifiers.flatPotionCharges = 5;
    const base = makeMethod({
      id: "skill:melvorD:Fishing:melvorD:Raw_Whale",
      leadSkillIds: ["melvorD:Fishing"],
      sourceId: "melvorD:Fishing",
      inputs: { "melvorD:Feather": 1 },
      skillPetRolls: [
        { skillId: "melvorD:Fishing", actionId: "melvorD:Raw_Whale", intervalMs: 6000, rolls: 1 },
      ],
    });
    const result = withCurrentSkillingPotionUpkeep(snapshot, base);
    expect(result).not.toBe(base);
    expect(result.inputs["melvorD:Feather"]).toBe(1);
    expect(result.inputs["melvorF:Fishermans_Potion_IV"]).toBeCloseTo(0.8 / 25, 9);
    expect(base.inputs["melvorF:Fishermans_Potion_IV"]).toBeUndefined();

    const modded = withCurrentSkillingPotionUpkeep(snapshot, base, {
      ...emptySimModifiers(),
      potionPreservationPct: 30,
      flatPotionCharges: 5,
    });
    expect(modded.inputs["melvorF:Fishermans_Potion_IV"]).toBeCloseTo(0.5 / 30, 9);
  });

  it("applies conditional skill-action matchers for Mining, Smithing, and Runecrafting", () => {
    const mining = makeSnapshot(
      {
        "melvorD:Mining": makeSkill("melvorD:Mining", "Mining", 99, [
          makeAction("melvorD:Copper_Ore", { category: "melvorD:Ore" }),
          makeAction("melvorD:Rune_Essence", { category: "melvorD:Essence" }),
          makeAction("melvorD:Odd_Rock", { category: "melvorD:Other" }),
        ]),
      },
      {
        activePotions: {
          "melvorD:Mining": { itemId: "melvorF:Perfect_Swing_Potion_IV", charges: 50 },
        },
        potionCatalog: [potionEntry("melvorD:Mining", "melvorF:Perfect_Swing_Potion_IV", 50)],
      }
    );
    const oreMethod = makeMethod({
      id: "skill:melvorD:Mining:melvorD:Copper_Ore",
      leadSkillIds: ["melvorD:Mining"],
      sourceId: "melvorD:Mining",
      skillPetRolls: [
        { skillId: "melvorD:Mining", actionId: "melvorD:Copper_Ore", intervalMs: 3000, rolls: 1 },
      ],
    });
    expect(withCurrentSkillingPotionUpkeep(mining, oreMethod).inputs).toEqual({
      "melvorF:Perfect_Swing_Potion_IV": 1 / 50,
    });
    const other = makeMethod({
      id: "skill:melvorD:Mining:melvorD:Odd_Rock",
      leadSkillIds: ["melvorD:Mining"],
      sourceId: "melvorD:Mining",
      skillPetRolls: [
        { skillId: "melvorD:Mining", actionId: "melvorD:Odd_Rock", intervalMs: 3000, rolls: 1 },
      ],
    });
    expect(withCurrentSkillingPotionUpkeep(mining, other)).toBe(other);
    const unknownAction = makeMethod({
      leadSkillIds: ["melvorD:Mining"],
      sourceId: "melvorD:Mining",
    });
    expect(
      currentSkillingPotionInputs(mining, unknownAction)["unresolved:potion"]
    ).toBeGreaterThan(0);

    const smithing = makeSnapshot(
      {
        "melvorD:Smithing": makeSkill("melvorD:Smithing", "Smithing", 99, [
          makeAction("melvorD:Silver_Bar"),
          makeAction("melvorD:Iron_Bar"),
        ]),
      },
      {
        activePotions: {
          "melvorD:Smithing": { itemId: "melvorF:Seeing_Gold_Potion_IV", charges: 20 },
        },
        potionCatalog: [potionEntry("melvorD:Smithing", "melvorF:Seeing_Gold_Potion_IV", 20)],
      }
    );
    const silver = makeMethod({
      id: "skill:melvorD:Smithing:melvorD:Silver_Bar",
      leadSkillIds: ["melvorD:Smithing"],
      sourceId: "melvorD:Smithing",
      skillPetRolls: [
        { skillId: "melvorD:Smithing", actionId: "melvorD:Silver_Bar", intervalMs: 3000, rolls: 1 },
      ],
    });
    expect(withCurrentSkillingPotionUpkeep(smithing, silver).inputs).toEqual({
      "melvorF:Seeing_Gold_Potion_IV": 1 / 20,
    });
    const iron = makeMethod({
      id: "skill:melvorD:Smithing:melvorD:Iron_Bar",
      leadSkillIds: ["melvorD:Smithing"],
      sourceId: "melvorD:Smithing",
      skillPetRolls: [
        { skillId: "melvorD:Smithing", actionId: "melvorD:Iron_Bar", intervalMs: 3000, rolls: 1 },
      ],
    });
    expect(withCurrentSkillingPotionUpkeep(smithing, iron)).toBe(iron);

    const runecrafting = makeSnapshot(
      {
        "melvorD:Runecrafting": makeSkill("melvorD:Runecrafting", "Runecrafting", 99, [
          makeAction("melvorF:Air_Rune", { category: "melvorF:StandardRunes" }),
          makeAction("melvorF:Other_Rune", { category: "melvorF:Other" }),
        ]),
      },
      {
        activePotions: {
          "melvorD:Runecrafting": { itemId: "melvorF:Elemental_Potion_IV", charges: 20 },
        },
        potionCatalog: [potionEntry("melvorD:Runecrafting", "melvorF:Elemental_Potion_IV", 20)],
      }
    );
    const air = makeMethod({
      id: "skill:melvorD:Runecrafting:melvorF:Air_Rune",
      leadSkillIds: ["melvorD:Runecrafting"],
      sourceId: "melvorD:Runecrafting",
      skillPetRolls: [
        { skillId: "melvorD:Runecrafting", actionId: "melvorF:Air_Rune", intervalMs: 3000, rolls: 1 },
      ],
    });
    expect(withCurrentSkillingPotionUpkeep(runecrafting, air).inputs).toEqual({
      "melvorF:Elemental_Potion_IV": 1 / 20,
    });
    const otherRune = makeMethod({
      id: "skill:melvorD:Runecrafting:melvorF:Other_Rune",
      leadSkillIds: ["melvorD:Runecrafting"],
      sourceId: "melvorD:Runecrafting",
      skillPetRolls: [
        { skillId: "melvorD:Runecrafting", actionId: "melvorF:Other_Rune", intervalMs: 3000, rolls: 1 },
      ],
    });
    expect(withCurrentSkillingPotionUpkeep(runecrafting, otherRune)).toBe(otherRune);
  });

  it("keeps BonfireLit demand positive and unresolved for Firemaking", () => {
    const snapshot = makeSnapshot(
      {
        "melvorD:Firemaking": makeSkill("melvorD:Firemaking", "Firemaking", 99, [
          makeAction("melvorD:Oak_Logs", { productId: "melvorD:Oak_Logs" }),
        ]),
      },
      {
        activePotions: {
          "melvorD:Firemaking": { itemId: "melvorF:Controlled_Heat_Potion_IV", charges: 25 },
        },
        potionCatalog: [potionEntry("melvorD:Firemaking", "melvorF:Controlled_Heat_Potion_IV", 25)],
      }
    );
    const method = makeMethod({
      id: "skill:melvorD:Firemaking:melvorD:Oak_Logs",
      leadSkillIds: ["melvorD:Firemaking"],
      sourceId: "melvorD:Firemaking",
      skillPetRolls: [
        { skillId: "melvorD:Firemaking", actionId: "melvorD:Oak_Logs", intervalMs: 3000, rolls: 1 },
      ],
    });
    const inputs = currentSkillingPotionInputs(snapshot, method);
    expect(inputs["unresolved:potion"]).toBeGreaterThan(0);
    expect(inputs["melvorF:Controlled_Heat_Potion_IV"]).toBeUndefined();
  });

  it("charges Thieving potion per expected attempt, not just per success", () => {
    const thievingAction = makeAction("melvorF:MAN", {
      perception: 202,
      masteryLevel: 1,
    });
    const snapshot = makeSnapshot(
      {
        "melvorD:Thieving": makeSkill("melvorD:Thieving", "Thieving", 50, [thievingAction], {
          baseStunIntervalMs: 3000,
        }),
      },
      {
        activePotions: {
          "melvorD:Thieving": { itemId: "melvorF:Gentle_Hands_Potion_IV", charges: 50 },
        },
        potionCatalog: [potionEntry("melvorD:Thieving", "melvorF:Gentle_Hands_Potion_IV", 50)],
      }
    );
    const method = makeMethod({
      id: "skill:melvorD:Thieving:melvorF:MAN",
      leadSkillIds: ["melvorD:Thieving"],
      sourceId: "melvorD:Thieving",
      skillPetRolls: [
        { skillId: "melvorD:Thieving", actionId: "melvorF:MAN", intervalMs: 6000, rolls: 1 },
      ],
    });
    expect(currentSkillingPotionInputs(snapshot, method)["melvorF:Gentle_Hands_Potion_IV"]).toBeCloseTo(
      0.04,
      9
    );
  });

  it("counts Farming plots and Agility obstacles per batch", () => {
    const farming = makeSnapshot(
      {
        "melvorD:Farming": makeSkill("melvorD:Farming", "Farming", 99, [
          makeAction("melvorD:Carrot"),
        ]),
      },
      {
        activePotions: {
          "melvorD:Farming": { itemId: "melvorF:Farming_Potion_IV", charges: 10 },
        },
        potionCatalog: [potionEntry("melvorD:Farming", "melvorF:Farming_Potion_IV", 10)],
      }
    );
    const farmMethod = makeMethod({
      id: "skill:melvorD:Farming:melvorD:Carrot",
      leadSkillIds: ["melvorD:Farming"],
      sourceId: "melvorD:Farming",
      lane: "passive",
      skillPetRolls: [
        { skillId: "melvorD:Farming", actionId: "melvorD:Carrot", intervalMs: 1000, rolls: 3 },
      ],
    });
    expect(withCurrentSkillingPotionUpkeep(farming, farmMethod).inputs).toEqual({
      "melvorF:Farming_Potion_IV": 3 / 10,
    });

    const agility = makeSnapshot(
      {
        "melvorD:Agility": makeSkill("melvorD:Agility", "Agility", 99, [
          makeAction("melvorD:Obstacle_1"),
          makeAction("melvorD:Obstacle_2"),
        ]),
      },
      {
        activePotions: {
          "melvorD:Agility": {
            itemId: "melvorF:Performance_Enhancing_Potion_IV",
            charges: 50,
          },
        },
        potionCatalog: [
          potionEntry(
            "melvorD:Agility",
            "melvorF:Performance_Enhancing_Potion_IV",
            50
          ),
        ],
      }
    );
    const agilityMethod = makeMethod({
      id: "skill:melvorD:Agility:built-course",
      leadSkillIds: ["melvorD:Agility"],
      sourceId: "melvorD:Agility",
      skillPetRolls: [
        { skillId: "melvorD:Agility", actionId: "melvorD:Obstacle_1", intervalMs: 3000, rolls: 1 },
        { skillId: "melvorD:Agility", actionId: "melvorD:Obstacle_2", intervalMs: 3000, rolls: 1 },
      ],
    });
    expect(withCurrentSkillingPotionUpkeep(agility, agilityMethod).inputs).toEqual({
      "melvorF:Performance_Enhancing_Potion_IV": 2 / 50,
    });
  });

  it("emits positive unresolved demand for missing potion data and skips depleted or non-skill methods", () => {
    const snapshot = makeSnapshot(
      {
        "melvorD:Fishing": makeSkill("melvorD:Fishing", "Fishing", 99, [
          makeAction("melvorD:Raw_Shrimp"),
        ]),
      },
      {
        activePotions: {
          "melvorD:Fishing": { itemId: "melvorF:Unknown_Potion", charges: 10 },
        },
        potionCatalog: [],
      }
    );
    const method = makeMethod({
      id: "skill:melvorD:Fishing:melvorD:Raw_Shrimp",
      leadSkillIds: ["melvorD:Fishing"],
      sourceId: "melvorD:Fishing",
      skillPetRolls: [
        { skillId: "melvorD:Fishing", actionId: "melvorD:Raw_Shrimp", intervalMs: 6000, rolls: 1 },
      ],
    });
    expect(currentSkillingPotionInputs(snapshot, method)["unresolved:potion"]).toBeGreaterThan(0);

    snapshot.activePotions!["melvorD:Fishing"]!.charges = 0;
    expect(withCurrentSkillingPotionUpkeep(snapshot, method)).toBe(method);

    const combat = makeMethod({
      leadSkillIds: ["melvorD:Attack"],
      sourceId: "melvorD:Attack",
      sourceKind: "monster",
    });
    snapshot.activePotions!["melvorD:Fishing"]!.charges = 10;
    expect(withCurrentSkillingPotionUpkeep(snapshot, combat)).toBe(combat);
  });
});
