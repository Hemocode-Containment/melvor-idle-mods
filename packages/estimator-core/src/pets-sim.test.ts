import { describe, expect, it } from "vitest";
import { emptyCombatGrindCredit, monsterCoinGp } from "./combat-sim.ts";
import { indexCurrentMethods } from "./current-methods.ts";
import type { CurrentMethod } from "./current-method-model.ts";
import { emptySimModifiers } from "./mastery-sim.ts";
import {
  createPetFarmJob,
  createPetFarmRounds,
  estimatePetFarms,
  evaluateStrongholdClear,
  simulateCombatPets,
  simulateRemainingPets,
  remainingPetThreshold,
} from "./pets-sim.ts";
import { computeSkillPetExpectation, markDiscoveryChancePct, xpForLevel } from "./rates.ts";
import { DEFAULT_ESTIMATOR_CONFIG } from "./types.ts";
import type {
  BaseItemSnapshot,
  CompletionSnapshot,
  MasteryActionSnapshot,
  PetSnapshot,
  PetFarmAdvice,
  SkillSnapshot,
} from "./types.ts";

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
      "melvorD:Hitpoints": { ...makeSkill("melvorD:Hitpoints", "Hitpoints", 99, 13_500_000), isCombat: true, hasMastery: false },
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
        tierRequiredItems: { standard: [], augmented: [], superior: [] },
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
      masteryMax: 54_945,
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
  it("counts only whole eligible fixed encounters, and blocks the unrepresented Raid trigger", () => {
    const id = "melvorF:BossA";
    const pet: PetSnapshot = { id: "test:Pet", name: "Pet", unlocked: false, acquiredBy: "Monster",
      sourceKind: "monster", sourceId: id, weight: 5 };
    const snap = makePetSnapshot({ pets: { [pet.id]: pet } });
    expect(remainingPetThreshold(snap, pet, { [id]: 3 }, {})).toBe(1);
    expect(remainingPetThreshold(snap, pet, { [id]: 4 }, {})).toBe(0);
    expect(remainingPetThreshold(snap, pet, { [id]: 3.5 }, {})).toBeUndefined();
    expect(remainingPetThreshold(snap, { ...pet, id: "melvorD:GoldenGolbin" }, {}, {})).toBeUndefined();
  });

  it("counts only a certain final Village trigger when Raid kills are unknown", () => {
    const id = "melvorD:Golbin";
    const pet: PetSnapshot = { id: "melvorD:GoldenGolbin", name: "Golden Golbin", unlocked: false,
      acquiredBy: "Golbin", sourceKind: "monster", sourceId: id, weight: 42_069 };
    const boss = makePetSnapshot().monsters["melvorF:BossA"]!;
    const snapshot = makePetSnapshot({ monsters: { [id]: { ...boss, id, killCount: 42_068 } }, dungeons: {} });
    expect(remainingPetThreshold(snapshot, pet, {}, {})).toBe(1);
    expect(remainingPetThreshold(snapshot, pet, { [id]: 1 }, {})).toBe(0);
    expect(remainingPetThreshold(snapshot, pet, { [id]: 0.5 }, {})).toBeUndefined();
    expect(remainingPetThreshold({ ...snapshot, monsters: { [id]: { ...boss, id, killCount: 42_067 } } },
      pet, { [id]: 1 }, {})).toBeUndefined();
    const dungeon = { id: "test:Dungeon", name: "Dungeon", completions: 0,
      monsterIds: [id], isGatekeeper: false };
    expect(remainingPetThreshold({ ...snapshot, dungeons: { [dungeon.id]: dungeon } },
      pet, { [id]: 1 }, {})).toBeUndefined();
  });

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
    expect(partial.expectedHours / baseline.expectedHours).toBeCloseTo(0.9 ** 5);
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

  it("blocks random-stopping credits instead of treating expected kills as deterministic", () => {
    const id = "melvorF:BossA";
    const snap = makePetSnapshot({ pets: {
      "test:Pet": { id: "test:Pet", name: "Pet", unlocked: false, acquiredBy: "Monster",
        sourceKind: "monster", sourceId: id, weight: 11 },
    } });
    const params = { snapshot: snap, mods: emptySimModifiers(), allowManualBossClears: true };
    const randomCredits = { monsters: new Set([id]), dungeons: new Set<string>(),
      strongholds: new Set<string>(), slayerAreas: new Set<string>() };
    const blocked = simulateCombatPets({ ...params, monsterKillsCredited: { [id]: 6 }, randomCredits });
    expect(blocked.blockers.some((b) => b.includes("joint distribution"))).toBe(true);
    expect(blocked.rows).toHaveLength(0);
    expect(simulateCombatPets({ ...params, monsterKillsCredited: { [id]: 6.5 } }).blockers)
      .toContainEqual(expect.stringContaining("joint distribution"));
    expect(simulateCombatPets({ ...params, monsterKillsCredited: { [id]: 6 } }).blockers).toEqual([]);
  });

  it("does not credit a random dungeon collection stopping time as independent pet rolls", () => {
    const id = "test:Dungeon";
    const petId = "test:DungeonPet";
    const randomCredits = { monsters: new Set<string>(), dungeons: new Set([id]),
      strongholds: new Set<string>(), slayerAreas: new Set<string>() };
    const params = { mods: emptySimModifiers(), allowManualBossClears: true,
      dungeonClearsCredited: { [id]: 4 }, randomCredits };
    const pet = { id: petId, name: "Pet", unlocked: false, acquiredBy: "Dungeon",
      sourceKind: "dungeon" as const, sourceId: id, weight: 350 };
    const snapshot = makePetSnapshot({ pets: { [petId]: pet } });
    const missing = simulateCombatPets({ ...params, snapshot });
    expect(missing.blockers).toContainEqual(expect.stringContaining("joint distribution"));
    expect(missing.rows).toHaveLength(0);
    const owned = simulateCombatPets({ ...params, snapshot: makePetSnapshot({
      pets: { [petId]: { ...pet, unlocked: true } },
    }) });
    expect(owned.blockers).toEqual([]);
    expect(owned.rows).toHaveLength(0);
    expect(owned.expectedHours).toBe(0);
  });

  it("reports a farming pet blocker without a proven farming path", () => {
    const pet: PetSnapshot = { id: "melvorD:LarryTheLonelyLizard", name: "Larry", unlocked: false,
      acquiredBy: "Farming", sourceKind: "skill", skillId: "melvorD:Farming" };
    const snap = makePetSnapshot({ pets: { [pet.id]: pet } });
    const result = simulateRemainingPets({ snapshot: snap, mods: emptySimModifiers(),
      allowManualBossClears: true });
    expect(result.blockers).toContainEqual(expect.stringContaining(pet.id));
    expect(result.rows).toHaveLength(0);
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
    const id = "test:FixedDungeon";
    const snap = makePetSnapshot({
      pets: {
        "test:Pablo": {
          id: "test:Pablo", name: "Pablo", unlocked: false, acquiredBy: "Dungeon",
          sourceKind: "dungeon", sourceId: id, weight: 5,
        },
      },
    });
    snap.monsters["melvorF:BossA"]!.maxHit = 1;
    snap.monsters["melvorF:BossA"]!.accuracy = 1;
    snap.dungeons[id] = { ...snap.dungeons["melvorF:Into_the_Mist"]!, id, isGatekeeper: false };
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
    });
    expect(res.activeRng.expectedHours).toBeGreaterThan(15);
  });

  it("keeps Pablo's fixed clears without pricing unverified skill-pet rolls", () => {
    const snap = makePetSnapshot({
      pets: {
        "melvorF:Pablo": {
          id: "melvorF:Pablo",
          name: "Pablo",
          unlocked: false,
          acquiredBy: "Into the Mist",
          sourceKind: "dungeon",
          sourceId: "test:PabloDungeon",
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

    snap.monsters["melvorF:BossA"]!.maxHit = 1;
    snap.monsters["melvorF:BossA"]!.accuracy = 1;
    snap.dungeons["test:PabloDungeon"] = {
      ...snap.dungeons["melvorF:Into_the_Mist"]!, id: "test:PabloDungeon", isGatekeeper: false,
    };
    const params = { snapshot: snap, mods: emptySimModifiers(), allowManualBossClears: true };
    const pablo = simulateCombatPets(params);
    expect(pablo.dungeonPetClears["test:PabloDungeon"]).toBe(3);
    const result = simulateRemainingPets(params);
    expect(result.blockers).toContainEqual(expect.stringContaining("Rocky"));
    expect(result.rows).toEqual(pablo.rows);
    expect(result.activeRng.expectedHours).toBe(pablo.expectedHours);
  });

  it("keeps Saki unpriced until an eligible action exceeds the virtual Mastery 120 threshold", () => {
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
    const estimate = () => simulateRemainingPets({
      snapshot: sakiSnap, mods: emptySimModifiers(), allowManualBossClears: true,
    });
    const skill = sakiSnap.skills["melvorD:Mining"]!;
    const action = skill.masteryActions[0]!;
    action.masteryXp = xpForLevel(120);
    const incomplete = estimate();
    expect(incomplete.blockers).toContainEqual(expect.stringContaining("Saki"));
    expect(incomplete.rows).toEqual([]);

    action.masteryXp += 0.25;
    skill.unlocked = false;
    expect(estimate().rows).toEqual([]);
    skill.unlocked = true;
    action.levelReq = skill.level + 1;
    expect(estimate().rows).toEqual([]);
    action.levelReq = skill.level;
    const earned = estimate();
    expect(earned.blockers).toEqual([]);
    expect(earned.rows).toMatchObject([{ petId: "melvorF:Saki", expectedHours: 0 }]);
    expect(earned.activeRng.expectedHours).toBe(0);
    expect(earned.wallHours).toBe(0);
  });

  it("does not infer Summoning Mark progress from a skill with no tablet discovered", () => {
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
    const result = simulateRemainingPets({
      snapshot: base, mods: emptySimModifiers(), allowManualBossClears: true,
    });
    expect(result.blockers.some((b) => b.includes("Summoning mark rolls"))).toBe(true);
    expect(result.rows).toEqual([]);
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
    });
    expect(res.blockers.some((b) => b.includes("Summoning mark rolls"))).toBe(true);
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
      grindCredit: credit1,
    });
    const second = simulateRemainingPets({
      snapshot: base,
      mods: emptySimModifiers(),
      allowManualBossClears: true,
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
    });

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
    });

    // The required monster is absent; owning prerequisites does not prove farming safety.
    expect(noReq.blockers.some((b) => b.includes("idle-safe"))).toBe(true);
    expect(withReq.blockers.some((b) => b.includes("idle-safe"))).toBe(true);
  });

  it("does not assign Saki passive Farming time even with guaranteed crop survival", () => {
    const farm = makeSkill("melvorD:Farming", "Farming", 99, 13_500_000);
    farm.masteryActions[0]!.growthMs = 57_600_000;
    const snap = makePetSnapshot({
      skills: { [farm.id]: farm },
      pets: {
        "melvorF:Saki": {
          id: "melvorF:Saki", name: "Saki", unlocked: false,
          acquiredBy: "Mastery 120", sourceKind: "mastery120",
        },
      },
    });
    snap.globalModifiers.farmingCropsCannotDiePct = 100;
    const result = simulateRemainingPets({ snapshot: snap, mods: emptySimModifiers(), allowManualBossClears: true });
    expect(result.blockers).toContainEqual(expect.stringContaining("Saki"));
    expect(result.rows).toEqual([]);
    expect(result.wallHours).toBe(0);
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
    });
    const withCredit = simulateRemainingPets({
      snapshot: snap,
      mods: emptySimModifiers(),
      allowManualBossClears: true,
      dungeonClearsCredited: { "melvorD:Chicken_Coop": 150 },
    });
    // 150 credited dungeon clears cut residual dungeon pet hours by >75% (e^-1.5 ≈ 0.22).
    expect(withCredit.activeRng.expectedHours).toBeLessThan(noCredit.activeRng.expectedHours * 0.4);
  });

  it("blocks unproven Township shop purchases without pricing them or blocking B's roll", () => {
    const marcy: PetSnapshot = {
      id: "melvorF:Marcy",
      name: "Marcy",
      unlocked: false,
      acquiredBy: "Township",
      sourceKind: "townshipShop",
      requiresTownshipBuildings: 1,
    };
    const b: PetSnapshot = {
      id: "melvorF:B",
      name: "B",
      unlocked: false,
      acquiredBy: "Township",
      sourceKind: "townshipTick",
    };
    const estimate = (unlocked: boolean, townshipBuildingCount: number) =>
      simulateRemainingPets({
        snapshot: makePetSnapshot({
          townshipBuildingCount,
          skills: { "melvorD:Township": makeSkill("melvorD:Township", "Township", 99, 13_500_000) },
          townshipSavedClock: { active: true, created: true, ticksLeft: 72_000, maxTicks: 72_000 },
          pets: { [marcy.id]: { ...marcy, unlocked }, [b.id]: b },
        }),
        mods: emptySimModifiers(),
        allowManualBossClears: true,
      });

    for (const buildingCount of [0, 40]) {
      const result = estimate(false, buildingCount);
      expect(result.blockers).toContain(
        "Pet melvorF:Marcy: Township building requirements and shop purchase are not proven.",
      );
      expect(result.rows.some((row) => row.petId === marcy.id)).toBe(false);
      expect(result.wallHours).toBe(120);
      expect(result.rows.find((row) => row.petId === b.id)?.wallHours).toBe(120);
    }

    const owned = estimate(true, 40);
    expect(owned.blockers).toEqual([]);
    expect(owned.rows.some((row) => row.petId === marcy.id)).toBe(false);
    expect(owned.wallHours).toBe(120);
  });

  it("reports an eligible cat as a purchase, not a free pet roll", () => {
    const id = "melvorF:Marcy";
    const pet: PetSnapshot = { id, name: "Marcy", unlocked: false, acquiredBy: "Township",
      sourceKind: "townshipShop", requiresTownshipBuildings: 1 };
    const snapshot = makePetSnapshot({
      townshipMalcsCats: 1,
      skills: { "melvorD:Township": makeSkill("melvorD:Township", "Township", 35, 0) },
      pets: { [id]: pet },
      shopCatalog: [{ id, name: "Marcy", gpCost: 1_000_000, scCost: 0, itemCosts: [],
        containsItemIds: [], containsPetId: id, modifiers: [], requiresSkillId: "melvorD:Township",
        requiresSkillLevel: 35, requiresTownshipBuildings: 1 }],
    });
    const result = simulateRemainingPets({ snapshot, mods: emptySimModifiers(), allowManualBossClears: true });
    expect(result.rows).toEqual([]);
    expect(result.blockers).toContain(
      "Pet melvorF:Marcy: requires a 1,000,000 GP Township Shop purchase; shared funding is not established here.",
    );
  });

  it("uses the saved Township timer and blocks unverified chances", () => {
    const pet = {
      id: "melvorF:B",
      name: "B",
      unlocked: false,
      acquiredBy: "Township Tick",
      sourceKind: "townshipTick" as const,
      sourceId: "melvorD:Township",
      weight: 1,
    };
    const estimate = (townshipPetChancePerTick?: number) =>
      simulateRemainingPets({
        snapshot: makePetSnapshot({
          pets: { [pet.id]: pet },
          skills: { "melvorD:Township": makeSkill("melvorD:Township", "Township", 99, 13_500_000) },
          townshipSavedClock: { active: true, created: true, ticksLeft: 2, maxTicks: 72_000 },
          townshipPetChancePerTick,
        }),
        mods: emptySimModifiers(),
        allowManualBossClears: true,
      });
    expect(estimate(1 / 240).blockers[0]).toContain("verified per-tick chance");
    expect(estimate().wallHours).toBe(119 + 2 / 72_000);
  });
});

function farmMethod(id: string, overrides: Partial<CurrentMethod> = {}): CurrentMethod {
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

function farmItem(id: string, overrides: Partial<BaseItemSnapshot> = {}): BaseItemSnapshot {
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

function withAttackSkill(snapshot: CompletionSnapshot): CompletionSnapshot {
  return {
    ...snapshot,
    skills: {
      ...snapshot.skills,
      "melvorD:Attack": makeSkill("melvorD:Attack", "Attack", 99, 13_000_000),
    },
  };
}

function petSnapshot(pet: PetSnapshot): CompletionSnapshot {
  return makePetSnapshot({ pets: { [pet.id]: pet } });
}

describe("current-save pet farms", () => {
  it("funds an invoice from whole assured log stacks, not an integer mean or bonus drops", () => {
    const log = "melvorD:Normal_Logs";
    const snap = withAttackSkill(makePetSnapshot({
      gp: 0,
      items: { [log]: farmItem(log, { sellsForGp: 1 }) },
      pets: {
        "melvorF:Pablo": {
          id: "melvorF:Pablo", name: "Pablo", unlocked: false, acquiredBy: "Into the Mist",
          sourceKind: "dungeon", sourceId: "melvorF:Into_the_Mist", weight: 5,
        },
      },
    }));
    snap.skills["melvorD:Woodcutting"]!.masteryPoolXp = 2_250_000;
    const clear = farmMethod("combat:dungeon:itm", {
      sourceKind: "dungeon", sourceId: "melvorF:Into_the_Mist", leadSkillIds: ["melvorD:Attack"],
      hours: 0.5, gpCost: 1,
    });
    const cut = farmMethod("cut", { outputs: { [log]: 2 }, leadSkillIds: ["melvorD:Woodcutting"] });
    const farm = (source: CurrentMethod) => estimatePetFarms(
      snap, indexCurrentMethods(snap, [source, clear]), DEFAULT_ESTIMATOR_CONFIG,
    ).active;
    expect(farm(cut)).toBeUndefined();
    // Three remaining clears cost 3 GP. Two cuts assure two logs, sold together for 3 GP.
    const assured = { ...cut, outputs: { [log]: 1.05 }, guaranteedOutputs: { [log]: 1 } };
    expect(farm(assured)?.expectedHours).toBe(3.5);
    snap.skills["melvorD:Woodcutting"]!.masteryPoolXp -= 0.5;
    expect(farm(assured)?.expectedHours).toBe(4.5);
  });

  it("breaks equal current farm times by pet ID, not registry order", () => {
    const first: PetSnapshot = {
      id: "melvorD:Z_Miner", name: "Z Miner", unlocked: false, acquiredBy: "Mining",
      sourceKind: "skill", skillId: "melvorD:Mining",
    };
    const second = { ...first, id: "melvorD:A_Miner", name: "A Miner" };
    const snapshot = makePetSnapshot({ pets: { [first.id]: first, [second.id]: second } });
    const mining = farmMethod("skill:mining", {
      leadSkillIds: ["melvorD:Mining"],
      skillPetRolls: [{ skillId: "melvorD:Mining", intervalMs: 60_000, rolls: 100 }],
    });
    const advice = estimatePetFarms(snapshot, indexCurrentMethods(snapshot, [mining]), DEFAULT_ESTIMATOR_CONFIG);
    expect(advice.active?.petId).toBe(second.id);
  });

  it("scores skill-pet rolls from current levels and prep from original stock without free inputs", () => {
    const pet: PetSnapshot = {
      id: "melvorD:TestMiner",
      name: "Test Miner",
      unlocked: false,
      acquiredBy: "Mining",
      sourceKind: "skill",
      skillId: "melvorD:Mining",
    };
    const expectedBatches = 1 / (
      100 * computeSkillPetExpectation({ intervalMs: 60_000, virtualLevel: 99, petLocationChancePct: 0 }).probPerAction
    );
    const mining = farmMethod("skill:mining", {
      name: "Mining: Test Action",
      leadSkillIds: ["melvorD:Mining"],
      inputs: { "melvorD:Test_Gloves": 2 },
      skillPetRolls: [{ skillId: "melvorD:Mining", actionId: "melvorD:Mining:Act", intervalMs: 60_000, rolls: 100 }],
    });
    const producer = farmMethod("make:gloves", {
      name: "Make Test Gloves",
      leadSkillIds: ["melvorD:Woodcutting"],
      hours: 2,
      outputs: { "melvorD:Test_Gloves": 2 },
    });
    const withShortStock = makePetSnapshot({
      pets: { [pet.id]: pet },
      items: { "melvorD:Test_Gloves": farmItem("melvorD:Test_Gloves", { bankQty: 80 }) },
    });
    const methods = indexCurrentMethods(withShortStock, [mining, producer]);
    const advice = estimatePetFarms(withShortStock, methods, DEFAULT_ESTIMATOR_CONFIG);
    // 80 banked gloves cover part of 2*expectedBatches; the rest needs 3 whole producer batches.
    expect(advice.active?.petId).toBe(pet.id);
    expect(advice.active?.expectedHours).toBeCloseTo(expectedBatches + 3 * 2, 9);
    expect(advice.active?.setup).toContain("Prepare: Make Test Gloves");

    const withStock = makePetSnapshot({
      pets: { [pet.id]: pet },
      items: { "melvorD:Test_Gloves": farmItem("melvorD:Test_Gloves", { bankQty: 1_000 }) },
    });
    const stockedAdvice = estimatePetFarms(
      withStock, indexCurrentMethods(withStock, [mining, producer]), DEFAULT_ESTIMATOR_CONFIG,
    );
    expect(stockedAdvice.active?.expectedHours).toBeCloseTo(expectedBatches, 9);
    expect(stockedAdvice.active?.setup).not.toContain("Prepare: Make Test Gloves");

    const withoutProducer = makePetSnapshot({
      pets: { [pet.id]: pet },
      items: { "melvorD:Test_Gloves": farmItem("melvorD:Test_Gloves", { bankQty: 80 }) },
    });
    expect(estimatePetFarms(
      withoutProducer, indexCurrentMethods(withoutProducer, [mining]), DEFAULT_ESTIMATOR_CONFIG,
    )).toEqual({});

    const halfUptime = estimatePetFarms(
      withStock, indexCurrentMethods(withStock, [mining, producer]),
      { ...DEFAULT_ESTIMATOR_CONFIG, dailyUptimeHours: 12 },
    );
    expect(halfUptime.active?.expectedHours).toBeCloseTo(expectedBatches * 2, 9);
  });

  it("keeps Ty's current roll advice without extrapolating Saki from active or passive batches", () => {
    const ty: PetSnapshot = {
      id: "melvorD:Ty",
      name: "Ty",
      unlocked: false,
      acquiredBy: "Mastery",
      sourceKind: "mastery",
      scaleWithMasteryPool: true,
    };
    const tySnap = petSnapshot(ty);
    tySnap.skills["melvorD:Mining"]!.masteryPoolXp = 2_250_000;
    const mining = farmMethod("skill:mining", {
      leadSkillIds: ["melvorD:Mining"],
      skillPetRolls: [{ skillId: "melvorD:Mining", actionId: "melvorD:Mining:Act", intervalMs: 60_000, rolls: 1 }],
    });
    const tyAdvice = estimatePetFarms(tySnap, indexCurrentMethods(tySnap, [mining]), DEFAULT_ESTIMATOR_CONFIG);
    const tyExpected = computeSkillPetExpectation({
      intervalMs: 60_000,
      virtualLevel: 99,
      petLocationChancePct: 0,
      masteryPoolProgressPct: 50,
      scaleWithMasteryPool: true,
    }).expectedActions;
    expect(tyAdvice.active?.petId).toBe("melvorD:Ty");
    expect(tyAdvice.active?.expectedHours).toBeCloseTo(tyExpected, 9);

    const saki: PetSnapshot = {
      id: "melvorF:Saki",
      name: "Saki",
      unlocked: false,
      acquiredBy: "Mastery",
      sourceKind: "mastery120",
    };
    const sakiSnap = petSnapshot(saki);
    sakiSnap.skills["melvorD:Woodcutting"]!.masteryActions[0]!.masteryXp = xpForLevel(120) - 12_000_000;
    sakiSnap.skills["melvorD:Farming"]!.masteryActions[0]!.masteryXp = xpForLevel(120) - 6_000_000;
    const activeSaki = farmMethod("skill:woodcutting", {
      name: "Woodcutting active",
      leadSkillIds: ["melvorD:Woodcutting"],
      hours: 1,
      lane: "active",
      masteryByAction: { "melvorD:Woodcutting:Act": 2_000_000 },
    });
    const passiveSaki = farmMethod("skill:farming", {
      name: "Farming passive",
      leadSkillIds: ["melvorD:Farming"],
      hours: 1,
      lane: "passive",
      masteryByAction: { "melvorD:Farming:Act": 1_500_000 },
    });
    const methods = [activeSaki, passiveSaki, mining];
    const config = { ...DEFAULT_ESTIMATOR_CONFIG, dailyUptimeHours: 12 };
    expect(estimatePetFarms(sakiSnap, indexCurrentMethods(sakiSnap, methods), config)).toEqual({});
    sakiSnap.skills["melvorD:Woodcutting"]!.unlocked = false;
    sakiSnap.skills["melvorD:Farming"]!.masteryActions[0]!.levelReq = 120;
    expect(estimatePetFarms(sakiSnap, indexCurrentMethods(sakiSnap, methods), config)).toEqual({});

    sakiSnap.pets[ty.id] = ty;
    sakiSnap.skills["melvorD:Mining"]!.masteryPoolXp = 2_250_000;
    const mixed = estimatePetFarms(sakiSnap, indexCurrentMethods(sakiSnap, methods), config);
    expect(mixed.active?.petId).toBe(ty.id);
    expect(mixed.active?.expectedHours).toBeCloseTo(tyExpected * 2, 9);
    expect(mixed.passive).toBeUndefined();
    expect(mixed.manual).toBeUndefined();
  });

  it("uses earned monster kills and remaining fixed dungeon clears from the save", () => {
    const boss = makePetSnapshot().monsters["melvorF:BossA"]!;
    const golbin = { ...boss, id: "melvorD:Golbin", name: "Golbin", killCount: 2, isBoss: false };
    const monsterSnap = withAttackSkill(makePetSnapshot({
      monsters: { "melvorF:BossA": boss, "melvorD:Golbin": golbin },
      pets: {
        "melvorD:GoldenGolbin": {
          id: "melvorD:GoldenGolbin",
          name: "Golden Golbin",
          unlocked: false,
          acquiredBy: "Golbin",
          sourceKind: "monster",
          sourceId: "melvorD:Golbin",
          weight: 6,
        },
      },
    }));
    const golbinMethod = farmMethod("combat:monster:golbin", {
      name: "Fight Golbin",
      leadSkillIds: ["melvorD:Attack"],
      hours: 0.25,
      sourceKind: "monster",
      sourceId: "melvorD:Golbin",
    });
    const monsterAdvice = estimatePetFarms(
      monsterSnap, indexCurrentMethods(monsterSnap, [golbinMethod]), DEFAULT_ESTIMATOR_CONFIG,
    );
    expect(monsterAdvice.active).toBeUndefined();

    const dungeonSnap = withAttackSkill(makePetSnapshot({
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
      },
    }));
    const dungeonMethod = farmMethod("combat:dungeon:itm", {
      name: "Into the Mist (full 5-wave clear)",
      leadSkillIds: ["melvorD:Attack"],
      hours: 0.5,
      sourceKind: "dungeon",
      sourceId: "melvorF:Into_the_Mist",
    });
    const dungeonAdvice = estimatePetFarms(
      dungeonSnap, indexCurrentMethods(dungeonSnap, [dungeonMethod]), DEFAULT_ESTIMATOR_CONFIG,
    );
    expect(dungeonAdvice.active?.expectedHours).toBeCloseTo((5 - 2) * 0.5, 9);
  });

  it("settles independent pet lanes only after each has an unchanged valid pick", () => {
    const rounds = createPetFarmRounds();
    const pick = (method: string) => ({
      petId: method, petName: method, method, expectedHours: 1, setup: [],
    });
    let advice: PetFarmAdvice = { active: pick("a") };
    expect(rounds.charge(60_000, () => advice)).toBe(false);
    expect(rounds.charge(60_000, () => advice)).toBe(false);
    advice = { ...advice, passive: pick("b"), manual: pick("c") };
    expect(rounds.charge(60_000, () => advice)).toBe(false);
    expect(rounds.charge(60_000, () => advice)).toBe(true);
    advice = { ...advice, active: pick("changed") };
    expect(rounds.charge(60_000, () => advice)).toBe(false);
    expect(rounds.charge(60_000, () => advice)).toBe(true);
  });

  it("retains a partial snapshot without finalizing the farm cursor", () => {
    const snapshot = makePetSnapshot({
      skills: { "melvorD:Township": makeSkill("melvorD:Township", "Township", 99, 13_500_000) },
      townshipSavedClock: { active: true, created: true, ticksLeft: 72_000, maxTicks: 72_000 },
      pets: {
        "melvorF:B": {
          id: "melvorF:B", name: "B", unlocked: false,
          acquiredBy: "Township", sourceKind: "townshipTick",
        },
      },
    });
    const methods = indexCurrentMethods(snapshot, []);
    const job = createPetFarmJob(snapshot, methods, DEFAULT_ESTIMATOR_CONFIG);
    expect(job.stepBatch(0)).toBe(false);
    const early = job.snapshot();
    expect(early).toEqual({ searchStopped: true });
    expect(job.stepBatch(Infinity)).toBe(true);
    expect(early).toEqual({ searchStopped: true });
    expect(job.snapshot()).toEqual(estimatePetFarms(snapshot, methods, DEFAULT_ESTIMATOR_CONFIG));
    expect(job.revision).toBeGreaterThan(0);
  });

  it("marks pet farm advice stopped when the scan is cut", () => {
    const snapshot = withAttackSkill(makePetSnapshot({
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
      },
    }));
    const methods = indexCurrentMethods(snapshot, [
      farmMethod("combat:dungeon:itm", {
        name: "Into the Mist (full 5-wave clear)",
        leadSkillIds: ["melvorD:Attack"],
        hours: 0.5,
        sourceKind: "dungeon",
        sourceId: "melvorF:Into_the_Mist",
      }),
    ]);
    const cut = createPetFarmJob(snapshot, methods, DEFAULT_ESTIMATOR_CONFIG);
    expect(cut.stepBatch(0)).toBe(false);
    expect(cut.finalize()).toEqual({ searchStopped: true });
    const complete = estimatePetFarms(snapshot, methods, DEFAULT_ESTIMATOR_CONFIG);
    expect(complete.active?.petId).toBe("melvorF:Pablo");
    expect(complete.searchStopped).toBeUndefined();
  });

  it("scores geometric dungeon, full-wave stronghold and Slayer-area pets per exact method batch", () => {
    const dungeonSnap = withAttackSkill(makePetSnapshot({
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
      pets: {
        "melvorD:Chick": {
          id: "melvorD:Chick",
          name: "Chick",
          unlocked: false,
          acquiredBy: "Dungeon",
          sourceKind: "dungeon",
          sourceId: "melvorD:Chicken_Coop",
          weight: 4,
        },
      },
    }));
    const coop = farmMethod("combat:dungeon:coop", {
      name: "Chicken Coop full waves",
      leadSkillIds: ["melvorD:Attack"],
      hours: 1.5,
      sourceKind: "dungeon",
      sourceId: "melvorD:Chicken_Coop",
    });
    const coopAdvice = estimatePetFarms(dungeonSnap, indexCurrentMethods(dungeonSnap, [coop]), DEFAULT_ESTIMATOR_CONFIG);
    expect(coopAdvice.active?.expectedHours).toBeCloseTo(4 * 1.5, 9);

    const strongholdSnap = withAttackSkill(makePetSnapshot({
      pets: {
        "melvorF:GodStronghold": {
          id: "melvorF:GodStronghold",
          name: "God Stronghold",
          unlocked: false,
          acquiredBy: "Stronghold of the Gods",
          sourceKind: "stronghold",
          sourceId: "melvorF:StrongholdOfTheGods",
          weight: 250,
        },
      },
    }));
    const stronghold = farmMethod("combat:stronghold:gods", {
      name: "Stronghold of the Gods (40 required waves)",
      leadSkillIds: ["melvorD:Attack"],
      hours: 0.4,
      sourceKind: "stronghold",
      sourceId: "melvorF:StrongholdOfTheGods",
    });
    const strongholdAdvice = estimatePetFarms(
      strongholdSnap, indexCurrentMethods(strongholdSnap, [stronghold]), DEFAULT_ESTIMATOR_CONFIG,
    );
    expect(strongholdAdvice.active?.expectedHours).toBeCloseTo(250 * 0.4, 9);

    const boss = makePetSnapshot().monsters["melvorF:BossA"]!;
    const areaMob = { ...boss, id: "melvorF:AreaMob", name: "Area Mob", slayerAreaId: "melvorF:Perilous_Peaks" };
    const slayerSnap = withAttackSkill(makePetSnapshot({
      monsters: { "melvorF:BossA": boss, "melvorF:AreaMob": areaMob },
      pets: {
        "melvorF:Peri": {
          id: "melvorF:Peri",
          name: "Peri",
          unlocked: false,
          acquiredBy: "Slayer Area",
          sourceKind: "slayerArea",
          sourceId: "melvorF:Perilous_Peaks",
          weight: 4,
        },
      },
    }));
    const wrongMob = farmMethod("combat:monster:boss", {
      leadSkillIds: ["melvorD:Attack"],
      hours: 0.25,
      sourceKind: "monster",
      sourceId: "melvorF:BossA",
    });
    expect(estimatePetFarms(
      slayerSnap, indexCurrentMethods(slayerSnap, [wrongMob]), DEFAULT_ESTIMATOR_CONFIG,
    )).toEqual({});
    const areaMobMethod = farmMethod("combat:monster:area", {
      name: "Fight Area Mob",
      leadSkillIds: ["melvorD:Attack"],
      hours: 0.5,
      sourceKind: "monster",
      sourceId: "melvorF:AreaMob",
    });
    const slayerAdvice = estimatePetFarms(
      slayerSnap, indexCurrentMethods(slayerSnap, [areaMobMethod]), DEFAULT_ESTIMATOR_CONFIG,
    );
    expect(slayerAdvice.active?.expectedHours).toBeCloseTo(4 * 0.5, 9);
  });

  it("defaults Township tick pets to 1/120 per hourly tick and excludes Township shop purchases", () => {
    const township = makeSkill("melvorD:Township", "Township", 99, 13_000_000);
    const tickSnap = makePetSnapshot({
      skills: { ...makePetSnapshot().skills, "melvorD:Township": township },
      townshipSavedClock: { active: true, created: true, ticksLeft: 72_000, maxTicks: 72_000 },
      pets: {
        "melvorF:B": {
          id: "melvorF:B",
          name: "B",
          unlocked: false,
          acquiredBy: "Township",
          sourceKind: "townshipTick",
          skillId: "melvorD:Township",
        },
      },
    });
    const tickAdvice = estimatePetFarms(tickSnap, indexCurrentMethods(tickSnap, []), DEFAULT_ESTIMATOR_CONFIG);
    expect(tickAdvice.passive?.petId).toBe("melvorF:B");
    expect(tickAdvice.passive?.expectedHours).toBeCloseTo(120, 9);
    const fasterTick = estimatePetFarms(
      { ...tickSnap, townshipPetChancePerTick: 1 / 240 },
      indexCurrentMethods(tickSnap, []),
      DEFAULT_ESTIMATOR_CONFIG,
    );
    expect(fasterTick.passive).toBeUndefined();
    const zeroChance = estimatePetFarms(
      { ...tickSnap, townshipPetChancePerTick: 0 },
      indexCurrentMethods(tickSnap, []),
      DEFAULT_ESTIMATOR_CONFIG,
    );
    expect(zeroChance).toEqual({});
    const noTownshipSkill = makePetSnapshot({ pets: tickSnap.pets });
    expect(estimatePetFarms(
      noTownshipSkill, indexCurrentMethods(noTownshipSkill, []), DEFAULT_ESTIMATOR_CONFIG,
    ).passive).toBeUndefined();

    const shop = {
      id: "melvorF:Marcy",
      name: "Marcy",
      gpCost: 1_000_000,
      scCost: 0,
      itemCosts: [],
      containsItemIds: [],
      containsPetId: "melvorF:Marcy",
      modifiers: [],
      requiresSkillId: "melvorD:Township",
      requiresSkillLevel: 35,
      requiresTownshipBuildings: 1,
    };
    const affordableShopSnap = makePetSnapshot({
      gp: 5_000_000,
      skills: { ...makePetSnapshot().skills, "melvorD:Township": township },
      pets: {
        "melvorF:Marcy": {
          id: "melvorF:Marcy",
          name: "Marcy",
          unlocked: false,
          acquiredBy: "Township",
          sourceKind: "townshipShop",
          skillId: "melvorD:Township",
          requiresTownshipBuildings: 1,
        },
      },
      shopCatalog: [shop],
    });
    expect(estimatePetFarms(
      affordableShopSnap, indexCurrentMethods(affordableShopSnap, []), DEFAULT_ESTIMATOR_CONFIG,
    )).toEqual({});
  });

  it("requires current Summoning craft prep and tablet stock for Mark marks", () => {
    const base = makePetSnapshot();
    const action: MasteryActionSnapshot = {
      id: "melvorF:Mole",
      name: "Mole",
      levelReq: 5,
      masteryLevel: 1,
      masteryXp: 0,
      baseIntervalMs: 4850,
      baseXp: 5,
      productQty: 25,
      productId: "melvorF:Summoning_Familiar_Mole",
      inputs: [{ itemId: "melvorF:Summoning_Shard_Red", quantity: 6 }],
      nonShardOptions: [],
    };
    const summoning = makeSkill("melvorD:Summoning", "Summoning", 99, 13_000_000);
    summoning.masteryActions = [action];
    const mining = farmMethod("skill:mining", {
      name: "Mining: Mark action",
      leadSkillIds: ["melvorD:Mining"],
      hours: 1,
      skillPetRolls: [{ skillId: "melvorD:Mining", actionId: "melvorD:Mining:Act", intervalMs: 3000, rolls: 1 }],
    });
    const makeMarkSnapshot = (
      shards: number,
      tablets: number,
      mark: { count: number; tabletDiscovered: boolean },
    ) => makePetSnapshot({
      pets: {
        "melvorF:Mark": {
          id: "melvorF:Mark",
          name: "Mark",
          unlocked: false,
          acquiredBy: "Summoning",
          sourceKind: "summoningMark4",
        },
      },
      skills: { ...base.skills, "melvorD:Summoning": summoning },
      items: {
        "melvorF:Summoning_Shard_Red": farmItem("melvorF:Summoning_Shard_Red", { bankQty: shards }),
        "melvorF:Summoning_Familiar_Mole": farmItem("melvorF:Summoning_Familiar_Mole", { bankQty: tablets }),
      },
      summoningMarkCounts: { "melvorF:Mole": mark.count },
      summoningMarks: [{
        id: "melvorF:Mole",
        tier: 1,
        count: mark.count,
        skillIds: ["melvorD:Mining"],
        levelReq: 5,
        tabletDiscovered: mark.tabletDiscovered,
      }],
    });
    const unarmed = markDiscoveryChancePct(1, 3000, 1) / 100;
    const armed = markDiscoveryChancePct(2.5, 3000, 1) / 100;
    const craftHours = 4850 / 3_600_000;

    const fresh = makeMarkSnapshot(2_000, 0, { count: 0, tabletDiscovered: false });
    const freshAdvice = estimatePetFarms(fresh, indexCurrentMethods(fresh, [mining]), DEFAULT_ESTIMATOR_CONFIG);
    const armedBatches = 30 / armed;
    const restockBatches = 1 + Math.ceil((armedBatches - 25) / 25);
    expect(freshAdvice.active?.petId).toBe("melvorF:Mark");
    expect(freshAdvice.active?.expectedHours).toBeCloseTo(
      (1 / unarmed) + restockBatches * craftHours + armedBatches, 9,
    );

    const noShards = makeMarkSnapshot(0, 0, { count: 0, tabletDiscovered: false });
    expect(estimatePetFarms(
      noShards, indexCurrentMethods(noShards, [mining]), DEFAULT_ESTIMATOR_CONFIG,
    )).toEqual({});

    // An integer expected reward (even a per-action guarantee) does not establish how many
    // actions took place before the first mark. It cannot pay for the required first craft.
    const expectedShards = {
      ...mining, outputs: { "melvorF:Summoning_Shard_Red": 6 },
    };
    expect(estimatePetFarms(
      noShards, indexCurrentMethods(noShards, [expectedShards]), DEFAULT_ESTIMATOR_CONFIG,
    )).toEqual({});

    // Nor can expected GP from that first roll buy the missing shards.
    const noCash = makeMarkSnapshot(0, 0, { count: 0, tabletDiscovered: false });
    noCash.gp = 0;
    noCash.items["melvorF:Summoning_Shard_Red"]!.sources = [{
      kind: "shop", sourceId: "melvorD:Shop", sourceName: "Buy shards",
      probability: 1, quantity: 1, gpCost: 1,
    }];
    const randomGp = { ...mining, gp: 100 };
    expect(estimatePetFarms(
      noCash, indexCurrentMethods(noCash, [randomGp]), DEFAULT_ESTIMATOR_CONFIG,
    )).toEqual({});

    // One mark already earned: skip the first roll and use banked tablets before restocking.
    const partial = makeMarkSnapshot(1_000, 1_000, { count: 1, tabletDiscovered: true });
    const partialAdvice = estimatePetFarms(
      partial, indexCurrentMethods(partial, [mining]), DEFAULT_ESTIMATOR_CONFIG,
    );
    expect(partialAdvice.active?.expectedHours).toBeCloseTo(
      Math.ceil((armedBatches - 1_000) / 25) * craftHours + armedBatches, 9,
    );
    const bankedTablets = makeMarkSnapshot(0, 3_200, { count: 1, tabletDiscovered: true });
    expect(estimatePetFarms(
      bankedTablets, indexCurrentMethods(bankedTablets, [mining]), DEFAULT_ESTIMATOR_CONFIG,
    ).active?.expectedHours).toBeCloseTo(armedBatches, 9);
    const noSummoningData = makeMarkSnapshot(0, 3_200, { count: 1, tabletDiscovered: true });
    delete noSummoningData.skills["melvorD:Summoning"];
    expect(estimatePetFarms(
      noSummoningData, indexCurrentMethods(noSummoningData, [mining]), DEFAULT_ESTIMATOR_CONFIG,
    ).active?.expectedHours).toBeCloseTo(30 / unarmed, 9);
  });

  it("reaches later pets on a short scan when a required late mark is level-locked", () => {
    const mining = "melvorD:Mining";
    const first = {
      id: "melvorF:Mole", tier: 1, count: 1, skillIds: [mining], levelReq: 5, tabletDiscovered: true,
    };
    const locked = { ...first, id: "melvorF:Dragon", levelReq: 90 };
    const snap = makePetSnapshot({
      skills: {
        [mining]: makeSkill(mining, "Mining", 99, 13_500_000),
        "melvorD:Summoning": makeSkill("melvorD:Summoning", "Summoning", 50, 110_000),
        "melvorD:Township": makeSkill("melvorD:Township", "Township", 99, 13_500_000),
      },
      summoningMarks: [first, locked],
      townshipSavedClock: { active: true, created: true, ticksLeft: 72_000, maxTicks: 72_000 },
      pets: {
        "melvorF:Mark": {
          id: "melvorF:Mark", name: "Mark", unlocked: false, acquiredBy: "Summoning", sourceKind: "summoningMark4",
        },
        "melvorF:B": {
          id: "melvorF:B", name: "B", unlocked: false, acquiredBy: "Township", sourceKind: "townshipTick",
        },
      },
    });
    const methods = Array.from({ length: 64 }, (_, i) => farmMethod(`mining:${i}`, {
      leadSkillIds: [mining],
      skillPetRolls: [{ skillId: mining, actionId: `${mining}:${i}`, intervalMs: 3000, rolls: 1 }],
    }));
    const job = createPetFarmJob(snap, indexCurrentMethods(snap, methods), {
      ...DEFAULT_ESTIMATOR_CONFIG, allowManualBossClears: true,
    });
    for (let i = 0; i < 32 && !job.stepBatch(0); i++) { /* bounded work, not wall time */ }
    expect(job.snapshot()).toEqual({ passive: expect.objectContaining({ petId: "melvorF:B" }) });

    // Neither completed base marks nor expansion marks gate the remaining base work.
    const eligible = {
      ...snap, summoningMarks: [first, { ...locked, count: 31 }, { ...locked, id: "melvorTotH:Fox" }],
    };
    expect(estimatePetFarms(
      eligible, indexCurrentMethods(eligible, methods), DEFAULT_ESTIMATOR_CONFIG,
    ).active?.petId).toBe("melvorF:Mark");
  });

  it("separates manual route improvements from idle-safe picks", () => {
    const snap = withAttackSkill(makePetSnapshot({
      pets: {
        "melvorF:ManualPet": {
          id: "melvorF:ManualPet",
          name: "Manual Pet",
          unlocked: false,
          acquiredBy: "Boss",
          sourceKind: "monster",
          sourceId: "melvorF:BossA",
          weight: 4,
        },
      },
    }));
    const safe = farmMethod("combat:safe", {
      name: "Fight Boss safely",
      leadSkillIds: ["melvorD:Attack"],
      hours: 1,
      sourceKind: "monster",
      sourceId: "melvorF:BossA",
    });
    const manual = farmMethod("combat:manual", {
      name: "Fight Boss manually",
      leadSkillIds: ["melvorD:Attack"],
      hours: 0.5,
      sourceKind: "monster",
      sourceId: "melvorF:BossA",
      idleSafe: false,
      manualReason: "Manual eating required",
    });
    const blocked = estimatePetFarms(
      snap,
      indexCurrentMethods(snap, [safe, manual]),
      { ...DEFAULT_ESTIMATOR_CONFIG, allowManualBossClears: false },
    );
    expect(blocked.active?.expectedHours).toBeCloseTo(3, 9);
    expect(blocked.manual).toBeUndefined();

    const allowed = estimatePetFarms(
      snap,
      indexCurrentMethods(snap, [safe, manual]),
      { ...DEFAULT_ESTIMATOR_CONFIG, allowManualBossClears: true },
    );
    expect(allowed.active?.expectedHours).toBeCloseTo(3, 9);
    expect(allowed.manual?.expectedHours).toBeCloseTo(1.5, 9);
    expect(allowed.manual?.setup.some((line) => line.includes("Manual eating required"))).toBe(true);

    const slowerManual = { ...manual, id: "combat:manual-slow", hours: 1.5 };
    const noImprovement = estimatePetFarms(
      snap,
      indexCurrentMethods(snap, [safe, slowerManual]),
      { ...DEFAULT_ESTIMATOR_CONFIG, allowManualBossClears: true },
    );
    expect(noImprovement.manual).toBeUndefined();

    const onlyManual = estimatePetFarms(
      snap,
      indexCurrentMethods(snap, [manual]),
      { ...DEFAULT_ESTIMATOR_CONFIG, allowManualBossClears: true },
    );
    expect(onlyManual.active).toBeUndefined();
    expect(onlyManual.manual?.expectedHours).toBeCloseTo(1.5, 9);
    expect(estimatePetFarms(
      snap,
      indexCurrentMethods(snap, [manual]),
      { ...DEFAULT_ESTIMATOR_CONFIG, allowManualBossClears: false },
    )).toEqual({});
  });

  it("returns no pick when nothing qualifies and budgets resumable work identically", () => {
    const emptySnap = makePetSnapshot();
    expect(estimatePetFarms(emptySnap, indexCurrentMethods(emptySnap, []), DEFAULT_ESTIMATOR_CONFIG)).toEqual({});

    const township = makeSkill("melvorD:Township", "Township", 99, 13_000_000);
    const pet: PetSnapshot = {
      id: "melvorD:TestMiner",
      name: "Test Miner",
      unlocked: false,
      acquiredBy: "Mining",
      sourceKind: "skill",
      skillId: "melvorD:Mining",
    };
    const snap = makePetSnapshot({
      pets: {
        [pet.id]: pet,
        "melvorF:B": {
          id: "melvorF:B",
          name: "B",
          unlocked: false,
          acquiredBy: "Township",
          sourceKind: "townshipTick",
          skillId: "melvorD:Township",
        },
      },
      skills: { ...makePetSnapshot().skills, "melvorD:Township": township },
      townshipSavedClock: { active: true, created: true, ticksLeft: 72_000, maxTicks: 72_000 },
      items: { "melvorD:Test_Gloves": farmItem("melvorD:Test_Gloves", { bankQty: 20 }) },
    });
    const mining = farmMethod("skill:mining", {
      leadSkillIds: ["melvorD:Mining"],
      inputs: { "melvorD:Test_Gloves": 2 },
      skillPetRolls: [{ skillId: "melvorD:Mining", actionId: "melvorD:Mining:Act", intervalMs: 60_000, rolls: 100 }],
    });
    const producer = farmMethod("make:gloves", {
      leadSkillIds: ["melvorD:Woodcutting"],
      hours: 2,
      outputs: { "melvorD:Test_Gloves": 2 },
    });
    const methods = indexCurrentMethods(snap, [mining, producer]);
    const job = createPetFarmJob(snap, methods, DEFAULT_ESTIMATOR_CONFIG);
    expect(job.stepBatch(0)).toBe(false);
    let calls = 1;
    while (!job.stepBatch(0)) {
      calls += 1;
      if (calls > 1_000_000) throw new Error("pet farm job did not finish");
    }
    expect(calls).toBeGreaterThan(3);
    const fromBudget = job.finalize();
    const expected = estimatePetFarms(snap, methods, DEFAULT_ESTIMATOR_CONFIG);
    expect(fromBudget).toEqual(expected);
    expect(fromBudget.passive?.petId).toBe("melvorF:B");

    const drained = createPetFarmJob(snap, methods, DEFAULT_ESTIMATOR_CONFIG);
    expect(drained.stepBatch(Infinity)).toBe(true);
    expect(drained.finalize()).toEqual(expected);
    expect(drained.stepBatch(0)).toBe(true);
  });
});
