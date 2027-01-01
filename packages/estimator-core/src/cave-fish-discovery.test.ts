import { describe, expect, it } from "vitest";
import { CAVE_FISH_ITEM_ID, estimateCaveFishDiscovery } from "./cave-fish-discovery.ts";
import { projectCollection } from "./items-sim.ts";
import { indexCurrentMethods } from "./current-methods.ts";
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
  overrides: Partial<SkillSnapshot> = {},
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
  overrides: Partial<MasteryActionSnapshot> & Pick<MasteryActionSnapshot, "id" | "name" | "levelReq">,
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

function makeItem(id: string, overrides: Partial<BaseItemSnapshot> = {}): BaseItemSnapshot {
  return {
    id,
    name: id,
    discovered: false,
    bankQty: 0,
    equipped: false,
    sellsForGp: 0,
    type: "Misc",
    category: "Misc",
    sources: [],
    ...overrides,
  };
}

function makeDiscoverySnapshot(overrides: Partial<CompletionSnapshot> = {}): CompletionSnapshot {
  const blowfish = makeAction({
    id: "melvorD:Raw_Blowfish",
    productId: "melvorD:Raw_Blowfish",
    name: "Raw Blowfish",
    levelReq: 8,
    masteryLevel: 1,
    baseIntervalMs: 3575,
    baseXp: 12,
    fishingInterval: { minMs: 1950, maxMs: 5200, modifierPct: 0, flatMs: 0 },
  });
  const fanfish = makeAction({
    id: "melvorD:Raw_Fanfish",
    productId: "melvorD:Raw_Fanfish",
    name: "Raw Fanfish",
    levelReq: 55,
    masteryLevel: 1,
    baseIntervalMs: 4550,
    baseXp: 120,
    fishingInterval: { minMs: 2600, maxMs: 6500, modifierPct: 0, flatMs: 0 },
  });
  const caveFish = makeAction({
    id: CAVE_FISH_ITEM_ID,
    productId: CAVE_FISH_ITEM_ID,
    name: "Raw Cave Fish",
    levelReq: 75,
    masteryLevel: 1,
    baseIntervalMs: 7475,
    baseXp: 300,
    fishingInterval: { minMs: 5200, maxMs: 9750, modifierPct: 0, flatMs: 0 },
  });
  const fisherman = makeAction({
    id: "melvorF:FISHERMAN",
    name: "Fisherman",
    levelReq: 54,
    masteryLevel: 81,
    baseIntervalMs: 3000,
    currentIntervalMs: 2550,
    baseXp: 65,
    perception: 400,
  });
  const cake = makeAction({
    id: "melvorD:Strawberry_Cake",
    productId: "melvorD:Strawberry_Cake",
    perfectProductId: "melvorD:Strawberry_Cake_Perfect",
    name: "Strawberry Cake",
    levelReq: 60,
    masteryLevel: 1,
    baseIntervalMs: 3000,
    baseXp: 100,
    healsFor: 27,
  });
  return {
    gamemodeId: "melvorF:Hardcore",
    gamemodeName: "Hardcore",
    isHardcore: true,
    isSupportedMode: true,
    hasExpansionsActive: true,
    bankFreeSlotsLowerBound: 10,
    gp: 0,
    slayerCoins: 0,
    numberMultiplier: 10,
    skills: {
      "melvorD:Fishing": makeSkill("melvorD:Fishing", "Fishing", 72, {
        xp: 957_604.37,
        masteryPoolXp: 5_000_000,
        xpModPct: 16,
        masteryActions: [blowfish, fanfish, caveFish],
      }),
      "melvorD:Thieving": makeSkill("melvorD:Thieving", "Thieving", 77, {
        baseStunIntervalMs: 3000,
        masteryActions: [fisherman],
      }),
      "melvorD:Cooking": makeSkill("melvorD:Cooking", "Cooking", 60, {
        masteryActions: [cake],
      }),
    },
    items: {
      [CAVE_FISH_ITEM_ID]: makeItem(CAVE_FISH_ITEM_ID, { name: "Raw Cave Fish" }),
      "melvorAoD:Fishing_Net": makeItem("melvorAoD:Fishing_Net", { equipped: true }),
      "melvorD:Strawberry_Cake_Perfect": makeItem("melvorD:Strawberry_Cake_Perfect", {
        name: "Perfect Strawberry Cake",
        discovered: true,
      }),
    },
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
      maxHitpoints: 560,
      autoEatThresholdPct: 40,
      autoEatEfficiencyPct: 90,
      autoEatHPLimitPct: 80,
      equippedFood: [{ itemId: "melvorD:Strawberry_Cake_Perfect", quantity: 1392 }],
      damageReductionPct: 3,
      attackIntervalMs: 2400,
      attackType: "melee",
      accuracy: 0,
      minHit: 0,
      maxHit: 0,
      evasionMelee: 0,
      evasionRanged: 0,
      evasionMagic: 0,
      monsterRespawnMs: 3000,
      hasSlayerBypass: false,
      slayerAreaNegation: 0,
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
      thievingStealth: 145,
      thievingStunIntervalPct: 0,
      thievingStunAvoidancePct: 0,
      thievingAreaUniquePct: 0,
      flatMiningNodeHp: 0,
      noMiningNodeDamagePct: 0,
      noMiningNodeDamageOrePct: 0,
      noMiningNodeDamageEssencePct: 0,
      miningNodeRespawnIntervalPct: 0,
      miningGemChanceBonusPct: 0,
      potionPreservationPct: 0,
      flatPotionCharges: 0,
      summoningChargePreservationPct: 0,
    },
    skillCatalog: {
      fishingAreas: [
        {
          id: "melvorD:TrenchOfDespair",
          name: "Trench of Despair",
          isSecret: false,
          fishChance: 70,
          junkChance: 28,
          specialChance: 2,
          fishIds: [
            "melvorD:Raw_Blowfish",
            "melvorD:Raw_Poison_Fish",
            "melvorD:Raw_Pufferfish",
            CAVE_FISH_ITEM_ID,
          ],
        },
        {
          id: "melvorD:LemvorPier",
          name: "Lemvor Pier",
          isSecret: false,
          fishChance: 70,
          junkChance: 28,
          specialChance: 2,
          fishIds: ["melvorD:Raw_Fanfish"],
        },
      ],
      fishingSpecialWeights: [],
      miningGemWeights: [],
      herbloreTierMasteryLevels: [],
      summoningMarkLevels: [],
    },
    synergyCatalog: [
      {
        key: "melvorF:Crow|melvorF:Monkey",
        familiarAId: "melvorF:Crow",
        familiarBId: "melvorF:Monkey",
        tierA: 3,
        tierB: 4,
        levelA: 1,
        levelB: 1,
        skillIds: ["melvorD:Runecrafting", "melvorD:Crafting"],
        modifiers: [],
      },
      {
        key: "melvorF:Ent|melvorF:Octopus",
        familiarAId: "melvorF:Ent",
        familiarBId: "melvorF:Octopus",
        tierA: 2,
        tierB: 2,
        levelA: 1,
        levelB: 1,
        skillIds: ["melvorD:Fishing"],
        modifiers: [],
      },
      {
        key: "melvorF:Leprechaun|melvorF:Monkey",
        familiarAId: "melvorF:Leprechaun",
        familiarBId: "melvorF:Monkey",
        tierA: 2,
        tierB: 4,
        levelA: 1,
        levelB: 1,
        skillIds: ["melvorD:Thieving"],
        modifiers: [],
      },
    ],
    ...overrides,
  } as unknown as CompletionSnapshot;
}

describe("estimateCaveFishDiscovery", () => {
  it("computes mean-only Net casts without percentile fields", () => {
    const snap = makeDiscoverySnapshot();
    snap.skills["melvorD:Fishing"]!.masteryActions[0]!.fishingInterval = {
      minMs: 2000,
      maxMs: 2000,
      modifierPct: 0,
      flatMs: 0,
    };
    const net = estimateCaveFishDiscovery(snap)?.routes.find(({ id }) => id === "net");
    expect(net).toBeDefined();
    expect(net?.perAttemptSuccess).toBe(0.025);
    expect(net?.expectedSeconds).toBe(80);
    expect(net).not.toHaveProperty("attempts50");
    expect(net).not.toHaveProperty("attempts90");
    expect(net).not.toHaveProperty("elapsedSeconds");
  });

  it("derives the Fisherman safe attempt cap dynamically from food stock and matches the worked 450-attempt example", () => {
    const snap = makeDiscoverySnapshot();
    const capped450 = estimateCaveFishDiscovery(snap, {
      foodBudgetOverride: { itemId: "melvorD:Strawberry_Cake_Perfect", quantity: 900, source: "equipped" },
    })?.routes.find(({ id }) => id === "fisherman");
    expect(capped450).toBeDefined();
    expect(capped450?.worstCaseFoodPerFail).toBe(2);
    expect(capped450?.attemptCap).toBe(450);
    expect(capped450?.budgetedFoodQty).toBe(900);
    expect(capped450?.fallbackProbability).toBeCloseTo(Math.pow(1 - (0.806 * 23) / 508, 450), 12);
    expect(capped450?.expectedSeconds).toBeCloseTo(85.561, 2);
    expect(capped450?.fallbackFishingXp).toBeGreaterThan(250_000);
    expect(capped450?.expectedThievingXp).toBeGreaterThan(1_000);
    expect(capped450).not.toHaveProperty("attempts50");
    expect(capped450).not.toHaveProperty("elapsedSeconds");

    const fullEquipped = estimateCaveFishDiscovery(snap)?.routes.find(({ id }) => id === "fisherman");
    expect(fullEquipped?.attemptCap).toBe(696);
    expect(fullEquipped?.budgetedFoodQty).toBe(1392);
    expect(fullEquipped?.foodSource).toBe("equipped");

    const dodgeSnap = makeDiscoverySnapshot();
    dodgeSnap.globalModifiers.thievingStunAvoidancePct = 100;
    const dodged = estimateCaveFishDiscovery(dodgeSnap)?.routes.find(({ id }) => id === "fisherman");
    const p = (0.806 * 23) / 508;
    expect(dodged?.attemptCap).toBeUndefined();
    expect(dodged?.expectedSeconds).toBeCloseTo(2.55 / p);
  });

  it("blocks Fisherman when Auto Eat limit or safe food stock is insufficient", () => {
    const noLimit = makeDiscoverySnapshot();
    delete noLimit.combat.autoEatHPLimitPct;
    expect(estimateCaveFishDiscovery(noLimit)?.blockers).toContain(
      "Fisherman: Auto Eat target HP limit is unavailable to derive a safe food budget.",
    );

    const lowFood = makeDiscoverySnapshot();
    lowFood.combat.equippedFood = [{ itemId: "melvorD:Strawberry_Cake_Perfect", quantity: 1 }];
    expect(estimateCaveFishDiscovery(lowFood)?.blockers).toContain(
      "Fisherman: insufficient safe healing food to fund even one guaranteed non-lethal attempt.",
    );
  });

  it("filters active summoning synergies by affected skill and distinguishes banked Fishing Nets", () => {
    const crowMonkey = estimateCaveFishDiscovery(makeDiscoverySnapshot({
      activeSummoningSynergyKey: "melvorF:Crow|melvorF:Monkey",
    }));
    expect(crowMonkey?.blockers).toEqual([]);
    expect(crowMonkey?.routes.map(({ id }) => id)).toEqual(["fisherman", "net"]);

    const fishingBlocked = estimateCaveFishDiscovery(makeDiscoverySnapshot({
      activeSummoningSynergyKey: "melvorF:Ent|melvorF:Octopus",
    }));
    expect(fishingBlocked?.routes).toEqual([]);
    expect(fishingBlocked?.blockers[0]).toBe(
      "Fishing Net + Blowfish: potion or synergy effects are outside the verified setup.",
    );
    expect(fishingBlocked?.blockers[1]).toContain(
      "Fishing fallback is unavailable because active Fishing potions or synergies are outside the verified setup.",
    );

    const thievingBlocked = estimateCaveFishDiscovery(makeDiscoverySnapshot({
      activeSummoningSynergyKey: "melvorF:Leprechaun|melvorF:Monkey",
    }));
    expect(thievingBlocked?.routes.map(({ id }) => id)).toEqual(["net"]);
    expect(thievingBlocked?.blockers).toEqual([
      "Fisherman: potion or synergy effects are outside the verified ordinary-loot setup.",
    ]);

    const unknownSynergy = estimateCaveFishDiscovery(makeDiscoverySnapshot({
      activeSummoningSynergyKey: "melvorF:Crow|melvorF:Monkey",
      synergyCatalog: undefined,
    }));
    expect(unknownSynergy?.routes).toEqual([]);
    expect(unknownSynergy?.blockers).toHaveLength(2);

    const bankedNetSnap = makeDiscoverySnapshot();
    bankedNetSnap.items["melvorAoD:Fishing_Net"] = makeItem("melvorAoD:Fishing_Net", {
      bankQty: 1,
      equipped: false,
    });
    expect(estimateCaveFishDiscovery(bankedNetSnap)?.blockers).toContain(
      "Fishing Net + Blowfish: Fishing Net is in your bank or another set, not equipped in the active set; equip it to price this setup.",
    );
  });

  it("integrates food-bounded Fisherman into projectCollection without double counting XP or skipping bank space", () => {
    const maxedSnap = makeDiscoverySnapshot();
    maxedSnap.skills["melvorD:Fishing"]!.level = 99;
    maxedSnap.skills["melvorD:Thieving"]!.level = 99;
    maxedSnap.combat.equippedFood = [];
    maxedSnap.items["melvorAoD:Fishing_Net"] = makeItem("melvorAoD:Fishing_Net", {
      discovered: true,
      equipped: false,
    });
    maxedSnap.items["melvorD:Strawberry_Cake_Perfect"] = makeItem("melvorD:Strawberry_Cake_Perfect", {
      name: "Perfect Strawberry Cake",
      discovered: true,
      bankQty: 100,
    });
    const methods = indexCurrentMethods(maxedSnap, []);
    const priced = projectCollection(maxedSnap, methods, {
      skillsHours: 0,
      remainingStock: { "melvorD:Strawberry_Cake_Perfect": 100 },
    }, { items: 1, monsters: 0, pets: 0 });
    expect(priced.items.blocker).toBeUndefined();
    expect(priced.items.hours).toBeGreaterThan(0);
    expect(priced.items.next?.action).toBe("Pickpocket Fisherman");
    expect(priced.items.next?.inputs).toEqual(["100 × Perfect Strawberry Cake"]);

    const noSpace = makeDiscoverySnapshot({ bankFreeSlotsLowerBound: 0 });
    noSpace.skills["melvorD:Fishing"]!.level = 99;
    noSpace.skills["melvorD:Thieving"]!.level = 99;
    noSpace.items["melvorAoD:Fishing_Net"] = makeItem("melvorAoD:Fishing_Net", {
      discovered: true,
      equipped: false,
    });
    const blocked = projectCollection(noSpace, indexCurrentMethods(noSpace, []), {
      skillsHours: 0,
    }, { items: 1, monsters: 0, pets: 0 });
    expect(blocked.items.hours).toBeUndefined();
    expect(blocked.items.blocker).toContain("free bank slot");

    const overlapping = makeDiscoverySnapshot();
    overlapping.items["melvorAoD:Fishing_Net"] = makeItem("melvorAoD:Fishing_Net", {
      discovered: true,
      equipped: false,
    });
    const overlap = projectCollection(overlapping, indexCurrentMethods(overlapping, []), {
      skillsHours: 10,
    }, { items: 1, monsters: 0, pets: 0 });
    expect(overlap.items.hours).toBeUndefined();
    expect(overlap.items.blocker).toContain("overlapping remaining skill training");
  });
});
