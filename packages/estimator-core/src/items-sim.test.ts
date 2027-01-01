import { describe, expect, it } from "vitest";
import { evaluateBestMonsterFight } from "./combat-sim.ts";
import { indexCurrentMethods } from "./current-methods.ts";
import type { CurrentMethod } from "./current-method-model.ts";
import { estimateDynamicGpEconomy, estimateItemsAndEconomy } from "./items-sim.ts";
import { emptySimModifiers } from "./mastery-sim.ts";
import type { BaseItemSnapshot, CompletionSnapshot, SkillSnapshot } from "./types.ts";

function makeSkill(id: string, name: string, level: number, xp: number): SkillSnapshot {
  return {
    id,
    name,
    level,
    virtualLevel: level,
    xp,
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
  };
}

function makeItem(id: string, sources: BaseItemSnapshot["sources"] = [], bankQty = 0, discovered = false): BaseItemSnapshot {
  return {
    id,
    name: id,
    discovered,
    bankQty,
    equipped: false,
    sellsForGp: 100,
    type: "Misc",
    category: "Misc",
    sources,
  };
}

function makeSnapshot(items: Record<string, BaseItemSnapshot>, overrides: Partial<CompletionSnapshot> = {}): CompletionSnapshot {
  return {
    gamemodeId: "melvorD:Standard",
    gamemodeName: "Standard",
    isHardcore: false,
    isSupportedMode: true,
    hasExpansionsActive: false,
    gp: 200_000_000,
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
      "melvorD:Woodcutting": makeSkill("melvorD:Woodcutting", "Woodcutting", 99, 13_500_000),
      "melvorD:Mining": makeSkill("melvorD:Mining", "Mining", 99, 13_500_000),
      "melvorD:Smithing": makeSkill("melvorD:Smithing", "Smithing", 99, 13_500_000),
      "melvorD:Fletching": makeSkill("melvorD:Fletching", "Fletching", 99, 13_500_000),
      "melvorD:Fishing": makeSkill("melvorD:Fishing", "Fishing", 99, 13_500_000),
      "melvorD:Herblore": makeSkill("melvorD:Herblore", "Herblore", 99, 13_500_000),
    },
    items,
    monsters: {
      "melvorD:Golbin": {
        id: "melvorD:Golbin",
        name: "Golbin",
        combatLevel: 5,
        killCount: 10,
        isBoss: false,
        maxHitpoints: 50,
        attackType: "melee",
        maxHit: 10,
        attackIntervalMs: 2400,
        evasionMelee: 100,
        evasionRanged: 100,
        evasionMagic: 100,
        accuracy: 100,
        damageReductionPct: 0,
        slayerLevelReq: 0,
        inSlayerArea: false,
        dropItems: [],
      },
    },
    dungeons: {},
    pets: {},
    shopPurchasedIds: [],
    agilityBuiltObstacleIds: [],
    astrologyPurchasedLevels: {},
    summoningMarkCounts: {},
    townshipTasksCompleted: 0,
    townshipBuildingCount: 0,
    farmingPlotCount: 3,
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
      skillLevelsCurrent: 2200,
      skillLevelsMax: 2376,
      masteryCurrent: 40_000,
      masteryMax: 55_044,
      itemsCurrent: 1200,
      itemsMax: 1281,
      monstersCurrent: 161,
      monstersMax: 161,
      petsCurrent: 56,
      petsMax: 56,
      totalPercent: 95,
    },
    ...overrides,
  };
}

/** One sellable fish with a catalog area and no competing profit beyond the milestone Mining fallback. */
function makeFishingSaleSnapshot(): CompletionSnapshot {
  const fishId = "melvorD:Raw_Fish";
  const snapshot = makeSnapshot(
    { [fishId]: { ...makeItem(fishId), sellsForGp: 10_000 } },
    {
      skillCatalog: {
        fishingAreas: [{
          id: "test:SaleArea",
          name: "Sale Area",
          isSecret: false,
          fishChance: 75,
          junkChance: 15,
          specialChance: 10,
          fishIds: [fishId],
        }],
        fishingSpecialWeights: [],
        miningGemWeights: [],
        herbloreTierMasteryLevels: [],
        summoningMarkLevels: [],
      },
    },
  );
  snapshot.skills = { "melvorD:Fishing": snapshot.skills["melvorD:Fishing"]! };
  snapshot.skills["melvorD:Fishing"]!.masteryActions = [{
    id: fishId,
    name: "Fish",
    levelReq: 1,
    masteryLevel: 1,
    masteryXp: 0,
    baseIntervalMs: 1000,
    baseXp: 10,
    productId: fishId,
    productQty: 1,
    inputs: [],
  }];
  return snapshot;
}

describe("items-sim", () => {
  const estimate = (snapshot: CompletionSnapshot, extra: Partial<Parameters<typeof estimateItemsAndEconomy>[0]> = {}) =>
    estimateItemsAndEconomy({
      snapshot,
      mods: emptySimModifiers(),
      allowManualBossClears: true,
      masteryRemainingBySkill: {},
      passiveGpEarned: 0,
      slayerCoinsPerHour: 50_000,
      remainingMonstersHours: 0,
      ...extra,
    });

  it("converts a monster container's expected opens to kills using drop chance, quantity and loot doubling", () => {
    const chest = "test:Chest";
    const reward = "test:Reward";
    const snap = makeSnapshot({
      [chest]: makeItem(chest, [
        { kind: "monster", sourceId: "melvorD:Golbin", sourceName: "Golbin", probability: 0.1, quantity: 2 },
      ]),
      [reward]: makeItem(reward, [
        { kind: "chest", sourceId: chest, sourceName: "Chest", probability: 0.05, quantity: 1 },
      ]),
    });
    snap.monsters["melvorD:Golbin"]!.slayerAreaId = "test:Area";
    snap.globalModifiers.combatLootDoublingPct = 100;
    const result = estimate(snap);
    // 20 opens / (0.1 * 2 * 2) = 50 kills; discovering the chest costs no extra hunt.
    expect(result.grindCredit.killsByMonster["melvorD:Golbin"]).toBeCloseTo(50);
    expect(result.slayerAreaKillsCredited["test:Area"]).toBeCloseTo(50);
    expect(result.grindCredit.earnedXp.hitpoints).toBeGreaterThan(0);
  });

  it("does not credit a monster when a skill source wins the chest route", () => {
    const chest = "test:Chest";
    const reward = "test:Reward";
    const snap = makeSnapshot({
      [chest]: makeItem(chest, [
        { kind: "monster", sourceId: "melvorD:Golbin", sourceName: "Golbin", probability: 0.0001, quantity: 1 },
        { kind: "skill", sourceId: "melvorD:Smithing", sourceName: "Smithing", probability: 1, quantity: 1 },
      ]),
      [reward]: makeItem(reward, [
        { kind: "chest", sourceId: chest, sourceName: "Chest", probability: 0.1, quantity: 1 },
      ]),
    });
    expect(estimate(snap).grindCredit.killsByMonster["melvorD:Golbin"]).toBeUndefined();
  });

  it("credits only the remaining Signet hunt after combat overlap", () => {
    const snap = makeSnapshot({ "melvorD:Signet_Ring_Half_B": makeItem("melvorD:Signet_Ring_Half_B") });
    snap.monsters["melvorD:Golbin"]!.combatLevel = 200;
    const alone = estimate(snap);
    const overlapped = estimate(snap, { remainingMonstersHours: 1 });
    expect(alone.grindCredit.killsByMonster["melvorD:Golbin"]).toBeCloseTo(2500);
    expect(overlapped.grindCredit.killsByMonster["melvorD:Golbin"]).toBeGreaterThan(0);
    expect(overlapped.grindCredit.killsByMonster["melvorD:Golbin"]).toBeLessThan(2500);
  });

  it("records only the additional Slayer Coin farm task kills", () => {
    const item = "test:ShopItem";
    const snap = makeSnapshot({
      [item]: makeItem(item, [
        { kind: "shop", sourceId: "test:Shop", sourceName: "Shop", probability: 1, quantity: 1, slayerCoinCost: 100_000 },
      ]),
    });
    const monster = snap.monsters["melvorD:Golbin"]!;
    const fight = evaluateBestMonsterFight({ snapshot: snap, monster, mods: emptySimModifiers(), progressionMode: "milestone", onSlayerTask: true });
    const slayerFightsPerHour = [{ monster, fight, count: 200, onTask: true }];
    const result = estimate(snap, { slayerFightsPerHour });
    expect(result.scEconomy.activeScFarmHours).toBe(2);
    expect(result.slayerTaskKills["melvorD:Golbin"]).toBe(400);
    expect(result.grindCredit.killsByMonster["melvorD:Golbin"]).toBe(400);
    expect(result.grindCredit.fights).toHaveLength(1);
    expect(result.grindCredit.fights[0]).toMatchObject({ count: 400, onTask: true, monster: { id: "melvorD:Golbin" } });
    expect(result.grindCredit.fights[0]!.fight).toBe(fight);
    const covered = estimate({ ...snap, slayerCoins: 100_000 }, { slayerFightsPerHour });
    expect(covered.slayerTaskKills).toEqual({});
    expect(covered.grindCredit.killsByMonster["melvorD:Golbin"]).toBeUndefined();
  });

  it("retains fractional direct and task samples for the same monster", () => {
    const drop = "test:Drop";
    const shop = "test:ShopItem";
    const snap = makeSnapshot({
      [drop]: makeItem(drop, [
        { kind: "monster", sourceId: "melvorD:Golbin", sourceName: "Golbin", probability: 0.4, quantity: 1 },
      ]),
      [shop]: makeItem(shop, [
        { kind: "shop", sourceId: "test:Shop", sourceName: "Shop", probability: 1, quantity: 1, slayerCoinCost: 25_000 },
      ]),
    });
    const monster = snap.monsters["melvorD:Golbin"]!;
    const fight = evaluateBestMonsterFight({ snapshot: snap, monster, mods: emptySimModifiers(), progressionMode: "milestone", onSlayerTask: true });
    const result = estimate(snap, { slayerFightsPerHour: [{ monster, fight, count: 3, onTask: true }] });
    const samples = result.grindCredit.fights.filter((sample) => sample.monster.id === "melvorD:Golbin");
    expect(samples.find((sample) => !sample.onTask)?.count).toBeCloseTo(2.5);
    expect(samples.find((sample) => sample.onTask)?.count).toBeCloseTo(1.5);
    expect(samples.reduce((sum, sample) => sum + sample.count, 0))
      .toBeCloseTo(result.grindCredit.killsByMonster["melvorD:Golbin"]!);
  });

  it("shares dungeon clears among direct rewards and the chest contents", () => {
    const dungeon = "test:Dungeon";
    const chest = "test:DungeonChest";
    const direct = (id: string) => makeItem(id, [
      { kind: "dungeon", sourceId: dungeon, sourceName: "Dungeon", probability: 1, quantity: 1 },
    ]);
    const snap = makeSnapshot({
      [chest]: direct(chest),
      "test:FirstReward": direct("test:FirstReward"),
      "test:ChestReward": makeItem("test:ChestReward", [
        { kind: "chest", sourceId: chest, sourceName: "Dungeon chest", probability: 0.01, quantity: 1 },
      ]),
    }, {
      dungeons: {
        [dungeon]: { id: dungeon, name: dungeon, completions: 0, monsterIds: ["melvorD:Golbin"], rewardChestId: chest, isGatekeeper: false },
      },
    });
    const result = estimate(snap);
    expect(result.dungeonClearsCredited[dungeon]).toBeCloseTo(100);
    expect(result.grindCredit.killsByMonster["melvorD:Golbin"]).toBeCloseTo(100);
    const directOnly = estimate({ ...snap, items: { [chest]: snap.items[chest]!, "test:FirstReward": snap.items["test:FirstReward"]! } });
    expect(directOnly.dungeonClearsCredited[dungeon]).toBe(1);
    expect(directOnly.grindCredit.killsByMonster["melvorD:Golbin"]).toBe(1);
  });

  it("matches Standard and Augmented drops to the next stronghold tier's requirements", () => {
    const id = "test:Stronghold";
    const source = (tier: string) => ({
      kind: "stronghold" as const, sourceId: id, sourceName: `Stronghold (${tier}): Test`,
      probability: 1, quantity: 1,
    });
    const snap = makeSnapshot({
      "test:S1": makeItem("test:S1", [source("Standard")]),
      "test:S2": makeItem("test:S2", [source("Standard")]),
      "test:A1": makeItem("test:A1", [source("Augmented")]),
      "test:A2": makeItem("test:A2", [source("Augmented")]),
      "test:Superior": makeItem("test:Superior", [source("Superior")]),
    }, {
      strongholds: {
        [id]: {
          id, name: id, monsterIds: ["melvorD:Golbin"],
          tierRequiredItems: { standard: [], augmented: ["test:S1", "test:S2"], superior: ["test:A1", "test:A2"] },
        },
      },
    });
    const result = estimate(snap);
    expect(result.strongholdPrerequisiteClearsCredited[id]).toBe(2);
    expect(result.strongholdClearsCredited[id]).toBe(1);
    expect(result.grindCredit.killsByMonster["melvorD:Golbin"]).toBe(3);
  });

  it("shares stronghold reward rolls and credits only selected tier routes", () => {
    const stronghold = "test:Stronghold";
    const source = { kind: "stronghold" as const, sourceId: stronghold, sourceName: "Stronghold (Superior): Test", probability: 0.01, quantity: 1 };
    const snap = makeSnapshot({
      "test:Stone": makeItem("test:Stone", [source]),
      "test:Gem": makeItem("test:Gem", [source]),
      "test:Other": makeItem("test:Other", [
        source,
        { kind: "skill", sourceId: "melvorD:Smithing", sourceName: "Smithing", probability: 1, quantity: 1 },
      ]),
    }, {
      strongholds: {
        [stronghold]: { id: stronghold, name: stronghold, monsterIds: ["melvorD:Golbin", "melvorD:Golbin"] },
      },
    });
    const result = estimate(snap);
    expect(result.strongholdClearsCredited[stronghold]).toBe(100);
    expect(result.grindCredit.killsByMonster["melvorD:Golbin"]).toBe(200);
  });

  it("selects fastest source instead of first-listed rare monster or chest drop", () => {
    const slowMonsterFirst = makeSnapshot({
      "melvorD:Steel_Bar": makeItem("melvorD:Steel_Bar", [
        { kind: "monster", sourceId: "melvorD:Golbin", sourceName: "Golbin", probability: 0.001, quantity: 1 },
        { kind: "skill", sourceId: "melvorD:Smithing", sourceName: "Smithing: Steel Bar", probability: 1, quantity: 1 },
      ]),
    });
    const res = estimateItemsAndEconomy({
      snapshot: slowMonsterFirst,
      mods: emptySimModifiers(),
      allowManualBossClears: true,
      masteryRemainingBySkill: { "melvorD:Smithing": 10 },
      passiveGpEarned: 0,
      slayerCoinsPerHour: 50_000,
      remainingMonstersHours: 0,
    });
    // Smithing mastery covers it directly (~0.015h) instead of ~1.0h+ Golbin rare drop grind.
    expect(res.itemsRng.expectedHours).toBeLessThan(0.1);
  });

  it("accounts for banked ingredients in Item Upgrades and distinguishes Herblore Tier I-III past Mastery 90", () => {
    const withEmptyBank = makeSnapshot({
      "melvorD:Ancient_Claw": makeItem("melvorD:Ancient_Claw", [
        {
          kind: "upgrade",
          sourceId: "melvorD:Ancient_Claw_Fragment",
          sourceName: "Upgrade",
          probability: 1,
          quantity: 1,
          inputs: [{ itemId: "melvorD:Ancient_Claw_Fragment", quantity: 100 }],
        },
      ]),
      "melvorD:Ancient_Claw_Fragment": makeItem(
        "melvorD:Ancient_Claw_Fragment",
        [{ kind: "monster", sourceId: "melvorD:Golbin", sourceName: "Golbin", probability: 0.02, quantity: 1 }],
        0,
        true
      ),
    });
    const with90Fragments = makeSnapshot({
      ...withEmptyBank.items,
      "melvorD:Ancient_Claw_Fragment": makeItem(
        "melvorD:Ancient_Claw_Fragment",
        [{ kind: "monster", sourceId: "melvorD:Golbin", sourceName: "Golbin", probability: 0.02, quantity: 1 }],
        90,
        true
      ),
    });

    const hEmpty = estimateItemsAndEconomy({
      snapshot: withEmptyBank,
      mods: emptySimModifiers(),
      allowManualBossClears: true,
      masteryRemainingBySkill: {},
      passiveGpEarned: 0,
      slayerCoinsPerHour: 50_000,
      remainingMonstersHours: 0,
    }).itemsRng.expectedHours;
    const hPartial = estimateItemsAndEconomy({
      snapshot: with90Fragments,
      mods: emptySimModifiers(),
      allowManualBossClears: true,
      masteryRemainingBySkill: {},
      passiveGpEarned: 0,
      slayerCoinsPerHour: 50_000,
      remainingMonstersHours: 0,
    }).itemsRng.expectedHours;
    expect(hPartial).toBeLessThan(hEmpty * 0.2);

    // Herblore Tier I-III locked past Mastery 90 requires Herblore Potion IV RNG rather than direct mastery.
    const herbSnap = makeSnapshot({
      "melvorF:Attack_Potion_I": makeItem("melvorF:Attack_Potion_I", [
        { kind: "skill", sourceId: "melvorD:Herblore", sourceName: "Herblore: Attack Potion", probability: 0.06, quantity: 1 },
      ]),
    });
    herbSnap.skills["melvorD:Herblore"]!.masteryActions = [
      {
        id: "melvorF:Attack_Potion",
        name: "Attack Potion",
        levelReq: 1,
        masteryLevel: 95,
        masteryXp: 9_000_000,
        baseIntervalMs: 2000,
        baseXp: 50,
        potionIds: ["melvorF:Attack_Potion_I", "melvorF:Attack_Potion_II", "melvorF:Attack_Potion_III", "melvorF:Attack_Potion_IV"],
        inputs: [],
        productQty: 1,
      },
    ];
    const hLocked = estimateItemsAndEconomy({
      snapshot: herbSnap,
      mods: emptySimModifiers(),
      allowManualBossClears: true,
      masteryRemainingBySkill: { "melvorD:Herblore": 50 },
      passiveGpEarned: 0,
      slayerCoinsPerHour: 50_000,
      remainingMonstersHours: 0,
    }).itemsRng.expectedHours;

    herbSnap.skills["melvorD:Herblore"]!.masteryActions[0]!.masteryLevel = 1;
    const hDirect = estimateItemsAndEconomy({
      snapshot: herbSnap,
      mods: emptySimModifiers(),
      allowManualBossClears: true,
      masteryRemainingBySkill: { "melvorD:Herblore": 50 },
      passiveGpEarned: 0,
      slayerCoinsPerHour: 50_000,
      remainingMonstersHours: 0,
    }).itemsRng.expectedHours;
    expect(hLocked).toBeGreaterThan(hDirect);
  });

  it("derives dynamic GP/hr from progression methods and Township passive Town Halls", () => {
    const early = makeSnapshot({}, { gp: 1_000_000 });
    early.skills = { "melvorD:Mining": makeSkill("melvorD:Mining", "Mining", 40, 40_000) };
    const earlyGp = estimateDynamicGpEconomy({
      snapshot: early,
      mods: emptySimModifiers(),
      progressionMode: "milestone",
    });

    const late = makeSnapshot({}, { gp: 1_000_000, townshipGpPerHour: 2_500_000 });
    const lateGp = estimateDynamicGpEconomy({
      snapshot: late,
      mods: emptySimModifiers(),
      estimatedActiveRunHours: 100,
      progressionMode: "milestone",
    });

    expect(lateGp.activeGpPerHour).toBeGreaterThan(earlyGp.activeGpPerHour);
    expect(lateGp.townshipPassiveGpPerHour).toBe(2_500_000);
    expect(lateGp.netGpToFarm).toBeLessThan(earlyGp.netGpToFarm);
  });

  it("uses live skillCatalog fishingAreas and fishingSpecialWeights for special item RNG", () => {
    const snap = makeSnapshot({
      "melvorD:Ancient_Ring_Of_Mastery": {
        id: "melvorD:Ancient_Ring_Of_Mastery",
        name: "Ancient Ring of Mastery",
        category: "Misc",
        type: "Ring",
        sellsForGp: 1000,
        discovered: false,
        bankQty: 0,
        equipped: false,
        sources: [],
      },
    });
    const baseHours = estimateItemsAndEconomy({
      snapshot: snap,
      mods: emptySimModifiers(),
      allowManualBossClears: true,
      masteryRemainingBySkill: {},
      passiveGpEarned: 0,
      slayerCoinsPerHour: 50_000,
      remainingMonstersHours: 0,
    }).itemsRng.expectedHours;

    snap.fishingSecretAreaUnlocked = true;
    snap.skillCatalog = {
      ...snap.skillCatalog!,
      fishingAreas: [{ id: "melvorD:SecretArea", name: "Secret", isSecret: true, fishChance: 70, junkChance: 10, specialChance: 20, fishIds: [] }],
      fishingSpecialWeights: [{ itemId: "melvorD:Ancient_Ring_Of_Mastery", weight: 1, totalWeight: 1000 }],
    };
    const boostedHours = estimateItemsAndEconomy({
      snapshot: snap,
      mods: emptySimModifiers(),
      allowManualBossClears: true,
      masteryRemainingBySkill: {},
      passiveGpEarned: 0,
      slayerCoinsPerHour: 50_000,
      remainingMonstersHours: 0,
    }).itemsRng.expectedHours;

    expect(boostedHours).toBeLessThan(baseHours);
  });

  describe("Agility course GP", () => {
    function course(secondCategory: number) {
      const skill = makeSkill("melvorD:Agility", "Agility", 99, 13_500_000);
      skill.intervalModPct = -10;
      skill.flatIntervalModMs = -100;
      const obstacles = [
        { id: "melvorF:CargoNet", name: "Cargo Net", category: 0, baseIntervalMs: 3000 },
        { id: "melvorF:RopeSwing", name: "Rope Swing", category: secondCategory, baseIntervalMs: 4000 },
      ].map((o) => ({
        ...o, level: 1, baseXp: 10, gpReward: 4625, liveGpCost: 0, liveItemCosts: [], modifiers: [],
      }));
      skill.masteryActions = obstacles.map((o) => ({
        id: o.id, name: o.name, levelReq: 1, masteryLevel: 99, masteryXp: 14_000_000,
        baseIntervalMs: o.baseIntervalMs, baseXp: o.baseXp, productQty: 1, inputs: [],
        currentIntervalMs: o.id === "melvorF:CargoNet" ? 1450 : 400,
      }));
      return makeSnapshot({}, {
        skills: { [skill.id]: skill },
        agilityCatalog: { obstacles, pillars: [] },
        agilityBuiltObstacleIds: secondCategory === 1 ? obstacles.map((o) => o.id) : [obstacles[0]!.id],
      });
    }

    it("applies only new interval changes to each built obstacle's captured time", () => {
      const snapshot = course(1);
      const mods = emptySimModifiers();
      const owned = estimateDynamicGpEconomy({ snapshot, mods, progressionMode: "owned" });
      expect(owned.bestMethodName).toBe("Agility: Built obstacle course");
      // 9250 GP per 1450 + 400 ms; the live skill modifiers are already included.
      expect(owned.activeGpPerHour).toBeCloseTo(18_000_000);

      mods.globalIntervalPct = -5;
      mods.skillIntervalBonusPct["melvorD:Agility"] = -15;
      mods.skillFlatIntervalMs["melvorD:Agility"] = -125;
      const adjusted = estimateDynamicGpEconomy({ snapshot, mods, progressionMode: "owned" });
      // 1035 ms rounds down to 1000 ms; 195 ms hits the 250 ms minimum.
      expect(adjusted.activeGpPerHour).toBeCloseTo(26_640_000);
    });

    it("chooses the faster effective obstacle per category for milestone GP", () => {
      const snapshot = course(0);
      const projected = estimateDynamicGpEconomy({ snapshot, mods: emptySimModifiers(), progressionMode: "milestone" });
      expect(projected.bestMethodName).toBe("Agility Course");
      // Rope Swing has the longer base interval but earns 4625 GP every 400 ms.
      expect(projected.activeGpPerHour).toBeCloseTo(41_625_000);
    });

    it("adds flat GP after applying the combined percentage and rounding each reward down", () => {
      const snapshot = course(0);
      const action = snapshot.skills["melvorD:Agility"]!.masteryActions[0]!;
      action.agilityGpGainPct = 50;
      action.agilityFlatGp = 10;
      snapshot.globalModifiers.currencyGainPct = 50;
      const rate = () => estimateDynamicGpEconomy({ snapshot, mods: emptySimModifiers(), progressionMode: "owned" });
      expect(rate().activeGpPerHour).toBeCloseTo((4625 * 2 + 10) * 3_600_000 / 1450);
      snapshot.globalModifiers.currencyGainPct = 0;
      expect(rate().activeGpPerHour).toBeCloseTo((6937 + 10) * 3_600_000 / 1450);
    });
  });

  it("simulates live Dragon Javelin, Fishing, Agility, and Township Town Hall GP rates", () => {
    const snap = makeSnapshot(
      {
        "melvorD:Redwood_Logs": { ...makeItem("melvorD:Redwood_Logs"), sellsForGp: 50 },
        "melvorD:Dragonite_Ore": { ...makeItem("melvorD:Dragonite_Ore"), sellsForGp: 100 },
        "melvorD:Coal_Ore": { ...makeItem("melvorD:Coal_Ore"), sellsForGp: 20 },
        "melvorD:Dragonite_Bar": { ...makeItem("melvorD:Dragonite_Bar"), sellsForGp: 300 },
        "melvorD:Dragon_Javelin_Heads": { ...makeItem("melvorD:Dragon_Javelin_Heads"), sellsForGp: 400 },
        "melvorF:Dragon_Javelin": { ...makeItem("melvorF:Dragon_Javelin"), sellsForGp: 650 },
        "melvorD:Raw_Whale": { ...makeItem("melvorD:Raw_Whale"), sellsForGp: 750 },
      },
      {
        gp: 0,
        townshipPopulation: 10_000,
        townHallCount: 0,
        townshipCatalog: { townHallMaxUpgrades: 8, townHallGpCost: 50_000_000, incompleteTasksCount: 0 },
        agilityCatalog: {
          obstacles: [
            {
              id: "melvorF:CargoNet",
              name: "Cargo Net",
              category: 0,
              level: 1,
              baseIntervalMs: 3000,
              baseXp: 10,
              gpReward: 100,
              liveGpCost: 0,
              liveItemCosts: [],
              modifiers: [],
            },
          ],
          pillars: [],
        },
      }
    );
    snap.skills["melvorD:Agility"] = makeSkill("melvorD:Agility", "Agility", 99, 13_500_000);
    snap.skills["melvorD:Township"] = makeSkill("melvorD:Township", "Township", 99, 13_500_000);
    snap.skills["melvorD:Woodcutting"]!.masteryActions = [
      { id: "melvorD:Redwood_Logs", name: "Redwood Logs", levelReq: 90, masteryLevel: 99, masteryXp: 14_000_000, baseIntervalMs: 15_000, baseXp: 180, productId: "melvorD:Redwood_Logs", productQty: 1, inputs: [] },
    ];
    snap.skills["melvorD:Mining"]!.masteryActions = [
      { id: "melvorD:Dragonite_Ore", name: "Dragonite Ore", levelReq: 95, masteryLevel: 99, masteryXp: 14_000_000, baseIntervalMs: 3000, baseXp: 150, productId: "melvorD:Dragonite_Ore", productQty: 1, inputs: [] },
      { id: "melvorD:Coal_Ore", name: "Coal Ore", levelReq: 30, masteryLevel: 99, masteryXp: 14_000_000, baseIntervalMs: 2500, baseXp: 50, productId: "melvorD:Coal_Ore", productQty: 1, inputs: [] },
    ];
    snap.skills["melvorD:Smithing"]!.masteryActions = [
      { id: "melvorD:Dragonite_Bar", name: "Dragonite Bar", levelReq: 95, masteryLevel: 99, masteryXp: 14_000_000, baseIntervalMs: 2000, baseXp: 100, productId: "melvorD:Dragonite_Bar", productQty: 1, inputs: [{ itemId: "melvorD:Dragonite_Ore", quantity: 1 }, { itemId: "melvorD:Coal_Ore", quantity: 6 }] },
      { id: "melvorD:Dragon_Javelin_Heads", name: "Dragon Javelin Heads", levelReq: 95, masteryLevel: 99, masteryXp: 14_000_000, baseIntervalMs: 2000, baseXp: 100, productId: "melvorD:Dragon_Javelin_Heads", productQty: 5, inputs: [{ itemId: "melvorD:Dragonite_Bar", quantity: 1 }] },
    ];
    snap.skills["melvorD:Fletching"]!.masteryActions = [
      { id: "melvorF:Dragon_Javelin", name: "Dragon Javelin", levelReq: 92, masteryLevel: 99, masteryXp: 14_000_000, baseIntervalMs: 2000, baseXp: 120, productId: "melvorF:Dragon_Javelin", productQty: 5, inputs: [{ itemId: "melvorD:Dragon_Javelin_Heads", quantity: 5 }, { itemId: "melvorD:Redwood_Logs", quantity: 1 }] },
    ];
    snap.skills["melvorD:Fishing"]!.masteryActions = [
      { id: "melvorD:Raw_Whale", name: "Whale", levelReq: 95, masteryLevel: 99, masteryXp: 14_000_000, baseIntervalMs: 8000, baseXp: 100, productId: "melvorD:Raw_Whale", productQty: 1, inputs: [] },
    ];

    snap.skills["melvorD:Smithing"]!.preservationPct = 50;
    snap.skills["melvorD:Smithing"]!.doublingPct = 30;
    snap.skills["melvorD:Fletching"]!.preservationPct = 50;
    snap.skills["melvorD:Fletching"]!.doublingPct = 30;
    const eco = estimateDynamicGpEconomy({
      snapshot: snap,
      mods: emptySimModifiers(),
      totalGpNeeded: 500_000_000,
      estimatedActiveRunHours: 2500,
      progressionMode: "milestone",
    });
    expect(eco.bestMethodName).toBe("Dragon Javelins");
    expect(eco.activeGpPerHour).toBeGreaterThan(1_000_000);
    // Town Hall projection uses townshipPopulation * 15 * 0.8 = 120,000 GP/hr -> not worth 400M capital
    expect(eco.townshipPassiveGpPerHour).toBe(0);
  });

  it("offsets shop GP with surplus GP > 200M, credits Fishing Mastery against Fishing Specials, and skips fake Dragon Javelins below levelReq", () => {
    const snap = makeSnapshot(
      {
        "melvorD:Expensive_Shop_Item": {
          ...makeItem("melvorD:Expensive_Shop_Item"),
          discovered: false,
          sources: [{ kind: "shop", sourceId: "melvorD:Shop1", sourceName: "Shop", probability: 1, quantity: 1, gpCost: 100_000_000 }],
        },
        "melvorD:Ancient_Ring_Of_Mastery": {
          ...makeItem("melvorD:Ancient_Ring_Of_Mastery"),
          discovered: false,
          sources: [],
        },
        "melvorD:Topaz": {
          ...makeItem("melvorD:Topaz"),
          discovered: false,
          sources: [{ kind: "skill", sourceId: "melvorD:Mining", sourceName: "Mining", probability: 0.005, quantity: 1 }],
        },
      },
      { gp: 350_000_000, fishingSecretAreaUnlocked: true }
    );
    snap.skillCatalog = {
      ...snap.skillCatalog!,
      fishingAreas: [{ id: "melvorD:SecretArea", name: "Secret", isSecret: true, fishChance: 70, junkChance: 10, specialChance: 10, fishIds: [] }],
      fishingSpecialWeights: [
        { itemId: "melvorD:Ancient_Ring_Of_Mastery", weight: 1, totalWeight: 1000 },
        { itemId: "melvorD:Topaz", weight: 100, totalWeight: 1000 },
      ],
    };
    const resNoFish = estimateItemsAndEconomy({
      snapshot: snap,
      mods: emptySimModifiers(),
      allowManualBossClears: true,
      masteryRemainingBySkill: { "melvorD:Fishing": 0 },
      passiveGpEarned: 0,
      slayerCoinsPerHour: 50_000,
      remainingMonstersHours: 0,
    });
    const resWithFish = estimateItemsAndEconomy({
      snapshot: snap,
      mods: emptySimModifiers(),
      allowManualBossClears: true,
      masteryRemainingBySkill: { "melvorD:Fishing": 300 },
      passiveGpEarned: 0,
      slayerCoinsPerHour: 50_000,
      remainingMonstersHours: 0,
    });
    // 350M GP covers both 200M Cape + 100M Shop item -> 0 GP farming hours!
    expect(resNoFish.gpEconomy.totalGpNeeded).toBe(0);
    expect(resNoFish.gpEconomy.activeGpFarmHours).toBe(0);
    // 300h of Fishing Mastery dramatically reduces residual Fishing Special RNG time.
    expect(resWithFish.itemsRng.expectedHours).toBeLessThan(resNoFish.itemsRng.expectedHours * 0.5);

    // Lv 80 save with real Dragon Javelin actions must NOT get fake 3.2M GP/hr Dragon Javelins.
    snap.skills["melvorD:Woodcutting"]!.level = 80;
    snap.skills["melvorD:Mining"]!.level = 80;
    snap.skills["melvorD:Smithing"]!.level = 80;
    snap.skills["melvorD:Fletching"]!.level = 80;
    snap.skills["melvorD:Woodcutting"]!.masteryActions = [
      { id: "melvorD:Redwood_Logs", name: "Redwood Logs", levelReq: 90, masteryLevel: 1, masteryXp: 0, baseIntervalMs: 15_000, baseXp: 180, productId: "melvorD:Redwood_Logs", productQty: 1, inputs: [] },
    ];
    snap.skills["melvorD:Mining"]!.masteryActions = [
      { id: "melvorD:Dragonite_Ore", name: "Dragonite Ore", levelReq: 95, masteryLevel: 1, masteryXp: 0, baseIntervalMs: 3000, baseXp: 150, productId: "melvorD:Dragonite_Ore", productQty: 1, inputs: [] },
    ];
    snap.skills["melvorD:Smithing"]!.masteryActions = [
      { id: "melvorD:Dragonite_Bar", name: "Dragonite Bar", levelReq: 95, masteryLevel: 1, masteryXp: 0, baseIntervalMs: 2000, baseXp: 100, productId: "melvorD:Dragonite_Bar", productQty: 1, inputs: [] },
      { id: "melvorD:Dragon_Javelin_Heads", name: "Dragon Javelin Heads", levelReq: 95, masteryLevel: 1, masteryXp: 0, baseIntervalMs: 2000, baseXp: 100, productId: "melvorD:Dragon_Javelin_Heads", productQty: 5, inputs: [] },
    ];
    snap.skills["melvorD:Fletching"]!.masteryActions = [
      { id: "melvorF:Dragon_Javelin", name: "Dragon Javelin", levelReq: 92, masteryLevel: 1, masteryXp: 0, baseIntervalMs: 2000, baseXp: 120, productId: "melvorF:Dragon_Javelin", productQty: 5, inputs: [] },
    ];
    const ownedEco = estimateDynamicGpEconomy({
      snapshot: snap,
      mods: emptySimModifiers(),
      progressionMode: "owned",
    });
    expect(ownedEco.bestMethodName).not.toBe("Dragon Javelins");
  });

  it("uses unlocked Leprechaun+Monkey GP synergy and exact Town Hall break-even under 1200h", () => {
    const snap = makeSnapshot({}, { gp: 10_000_000, townshipPopulation: 350_000, townHallCount: 0, townshipGpPerHour: 0 });
    snap.skills["melvorD:Thieving"] = {
      ...makeSkill("melvorD:Thieving", "Thieving", 99, 13_034_431),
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
          expectedLootGp: 1000,
          inputs: [],
          productQty: 1,
        },
      ],
    };
    snap.skills["melvorD:Township"] = makeSkill("melvorD:Township", "Township", 99, 13_034_431);
    snap.townshipCatalog = { townHallMaxUpgrades: 8, townHallGpCost: 100_000_000, incompleteTasksCount: 0 };

    const lockedGp = estimateDynamicGpEconomy({
      snapshot: snap,
      mods: emptySimModifiers(),
      totalGpNeeded: 300_000_000,
      estimatedActiveRunHours: 600,
    });
    snap.unlockedSummoningSynergies = ["melvorF:Leprechaun|melvorF:Monkey"];
    const unlockedGp = estimateDynamicGpEconomy({
      snapshot: snap,
      mods: emptySimModifiers(),
      totalGpNeeded: 300_000_000,
      estimatedActiveRunHours: 600,
      progressionMode: "milestone",
    });
    expect(unlockedGp.activeGpPerHour).toBeGreaterThan(lockedGp.activeGpPerHour * 2);
    expect(unlockedGp.bestMethodName).toContain("Leprechaun+Monkey");
    // 40,000 pop => ~600k GP/hr per Town Hall => 100M breaks even in ~167h (< 600 * 0.55 = 330h).
    expect(unlockedGp.townHallBreakEvenHours).toBeDefined();
    expect(unlockedGp.townHallBreakEvenHours!).toBeLessThan(250);
  });

  it("values raw fish sales after live and simulated special shifts and junk removal", () => {
    const snapshot = makeFishingSaleSnapshot();
    const mods = emptySimModifiers();
    const run = () => estimateDynamicGpEconomy({ snapshot, mods, progressionMode: "milestone" });
    const fullCatchRate = 10_000 * 3600;

    expect(run().activeGpPerHour).toBeCloseTo(0.75 * fullCatchRate);
    snapshot.globalModifiers.fishingSpecialShiftPct = 5;
    expect(run().activeGpPerHour).toBeCloseTo(0.70 * fullCatchRate);
    mods.fishingSpecialBonusPct = 10;
    expect(run().activeGpPerHour).toBeCloseTo(0.60 * fullCatchRate);
    snapshot.globalModifiers.cannotFishJunk = true;
    expect(run().activeGpPerHour).toBeCloseTo(0.75 * fullCatchRate);
  });

  it("uses the Fishing fallback only without modeled fish areas, not when specials cap out", () => {
    const snapshot = makeFishingSaleSnapshot();
    const mods = emptySimModifiers();
    mods.fishingSpecialBonusPct = 100;
    const run = () => estimateDynamicGpEconomy({ snapshot, mods, progressionMode: "milestone" });

    expect(run()).toMatchObject({ bestMethodName: "Mining + Gem Gloves", activeGpPerHour: 650_000 });

    delete snapshot.skillCatalog;
    snapshot.skills["melvorD:Fishing"]!.masteryActions = [];
    expect(run()).toMatchObject({
      bestMethodName: "Fishing (Whales / Magic Fish)",
      activeGpPerHour: 1_350_000,
    });
  });

  it("excludes modeled fish behind a secret or required-equipment lock", () => {
    const snapshot = makeFishingSaleSnapshot();
    const area = snapshot.skillCatalog!.fishingAreas[0]!;
    const bottle = makeItem("melvorD:Message_In_A_Bottle");
    const gear = { ...makeItem("test:FishingGear"), equipped: true };
    snapshot.items[bottle.id] = bottle;
    snapshot.items[gear.id] = gear;
    area.isSecret = true;
    area.requiredItemId = gear.id;
    const run = () => estimateDynamicGpEconomy({ snapshot, mods: emptySimModifiers(), progressionMode: "milestone" });

    expect(run()).toMatchObject({ bestMethodName: "Mining + Gem Gloves", activeGpPerHour: 650_000 });
    bottle.discovered = true;
    expect(run().bestMethodName).toBe("Mining + Gem Gloves");
    snapshot.fishingSecretAreaUnlocked = true;
    expect(run().bestMethodName).toBe("Fishing (Fish)");
    gear.equipped = false;
    expect(run()).toMatchObject({ bestMethodName: "Mining + Gem Gloves", activeGpPerHour: 650_000 });
  });

  it("pays Pig+Octopus on successful fish catches but charges upkeep on every attempt", () => {
    const snapshot = makeFishingSaleSnapshot();
    const cooking = makeSkill("melvorD:Cooking", "Cooking", 99, 13_500_000);
    const raw = snapshot.skills["melvorD:Fishing"]!.masteryActions[0]!;
    const cookedId = "melvorD:Cooked_Fish";
    cooking.masteryActions = [{
      ...raw,
      id: cookedId,
      productId: cookedId,
      inputs: [{ itemId: raw.productId!, quantity: 1 }],
    }];
    snapshot.skills[cooking.id] = cooking;
    snapshot.items[cookedId] = { ...makeItem(cookedId), sellsForGp: 10_000 };
    snapshot.unlockedSummoningSynergies = ["melvorF:Octopus|melvorF:Pig"];
    snapshot.globalModifiers.fishingSpecialShiftPct = 5;
    const mods = emptySimModifiers();
    mods.fishingSpecialBonusPct = 10;

    const economy = estimateDynamicGpEconomy({ snapshot, mods, progressionMode: "milestone" });
    expect(economy.bestMethodName).toBe("Fishing (Fish, Pig+Octopus)");
    // Without a Summoning skill fixture, tablet overhead is 180 GP and 0.00008 h per attempt.
    expect(economy.activeGpPerHour).toBeCloseTo((0.6 * (10_000 + 0.75 * 10_000) - 180) / (1 / 3600 + 0.00008));
  });

  it("does not invent cooked GP for Pig+Octopus when a fish has no cooking recipe", () => {
    const fish = makeSkill("melvorD:Fishing", "Fishing", 99, 13_500_000);
    fish.masteryActions = [
      {
        id: "melvorD:Uncooked_Fish",
        name: "Uncooked Fish",
        levelReq: 1,
        masteryLevel: 99,
        masteryXp: 13_034_431,
        baseIntervalMs: 1000,
        baseXp: 10,
        productId: "melvorD:Uncooked_Fish",
        productQty: 1,
        inputs: [],
      },
    ];
    const snap = makeSnapshot({
      "melvorD:Uncooked_Fish": { ...makeItem("melvorD:Uncooked_Fish"), sellsForGp: 10_000 },
    });
    snap.skills["melvorD:Fishing"] = fish;
    snap.skills["melvorD:Cooking"] = makeSkill("melvorD:Cooking", "Cooking", 99, 13_500_000);
    snap.unlockedSummoningSynergies = ["melvorF:Octopus|melvorF:Pig"];
    const economy = estimateDynamicGpEconomy({
      snapshot: snap,
      mods: emptySimModifiers(),
      progressionMode: "milestone",
    });
    expect(economy.bestMethodName).toContain("Fishing (Uncooked Fish)");
    expect(economy.bestMethodName).not.toContain("Pig+Octopus");
  });

  const npc = (name: string, levelReq: number, maxCurrencyGp: number) => ({
    id: `melvorD:${name}`,
    name,
    levelReq,
    masteryLevel: 1,
    masteryXp: 0,
    baseIntervalMs: 3000,
    baseXp: 10,
    perception: 100,
    maxCurrencyGp,
    inputs: [],
    productQty: 1,
  });

  it("limits owned Thieving advice to NPCs the save can reach now", () => {
    const snap = makeSnapshot({});
    snap.skills = {
      "melvorD:Thieving": {
        ...makeSkill("melvorD:Thieving", "Thieving", 77, 1_500_000),
        masteryActions: [npc("Near", 75, 500), npc("Far", 85, 50_000)],
      },
    };
    const owned = estimateDynamicGpEconomy({ snapshot: snap, mods: emptySimModifiers() });
    const milestone = estimateDynamicGpEconomy({
      snapshot: snap,
      mods: emptySimModifiers(),
      progressionMode: "milestone",
    });
    expect(owned.bestMethodName).toBe("Thieving: Near");
    expect(milestone.bestMethodName).toBe("Thieving (Far)");
  });

  it("requires Summoning levels for both familiars before advising a synergy", () => {
    const familiar = (name: string, levelReq: number) => ({
      ...npc(name, levelReq, 0),
      id: `melvorF:${name}`,
      productId: `melvorF:${name}`,
      productQty: 25,
      nonShardOptions: [],
    });
    const snap = makeSnapshot({});
    snap.skills = {
      "melvorD:Thieving": {
        ...makeSkill("melvorD:Thieving", "Thieving", 99, 13_034_431),
        masteryActions: [{ ...npc("Knight", 75, 1200), expectedLootGp: 1000 }],
      },
      "melvorD:Summoning": {
        ...makeSkill("melvorD:Summoning", "Summoning", 80, 2_000_000),
        masteryActions: [familiar("Leprechaun", 80), familiar("Monkey", 40)],
      },
    };
    snap.unlockedSummoningSynergies = ["melvorF:Leprechaun|melvorF:Monkey"];
    const met = estimateDynamicGpEconomy({ snapshot: snap, mods: emptySimModifiers() });
    expect(met.bestMethodName).toBe("Thieving: Knight (Leprechaun+Monkey)");
    expect(met.bestMethodSetup).toContain("Craft and equip Leprechaun and Monkey tablets");
    expect(met.bestMethodSetup.some((step) => step.startsWith("Resupply: Summoning:"))).toBe(true);

    snap.skills["melvorD:Summoning"]!.level = 79;
    const short = estimateDynamicGpEconomy({ snapshot: snap, mods: emptySimModifiers() });
    expect(short.bestMethodName).toBe("Thieving: Knight");
    expect(short.bestMethodSetup).toEqual(["Knight"]);
  });

  it("keeps global GP and doubling off the Leprechaun+Monkey auto-sale", () => {
    const rate = (expectedLootGp: number, boosted: boolean) => {
      const snap = makeSnapshot({});
      snap.skills = {
        "melvorD:Thieving": {
          ...makeSkill("melvorD:Thieving", "Thieving", 99, 13_034_431),
          doublingPct: boosted ? 100 : 0,
          masteryActions: [{ ...npc("Knight", 75, 1200), expectedLootGp }],
        },
      };
      snap.globalModifiers.currencyGainPct = boosted ? 50 : 0;
      snap.unlockedSummoningSynergies = ["melvorF:Leprechaun|melvorF:Monkey"];
      const eco = estimateDynamicGpEconomy({
        snapshot: snap,
        mods: emptySimModifiers(),
        progressionMode: "milestone",
      });
      expect(eco.bestMethodName).toContain("Leprechaun+Monkey");
      return eco.activeGpPerHour;
    };
    // Extra loot value only reaches GP through the sale.
    expect(rate(2000, true) - rate(1000, true)).toBeCloseTo(rate(2000, false) - rate(1000, false), 3);
  });

  it("keeps global GP off item sales and item doubling off pickpocketed GP", () => {
    const rate = (skillId: string, snap: CompletionSnapshot, gainPct: number, doublingPct: number) => {
      snap.globalModifiers.currencyGainPct = gainPct;
      snap.skills[skillId]!.doublingPct = doublingPct;
      return estimateDynamicGpEconomy({ snapshot: snap, mods: emptySimModifiers() }).activeGpPerHour;
    };
    const fishing = makeSnapshot({ "melvorD:Fish": { ...makeItem("melvorD:Fish"), sellsForGp: 100 } });
    fishing.skills = {
      "melvorD:Fishing": {
        ...makeSkill("melvorD:Fishing", "Fishing", 99, 13_034_431),
        masteryActions: [{ ...npc("Fish", 1, 0), productId: "melvorD:Fish" }],
      },
    };
    expect(rate("melvorD:Fishing", fishing, 50, 0)).toBeCloseTo(rate("melvorD:Fishing", fishing, 0, 0));

    const thieving = makeSnapshot({});
    thieving.skills = {
      "melvorD:Thieving": {
        ...makeSkill("melvorD:Thieving", "Thieving", 99, 13_034_431),
        masteryActions: [npc("Man", 1, 1000)],
      },
    };
    const plain = rate("melvorD:Thieving", thieving, 0, 0);
    expect(rate("melvorD:Thieving", thieving, 0, 100)).toBeCloseTo(plain);
    // Rolls 1..1000 average 500.5 GP. At +50%, the 500 odd rolls each lose half a GP.
    expect(rate("melvorD:Thieving", thieving, 50, 0)).toBeCloseTo(plain * (750.5 / 500.5));
  });

  it("applies an NPC's flat, minimum-roll and percentage Thieving GP bonuses", () => {
    const rate = (bonuses: { thievingFlatGp?: number; thievingFlatRewardGp?: number; thievingMinGpPct?: number; thievingGpGainPct?: number }) => {
      const snap = makeSnapshot({});
      snap.skills = {
        "melvorD:Thieving": {
          ...makeSkill("melvorD:Thieving", "Thieving", 99, 13_034_431),
          masteryActions: [{ ...npc("Man", 1, 1000), ...bonuses }],
        },
      };
      return estimateDynamicGpEconomy({ snapshot: snap, mods: emptySimModifiers() }).activeGpPerHour;
    };
    // Mean 600 for rolls 200..1000. Only the Thieving-specific +100 doubles.
    const boosted = { thievingMinGpPct: 20, thievingFlatGp: 100, thievingGpGainPct: 100, thievingFlatRewardGp: 50 };
    expect(rate(boosted)).toBeCloseTo(rate({}) * (1450 / 500.5));
  });

  it("values Leprechaun+Devil by its expected GP and item outcomes", () => {
    const snap = makeSnapshot({});
    snap.skills = {
      "melvorD:Thieving": {
        ...makeSkill("melvorD:Thieving", "Thieving", 99, 13_034_431),
        masteryActions: [{ ...npc("Knight", 75, 1000), expectedLootGp: 1000 }],
      },
    };
    const run = () =>
      estimateDynamicGpEconomy({ snapshot: snap, mods: emptySimModifiers(), progressionMode: "milestone" });
    snap.globalModifiers.currencyGainPct = 100;
    const plain = run();
    snap.unlockedSummoningSynergies = ["melvorF:Devil|melvorF:Leprechaun"];
    const devil = run();
    expect(devil.bestMethodName).toContain("Leprechaun+Devil");
    // Devil doubles the 1,101 GP payout, not just the unmodified roll.
    const hours = (1001 + 1000) / plain.activeGpPerHour;
    expect(devil.activeGpPerHour).toBeCloseTo((1101 * 1.35 + 1900 - 180) / (hours + 0.00008), 0);
  });

  it("invents no owned GP method when the save has no mastery actions", () => {
    const eco = estimateDynamicGpEconomy({ snapshot: makeSnapshot({}), mods: emptySimModifiers() });
    expect(eco.activeGpPerHour).toBe(0);
    expect(eco.bestMethodName).toBe("");
  });

  it("Step 2 reports owned GP metadata from supplied current methods without selling bank stock", () => {
    const snap = makeSnapshot({
      "melvorD:Controlled_Fish": { ...makeItem("melvorD:Controlled_Fish"), bankQty: 100, sellsForGp: 1000 },
    });
    const method: CurrentMethod = {
      id: "controlled:fishing-sale",
      name: "Controlled Fishing Sale",
      setup: ["Catch and sell one fish"],
      leadSkillIds: ["melvorD:Fishing"],
      hours: 1,
      lane: "active",
      xp: { "melvorD:Fishing": 10 },
      outputs: { "melvorD:Controlled_Fish": 1 },
      inputs: {},
      gp: 0,
      gpCost: 0,
      idleSafe: true,
    };
    const methods = indexCurrentMethods(snap, [method]);
    const eco = estimateDynamicGpEconomy({
      snapshot: snap,
      mods: emptySimModifiers(),
      methods,
    });
    expect(eco.bestMethodName).toBe("Controlled Fishing Sale");
    expect(eco.bestMethodSetup).toEqual(["Catch and sell one fish"]);
    expect(eco.activeGpPerHour).toBeCloseTo(1000, 9);
    expect(eco.townshipPassiveGpPerHour).toBe(0);
    expect(eco.townHallAdvice).toBeUndefined();
  });

  it("classifies Town Hall advice with the Cape projection's payback test", () => {
    const advise = (overrides: Partial<CompletionSnapshot>, totalGpNeeded = 300_000_000) => {
      const snap = makeSnapshot({}, overrides);
      snap.skills["melvorD:Township"] = makeSkill("melvorD:Township", "Township", 99, 13_034_431);
      snap.townshipCatalog = { townHallMaxUpgrades: 8, townHallGpCost: 100_000_000, incompleteTasksCount: 0 };
      return estimateDynamicGpEconomy({
        snapshot: snap,
        mods: emptySimModifiers(),
        totalGpNeeded,
        estimatedActiveRunHours: 600,
        progressionMode: "milestone",
      }).townHallAdvice!;
    };
    const build = advise({ townshipPopulation: 350_000 });
    expect(build.status).toBe("build");
    expect(build.gpPerHourPerHall).toBeCloseTo(525_000);
    expect(build.paybackHours).toBeCloseTo(190.5, 1);
    const save = advise({ townshipPopulation: 40_000 });
    expect(save.status).toBe("save");
    expect(save.gpPerHourPerHall).toBeCloseTo(60_000);
    expect(save.paybackHours).toBeCloseTo(1666.7, 1);
    expect(advise({ townshipPopulation: 39_999 }).status).toBe("locked");
    expect(advise({ townshipPopulation: 350_000, townHallCount: 8 }).status).toBe("complete");
    expect(advise({ townshipPopulation: 350_000 }, 0).status).toBe("covered");
    const unknown = advise({});
    expect(unknown.status).toBe("unknown");
    expect(unknown.gpPerHourPerHall).toBeUndefined();
    // A live rate with no built hall would only yield the invented fallback.
    expect(advise({ townshipGpPerHour: 1_000 }).status).toBe("unknown");
  });

  it("does not apply global GP modifiers to Township tax income", () => {
    const snap = makeSnapshot({}, { townshipGpPerHour: 1_000_000 });
    snap.globalModifiers.currencyGainPct = 50;
    const eco = estimateDynamicGpEconomy({
      snapshot: snap,
      mods: emptySimModifiers(),
      progressionMode: "milestone",
    });
    expect(eco.townshipPassiveGpPerHour).toBe(1_000_000);
  });
});
