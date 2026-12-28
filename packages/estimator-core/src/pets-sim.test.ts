import { describe, expect, it } from "vitest";
import { bestFarmingMasteryXpPerWallHour } from "./farming-township-sim.ts";
import { emptyCombatGrindCredit, monsterCoinGp } from "./combat-sim.ts";
import { emptySimModifiers } from "./mastery-sim.ts";
import { evaluateStrongholdClear, simulateCombatPets, simulateRemainingPets } from "./pets-sim.ts";
import type { CompletionSnapshot, SkillSnapshot } from "./types.ts";

function makeSkill(id: string, name: string, level: number, xp: number): SkillSnapshot {
  return {
    id,
    name,
    level,
    virtualLevel: level,
    xp,
    unlocked: true,
    isCombat: id === "melvorD:Attack",
    hasMastery: id !== "melvorD:Attack",
    masteryPoolXp: 0,
    baseMasteryPoolCap: 4_500_000,
    effectiveMasteryPoolCap: 4_500_000,
    masteryActions:
      id === "melvorD:Attack"
        ? []
        : [
            {
              id: `${id}:Act`,
              name: `${name} Action`,
              levelReq: 1,
              masteryLevel: 99,
              masteryXp: 13_500_000,
              baseIntervalMs: 3000,
              baseXp: 100,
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
    realmTotalMasteryActions: 5,
    realmUnlockedMasteryActions: 5,
    realmCurrentMasteryLevels: 450,
    masteryTokenChancePct: 0.05,
  };
}

function makePetSnapshot(overrides: Partial<CompletionSnapshot> = {}): CompletionSnapshot {
  return {
    gamemodeId: "melvorD:Standard",
    gamemodeName: "Standard",
    isHardcore: false,
    isSupportedMode: true,
    hasExpansionsActive: false,
    gp: 50_000_000,
    slayerCoins: 0,
    combat: {
      maxHitpoints: 990,
      autoEatThresholdPct: 40,
      autoEatEfficiencyPct: 100,
      damageReductionPct: 45,
      attackIntervalMs: 2400,
      attackType: "melee",
      accuracy: 25_000,
      minHit: 100,
      maxHit: 450,
      evasionMelee: 18_000,
      evasionRanged: 18_000,
      evasionMagic: 18_000,
      monsterRespawnMs: 3000,
      hasSlayerBypass: false,
      slayerAreaNegation: 0,
    },
    skills: {
      "melvorD:Mining": makeSkill("melvorD:Mining", "Mining", 99, 13_500_000),
      "melvorD:Woodcutting": makeSkill("melvorD:Woodcutting", "Woodcutting", 99, 13_500_000),
      "melvorD:Farming": makeSkill("melvorD:Farming", "Farming", 99, 13_500_000),
    },
    items: {},
    monsters: {
      "melvorF:BossA": {
        id: "melvorF:BossA",
        name: "Stronghold Boss",
        combatLevel: 450,
        killCount: 1,
        isBoss: true,
        maxHitpoints: 5000,
        attackType: "ranged",
        maxHit: 250,
        attackIntervalMs: 3000,
        evasionMelee: 15_000,
        evasionRanged: 20_000,
        evasionMagic: 20_000,
        accuracy: 20_000,
        damageReductionPct: 20,
        slayerLevelReq: 0,
        inSlayerArea: false,
        dropItems: [],
      },
    },
    dungeons: {
      "melvorF:Into_the_Mist": {
        id: "melvorF:Into_the_Mist",
        name: "Into the Mist",
        completions: 2,
        monsterIds: ["melvorF:BossA"],
        fixedPetClears: true,
        isGatekeeper: true,
      },
    },
    strongholds: {
      "melvorF:StrongholdOfTheGods": {
        id: "melvorF:StrongholdOfTheGods",
        name: "Stronghold of the Gods",
        monsterIds: Array.from({ length: 40 }, () => "melvorF:BossA"),
        petId: "melvorF:GodStronghold",
        superiorDamageBonusPct: 82,
      },
    },
    pets: {},
    shopPurchasedIds: [],
    agilityBuiltObstacleIds: [],
    astrologyPurchasedLevels: {},
    summoningMarkCounts: {},
    townshipTasksCompleted: 0,
    townshipBuildingCount: 40,
    farmingPlotCount: 25,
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
      masteryCurrent: 45_000,
      masteryMax: 55_044,
      itemsCurrent: 1200,
      itemsMax: 1281,
      monstersCurrent: 155,
      monstersMax: 161,
      petsCurrent: 50,
      petsMax: 56,
      totalPercent: 92,
    },
    ...overrides,
  };
}

describe("pets-sim", () => {
  it("subtracts credited superior and prerequisite clears from stronghold pet work and cache replay", () => {
    const id = "melvorF:StrongholdOfTheGods";
    const snap = makePetSnapshot({
      pets: {
        "test:Pet": {
          id: "test:Pet", name: "Pet", unlocked: false, acquiredBy: "Stronghold",
          sourceKind: "stronghold", sourceId: id, weight: 10,
        },
      },
    });
    const credit = emptyCombatGrindCredit();
    const options = { snapshot: snap, mods: emptySimModifiers(), allowManualBossClears: true };
    const baseline = simulateCombatPets({ ...options, grindCredit: credit });
    const partialCredit = emptyCombatGrindCredit();
    const partial = simulateCombatPets({
      ...options, strongholdClearsCredited: { [id]: 5 },
      strongholdPrerequisiteClearsCredited: { [id]: 2 }, grindCredit: partialCredit,
    });
    const replayCredit = emptyCombatGrindCredit();
    const replay = simulateCombatPets({
      ...options, strongholdClearsCredited: { [id]: 5 },
      strongholdPrerequisiteClearsCredited: { [id]: 2 }, grindCredit: replayCredit,
    });
    expect(partial.expectedHours / baseline.expectedHours).toBeCloseTo((10 * 0.9 ** 5) / 12);
    expect(partialCredit.killsByMonster["melvorF:BossA"]).toBeCloseTo(40 * 10 * 0.9 ** 5);
    expect(replay).toEqual(partial);
    expect(replayCredit).toEqual(partialCredit);
    expect(partialCredit.fights).toHaveLength(1);
    expect(partialCredit.fights[0]!.count).toBeCloseTo(40 * 10 * 0.9 ** 5);
    snap.combatGp = { perHit: 1 };
    const payout = monsterCoinGp({ snapshot: snap, extraPct: 0, kills: partialCredit.killsByMonster, fights: partialCredit.fights });
    const replayPayout = monsterCoinGp({ snapshot: snap, extraPct: 0, kills: replayCredit.killsByMonster, fights: replayCredit.fights });
    expect(payout).toBeGreaterThan(0);
    expect(replayPayout).toBeCloseTo(payout);

    const certain = makePetSnapshot({
      pets: {
        "test:Pet": {
          id: "test:Pet", name: "Pet", unlocked: false, acquiredBy: "Stronghold",
          sourceKind: "stronghold", sourceId: id, weight: 1,
        },
      },
    });
    const coveredCredit = emptyCombatGrindCredit();
    const covered = simulateCombatPets({
      snapshot: certain, mods: emptySimModifiers(), allowManualBossClears: true,
      strongholdClearsCredited: { [id]: 1 }, strongholdPrerequisiteClearsCredited: { [id]: 2 },
      grindCredit: coveredCredit,
    });
    expect(covered.expectedHours).toBe(0);
    expect(coveredCredit.killsByMonster).toEqual({});
  });

  it("does not repay fixed monster pet kills scheduled by the item grind", () => {
    const id = "melvorF:BossA";
    const snap = makePetSnapshot({
      pets: {
        "test:MonsterPet": {
          id: "test:MonsterPet", name: "Pet", unlocked: false, acquiredBy: "Monster",
          sourceKind: "monster", sourceId: id, weight: 11,
        },
      },
    });
    const options = { snapshot: snap, mods: emptySimModifiers(), allowManualBossClears: true };
    const base = simulateCombatPets(options);
    const credit = emptyCombatGrindCredit();
    const partial = simulateCombatPets({ ...options, monsterKillsCredited: { [id]: 6 }, grindCredit: credit });
    expect(partial.expectedHours / base.expectedHours).toBeCloseTo(0.4);
    expect(credit.killsByMonster[id]).toBe(4);
    const covered = simulateCombatPets({ ...options, monsterKillsCredited: { [id]: 10 } });
    expect(covered.expectedHours).toBe(0);
  });

  it("reports only additional fixed dungeon pet clears, including on cache hits", () => {
    const id = "melvorF:Into_the_Mist";
    const snap = makePetSnapshot({
      pets: {
        "test:Pablo": {
          id: "test:Pablo", name: "Pablo", unlocked: false, acquiredBy: "Dungeon",
          sourceKind: "dungeon", sourceId: id, weight: 5,
        },
      },
    });
    const options = {
      snapshot: snap, mods: emptySimModifiers(), allowManualBossClears: true,
      dungeonClearsCredited: { [id]: 1 },
    };
    const first = simulateCombatPets(options);
    const cached = simulateCombatPets(options);
    expect(first.dungeonPetClears[id]).toBe(2);
    expect(cached.dungeonPetClears).toEqual(first.dungeonPetClears);
    const covered = simulateCombatPets({ ...options, dungeonClearsCredited: { [id]: 3 } });
    expect(covered.dungeonPetClears[id]).toBe(0);
    expect(covered.expectedHours).toBe(0);
  });

  it("models multi-monster Superior Strongholds instead of flat 0.04h", () => {
    const snap = makePetSnapshot({
      pets: {
        "melvorF:GodStronghold": {
          id: "melvorF:GodStronghold",
          name: "Maxwell",
          unlocked: false,
          acquiredBy: "Stronghold of the Gods",
          sourceKind: "stronghold",
          sourceId: "melvorF:StrongholdOfTheGods",
          weight: 250,
        },
      },
    });
    const clear = evaluateStrongholdClear({
      snapshot: snap,
      strongholdId: "melvorF:StrongholdOfTheGods",
      mods: emptySimModifiers(),
      allowManualClears: true,
    });
    expect(clear.seconds).toBeGreaterThan(200);

    const res = simulateRemainingPets({
      snapshot: snap,
      mods: emptySimModifiers(),
      allowManualBossClears: true,
      skillTotalHoursBySkill: {},
    });
    expect(res.activeRng.expectedHours).toBeGreaterThan(15);
  });

  it("models deterministic Pablo ITM clears, exact Saki 120 Mastery distance, and survival skill-pet overlap", () => {
    const snap = makePetSnapshot({
      pets: {
        "melvorF:Pablo": {
          id: "melvorF:Pablo",
          name: "Pablo",
          unlocked: false,
          acquiredBy: "Into the Mist",
          sourceKind: "dungeon",
          sourceId: "melvorF:Into_the_Mist",
          weight: 5,
        },
        "melvorD:Rocky": {
          id: "melvorD:Rocky",
          name: "Rocky",
          unlocked: false,
          acquiredBy: "Mining",
          sourceKind: "skill",
          skillId: "melvorD:Mining",
        },
      },
    });

    // Pablo has 2 completions -> deterministic 3 remaining clears (expected === p50 === p90).
    const noQueue = simulateRemainingPets({
      snapshot: snap,
      mods: emptySimModifiers(),
      allowManualBossClears: true,
      skillTotalHoursBySkill: {},
    });
    const withHugeMiningQueue = simulateRemainingPets({
      snapshot: snap,
      mods: emptySimModifiers(),
      allowManualBossClears: true,
      skillTotalHoursBySkill: { "melvorD:Mining": 400 },
    });
    // Mining queue covers Rocky almost completely via action survival probability.
    expect(withHugeMiningQueue.activeRng.expectedHours).toBeLessThan(noQueue.activeRng.expectedHours * 0.5);

    // Saki takes 0h when an action already reached 104,273,167 MXP.
    const sakiSnap = makePetSnapshot({
      pets: {
        "melvorF:Saki": {
          id: "melvorF:Saki",
          name: "Saki",
          unlocked: false,
          acquiredBy: "Mastery 120",
          sourceKind: "mastery120",
        },
      },
    });
    const sakiIncomplete = simulateRemainingPets({
      snapshot: sakiSnap,
      mods: emptySimModifiers(),
      allowManualBossClears: true,
      skillTotalHoursBySkill: {},
    });
    expect(sakiIncomplete.activeRng.expectedHours).toBeGreaterThan(10);

    sakiSnap.skills["melvorD:Mining"]!.masteryActions[0]!.masteryXp = 105_000_000;
    const sakiDone = simulateRemainingPets({
      snapshot: sakiSnap,
      mods: emptySimModifiers(),
      allowManualBossClears: true,
      skillTotalHoursBySkill: {},
    });
    expect(sakiDone.activeRng.expectedHours).toBe(0);
  });

  it("models Summoning Mark discovery and passive coverage across incomplete skills", () => {
    const base = makePetSnapshot({
      pets: {
        "melvorF:Mark": {
          id: "melvorF:Mark",
          name: "Mark",
          unlocked: false,
          acquiredBy: "Summoning",
          sourceKind: "summoningMark4",
        },
      },
      summoningMarks: [
        {
          id: "melvorF:Mole",
          tier: 1,
          count: 0,
          skillIds: ["melvorD:Mining"],
          levelReq: 1,
          tabletDiscovered: false,
        },
      ],
    });
    const noQueue = simulateRemainingPets({
      snapshot: base,
      mods: emptySimModifiers(),
      allowManualBossClears: true,
      skillTotalHoursBySkill: {},
    });
    const coveredByMining = simulateRemainingPets({
      snapshot: base,
      mods: emptySimModifiers(),
      allowManualBossClears: true,
      skillTotalHoursBySkill: { "melvorD:Mining": 120 },
    });
    expect(noQueue.activeRng.expectedHours).toBeGreaterThan(1);
    expect(coveredByMining.activeRng.expectedHours).toBeLessThan(noQueue.activeRng.expectedHours * 0.5);
  });

  it("does not cap slow Tier 3 Summoning Mark discovery at 0.25h per mark", () => {
    const base = makePetSnapshot({
      pets: {
        "melvorF:Mark": {
          id: "melvorF:Mark",
          name: "Mark",
          unlocked: false,
          acquiredBy: "Summoning",
          sourceKind: "summoningMark4",
        },
      },
      summoningMarks: [
        {
          id: "melvorF:Yak",
          tier: 3,
          count: 0,
          skillIds: ["melvorD:Woodcutting"],
          levelReq: 90,
          tabletDiscovered: false,
        },
      ],
    });
    const res = simulateRemainingPets({
      snapshot: base,
      mods: emptySimModifiers(),
      allowManualBossClears: true,
      skillTotalHoursBySkill: {},
    });
    // 31 marks at Tier 3 (~(2*2400)/(2000*16) % = 0.015%) takes >> 0.25h/mark (~13h total).
    expect(res.activeRng.expectedHours).toBeGreaterThan(10);
  });

  it("retains the modified Superior monsters and grouped counts in the clear cache", () => {
    const snap = makePetSnapshot({});
    const id = "melvorF:StrongholdOfTheGods";
    snap.strongholds![id]!.superiorPassives = [
      { modifierId: "melvorD:maxHitpoints", value: 50 },
      { modifierId: "melvorD:maxHit", value: 20 },
    ];
    const options = { snapshot: snap, strongholdId: id, mods: emptySimModifiers(), allowManualClears: true };
    const clear = evaluateStrongholdClear(options);
    expect(clear.fights).toHaveLength(1);
    expect(clear.fights[0]!.count).toBe(40);
    expect(clear.fights[0]!.monster.maxHitpoints).toBe(7500);
    expect(clear.fights[0]!.monster.maxHit).toBe(300);
    expect(evaluateStrongholdClear(options).fights).toEqual(clear.fights);
  });

  it("lowers the safe HP threshold for Superior Stronghold of the Gods waves", () => {
    const snapshot = makePetSnapshot();
    const id = "melvorF:StrongholdOfTheGods";
    const controlId = "test:UnafflictedStronghold";
    const stronghold = snapshot.strongholds![id]!;
    snapshot.strongholds![controlId] = { ...stronghold, id: controlId };
    const options = { snapshot, mods: emptySimModifiers(), allowManualClears: true };
    const afflicted = evaluateStrongholdClear({ ...options, strongholdId: id }).fights[0]!.fight;
    const control = evaluateStrongholdClear({ ...options, strongholdId: controlId }).fights[0]!.fight;

    expect(afflicted.afflictionStacks.reachable).toBe(50);
    expect(control.afflictionStacks.reachable).toBe(0);
    expect(afflicted.autoEatThresholdHp).toBe(control.autoEatThresholdHp / 2);
  });

  it("caches combat-pet results across repeated calls with identical combat modifiers", () => {
    const base = makePetSnapshot({
      pets: {
        "melvorF:GodStronghold": {
          id: "melvorF:GodStronghold",
          name: "God Stronghold Pet",
          unlocked: false,
          acquiredBy: "Stronghold",
          sourceKind: "stronghold",
          sourceId: "melvorF:StrongholdOfTheGods",
          weight: 250,
        },
      },
    });
    const credit1 = emptyCombatGrindCredit();
    const credit2 = emptyCombatGrindCredit();
    const first = simulateRemainingPets({
      snapshot: base,
      mods: emptySimModifiers(),
      allowManualBossClears: true,
      skillTotalHoursBySkill: {},
      grindCredit: credit1,
    });
    const second = simulateRemainingPets({
      snapshot: base,
      mods: emptySimModifiers(),
      allowManualBossClears: true,
      skillTotalHoursBySkill: {},
      grindCredit: credit2,
    });
    expect(second.activeRng).toEqual(first.activeRng);
    expect(credit2).toEqual(credit1);
  });

  it("skips Stronghold prerequisite clears when tierRequiredItems are already owned", () => {
    const base = makePetSnapshot({
      strongholds: {
        "melvorF:StrongholdOfTheGods": {
          id: "melvorF:StrongholdOfTheGods",
          name: "Stronghold of the Gods",
          monsterIds: ["melvorD:Chicken"],
          tierRequiredItems: { standard: ["melvorF:Req1"], augmented: ["melvorF:Req2"], superior: [] },
        },
      },
      pets: {
        "melvorF:StrongholdPet": {
          id: "melvorF:StrongholdPet",
          name: "Stronghold Pet",
          unlocked: false,
          skillId: undefined,
          scaleWithMasteryPool: false,
          acquiredBy: "Stronghold",
          sourceKind: "stronghold",
          sourceId: "melvorF:StrongholdOfTheGods",
          weight: 250,
        },
      },
    });
    const noReq = simulateRemainingPets({
      snapshot: base,
      mods: { ...emptySimModifiers(), combatAccuracyPct: 1 },
      allowManualBossClears: true,
      skillTotalHoursBySkill: {},
    }).activeRng.expectedHours;

    base.items["melvorF:Req1"] = {
      id: "melvorF:Req1",
      name: "Req1",
      category: "Misc",
      type: "Misc",
      sellsForGp: 0,
      discovered: true,
      bankQty: 1,
      equipped: false,
      sources: [],
    };
    base.items["melvorF:Req2"] = {
      id: "melvorF:Req2",
      name: "Req2",
      category: "Misc",
      type: "Misc",
      sellsForGp: 0,
      discovered: true,
      bankQty: 1,
      equipped: false,
      sources: [],
    };
    const withReq = simulateRemainingPets({
      snapshot: base,
      mods: { ...emptySimModifiers(), combatAccuracyPct: 2 },
      allowManualBossClears: true,
      skillTotalHoursBySkill: {},
    }).activeRng.expectedHours;

    expect(withReq).toBeLessThan(noReq);
  });

  it("uses real Farming Mastery XP/wall-hr (not baseXp) in estimateSakiPetHours", () => {
    const snap = makePetSnapshot({
      skills: {
        "melvorD:Farming": {
          id: "melvorD:Farming",
          name: "Farming",
          level: 99,
          virtualLevel: 99,
          xp: 13_500_000,
          unlocked: true,
          isCombat: false,
          hasMastery: true,
          masteryPoolXp: 12_000_000,
          baseMasteryPoolCap: 12_000_000,
          effectiveMasteryPoolCap: 12_000_000,
          masteryActions: [
            {
              id: "melvorD:Magic_Logs",
              name: "Magic Tree",
              levelReq: 75,
              masteryLevel: 50,
              masteryXp: 101_333,
              baseIntervalMs: 57_600_000,
              growthMs: 57_600_000,
              baseXp: 10,
              productQty: 7,
              inputs: [],
              category: "melvorD:Tree",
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
          realmTotalMasteryActions: 24,
          realmUnlockedMasteryActions: 24,
          realmCurrentMasteryLevels: 1500,
          masteryTokenChancePct: 0.05,
        },
      },
      pets: {
        "melvorF:Saki": {
          id: "melvorF:Saki",
          name: "Saki",
          unlocked: false,
          acquiredBy: "Lv 120 Mastery",
          sourceKind: "mastery120",
        },
      },
    });
    // The live survival formula (50 + compost/2, 100% only with Weird Gloop or
    // `farmingCropsCannotDie`) no longer grants mastery-level immunity, so this fixture opts in.
    snap.globalModifiers.farmingCropsCannotDiePct = 100;
    const res = simulateRemainingPets({
      snapshot: snap,
      mods: emptySimModifiers(),
      allowManualBossClears: true,
      skillTotalHoursBySkill: { "melvorD:Farming": 150 },
    });
    // Saki gets a finite, positive estimate driven by real Farming mastery XP — far below the
    // >10,000h a baseXp-based rate would imply.
    expect(Number.isFinite(res.activeRng.expectedHours)).toBe(true);
    expect(res.activeRng.expectedHours).toBeGreaterThan(0);

    // The Farming wall-hr rate uses real mastery XP with the approved-plan base-game counts,
    // and 50% survival halves the expected harvest qty and thus the rate. makePetSnapshot
    // starts rich, so the control must also drop GP and the banked Weird Gloop (gloop compost
    // alone already yields 100% survival under the live formula).
    const farmMod = bestFarmingMasteryXpPerWallHour(snap, emptySimModifiers());
    const snapNoMod = structuredClone(snap);
    snapNoMod.globalModifiers.farmingCropsCannotDiePct = 0;
    snapNoMod.gp = 0;
    delete snapNoMod.items["melvorD:Weird_Gloop"];
    const farmNoMod = bestFarmingMasteryXpPerWallHour(snapNoMod, emptySimModifiers());
    expect(farmMod.mxpPerWallHour).toBeGreaterThan(10_000);
    expect(farmNoMod.mxpPerWallHour).toBeGreaterThan(0);
    expect(farmNoMod.mxpPerWallHour).toBeLessThan(farmMod.mxpPerWallHour);
  });

  it("deduplicates dungeon clears credited by items-sim and treats monster.pet.kills deterministically", () => {
    const snap = makePetSnapshot({
      dungeons: {
        "melvorD:Chicken_Coop": {
          id: "melvorD:Chicken_Coop",
          name: "Chicken Coop",
          completions: 0,
          monsterIds: ["melvorD:Chicken"],
          petId: "melvorD:Chick",
          isGatekeeper: false,
        },
      },
      monsters: {
        "melvorD:Chicken": {
          id: "melvorD:Chicken",
          name: "Chicken",
          combatLevel: 2,
          killCount: 40,
          isBoss: false,
          maxHitpoints: 20,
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
      pets: {
        "melvorD:Chick": {
          id: "melvorD:Chick",
          name: "Chick",
          unlocked: false,
          acquiredBy: "Dungeon",
          sourceKind: "dungeon",
          sourceId: "melvorD:Chicken_Coop",
          weight: 100,
        },
        "melvorD:MonPet": {
          id: "melvorD:MonPet",
          name: "MonPet",
          unlocked: false,
          acquiredBy: "Monster",
          sourceKind: "monster",
          sourceId: "melvorD:Chicken",
          weight: 50,
        },
      },
    });
    const noCredit = simulateRemainingPets({
      snapshot: snap,
      mods: emptySimModifiers(),
      allowManualBossClears: true,
      skillTotalHoursBySkill: {},
    });
    const withCredit = simulateRemainingPets({
      snapshot: snap,
      mods: emptySimModifiers(),
      allowManualBossClears: true,
      skillTotalHoursBySkill: {},
      dungeonClearsCredited: { "melvorD:Chicken_Coop": 150 },
    });
    // 150 credited dungeon clears cut residual dungeon pet hours by >75% (e^-1.5 ≈ 0.22).
    expect(withCredit.activeRng.expectedHours).toBeLessThan(noCredit.activeRng.expectedHours * 0.4);
  });

  it("uses the live Township pet chance per passive tick", () => {
    const pet = {
      id: "melvorD:TownshipPet",
      name: "Township Pet",
      unlocked: false,
      acquiredBy: "Township Tick",
      sourceKind: "townshipTick" as const,
      sourceId: "melvorD:Township",
      weight: 1,
    };
    const estimate = (townshipPetChancePerTick?: number) =>
      simulateRemainingPets({
        snapshot: makePetSnapshot({
          pets: { "melvorD:TownshipPet": pet },
          townshipPetChancePerTick,
        }),
        mods: emptySimModifiers(),
        allowManualBossClears: true,
        skillTotalHoursBySkill: {},
      });
    expect(estimate(1 / 240).wallHours).toBe(240);
    expect(estimate().wallHours).toBe(120);
  });
});
