import { describe, expect, it } from "vitest";
import {
  addDungeonClearKills,
  evaluateDetailedDungeonClear,
  emptyCombatGrindCredit,
  buildVirtualCombatLoadout,
  combatSkillArrival,
  estimateSlayerCoinsPerHour,
  evaluateBestMonsterFight,
  evaluateDetailedMonsterFight,
  simulateCombatCompletion,
  slayerCoinsPerFight,
} from "./combat-sim.ts";
import { computeHitChance, xpForLevel, xpRemaining } from "./rates.ts";
import { emptyPassive, monsterCoinGp } from "./combat-sim.ts";
import type { CombatGpBonuses } from "./types.ts";
import { emptySimModifiers } from "./mastery-sim.ts";
import { captureCompletionSnapshot } from "./snapshot.ts";
import { currentCombatMethods } from "./current-combat-methods.ts";
import { buildCurrentMethods } from "./current-methods.ts";
import { createCapeLedger } from "./skillcape-ledger.ts";
import { DEFAULT_ESTIMATOR_CONFIG } from "./types.ts";
import type {
  CombatCurseSpellSnapshot,
  CombatEquipmentItemSnapshot,
  CompletionSnapshot,
  MonsterSnapshot,
  SkillSnapshot,
  SpecialAttackSpec,
} from "./types.ts";
import type { DetailedMonsterFightResult } from "./combat-sim.ts";

function makeSkill(id: string, name: string, level: number, xp: number, isCombat = true): SkillSnapshot {
  return {
    id,
    name,
    level,
    virtualLevel: level,
    xp,
    unlocked: true,
    isCombat,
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
    masteryTokenChancePct: 0,
  };
}

function makeGear(
  id: string,
  slot: string,
  overrides: Partial<CombatEquipmentItemSnapshot> = {}
): CombatEquipmentItemSnapshot {
  return {
    id,
    name: id,
    validSlots: [slot],
    occupiesSlots: [],
    is2H: false,
    attackSpeedMs: 4000,
    stabAttackBonus: 0,
    slashAttackBonus: 0,
    blockAttackBonus: 0,
    meleeStrengthBonus: 0,
    rangedAttackBonus: 0,
    rangedStrengthBonus: 0,
    magicAttackBonus: 0,
    magicDamageBonus: 0,
    meleeDefenceBonus: 0,
    rangedDefenceBonus: 0,
    magicDefenceBonus: 0,
    damageReductionPct: 0,
    accuracyRatingPct: 0,
    meleeAccuracyPct: 0,
    rangedAccuracyPct: 0,
    magicAccuracyPct: 0,
    maxHitPct: 0,
    meleeMaxHitPct: 0,
    rangedMaxHitPct: 0,
    magicMaxHitPct: 0,
    flatMagicMaxHit: 0,
    flatMinHit: 0,
    minHitFromMaxPct: 0,
    attackIntervalPct: 0,
    flatAttackIntervalMs: 0,
    lifestealPct: 0,
    runePreservationPct: 0,
    ammoPreservationPct: 0,
    prayerPointPreservationPct: 0,
    doubleRuneProvision: false,
    dragonBreathReductionPct: 0,
    bypassSlayerItems: false,
    slayerAreaNegation: 0,
    damageToSlayerTasksPct: 0,
    damageToMonstersInAreaPct: 0,
    specialDamageMultiplier: 1,
    providedRunes: [],
    skillReqs: [],
    ...overrides,
  };
}

function makeCombatSnapshot(): CompletionSnapshot {
  const equipment: Record<string, CombatEquipmentItemSnapshot> = {
    "melvorD:Rune_Dagger": makeGear("melvorD:Rune_Dagger", "melvorD:Weapon", {
      attackType: "melee",
      attackSpeedMs: 2200,
      stabAttackBonus: 25,
      meleeStrengthBonus: 22,
    }),
    "melvorF:Ultima_Godsword": makeGear("melvorF:Ultima_Godsword", "melvorD:Weapon", {
      attackType: "melee",
      is2H: true,
      occupiesSlots: ["melvorD:Shield"],
      attackSpeedMs: 3800,
      slashAttackBonus: 174,
      meleeStrengthBonus: 365,
      damageReductionPct: 8,
      specialDamageMultiplier: 1.65,
      skillReqs: [
        { skillId: "melvorD:Attack", level: 90 },
        { skillId: "melvorD:Strength", level: 90 },
      ],
    }),
    "melvorD:Sunset_Rapier": makeGear("melvorD:Sunset_Rapier", "melvorD:Weapon", {
      attackType: "melee",
      attackSpeedMs: 2400,
      stabAttackBonus: 72,
      meleeStrengthBonus: 82,
      skillReqs: [{ skillId: "melvorD:Attack", level: 70 }],
    }),
    "melvorD:Mirror_Shield": makeGear("melvorD:Mirror_Shield", "melvorD:Shield", {
      meleeDefenceBonus: 15,
      damageReductionPct: 2,
    }),
    "melvorD:Dragonfire_Shield": makeGear("melvorD:Dragonfire_Shield", "melvorD:Shield", {
      meleeDefenceBonus: 65,
      damageReductionPct: 8,
      dragonBreathReductionPct: 100,
    }),
    "melvorF:Cloudburst_Staff": makeGear("melvorF:Cloudburst_Staff", "melvorD:Weapon", {
      attackType: "magic",
      is2H: true,
      occupiesSlots: ["melvorD:Shield"],
      attackSpeedMs: 2600,
      magicAttackBonus: 40,
      magicDamageBonus: 25,
      flatMagicMaxHit: 40,
      providedRunes: ["melvorD:Water_Rune"],
    }),
    "melvorF:Aeris_God_Platebody": makeGear("melvorF:Aeris_God_Platebody", "melvorD:Platebody", {
      rangedAttackBonus: 30,
      damageReductionPct: 8,
    }),
    "melvorD:Ancient_Arrows": makeGear("melvorD:Ancient_Arrows", "melvorD:Quiver", {
      ammoType: 0,
      rangedStrengthBonus: 68,
    }),
    "melvorF:Stormsnap": makeGear("melvorF:Stormsnap", "melvorD:Weapon", {
      attackType: "ranged",
      ammoTypeRequired: 0,
      is2H: true,
      occupiesSlots: ["melvorD:Shield"],
      attackSpeedMs: 3200,
      rangedAttackBonus: 95,
      rangedStrengthBonus: 90,
    }),
  };

  const monster: MonsterSnapshot = {
    id: "melvorF:Aeris",
    name: "Aeris",
    combatLevel: 650,
    killCount: 0,
    isBoss: true,
    canSlayer: false,
    maxHitpoints: 10_000,
    attackType: "ranged",
    maxHit: 410,
    attackIntervalMs: 3000,
    evasionMelee: 18_000,
    evasionRanged: 55_000,
    evasionMagic: 35_000,
    accuracy: 45_000,
    damageReductionPct: 25,
    slayerLevelReq: 0,
    inSlayerArea: false,
    specialSummary: {
      expectedDamageMultiplier: 1.35,
      peakRawHit: 600,
      hasDragonbreath: false,
      healPerTurnPct: 0,
      playerSkipRatio: 0.1,
    },
    dropItems: [],
  };

  return {
    gamemodeId: "melvorD:Standard",
    gamemodeName: "Standard",
    isHardcore: false,
    isSupportedMode: true,
    hasExpansionsActive: false,
    gp: 50_000_000,
    slayerCoins: 100_000,
    combat: {
      maxHitpoints: 990,
      autoEatThresholdPct: 40,
      autoEatEfficiencyPct: 100,
      damageReductionPct: 0,
      attackIntervalMs: 2200,
      attackType: "melee",
      accuracy: 2500,
      minHit: 1,
      maxHit: 30,
      evasionMelee: 2000,
      evasionRanged: 2000,
      evasionMagic: 2000,
      monsterRespawnMs: 3000,
      hasSlayerBypass: false,
      slayerAreaNegation: 0,
    },
    combatCatalog: {
      equipment,
      ownedEquipmentIds: [
        "melvorD:Rune_Dagger",
        "melvorF:Ultima_Godsword",
        "melvorD:Sunset_Rapier",
        "melvorD:Mirror_Shield",
        "melvorD:Dragonfire_Shield",
        "melvorF:Cloudburst_Staff",
        "melvorF:Aeris_God_Platebody",
        "melvorD:Ancient_Arrows",
        "melvorF:Stormsnap",
      ],
      spells: [
        {
          id: "melvorD:WaterSurge",
          name: "Water Surge",
          level: 85,
          maxHit: 24.5,
          allowDamageModifiers: true,
          runesPerCast: [
            { itemId: "melvorD:Water_Rune", quantity: 10 },
            { itemId: "melvorD:Blood_Rune", quantity: 1 },
          ],
        },
      ],
      prayers: [
        {
          id: "melvorF:Piety",
          name: "Piety",
          level: 85,
          pointsPerPlayer: 7,
          pointsPerEnemy: 0,
          pointsPerRegen: 0,
          accuracyPct: 0,
          meleeAccuracyPct: 20,
          rangedAccuracyPct: 0,
          magicAccuracyPct: 0,
          meleeMaxHitPct: 20,
          rangedMaxHitPct: 0,
          magicMaxHitPct: 0,
          minHitFromMaxPct: 0,
          damageReductionPct: 0,
          evasionPct: 0,
          meleeEvasionPct: 0,
          rangedEvasionPct: 0,
          magicEvasionPct: 0,
        },
      ],
      slayerCategories: [
        {
          id: "melvorF:Master",
          name: "Master",
          levelReq: 85,
          currencyPercent: 10,
          monsterIds: ["melvorF:DarkKnight"],
        },
      ],
    },
    skills: {
      "melvorD:Attack": makeSkill("melvorD:Attack", "Attack", 92, 6_600_000),
      "melvorD:Strength": makeSkill("melvorD:Strength", "Strength", 92, 6_600_000),
      "melvorD:Defence": makeSkill("melvorD:Defence", "Defence", 90, 5_400_000),
      "melvorD:Hitpoints": makeSkill("melvorD:Hitpoints", "Hitpoints", 95, 8_800_000),
      "melvorD:Ranged": makeSkill("melvorD:Ranged", "Ranged", 92, 6_600_000),
      "melvorD:Magic": makeSkill("melvorD:Magic", "Magic", 92, 6_600_000),
      "melvorD:Prayer": makeSkill("melvorD:Prayer", "Prayer", 90, 5_400_000),
      "melvorD:Slayer": makeSkill("melvorD:Slayer", "Slayer", 90, 5_400_000),
    },
    items: {},
    monsters: {
      "melvorF:Aeris": monster,
      "melvorF:DarkKnight": {
        ...monster,
        id: "melvorF:DarkKnight",
        name: "Dark Knight",
        combatLevel: 350,
        isBoss: false,
        canSlayer: true,
        maxHitpoints: 4500,
        inSlayerArea: true,
        slayerLevelReq: 85,
        damageReductionPct: 5,
        evasionMelee: 15_000,
        specialSummary: undefined,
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
      masteryCurrent: 45_000,
      masteryMax: 54_945,
      itemsCurrent: 1100,
      itemsMax: 1281,
      monstersCurrent: 140,
      monstersMax: 161,
      petsCurrent: 45,
      petsMax: 56,
      totalPercent: 85,
    },
  };
}

const coinSpecial = (overrides: Partial<SpecialAttackSpec> = {}): SpecialAttackSpec => ({
  chance: 100,
  attackCount: 3,
  attackIntervalMs: 1000,
  cantMiss: true,
  lifestealPct: 0,
  isDragonbreath: false,
  stunChance: 0,
  stunTurns: 0,
  healPct: 0,
  damageEntries: [],
  ...overrides,
});

describe("combat food upkeep", () => {
  function setup() {
    const snapshot = makeCombatSnapshot();
    snapshot.numberMultiplier = 10;
    snapshot.combat.baseMaxHitpoints = 990;
    const mods = emptySimModifiers();
    const base = buildVirtualCombatLoadout({ snapshot, style: "melee", mods, progressionMode: "owned" });
    const loadout = {
      ...base, attackSpeedMs: 2000, damageReductionPct: 32, evasionMelee: 0,
      flatMaxHitpoints: 0, maxHitpointsPct: 0, lifestealPct: 0, summonDps: 0,
      protectFromStyle: undefined,
      slots: { "melvorD:Weapon": makeGear("test:Weapon", "melvorD:Weapon") },
    };
    const fixed = (id: string, value: number, count: number, chance: number, dragon = false) => coinSpecial({
      id, chance, attackCount: count, attackIntervalMs: count === 30 ? 100 : 200,
      cantMiss: true, isDragonbreath: dragon,
      damageEntries: [{ kind: "Fixed", fixedValue: value, minPct: 0, maxPct: value, roll: false, character: "Attacker" }],
    });
    const monster: MonsterSnapshot = {
      ...snapshot.monsters["melvorF:Aeris"]!, id: "melvorD:MalcsTheGuardianOfMelvor",
      attackType: "melee", maxHitpoints: 100_000, maxHit: 982, attackIntervalMs: 3000,
      evasionMelee: 0, specialSummary: undefined,
      specialAttacks: [fixed("melvorD:Dragonbreath", 6, 30, 100, true)],
    };
    const fight = () => evaluateDetailedMonsterFight({ snapshot, monster, loadout, mods });
    return { snapshot, monster, loadout, fixed, fight };
  }

  it("withholds Spores repeat upkeep even when the Sleep peak is below the threshold", () => {
    const { monster, fixed, fight } = setup();
    const spores = {
      ...fixed("melvorF:Spores", 15, 1, 10), stunChance: 100, stunTurns: 1, cantMiss: false,
    };
    monster.maxHit = 120;
    monster.specialAttacks = [spores];
    const sleeping = fight();
    expect(sleeping.enemyMaxHitAfterDr).toBeLessThan(sleeping.autoEatThresholdHp);
    expect(sleeping.eligibility).toBe("unresolved");
    expect(sleeping.safetyReason).toContain("Drowsy");
    monster.specialAttacks = [{ ...spores, chance: 0 }];
    expect(fight().eligibility).toBe("idle");
    monster.specialAttacks = [{ ...spores, damageEntries: [
      { kind: "Fixed", fixedValue: 60, minPct: 0, maxPct: 60, roll: false, character: "Attacker" },
    ] }];
    expect(fight().eligibility).toBe("unsafe");
  });

  it("prices each fixed Dragonbreath strike after resistance and rounds before summing", () => {
    const { snapshot, monster, fixed, fight } = setup();
    snapshot.gamemodeId = "melvorF:Hardcore";
    snapshot.isHardcore = true;
    const breath = fight();
    const active = breath.secondsPerKill - snapshot.combat.monsterRespawnMs / 1000;
    // Thirty hits of floor(60 × .68) = 1,200; the channel adds 2.9 seconds.
    expect(breath.foodHpPerHour * breath.secondsPerKill / 3600 / active).toBeCloseTo(1200 / 5.9);
    expect(breath.coinEvents.regenTicks).toBe(0);
    expect(breath.coinEvents.regenHealing).toBe(0);
    monster.specialAttacks = [fixed("melvorD:RazorSharpClaws", 52, 2, 100)];
    const claws = fight();
    const clawsActive = claws.secondsPerKill - snapshot.combat.monsterRespawnMs / 1000;
    expect(claws.foodHpPerHour * claws.secondsPerKill / 3600 / clawsActive).toBeCloseTo(706 / 3.2);
  });

  it("does not credit passive regeneration or regeneration GP in Hardcore", () => {
    const { snapshot, monster, fight } = setup();
    monster.specialAttacks = undefined;
    monster.minHit = monster.maxHit = 100;
    const standard = fight();
    snapshot.gamemodeId = "melvorF:Hardcore";
    snapshot.isHardcore = true;
    const hardcore = fight();
    expect(standard.coinEvents.regenHealing).toBeGreaterThan(0);
    expect(hardcore.coinEvents.regenHealing).toBe(0);
    expect(hardcore.coinEvents.regenTicks).toBe(0);
    expect(hardcore.foodHpPerHour).toBeGreaterThan(standard.foodHpPerHour);
    snapshot.combatGp = { regenPct: 100, flatPerReward: 7 };
    expect(monsterCoinGp({ snapshot, extraPct: 0, kills: {}, fights: [{ monster, count: 1, fight: hardcore }] })).toBe(0);
  });

  it("floors default regeneration per tick and applies the mitigated area penalty", () => {
    const { monster, loadout, fight } = setup();
    monster.specialAttacks = undefined;
    monster.minHit = monster.maxHit = 100;
    const standard = fight();
    expect(standard.coinEvents.regenHealing / standard.coinEvents.regenTicks).toBeCloseTo(0.9);
    monster.slayerAreaEffect = {
      accuracyPct: 0, evasionPct: 0, magicEvasionIfNotMagicPct: 0, attackIntervalPct: 0,
      prayerCostPct: 0, autoEatEfficiencyPct: 0, hpRegenPct: -100,
    };
    const blocked = fight();
    expect(blocked.coinEvents.regenTicks).toBe(0);
    expect(blocked.coinEvents.regenHealing).toBe(0);
    expect(blocked.foodHpPerHour).toBeGreaterThan(standard.foodHpPerHour);
    loadout.slayerAreaNegation = 50;
    const mitigated = fight();
    expect(mitigated.coinEvents.regenHealing / mitigated.coinEvents.regenTicks).toBeCloseTo(0.4);
    expect(mitigated.foodHpPerHour).toBeLessThan(blocked.foodHpPerHour);
  });
});

describe("weapon special combos", () => {
  it.each([
    ["melvorD:OnTheHunt", "melee", 110, 1.85],
    ["melvorD:Onslaught", "melee", 102.5, 1.5],
    ["melvorF:Flurry", "melee", 160, 2],
    ["melvorF:BarragePlayer", "ranged", 105, 1.625],
  ] as const)("uses half the verified stack cap for %s damage per second", (id, style, damage, intervalSec) => {
    const snapshot = makeCombatSnapshot();
    const monster: MonsterSnapshot = {
      ...snapshot.monsters["melvorF:Aeris"]!,
      attackType: style,
      damageReductionPct: 0,
      specialSummary: undefined,
      isBoss: false,
    };
    const mods = emptySimModifiers();
    const base = buildVirtualCombatLoadout({ snapshot, style, mods, progressionMode: "owned" });
    const loadout = {
      ...base,
      attackSpeedMs: 2000,
      minHit: 20,
      maxHit: 200,
      damageDealtPct: 0,
      summonDps: 0,
      // One guaranteed hit per attack isolates the stack modifiers from accuracy and extra strikes.
      slots: {
        "melvorD:Weapon": makeGear("melvorD:Plain", "melvorD:Weapon", {
          specialAttacks: [coinSpecial({ id, attackCount: 1 })],
        }),
      },
    };

    const fight = evaluateDetailedMonsterFight({ snapshot, monster, loadout, mods });
    expect(fight.playerDps).toBeCloseTo(damage / intervalSec);
  });
});

function makeSafeTargetSnapshot(): CompletionSnapshot {
  const snap = makeCombatSnapshot();
  snap.dungeons = {};
  snap.strongholds = {};
  const base = snap.monsters["melvorF:Aeris"]!;
  snap.monsters = {
    "melvorF:Target": {
      ...base,
      id: "melvorF:Target",
      name: "Target",
      combatLevel: 20,
      isBoss: false,
      canSlayer: false,
      maxHitpoints: 1_000,
      maxHit: 30,
      attackIntervalMs: 5_000,
      evasionMelee: 0,
      evasionRanged: 0,
      evasionMagic: 0,
      accuracy: 50_000,
      damageReductionPct: 0,
      slayerLevelReq: 0,
      inSlayerArea: false,
      specialSummary: {
        expectedDamageMultiplier: 1,
        peakRawHit: 30,
        hasDragonbreath: false,
        healPerTurnPct: 0,
        playerSkipRatio: 0,
      },
      dropItems: [],
    },
  };
  snap.skills["melvorD:Cooking"] = {
    ...makeSkill("melvorD:Cooking", "Cooking", 95, 9_000_000, false),
    hasMastery: true,
    masteryActions: [
      {
        id: "melvorD:Whale",
        name: "Whale",
        levelReq: 95,
        masteryLevel: 99,
        masteryXp: 14_000_000,
        baseIntervalMs: 3000,
        baseXp: 200,
        productId: "melvorD:Whale",
        productQty: 1,
        healsFor: 48,
        inputs: [],
      },
    ],
  };
  snap.items["melvorD:Whale"] = {
    id: "melvorD:Whale",
    name: "Whale",
    discovered: true,
    bankQty: 1000,
    equipped: false,
    sellsForGp: 100,
    type: "Food",
    category: "Cooking",
    sources: [],
  };
  return snap;
}

function addOptionalCombatSupplies(snap: CompletionSnapshot): void {
  snap.items["melvorD:Bones"] = {
    id: "melvorD:Bones",
    name: "Bones",
    discovered: true,
    bankQty: 1000,
    equipped: false,
    sellsForGp: 5,
    type: "Bones",
    category: "Misc",
    sources: [],
  };
  snap.items["melvorF:Diamond_Luck_Potion_IV"] = {
    id: "melvorF:Diamond_Luck_Potion_IV",
    name: "Diamond Luck Potion IV",
    discovered: true,
    bankQty: 100,
    equipped: false,
    sellsForGp: 100,
    type: "Potion",
    category: "Herblore",
    sources: [],
  };
  snap.skills["melvorD:Summoning"] = makeSkill(
    "melvorD:Summoning",
    "Summoning",
    99,
    13_500_000,
    false
  );
  snap.summoningMarkCounts["melvorF:Minotaur"] = 1;
  snap.items["melvorF:Summoning_Familiar_Minotaur"] = {
    id: "melvorF:Summoning_Familiar_Minotaur",
    name: "Minotaur",
    discovered: true,
    bankQty: 100,
    equipped: false,
    sellsForGp: 0,
    type: "Familiar",
    category: "Summoning",
    sources: [],
  };
}

describe("combat-sim", () => {
  it("replaces active HP bonuses with the virtual loadout and scales raw flat modifiers", () => {
    const snapshot = makeCombatSnapshot();
    snapshot.combat.baseMaxHitpoints = 990;
    snapshot.combat.maxHitpoints = 1030;
    snapshot.combat.passiveModifiers = { ...emptyPassive(), flatMaxHitpoints: 1 };
    const mods = emptySimModifiers();
    const base = buildVirtualCombatLoadout({ snapshot, style: "melee", mods, progressionMode: "owned" });
    const monster = { ...snapshot.monsters["melvorF:Aeris"]!, specialAttacks: [], specialSummary: undefined };
    const fight = (flatMaxHitpoints: number, maxHitpointsPct = 0, maxHpOverride?: number) =>
      evaluateDetailedMonsterFight({
        snapshot, monster, mods, maxHpOverride,
        loadout: { ...base, flatMaxHitpoints, maxHitpointsPct },
      });
    expect(fight(1).autoEatThresholdHp).toBe(400);
    expect(fight(4).autoEatThresholdHp).toBe(412);
    expect(fight(-2).autoEatThresholdHp).toBe(388);
    expect(fight(1, 0, 1030).autoEatThresholdHp).toBe(416);
    expect(fight(0, 3).autoEatThresholdHp).toBeCloseTo(1019 * 0.4);
  });

  it("applies the selected style's hidden levels once to accuracy, damage and evasion", () => {
    const snapshot = makeCombatSnapshot();
    const catalog = snapshot.combatCatalog!;
    catalog.equipment = {};
    catalog.ownedEquipmentIds = [];
    catalog.prayers = [];
    catalog.spells = [{
      id: "melvorD:TestSpell", name: "Test", level: 1, maxHit: 20,
      allowDamageModifiers: true, runesPerCast: [],
    }];
    const mods = emptySimModifiers();
    mods.flatHiddenSkillLevel = { "melvorD:Attack": 2, "melvorD:Magic": 2 };
    const melee = (meleeSubStyle: "Attack" | "Strength" | "Defence") =>
      buildVirtualCombatLoadout({ snapshot, mods, style: "melee", meleeSubStyle, ownedSupplies: {} });
    const stab = melee("Attack");
    const slash = melee("Strength");
    const block = melee("Defence");
    const magic = buildVirtualCombatLoadout({ snapshot, mods, style: "magic", ownedSupplies: {} });
    const rapid = buildVirtualCombatLoadout({ snapshot, mods, style: "ranged", ownedSupplies: {} });

    expect(stab.accuracy).toBe((92 + 2 + 6 + 9) * 64);
    expect(slash.accuracy).toBe((92 + 2 + 9) * 64);
    expect(stab.maxHit).toBe(114);
    expect(slash.maxHit).toBe(120);
    expect(block.evasionMelee).toBe((90 + 6 + 9) * 64);
    expect(block.evasionRanged).toBe((90 + 6 + 9) * 64);
    expect(block.evasionMagic).toBe((Math.floor(96 * 0.3 + 94 * 0.7) + 9) * 64);
    expect(stab.evasionMagic).toBe((Math.floor(90 * 0.3 + 94 * 0.7) + 9) * 64);
    expect(magic.accuracy).toBe((92 + 2 + 6 + 9) * 64);
    expect(magic.maxHit).toBe(Math.floor(10 * 20 * (1 + (100 + 1) / 200)));
    expect(magic.evasionMagic).toBe((Math.floor(90 * 0.3 + 100 * 0.7) + 9) * 64);
    expect(rapid.accuracy).toBe((92 + 9) * 64);
    expect(rapid.attackSpeedMs).toBe(3600);
  });

  it("includes Magic style levels when ranking spells without changing spell requirements", () => {
    const snapshot = makeCombatSnapshot();
    const catalog = snapshot.combatCatalog!;
    catalog.equipment = {};
    catalog.ownedEquipmentIds = [];
    catalog.prayers = [];
    catalog.spells = [
      { id: "melvorD:Standard", name: "Standard", level: 1, maxHit: 20, allowDamageModifiers: true, runesPerCast: [] },
      { id: "melvorD:Fixed", name: "Fixed", level: 1, maxHit: 29.6, allowDamageModifiers: false, runesPerCast: [] },
      { id: "melvorD:Locked", name: "Locked", level: 95, maxHit: 100, allowDamageModifiers: true, runesPerCast: [] },
    ];
    const loadout = buildVirtualCombatLoadout({ snapshot, mods: emptySimModifiers(), style: "magic", ownedSupplies: {} });
    expect(loadout.spell?.id).toBe("melvorD:Standard");
    expect(loadout.maxHit).toBe(Math.floor(200 * (1 + 99 / 200)));

    const fixedSnapshot = makeCombatSnapshot();
    fixedSnapshot.combatCatalog!.equipment = {};
    fixedSnapshot.combatCatalog!.ownedEquipmentIds = [];
    fixedSnapshot.combatCatalog!.prayers = [];
    fixedSnapshot.combatCatalog!.spells = [catalog.spells[1]!];
    const fixed = buildVirtualCombatLoadout({
      snapshot: fixedSnapshot, mods: emptySimModifiers(), style: "magic", ownedSupplies: {},
    });
    expect(fixed.maxHit).toBe(296);
  });

   it("counts every guaranteed special hit, but first-hit bonuses only once per attack on each side", () => {
     const snap = makeCombatSnapshot();
     const monster = snap.monsters["melvorF:Aeris"]!;
     monster.specialAttacks = [coinSpecial()];
     monster.specialSummary = undefined;
     const mods = emptySimModifiers();
     const base = buildVirtualCombatLoadout({ snapshot: snap, style: "melee", mods, progressionMode: "owned" });
     const loadout = {
       ...base,
       protectFromStyle: undefined,
       slots: { ...base.slots, "melvorD:Weapon": { ...base.slots["melvorD:Weapon"]!, specialAttacks: [coinSpecial()] } },
     };
     const fight = evaluateDetailedMonsterFight({ snapshot: snap, monster, loadout, mods });
     const active = fight.secondsPerKill - snap.combat.monsterRespawnMs / 1000;
     const cycle = loadout.attackSpeedMs / 1000 + 2;
     expect(fight.coinEvents.hits).toBeCloseTo((active / cycle) * 3);
     expect(fight.coinEvents.enemyHits).toBeCloseTo((active / 5) * 3);
     expect(fight.coinEvents.firstHits).toBeCloseTo(active / cycle);
     expect(fight.coinEvents.enemyFirstHits).toBeCloseTo(active / 5);

     // Price the same guaranteed special through the public scheduled-kill path.
     snap.combatCatalog!.equipment["melvorF:Stormsnap"]!.specialAttacks = [coinSpecial()];
     const best = evaluateBestMonsterFight({ snapshot: snap, monster, mods, progressionMode: "milestone", allowManualClears: true });
     snap.combatGp = { perHit: 3, perHitPerCombatLevel: 2, whenHitPerResistance: 1, flatPerReward: 5 };
     const result = monsterCoinGp({ snapshot: snap, extraPct: 0, kills: {}, fights: [{ monster, fight: best, count: 1 }] });
     expect(result).toBeCloseTo(
       best.coinEvents.hits * 8 +
       best.coinEvents.firstHits * 2 * monster.combatLevel +
       best.coinEvents.enemyFirstHits * (best.coinEvents.playerDrPct > 0 ? Math.floor(best.coinEvents.playerDrPct) + 5 : 0)
     );
   });

   it("pays player damage dealt beyond a healing monster's HP without counting summon damage twice", () => {
     const snap = makeCombatSnapshot();
     const monster = snap.monsters["melvorF:Aeris"]!;
     monster.specialSummary = { ...monster.specialSummary!, healPerTurnPct: 0.01, playerSkipRatio: 0 };
     const mods = emptySimModifiers();
     const base = buildVirtualCombatLoadout({ snapshot: snap, style: "melee", mods, progressionMode: "owned" });
     const loadout = { ...base, summonDps: 20 };
     const fight = evaluateDetailedMonsterFight({ snapshot: snap, monster, loadout, mods });
     const active = fight.secondsPerKill - snap.combat.monsterRespawnMs / 1000;
     const summonDamage = 20 * 0.75 * active / (snap.numberMultiplier ?? 10);
     const totalDamage = (monster.maxHitpoints + monster.maxHitpoints * 0.01 / 3 * active) / (snap.numberMultiplier ?? 10);
     expect(fight.coinEvents.summonDamage).toBeCloseTo(summonDamage);
     expect(fight.coinEvents.damage).toBeCloseTo(totalDamage - summonDamage);
     expect(fight.xpPerKill.hitpoints).toBeCloseTo((totalDamage - summonDamage) * 1.33);
     expect(fight.coinEvents.damage + fight.coinEvents.summonDamage).toBeGreaterThan(monster.maxHitpoints / (snap.numberMultiplier ?? 10));
   });

   it("includes special-only lifesteal in payout healing and pays the flat bonus only for lifestealing hits", () => {
     const snap = makeCombatSnapshot();
     const monster = snap.monsters["melvorF:Aeris"]!;
     monster.specialSummary = { ...monster.specialSummary!, playerSkipRatio: 0 };
     const mods = emptySimModifiers();
     for (const gear of Object.values(snap.combatCatalog!.equipment)) {
       if (gear.validSlots.includes("melvorD:Weapon")) {
         gear.specialAttacks = [coinSpecial({ chance: 50, attackCount: 1, lifestealPct: 20 })];
       }
     }
     const fight = evaluateBestMonsterFight({ snapshot: snap, monster, mods, progressionMode: "milestone", allowManualClears: true });
     expect(fight.loadout.lifestealPct).toBe(0);
     const active = fight.secondsPerKill - snap.combat.monsterRespawnMs / 1000;
     const cycle = fight.loadout.attackSpeedMs / 1000;
     // Half the cycles are guaranteed special hits; the other half use ordinary accuracy.
     const specialDamage = fight.effectiveAvgDamagePerHit * 0.5 / (0.5 + 0.5 * fight.hitChance);
     const healing = specialDamage * 0.2 * active / cycle / (snap.numberMultiplier ?? 10);
     expect(fight.coinEvents.lifestealHealing).toBeCloseTo(healing);
     snap.combatGp = { lifestealPct: 100, flatPerReward: 7 };
     const gp = monsterCoinGp({ snapshot: snap, extraPct: 0, kills: {}, fights: [{ monster, count: 1, fight }] });
     const lifestealHits = active / cycle * 0.5;
     expect(gp).toBeCloseTo(lifestealHits * (Math.floor(healing / lifestealHits) + 7));
   });

  it("pays no healing bonuses without incoming damage", () => {
    const snapshot = makeCombatSnapshot();
    const monster = { ...snapshot.monsters["melvorF:Aeris"]!, maxHit: 0, specialSummary: undefined, specialAttacks: [] };
    const mods = emptySimModifiers();
    const base = buildVirtualCombatLoadout({ snapshot, style: "melee", mods, progressionMode: "owned" });
    const fight = evaluateDetailedMonsterFight({ snapshot, monster, loadout: { ...base, lifestealPct: 50 }, mods });
    expect(fight.coinEvents.lifestealHealing).toBe(0);
    expect(fight.coinEvents.regenHealing).toBe(0);
  });

  it("only pays the captured Confetti Crossbow bonus when the fight uses it", () => {
    const snapshot = makeCombatSnapshot();
    snapshot.gp = 50_000_000;
    snapshot.combatGp = { damagePctPerMillionGp: 50, minDamagePct: 100, maxDamagePct: 2500 };
    const monster = snapshot.monsters["melvorF:Aeris"]!;
    const mods = emptySimModifiers();
    const fight = evaluateBestMonsterFight({ snapshot, monster, mods, progressionMode: "milestone", allowManualClears: true });
    const gp = () => monsterCoinGp({ snapshot, extraPct: 0, kills: { [monster.id]: 1 },
      fights: [{ monster, count: 1, fight }] });
    expect(gp()).toBe(0);
    fight.loadout.slots["melvorD:Weapon"] = { ...fight.loadout.slots["melvorD:Weapon"]!, id: "melvorF:Confetti_Crossbow" };
    const { hits, damage } = fight.coinEvents;
    expect(gp()).toBeCloseTo(hits * Math.floor(damage * 25 / hits));
  });

   it("prices mixed task and non-task kills using the corresponding fight", () => {
     const snap = makeCombatSnapshot();
     const monster = snap.monsters["melvorF:Aeris"]!;
     const mods = emptySimModifiers();
     mods.damageDealtToSlayerTasksPct = 100;
     snap.combatGp = { perHit: 3, damagePct: 50, flatPerReward: 7 };
     const ordinary = evaluateBestMonsterFight({ snapshot: snap, monster, mods, progressionMode: "milestone", allowManualClears: true, onSlayerTask: false });
     const task = evaluateBestMonsterFight({ snapshot: snap, monster, mods, progressionMode: "milestone", allowManualClears: true, onSlayerTask: true });
     expect(task.coinEvents.hits).toBeLessThan(ordinary.coinEvents.hits);
     const price = ({ hits, damage }: typeof ordinary.coinEvents) => hits * (17 + Math.floor(damage * 0.5 / hits));
     const gp = monsterCoinGp({
       snapshot: snap, extraPct: 0, kills: { [monster.id]: 3 }, onTask: { [monster.id]: 1 },
       fights: [{ monster, count: 2, fight: ordinary }, { monster, count: 1, fight: task, onTask: true }],
     });
     expect(gp).toBeCloseTo(2 * price(ordinary.coinEvents) + price(task.coinEvents));
   });

  it("rounds repeated sub-coin damage awards after percentage bonuses and before flat bonuses", () => {
    const snapshot = makeCombatSnapshot();
    const monster = snapshot.monsters["melvorF:Aeris"]!;
    const base = evaluateBestMonsterFight({ snapshot, monster, mods: emptySimModifiers(), progressionMode: "milestone" });
    const fight = { ...base, coinEvents: { ...base.coinEvents, hits: 4, firstHits: 4, damage: 30 } };
    const gp = (extraPct: number, flatPerReward: number) => {
      snapshot.combatGp = { damagePct: 10, flatPerReward };
      return monsterCoinGp({ snapshot, extraPct, kills: {}, fights: [{ monster, count: 1, fight }] });
    };
    // Each hit earns 0.75 GP before modifiers. Only the percentage bonus can lift it to a whole coin.
    expect(gp(0, 0)).toBe(0);
    expect(gp(50, 0)).toBe(4);
    expect(gp(0, 2)).toBe(8);
    expect(gp(50, -2)).toBe(0);
  });

  it("pays coin effects per event, compounding the flat per-payout bonus, with drops only on coin kills", () => {
    const id = "melvorF:Aeris";
    const gp = (combatGp: CombatGpBonuses, tally: "kills" | "dungeonKills" = "kills", onTask = 0, synergy?: string) => {
      const snap = makeCombatSnapshot();
      snap.combatGp = combatGp;
      if (synergy) snap.activeSummoningSynergyKey = synergy;
      snap.monsters[id] = { ...snap.monsters[id]!, gpDrop: { min: 100, max: 100 } };
      const counts = { [id]: 2 };
      const monster = snap.monsters[id]!;
      const fight = evaluateBestMonsterFight({ snapshot: snap, monster, mods: emptySimModifiers(), progressionMode: "milestone" });
      return monsterCoinGp({
        snapshot: snap,
        extraPct: 0,
        kills: tally === "kills" ? counts : {},
        fights: [{ monster, count: 2, fight }],
        onTask: { [id]: onTask },
      });
    };
    const { coinEvents } = evaluateBestMonsterFight({
      snapshot: makeCombatSnapshot(),
      monster: makeCombatSnapshot().monsters[id]!,
      mods: emptySimModifiers(),
      progressionMode: "milestone",
      allowManualClears: true,
    });

    expect(gp({})).toBe(200);
    expect(gp({}, "dungeonKills")).toBe(0);
    // Each hit is its own payout, so each also earns the flat bonus.
    const perHit = gp({ perHit: 3, flatPerReward: 100 }, "dungeonKills");
    expect(perHit).toBeCloseTo(2 * coinEvents.hits * 103);
    const damageAward = Math.floor(coinEvents.damage * 0.5 / coinEvents.hits);
    expect(gp({ damagePct: 50 }, "dungeonKills")).toBeCloseTo(2 * coinEvents.hits * damageAward);
    expect(gp({ slayerDropGainPct: 50 }, "kills", 1)).toBe(250);
    expect(gp({}, "kills", 0, "melvorF:Dragon|melvorF:GolbinThief")).toBeCloseTo(200 * (1 + 1 / 6));
  });
  it("models player and monster bleeds", () => {
    const snap = makeCombatSnapshot();
    const mods = emptySimModifiers();
    const monster = {
      ...snap.monsters["melvorF:Aeris"]!,
      maxHitpoints: 1_000_000,
      attackType: "melee" as const,
      specialAttacks: undefined,
    };
    const base = buildVirtualCombatLoadout({ snapshot: snap, style: "melee", mods, progressionMode: "owned" });
    const weapon = base.slots["melvorD:Weapon"]!;
    const spec = {
      id: "melvorD:SunsetStab",
      chance: 100,
      attackCount: 1,
      attackIntervalMs: 0,
      cantMiss: true,
      lifestealPct: 0,
      isDragonbreath: false,
      stunChance: 0,
      stunTurns: 0,
      healPct: 0,
      damageEntries: [{ kind: "MaxHit", minPct: 100, maxPct: 100, fixedValue: 0, roll: false, character: "Attacker" }],
    };
    const fight = (specId: string, extra?: string, enemy?: string) => {
      const slots = {
        ...base.slots,
        "melvorD:Weapon": { ...weapon, specialAttacks: [{ ...spec, id: specId }] },
        ...(extra ? { "melvorD:Shield": { ...weapon, id: extra, specialAttacks: undefined } } : {}),
      };
      return evaluateDetailedMonsterFight({
        snapshot: snap,
        monster: enemy ? { ...monster, specialAttacks: [{ ...spec, id: enemy, chance: 50 }] } : monster,
        loadout: { ...base, slots, lifestealPct: 0 },
        mods,
      });
    };

    const plain = fight("melvorD:NoBleed");
    const bleeding = fight(spec.id);
    expect(bleeding.secondsPerKill).toBeLessThan(plain.secondsPerKill);
    // Elder Crown heals from bleed damage, so less food is eaten.
    expect(fight(spec.id, "melvorF:Elder_Crown").foodHpPerHour).toBeLessThan(bleeding.foodHpPerHour);
    // A monster whose attack bleeds costs more food than the same attack without the bleed.
    expect(fight("melvorD:NoBleed", undefined, "melvorF:Ram").foodHpPerHour).toBeGreaterThan(
      fight("melvorD:NoBleed", undefined, "melvorD:NoBleed").foodHpPerHour
    );
  });

  describe("bleed application and tick damage", () => {
    function setup() {
      const snapshot = makeCombatSnapshot();
      snapshot.numberMultiplier = 10;
      const mods = emptySimModifiers();
      const loadout = buildVirtualCombatLoadout({ snapshot, style: "melee", mods, progressionMode: "owned" });
      const weapon = makeGear("melvorD:Sunset_Rapier", "melvorD:Weapon");
      const monster: MonsterSnapshot = {
        ...snapshot.monsters["melvorF:Aeris"]!, maxHitpoints: 100_000, isBoss: false,
        attackType: "melee", minHit: 100, maxHit: 100, attackIntervalMs: 3000,
        damageReductionPct: 0, evasionMelee: 0, specialSummary: undefined,
      };
      Object.assign(loadout, {
        minHit: 100, maxHit: 100, attackSpeedMs: 2000, damageDealtPct: 0, accuracy: 1e12,
        damageReductionPct: 0, evasionMelee: 0, protectFromStyle: undefined, summonDps: 0,
        lifestealPct: 0, specialDamageMultiplier: 1, slots: { "melvorD:Weapon": weapon },
      });
      const attack = (id: string, chance = 100) => coinSpecial({ id, chance, attackCount: 1 });
      const equip = (slot: string, id: string) => {
        loadout.slots[slot] = makeGear(id, slot);
      };
      const fight = () => evaluateDetailedMonsterFight({ snapshot, monster, loadout, mods });
      return { snapshot, monster, loadout, weapon, attack, equip, fight };
    }

    it("locks out reflected bleeds while the weapon occupies every tick, including lifesteal", () => {
      const { weapon, attack, equip, fight } = setup();
      weapon.specialAttacks = [attack("melvorD:SunsetStab")];
      equip("melvorD:Helmet", "melvorF:Elder_Crown");
      const weaponOnly = fight();
      expect(weaponOnly.playerDps).toBeCloseTo(50 + 20);
      equip("melvorD:Ring", "melvorF:Spiked_Shell_Ring");
      const both = fight();
      expect(both.playerDps).toBeCloseTo(weaponOnly.playerDps);
      expect(both.coinEvents.lifestealHealing).toBeCloseTo(weaponOnly.coinEvents.lifestealHealing);
      weapon.specialAttacks = [];
      expect(fight().playerDps).toBeGreaterThan(50);
    });

    it("rounds each hit's bleed tick before averaging and does not deliver a tick after the kill", () => {
      const { weapon, loadout, monster, attack, fight } = setup();
      weapon.specialAttacks = [attack("melvorD:SunsetStab")];
      loadout.minHit = 99;
      // Rolls 99 and 100 give 9 and 10 damage every half-second.
      expect(fight().playerDps).toBeCloseTo(99.5 / 2 + 19);
      monster.maxHitpoints = 100;
      expect(fight().playerDps).toBeCloseTo(99.5 / 2);
    });

    it("applies monster resistance once to the raw Sunset Stab roll", () => {
      const { weapon, loadout, monster, attack, fight } = setup();
      weapon.specialAttacks = [attack("melvorD:SunsetStab")];
      loadout.minHit = loadout.maxHit = 77;
      monster.damageReductionPct = 9;
      // Direct HP loss 70, then 7 per half-second, not 6 from mitigating 70 again.
      expect(fight().playerDps).toBeCloseTo(70 / 2 + 7 * 2);
    });

    it("uses the observed post-strike Rend roll and keeps the self buff separate from the bleed", () => {
      const { monster, loadout, weapon, attack, fight } = setup();
      monster.damageReductionPct = 9;
      weapon.specialAttacks = [attack("melvorF:Rend")];
      loadout.minHit = loadout.maxHit = 126;
      loadout.attackSpeedMs = 12_500;
      const normal = fight();
      monster.passives = [{ modifierId: "melvorD:effectImmunity", effectGroupId: "melvorD:BleedDOT", value: 1 }];
      const immune = fight();
      // One application per 10 s enhanced cycle. The effect deals 14 per tick, not 22.
      expect(normal.effectiveAvgDamagePerHit).toBeCloseTo(immune.effectiveAvgDamagePerHit);
      expect(normal.playerDps - immune.playerDps).toBeCloseTo(14 * 2);
    });

    it("reflects the raw incoming strike against monster resistance, not player HP loss", () => {
      const { monster, loadout, equip, fight } = setup();
      monster.minHit = monster.maxHit = 201;
      monster.damageReductionPct = 9;
      monster.attackIntervalMs = 12_500;
      equip("melvorD:Ring", "melvorF:Spiked_Shell_Ring");
      loadout.damageReductionPct = 10;
      const reflected = fight().playerDps;
      // 201 × 3 × 91% gives 27 per tick. Every attack is outside the 10-second lockout.
      expect(reflected).toBeCloseTo(91 / 2 + 0.2 * 20 * 27 / 12.5);
      loadout.damageReductionPct = 50;
      expect(fight().playerDps).toBeCloseTo(reflected);
    });

    it("scales competing specials without letting equipment order choose the bleed", () => {
      const { weapon, attack, fight } = setup();
      weapon.specialAttacks = [attack("melvorF:DeadlyCut"), attack("other")];
      const first = fight();
      weapon.specialAttacks.reverse();
      expect(fight().playerDps).toBeCloseTo(first.playerDps);
      weapon.specialAttacks = [attack("melvorF:DeadlyCut")];
      expect(first.playerDps).toBeLessThan(fight().playerDps);
      expect(first.playerDps).toBeGreaterThan(50);
    });

    it("excludes weapon and reflected bleeds against Bone Plate and scoped bleed immunity", () => {
      const { weapon, monster, attack, equip, fight } = setup();
      weapon.specialAttacks = [attack("melvorF:DeadlyCut")];
      equip("melvorD:Ring", "melvorF:Spiked_Shell_Ring");
      equip("melvorD:Helmet", "melvorF:Elder_Crown");
      monster.id = "melvorF:GreaterSkeletalDragon";
      expect(fight().playerDps).toBe(50);
      expect(fight().coinEvents.lifestealHealing).toBe(0);
      monster.id = "melvorF:Aeris";
      monster.passives = [{ modifierId: "melvorD:effectImmunity", effectGroupId: "melvorD:BleedDOT", value: 1 }];
      expect(fight().playerDps).toBe(50);
      monster.passives[0]!.effectGroupId = "melvorD:BurnDOT";
      expect(fight().playerDps).toBeGreaterThan(50);
    });

    it("replaces the active Wasteful Ring's Auto Eat effects for virtual Ring and Passive swaps", () => {
      const { snapshot, monster, loadout, equip, fight } = setup();
      snapshot.combat.maxHitpoints = 1000;
      snapshot.combat.autoEatThresholdPct = 40;
      snapshot.combat.autoEatEfficiencyPct = 100;
      loadout.flatMaxHitpoints = 0;
      loadout.maxHitpointsPct = 0;
      monster.minHit = monster.maxHit = 430;
      const noRing = fight();
      expect(noRing).toMatchObject({ enemyMaxHitAfterDr: 430, autoEatThresholdHp: 400, isIdleSafe: false });
      expect(noRing.foodHpPerHour).toBeGreaterThan(0);

      equip("melvorD:Ring", "melvorF:Wasteful_Ring");
      const added = fight();
      expect(added).toMatchObject({ autoEatThresholdHp: 450, isIdleSafe: true });
      expect(added.foodHpPerHour).toBeCloseTo(noRing.foodHpPerHour / 0.75);

      snapshot.combat.activeWastefulRing = true;
      snapshot.combat.autoEatThresholdPct = 45;
      snapshot.combat.autoEatEfficiencyPct = 75;
      const retained = fight();
      expect(retained.autoEatThresholdHp).toBe(added.autoEatThresholdHp);
      expect(retained.foodHpPerHour).toBeCloseTo(added.foodHpPerHour);

      delete loadout.slots["melvorD:Ring"];
      equip("melvorD:Passive", "melvorF:Wasteful_Ring");
      const moved = fight();
      expect(moved.autoEatThresholdHp).toBe(added.autoEatThresholdHp);
      expect(moved.foodHpPerHour).toBeCloseTo(added.foodHpPerHour);

      delete loadout.slots["melvorD:Passive"];
      const removed = fight();
      expect(removed).toMatchObject({ autoEatThresholdHp: 400, isIdleSafe: false });
      expect(removed.foodHpPerHour).toBeCloseTo(noRing.foodHpPerHour);
    });

    it("checks even a rare Cleave tick against auto-eat without discounting it for partial ignore", () => {
      const { snapshot, monster, attack, loadout, equip, fight } = setup();
      snapshot.combat.maxHitpoints = 100;
      snapshot.combat.autoEatThresholdPct = 34;
      loadout.flatMaxHitpoints = 0;
      loadout.maxHitpointsPct = 0;
      monster.minHit = monster.maxHit = 30;
      monster.specialAttacks = [attack("melvorF:Cleave", 1)];
      equip("melvorD:Gloves", "melvorF:Spiked_Shell_Gloves");
      expect(fight().enemyMaxHitAfterDr).toBe(35);
      expect(fight().isIdleSafe).toBe(false);
      snapshot.combat.autoEatThresholdPct = 35;
      expect(fight().eligibility).toBe("unresolved");
      expect(fight().safetyReason).toContain("Auto Eat ordering");
      snapshot.combat.autoEatThresholdPct = 100;
      expect(fight().isIdleSafe).toBe(true);
      monster.specialAttacks[0]!.chance = 0;
      expect(fight().enemyMaxHitAfterDr).toBe(30);
    });

    it("snapshots Shell resistance on Cleave without rolling evasion on ticks or exceeding the cap", () => {
      const { monster, attack, loadout, snapshot, equip, fight } = setup();
      monster.minHit = monster.maxHit = 1;
      monster.specialAttacks = [attack("melvorF:Cleave")];
      loadout.damageReductionPct = 10;
      equip("melvorD:Gloves", "melvorF:Spiked_Shell_Gloves");
      expect(fight().enemyMaxHitAfterDr).toBe(31);
      equip("melvorD:Ring", "melvorF:Spiked_Shell_Ring");
      expect(fight().enemyMaxHitAfterDr).toBe(29);
      loadout.evasionMelee = 1_000_000;
      expect(fight().enemyMaxHitAfterDr).toBe(29);
      snapshot.combat.damageReductionCapPct = 12;
      expect(fight().enemyMaxHitAfterDr).toBe(30);
    });

    it("allows Shell Gloves to ignore application and to end the effect after a damaging tick", () => {
      const { monster, attack, equip, fight, snapshot } = setup();
      monster.attackIntervalMs = 12_000;
      monster.specialAttacks = [attack("melvorF:Cleave")];
      equip("melvorD:Gloves", "melvorF:Spiked_Shell_Gloves");
      const result = fight();
      const active = result.secondsPerKill - snapshot.combat.monsterRespawnMs / 1000;
      const healed = result.foodHpPerHour * result.secondsPerKill / 3600 + result.coinEvents.regenHealing * 10;
      // Every turn starts unbled. Tick n requires n successful 90% rolls, including application.
      let damage = 100;
      for (let n = 1; n <= 20; n++) damage += 35 * 0.9 ** n;
      expect(healed / active).toBeCloseTo(damage / 12);
    });

    it("uses the already active set for unavoidable direct hits, independently of evasion", () => {
      const { monster, attack, loadout, equip, fight } = setup();
      monster.specialAttacks = [attack("melvorF:Cleave")];
      equip("melvorD:Ring", "melvorF:Spiked_Shell_Ring");
      equip("melvorD:Gloves", "melvorF:Spiked_Shell_Gloves");
      const plain = fight().foodHpPerHour;
      loadout.evasionMelee = 1_000_000;
      expect(fight().foodHpPerHour).toBeCloseTo(plain);
    });

    it("uses only the first strike as the Shell Ring damage source", () => {
      const { monster, attack, equip, fight } = setup();
      equip("melvorD:Ring", "melvorF:Spiked_Shell_Ring");
      const first = attack("plain");
      monster.specialAttacks = [first];
      const single = fight().playerDps;
      // Equal turn periods: the second hit is not another proc or a larger reflected hit.
      monster.attackIntervalMs -= 300;
      monster.specialAttacks = [{ ...first, attackCount: 2, attackIntervalMs: 300 }];
      expect(single).toBeGreaterThan(50);
      expect(fight().playerDps).toBeCloseTo(single);
    });

    it("keeps the minimum Spike Shot tick without poison and permits the full roll after poison", () => {
      const { monster, attack, fight, snapshot } = setup();
      monster.specialAttacks = [attack("melvorF:PenetratingSpikeShot")];
      monster.attackIntervalMs = 12_000;
      monster.minHit = monster.maxHit = 10;
      const unpoisoned = fight();
      const active = unpoisoned.secondsPerKill - snapshot.combat.monsterRespawnMs / 1000;
      const healed = unpoisoned.foodHpPerHour * unpoisoned.secondsPerKill / 3600 + unpoisoned.coinEvents.regenHealing * 10;
      expect(healed / active).toBeCloseTo((10 + 20) / 12);
      expect(unpoisoned.enemyMaxHitAfterDr).toBe(10);
      monster.id = "melvorF:LegaranWurm";
      monster.attackIntervalMs = 3000;
      expect(fight().enemyMaxHitAfterDr).toBe(45);
    });

    it("checks Auto Eat against the maximum rolled Savage Spike plus the bleed bonus", () => {
      const { snapshot, monster, attack, loadout, equip, fight } = setup();
      snapshot.combat.maxHitpoints = 1000;
      snapshot.combat.autoEatThresholdPct = 35;
      loadout.flatMaxHitpoints = 0;
      loadout.maxHitpointsPct = 0;
      loadout.dragonBreathReductionPct = 20;
      equip("melvorD:Gloves", "melvorF:Spiked_Shell_Gloves");
      equip("melvorD:Ring", "melvorF:Spiked_Shell_Ring");
      monster.minHit = 45;
      monster.maxHit = 215;
      monster.specialAttacks = [
        {
          ...attack("melvorF:SavageSpike", 50),
          isDragonbreath: true,
          damageEntries: [{ kind: "Normal", minPct: 100, maxPct: 100, fixedValue: 0, roll: true, character: "Attacker" }],
        },
        { ...attack("melvorF:Cleave", 50), stunChance: 100, stunTurns: 1 },
      ];
      // floor((215 + 180) × 1.3 × 0.8 × 0.95) = 390. Using the mean roll of 130 gives only 306.
      expect(fight()).toMatchObject({ enemyMaxHitAfterDr: 390, autoEatThresholdHp: 350, isIdleSafe: false });
      snapshot.combat.autoEatThresholdPct = 39;
      expect(fight()).toMatchObject({ autoEatThresholdHp: 390, eligibility: "unresolved" });
      expect(fight().safetyReason).toContain("Attack damage or effects");
      snapshot.combat.autoEatThresholdPct = 35;
      monster.specialAttacks[1]!.id = "plain";
      expect(fight()).toMatchObject({ enemyMaxHitAfterDr: 279, eligibility: "unresolved" });
    });

    it("includes the conditional Savage Spike bonus but not two separately timed strikes in one hit", () => {
      const { monster, attack, fight } = setup();
      const fixed = (id: string, chance: number, fixedValue: number) => ({
        ...attack(id, chance),
        damageEntries: [{ kind: "Fixed", fixedValue, minPct: 0, maxPct: fixedValue, roll: false, character: "Attacker" }],
      });
      monster.specialAttacks = [
        { ...fixed("melvorF:CrushingClaws", 40, 85), attackCount: 2, attackIntervalMs: 300 },
        fixed("melvorF:Cleave", 40, 70),
        fixed("melvorF:SavageSpike", 20, 100),
      ];
      expect(fight().enemyMaxHitAfterDr).toBe(1180);
      monster.specialAttacks[1]!.id = "plain";
      expect(fight().enemyMaxHitAfterDr).toBe(1000);
    });
  });

  it("models stuns, slows, monster self-buffs and their debuffs on you", () => {
    const snap = makeCombatSnapshot();
    const mods = emptySimModifiers();
    // Aeris's own specials are replaced below, so its captured summary of them must go too.
    const monster = {
      ...snap.monsters["melvorF:Aeris"]!,
      maxHitpoints: 100_000,
      specialAttacks: undefined,
      specialSummary: undefined,
    };
    const base = buildVirtualCombatLoadout({ snapshot: snap, style: "melee", mods, progressionMode: "owned" });
    const weapon = base.slots["melvorD:Weapon"]!;
    // Each special is a normal-damage attack, so only its status effect differs between fights.
    const spec = (id: string, chance = 50) => ({
      id,
      chance,
      attackCount: 1,
      attackIntervalMs: 0,
      cantMiss: true,
      lifestealPct: 0,
      isDragonbreath: false,
      stunChance: 0,
      stunTurns: 0,
      healPct: 0,
      damageEntries: [{ kind: "MaxHit", minPct: 100, maxPct: 100, fixedValue: 0, roll: true, character: "Attacker" }],
    });
    const fight = (yourAttack?: string, monsterAttack?: string, id = monster.id) =>
      evaluateDetailedMonsterFight({
        snapshot: snap,
        monster: { ...monster, id, specialAttacks: monsterAttack ? [spec(monsterAttack)] : undefined },
        loadout: {
          ...base,
          slots: { ...base.slots, "melvorD:Weapon": { ...weapon, specialAttacks: yourAttack ? [spec(yourAttack)] : undefined } },
          lifestealPct: 0,
        },
        mods,
      });

    // Both sides fight with a plain 50% special, so only the added effect differs.
    const plain = fight("melvorD:Plain");
    // Stun and Slow both keep the monster from attacking as often, so each costs you less food.
    expect(fight("melvorF:IcePrison").foodHpPerHour).toBeLessThan(plain.foodHpPerHour);
    expect(fight("melvorF:FrozenWind").foodHpPerHour).toBeLessThan(plain.foodHpPerHour);
    // A stunned monster cannot evade, so more of your attacks land.
    expect(fight("melvorF:IcePrison").secondsPerKill).toBeLessThan(fight("melvorF:FrozenWind").secondsPerKill);
    // The shipped catalog can lack scoped passives, but these base-game immunities still apply.
    expect(fight("melvorF:IcePrison", undefined, "melvorF:Bane").secondsPerKill).toBe(
      fight("melvorD:Plain", undefined, "melvorF:Bane").secondsPerKill
    );
    expect(fight("melvorF:FrozenWind", undefined, "melvorF:SpikedRedClaw").foodHpPerHour).toBe(
      fight("melvorD:Plain", undefined, "melvorF:SpikedRedClaw").foodHpPerHour
    );
    // Monster self-buffs: Stone Wall adds damage reduction, Burrow adds evasion, so each slows the kill.
    expect(fight(undefined, "melvorF:StoneWall").secondsPerKill).toBeGreaterThan(fight(undefined, "melvorD:Plain").secondsPerKill);
    expect(fight(undefined, "melvorF:Burrow").secondsPerKill).toBeGreaterThan(fight(undefined, "melvorD:Plain").secondsPerKill);
    // Fragile Mind lowers your accuracy, evasion and damage reduction, so it costs more food.
    expect(fight(undefined, "melvorF:FragileMind").foodHpPerHour).toBeGreaterThan(
      fight(undefined, "melvorD:Plain").foodHpPerHour
    );
    // Hunter Expertise makes the monster faster and more accurate; Crushing Claws lowers your defence.
    expect(fight(undefined, "melvorF:HunterExpertise").foodHpPerHour).toBeGreaterThan(plain.foodHpPerHour);
    expect(fight(undefined, "melvorF:CrushingClaws").foodHpPerHour).toBeGreaterThan(plain.foodHpPerHour);
    // A slow on you costs food without changing the monster.
    expect(fight(undefined, "melvorF:CrushingClaws").secondsPerKill).toBeGreaterThan(plain.secondsPerKill);
  });

  describe("timed monster and elemental effects", () => {
    function fixture(style: "melee" | "magic") {
      const special = (id: string, chance: number, attackCount = 1): SpecialAttackSpec => ({
        id,
        chance,
        attackCount,
        attackIntervalMs: 1_000,
        cantMiss: false,
        lifestealPct: 0,
        isDragonbreath: false,
        stunChance: 0,
        stunTurns: 0,
        healPct: 0,
        damageEntries: [],
      });
      const snapshot = makeCombatSnapshot();
      const mods = emptySimModifiers();
      const monster = {
        ...snapshot.monsters["melvorF:Aeris"]!,
        maxHitpoints: 2_000,
        attackType: style,
        accuracy: 100,
        maxHit: 40,
        evasionMelee: 100,
        evasionMagic: 100,
        damageReductionPct: 0,
        specialSummary: undefined,
      };
      const loadout = {
        ...buildVirtualCombatLoadout({ snapshot, style, mods, progressionMode: "owned" }),
        slots: {},
        spell: undefined,
        accuracy: 100,
        attackSpeedMs: 2_000,
        minHit: 1,
        maxHit: 1_000,
        specialDamageMultiplier: 1,
        diamondLuckActive: false,
        lifestealPct: 0,
        summonDps: 0,
      };
      return { snapshot, monster, loadout, mods, special };
    }

    it.each([
      ["IntotheMist", 10, 10],
      ["MistWalk", 20, 18],
    ] as const)("models %s prehit regen, including when its attack cannot land", (id, healPct, durationSec) => {
      const { snapshot, monster, loadout, mods, special } = fixture("melee");
      // A guaranteed player hit isolates healing from Mist Walk's existing evasion buff.
      const attack = { ...special("melvorD:Plain", 100), cantMiss: true };
      const slots = { "melvorD:Weapon": makeGear("melvorD:Plain", "melvorD:Weapon", { specialAttacks: [attack] }) };
      const fight = (chance: number) =>
        evaluateDetailedMonsterFight({
          snapshot,
          monster: { ...monster, accuracy: 0, specialAttacks: [special(`melvorF:${id}`, chance)] },
          loadout: { ...loadout, slots },
          mods,
        });
      const control = fight(0);
      const healing = fight(40);
      // Mist Walk attempts a regular attack during its five-turn buff instead of restarting it.
      const regenChance = id === "MistWalk" ? 0.4 / (1 + 5 * 0.4) : 0.4;
      const uptime = durationSec / (durationSec + 3 / regenChance);
      expect(control.playerDps).toBeCloseTo(control.effectiveAvgDamagePerHit / 2, 8);
      expect(healing.effectiveAvgDamagePerHit).toBeCloseTo(control.effectiveAvgDamagePerHit, 8);
      expect(control.playerDps - healing.playerDps).toBeCloseTo((2_000 * healPct / 100 / durationSec) * uptime, 8);
    });

    it("charges Cyclone reflect to food only while the monster channels", () => {
      const { snapshot, monster, loadout, mods, special } = fixture("melee");
      const numberMultiplier = 20;
      snapshot.numberMultiplier = numberMultiplier;
      snapshot.combat.autoEatThresholdPct = 1;
      snapshot.combat.passiveModifiers = { ...emptyPassive(), reflectDamagePct: 50 };
      const fight = (id: string, attackCount: number, attackSpeedMs = loadout.attackSpeedMs) =>
        evaluateDetailedMonsterFight({
          snapshot,
          monster: { ...monster, accuracy: 0, maxHit: 0, specialAttacks: [special(id, 40, attackCount)] },
          loadout: { ...loadout, attackSpeedMs },
          mods,
        });
      const incomingDps = (result: DetailedMonsterFightResult): number => {
        const activeSec = monster.maxHitpoints / result.playerDps;
        // Regeneration covers part of the reflected damage before food is consumed.
        const foodPerKill = result.foodHpPerHour * result.secondsPerKill / 3_600;
        return (foodPerKill + result.coinEvents.regenHealing * numberMultiplier) / activeSec;
      };
      const control = fight("melvorF:Plain", 5);
      const noChannel = fight("melvorF:Cyclone", 1);
      const cyclone = fight("melvorF:Cyclone", 5);
      const channelSec = 4;
      const uptime = (0.4 * channelSec) / (3 + 0.4 * channelSec);
      expect(control.foodHpPerHour).toBe(0);
      expect(noChannel.foodHpPerHour).toBe(0);
      expect(noChannel.hitChance).toBe(control.hitChance);
      expect(cyclone.hitChance).toBeLessThan(control.hitChance);
      expect(cyclone.foodHpPerHour).toBeGreaterThan(0);
      expect(incomingDps(cyclone)).toBeCloseTo(30 * 20 * (cyclone.hitChance / 2) * uptime, 8);
      const fast = fight("melvorF:Cyclone", 5, 500);
      expect(incomingDps(fast)).toBeCloseTo(30 * 20 * 0.5 * uptime, 8);
      // Enemy reflect must not become damage reflected back by the player's 50% reflect passive.
      expect(cyclone.playerDps).toBeCloseTo(cyclone.effectiveAvgDamagePerHit / 2, 8);
      // The reflect proc exceeds this threshold, but reflect cannot be a killing blow.
      expect(cyclone.autoEatThresholdHp).toBeLessThan(30 * numberMultiplier);
      expect(cyclone.enemyMaxHitAfterDr).toBe(control.enemyMaxHitAfterDr);
      expect(cyclone.isIdleSafe).toBe(true);
    });

    it.each([
      { channelSec: 8, meanStacks: 1 },
      { channelSec: 60, meanStacks: (5 * 40 + 10 * 20) / 60 },
    ])("averages Into the Mist resistance over a $channelSec-second channel", ({ channelSec, meanStacks }) => {
      const { snapshot, monster, loadout, mods, special } = fixture("melee");
      const fight = (attackCount: number) =>
        evaluateDetailedMonsterFight({
          snapshot,
          monster: { ...monster, specialAttacks: [special("melvorF:IntotheMist", 40, attackCount)] },
          loadout,
          mods,
        });
      const control = fight(1);
      const channel = fight(1 + channelSec);
      // One landed hit per four seconds: the 8s channel ends at two stacks; the 60s channel
      // reaches 10 stacks after 40s and stays there. The hit damage measure excludes regen.
      expect(control.hitChance).toBeCloseTo(0.5);
      const uptime = (0.4 * channelSec) / (3 + 0.4 * channelSec);
      expect(channel.effectiveAvgDamagePerHit / control.effectiveAvgDamagePerHit).toBeCloseTo(
        1 - (10 * meanStacks / 100) * uptime,
        8
      );
    });

    it.each([
      { id: "melvorF:Burning_Madness_Ring", slot: "melvorD:Ring", chancePct: 20 / 3, netDr: 25 },
      { id: "melvorF:Shield_Of_Magic_Power", slot: "melvorD:Shield", chancePct: 10 / 3, netDr: 20 },
    ])("models Burn and Frostburn from $id on landed Magic hits", ({ id, slot, chancePct, netDr }) => {
      const { snapshot, monster, loadout, mods } = fixture("magic");
      const elemental = makeGear(id, slot);
      const baseHitChance = computeHitChance(loadout.accuracy, monster.evasionMagic);
      const compare = (maxHitpoints: number, monsterId = monster.id) => {
        const affected = evaluateDetailedMonsterFight({
          snapshot,
          monster: { ...monster, id: monsterId, maxHitpoints, damageReductionPct: 25 },
          loadout: { ...loadout, slots: { [slot]: elemental } },
          mods,
        });
        // Elemental Freeze lasts one turn; the fixture's 2s player and 3s monster turns give this load.
        const freezeLoad = 3 * baseHitChance * (chancePct / 100) / 2;
        const stunUptime = freezeLoad / (1 + freezeLoad);
        expect(affected.hitChance).toBeCloseTo(stunUptime + (1 - stunUptime) * baseHitChance, 8);
        const procWaitSec = 1 / ((chancePct / 100) * affected.hitChance / 2);
        const frostSec = 2 * 3;
        const frostUptime = frostSec / (frostSec + procWaitSec);
        // Ten rounded ticks; a 2.5s Burn blocks only one attempt at a 2s attack interval.
        const numberMultiplier = snapshot.numberMultiplier ?? 10;
        const burnTick = Math.floor(
          Math.min(1_000 * numberMultiplier, maxHitpoints * 0.5 * 0.15) * (1 - netDr / 100) / 10
        );
        const burnDps = 10 * burnTick / (2 + procWaitSec);
        const frostTick = Math.floor(
          Math.min(200 * numberMultiplier, maxHitpoints * 0.5 * 0.03) * (1 - netDr / 100)
        );
        const frostDps = (2 * frostTick) / (frostSec + procWaitSec);
        const directDps = affected.effectiveAvgDamagePerHit / 2;
        expect(affected.playerDps - directDps).toBeCloseTo(burnDps + frostDps, 8);
        // Enemy hits times player DPS cancels fight length; only Freeze and Frostburn's slow remain.
        const monsterHitChance = computeHitChance(monster.accuracy, affected.loadout.evasionMagic);
        expect(affected.coinEvents.enemyHits * affected.playerDps).toBeCloseTo(
          (maxHitpoints * (1 - stunUptime) * monsterHitChance) / (3 * (1 + 0.1 * frostUptime)),
          8
        );
        return { statusDps: affected.playerDps - directDps, burnDps, frostDps };
      };

      const uncapped = compare(10_000);
      // Spiked Armour ignores the Slow effect group, not Frostburn's direct interval modifier.
      compare(10_000, "melvorF:SpikedRedClaw");
      const capped = compare(200_000);
      const higherHp = compare(300_000);
      // Frostburn is capped at both higher HP values, so only Burn can explain this DPS difference.
      expect(higherHp.statusDps - capped.statusDps).toBeCloseTo(higherHp.burnDps - capped.burnDps, 8);
      expect(capped.statusDps - capped.burnDps).toBeCloseTo(capped.frostDps, 8);
      expect(uncapped.statusDps - uncapped.burnDps).toBeCloseTo(uncapped.frostDps, 8);
    });

    it("checks a full nominal-HP Frostburn tick against the Auto Eat threshold", () => {
      const { snapshot, monster, loadout, mods, special } = fixture("melee");
      snapshot.combat.maxHitpoints = 100_000;
      const frost = { ...special("melvorF:ElementalImpactFrostburn", 100), cantMiss: true };
      const fight = () =>
        evaluateDetailedMonsterFight({
          snapshot,
          monster: { ...monster, maxHit: 40, specialAttacks: [frost] },
          loadout: {
            ...loadout,
            flatMaxHitpoints: 0,
            maxHitpointsPct: 0,
            damageReductionPct: 0,
            protectFromStyle: undefined,
          },
          mods,
        });
      snapshot.combat.autoEatThresholdPct = 1;
      const unsafe = fight();
      expect(unsafe.enemyMaxHitAfterDr).toBe(2_000);
      expect(unsafe.isIdleSafe).toBe(false);
      snapshot.combat.autoEatThresholdPct = 2;
      expect(fight().eligibility).toBe("unresolved");
      expect(fight().safetyReason).toContain("Auto Eat ordering");
      snapshot.combat.autoEatThresholdPct = 5;
      expect(fight().isIdleSafe).toBe(true);
    });

    it("slows the player from CursedFrostShards' landed rate and Frostburn ignore", () => {
      const { snapshot, monster, loadout, mods, special } = fixture("melee");
      const frost = { ...special("melvorF:CursedFrostShards", 100, 7), attackIntervalMs: 200 };
      const plainSpecial = { ...special("melvorD:Plain", 100, 7), attackIntervalMs: 200 };
      const gloves = makeGear("melvorF:Burning_Madness_Gloves", "melvorD:Gloves");
      const fight = (attack: SpecialAttackSpec, slots: Record<string, CombatEquipmentItemSnapshot> = {}) =>
        evaluateDetailedMonsterFight({
          snapshot,
          monster: { ...monster, attackIntervalMs: 3_000, accuracy: 100, specialAttacks: [attack] },
          loadout: {
            ...loadout,
            slots,
            attackSpeedMs: 2_000,
            accuracy: 100,
            evasionMelee: 100,
            damageReductionPct: 0,
            flatMaxHitpoints: 0,
            maxHitpointsPct: 0,
            protectFromStyle: undefined,
          },
          mods,
        });
      const plain = fight(plainSpecial);
      const frostburn = fight(frost);
      const frostburnWithGloves = fight(frost, { "melvorD:Gloves": gloves });
      const dpsRatio = (perHit: number) => {
        const accepted = 1 - (1 - perHit) ** 7;
        const uptime = 4 / (4 + 4.2 / accepted);
        return 1 + 0.1 * uptime;
      };
      // Seven 200 ms strikes fit within the two 2 s player turns.
      expect(plain.playerDps / frostburn.playerDps).toBeCloseTo(dpsRatio(0.5), 8);
      expect(plain.playerDps / frostburnWithGloves.playerDps).toBeCloseTo(dpsRatio(0.5 * 0.9), 8);
    });

    it("does not apply outgoing Frostburn to a monster that ignores it", () => {
      const { snapshot, monster, loadout, mods } = fixture("magic");
      const chancePct = 20 / 3;
      const ring = makeGear("melvorF:Burning_Madness_Ring", "melvorD:Ring");
      const fight = (monsterId: string, slots: Record<string, CombatEquipmentItemSnapshot>) =>
        evaluateDetailedMonsterFight({
          snapshot,
          monster: { ...monster, id: monsterId },
          loadout: { ...loadout, slots },
          mods,
        });
      const affected = fight("melvorF:CursedLich", { "melvorD:Ring": ring });
      const baseHitChance = computeHitChance(loadout.accuracy, monster.evasionMagic);
      const freezeLoad = 3 * baseHitChance * (chancePct / 100) / 2;
      const stunUptime = freezeLoad / (1 + freezeLoad);
      // Cursed Robes ignore Burn and Frostburn; only the one-turn Freeze third remains.
      expect(affected.hitChance).toBeCloseTo(stunUptime + (1 - stunUptime) * baseHitChance, 8);
      expect(affected.playerDps).toBeCloseTo(affected.effectiveAvgDamagePerHit / 2, 8);
      const monsterHitChance = computeHitChance(monster.accuracy, affected.loadout.evasionMagic);
      expect(affected.coinEvents.enemyHits * affected.playerDps).toBeCloseTo(
        (monster.maxHitpoints * (1 - stunUptime) * monsterHitChance) / 3,
        8
      );
      // Purity blocks the Freeze and Frostburn thirds as well.
      const plain = fight("melvorF:Ahrenia", {});
      const purityRing = fight("melvorF:Ahrenia", { "melvorD:Ring": ring });
      expect(purityRing.secondsPerKill).toBeCloseTo(plain.secondsPerKill, 8);
      expect(purityRing.playerDps).toBeCloseTo(plain.playerDps, 8);
      expect(purityRing.foodHpPerHour).toBeCloseTo(plain.foodHpPerHour, 8);
    });

    it("does not apply the elemental table when wearing the ring with a non-Magic loadout", () => {
      const { snapshot, monster, loadout, mods } = fixture("melee");
      const fight = (id: string) =>
        evaluateDetailedMonsterFight({
          snapshot,
          monster,
          loadout: { ...loadout, slots: { "melvorD:Ring": makeGear(id, "melvorD:Ring") } },
          mods,
        });
      const plain = fight("melvorD:Plain");
      const ring = fight("melvorF:Burning_Madness_Ring");
      expect(ring.secondsPerKill).toBe(plain.secondsPerKill);
      expect(ring.foodHpPerHour).toBe(plain.foodHpPerHour);
    });
  });

  it("increases hit chance when Impairing Shot lowers the target's ranged evasion", () => {
    const snapshot = makeCombatSnapshot();
    const mods = emptySimModifiers();
    const base = buildVirtualCombatLoadout({ snapshot, style: "ranged", mods, progressionMode: "owned" });
    const monster = {
      ...snapshot.monsters["melvorF:Aeris"]!, evasionRanged: 20_000, attackIntervalMs: 3000,
      specialAttacks: undefined, specialSummary: undefined,
    };
    const fight = (id: string) => evaluateDetailedMonsterFight({
      snapshot, monster, mods,
      loadout: {
        ...base, accuracy: 20_000, attackSpeedMs: 2000, diamondLuckActive: false,
        slots: { "melvorD:Weapon": makeGear("test:Crossbow", "melvorD:Weapon", {
          specialAttacks: [coinSpecial({ id, attackCount: 1, cantMiss: false })],
        }) },
      },
    });
    const control = fight("test:OrdinaryShot");
    const shot = fight("melvorF:ImpairingShot");
    expect(control.hitChance).toBeCloseTo(0.5);
    expect(shot.hitChance).toBeGreaterThan(control.hitChance);
    const attacksPerSecond = (result: DetailedMonsterFightResult) =>
      result.coinEvents.enemyHits * result.playerDps / monster.maxHitpoints;
    expect(attacksPerSecond(shot)).toBeLessThan(attacksPerSecond(control));
  });

  it("applies Sleep's damage bonus to the next fixed-damage special", () => {
    const snapshot = makeCombatSnapshot();
    const mods = emptySimModifiers();
    const base = buildVirtualCombatLoadout({ snapshot, style: "melee", mods, progressionMode: "owned" });
    const monster = {
      ...snapshot.monsters["melvorF:Aeris"]!, attackType: "melee" as const, attackIntervalMs: 3000,
      damageReductionPct: 0, specialAttacks: undefined, specialSummary: undefined,
    };
    const fight = (id: string) => evaluateDetailedMonsterFight({
      snapshot, monster, mods,
      loadout: { ...base, attackSpeedMs: 2000, slots: {
        "melvorD:Weapon": makeGear("test:Sceptre", "melvorD:Weapon", { specialAttacks: [coinSpecial({
          id, attackCount: 1,
          damageEntries: [{ kind: "Fixed", fixedValue: 20, minPct: 0, maxPct: 20, roll: false, character: "Attacker" }],
        })] }),
      } },
    });
    const plain = fight("test:OrdinaryHit");
    const sleep = fight("melvorF:DrowsySpores");
    // A guaranteed proc every two seconds with a one-turn (three-second) duration.
    expect(sleep.effectiveAvgDamagePerHit / plain.effectiveAvgDamagePerHit).toBeCloseTo(1 + 0.2 * 3 / 5);
  });

  it("applies gear that lowers the monster's evasion and damage reduction", () => {
    const snap = makeCombatSnapshot();
    const mods = emptySimModifiers();
    const base = buildVirtualCombatLoadout({ snapshot: snap, style: "melee", mods, progressionMode: "owned" });
    // Evasion near your accuracy and high damage reduction, so both gear effects move the fight length.
    const monster = {
      ...snap.monsters["melvorF:Aeris"]!,
      maxHitpoints: 100_000,
      evasionMelee: Math.round(base.accuracy),
      damageReductionPct: 50,
      specialAttacks: undefined,
      specialSummary: undefined,
    };
    const item = { ...base.slots["melvorD:Weapon"]!, specialAttacks: undefined };
    const fight = (id: string) =>
      evaluateDetailedMonsterFight({
        snapshot: snap,
        monster,
        loadout: { ...base, slots: { ...base.slots, "melvorD:Consumable": { ...item, id } }, lifestealPct: 0 },
        mods,
      });
    const plain = fight("melvorD:Plain");
    // A hinder scroll lowers the monster's evasion against the style, so your attacks land more often.
    const scroll = fight("melvorF:Melee_Hinder_Scroll");
    expect(scroll.hitChance).toBeCloseTo(computeHitChance(base.accuracy, monster.evasionMelee * 0.9));
    expect(fight("melvorF:Ranged_Hinder_Scroll").hitChance).toBe(plain.hitChance);
    expect(scroll.secondsPerKill).toBeLessThan(plain.secondsPerKill);
    // The Melee Power shield lowers the monster's damage reduction, so your hits do more.
    expect(fight("melvorF:Shield_Of_Melee_Power").secondsPerKill).toBeLessThan(plain.secondsPerKill * 0.95);
  });

  it("updates effects when the same preset changes task, consumable or potion charges", () => {
    const snapshot = makeCombatSnapshot();
    const mods = emptySimModifiers();
    const loadout = buildVirtualCombatLoadout({ snapshot, style: "melee", mods });
    const slot = "melvorD:Consumable";
    loadout.slots = { [slot]: makeGear("melvorF:Slayer_Binding_Scroll", slot) };
    loadout.protectFromStyle = undefined;
    loadout.lifestealPct = 0;
    loadout.potionChargesPerHour = 0;
    const monster = {
      ...snapshot.monsters["melvorF:Aeris"]!, attackType: "melee" as const,
      accuracy: loadout.evasionMelee, evasionMelee: loadout.accuracy, maxHitpoints: 100_000,
      specialAttacks: undefined, specialSummary: undefined,
    };
    const fight = (onSlayerTask = false) =>
      evaluateDetailedMonsterFight({ snapshot, monster, loadout, mods, onSlayerTask });
    const plain = fight();
    expect(fight(true).foodHpPerHour).toBeLessThan(plain.foodHpPerHour);
    loadout.slots[slot] = makeGear("melvorF:Melee_Hinder_Scroll", slot);
    const hindered = fight(true);
    expect(hindered.hitChance).toBeGreaterThan(plain.hitChance);
    const potion = { itemId: "melvorF:Lethal_Toxins_Potion_IV", charges: 1 };
    snapshot.activePotions = { "melvorD:Combat": potion };
    expect(fight(true).playerDps).toBeGreaterThan(hindered.playerDps);
    potion.charges = 0;
    expect(fight(true).playerDps).toBe(hindered.playerDps);
  });

  it("treats Frostburn as damage over time, not a stun", () => {
    const snap = makeCombatSnapshot();
    const monster = snap.monsters["melvorF:Aeris"]!;
    const live = { ...monster, maxHitpoints: 100_000, specialAttacks: undefined, specialSummary: undefined } as typeof monster;
    const spec = {
      id: "melvorD:Frostburn",
      chance: 100,
      attackCount: 1,
      attackIntervalMs: 0,
      cantMiss: true,
      lifestealPct: 0,
      isDragonbreath: false,
      stunChance: 0,
      stunTurns: 0,
      healPct: 0,
      damageEntries: [],
    };
    const mods = emptySimModifiers();
    const base = buildVirtualCombatLoadout({ snapshot: snap, style: "melee", mods, progressionMode: "owned" });
    const fight = (attackId: string) =>
      evaluateDetailedMonsterFight({
        snapshot: snap,
        monster: { ...live, specialAttacks: [{ ...spec, id: attackId }] },
        loadout: { ...base, lifestealPct: 0 },
        mods,
      });
    expect(fight("melvorD:Frostburn").foodHpPerHour).toBeGreaterThan(fight("melvorD:Plain").foodHpPerHour);
  });

  it("models burn and poison on both sides", () => {
    const snap = makeCombatSnapshot();
    const mods = emptySimModifiers();
    const monster = { ...snap.monsters["melvorF:Aeris"]!, maxHitpoints: 100_000, specialAttacks: undefined };
    const base = buildVirtualCombatLoadout({ snapshot: snap, style: "melee", mods, progressionMode: "owned" });
    const weapon = base.slots["melvorD:Weapon"]!;
    const fight = (ring?: string, enemyAttack?: string) => {
      const slots = { ...base.slots, ...(ring ? { "melvorD:Ring": { ...weapon, id: ring, specialAttacks: undefined } } : {}) };
      const spec = {
        id: enemyAttack ?? "melvorD:Plain",
        chance: 50,
        attackCount: 1,
        attackIntervalMs: 0,
        cantMiss: true,
        lifestealPct: 0,
        isDragonbreath: false,
        stunChance: 0,
        stunTurns: 0,
        healPct: 0,
        damageEntries: [],
      };
      return evaluateDetailedMonsterFight({
        snapshot: snap,
        monster: { ...monster, specialAttacks: [spec] },
        loadout: { ...base, slots, lifestealPct: 0 },
        mods,
      });
    };

    expect(fight("melvorF:Poison_Virulence_Ring").secondsPerKill).toBeLessThan(fight().secondsPerKill);
    expect(fight(undefined, "melvorD:Venom").foodHpPerHour).toBeGreaterThan(fight().foodHpPerHour);
    expect(fight(undefined, "melvorF:Fireball").foodHpPerHour).toBeGreaterThan(fight().foodHpPerHour);
    expect(fight("melvorF:Poison_Virulence_Gloves", "melvorD:Venom").foodHpPerHour).toBeLessThan(
      fight(undefined, "melvorD:Venom").foodHpPerHour
    );
  });

  it.each([
    ["melvorF:Fireball", "melvorF:Burning_Madness_Gloves", 14],
    ["melvorD:Venom", "melvorF:Poison_Virulence_Gloves", 24],
  ] as const)("checks the worst %s tick separately from its direct hit", (id, gloves, peak) => {
    const snapshot = makeCombatSnapshot();
    const mods = emptySimModifiers();
    const base = buildVirtualCombatLoadout({ snapshot, style: "melee", mods, progressionMode: "owned" });
    const loadout = {
      ...base, slots: { ...base.slots, "melvorD:Gloves": makeGear(gloves, "melvorD:Gloves") },
      flatMaxHitpoints: 0, maxHitpointsPct: 0, damageReductionPct: 0, protectFromStyle: undefined,
    };
    const special = coinSpecial({ id, chance: 1, attackCount: 1 });
    const monster: MonsterSnapshot = {
      ...snapshot.monsters["melvorF:Aeris"]!, minHit: 5, maxHit: 5, attackType: "melee",
      specialSummary: undefined, specialAttacks: [special],
    };
    const fight = () => evaluateDetailedMonsterFight({ snapshot, monster, loadout, mods });
    snapshot.combat.autoEatThresholdPct = (peak - 1) / 9.9;
    expect(fight().enemyMaxHitAfterDr).toBe(peak);
    expect(fight().isIdleSafe).toBe(false);
    snapshot.combat.autoEatThresholdPct = (peak + 0.5) / 9.9;
    expect(fight().eligibility).toBe("unresolved");
    expect(fight().safetyReason).toContain("Auto Eat ordering");
    snapshot.combat.autoEatThresholdPct = (2 * peak + 1) / 9.9;
    expect(fight().isIdleSafe).toBe(true);
    special.chance = 0;
    expect(fight().enemyMaxHitAfterDr).toBe(5);
  });

  it("caps Poison's total damage before resistance and floors the four ticks separately", () => {
    const snapshot = makeCombatSnapshot();
    snapshot.numberMultiplier = 10;
    snapshot.combat.maxHitpoints = 200_000;
    const mods = emptySimModifiers();
    const base = buildVirtualCombatLoadout({ snapshot, style: "melee", mods, progressionMode: "owned" });
    const loadout = { ...base, flatMaxHitpoints: 0, maxHitpointsPct: 0, damageReductionPct: 9 };
    const monster: MonsterSnapshot = {
      ...snapshot.monsters["melvorF:Aeris"]!, minHit: 5, maxHit: 5, attackType: "melee",
      specialAttacks: [coinSpecial({ id: "melvorD:Venom", attackCount: 1 })],
    };
    expect(evaluateDetailedMonsterFight({ snapshot, monster, loadout, mods }).enemyMaxHitAfterDr).toBe(2275);
  });

  it("applies the equipped Dragon's Burn on missed player attacks without summon damage", () => {
    const snapshot = makeCombatSnapshot();
    const mods = emptySimModifiers();
    const base = buildVirtualCombatLoadout({ snapshot, style: "melee", mods, progressionMode: "owned" });
    const loadout = { ...base, accuracy: 0, slots: {}, summonDps: 0 };
    const monster: MonsterSnapshot = {
      ...snapshot.monsters["melvorF:Aeris"]!, evasionMelee: 1000, maxHitpoints: 30_000,
    };
    const fight = () => evaluateDetailedMonsterFight({ snapshot, monster, loadout, mods });
    const plain = fight();
    snapshot.combat.dragonBurnChancePct = 10;
    expect(fight().playerDps).toBeGreaterThan(plain.playerDps);
    expect(fight().hitChance).toBe(0);
  });

  it("does not give Incinerate unavoidable strikes below its accuracy requirement", () => {
    const snapshot = makeCombatSnapshot();
    const mods = emptySimModifiers();
    const loadout = buildVirtualCombatLoadout({ snapshot, style: "magic", mods, progressionMode: "owned" });
    const monster: MonsterSnapshot = {
      ...snapshot.monsters["melvorF:Aeris"]!, evasionMagic: 40_000, maxHitpoints: 100_000,
    };
    const incinerate = {
      id: "melvorF:Incinerate", name: "Incinerate", level: 95, maxHit: 63, allowDamageModifiers: false,
      specialAttack: coinSpecial({ id: "melvorF:Incinerate", attackCount: 14, attackIntervalMs: 150 }),
      runesPerCast: [],
    };
    const fight = (accuracy: number) => evaluateDetailedMonsterFight({
      snapshot, mods, monster, loadout: { ...loadout, accuracy, spell: incinerate },
    });
    expect(fight(20_001).playerDps).toBeGreaterThan(fight(19_999).playerDps);
  });

  describe("poison application triggers", () => {
    function setup(style: "melee" | "ranged" | "magic" = "melee") {
      const snapshot = makeCombatSnapshot();
      const mods = emptySimModifiers();
      const loadout = buildVirtualCombatLoadout({ snapshot, style, mods, progressionMode: "owned" });
      const weapon = makeGear("plain", "melvorD:Weapon");
      const monster: MonsterSnapshot = {
        ...snapshot.monsters["melvorF:Aeris"]!, maxHitpoints: 100_000, attackType: "melee",
        specialSummary: undefined, specialAttacks: undefined,
      };
      const dps = (source?: "ring" | "potion" | "shield") => {
        const slots: Record<string, CombatEquipmentItemSnapshot> = { "melvorD:Weapon": weapon };
        if (source === "ring") slots["melvorD:Ring"] = makeGear("melvorF:Poison_Virulence_Ring", "melvorD:Ring");
        if (source === "shield") slots["melvorD:Shield"] = makeGear("melvorF:Scaled_Shield", "melvorD:Shield");
        const activePotions = source === "potion"
          ? { "melvorD:Combat": { itemId: "melvorF:Lethal_Toxins_Potion_IV", charges: 100 } }
          : undefined;
        return evaluateDetailedMonsterFight({
          snapshot: { ...snapshot, activePotions }, monster, loadout: { ...loadout, slots }, mods,
        }).playerDps;
      };
      return { loadout, weapon, monster, dps };
    }

    it.each(["melee", "ranged", "magic"] as const)("distinguishes Normal damage from Lethal Toxins eligibility for %s", (style) => {
      const { dps } = setup(style);
      const plain = dps();
      expect(dps("ring")).toBeGreaterThan(plain);
      if (style === "magic") expect(dps("potion")).toBe(plain);
      else expect(dps("potion")).toBeGreaterThan(plain);
    });

    it("does not stack saved Lethal Toxins with a different virtual combat potion", () => {
      const { loadout, dps } = setup();
      expect(dps("potion")).toBeGreaterThan(dps());
      loadout.potionChargesPerHour = 1000;
      expect(dps("potion")).toBe(dps());
    });

    it("does not credit Poison before the first tick can land", () => {
      const { loadout, monster, dps } = setup();
      monster.maxHitpoints = 100;
      monster.evasionMelee = 0;
      loadout.minHit = loadout.maxHit = 1000;
      expect(dps("ring")).toBe(dps());
    });

    it.each(["ring", "potion"] as const)("rolls %s poison on every landed strike of a special", (source) => {
      const { loadout, weapon, dps } = setup();
      loadout.accuracy = 0;
      // Match direct damage and turn length: one hit of 100 vs two hits of 50 in two seconds.
      const attack = (count: number) => {
        loadout.minHit = loadout.maxHit = 100 / count;
        loadout.attackSpeedMs = count === 1 ? 2000 : 1800;
        weapon.specialAttacks = [coinSpecial({ attackCount: count, attackIntervalMs: 200, cantMiss: true })];
        return dps(source) - dps();
      };
      const single = attack(1);
      expect(single).toBeGreaterThan(0);
      expect(attack(2)).toBeGreaterThan(single);
    });

    it("does not apply Poison to base-game monsters that ignore it", () => {
      const { dps, monster } = setup();
      expect(dps("ring")).toBeGreaterThan(dps());
      for (const id of ["melvorF:LegaranWurm", "melvorF:GiantMoth", "melvorF:NoxiousSerpent", "melvorF:VenomousSnake"]) {
        monster.id = id;
        expect(dps("ring")).toBe(dps());
      }
    });

    it("rolls Scaled Shield poison once per incoming turn, including unavoidable specials", () => {
      const { loadout, monster, dps } = setup();
      monster.accuracy = 0;
      loadout.evasionMelee = 1000;
      const plain = dps();
      expect(dps("shield")).toBe(plain);
      monster.specialAttacks = [coinSpecial({ attackCount: 1, cantMiss: true })];
      const single = dps("shield");
      expect(single).toBeGreaterThan(plain);
      // The second unavoidable strike adds 200 ms, so keep the whole turn at three seconds.
      monster.attackIntervalMs = 2800;
      monster.specialAttacks = [coinSpecial({ attackCount: 2, attackIntervalMs: 200, cantMiss: true })];
      expect(dps("shield")).toBeCloseTo(single);
    });
  });

  it("applies conditional gear only when its condition holds", () => {
    const snap = makeCombatSnapshot();
    const mods = emptySimModifiers();
    const monster = { ...snap.monsters["melvorF:Aeris"]!, attackType: "ranged" as const };
    const base = buildVirtualCombatLoadout({ snapshot: snap, style: "melee", mods, progressionMode: "owned" });
    const fight = (id: string, attackType: "ranged" | "magic") => {
      const amulet = { ...base.slots["melvorD:Weapon"]!, id };
      const loadout = { ...base, damageReductionPct: 20, slots: { ...base.slots, "melvorD:Amulet": amulet } };
      return evaluateDetailedMonsterFight({ snapshot: snap, monster: { ...monster, attackType }, loadout, mods });
    };
    const sapphire = "melvorF:Gold_Sapphire_Necklace";
    expect(fight(sapphire, "ranged").coinEvents.playerDrPct).toBeGreaterThan(fight("x", "ranged").coinEvents.playerDrPct);
    expect(fight(sapphire, "magic").coinEvents.playerDrPct).toBe(fight("x", "magic").coinEvents.playerDrPct);

    const weapon = base.slots["melvorD:Weapon"]!;
    const plain = snap.combatCatalog!.equipment[weapon.id]!;
    snap.combatCatalog!.equipment["melvorD:Ancient_Sword"] = { ...plain, id: "melvorD:Ancient_Sword", maxHitPct: 20 };
    snap.combatCatalog!.ownedEquipmentIds = ["melvorD:Ancient_Sword"];
    const sword = buildVirtualCombatLoadout({ snapshot: { ...snap }, style: "melee", mods, progressionMode: "owned" });
    snap.combatCatalog!.equipment["melvorD:Ancient_Sword"] = { ...plain, id: "melvorD:Plain_Sword", maxHitPct: 0 };
    const plainSword = buildVirtualCombatLoadout({ snapshot: { ...snap }, style: "melee", mods, progressionMode: "owned" });
    // The +20% is cancelled, so it hits exactly like the same sword without it.
    expect(sword.maxHit).toBe(plainSword.maxHit);
  });

  it.each(["owned", "milestone"] as const)("selects Elder Crown before %s filtering and pruning", (progressionMode) => {
    const snap = makeCombatSnapshot();
    const crown = makeGear("melvorF:Elder_Crown", "melvorD:Helmet");
    const helmet = makeGear("melvorD:Bronze_Helmet", "melvorD:Helmet", { meleeDefenceBonus: 1 });
    const fillers = Array.from({ length: 6 }, (_, n) =>
      makeGear(`test:Helmet_${n}`, "melvorD:Helmet", { meleeDefenceBonus: n + 2 })
    );
    snap.combatCatalog!.equipment = Object.fromEntries([crown, helmet, ...fillers].map((item) => [item.id, item]));
    snap.combatCatalog!.ownedEquipmentIds = progressionMode === "owned" ? [crown.id, helmet.id] : [helmet.id];
    const loadout = buildVirtualCombatLoadout({
      snapshot: snap, style: "melee", mods: emptySimModifiers(), progressionMode,
      levelOverrides: { "melvorD:Slayer": 1 },
    });
    expect(loadout.slots["melvorD:Helmet"]?.id).toBe(crown.id);
    expect(loadout.attackSpeedMs).toBe(3900);
    expect(loadout.lifestealPct).toBe(10);
    expect(crown.flatAttackIntervalMs).toBe(0);
    expect(crown.lifestealPct).toBe(0);
  });

  it("ranks Ancient Sword after cancelling its conditional damage bonus", () => {
    const snap = makeCombatSnapshot();
    const sword = makeGear("melvorD:Ancient_Sword", "melvorD:Weapon", {
      attackType: "melee", maxHitPct: 20, meleeStrengthBonus: 50,
    });
    const scimitar = makeGear("melvorD:Dragon_Scimitar", "melvorD:Weapon", {
      attackType: "melee", meleeStrengthBonus: 60,
    });
    snap.combatCatalog!.equipment = { [sword.id]: sword, [scimitar.id]: scimitar };
    snap.combatCatalog!.ownedEquipmentIds = [sword.id, scimitar.id];
    const loadout = buildVirtualCombatLoadout({ snapshot: snap, style: "melee", mods: emptySimModifiers() });
    expect(loadout.slots["melvorD:Weapon"]?.id).toBe(scimitar.id);
    expect(sword.maxHitPct).toBe(20);
  });

  it.each(["no", "weaker"])("retains owned milestone gear with %s unowned alternatives", (alternatives) => {
    const snapshot = makeCombatSnapshot();
    const catalog = snapshot.combatCatalog!;
    const dagger = catalog.equipment["melvorD:Rune_Dagger"]!;
    const platebody = catalog.equipment["melvorF:Aeris_God_Platebody"]!;
    const defender = makeGear("melvorF:Knights_Defender", "melvorD:Shield", { damageReductionPct: 8 });
    catalog.equipment = { [dagger.id]: dagger, [platebody.id]: platebody, [defender.id]: defender };
    catalog.ownedEquipmentIds = [dagger.id, platebody.id, defender.id];
    if (alternatives === "weaker") {
      catalog.equipment["test:Sword"] = makeGear("test:Sword", "melvorD:Weapon", {
        attackType: "melee",
        meleeStrengthBonus: 1,
      });
      catalog.equipment["test:Platebody"] = makeGear("test:Platebody", "melvorD:Platebody", { damageReductionPct: 1 });
      catalog.equipment["test:Shield"] = makeGear("test:Shield", "melvorD:Shield", { damageReductionPct: 1 });
    }

    const { slots } = buildVirtualCombatLoadout({
      snapshot,
      style: "melee",
      mods: emptySimModifiers(),
      progressionMode: "milestone",
    });
    expect(slots["melvorD:Weapon"]?.id).toBe(dagger.id);
    expect(slots["melvorD:Platebody"]?.id).toBe(platebody.id);
    expect(slots["melvorD:Shield"]).toMatchObject({ id: defender.id, flatAttackIntervalMs: -100 });
  });

  it("ranks Knight's Defender using melee-only effects without leaking them into other styles", () => {
    const snap = makeCombatSnapshot();
    const defender = makeGear("melvorF:Knights_Defender", "melvorD:Shield", { damageReductionPct: 5 });
    const shield = makeGear("test:Shield", "melvorD:Shield", { damageReductionPct: 3 });
    const meleeWeapon = makeGear("test:Melee", "melvorD:Weapon", { attackType: "melee" });
    const rangedWeapon = makeGear("test:Ranged", "melvorD:Weapon", { attackType: "ranged" });
    snap.combatCatalog!.equipment = Object.fromEntries(
      [defender, shield, meleeWeapon, rangedWeapon].map((item) => [item.id, item])
    );
    snap.combatCatalog!.ownedEquipmentIds = [defender.id, shield.id, meleeWeapon.id, rangedWeapon.id];
    const mods = emptySimModifiers();
    const melee = buildVirtualCombatLoadout({ snapshot: snap, style: "melee", mods });
    const ranged = buildVirtualCombatLoadout({ snapshot: snap, style: "ranged", mods });
    expect(melee.slots["melvorD:Shield"]?.id).toBe(shield.id);
    expect(ranged.slots["melvorD:Shield"]?.id).toBe(defender.id);

    const onlyDefender = { ...snap, combatCatalog: { ...snap.combatCatalog!, ownedEquipmentIds: [defender.id, meleeWeapon.id] } };
    const plain = { ...snap, combatCatalog: {
      ...snap.combatCatalog!, equipment: { [shield.id]: { ...defender, id: shield.id }, [meleeWeapon.id]: meleeWeapon },
      ownedEquipmentIds: [shield.id, meleeWeapon.id],
    } };
    const withDefender = buildVirtualCombatLoadout({ snapshot: onlyDefender, style: "melee", mods });
    const withoutBonus = buildVirtualCombatLoadout({ snapshot: plain, style: "melee", mods });
    expect(withDefender.attackSpeedMs).toBe(withoutBonus.attackSpeedMs - 100);
    expect(withDefender.evasionMelee - withoutBonus.evasionMelee).toBe((90 + 9) * 7);
    expect(withDefender.damageReductionPct).toBe(withoutBonus.damageReductionPct - 3);
    expect(defender.damageReductionPct).toBe(5);
  });

  it("selects Sand Treaders for their conditional interval and applies it once", () => {
    const snap = makeCombatSnapshot();
    const treaders = makeGear("melvorF:Sand_Treaders", "melvorD:Boots");
    const boots = makeGear("test:Boots", "melvorD:Boots", { meleeDefenceBonus: 1 });
    snap.combatCatalog!.equipment = { [treaders.id]: treaders, [boots.id]: boots };
    snap.combatCatalog!.ownedEquipmentIds = [treaders.id, boots.id];
    const loadout = buildVirtualCombatLoadout({ snapshot: snap, style: "melee", mods: emptySimModifiers() });
    expect(loadout.slots["melvorD:Boots"]?.id).toBe(treaders.id);
    expect(loadout.attackSpeedMs).toBe(3900);
    expect(treaders.flatAttackIntervalMs).toBe(0);
  });

  it.each([
    { active: 0, projected: 0, task: 20 },
    { active: 0, projected: 50, task: 20 },
    { active: 25, projected: 25, task: 0 },
  ])("floors each Slayer Coin effect separately with $active% live, $projected% projected and $task% task gain", ({ active, projected, task }) => {
    const snap = makeCombatSnapshot();
    const monster = snap.monsters["melvorF:DarkKnight"]!;
    monster.attackType = "melee";
    // Only the special heals, so ordinary hits must not dilute its payout.
    snap.combatCatalog!.equipment["melvorF:Cloudburst_Staff"]!.specialAttacks = [
      coinSpecial({ chance: 50, attackCount: 1, lifestealPct: 20 }),
    ];
    snap.combat.passiveModifiers = {
      ...emptyPassive(),
      slayerCoinGainPct: active,
      slayerTaskCurrencyPct: task,
      slayerCoinLifestealPct: 50,
      slayerCoinMagicTaskDamagePct: 40,
      slayerCoinPerTaskHitPerResistance: 1,
    };
    const mods = emptySimModifiers();
    mods.slayerCoinGainPct = projected;
    const fight = evaluateBestMonsterFight({
      snapshot: snap, monster, mods, progressionMode: "milestone", onSlayerTask: true, forcedStyle: "magic",
    });
    const { hits, damage, lifestealHits, lifestealHealing } = fight.coinEvents;
    expect(fight.style).toBe("magic");
    expect(lifestealHits).toBeGreaterThan(0);
    expect(lifestealHits).toBeLessThan(hits);

    const gain = 1 + (active + projected) / 100;
    const startingHp = monster.maxHitpoints / (snap.numberMultiplier ?? 10);
    const reward = Math.floor(startingHp * (1 + (active + projected + task) / 100));
    const healingCoins = lifestealHits * Math.floor((lifestealHealing / lifestealHits) * 0.5 * gain);
    const damageCoins = hits * Math.floor((damage / hits) * 0.4 * gain);
    const hitCoins = hits * Math.floor(monster.damageReductionPct * gain);
    expect(healingCoins).toBeGreaterThan(0);
    expect(damageCoins).toBeGreaterThan(0);
    expect(slayerCoinsPerFight(snap, mods, monster, fight, 10)).toBeCloseTo(reward + healingCoins + damageCoins + hitCoins);
  });

  it("does not pool sub-coin lifesteal payments across hits", () => {
    const snap = makeCombatSnapshot();
    const monster = snap.monsters["melvorF:DarkKnight"]!;
    monster.attackType = "melee";
    snap.combat.passiveModifiers = { ...emptyPassive(), lifestealPct: 2, slayerCoinLifestealPct: 50 };
    const mods = emptySimModifiers();
    const fight = evaluateBestMonsterFight({
      snapshot: snap, monster, mods, progressionMode: "milestone", onSlayerTask: true,
    });
    const { lifestealHits, lifestealHealing } = fight.coinEvents;
    expect(lifestealHits).toBeGreaterThan(1);
    expect(lifestealHealing * 0.5).toBeGreaterThanOrEqual(1);
    expect((lifestealHealing / lifestealHits) * 0.5).toBeLessThan(1);
    expect(slayerCoinsPerFight(snap, mods, monster, fight, 10)).toBeCloseTo(Math.floor(monster.maxHitpoints / (snap.numberMultiplier ?? 10)));
  });

  it("pays resistance-based Slayer Coins but no magic damage bonus on melee tasks", () => {
    const rate = (slayerCoinMagicTaskDamagePct: number, slayerCoinPerTaskHitPerResistance = 0) => {
      const snap = makeZeroUpkeepSlayerSnapshot();
      snap.monsters["melvorF:DarkKnight"]!.damageReductionPct = 10;
      snap.combatCatalog!.equipment = Object.fromEntries(
        Object.entries(snap.combatCatalog!.equipment).filter(([, gear]) => !gear.attackType || gear.attackType === "melee")
      );
      snap.combatCatalog!.spells = [];
      snap.combatCatalog!.slayerCategories = [
        { id: "melvorF:SlayerEasy", name: "Easy", levelReq: 1, currencyPercent: 10, monsterIds: ["melvorF:DarkKnight"] },
      ];
      snap.globalModifiers = { ...snap.globalModifiers, currencyGainPct: 0 };
      snap.combat.passiveModifiers = { ...emptyPassive(), slayerCoinMagicTaskDamagePct, slayerCoinPerTaskHitPerResistance };
      return estimateSlayerCoinsPerHour(snap, emptySimModifiers(), 99).slayerCoinsPerHour;
    };
    const base = rate(0);
    expect(rate(0, 1)).toBeGreaterThan(base);
    expect(rate(40)).toBe(base);
  });

  it.each([
    { scenario: "a healing target", hp: 4500, healPerTurnPct: 0.01 },
    { scenario: "a short fight with a summon", hp: 10, healPerTurnPct: 0 },
  ])("pays magic task bonuses on player damage but task rewards on starting HP against $scenario", ({ hp, healPerTurnPct }) => {
    const snap = makeCombatSnapshot();
    const monster = snap.monsters["melvorF:DarkKnight"]!;
    monster.attackType = "melee";
    monster.maxHitpoints = hp;
    monster.specialSummary = { ...snap.monsters["melvorF:Aeris"]!.specialSummary!, healPerTurnPct, playerSkipRatio: 0 };
    if (!healPerTurnPct) snap.skills["melvorD:Summoning"] = makeSkill("melvorD:Summoning", "Summoning", 90, 5_400_000);

    const rate = (slayerCoinMagicTaskDamagePct: number) => {
      snap.combat.passiveModifiers = { ...emptyPassive(), slayerTaskCurrencyPct: 25, slayerCoinMagicTaskDamagePct };
      const mods = emptySimModifiers();
      const fight = evaluateBestMonsterFight({
        snapshot: snap, monster, mods, progressionMode: "milestone", onSlayerTask: true, forcedStyle: "magic",
      });
      return { fight, count: 1, slayerCoinsPerHour: slayerCoinsPerFight(snap, mods, monster, fight, 10) };
    };
    const base = rate(0);
    const boosted = rate(40);
    const { fight, count } = boosted;
    const startingHp = hp / (snap.numberMultiplier ?? 10);
    const { damage, hits, summonDamage } = fight.coinEvents;
    expect(fight.style).toBe("magic");
    if (healPerTurnPct) {
      expect(damage).toBeGreaterThan(startingHp);
    } else {
      // The model prorates a partial attack cycle rather than charging a full overkill hit.
      expect(hits).toBeLessThan(1);
      expect(damage).toBeLessThan(startingHp);
      expect(damage + summonDamage).toBeCloseTo(startingHp);
    }
    expect(base.slayerCoinsPerHour / count).toBeCloseTo(Math.floor(startingHp * 1.25));
    expect((boosted.slayerCoinsPerHour - base.slayerCoinsPerHour) / count).toBeCloseTo(hits * Math.floor((damage / hits) * 0.4));
  });

  it("uses live Slayer Coin gain rather than GP gain for task rewards and combat payouts", () => {
    const snap = makeZeroUpkeepSlayerSnapshot();
    const rate = (slayerCoinGainPct: number, gpGainPct: number) => {
      snap.globalModifiers = { ...snap.globalModifiers, currencyGainPct: gpGainPct };
      snap.combat.passiveModifiers = { ...emptyPassive(), slayerCoinGainPct, slayerCoinPerTaskHitPerResistance: 1 };
      return estimateSlayerCoinsPerHour(snap, emptySimModifiers(), 99);
    };

    const base = rate(0, 0);
    expect(rate(0, 75).slayerCoinsPerHour).toBeCloseTo(base.slayerCoinsPerHour);
    const boosted = rate(30, 75);
    const { monster, fight, count } = boosted.fightsPerHour[0]!;
    const reward = Math.floor((monster.maxHitpoints / (snap.numberMultiplier ?? 10)) * 1.3);
    const hitCoins = fight.coinEvents.hits * Math.floor(monster.damageReductionPct * 1.3);
    expect(boosted.slayerCoinsPerHour / count).toBeCloseTo(reward + hitCoins);
  });

  it("picks best owned per-style loadouts even when active set wears skilling gear, and enforces 1H swap for Mirror Shield / Dragonfire Shield", () => {
    const snap = makeCombatSnapshot();
    const mods = emptySimModifiers();

    const melee = buildVirtualCombatLoadout({ snapshot: snap, style: "melee", mods, progressionMode: "owned" });
    expect(melee.slots["melvorD:Weapon"]?.id).toBe("melvorF:Ultima_Godsword");
    expect(melee.slots["melvorD:Shield"]).toBeUndefined();
    expect(melee.maxHit).toBeGreaterThan(400);

    // Enforcing Mirror Shield in Strange Cave swaps off 2H Ultima to 1H Sunset Rapier.
    const slayerForce = buildVirtualCombatLoadout({
      snapshot: snap,
      style: "melee",
      mods,
      progressionMode: "owned",
      requiredSlayerItemId: "melvorD:Mirror_Shield",
    });
    expect(slayerForce.slots["melvorD:Shield"]?.id).toBe("melvorD:Mirror_Shield");
    expect(slayerForce.slots["melvorD:Weapon"]?.id).toBe("melvorD:Sunset_Rapier");

    // Cloudburst Staff supplies Water Runes infinitely so only Blood Rune remains in runesPerCast.
    const magic = buildVirtualCombatLoadout({ snapshot: snap, style: "magic", mods, progressionMode: "owned" });
    expect(magic.slots["melvorD:Weapon"]?.id).toBe("melvorF:Cloudburst_Staff");
    expect(magic.runesPerCast.map((r) => r.itemId)).toEqual(["melvorD:Blood_Rune"]);
  });

  it("combines Knight's Defender and necklace resistance before clamping", () => {
    const snapshot = makeCombatSnapshot();
    const catalog = snapshot.combatCatalog!;
    const shield = makeGear("melvorF:Knights_Defender", "melvorD:Shield");
    const necklace = makeGear("melvorF:Gold_Sapphire_Necklace", "melvorD:Amulet");
    catalog.equipment[shield.id] = shield;
    catalog.equipment[necklace.id] = necklace;
    catalog.ownedEquipmentIds = ["melvorD:Rune_Dagger", shield.id, necklace.id];
    const monster = snapshot.monsters["melvorF:Aeris"]!;
    const mods = emptySimModifiers();
    const loadout = buildVirtualCombatLoadout({ snapshot, style: "melee", mods, progressionMode: "owned" });
    expect(loadout.slots["melvorD:Shield"]?.id).toBe(shield.id);
    expect(loadout.slots["melvorD:Amulet"]?.id).toBe(necklace.id);
    expect(evaluateDetailedMonsterFight({ snapshot, monster, loadout, mods }).coinEvents.playerDrPct).toBe(0);
  });

  it("uses fractional Magic resistance for a random enemy's worst hit despite the Sapphire necklace", () => {
    const snapshot = makeCombatSnapshot();
    const mods = emptySimModifiers();
    const base = buildVirtualCombatLoadout({ snapshot, style: "melee", mods, progressionMode: "owned" });
    const loadout = {
      ...base, damageReductionPct: 41, flatMaxHitpoints: 0, maxHitpointsPct: 0,
      slots: { ...base.slots, "melvorD:Amulet": makeGear("melvorF:Gold_Sapphire_Necklace", "melvorD:Amulet", {}) },
    };
    snapshot.combat.autoEatThresholdPct = 40;
    const monster = {
      ...snapshot.monsters["melvorF:Aeris"]!, attackType: "random" as const, maxHit: 600, specialSummary: undefined,
    };
    snapshot.combat.maxHitpoints = 1150;
    const fight = evaluateDetailedMonsterFight({ snapshot, monster, loadout, mods });
    // Magic leaves 41% × 0.75 = 30.75% DR. Only the final hit is floored.
    expect(fight.enemyMaxHitAfterDr).toBe(415);
    expect(fight.isIdleSafe).toBe(true); // Auto-eat at 460 HP.

    snapshot.combat.maxHitpoints = 1035;
    const lowerHp = evaluateDetailedMonsterFight({ snapshot, monster, loadout, mods });
    expect(lowerHp.isIdleSafe).toBe(false); // Auto-eat at 414 HP.
  });

  it("does not apply the player's reversed damage triangle to a Magic enemy attacking melee", () => {
    const snapshot = makeCombatSnapshot();
    const mods = emptySimModifiers();
    const base = buildVirtualCombatLoadout({ snapshot, style: "melee", mods, progressionMode: "owned" });
    const loadout = { ...base, damageReductionPct: 0 };
    const monster = { ...snapshot.monsters["melvorF:Aeris"]!, attackType: "magic" as const };
    const fight = evaluateDetailedMonsterFight({ snapshot, monster, loadout, mods });
    expect(fight.enemyMaxHitAfterDr).toBe(600);
  });

  it("evaluates enemy specials, Dragonbreath defense, and exact Melvor damage-to-XP ratios", () => {
    const snap = makeCombatSnapshot();
    const mods = emptySimModifiers();
    const aeris = snap.monsters["melvorF:Aeris"]!;
    const melee = buildVirtualCombatLoadout({ snapshot: snap, style: "melee", mods, progressionMode: "owned" });

    const fight = evaluateDetailedMonsterFight({
      snapshot: snap,
      monster: aeris,
      loadout: melee,
      mods,
    });
    expect(fight.secondsPerKill).toBeGreaterThan(15);
    expect(fight.enemyMaxHitAfterDr).toBeGreaterThan(300);
    // 10,000 HP = 1,000 normHp -> 4,000 melee XP & 1,330 HP XP.
    expect(Math.round(fight.xpPerKill.attack + fight.xpPerKill.strength + fight.xpPerKill.defence)).toBe(4000);
    expect(Math.round(fight.xpPerKill.hitpoints)).toBe(1330);
    expect(fight.xpPerKill.prayer).toBeGreaterThan(1000);

    // evaluateBestMonsterFight detects unsafe Dragonbreath (600 > 396 Auto-Eat) and swaps 2H Ultima to 1H + Dragonfire Shield.
    const dragon: MonsterSnapshot = {
      ...aeris,
      id: "melvorD:BlackDragon",
      attackType: "ranged",
      specialSummary: {
        expectedDamageMultiplier: 1.4,
        peakRawHit: 850,
        hasDragonbreath: true,
        healPerTurnPct: 0,
        playerSkipRatio: 0,
      },
    };
    const fDragon = evaluateBestMonsterFight({ snapshot: snap, monster: dragon, mods, progressionMode: "owned" });
    expect(fDragon.loadout.slots["melvorD:Shield"]?.id).toBe("melvorD:Dragonfire_Shield");
    expect(fDragon.loadout.slots["melvorD:Weapon"]?.id).toBe("melvorD:Sunset_Rapier");
    // A captured aggregate summary is not proof of Dragonbreath's full sequence.
    expect(fDragon.eligibility).toBe("unresolved");
    expect(fDragon.safetyReason).toContain("Attack summary");
  });

  it("does not borrow a Dragonfire Shield when no one-handed replacement is owned", () => {
    const snap = makeCombatSnapshot();
    const catalog = snap.combatCatalog!;
    catalog.ownedEquipmentIds = ["melvorF:Ultima_Godsword", "melvorD:Dragonfire_Shield"];
    const loadout = buildVirtualCombatLoadout({
      snapshot: snap, style: "melee", mods: emptySimModifiers(), progressionMode: "owned",
      preferDefense: true, preferDragonbreathShield: true,
    });
    expect(loadout.slots["melvorD:Weapon"]?.id).toBe("melvorF:Ultima_Godsword");
    expect(loadout.slots["melvorD:Shield"]).toBeUndefined();
  });

  it("credits all five Impending Darkness cycles but only the last Bane drops coins", () => {
    const snap = makeCombatSnapshot();
    const id = "melvorF:Impending_Darkness";
    const bane = "melvorF:Bane";
    const knight = "melvorF:DarkKnight";
    snap.monsters[bane] = { ...snap.monsters["melvorF:Aeris"]!, id: bane, name: "Bane" };
    snap.monsters[knight]!.slayerAreaId = "melvorF:Dark_Waters";
    snap.dungeons[id] = { id, name: "Impending Darkness", completions: 0, monsterIds: [bane], isGatekeeper: true };

    const credit = emptyCombatGrindCredit();
    const clear = evaluateDetailedDungeonClear({ snapshot: snap, dungeonId: id, mods: emptySimModifiers() });
    addDungeonClearKills(credit, clear, 1);
    snap.combatGp = { killPerCombatLevel: 1 };
    const gp = monsterCoinGp({ snapshot: snap, extraPct: 0, kills: {}, fights: credit.fights });
    expect(gp).toBeCloseTo(5 * (snap.monsters[knight]!.combatLevel + snap.monsters[bane]!.combatLevel));
    expect(credit.killsByMonster).toEqual({ [bane]: 1 });
  });

  it("keeps repeated ordinary dungeon waves separate from the final drop for fractional clears", () => {
    const snap = makeCombatSnapshot();
    const id = "melvorF:Air_God_Dungeon";
    const boss = "melvorF:Aeris";
    const knight = "melvorF:DarkKnight";
    snap.dungeons[id] = {
      id, name: "Air God Dungeon", completions: 0, monsterIds: [knight, knight, boss], isGatekeeper: false,
    };

    const credit = emptyCombatGrindCredit();
    // The melee knights would use magic in isolation, but this clear uses the boss counter throughout.
    snap.monsters[knight]!.attackType = "melee";
    snap.monsters[boss]!.attackType = "magic";
    const clear = evaluateDetailedDungeonClear({ snapshot: snap, dungeonId: id, mods: emptySimModifiers() });
    addDungeonClearKills(credit, clear, 1.5);
    const gp = () => monsterCoinGp({ snapshot: snap, extraPct: 0, kills: {}, fights: credit.fights });
    snap.combatGp = { magicDamagePct: 100 };
    expect(gp()).toBe(0);
    snap.combatGp = { rangedDamagePct: 100 };
    expect(clear.xpPerClear.ranged).toBeGreaterThan(0);
    const gpPerClear = clear.fights.reduce((sum, { fight }) => {
      const { hits } = fight.coinEvents;
      return sum + hits * Math.floor(fight.xpPerKill.ranged / 4 / hits);
    }, 0);
    expect(gp()).toBeCloseTo(1.5 * gpPerClear);
    expect(credit.killsByMonster).toEqual({ [boss]: 1.5 });
  });

  it("does not spend expected grind XP as actual combat awards", () => {
    const snap = makeZeroUpkeepSlayerSnapshot();
    const mods = emptySimModifiers();

    const baseSim = simulateCombatCompletion({ snapshot: snap, mods });
    const withHugeGrindCredit = simulateCombatCompletion({
      snapshot: snap,
      mods,
      grindCredit: {
        earnedXp: {
          attack: 5_000_000,
          strength: 5_000_000,
          defence: 5_000_000,
          hitpoints: 4_000_000,
          ranged: 5_000_000,
          magic: 5_000_000,
          prayer: 8_000_000,
          slayer: 8_000_000,
        },
        foodHpUsed: 0,
        prayerPointsUsed: 0,
        runesUsed: 0,
        killsByMonster: {},
        fights: [],
      },
    });
    expect(withHugeGrindCredit.remainingXpBySkill).toEqual(baseSim.remainingXpBySkill);
    expect(withHugeGrindCredit.trainingFights).toEqual([]);
    expect(withHugeGrindCredit.xpSegments).toEqual([]);
    expect(withHugeGrindCredit.blockers).toContain("Combat XP bracket crossings and final awards are not verified.");

    const sc = estimateSlayerCoinsPerHour(snap, mods, 90);
    expect(sc.slayerCoinsPerHour).toBeGreaterThan(20_000);
  });

  function makeZeroUpkeepSlayerSnapshot(): CompletionSnapshot {
    const snap = makeCombatSnapshot();
    const monster = snap.monsters["melvorF:DarkKnight"]!;
    monster.minHit = 0;
    monster.maxHit = 0;
    monster.specialSummary = undefined;
    snap.combatCatalog!.prayers = [];
    for (const spell of snap.combatCatalog!.spells) spell.runesPerCast = [];
    return snap;
  }

  function makeHpTrainingSnapshot(): CompletionSnapshot {
    const snap = makeZeroUpkeepSlayerSnapshot();
    for (const skill of Object.values(snap.skills)) {
      if (skill.id !== "melvorD:Hitpoints") snap.skills[skill.id] = makeSkill(skill.id, skill.name, 99, xpForLevel(99));
    }
    return snap;
  }

  it.each([
    ["melee", 1],
    ["ranged", 2],
    ["magic", 6],
    ["random", 3],
  ] as const)("uses the %s enemy's style for the flat Slayer task reward", (attackType, bonus) => {
    const snap = makeZeroUpkeepSlayerSnapshot();
    snap.combatCatalog!.equipment = Object.fromEntries(
      Object.entries(snap.combatCatalog!.equipment).filter(([, gear]) => !gear.attackType || gear.attackType === "melee")
    );
    snap.combatCatalog!.spells = [];
    const monster = snap.monsters["melvorF:DarkKnight"]!;
    monster.attackType = attackType;
    snap.combat.passiveModifiers = {
      ...emptyPassive(),
      flatSlayerTaskCurrencyMelee: 1,
      flatSlayerTaskCurrencyRanged: 2,
      flatSlayerTaskCurrencyMagic: 6,
    };
    const rate = estimateSlayerCoinsPerHour(snap, emptySimModifiers(), 99);
    expect(rate.slayerCoinsPerHour / rate.fightsPerHour[0]!.count).toBeCloseTo(
      monster.maxHitpoints / (snap.numberMultiplier ?? 10) + bonus * monster.combatLevel
    );
  });

  it("does not turn expected training rates into scheduled kills or GP", () => {
    const snap = makeHpTrainingSnapshot();
    const knight = snap.monsters["melvorF:DarkKnight"]!;
    snap.monsters["test:SecondTask"] = { ...knight, id: "test:SecondTask", maxHitpoints: 2500 };
    snap.combatCatalog!.slayerCategories[0]!.monsterIds.push("test:SecondTask");
    const sim = simulateCombatCompletion({ snapshot: snap, mods: emptySimModifiers() });
    expect(sim.blockers).toContain("Combat XP bracket crossings and final awards are not verified.");
    expect(sim.bySkillHours["melvorD:Hitpoints"]).toBeUndefined();
    expect(sim.trainingFights).toEqual([]);
    expect(sim.killsByMonster).toEqual({});
    expect(sim.onTaskKillsByMonster).toEqual({});
    snap.combatGp = { killPerCombatLevel: 1 };
    expect(monsterCoinGp({ snapshot: snap, extraPct: 0, kills: sim.killsByMonster, fights: sim.trainingFights })).toBe(0);
  });

  it("extracts real monster equipmentStats and multi-set owned gear in captureCompletionSnapshot", () => {
    const mockGame = {
      currentGamemode: { id: "melvorD:Standard", name: "Standard", isPermaDeath: false },
      registeredNamespaces: { hasNamespace: () => false },
      gp: { amount: 1_000_000 },
      slayerCoins: { amount: 5000 },
      skills: { allObjects: [] },
      items: {
        allObjects: [
          {
            id: "melvorD:Sunset_Rapier",
            name: "Sunset Rapier",
            namespace: "melvorD",
            sellsFor: { quantity: 100 },
            validSlots: [{ id: "melvorD:Weapon" }],
          },
        ],
        equipment: {
          allObjects: [
            {
              id: "melvorD:Sunset_Rapier",
              name: "Sunset Rapier",
              namespace: "melvorD",
              attackType: "melee",
              validSlots: [{ id: "melvorD:Weapon" }],
              occupies: [],
              equipmentStats: [
                { key: "attackSpeed", value: 2400 },
                { key: "stabAttackBonus", value: 72 },
                { key: "meleeStrengthBonus", value: 82 },
              ],
              modifiers: [],
              equipRequirements: [{ type: "SkillLevel", level: 70, skill: { id: "melvorD:Attack" } }],
            },
          ],
        },
      },
      monsters: {
        allObjects: [
          {
            id: "melvorF:Aeris",
            name: "Aeris",
            namespace: "melvorF",
            combatLevel: 650,
            isBoss: true,
            attackType: "ranged",
            levels: { Hitpoints: 1000, Defence: 450, Ranged: 800, Magic: 500 },
            equipmentStats: [
              { key: "attackSpeed", value: 3000 },
              { key: "resistance", value: 25, damageType: { id: "melvorD:Normal" } },
              { key: "rangedStrengthBonus", value: 2 },
              { key: "rangedDefenceBonus", value: 80 },
            ],
            lootChance: 100,
            lootTable: { drops: [], totalWeight: 1 },
          },
        ],
      },
      dungeons: { allObjects: [] },
      pets: { allObjects: [] },
      combat: {
        player: {
          attackType: "melee",
          stats: { maxHitpoints: 990, attackInterval: 2600, accuracy: 1000, minHit: 1, maxHit: 50, evasion: {} },
          equipment: { equippedArray: [], checkForItem: () => false },
          equipmentSets: [
            {
              equipment: {
                equippedArray: [{ isEmpty: false, item: { id: "melvorD:Sunset_Rapier" } }],
              },
            },
          ],
        },
      },
      stats: { itemFindCount: () => 1, monsterKillCount: () => 0 },
      bank: { getQty: () => 0 },
      modifiers: {},
      completion: {},
    } as unknown as Parameters<typeof captureCompletionSnapshot>[0];

    const snap = captureCompletionSnapshot(mockGame);
    expect(snap.monsters["melvorF:Aeris"]?.damageReductionPct).toBe(25);
    expect(snap.monsters["melvorF:Aeris"]?.attackIntervalMs).toBe(3000);
    expect(snap.monsters["melvorF:Aeris"]?.evasionRanged).toBe((450 + 9) * (80 + 64));
    expect(snap.combatCatalog?.ownedEquipmentIds).toContain("melvorD:Sunset_Rapier");
    expect(snap.items["melvorD:Sunset_Rapier"]?.equipped).toBe(true);
  });

  it("applies Auto Eat efficiency as a percentage and assigns 100% melee XP to the trained substyle", () => {
    const snap60 = makeCombatSnapshot();
    snap60.combat.autoEatEfficiencyPct = 60;
    const snap100 = makeCombatSnapshot();
    snap100.combat.autoEatEfficiencyPct = 100;
    const mods = emptySimModifiers();
    const atkLoadout = buildVirtualCombatLoadout({
      snapshot: snap60,
      style: "melee",
      mods,
      progressionMode: "owned",
      meleeSubStyle: "Attack",
    });
    const monster = snap60.monsters["melvorF:Aeris"]!;
    const fight60 = evaluateDetailedMonsterFight({ snapshot: snap60, monster, loadout: atkLoadout, mods });
    const fight100 = evaluateDetailedMonsterFight({ snapshot: snap100, monster, loadout: atkLoadout, mods });

    expect(fight60.foodHpPerHour).toBeGreaterThan(fight100.foodHpPerHour * 1.5);
    expect(fight60.xpPerKill.attack).toBeGreaterThan(0);
    expect(fight60.xpPerKill.strength).toBe(0);
    expect(fight60.xpPerKill.defence).toBe(0);
  });

  it("prices Skeleton Fish prayer upkeep only for accessible, verified fish catches", () => {
    const snap = makeCombatSnapshot();
    for (const skill of Object.values(snap.skills)) skill.xp = xpForLevel(99);
    snap.skills["melvorD:Magic"]!.level = 1;
    snap.monsters = {};
    const fishId = "melvorD:Raw_Skeleton_Fish";
    const fish = {
      ...makeSkill("melvorD:Fishing", "Fishing", 90, xpForLevel(99), false),
      masteryPoolXp: 0, baseMasteryPoolCap: 20_000_000, effectiveMasteryPoolCap: 20_000_000,
      masteryActions: [{ id: fishId, name: "Skeleton Fish", levelReq: 45, masteryLevel: 50,
        masteryXp: xpForLevel(50), baseIntervalMs: 250, baseXp: 40, productId: fishId, productQty: 1, inputs: [] }],
    };
    snap.skills[fish.id] = fish;
    snap.skillCatalog = {
      fishingAreas: [{ id: "melvorD:SecretArea", name: "Secret", isSecret: true,
        fishChance: 70, junkChance: 29, specialChance: 1, fishIds: [fishId] }],
      fishingSpecialWeights: [], miningGemWeights: [], herbloreTierMasteryLevels: [], summoningMarkLevels: [],
    };
    const credit = { ...emptyCombatGrindCredit(), prayerPointsUsed: 300_000 };
    const run = () => simulateCombatCompletion({ snapshot: snap, mods: emptySimModifiers(), grindCredit: credit });
    const locked = run();
    snap.fishingSecretAreaUnlocked = true;
    const below = run();
    fish.masteryPoolXp = 5_000_000;
    const above = run();
    expect(below.upkeepHours).toBeCloseTo(300_000 / (3 * 1.2 * 0.7 * 3600 / 0.25), 9);
    expect(above.upkeepHours).toBeCloseTo(300_000 / (3 * 1.2 * 0.96 * 3600 / 0.25), 9);
    expect(locked.upkeepHours).toBeGreaterThan(below.upkeepHours);
    expect(below.blockers).toContain("Combat food, rune and prayer resupply rates are not individually verified.");
    fish.masteryActions[0]!.masteryLevel = 65;
    fish.masteryPoolXp = 0;
    expect(run().upkeepHours).toBeCloseTo(300_000 / (3 * 1.26 * 0.96 * 3600 / 0.25), 9);
    fish.masteryActions[0]!.masteryLevel = 50;
    fish.level = 44;
    expect(run().upkeepHours).toBeCloseTo(locked.upkeepHours, 9);
    fish.level = 90;
    snap.globalModifiers.fishingSpecialShiftPct = 5;
    const shifted = run();
    expect(shifted.upkeepHours).toBeCloseTo(300_000 / (3 * 1.2 * 0.65 * 3600 / 0.25), 9);
    expect(shifted.blockers).toContain("Combat food, rune and prayer resupply rates are not individually verified.");
    snap.globalModifiers.fishingSpecialShiftPct = 0;
    snap.skillCatalog!.fishingAreas[0]!.requiredItemId = "test:Required_Gloves";
    expect(run().upkeepHours).toBeCloseTo(locked.upkeepHours, 9);
    snap.skillCatalog!.fishingAreas = [];
    expect(run().upkeepHours).toBeCloseTo(locked.upkeepHours, 9);
  });

  it("keeps diagnostic upkeep sensitive to verified cooking and doubling while reporting its blocker", () => {
    const snap = makeCombatSnapshot();
    snap.skills["melvorD:Cooking"] = {
      ...makeSkill("melvorD:Cooking", "Cooking", 95, 9_000_000, false),
      hasMastery: true,
      masteryActions: [
        {
          id: "melvorD:Whale",
          name: "Whale",
          levelReq: 95,
          masteryLevel: 99,
          masteryXp: 14_000_000,
          baseIntervalMs: 3000,
          baseXp: 200,
          productId: "melvorD:Whale",
          productQty: 1,
          healsFor: 48,
          perfectChancePct: 50,
          successChancePct: 90,
          inputs: [{ itemId: "melvorD:Raw_Whale", quantity: 1 }],
        },
      ],
    };
    snap.skills["melvorD:Runecrafting"] = {
      ...makeSkill("melvorD:Runecrafting", "Runecrafting", 85, 3_500_000, false),
      hasMastery: true,
      masteryActions: [
        {
          id: "melvorD:Water_Rune",
          name: "Water Rune",
          levelReq: 5,
          masteryLevel: 99,
          masteryXp: 14_000_000,
          baseIntervalMs: 2000,
          baseXp: 10,
          productId: "melvorD:Water_Rune",
          productQty: 8,
          inputs: [{ itemId: "melvorD:Rune_Essence", quantity: 1 }],
        },
      ],
    };
    const grindCredit = { ...emptyCombatGrindCredit(), foodHpUsed: 1_000_000, runesUsed: 10_000 };
    const baseSim = simulateCombatCompletion({ snapshot: snap, mods: emptySimModifiers(), grindCredit });
    const boostedMods = emptySimModifiers();
    boostedMods.globalDoublingPct = 50;
    const boostedSim = simulateCombatCompletion({ snapshot: snap, mods: boostedMods, grindCredit });

    expect(baseSim.blockers).toContain("Combat food, rune and prayer resupply rates are not individually verified.");
    expect(baseSim.upkeepHours).toBeGreaterThan(0);
    expect(boostedSim.upkeepHours).toBeLessThan(baseSim.upkeepHours);
  });

  it("discovers milestone gear dynamically, handles providedRuneQuantities + doubleRuneProvision, and optimizes loadouts via coordinate descent", () => {
    const snap = makeCombatSnapshot();
    // Add an unowned Cape_of_Completion (must be excluded) and a custom unowned milestone helmet (must be discovered dynamically).
    snap.combatCatalog!.equipment["melvorF:Cape_of_Completion"] = makeGear("melvorF:Cape_of_Completion", "melvorD:Cape", {
      damageReductionPct: 15,
      meleeStrengthBonus: 50,
    });
    snap.combatCatalog!.equipment["melvorF:Custom_God_Helm"] = makeGear("melvorF:Custom_God_Helm", "melvorD:Helmet", {
      damageReductionPct: 12,
      meleeStrengthBonus: 20,
    });
    const msMelee = buildVirtualCombatLoadout({
      snapshot: snap,
      style: "melee",
      mods: emptySimModifiers(),
      progressionMode: "milestone",
    });
    expect(msMelee.slots["melvorD:Helmet"]?.id).toBe("melvorF:Custom_God_Helm");
    expect(msMelee.slots["melvorD:Cape"]?.id).not.toBe("melvorF:Cape_of_Completion");

    // providedRuneQuantities: 4 Water Runes provided, doubled to 8 with doubleRuneProvision -> 2 remaining out of 10.
    const magicSnap = makeCombatSnapshot();
    magicSnap.combatCatalog!.equipment["melvorF:Ocean_Song"] = makeGear("melvorF:Ocean_Song", "melvorD:Weapon", {
      attackType: "magic",
      attackSpeedMs: 2600,
      magicAttackBonus: 50,
      magicDamageBonus: 30,
      providedRunes: ["melvorD:Water_Rune"],
      providedRuneQuantities: [{ itemId: "melvorD:Water_Rune", quantity: 4 }],
    });
    magicSnap.combatCatalog!.ownedEquipmentIds = ["melvorF:Ocean_Song"];
    const dblMods = emptySimModifiers();
    dblMods.magicDoubleRuneProvision = true;
    const magic = buildVirtualCombatLoadout({
      snapshot: magicSnap,
      style: "magic",
      mods: dblMods,
      progressionMode: "owned",
    });
    expect(magic.runesPerCast).toEqual([
      { itemId: "melvorD:Water_Rune", quantity: 2 },
      { itemId: "melvorD:Blood_Rune", quantity: 1 },
    ]);

    // Structured weapon & monster specialAttacks + live combatTriangle override.
    snap.combat.combatTriangle = {
      damageModifier: { melee: { ranged: 1.5, melee: 1, magic: 0.75 }, ranged: { melee: 0.75, ranged: 1, magic: 1.5 }, magic: { melee: 1.5, ranged: 0.75, magic: 1 } },
      reductionModifier: { melee: { ranged: 1.25, melee: 1, magic: 0.5 }, ranged: { melee: 0.75, ranged: 1, magic: 1.25 }, magic: { melee: 1.25, ranged: 0.75, magic: 1 } },
    };
    const specMonster: MonsterSnapshot = {
      ...snap.monsters["melvorF:Aeris"]!,
      specialAttacks: [
        {
          chance: 50,
          attackCount: 1,
          attackIntervalMs: 3000,
          cantMiss: true,
          lifestealPct: 0,
          isDragonbreath: false,
          stunChance: 0,
          stunTurns: 0,
          healPct: 0,
          damageEntries: [{ kind: "TargetMaxHP", minPct: 30, maxPct: 30, fixedValue: 0, roll: false, character: "Target" }],
        },
      ],
    };
    const specFight = evaluateBestMonsterFight({
      snapshot: snap,
      monster: specMonster,
      mods: emptySimModifiers(),
      progressionMode: "milestone",
    });
    expect(specFight.enemyMaxHitAfterDr).toBeGreaterThan(0);
    expect(specFight.secondsPerKill).toBeGreaterThan(0);
  });

  it("applies Ranged Rapid (-400ms), ignores halveSkillInterval in combat, tier-gates dungeon gear, and deducts banked food/runes/prayer from upkeep", () => {
    const snap = makeCombatSnapshot();
    snap.globalModifiers.halveSkillInterval = true;
    snap.combatCatalog!.equipment["melvorF:God_Plate"] = makeGear("melvorF:God_Plate", "melvorD:Platebody", {
      damageReductionPct: 12,
      dungeonReqId: "melvorF:Air_God_Dungeon",
    });
    snap.combatCatalog!.equipment["melvorF:Test_Bow"] = makeGear("melvorF:Test_Bow", "melvorD:Weapon", {
      attackType: "ranged",
      attackSpeedMs: 2600,
      is2H: true,
      occupiesSlots: ["melvorD:Shield"],
      rangedAttackBonus: 120,
      rangedStrengthBonus: 500,
    });
    snap.combatCatalog!.ownedEquipmentIds.push("melvorF:Test_Bow");

    // Ranged Rapid subtracts 400ms (2600 -> 2200ms); halveSkillInterval must NOT halve combat speed!
    const rangedLoadout = buildVirtualCombatLoadout({
      snapshot: snap,
      style: "ranged",
      mods: emptySimModifiers(),
      progressionMode: "owned",
    });
    expect(rangedLoadout.attackSpeedMs).toBe(2200);
    expect(rangedLoadout.slots["melvorD:Shield"]).toBeUndefined();

    // Tier-gated milestone: God Dungeon platebody requires combat >= 85 (or actual clear), so Lv 50 cannot equip it.
    const lowTier = buildVirtualCombatLoadout({
      snapshot: snap,
      style: "melee",
      mods: emptySimModifiers(),
      progressionMode: "milestone",
      levelOverrides: { "melvorD:Attack": 50, "melvorD:Strength": 50, "melvorD:Defence": 50, "melvorD:Ranged": 50, "melvorD:Magic": 50 },
    });
    expect(lowTier.slots["melvorD:Platebody"]?.id).not.toBe("melvorF:God_Plate");

    const highTier = buildVirtualCombatLoadout({
      snapshot: snap,
      style: "melee",
      mods: emptySimModifiers(),
      progressionMode: "milestone",
      levelOverrides: { "melvorD:Attack": 90, "melvorD:Strength": 90, "melvorD:Defence": 90, "melvorD:Ranged": 90, "melvorD:Magic": 90 },
    });
    expect(highTier.slots["melvorD:Platebody"]?.id).toBe("melvorF:God_Plate");

    // Banked food, runes, and prayer points reduce combat upkeepHours cleanly.
    const grindCredit = { ...emptyCombatGrindCredit(), foodHpUsed: 100_000, runesUsed: 1000, prayerPointsUsed: 1000 };
    const upkeepBase = simulateCombatCompletion({ snapshot: snap, mods: emptySimModifiers(), grindCredit }).upkeepHours;
    snap.combat.prayerPoints = 50_000_000;
    snap.skills["melvorD:Cooking"] = {
      ...makeSkill("melvorD:Cooking", "Cooking", 95, 9_000_000, false),
      hasMastery: true,
      masteryActions: [
        {
          id: "melvorD:Whale",
          name: "Whale",
          levelReq: 95,
          masteryLevel: 99,
          masteryXp: 14_000_000,
          baseIntervalMs: 3000,
          baseXp: 200,
          productId: "melvorD:Whale",
          productQty: 1,
          healsFor: 48,
          inputs: [],
        },
      ],
    };
    snap.items["melvorD:Whale"] = {
      id: "melvorD:Whale",
      name: "Whale",
      discovered: true,
      bankQty: 5_000_000,
      equipped: false,
      sellsForGp: 100,
      type: "Food",
      category: "Cooking",
      sources: [],
    };
    snap.items["melvorD:Water_Rune"] = {
      id: "melvorD:Water_Rune",
      name: "Water Rune",
      discovered: true,
      bankQty: 50_000_000,
      equipped: false,
      sellsForGp: 1,
      type: "Rune",
      category: "Runecrafting",
      sources: [],
    };
    const upkeepCovered = simulateCombatCompletion({ snapshot: snap, mods: emptySimModifiers(), grindCredit }).upkeepHours;
    expect(upkeepBase).toBeGreaterThan(0);
    expect(upkeepCovered).toBe(0);
  });

  it.each([
    [1145.9, "does not cross"],
    [1146, "may or may not cross"],
    [1146.1, "crosses"],
    [1153.6, "crosses"],
    [1154, "crosses"],
  ] as const)("bounds per-hit Stab awards after a Plant kill from %s XP", (xp, expected) => {
    const snap = makeCombatSnapshot();
    snap.skills["melvorD:Attack"] = makeSkill("melvorD:Attack", "Attack", 9, xp);
    snap.monsters["melvorD:Plant"] = {
      ...snap.monsters["melvorF:DarkKnight"]!, id: "melvorD:Plant", name: "Plant", maxHitpoints: 20,
    };
    const sim = simulateCombatCompletion({ snapshot: snap, mods: emptySimModifiers() });
    expect(sim.blockers).toContain(
      `If unboosted Stab alone removes a fresh Plant's 20 HP without healing, Attack ${expected} level 10 by kill end.`
    );
    expect(sim.trainingFights).toEqual([]);
    expect(combatSkillArrival(sim, snap, "melvorD:Attack", 10)).toBeUndefined();
    snap.monsters["melvorD:Plant"]!.maxHitpoints = 21;
    expect(simulateCombatCompletion({ snapshot: snap, mods: emptySimModifiers() }).blockers.some(
      (blocker) => blocker.startsWith("If unboosted Stab")
    )).toBe(false);
  });

  it("does not infer Prayer arrival from interpolated segments or expected grind XP", () => {
    const snap = makeZeroUpkeepSlayerSnapshot();
    const sim = simulateCombatCompletion({ snapshot: snap, mods: emptySimModifiers() });
    expect(sim.xpSegments).toEqual([]);
    const need = xpRemaining(snap.skills["melvorD:Prayer"]!.xp, 99);
    const artificial = {
      ...sim,
      xpSegments: [{
        label: "melvorD:Prayer", hours: 10, concurrent: true,
        attackXp: 0, strengthXp: 0, defenceXp: 0, rangedXp: 0, magicXp: 0,
        prayerXp: need * 2, hitpointsXp: 0, slayerXp: 0,
      }],
      remainingXpBySkill: { ...sim.remainingXpBySkill, "melvorD:Prayer": 0 },
    };
    expect(combatSkillArrival(artificial, snap, "melvorD:Prayer", 99, 90)).toBeUndefined();
    expect(combatSkillArrival(artificial, snap, "melvorD:Prayer", 95, 90)).toBeUndefined();
  });

  it("does not claim a combat level at exact tabulated XP or exact credited XP", () => {
    const snap = makeZeroUpkeepSlayerSnapshot();
    const threshold = xpForLevel(99);
    snap.skills["melvorD:Prayer"] = makeSkill("melvorD:Prayer", "Prayer", 98, threshold);
    const sim = simulateCombatCompletion({ snapshot: snap, mods: emptySimModifiers() });
    expect(sim.blockers).toContain("Combat XP bracket crossings and final awards are not verified.");
    expect(combatSkillArrival(sim, snap, "melvorD:Prayer", 99)).toBeUndefined();

    snap.skills["melvorD:Prayer"]!.xp = threshold - 1;
    const exactSegment = {
      ...sim,
      xpSegments: [{
        label: "melvorD:Prayer", hours: 1, concurrent: true,
        attackXp: 0, strengthXp: 0, defenceXp: 0, rangedXp: 0, magicXp: 0,
        prayerXp: 1, hitpointsXp: 0, slayerXp: 0,
      }],
    };
    expect(combatSkillArrival(exactSegment, snap, "melvorD:Prayer", 99)).toBeUndefined();
    const exactGrind = {
      ...sim,
      xpSegments: [],
      remainingXpBySkill: { ...sim.remainingXpBySkill, "melvorD:Prayer": 0 },
    };
    expect(combatSkillArrival(exactGrind, snap, "melvorD:Prayer", 99, 1)).toBeUndefined();
    snap.skills["melvorD:Prayer"]!.xp = threshold + 0.25;
    snap.skills["melvorD:Prayer"]!.level = 99;
    expect(combatSkillArrival(sim, snap, "melvorD:Prayer", 99)).toEqual({ hours: 0, duringCombat: true });
  });

  it("keeps a completed combat target at zero even without a training rate", () => {
    const snap = makeZeroUpkeepSlayerSnapshot();
    const sim = simulateCombatCompletion({ snapshot: snap, mods: emptySimModifiers() });
    expect(combatSkillArrival(sim, snap, "melvorD:Prayer", 90)).toEqual({ hours: 0, duringCombat: true });
  });

  it("withholds future Hitpoints, Slayer and style arrivals without actual hit timing", () => {
    const snap = makeZeroUpkeepSlayerSnapshot();
    snap.skills["melvorD:Hitpoints"] = makeSkill("melvorD:Hitpoints", "Hitpoints", 52, xpForLevel(52));
    const sim = simulateCombatCompletion({ snapshot: snap, mods: emptySimModifiers() });
    for (const [skill, level] of [["Hitpoints", 60], ["Slayer", 95], ["Attack", 98]] as const) {
      expect(combatSkillArrival(sim, snap, `melvorD:${skill}`, level, 100)).toBeUndefined();
    }
    expect(sim.xpSegments).toEqual([]);
    expect(sim.bySkillHours).toEqual({});
  });

  it("reports no arrival for skill ids that are not combat skills", () => {
    const snap = makeCombatSnapshot();
    snap.skills["melvorD:Mining"] = makeSkill("melvorD:Mining", "Mining", 50, xpForLevel(50), false);
    const sim = simulateCombatCompletion({ snapshot: snap, mods: emptySimModifiers() });

    expect(combatSkillArrival(sim, snap, "melvorD:Mining", 99)).toBeUndefined();
    expect(combatSkillArrival(sim, snap, "melvorD:NotASkill", 99)).toBeUndefined();
  });

  it("does not turn expected Prayer grind XP into an arrival", () => {
    const snap = makeZeroUpkeepSlayerSnapshot();
    snap.skills["melvorD:Prayer"] = makeSkill("melvorD:Prayer", "Prayer", 52, xpForLevel(52));
    const sim = simulateCombatCompletion({
      snapshot: snap,
      mods: emptySimModifiers(),
      grindCredit: {
        earnedXp: {
          attack: 0,
          strength: 0,
          defence: 0,
          hitpoints: 0,
          ranged: 0,
          magic: 0,
          prayer: 20_000_000,
          slayer: 0,
        },
        foodHpUsed: 0,
        prayerPointsUsed: 0,
        runesUsed: 0,
        killsByMonster: {},
        fights: [],
      },
    });
    expect(sim.remainingXpBySkill["melvorD:Prayer"]).toBe(xpRemaining(snap.skills["melvorD:Prayer"]!.xp, 99));

    expect(combatSkillArrival(sim, snap, "melvorD:Prayer", 99, 0)).toBeUndefined();
    // Expected grind XP does not locate the crossing hit.
    expect(combatSkillArrival(sim, snap, "melvorD:Prayer", 99, 100)).toBeUndefined();
  });

  it("keeps Prayer XP on base point cost while cost modifiers still drain points", () => {
    const snap = makeCombatSnapshot();
    const mods = emptySimModifiers();
    const aeris = snap.monsters["melvorF:Aeris"]!;
    const loadout = buildVirtualCombatLoadout({ snapshot: snap, style: "melee", mods, progressionMode: "owned" });
    const base = evaluateDetailedMonsterFight({ snapshot: snap, monster: aeris, loadout, mods });

    const cheapMods = emptySimModifiers();
    cheapMods.prayerPointCostPct = -50;
    cheapMods.flatPrayerCost = -2;
    const cheapLoadout = buildVirtualCombatLoadout({
      snapshot: snap,
      style: "melee",
      mods: cheapMods,
      progressionMode: "owned",
    });
    const cheap = evaluateDetailedMonsterFight({
      snapshot: snap,
      monster: aeris,
      loadout: cheapLoadout,
      mods: cheapMods,
    });

    expect(base.xpPerKill.prayer).toBeGreaterThan(0);
    expect(cheap.xpPerKill.prayer).toBeCloseTo(base.xpPerKill.prayer, 9);
    expect(cheap.prayerPointsPerHour).toBeLessThan(base.prayerPointsPerHour);
  });

  it("scales style XP per kill by the live attack style XP ratio and falls back to 4", () => {
    const mods = emptySimModifiers();
    const base = makeCombatSnapshot();
    const baseLoadout = buildVirtualCombatLoadout({ snapshot: base, style: "melee", mods, progressionMode: "owned" });
    const baseFight = evaluateDetailedMonsterFight({
      snapshot: base,
      monster: base.monsters["melvorF:Aeris"]!,
      loadout: baseLoadout,
      mods,
    });
    expect(baseFight.xpPerKill.strength).toBe(4000);

    const ratioSnap = makeCombatSnapshot();
    ratioSnap.combatCatalog!.attackStyleXpRatios = { "melvorD:Strength": 2 };
    const ratioLoadout = buildVirtualCombatLoadout({ snapshot: ratioSnap, style: "melee", mods, progressionMode: "owned" });
    const ratioFight = evaluateDetailedMonsterFight({
      snapshot: ratioSnap,
      monster: ratioSnap.monsters["melvorF:Aeris"]!,
      loadout: ratioLoadout,
      mods,
    });
    expect(ratioFight.xpPerKill.strength).toBe(2000);
    expect(ratioFight.xpPerKill.hitpoints).toBe(baseFight.xpPerKill.hitpoints);
    expect(ratioFight.xpPerKill.attack).toBe(baseFight.xpPerKill.attack);
    expect(ratioFight.xpPerKill.defence).toBe(baseFight.xpPerKill.defence);
    expect(ratioFight.xpPerKill.prayer).toBe(baseFight.xpPerKill.prayer);

    // Styles without a captured ratio keep the 4 fallback.
    const attackLoadout = buildVirtualCombatLoadout({
      snapshot: ratioSnap,
      style: "melee",
      mods,
      progressionMode: "owned",
      meleeSubStyle: "Attack",
    });
    const attackFight = evaluateDetailedMonsterFight({
      snapshot: ratioSnap,
      monster: ratioSnap.monsters["melvorF:Aeris"]!,
      loadout: attackLoadout,
      mods,
    });
    expect(attackFight.xpPerKill.attack).toBe(4000);
  });

  it("counts Prayer XP only for single-attack damage, so multi-attack specials dilute it", () => {
    const mods = emptySimModifiers();
    const withSpecial = (attackCount: number): CompletionSnapshot => {
      const s = makeCombatSnapshot();
      s.combatCatalog!.equipment["melvorF:Ultima_Godsword"]!.specialAttacks = [
        {
          chance: 30,
          attackCount,
          attackIntervalMs: 3800,
          cantMiss: false,
          lifestealPct: 0,
          isDragonbreath: false,
          stunChance: 0,
          stunTurns: 0,
          healPct: 0,
          damageEntries: [],
        },
      ];
      return s;
    };
    const fightFor = (s: CompletionSnapshot) => {
      const loadout = buildVirtualCombatLoadout({ snapshot: s, style: "melee", mods, progressionMode: "owned" });
      return evaluateDetailedMonsterFight({ snapshot: s, monster: s.monsters["melvorF:Aeris"]!, loadout, mods });
    };

    const plain = fightFor(makeCombatSnapshot());
    const single = fightFor(withSpecial(1));
    const triple = fightFor(withSpecial(3));
    expect(plain.xpPerKill.prayer).toBeGreaterThan(0);
    expect(single.xpPerKill.prayer).toBeCloseTo(plain.xpPerKill.prayer, 9);
    expect(triple.xpPerKill.prayer).toBeLessThan(plain.xpPerKill.prayer);
    // 30% of attacks strike 3 times: eligible share = 0.7 / (0.7 + 0.3 * 3) = 0.4375.
    expect(triple.xpPerKill.prayer).toBeCloseTo(plain.xpPerKill.prayer * 0.4375, 9);
  });

  it("keeps the Prayer share at full value when expected damage is below the DPS floor", () => {
    const mods = emptySimModifiers();
    // Absurd evasion drives hit chance (and thus expected damage per attack) far below 1.
    const lowAcc = (withSpecial: boolean): CompletionSnapshot => {
      const s = makeCombatSnapshot();
      const m = s.monsters["melvorF:Aeris"]!;
      m.evasionMelee = 1e7;
      m.evasionRanged = 1e7;
      m.evasionMagic = 1e7;
      if (withSpecial) {
        s.combatCatalog!.equipment["melvorF:Ultima_Godsword"]!.specialAttacks = [
          {
            chance: 30,
            attackCount: 1,
            attackIntervalMs: 3800,
            cantMiss: false,
            lifestealPct: 0,
            isDragonbreath: false,
            stunChance: 0,
            stunTurns: 0,
            healPct: 0,
            damageEntries: [],
          },
        ];
      }
      return s;
    };
    const fightFor = (s: CompletionSnapshot) => {
      const loadout = buildVirtualCombatLoadout({ snapshot: s, style: "melee", mods, progressionMode: "owned" });
      return evaluateDetailedMonsterFight({ snapshot: s, monster: s.monsters["melvorF:Aeris"]!, loadout, mods });
    };

    const plain = fightFor(lowAcc(false));
    const single = fightFor(lowAcc(true));
    // Every damage source is single-attack, so the Prayer share stays 1 even though the
    // raw expected damage (~1e-5) is far below the max(1, …) DPS floor.
    expect(single.xpPerKill.prayer).toBeCloseTo(plain.xpPerKill.prayer, 9);
    // The multi-attack dilution is purely attack-count based at any hit chance.
    expect(single.xpPerKill.prayer).toBeGreaterThan(0);
  });

  it("applies curse evasion and accuracy reductions to the monster and selects accuracy-only curses", () => {
    const mods = emptySimModifiers();
    const cursed = (curses: CombatCurseSpellSnapshot[]): CompletionSnapshot => {
      const s = makeCombatSnapshot();
      s.combatCatalog!.curses = curses;
      return s;
    };
    const fightFor = (s: CompletionSnapshot) => {
      const loadout = buildVirtualCombatLoadout({ snapshot: s, style: "magic", mods, progressionMode: "owned" });
      return {
        loadout,
        fight: evaluateDetailedMonsterFight({ snapshot: s, monster: s.monsters["melvorF:Aeris"]!, loadout, mods }),
      };
    };
    const decay: CombatCurseSpellSnapshot = {
      id: "melvorD:Decay",
      name: "Decay",
      level: 24,
      damageTakenPct: 0,
      evasionReductionPct: 10,
      accuracyReductionPct: 0,
      runesPerCast: [],
    };
    const blinding: CombatCurseSpellSnapshot = {
      id: "melvorD:Blinding_III",
      name: "Blinding III",
      level: 56,
      damageTakenPct: 0,
      evasionReductionPct: 0,
      accuracyReductionPct: 50,
      runesPerCast: [],
    };
    const anguish: CombatCurseSpellSnapshot = {
      id: "melvorF:Anguish_III",
      name: "Anguish III",
      level: 80,
      damageTakenPct: 15,
      evasionReductionPct: 0,
      accuracyReductionPct: 0,
      runesPerCast: [],
    };

    const base = fightFor(makeCombatSnapshot());
    expect(base.loadout.curseDamageTakenPct).toBe(0);
    expect(base.fight.hitChance).toBeGreaterThan(0);
    expect(base.fight.hitChance).toBeLessThan(1);
    expect(base.fight.foodHpPerHour).toBeGreaterThan(0);

    // Evasion curse: the monster's evasion drops, so the player's hit chance rises.
    const evaded = fightFor(cursed([decay]));
    expect(evaded.loadout.curseEvasionReductionPct).toBe(10);
    expect(evaded.fight.hitChance).toBeGreaterThan(base.fight.hitChance);
    expect(evaded.fight.playerDps).toBeGreaterThan(base.fight.playerDps);

    // Accuracy curse: the player's hit chance is untouched while incoming damage (food HP) drops.
    const blinded = fightFor(cursed([blinding]));
    expect(blinded.loadout.curseDamageTakenPct).toBe(0);
    expect(blinded.loadout.curseAccuracyReductionPct).toBe(50);
    expect(blinded.fight.hitChance).toBeCloseTo(base.fight.hitChance, 12);
    expect(blinded.fight.playerDps).toBeCloseTo(base.fight.playerDps, 9);
    expect(blinded.fight.foodHpPerHour).toBeLessThan(base.fight.foodHpPerHour);

    // Ranking keeps damage-taken primary; on ties the stronger accuracy/evasion debuff wins.
    const damageFirst = fightFor(cursed([blinding, anguish])).loadout;
    expect(damageFirst.curseDamageTakenPct).toBe(15);
    expect(damageFirst.curseAccuracyReductionPct).toBe(0);
    const equalAccuracy = { ...blinding, accuracyReductionPct: 10 };
    const tieBreak = fightFor(cursed([equalAccuracy, decay])).loadout;
    expect((tieBreak.curseEvasionReductionPct ?? 0) + (tieBreak.curseAccuracyReductionPct ?? 0)).toBe(10);
  });

  it("reads the live numberMultiplier for max hit and damage-to-XP scaling", () => {
    const mods = emptySimModifiers();
    const base = makeCombatSnapshot();
    const doubled = makeCombatSnapshot();
    doubled.numberMultiplier = 20;
    const baseLoadout = buildVirtualCombatLoadout({ snapshot: base, style: "melee", mods, progressionMode: "owned" });
    const doubledLoadout = buildVirtualCombatLoadout({ snapshot: doubled, style: "melee", mods, progressionMode: "owned" });
    expect(doubledLoadout.maxHit).toBeGreaterThan(baseLoadout.maxHit * 1.9);
    expect(doubledLoadout.maxHit).toBeLessThan(baseLoadout.maxHit * 2.1);

    const baseFight = evaluateDetailedMonsterFight({
      snapshot: base,
      monster: base.monsters["melvorF:Aeris"]!,
      loadout: baseLoadout,
      mods,
    });
    const sameMonster = evaluateDetailedMonsterFight({
      snapshot: doubled,
      monster: doubled.monsters["melvorF:Aeris"]!,
      loadout: doubledLoadout,
      mods,
    });
    // 10,000 HP is 1,000 normHp at 10x but only 500 at 20x: half the XP per kill.
    expect(Math.round(baseFight.xpPerKill.strength)).toBe(4000);
    expect(Math.round(sameMonster.xpPerKill.strength)).toBe(2000);

    // A monster captured under the same 20x scale carries 20,000 HP and restores the original XP per kill.
    const scaled = makeCombatSnapshot();
    scaled.numberMultiplier = 20;
    scaled.monsters["melvorF:Aeris"] = { ...scaled.monsters["melvorF:Aeris"]!, maxHitpoints: 20_000, maxHit: 820 };
    const scaledLoadout = buildVirtualCombatLoadout({ snapshot: scaled, style: "melee", mods, progressionMode: "owned" });
    const scaledFight = evaluateDetailedMonsterFight({
      snapshot: scaled,
      monster: scaled.monsters["melvorF:Aeris"]!,
      loadout: scaledLoadout,
      mods,
    });
    expect(scaledFight.xpPerKill.strength).toBe(baseFight.xpPerKill.strength);
  });

  it("enumerates owned combat sources with item-keyed consumables, drops and source lookup", () => {
    const snap = makeCombatSnapshot();
    snap.dungeons = {};
    snap.strongholds = {};
    snap.monsters = { "melvorF:Aeris": snap.monsters["melvorF:Aeris"]! };
    snap.monsters["melvorF:Aeris"]!.maxHit = 300;
    snap.monsters["melvorF:Aeris"]!.specialSummary = undefined;
    snap.monsters["melvorF:Aeris"]!.gpDrop = { min: 100, max: 100 };
    snap.monsters["melvorF:Aeris"]!.dropItems = [
      { itemId: "melvorF:Test_Drop", probability: 0.5, quantity: 2 },
    ];
    snap.globalModifiers.combatLootDoublingPct = 50;
    snap.skills["melvorD:Cooking"] = {
      ...makeSkill("melvorD:Cooking", "Cooking", 95, 9_000_000, false),
      hasMastery: true,
      masteryActions: [
        {
          id: "melvorD:Whale",
          name: "Whale",
          levelReq: 95,
          masteryLevel: 99,
          masteryXp: 14_000_000,
          baseIntervalMs: 3000,
          baseXp: 200,
          productId: "melvorD:Whale",
          productQty: 1,
          healsFor: 48,
          inputs: [],
        },
      ],
    };
    snap.items["melvorD:Whale"] = {
      id: "melvorD:Whale",
      name: "Whale",
      discovered: true,
      bankQty: 1000,
      equipped: false,
      sellsForGp: 100,
      type: "Food",
      category: "Cooking",
      sources: [],
    };
    snap.items["melvorD:Bones"] = {
      id: "melvorD:Bones",
      name: "Bones",
      discovered: true,
      bankQty: 1000,
      equipped: false,
      sellsForGp: 5,
      type: "Bones",
      category: "Misc",
      sources: [],
    };
    snap.items["melvorF:Diamond_Luck_Potion_IV"] = {
      id: "melvorF:Diamond_Luck_Potion_IV",
      name: "Diamond Luck Potion IV",
      discovered: true,
      bankQty: 100,
      equipped: false,
      sellsForGp: 100,
      type: "Potion",
      category: "Herblore",
      sources: [],
    };
    snap.skills["melvorD:Summoning"] = makeSkill(
      "melvorD:Summoning",
      "Summoning",
      99,
      13_500_000,
      false
    );
    snap.summoningMarkCounts["melvorF:Minotaur"] = 1;
    snap.items["melvorF:Summoning_Familiar_Minotaur"] = {
      id: "melvorF:Summoning_Familiar_Minotaur",
      name: "Minotaur",
      discovered: true,
      bankQty: 100,
      equipped: false,
      sellsForGp: 0,
      type: "Familiar",
      category: "Summoning",
      sources: [],
    };
    const config = { ...DEFAULT_ESTIMATOR_CONFIG, allowManualBossClears: true };
    const methods = [...currentCombatMethods(snap, config)];
    const monsterMethods = methods.filter(
      (method) => method.sourceKind === "monster" && method.sourceId === "melvorF:Aeris"
    );
    const attack = monsterMethods.find((method) => method.id.includes(":attack:"));
    expect(attack).toBeDefined();
    expect(attack!.hours).toBeGreaterThan(0);
    expect(attack!.setup.length).toBeGreaterThan(0);
    expect(attack!.requiredEquipmentIds).toBeDefined();
    expect(attack!.requiredEquipmentIds!.length).toBeGreaterThan(0);
    expect(attack!.requiredEquipmentIds!.every((id) => snap.combatCatalog!.ownedEquipmentIds.includes(id))).toBe(true);
    expect(attack!.xp["melvorD:Attack"]).toBeGreaterThan(0);
    expect(attack!.xpTransitionBlocker).toMatch(/hit award or time/);
    expect(attack!.xp["melvorD:Strength"]).toBeUndefined();
    const attackRolls = attack!.skillPetRolls ?? [];
    expect(attackRolls.some((roll) => roll.skillId === "melvorD:Attack" && roll.rolls > 0)).toBe(true);
    expect(attackRolls.some((roll) => roll.skillId === "melvorD:Hitpoints" && roll.rolls > 0)).toBe(true);
    expect(attackRolls.some((roll) => roll.skillId === "melvorD:Prayer" && roll.rolls > 0)).toBe(true);
    expect(attackRolls.some((roll) => roll.skillId === "melvorD:Slayer")).toBe(false);
    expect(attack!.outputs["melvorF:Test_Drop"]).toBeCloseTo(1.5, 8);
    expect(attack!.gp).toBeGreaterThan(0);
    expect(attack!.inputs["melvorD:Whale"]).toBeGreaterThan(0);
    expect(attack!.inputs["melvorD:Bones"]).toBeGreaterThan(0);
    expect(attack!.inputs["melvorF:Summoning_Familiar_Minotaur"]).toBeGreaterThan(0);
    expect(attack!.xp["melvorD:Summoning"]).toBeGreaterThan(0);
    expect(
      monsterMethods.some((method) => (method.inputs["melvorF:Diamond_Luck_Potion_IV"] ?? 0) > 0)
    ).toBe(false);

    const ranged = monsterMethods.find((method) => method.id.includes(":ranged:"));
    expect(ranged?.inputs["melvorD:Ancient_Arrows"]).toBeGreaterThan(0);
    const magic = monsterMethods.find((method) => method.id.includes(":magic:"));
    expect(magic?.inputs["melvorD:Blood_Rune"]).toBeGreaterThan(0);

    const boostedMods = emptySimModifiers();
    boostedMods.globalSkillXpPct = 100;
    const boosted = [...currentCombatMethods(snap, config, boostedMods)].find(
      (method) => method.id === attack!.id
    );
    expect(boosted).toBeDefined();
    expect(boosted!.xp["melvorD:Attack"]).toBeCloseTo(attack!.xp["melvorD:Attack"]! * 2, 6);
  });

  it("uses renewable current Fishing/Cooking food in combat and keeps a distinct bank-food variant", () => {
    const snap = makeCombatSnapshot();
    snap.dungeons = {};
    snap.strongholds = {};
    snap.skills["melvorD:Fishing"] = {
      ...makeSkill("melvorD:Fishing", "Fishing", 80, 1_000_000, false),
      hasMastery: true,
      masteryActions: [
        {
          id: "melvorD:Raw_Shark",
          name: "Raw Shark",
          levelReq: 70,
          masteryLevel: 1,
          masteryXp: 0,
          baseIntervalMs: 11000,
          baseXp: 110,
          productId: "melvorD:Raw_Shark",
          productQty: 1,
          inputs: [],
        },
      ],
    };
    snap.skills["melvorD:Cooking"] = {
      ...makeSkill("melvorD:Cooking", "Cooking", 90, 5_000_000, false),
      hasMastery: true,
      masteryActions: [
        {
          id: "melvorD:Whale",
          name: "Whale",
          levelReq: 1,
          masteryLevel: 1,
          masteryXp: 0,
          baseIntervalMs: 3000,
          baseXp: 100,
          productId: "melvorD:Whale",
          productQty: 1,
          healsFor: 48,
          inputs: [{ itemId: "melvorD:Raw_Whale", quantity: 1 }],
        },
        {
          id: "melvorD:Shark",
          name: "Shark",
          levelReq: 70,
          masteryLevel: 1,
          masteryXp: 0,
          baseIntervalMs: 3000,
          baseXp: 100,
          productId: "melvorD:Shark",
          productQty: 1,
          healsFor: 20,
          inputs: [{ itemId: "melvorD:Raw_Shark", quantity: 1 }],
        },
      ],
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
    snap.items["melvorD:Whale"] = {
      id: "melvorD:Whale",
      name: "Whale",
      discovered: true,
      bankQty: 1000,
      equipped: false,
      sellsForGp: 100,
      type: "Food",
      category: "Cooking",
      sources: [],
    };
    snap.items["melvorD:Raw_Shark"] = {
      id: "melvorD:Raw_Shark",
      name: "Raw Shark",
      discovered: false,
      bankQty: 0,
      equipped: false,
      sellsForGp: 50,
      type: "Fish",
      category: "Fishing",
      sources: [],
    };
    snap.items["melvorD:Shark"] = {
      id: "melvorD:Shark",
      name: "Shark",
      discovered: false,
      bankQty: 0,
      equipped: false,
      sellsForGp: 600,
      type: "Food",
      category: "Cooking",
      sources: [],
    };
    snap.monsters["melvorF:Aeris"] = {
      ...snap.monsters["melvorF:Aeris"]!,
      maxHit: 300,
      specialSummary: undefined,
    };
    for (const action of snap.skills["melvorD:Cooking"]!.masteryActions) action.successChancePct = 90;
    const methods = [...currentCombatMethods(snap, DEFAULT_ESTIMATOR_CONFIG)].filter(
      (method) => method.sourceKind === "monster" && method.sourceId === "melvorF:Aeris"
    );
    const attack = methods.find(
      (method) => method.id.includes(":attack:") && !method.id.includes(":bank-food")
    );
    expect(attack).toBeDefined();
    expect(attack!.inputs["melvorD:Shark"]).toBeGreaterThan(0);
    expect(attack!.inputs["melvorD:Whale"]).toBeUndefined();
    const bank = methods.find(
      (method) => method.id.includes(":attack:") && method.id.includes(":bank-food")
    );
    expect(bank).toBeDefined();
    expect(bank!.inputs["melvorD:Whale"]).toBeGreaterThan(0);
    expect(bank!.inputs["melvorD:Shark"]).toBeUndefined();
  });

  it("emits a distinct owned baseline preset only when optional supplies change consumption or setup", () => {
    const config = { ...DEFAULT_ESTIMATOR_CONFIG, allowManualBossClears: true };
    const snap = makeSafeTargetSnapshot();
    addOptionalCombatSupplies(snap);
    const methods = [...currentCombatMethods(snap, config)];
    const optimized = methods.find(
      (method) => method.id === "combat:monster:melvorF:Target:attack:safe"
    );
    expect(optimized).toBeDefined();
    expect(optimized!.inputs["melvorD:Bones"]).toBeGreaterThan(0);
    expect(optimized!.inputs["melvorF:Diamond_Luck_Potion_IV"]).toBeUndefined();
    expect(optimized!.setup.some((line) => line.startsWith("Potion:"))).toBe(false);
    expect(optimized!.inputs["melvorF:Summoning_Familiar_Minotaur"]).toBeGreaterThan(0);

    const baseline = methods.find(
      (method) => method.id === "combat:monster:melvorF:Target:attack:safe:baseline"
    );
    expect(baseline).toBeDefined();
    expect(baseline!.id).not.toBe(optimized!.id);
    expect(baseline!.inputs["melvorD:Bones"]).toBeUndefined();
    expect(baseline!.inputs["melvorF:Diamond_Luck_Potion_IV"]).toBeUndefined();
    expect(baseline!.inputs["melvorF:Summoning_Familiar_Minotaur"]).toBeUndefined();
    expect(baseline!.inputs["melvorD:Whale"]).toBeGreaterThan(0);
    expect(baseline!.setup.some((line) => line.startsWith("Prayers:"))).toBe(false);
    expect(baseline!.setup.some((line) => line.startsWith("Potion:"))).toBe(false);
    expect(baseline!.setup.some((line) => line.startsWith("Familiar:"))).toBe(false);

    const plain = makeSafeTargetSnapshot();
    const plainMethods = [...currentCombatMethods(plain, config)];
    expect(
      plainMethods.some((method) => method.id === "combat:monster:melvorF:Target:attack:safe")
    ).toBe(true);
    expect(plainMethods.some((method) => method.id.includes(":baseline"))).toBe(false);
  });

  it("preserves each monster's methods when encounters share owned combat presets", () => {
    const config = { ...DEFAULT_ESTIMATOR_CONFIG, allowManualBossClears: true };
    const snap = makeSafeTargetSnapshot();
    addOptionalCombatSupplies(snap);
    const target = snap.monsters["melvorF:Target"]!;
    const tougherTarget = {
      ...target,
      id: "melvorF:Tougher_Target",
      name: "Tougher Target",
      maxHitpoints: target.maxHitpoints * 2,
    };
    snap.monsters[tougherTarget.id] = tougherTarget;

    const methods = [...currentCombatMethods(snap, config)];
    for (const monster of [target, tougherTarget]) {
      const together = methods.filter(
        (method) => method.sourceKind === "monster" && method.sourceId === monster.id
      );
      const alone = [
        ...currentCombatMethods({ ...snap, monsters: { [monster.id]: monster } }, config),
      ].filter((method) => method.sourceKind === "monster");

      expect(together.some((method) => (method.xp["melvorD:Attack"] ?? 0) > 0), monster.id).toBe(true);
      expect(together, monster.id).toEqual(alone);
    }
  });

  it("emits a basic ownable Prayer preset using renewable safe ordinary bones and allowed prayers only", () => {
    const config = { ...DEFAULT_ESTIMATOR_CONFIG, allowManualBossClears: true };
    const snap = makeSafeTargetSnapshot();
    addOptionalCombatSupplies(snap);
    const target = snap.monsters["melvorF:Target"]!;
    snap.monsters["melvorF:Cow"] = {
      ...target,
      id: "melvorF:Cow",
      name: "Cow",
      combatLevel: 2,
      maxHitpoints: 100,
      maxHit: 1,
      dropItems: [{ itemId: "melvorD:Bones", probability: 1, quantity: 1 }],
    };
    snap.items["melvorD:Bones"] = {
      ...snap.items["melvorD:Bones"]!,
      discovered: false,
      bankQty: 0,
      sources: [
        {
          kind: "monster",
          sourceId: "melvorF:Cow",
          sourceName: "Cow",
          probability: 1,
          quantity: 1,
        },
      ],
    };
    snap.items["melvorD:Dragon_Bones"] = {
      ...snap.items["melvorD:Bones"]!,
      id: "melvorD:Dragon_Bones",
      name: "Dragon Bones",
      discovered: true,
      bankQty: 0,
      sources: [],
    };
    snap.combatCatalog!.prayers.push({
      ...snap.combatCatalog!.prayers[0]!,
      id: "melvorD:Forbidden_Prayer",
      name: "Forbidden Prayer",
      level: 95,
      meleeMaxHitPct: 100,
    });

    const methods = [...currentCombatMethods(snap, config)];
    const optimized = methods.find(
      (method) => method.id === "combat:monster:melvorF:Target:attack:safe"
    );
    expect(optimized?.inputs["melvorD:Dragon_Bones"]).toBeGreaterThan(0);
    const baseline = methods.find(
      (method) => method.id === "combat:monster:melvorF:Target:attack:safe:baseline"
    );
    expect(baseline?.inputs["melvorD:Bones"]).toBeUndefined();
    const basic = methods.find(
      (method) => method.id === "combat:monster:melvorF:Target:attack:safe:basic-prayer"
    );
    expect(basic).toBeDefined();
    expect(basic!.inputs["melvorD:Bones"]).toBeGreaterThan(0);
    expect(basic!.inputs["melvorD:Dragon_Bones"]).toBeUndefined();
    expect(basic!.inputs["melvorF:Diamond_Luck_Potion_IV"]).toBeUndefined();
    expect(basic!.inputs["melvorF:Summoning_Familiar_Minotaur"]).toBeUndefined();
    expect(basic!.setup.some((line) => line === "Prayers: Piety")).toBe(true);
    expect(basic!.setup.some((line) => line.includes("Forbidden Prayer"))).toBe(false);
    expect(basic!.setup.some((line) => line.startsWith("Potion:"))).toBe(false);
    expect(basic!.setup.some((line) => line.startsWith("Familiar:"))).toBe(false);

    snap.monsters["melvorF:Giant"] = {
      ...target,
      id: "melvorF:Giant",
      name: "Giant",
      combatLevel: 30,
      maxHitpoints: 500,
      maxHit: 10,
      dropItems: [{ itemId: "melvorD:Big_Bones", probability: 1, quantity: 1 }],
    };
    snap.items["melvorD:Big_Bones"] = {
      ...snap.items["melvorD:Bones"]!,
      id: "melvorD:Big_Bones",
      name: "Big Bones",
      sources: [
        {
          kind: "monster",
          sourceId: "melvorF:Giant",
          sourceName: "Giant",
          probability: 1,
          quantity: 1,
        },
      ],
    };
    const upgraded = [...currentCombatMethods(snap, config)].find(
      (method) => method.id === "combat:monster:melvorF:Target:attack:safe:basic-prayer"
    );
    expect(upgraded?.inputs["melvorD:Big_Bones"]).toBeGreaterThan(0);
    expect(upgraded?.inputs["melvorD:Bones"]).toBeUndefined();
  });

  it("uses a basic owned spell variant with exact rune inputs when the optimized spell is unrenewable", () => {
    const snap = makeSafeTargetSnapshot();
    snap.items["melvorD:Blood_Rune"] = {
      id: "melvorD:Blood_Rune",
      name: "Blood Rune",
      discovered: true,
      bankQty: 50,
      equipped: false,
      sellsForGp: 50,
      type: "Rune",
      category: "Runecrafting",
      sources: [],
    };
    snap.skills["melvorD:Runecrafting"] = makeSkill(
      "melvorD:Runecrafting",
      "Runecrafting",
      99,
      13_000_000,
      false
    );
    for (const [id, name] of [
      ["melvorD:Air_Rune", "Air Rune"],
      ["melvorD:Mind_Rune", "Mind Rune"],
    ] as const) {
      snap.items[id] = {
        id,
        name,
        discovered: false,
        bankQty: 0,
        equipped: false,
        sellsForGp: 1,
        type: "Rune",
        category: "Runecrafting",
        sources: [
          {
            kind: "skill",
            sourceId: "melvorD:Runecrafting",
            sourceName: `Runecrafting: ${name}`,
            probability: 1,
            quantity: 1,
            requiresSkillId: "melvorD:Runecrafting",
            requiresLevel: 1,
          },
        ],
      };
    }
    snap.combatCatalog!.spells.push({
      id: "melvorD:WindStrike",
      name: "Wind Strike",
      level: 1,
      maxHit: 5,
      allowDamageModifiers: true,
      runesPerCast: [
        { itemId: "melvorD:Air_Rune", quantity: 2 },
        { itemId: "melvorD:Mind_Rune", quantity: 1 },
      ],
    });

    const config = { ...DEFAULT_ESTIMATOR_CONFIG, allowManualBossClears: true };
    const magicMethods = [...currentCombatMethods(snap, config)].filter(
      (method) =>
        method.sourceKind === "monster" &&
        method.sourceId === "melvorF:Target" &&
        method.id.includes(":magic:")
    );
    const optimized = magicMethods.find(
      (method) => method.id === "combat:monster:melvorF:Target:magic:safe"
    );
    expect(optimized).toBeDefined();
    expect(optimized!.setup).toContain("Spell: Water Surge");
    expect(optimized!.inputs["melvorD:Blood_Rune"]).toBeGreaterThan(0);

    const basic = magicMethods.find(
      (method) => method.id === "combat:monster:melvorF:Target:magic:safe:baseline"
    );
    expect(basic).toBeDefined();
    expect(basic!.setup).toContain("Spell: Wind Strike");
    expect(basic!.inputs["melvorD:Air_Rune"]).toBeGreaterThan(0);
    expect(basic!.inputs["melvorD:Mind_Rune"]).toBeGreaterThan(0);
    expect(basic!.inputs["melvorD:Blood_Rune"]).toBeUndefined();
    expect(basic!.inputs["unresolved:runes"]).toBeUndefined();
    expect(basic!.inputs["melvorD:Air_Rune"]).toBeCloseTo(
      2 * basic!.inputs["melvorD:Mind_Rune"]!,
      8
    );
  });

  it("refreshes a basic spell alternative when a noncombat rune-source level crosses and leaves unrelated skill updates alone", () => {
    const snap = makeSafeTargetSnapshot();
    snap.items["melvorD:Blood_Rune"] = {
      id: "melvorD:Blood_Rune",
      name: "Blood Rune",
      discovered: true,
      bankQty: 50,
      equipped: false,
      sellsForGp: 50,
      type: "Rune",
      category: "Runecrafting",
      sources: [],
    };
    snap.skills["melvorD:Runecrafting"] = makeSkill(
      "melvorD:Runecrafting",
      "Runecrafting",
      9,
      xpForLevel(9),
      false
    );
    snap.skills["melvorD:Smithing"] = makeSkill("melvorD:Smithing", "Smithing", 1, 0, false);
    for (const [id, name] of [
      ["melvorD:Air_Rune", "Air Rune"],
      ["melvorD:Mind_Rune", "Mind Rune"],
    ] as const) {
      snap.items[id] = {
        id,
        name,
        discovered: false,
        bankQty: 0,
        equipped: false,
        sellsForGp: 1,
        type: "Rune",
        category: "Runecrafting",
        sources: [
          {
            kind: "skill",
            sourceId: "melvorD:Runecrafting",
            sourceName: `Runecrafting: ${name}`,
            probability: 1,
            quantity: 1,
            requiresSkillId: "melvorD:Runecrafting",
            requiresLevel: 10,
          },
        ],
      };
    }
    snap.combatCatalog!.spells.push({
      id: "melvorD:WindStrike",
      name: "Wind Strike",
      level: 1,
      maxHit: 5,
      allowDamageModifiers: true,
      runesPerCast: [
        { itemId: "melvorD:Air_Rune", quantity: 2 },
        { itemId: "melvorD:Mind_Rune", quantity: 1 },
      ],
    });

    const config = { ...DEFAULT_ESTIMATOR_CONFIG, allowManualBossClears: true };
    const factory = createCapeLedger(snap, buildCurrentMethods(snap, config), config);
    const state = factory.initial();
    const basicId = "combat:monster:melvorF:Target:magic:safe:baseline";
    expect(state.rate.methods.candidates.find((method) => method.id === basicId)).toBeUndefined();
    expect(
      state.rate.methods.candidates.find(
        (method) => method.id === "combat:monster:melvorF:Target:magic:safe"
      )?.setup
    ).toContain("Spell: Water Surge");

    state.xp["melvorD:Runecrafting"] = xpForLevel(10);
    for (const _ of factory.refresh(state, undefined, false)) {
      // Equality does not unlock level 10.
    }
    expect(state.rate.methods.candidates.find((method) => method.id === basicId)).toBeUndefined();
    state.xp["melvorD:Runecrafting"] += 0.25;
    for (const _ of factory.refresh(state, undefined, false)) {
      // Resume the current-methods job until completion.
    }
    const basic = state.rate.methods.candidates.find((method) => method.id === basicId);
    expect(basic?.setup).toContain("Spell: Wind Strike");
    expect(basic?.inputs["melvorD:Air_Rune"]).toBeGreaterThan(0);
    expect(basic?.inputs["melvorD:Mind_Rune"]).toBeGreaterThan(0);
    expect(basic?.inputs["melvorD:Blood_Rune"]).toBeUndefined();
    expect(state.rate.levels["melvorD:Runecrafting"]).toBe(10);

    const combatBefore = state.rate.methods.candidates.find((method) => method.id === basicId);
    state.xp["melvorD:Smithing"] = xpForLevel(99) + 0.25;
    for (const _ of factory.refresh(state, undefined, false)) {
      // Resume the current-methods job until completion.
    }
    expect(state.rate.levels["melvorD:Smithing"]).toBe(99);
    expect(state.rate.methods.candidates.find((method) => method.id === basicId)).toBe(combatBefore);
  });

  it("adds modeled earned gear to owned loadouts while stock remains and drops it when consumed", () => {
    const snap = makeSafeTargetSnapshot();
    snap.dungeons = {
      "melvorD:Volcanic_Cave": {
        id: "melvorD:Volcanic_Cave",
        name: "Volcanic Cave",
        completions: 1,
        monsterIds: [],
        isGatekeeper: true,
      },
    };
    snap.combatCatalog!.equipment["melvorD:Gate_Blade"] = makeGear(
      "melvorD:Gate_Blade",
      "melvorD:Weapon",
      {
        name: "Gate Blade",
        attackType: "melee",
        attackSpeedMs: 2000,
        stabAttackBonus: 400,
        slashAttackBonus: 400,
        meleeStrengthBonus: 800,
      }
    );
    snap.items["melvorD:Gate_Blade"] = {
      id: "melvorD:Gate_Blade",
      name: "Gate Blade",
      discovered: false,
      bankQty: 0,
      equipped: false,
      sellsForGp: 0,
      type: "Weapon",
      category: "Combat",
      sources: [],
    };
    snap.combatCatalog!.equipment["melvorD:Dungeon_Blade"] = makeGear(
      "melvorD:Dungeon_Blade",
      "melvorD:Weapon",
      {
        name: "Dungeon Blade",
        attackType: "melee",
        attackSpeedMs: 2000,
        stabAttackBonus: 500,
        slashAttackBonus: 500,
        meleeStrengthBonus: 1200,
        dungeonReqId: "melvorD:Volcanic_Cave",
        dungeonReqCount: 2,
      }
    );
    snap.combatCatalog!.ownedEquipmentIds.push("melvorD:Dungeon_Blade");
    const originalOwned = [...snap.combatCatalog!.ownedEquipmentIds];

    const config = { ...DEFAULT_ESTIMATOR_CONFIG, allowManualBossClears: true };
    const factory = createCapeLedger(snap, buildCurrentMethods(snap, config), config);
    const state = factory.initial();
    const attackId = "combat:monster:melvorF:Target:attack:safe";
    expect(
      state.rate.methods.candidates.find((method) => method.id === attackId)?.setup.join("\n")
    ).not.toContain("Dungeon Blade");
    expect(
      state.rate.methods.candidates.find((method) => method.id === attackId)?.setup.join("\n")
    ).not.toContain("Gate Blade");

    state.stock["melvorD:Gate_Blade"] = 1;
    for (const _ of factory.refresh(state, undefined, false)) {
      // Resume the current-methods job until completion.
    }
    expect(
      state.rate.methods.candidates.find((method) => method.id === attackId)?.setup
    ).toContain("Weapon: Gate Blade");
    expect(state.rate.snapshot.combatCatalog?.ownedEquipmentIds).toEqual([
      ...originalOwned,
      "melvorD:Gate_Blade",
    ]);

    state.stock["melvorD:Gate_Blade"] = 0;
    for (const _ of factory.refresh(state, undefined, false)) {
      // Resume the current-methods job until completion.
    }
    expect(
      state.rate.methods.candidates.find((method) => method.id === attackId)?.setup.join("\n")
    ).not.toContain("Gate Blade");
    expect(state.rate.snapshot.combatCatalog?.ownedEquipmentIds).toEqual(originalOwned);

    state.clears["melvorD:Volcanic_Cave"] = 2;
    for (const _ of factory.refresh(state, undefined, false)) {
      // Resume the current-methods job until completion.
    }
    expect(
      state.rate.methods.candidates.find((method) => method.id === attackId)?.setup
    ).toContain("Weapon: Dungeon Blade");
    expect(state.rate.snapshot.dungeons["melvorD:Volcanic_Cave"]?.completions).toBe(2);
  });

  it("does not offer repeat combat with unknown food upkeep", () => {
    const snap = makeCombatSnapshot();
    snap.dungeons = {};
    snap.strongholds = {};
    snap.skills = Object.fromEntries(
      Object.entries(snap.skills).filter(([id]) => id !== "melvorD:Cooking")
    );
    snap.items = {};
    const monster = snap.monsters["melvorF:Aeris"]!;
    snap.monsters = {
      "melvorF:Aeris": {
        ...monster,
        maxHit: 30,
        specialSummary: undefined,
      },
    };
    const fight = evaluateBestMonsterFight({
      snapshot: snap, monster: snap.monsters["melvorF:Aeris"]!, mods: emptySimModifiers(),
      progressionMode: "owned", forcedStyle: "melee",
    });
    expect(fight.isIdleSafe).toBe(true);
    expect(fight.foodHpPerHour).toBeGreaterThan(0);
    const methods = [...currentCombatMethods(snap, { ...DEFAULT_ESTIMATOR_CONFIG, allowManualBossClears: true })];
    expect(methods.some(
      (method) => method.sourceId === "melvorF:Aeris" && method.id.includes(":attack:")
    )).toBe(false);
  });

  it("offers an idle-safe repeat variant but not a viable manual variant", () => {
    const snap = makeSafeTargetSnapshot();
    snap.dungeons = {};
    snap.strongholds = {};
    snap.combatCatalog!.equipment = {
      "melvorD:Offense_Blade": makeGear("melvorD:Offense_Blade", "melvorD:Weapon", {
        attackType: "melee",
        is2H: true,
        occupiesSlots: ["melvorD:Shield"],
        attackSpeedMs: 2200,
        slashAttackBonus: 300,
        meleeStrengthBonus: 1500,
      }),
      "melvorD:Defense_Blade": makeGear("melvorD:Defense_Blade", "melvorD:Weapon", {
        attackType: "melee",
        attackSpeedMs: 3000,
        slashAttackBonus: 10,
        meleeStrengthBonus: 20,
        damageReductionPct: 55,
      }),
      "melvorD:Defense_Board": makeGear("melvorD:Defense_Board", "melvorD:Shield", {
        meleeDefenceBonus: 60,
        damageReductionPct: 25,
      }),
    };
    snap.combatCatalog!.ownedEquipmentIds = [
      "melvorD:Offense_Blade",
      "melvorD:Defense_Blade",
      "melvorD:Defense_Board",
    ];
    const monster = snap.monsters["melvorF:Target"]!;
    snap.monsters = {
      "melvorF:TestFoe": {
        ...monster,
        id: "melvorF:TestFoe",
        name: "Test Foe",
        combatLevel: 300,
        maxHitpoints: 5000,
        maxHit: 500,
        attackType: "melee",
        evasionMelee: 5000,
        evasionRanged: 5000,
        evasionMagic: 5000,
        accuracy: 12000,
        specialSummary: {
          expectedDamageMultiplier: 1,
          peakRawHit: 500,
          hasDragonbreath: false,
          healPerTurnPct: 0,
          playerSkipRatio: 0,
        },
        dropItems: [],
      },
    };
    const mods = emptySimModifiers();
    const offense = buildVirtualCombatLoadout({ snapshot: snap, style: "melee", mods, progressionMode: "owned" });
    const manualFight = evaluateDetailedMonsterFight({ snapshot: snap, monster: snap.monsters["melvorF:TestFoe"]!, loadout: offense, mods });
    expect(offense.slots["melvorD:Weapon"]?.id).toBe("melvorD:Offense_Blade");
    expect(manualFight.isViable).toBe(true);
    expect(manualFight.isIdleSafe).toBe(false);
    const variants = [...currentCombatMethods(snap, { ...DEFAULT_ESTIMATOR_CONFIG, allowManualBossClears: true })]
      .filter((method) => method.sourceId === "melvorF:TestFoe" && method.id.includes(":attack:"));
    const safe = variants.find((method) => method.idleSafe);
    const manual = variants.find((method) => !method.idleSafe);
    expect(safe).toBeDefined();
    expect(manual).toBeUndefined();
    expect(
      [...currentCombatMethods(snap, { ...DEFAULT_ESTIMATOR_CONFIG, allowManualBossClears: false })]
        .some((method) => method.sourceId === "melvorF:TestFoe" && !method.idleSafe)
    ).toBe(false);
  });

  it("matches dungeon and stronghold source ids to drops, pet lookup and verified gates", () => {
    const snap = makeSafeTargetSnapshot();
    snap.strongholds = {};
    const monster = snap.monsters["melvorF:Target"]!;
    snap.monsters = {
      "melvorF:Foe": {
        ...monster,
        id: "melvorF:Foe",
        name: "Foe",
        combatLevel: 150,
        isBoss: false,
        canSlayer: false,
        maxHitpoints: 2000,
        maxHit: 120,
        evasionMelee: 4000,
        evasionRanged: 4000,
        evasionMagic: 4000,
        accuracy: 6000,
        specialSummary: undefined,
        dungeonId: "melvorD:Test_Dungeon",
        dropItems: [],
      },
    };
    snap.dungeons = {
      "melvorD:Test_Dungeon": {
        id: "melvorD:Test_Dungeon",
        name: "Test Dungeon",
        completions: 0,
        monsterIds: ["melvorF:Foe"],
        rewardChestId: "melvorF:Test_Chest",
        isGatekeeper: false,
      },
      "melvorF:Air_God_Dungeon": {
        id: "melvorF:Air_God_Dungeon",
        name: "Air God Dungeon",
        completions: 0,
        monsterIds: ["melvorF:Foe"],
        isGatekeeper: true,
      },
    };
    snap.strongholds = {
      "melvorF:Test_Stronghold": {
        id: "melvorF:Test_Stronghold",
        name: "Test Stronghold",
        monsterIds: ["melvorF:Foe"],
        superiorPassives: [{ modifierId: "melvorD:maxHit", value: 20 }],
        tierRequiredItems: {
          standard: [],
          augmented: [],
          superior: ["melvorF:Test_Requirement"],
        },
      },
    };
    snap.items["melvorF:Test_Chest"] = {
      id: "melvorF:Test_Chest",
      name: "Test Chest",
      discovered: false,
      bankQty: 0,
      equipped: false,
      sellsForGp: 0,
      type: "Chest",
      category: "Misc",
      sources: [
        {
          kind: "dungeon",
          sourceId: "melvorD:Test_Dungeon",
          sourceName: "Dungeon: Test Dungeon",
          probability: 1,
          quantity: 1,
        },
      ],
    };
    snap.items["melvorF:Test_Reward"] = {
      id: "melvorF:Test_Reward",
      name: "Test Reward",
      discovered: false,
      bankQty: 0,
      equipped: false,
      sellsForGp: 0,
      type: "Misc",
      category: "Misc",
      sources: [
        {
          kind: "stronghold",
          sourceId: "melvorF:Test_Stronghold",
          sourceName: "Stronghold (Superior): Test Stronghold",
          probability: 0.1,
          quantity: 1,
        },
      ],
    };
    snap.pets["melvorF:TestPet"] = {
      id: "melvorF:TestPet",
      name: "Test Pet",
      unlocked: false,
      acquiredBy: "Test Stronghold",
      sourceKind: "stronghold",
      sourceId: "melvorF:Test_Stronghold",
      weight: 250,
    };
    const config = { ...DEFAULT_ESTIMATOR_CONFIG, allowManualBossClears: true };
    let methods = [...currentCombatMethods(snap, config)];
    const dungeonMethods = methods.filter(
      (method) => method.sourceKind === "dungeon" && method.sourceId === "melvorD:Test_Dungeon"
    );
    expect(dungeonMethods.length).toBeGreaterThan(0);
    expect(dungeonMethods[0]!.outputs["melvorF:Test_Chest"]).toBeGreaterThan(0);
    expect(
      methods.some((method) => method.sourceKind === "monster" && method.sourceId === "melvorF:Foe")
    ).toBe(false);
    expect(methods.some((method) => method.sourceId === "melvorF:Air_God_Dungeon")).toBe(false);
    expect(
      methods.some(
        (method) => method.sourceKind === "stronghold" && method.sourceId === "melvorF:Test_Stronghold"
      )
    ).toBe(false);

    snap.dungeons["melvorD:Volcanic_Cave"] = {
      id: "melvorD:Volcanic_Cave",
      name: "Volcanic Cave",
      completions: 1,
      monsterIds: ["melvorF:Foe"],
      isGatekeeper: false,
    };
    snap.items["melvorF:Test_Requirement"] = {
      id: "melvorF:Test_Requirement",
      name: "Test Requirement",
      discovered: true,
      bankQty: 1,
      equipped: false,
      sellsForGp: 0,
      type: "Misc",
      category: "Misc",
      sources: [],
    };
    methods = [...currentCombatMethods(snap, config)];
    const strongholdMethods = methods.filter(
      (method) => method.sourceKind === "stronghold" && method.sourceId === "melvorF:Test_Stronghold"
    );
    expect(strongholdMethods.length).toBeGreaterThan(0);
    expect(strongholdMethods[0]!.outputs["melvorF:Test_Reward"]).toBeGreaterThan(0);
    const airGod = methods.filter(
      (method) => method.sourceKind === "dungeon" && method.sourceId === "melvorF:Air_God_Dungeon"
    );
    expect(airGod.length).toBeGreaterThan(0);
    expect(snap.pets["melvorF:TestPet"]!.sourceKind).toBe(strongholdMethods[0]!.sourceKind);
    expect(snap.pets["melvorF:TestPet"]!.sourceId).toBe(strongholdMethods[0]!.sourceId);
  });

  it("gates Slayer area requirements and excludes lethal manual fights", () => {
    const snap = makeSafeTargetSnapshot();
    snap.dungeons = {};
    snap.strongholds = {};
    const baseMonster = snap.monsters["melvorF:Target"]!;
    snap.monsters = {
      "melvorF:SlayerFoe": {
        ...baseMonster,
        id: "melvorF:SlayerFoe",
        name: "Slayer Foe",
        inSlayerArea: true,
        slayerLevelReq: 60,
        slayerAreaItemReq: "melvorD:Mirror_Shield",
        maxHitpoints: 2000,
        maxHit: 120,
        specialSummary: {
          expectedDamageMultiplier: 1,
          peakRawHit: 120,
          hasDragonbreath: false,
          healPerTurnPct: 0,
          playerSkipRatio: 0,
        },
        dropItems: [],
      },
    };
    const config = { ...DEFAULT_ESTIMATOR_CONFIG, allowManualBossClears: true };
    let methods = [...currentCombatMethods(snap, config)];
    expect(methods.some((method) => method.sourceId === "melvorF:SlayerFoe")).toBe(true);

    snap.combatCatalog!.ownedEquipmentIds = snap.combatCatalog!.ownedEquipmentIds.filter(
      (id) => id !== "melvorD:Mirror_Shield"
    );
    methods = [...currentCombatMethods(snap, config)];
    expect(methods.some((method) => method.sourceId === "melvorF:SlayerFoe")).toBe(false);

    snap.combatCatalog!.equipment["melvorF:Slayer_Skillcape"] = makeGear(
      "melvorF:Slayer_Skillcape",
      "melvorD:Cape",
      { bypassSlayerItems: true }
    );
    snap.combatCatalog!.ownedEquipmentIds.push("melvorF:Slayer_Skillcape");
    methods = [...currentCombatMethods(snap, config)];
    expect(methods.some((method) => method.sourceId === "melvorF:SlayerFoe")).toBe(true);

    snap.monsters["melvorF:SlayerFoe"] = {
      ...snap.monsters["melvorF:SlayerFoe"]!,
      maxHit: 5000,
      specialSummary: {
        ...snap.monsters["melvorF:SlayerFoe"]!.specialSummary!,
        peakRawHit: 5000,
      },
    };
    methods = [...currentCombatMethods(snap, config)];
    expect(methods.some((method) => method.sourceId === "melvorF:SlayerFoe")).toBe(false);
  });

  it("enumerates Slayer task tiers as random-target distributions with on-task XP, coins, costs and pet rolls", () => {
    const snap = makeSafeTargetSnapshot();
    snap.dungeons = {};
    snap.strongholds = {};
    snap.skills["melvorD:Slayer"] = makeSkill("melvorD:Slayer", "Slayer", 60, xpForLevel(60));
    const baseMonster = snap.monsters["melvorF:Target"]!;
    const taskMonster = (id: string, name: string, hp: number): MonsterSnapshot => ({
      ...baseMonster,
      id,
      name,
      canSlayer: true,
      maxHitpoints: hp,
      maxHit: 100,
      attackType: "melee",
      evasionMelee: 4000,
      evasionRanged: 4000,
      evasionMagic: 4000,
      accuracy: 6000,
      inSlayerArea: false,
      specialSummary: {
        expectedDamageMultiplier: 1,
        peakRawHit: 100,
        hasDragonbreath: false,
        healPerTurnPct: 0,
        playerSkipRatio: 0,
      },
      dropItems: [{ itemId: "melvorF:TaskDrop", probability: 1, quantity: 1 }],
    });
    snap.monsters = {
      "melvorF:FoeA": taskMonster("melvorF:FoeA", "Foe A", 2000),
      "melvorF:FoeB": taskMonster("melvorF:FoeB", "Foe B", 4000),
    };
    snap.combatCatalog!.slayerCategories = [
      {
        id: "melvorF:Normal",
        name: "Normal",
        levelReq: 25,
        currencyPercent: 10,
        monsterIds: ["melvorF:FoeA", "melvorF:FoeB"],
      },
      {
        id: "melvorF:Hard",
        name: "Hard",
        levelReq: 50,
        currencyPercent: 10,
        monsterIds: ["melvorF:FoeA"],
      },
      {
        id: "melvorF:Master",
        name: "Master",
        levelReq: 85,
        currencyPercent: 10,
        monsterIds: ["melvorF:FoeA"],
      },
      {
        id: "melvorF:Broken",
        name: "Broken",
        levelReq: 1,
        currencyPercent: 10,
        monsterIds: ["melvorF:FoeA"],
        filterUnavailable: true,
      },
    ];
    snap.items["melvorD:Bones"] = {
      id: "melvorD:Bones",
      name: "Bones",
      discovered: true,
      bankQty: 1000,
      equipped: false,
      sellsForGp: 5,
      type: "Bones",
      category: "Misc",
      sources: [],
    };
    const config = { ...DEFAULT_ESTIMATOR_CONFIG, allowManualBossClears: true };
    const methods = [...currentCombatMethods(snap, config)];
    const normal = methods.filter(
      (method) => method.sourceKind === "special" && method.sourceId === "melvorF:Normal"
    );
    const base = normal.find(
      (method) => method.id === "combat:slayer-task:melvorF:Normal:attack:safe"
    );
    expect(base).toBeDefined();
    expect(base!.name).toContain("random target");
    expect(base!.name).not.toContain("Foe A");
    expect(base!.setup.some((line) => line.includes("random target"))).toBe(true);
    expect(base!.setup.some((line) => line.includes("New task cost: 2000 Slayer Coins"))).toBe(true);
    expect(base!.firstBatchInputs?.["melvorD:SlayerCoins"]).toBe(2000);
    expect(base!.inputs["melvorD:SlayerCoins"]).toBeUndefined();
    expect(base!.outputs["melvorD:SlayerCoins"]).toBeCloseTo(42600, 4);
    expect(base!.xp["melvorD:Slayer"]).toBeCloseTo(42600, 4);
    expect(base!.xpTransitionBlocker).toMatch(/Random Slayer tasks/);
    expect(base!.outputs["melvorF:TaskDrop"]).toBeCloseTo(142, 4);
    expect(base!.skillPetRolls?.some((roll) => roll.skillId === "melvorD:Slayer" && roll.rolls > 0)).toBe(
      true
    );
    expect(
      base!.skillPetRolls?.some((roll) => roll.skillId === "melvorD:Prayer" && roll.rolls > 0)
    ).toBe(true);

    const extended = normal.find(
      (method) => method.id === "combat:slayer-task:melvorF:Normal:attack:extended:safe"
    );
    expect(extended).toBeDefined();
    expect(extended!.inputs["melvorD:SlayerCoins"]).toBe(800);
    expect(extended!.firstBatchInputs?.["melvorD:SlayerCoins"]).toBe(2800);
    expect(extended!.xp["melvorD:Slayer"]).toBeCloseTo(55800, 4);
    expect(methods.some((method) => method.sourceId === "melvorF:Master")).toBe(false);
    expect(methods.some((method) => method.sourceId === "melvorF:Broken")).toBe(false);
    expect(
      methods.some((method) => method.sourceId === "melvorF:Hard" && method.skillPetRolls?.some((roll) => roll.skillId === "melvorD:Slayer"))
    ).toBe(true);
  });

  it("blocks unknown cooking success and prices captured success rates diagnostically", () => {
    const cookingSnap = (masteryLevel: number, successChancePct?: number): CompletionSnapshot => {
      const s = makeCombatSnapshot();
      s.skills["melvorD:Cooking"] = {
        ...makeSkill("melvorD:Cooking", "Cooking", 95, 9_000_000, false),
        hasMastery: true,
        masteryActions: [
          {
            id: "melvorD:Whale",
            name: "Whale",
            levelReq: 95,
            masteryLevel,
            masteryXp: 0,
            baseIntervalMs: 3000,
            baseXp: 200,
            productId: "melvorD:Whale",
            productQty: 1,
            healsFor: 48,
            perfectChancePct: 0,
            successChancePct,
            inputs: [],
          },
        ],
      };
      return s;
    };
    const mods = emptySimModifiers();
    const grindCredit = { ...emptyCombatGrindCredit(), foodHpUsed: 1_000_000 };
    const unknown = simulateCombatCompletion({ snapshot: cookingSnap(1), mods, grindCredit });
    const low = simulateCombatCompletion({ snapshot: cookingSnap(1, 50), mods, grindCredit });
    const high = simulateCombatCompletion({ snapshot: cookingSnap(1, 90), mods, grindCredit });
    expect(unknown.blockers).toContain("Combat food, rune and prayer resupply rates are not individually verified.");
    expect(low.upkeepHours).toBeGreaterThan(0);
    expect(high.upkeepHours).toBeLessThan(low.upkeepHours);
  });
});

it.each(["boss", "idle-safe"] as const)("evaluates owned bleed weapons against the %s target", (target) => {
  const snapshot = makeCombatSnapshot();
  if (target === "idle-safe") snapshot.skills["melvorD:Strength"] = makeSkill("melvorD:Strength", "Strength", 1, 0);
  const monster = target === "boss" ? snapshot.monsters["melvorF:Aeris"]! : {
    ...snapshot.monsters["melvorF:Aeris"]!,
    isBoss: false,
    specialSummary: undefined,
    combatLevel: 80,
    maxHitpoints: 1500,
    maxHit: 100,
    evasionMelee: 2000,
    attackType: "ranged" as const,
  };
  // Wiki Module:GameData/data2 items and data3 attacks[melvorF:DeadlyCut].
  const weapon = (id: string, level: number, stats: Partial<CombatEquipmentItemSnapshot>) =>
    makeGear(id, "melvorD:Weapon", {
      attackType: "melee",
      skillReqs: [{ skillId: "melvorD:Attack", level }],
      ...stats,
    });
  const dragons = [
    weapon("melvorD:Dragon_Sword", 60, {
      attackSpeedMs: 2400, stabAttackBonus: 67, slashAttackBonus: 41, blockAttackBonus: 26, meleeStrengthBonus: 63,
    }),
    weapon("melvorD:Dragon_Scimitar", 60, {
      attackSpeedMs: 2400, stabAttackBonus: 8, slashAttackBonus: 67, blockAttackBonus: 8, meleeStrengthBonus: 66,
    }),
    weapon("melvorD:Dragon_2H_Sword", 60, {
      attackSpeedMs: 3600, stabAttackBonus: -4, slashAttackBonus: 115, blockAttackBonus: 115, meleeStrengthBonus: 167,
      is2H: true, occupiesSlots: ["melvorD:Shield"],
    }),
  ];
  const dagger = weapon("melvorF:Darksteel_Dagger", 80, {
    attackSpeedMs: 2200, stabAttackBonus: 60, slashAttackBonus: 30, blockAttackBonus: 60, meleeStrengthBonus: 50,
    specialAttacks: [coinSpecial({
      id: "melvorF:DeadlyCut",
      attackCount: 1,
      attackIntervalMs: 50,
      cantMiss: false,
      damageEntries: [{ kind: "Normal", minPct: 0, maxPct: 100, fixedValue: 0, roll: true, character: "Attacker" }],
    })],
  });
  snapshot.combatCatalog!.equipment = Object.fromEntries([...dragons, dagger].map((item) => [item.id, item]));
  const fight = (owned: CombatEquipmentItemSnapshot[]) => evaluateBestMonsterFight({
    snapshot: {
      ...snapshot,
      combatCatalog: { ...snapshot.combatCatalog!, ownedEquipmentIds: owned.map((item) => item.id) },
    },
    monster,
    mods: emptySimModifiers(),
    progressionMode: "owned",
  });
  const baseline = fight(dragons);
  const best = fight([...dragons, dagger]);
  expect(best.loadout.slots["melvorD:Weapon"]?.id).toBe(dagger.id);
  expect(best.secondsPerKill).toBeLessThan(baseline.secondsPerKill);
  const ineligible = evaluateBestMonsterFight({
    snapshot: {
      ...snapshot,
      skills: { ...snapshot.skills, "melvorD:Attack": makeSkill("melvorD:Attack", "Attack", 79, 0) },
      combatCatalog: { ...snapshot.combatCatalog!, ownedEquipmentIds: [...dragons, dagger].map((item) => item.id) },
    },
    monster,
    mods: emptySimModifiers(),
    progressionMode: "owned",
  });
  expect(ineligible.loadout.slots["melvorD:Weapon"]?.id).not.toBe(dagger.id);
});

describe("Combat Passive Slot", () => {
  const passive = "melvorD:Passive";
  const gloves = makeGear("melvorF:Spiked_Shell_Gloves", "melvorD:Gloves", {
    validSlots: ["melvorD:Gloves", passive],
    damageReductionPct: 8, meleeStrengthBonus: 10, slashAttackBonus: 13,
    meleeDefenceBonus: 13, magicDefenceBonus: -1,
  });
  const strongerGloves = makeGear("test:Gloves", "melvorD:Gloves", { damageReductionPct: 14 });

  function build(items: CombatEquipmentItemSnapshot[], progressionMode: "owned" | "milestone" = "owned") {
    const snapshot = makeCombatSnapshot();
    snapshot.combat.passiveSlotUnlocked = true;
    const weapon = snapshot.combatCatalog!.equipment["melvorD:Rune_Dagger"]!;
    const gear = [weapon, ...items];
    snapshot.combatCatalog!.equipment = Object.fromEntries(gear.map((item) => [item.id, item]));
    snapshot.combatCatalog!.ownedEquipmentIds = progressionMode === "owned" ? gear.map((item) => item.id) : [weapon.id];
    return buildVirtualCombatLoadout({ snapshot, style: "melee", mods: emptySimModifiers(), progressionMode });
  }

  it.each(["owned", "milestone"] as const)("counts Shell Gloves armour only in Gloves (%s)", (mode) => {
    const control = build([strongerGloves], mode);
    const pair = build([strongerGloves, gloves], mode);
    expect(pair.slots[passive]?.id).toBe(gloves.id);
    expect(pair.damageReductionPct).toBe(control.damageReductionPct);
    expect(pair.accuracy).toBe(control.accuracy);
    expect(pair.maxHit).toBe(control.maxHit);
    expect(pair.evasionMelee).toBe(control.evasionMelee);
    expect(pair.evasionMagic).toBe(control.evasionMagic);
    const ordinary = build([gloves], mode);
    expect(ordinary.damageReductionPct).toBe(8);
    expect(ordinary.maxHit).toBeGreaterThan(control.maxHit);
    expect(ordinary.slots[passive]).toBeUndefined();
  });

  it("ranks Guardian Amulet's resistance modifier above Shell Gloves' inactive armour", () => {
    const id = "melvorF:Guardian_Amulet";
    const raw = {
      id, namespace: "melvorF", validSlots: [{ id: "melvorD:Amulet" }, { id: passive }],
      modifiers: [
        { modifier: { id: "melvorD:flatResistance" }, value: 5, damageType: { id: "melvorD:Normal" } },
        { modifier: { id: "melvorD:attackInterval" }, value: 10 },
      ],
    };
    const captured = captureCompletionSnapshot({
      items: { equipment: { allObjects: [raw] } },
    } as unknown as Parameters<typeof captureCompletionSnapshot>[0]);
    const amulet = makeGear("test:Amulet", "melvorD:Amulet", { damageReductionPct: 6 });
    const control = build([strongerGloves, amulet]);
    const loadout = build([strongerGloves, amulet, gloves, captured.combatCatalog!.equipment[id]!]);
    expect(loadout.slots[passive]?.id).toBe(id);
    expect(loadout.damageReductionPct).toBe(control.damageReductionPct + 5);
    expect(loadout.attackSpeedMs).toBeGreaterThan(control.attackSpeedMs);
  });

  it("separates captured armour resistance from resistance modifiers on the same item", () => {
    const id = "melvorF:Test_Hybrid_Gloves";
    const raw = {
      id, namespace: "melvorF", validSlots: [{ id: "melvorD:Gloves" }, { id: passive }],
      equipmentStats: [{ key: "resistance", value: 8, damageType: { id: "melvorD:Normal" } }],
      modifiers: [{ modifier: { id: "melvorD:flatResistance" }, value: 5, damageType: { id: "melvorD:Normal" } }],
    };
    const captured = captureCompletionSnapshot({
      items: { equipment: { allObjects: [raw] } },
    } as unknown as Parameters<typeof captureCompletionSnapshot>[0]);
    const hybrid = captured.combatCatalog!.equipment[id]!;
    expect(build([hybrid]).damageReductionPct).toBe(13);
    const control = build([strongerGloves]);
    const pair = build([strongerGloves, hybrid]);
    expect(pair.slots[passive]?.id).toBe(id);
    expect(pair.damageReductionPct).toBe(control.damageReductionPct + 5);
  });

  it("keeps Shell Gloves' bleed ignore effect in the Passive slot", () => {
    const snapshot = makeCombatSnapshot();
    const monster: MonsterSnapshot = {
      ...snapshot.monsters["melvorF:Aeris"]!,
      maxHitpoints: 100_000,
      minHit: 100,
      maxHit: 100,
      attackIntervalMs: 3000,
      specialSummary: undefined,
      specialAttacks: [coinSpecial({ id: "melvorF:Ram", chance: 100, attackCount: 1 })],
    };
    const fight = (items: CombatEquipmentItemSnapshot[]) =>
      evaluateDetailedMonsterFight({
        snapshot, monster, loadout: build(items), mods: emptySimModifiers(),
      });
    expect(fight([strongerGloves, gloves]).foodHpPerHour).toBeLessThan(fight([strongerGloves]).foodHpPerHour);
  });

  it("applies Knight's Defender's conditional melee modifiers after removing its attack stats", () => {
    const defender = makeGear("melvorF:Knights_Defender", "melvorD:Shield", {
      validSlots: ["melvorD:Shield", passive], meleeStrengthBonus: 7, slashAttackBonus: 7,
    });
    const shield = makeGear("test:Shield", "melvorD:Shield", { damageReductionPct: 8 });
    const control = build([shield]);
    const loadout = build([shield, defender]);
    expect(loadout.slots[passive]?.id).toBe(defender.id);
    expect(loadout.accuracy).toBe(control.accuracy);
    expect(loadout.maxHit).toBe(control.maxHit);
    expect(loadout.evasionMelee - control.evasionMelee).toBe((90 + 9) * 7);
    expect(loadout.damageReductionPct).toBe(control.damageReductionPct - 3);
    expect(loadout.attackSpeedMs).toBe(control.attackSpeedMs - 100);
  });
});

describe("best-fight DOT candidates", () => {
  // Equipment, attacks and encounter IDs: wiki GameData/data2 items, data3 attacks and monsters.
  const weapon = makeGear("melvorD:Dragon_Scimitar", "melvorD:Weapon", {
    attackType: "melee", attackSpeedMs: 2400, slashAttackBonus: 67, meleeStrengthBonus: 66,
    skillReqs: [{ skillId: "melvorD:Attack", level: 60 }],
  });
  const topaz = makeGear("melvorD:Gold_Topaz_Ring", "melvorD:Ring", {
    validSlots: ["melvorD:Ring", "melvorD:Passive"],
  });
  const ring = makeGear("melvorF:Poison_Virulence_Ring", "melvorD:Ring", {
    validSlots: ["melvorD:Ring", "melvorD:Passive"], rangedAttackBonus: 17, rangedStrengthBonus: 17,
  });
  const fighter = makeGear("melvorF:Fighter_Ring", "melvorD:Ring", {
    slashAttackBonus: 18, meleeStrengthBonus: 18,
  });
  const terran = makeGear("melvorF:Terran_God_Gloves", "melvorD:Gloves", {
    slashAttackBonus: 11, meleeStrengthBonus: 9, meleeDefenceBonus: 11, damageReductionPct: 8,
  });
  const poisonGloves = makeGear("melvorF:Poison_Virulence_Gloves", "melvorD:Gloves", {
    validSlots: ["melvorD:Gloves", "melvorD:Passive"], rangedAttackBonus: 25, rangedStrengthBonus: 6,
    magicAttackBonus: -10, meleeDefenceBonus: 14, magicDefenceBonus: 25, damageReductionPct: 8,
    skillReqs: [{ skillId: "melvorD:Ranged", level: 85 }],
  });
  const monster = (snapshot: CompletionSnapshot): MonsterSnapshot => ({
    ...snapshot.monsters["melvorF:Aeris"]!,
    id: "melvorD:Spider",
    name: "Spider",
    isBoss: false,
    combatLevel: 80,
    attackType: "ranged",
    maxHitpoints: 9000,
    maxHit: 200,
    attackIntervalMs: 2100,
    specialSummary: undefined,
    specialAttacks: [coinSpecial({
      id: "melvorD:Venom", chance: 40, attackCount: 1, cantMiss: false,
      damageEntries: [{ kind: "MaxHit", minPct: 0, maxPct: 100, fixedValue: 0, roll: true, character: "Attacker" }],
    })],
  });
  const withGear = (gear: CombatEquipmentItemSnapshot[]) => {
    const snapshot = makeCombatSnapshot();
    snapshot.combatCatalog!.equipment = Object.fromEntries(gear.map((item) => [item.id, item]));
    snapshot.combatCatalog!.ownedEquipmentIds = gear.map((item) => item.id);
    return snapshot;
  };
  const best = (snapshot: CompletionSnapshot, target: MonsterSnapshot, style: "melee" | "ranged" | "magic" = "melee") =>
    evaluateBestMonsterFight({
      snapshot, monster: target, mods: emptySimModifiers(), progressionMode: "owned", forcedStyle: style,
    });

  it.each(["owned", "milestone"] as const)("retains a low-score poison ring in the easy-fight search (%s)", (progressionMode) => {
    const baseline = withGear([weapon, topaz]);
    const snapshot = withGear([weapon, topaz, ring]);
    // Two ordinary rings force the Pareto shortlist to choose, rather than keeping every item.
    for (const id of ["melvorF:Gold_Emerald_Ring", "melvorF:Gold_Diamond_Ring"]) {
      const item = makeGear(id, "melvorD:Ring", { validSlots: ["melvorD:Ring", "melvorD:Passive"] });
      baseline.combatCatalog!.equipment[id] = item;
      baseline.combatCatalog!.ownedEquipmentIds.push(id);
      snapshot.combatCatalog!.equipment[id] = item;
      snapshot.combatCatalog!.ownedEquipmentIds.push(id);
    }
    if (progressionMode === "milestone") {
      snapshot.combatCatalog!.ownedEquipmentIds = [weapon.id, topaz.id];
      baseline.combatCatalog!.ownedEquipmentIds = [weapon.id, topaz.id];
    }
    const target = monster(snapshot);
    const run = (snap: CompletionSnapshot) => evaluateBestMonsterFight({
      snapshot: snap, monster: target, mods: emptySimModifiers(), progressionMode, forcedStyle: "melee",
      levelOverrides: { "melvorD:Attack": 92, "melvorD:Strength": 92, "melvorD:Defence": 90,
        "melvorD:Hitpoints": 99, "melvorD:Ranged": 92, "melvorD:Magic": 92, "melvorD:Prayer": 90,
        "melvorD:Slayer": 1 },
    });
    const control = run(baseline);
    const selected = run(snapshot);
    expect(selected.isIdleSafe).toBe(true);
    expect(selected.loadout.slots["melvorD:Ring"]?.id).toBe(ring.id);
    expect(selected.secondsPerKill).toBeLessThan(control.secondsPerKill);
  });

  it("selects poison resistance in the passive slot when it saves food without slowing kills", () => {
    const baseline = withGear([weapon, fighter, topaz, terran]);
    const snapshot = withGear([weapon, fighter, topaz, terran, poisonGloves]);
    baseline.combat.passiveSlotUnlocked = true;
    snapshot.combat.passiveSlotUnlocked = true;
    const target = monster(snapshot);
    const control = best(baseline, target);
    const selected = best(snapshot, target);
    expect(control.loadout.slots["melvorD:Passive"]?.id).toBe(topaz.id);
    expect(selected.loadout.slots["melvorD:Gloves"]?.id).toBe(terran.id);
    expect(selected.loadout.slots["melvorD:Passive"]?.id).toBe(poisonGloves.id);
    expect(selected.secondsPerKill).toBeCloseTo(control.secondsPerKill);
    expect(selected.foodHpPerHour).toBeLessThan(control.foodHpPerHour);
  });

  it("evaluates unlocked burn spells against the ordinary best spell", () => {
    const baseline = withGear([makeGear("melvorF:Cloudburst_Staff", "melvorD:Weapon", {
      attackType: "magic", attackSpeedMs: 2600, magicAttackBonus: 40, magicDamageBonus: 25,
      is2H: true, occupiesSlots: ["melvorD:Shield"],
    })]);
    const fixed = (id: string, damage: number) => coinSpecial({
      id, attackCount: 1, attackIntervalMs: 50, cantMiss: false,
      damageEntries: [{ kind: "Fixed", fixedValue: damage, minPct: 0, maxPct: damage, roll: false, character: "Attacker" }],
    });
    // Isolate Burn's value over direct damage; Frostbite would also introduce a stun.
    const ordinary = {
      id: "melvorD:OrdinarySpell", name: "Ordinary spell", level: 90, maxHit: 150, allowDamageModifiers: false,
      runesPerCast: [],
    };
    const ignite = {
      id: "melvorF:Ignite", name: "Ignite", level: 82, maxHit: 68, allowDamageModifiers: false,
      requiresDungeonId: "melvorD:Volcanic_Cave", requiresDungeonCount: 100,
      specialAttack: fixed("melvorF:Ignite", 68), runesPerCast: [],
    };
    baseline.combatCatalog!.spells = [ordinary, ignite];
    const unlocked = {
      ...baseline,
      dungeons: { ...baseline.dungeons, "melvorD:Volcanic_Cave": {
        id: "melvorD:Volcanic_Cave", name: "Volcanic Cave", completions: 100, monsterIds: [], isGatekeeper: false,
      } },
    };
    const target = { ...monster(baseline), maxHitpoints: 20_000 };
    const control = best(baseline, target, "magic");
    const selected = best(unlocked, target, "magic");
    expect(control.loadout.spell?.id).toBe(ordinary.id);
    expect(selected.loadout.spell?.id).toBe(ignite.id);
    expect(selected.secondsPerKill).toBeLessThan(control.secondsPerKill);
  });

  it("requires matching arrows when evaluating the Poisoned Shortbow", () => {
    const crossbow = makeGear("melvorF:Dragon_Crossbow", "melvorD:Weapon", {
      attackType: "ranged", attackSpeedMs: 3200, ammoTypeRequired: 1,
      rangedAttackBonus: 65, rangedStrengthBonus: 102,
    });
    const bow = makeGear("melvorF:Poisoned_Shortbow", "melvorD:Weapon", {
      attackType: "ranged", attackSpeedMs: 2600, ammoTypeRequired: 0, is2H: true,
      occupiesSlots: ["melvorD:Shield"], rangedAttackBonus: 68, rangedStrengthBonus: 50,
      specialAttacks: [coinSpecial({
        id: "melvorF:PoisonedHit", attackCount: 1, cantMiss: false,
        damageEntries: [{ kind: "Normal", minPct: 90, maxPct: 90, fixedValue: 0, roll: true, character: "Attacker" }],
      })],
    });
    const bolts = makeGear("melvorF:Topaz_Bolts", "melvorD:Quiver", { ammoType: 1, rangedStrengthBonus: 65 });
    const arrows = makeGear("melvorD:Dragon_Arrows", "melvorD:Quiver", { ammoType: 0, rangedStrengthBonus: 60 });
    const noArrows = withGear([crossbow, bolts, bow]);
    const withArrows = withGear([crossbow, bolts, bow, arrows]);
    const target = monster(noArrows);
    const control = best(noArrows, target, "ranged");
    const selected = best(withArrows, target, "ranged");
    expect(control.loadout.slots["melvorD:Weapon"]?.id).toBe(crossbow.id);
    expect(selected.loadout.slots["melvorD:Weapon"]?.id).toBe(bow.id);
    expect(selected.loadout.slots["melvorD:Quiver"]?.id).toBe(arrows.id);
    expect(selected.secondsPerKill).toBeLessThan(control.secondsPerKill);
  });
});

describe("combat status and resistance boundaries", () => {
  const meleeBase = () => {
    const snapshot = makeCombatSnapshot();
    const mods = emptySimModifiers();
    return {
      snapshot,
      mods,
      base: buildVirtualCombatLoadout({ snapshot, style: "melee", mods, progressionMode: "owned" }),
    };
  };

  const afflictionFixture = (maxHitpoints: number) => {
    const { snapshot, mods, base } = meleeBase();
    const loadout = {
      ...base,
      attackSpeedMs: 2_000,
      damageReductionPct: 0,
      flatMaxHitpoints: 0,
      maxHitpointsPct: 0,
      protectFromStyle: undefined,
      lifestealPct: 0,
      summonDps: 0,
      slots: { "melvorD:Weapon": { ...base.slots["melvorD:Weapon"]!, specialAttacks: [] } },
    };
    return (id: string, additionalAfflictionChance?: number) =>
      evaluateDetailedMonsterFight({
        snapshot,
        monster: {
          ...snapshot.monsters["melvorF:Aeris"]!,
          id,
          attackType: "melee", accuracy: 45_000, minHit: 100, maxHit: 100,
          maxHitpoints,
          attackIntervalMs: 3_000, evasionMelee: 0, evasionRanged: 0, evasionMagic: 0,
          specialAttacks: undefined, specialSummary: undefined,
        },
        loadout, mods, additionalAfflictionChance,
      });
  };

  it.each([
    "melvorF:Bane",
    "melvorF:BaneInstrumentOfFear",
  ])("uses AfflictedMight's 50%% PostFirstAttack Affliction chance for %s", (id) => {
    const fight = afflictionFixture(10_000);
    const control = fight("test:Unafflicted");
    const suppliedHalf = fight("test:Unafflicted", 0.5);
    const bane = fight(id);
    expect(control.afflictionStacks).toEqual({ expectedLower: 0, expectedUpper: 0, reachable: 0 });
    expect(bane.afflictionStacks).toEqual(suppliedHalf.afflictionStacks);
    expect(bane.afflictionStacks.reachable).toBe(50);
    expect(bane.afflictionStacks.expectedLower).toBeGreaterThan(0);
    expect(bane.afflictionStacks.expectedUpper).toBeGreaterThanOrEqual(bane.afflictionStacks.expectedLower);
  });

  it("adds Bane and context Affliction chances before applying the shared stack ramp", () => {
    const fight = afflictionFixture(1_000);
    const bane = fight("melvorF:Bane");
    const baneAndHalf = fight("melvorF:Bane", 0.5);
    const suppliedOne = fight("test:Unafflicted", 1);
    expect(suppliedOne.afflictionStacks.expectedLower).toBeGreaterThan(bane.afflictionStacks.expectedLower);
    expect(baneAndHalf.afflictionStacks).toEqual(suppliedOne.afflictionStacks);
  });

  it("normalizes shared player special selection before self status rates", () => {
    const { snapshot, mods, base } = meleeBase();
    const weapon = base.slots["melvorD:Weapon"]!;
    const attack = (id: string, chance: number): SpecialAttackSpec =>
      coinSpecial({ id, chance, attackCount: 1, attackIntervalMs: 0, cantMiss: true, damageEntries: [] });
    const monster: MonsterSnapshot = {
      ...snapshot.monsters["melvorF:Aeris"]!,
      attackType: "melee", accuracy: 45_000, minHit: 100, maxHit: 100, maxHitpoints: 100_000,
      evasionMelee: 0, evasionRanged: 0, evasionMagic: 0,
      specialAttacks: undefined, specialSummary: undefined,
    };
    const stats = {
      ...base, attackSpeedMs: 2_000, evasionMelee: 45_000, evasionRanged: 45_000, evasionMagic: 45_000,
      lifestealPct: 0, summonDps: 0,
    };
    const control = evaluateDetailedMonsterFight({
      snapshot, monster, mods,
      loadout: { ...stats, slots: { "melvorD:Weapon": { ...weapon, specialAttacks: [attack("test:Plain", 100)] } } },
    });
    const split = evaluateDetailedMonsterFight({
      snapshot, monster, mods,
      loadout: {
        ...stats,
        slots: {
          "melvorD:Weapon": { ...weapon, specialAttacks: [attack("test:Plain", 100)] },
          "melvorD:Ring": makeGear("test:Swift_Ring", "melvorD:Ring", {
            specialAttacks: [attack("melvorD:SwiftAttack", 20)],
          }),
        },
      },
    });
    // 20% of a 120% shared roll is 1/6, not 20%. At 2s turns SwiftAttack's
    // two-turn uptime is 4/(4+12)=1/4, adding 3.75% evasion; against 45k
    // evasion the accuracy<evasion hit chance scales by 1/1.0375.
    expect(split.coinEvents.enemyHits / control.coinEvents.enemyHits).toBeCloseTo(1 / 1.0375, 3);
  });

  it("triggers Fighter Amulet only from qualifying individual landed hits", () => {
    const { snapshot, mods, base } = meleeBase();
    snapshot.numberMultiplier = 10;
    const amulet = makeGear("melvorF:Fighter_Amulet", "melvorD:Amulet");
    const monster = (overrides: Partial<MonsterSnapshot> = {}): MonsterSnapshot => ({
      ...snapshot.monsters["melvorF:Aeris"]!,
      attackType: "ranged", accuracy: 45_000, minHit: 350, maxHit: 350, maxHitpoints: 100_000,
      attackIntervalMs: 3_000, evasionMelee: 0, evasionRanged: 0, evasionMagic: 0,
      specialAttacks: undefined, specialSummary: undefined, ...overrides,
    });
    const fight = (
      withAmulet: boolean,
      target: MonsterSnapshot,
      protectChance?: number
    ) => evaluateDetailedMonsterFight({
      snapshot, monster: target, mods, maxHpOverride: 1_000,
      loadout: {
        ...base,
        attackSpeedMs: 2_000,
        flatMaxHitpoints: 0,
        maxHitpointsPct: 0,
        damageReductionPct: 0,
        evasionMelee: 0,
        evasionRanged: 90_000,
        evasionMagic: 90_000,
        protectFromStyle: protectChance === undefined ? undefined : "melee",
        protectChancePct: protectChance,
        lifestealPct: 0,
        summonDps: 0,
        slots: {
          "melvorD:Weapon": { ...base.slots["melvorD:Weapon"]!, specialAttacks: [] },
          ...(withAmulet ? { "melvorD:Amulet": amulet } : {}),
        },
      },
    });

    const control = fight(false, monster());
    const qualified = fight(true, monster());
    // Actual ranged hit chance is 25%; a 350 resisted hit exceeds 300 (30% of 1000).
    // Fighter's 25% proc rate on a 2-turn stun at 3s turns gives a 2p/(2p+1)=1/3 uptime.
    expect(qualified.coinEvents.enemyHits).toBeLessThan(control.coinEvents.enemyHits);
    expect(qualified.coinEvents.enemyHits / control.coinEvents.enemyHits).toBeGreaterThan(0.5);

    // Equality with 30% is not "over 30%".
    const exact = fight(true, monster({ minHit: 300, maxHit: 300 }));
    expect(exact.coinEvents.enemyHits).toBeCloseTo(control.coinEvents.enemyHits, 8);

    const twoHit = coinSpecial({
      id: "test:TwoHits", chance: 100, attackCount: 2, attackIntervalMs: 0, cantMiss: false,
      damageEntries: [{ kind: "Fixed", fixedValue: 20, minPct: 0, maxPct: 200, roll: false, character: "Attacker" }],
    });
    const multi = monster({ minHit: 0, maxHit: 0, specialAttacks: [twoHit] });
    // Each 200 resisted hit is below 300 even though the attack's total is 400.
    expect(fight(true, multi).coinEvents.enemyHits).toBeCloseTo(fight(false, multi).coinEvents.enemyHits, 8);

    // Protection 50% applies to the incoming style even when the prayer bypasses evasion.
    const protectedControl = fight(false, monster({ attackType: "melee" }), 50);
    const protectedFight = fight(true, monster({ attackType: "melee" }), 50);
    expect(protectedFight.coinEvents.enemyHits / protectedControl.coinEvents.enemyHits).toBeGreaterThan(0.4);
  });

  it("uses monster attack style, protection and cantMiss for status proc rates", () => {
    const statusFight = (options: {
      attackType: "melee" | "ranged";
      accuracy: number;
      evasionMelee: number;
      evasionRanged?: number;
      cantMiss: boolean;
      protectChance?: number;
    }) => {
      const { snapshot, mods, base } = meleeBase();
      const special = coinSpecial({
        id: "melvorF:FragileMind", chance: 100, attackCount: 1, attackIntervalMs: 0,
        cantMiss: options.cantMiss, damageEntries: [],
      });
      const monster: MonsterSnapshot = {
        ...snapshot.monsters["melvorF:Aeris"]!,
        attackType: options.attackType, accuracy: options.accuracy, minHit: 0, maxHit: 0,
        maxHitpoints: 100_000, attackIntervalMs: 3_000,
        evasionMelee: 0, evasionRanged: 0, evasionMagic: 0,
        specialAttacks: [special], specialSummary: undefined,
      };
      return evaluateDetailedMonsterFight({
        snapshot, monster, mods, maxHpOverride: 1_000,
        loadout: {
          ...base,
          attackSpeedMs: 2_000,
          damageReductionPct: 0,
          evasionMelee: options.evasionMelee,
          evasionRanged: options.evasionRanged ?? options.evasionMelee,
          evasionMagic: options.evasionMelee,
          protectFromStyle: options.protectChance === undefined ? undefined : "melee",
          protectChancePct: options.protectChance,
          lifestealPct: 0,
          summonDps: 0,
          slots: { "melvorD:Weapon": { ...base.slots["melvorD:Weapon"]!, specialAttacks: [] } },
        },
      });
    };

    // A ranged hit against 180k evasion (45k accuracy) is 25%, not the 100% melee-evasion result.
    const meleeThreat = statusFight({
      attackType: "melee", accuracy: 90_000, evasionMelee: 0, cantMiss: false,
    });
    const rangedThreat = statusFight({
      attackType: "ranged", accuracy: 90_000, evasionMelee: 0, evasionRanged: 180_000, cantMiss: false,
    });
    expect(meleeThreat.secondsPerKill).toBeGreaterThan(rangedThreat.secondsPerKill);

    // A guaranteed special still applies Fragile Mind despite almost zero ordinary accuracy.
    const guaranteed = statusFight({
      attackType: "melee", accuracy: 1, evasionMelee: 1e9, cantMiss: true,
    });
    const missable = statusFight({
      attackType: "melee", accuracy: 1, evasionMelee: 1e9, cantMiss: false,
    });
    expect(guaranteed.secondsPerKill).toBeGreaterThan(missable.secondsPerKill);

    // Protection cuts the special's proc rate from 100% to 50%.
    const unprotected = statusFight({
      attackType: "melee", accuracy: 90_000, evasionMelee: 0, cantMiss: false,
    });
    const protectedFight = statusFight({
      attackType: "melee", accuracy: 90_000, evasionMelee: 0, cantMiss: false, protectChance: 50,
    });
    expect(unprotected.secondsPerKill).toBeGreaterThan(protectedFight.secondsPerKill);
  });

  it("applies monster resistance debuffs to expected and worst-case incoming damage", () => {
    const { snapshot, mods, base } = meleeBase();
    const special = (id: string) => coinSpecial({
      id, chance: 100, attackCount: 1, attackIntervalMs: 0, cantMiss: true, damageEntries: [],
    });
    const monster = (id: string): MonsterSnapshot => ({
      ...snapshot.monsters["melvorF:Aeris"]!,
      attackType: "melee", accuracy: 1, minHit: 100, maxHit: 100, maxHitpoints: 100_000,
      attackIntervalMs: 3_000, evasionMelee: 0, evasionRanged: 0, evasionMagic: 0,
      specialAttacks: [special(id)], specialSummary: undefined,
    });
    const loadout = {
      ...base,
      attackSpeedMs: 2_000,
      damageReductionPct: 25,
      flatMaxHitpoints: 0,
      maxHitpointsPct: 0,
      protectFromStyle: undefined,
      lifestealPct: 0,
      summonDps: 0,
      slots: { "melvorD:Weapon": { ...base.slots["melvorD:Weapon"]!, specialAttacks: [] } },
    };
    const control = evaluateDetailedMonsterFight({ snapshot, monster: monster("test:Plain"), loadout, mods, maxHpOverride: 1000 });
    const weakened = evaluateDetailedMonsterFight({ snapshot, monster: monster("melvorF:SpikedTailWhip"), loadout, mods, maxHpOverride: 1000 });
    // Three player turns at 2s and a 1/3 proc rate give 6/(6+3)=2/3 uptime for -10% DR.
    const expectedUptime = 6 / (6 + 3);
    expect(weakened.incomingFactor).toBeCloseTo(1 - (25 - 10 * expectedUptime) / 100, 8);
    expect(weakened.worstIncomingFactor).toBeCloseTo(0.85, 8);
    expect(weakened.enemyMaxHitAfterDr).toBe(85);
    expect(control.incomingFactor).toBeCloseTo(0.75, 8);
    expect(weakened.foodHpPerHour).toBeGreaterThan(control.foodHpPerHour);
  });

  it("uses cap-based max HP for idle safety and effective HP for averages", () => {
    const { snapshot, mods, base } = meleeBase();
    snapshot.numberMultiplier = 10;
    snapshot.combat.autoEatThresholdPct = 15;
    const special = (id: string) => coinSpecial({
      id, chance: 100, attackCount: 1, attackIntervalMs: 0, cantMiss: true,
      damageEntries: [{ kind: "TargetMaxHP", minPct: 10, maxPct: 10, fixedValue: 0, roll: false, character: "Target" }],
    });
    const monster = (id: string): MonsterSnapshot => ({
      ...snapshot.monsters["melvorF:Aeris"]!,
      attackType: "melee", accuracy: 1, minHit: 0, maxHit: 0, maxHitpoints: 100_000,
      attackIntervalMs: 3_000, evasionMelee: 0, evasionRanged: 0, evasionMagic: 0,
      specialAttacks: [special(id)], specialSummary: undefined,
    });
    const loadout = {
      ...base,
      attackSpeedMs: 2_000,
      damageReductionPct: 0,
      flatMaxHitpoints: 0,
      maxHitpointsPct: 0,
      protectFromStyle: undefined,
      lifestealPct: 0,
      summonDps: 0,
      slots: { "melvorD:Weapon": { ...base.slots["melvorD:Weapon"]!, specialAttacks: [] } },
    };
    const affliction = evaluateDetailedMonsterFight({
      snapshot, monster: monster("melvorF:Desecration"), loadout, mods, maxHpOverride: 1000,
    });
    const control = evaluateDetailedMonsterFight({
      snapshot, monster: monster("test:PlainTargetHP"), loadout, mods, maxHpOverride: 1000,
    });
    // Affliction averages 25% max HP loss but can reach 50 stacks; 30% peak uses nominal HP.
    expect(affliction.autoEatThresholdHp).toBe(75);
    expect(control.autoEatThresholdHp).toBe(150);
    expect(affliction.enemyMaxHitAfterDr).toBe(100);
    expect(control.enemyMaxHitAfterDr).toBe(100);
    expect(affliction.isIdleSafe).toBe(false);
    expect(control.eligibility).toBe("unresolved");
    expect(control.safetyReason).toContain("Attack damage or effects");
    expect(affliction.foodHpPerHour).toBeLessThan(control.foodHpPerHour);
    expect(affliction.coinEvents.regenHealing / control.coinEvents.regenHealing).toBeCloseTo(0.7, 3);
  });
});

describe("Unknown Threat affliction bounds", () => {
  const unknownThreatFight = (params: {
    maxHitpoints: number;
    monsterAccuracy: number;
    playerEvasionMelee: number;
    withUnknownThreat?: boolean;
  }) => {
    const snapshot = makeCombatSnapshot();
    snapshot.combat.maxHitpoints = 1000;
    snapshot.combat.autoEatThresholdPct = 15;
    const mods = emptySimModifiers();
    const built = buildVirtualCombatLoadout({ snapshot, style: "melee", mods, progressionMode: "owned" });
    const loadout = {
      ...built,
      attackSpeedMs: 2_000,
      damageReductionPct: 0,
      flatMaxHitpoints: 0,
      maxHitpointsPct: 0,
      protectFromStyle: undefined,
      lifestealPct: 0,
      summonDps: 0,
      evasionMelee: params.playerEvasionMelee,
      slots: { "melvorD:Weapon": { ...built.slots["melvorD:Weapon"]!, specialAttacks: [] } },
    };
    const monster: MonsterSnapshot = {
      ...snapshot.monsters["melvorF:Aeris"]!,
      id: params.withUnknownThreat === false ? "test:Plain" : "test:UnknownThreat",
      attackType: "melee",
      accuracy: params.monsterAccuracy,
      minHit: 100,
      maxHit: 100,
      maxHitpoints: params.maxHitpoints,
      attackIntervalMs: 3_000,
      evasionMelee: 0,
      evasionRanged: 0,
      evasionMagic: 0,
      damageReductionPct: 0,
      specialAttacks: params.withUnknownThreat === false
        ? undefined
        : [coinSpecial({
            id: "melvorF:UnknownThreat",
            chance: 100,
            attackCount: 2,
            attackIntervalMs: 200,
            cantMiss: false,
            damageEntries: [],
          })],
      specialSummary: undefined,
    };
    return evaluateDetailedMonsterFight({
      snapshot, monster, loadout, mods,
    });
  };

  it("models one 5% PostFirstAttack roll per selected sequence with a landed-first bound", () => {
    const landed = unknownThreatFight({
      maxHitpoints: 5_000_000, monsterAccuracy: 45_000, playerEvasionMelee: 0,
    });
    const missing = unknownThreatFight({
      maxHitpoints: 5_000_000, monsterAccuracy: 0, playerEvasionMelee: 1_000,
    });
    const control = unknownThreatFight({
      maxHitpoints: 5_000_000, monsterAccuracy: 45_000, playerEvasionMelee: 0, withUnknownThreat: false,
    });
    expect(landed.afflictionStacks.expectedUpper).toBeCloseTo(landed.afflictionStacks.expectedLower, 8);
    expect(landed.afflictionStacks.expectedLower).toBeGreaterThan(0);
    expect(missing.afflictionStacks.expectedLower).toBe(0);
    expect(missing.afflictionStacks.expectedUpper).toBeCloseTo(landed.afflictionStacks.expectedUpper, 8);
    expect(landed.afflictionStacks.reachable).toBe(50);
    expect(missing.afflictionStacks.reachable).toBe(50);
    expect(control.afflictionStacks).toEqual({ expectedLower: 0, expectedUpper: 0, reachable: 0 });
  });

  it("ramps expected Affliction stacks with fight duration and uses the reachable 50-stack floor for safety", () => {
    const short = unknownThreatFight({
      maxHitpoints: 200, monsterAccuracy: 45_000, playerEvasionMelee: 0,
    });
    const long = unknownThreatFight({
      maxHitpoints: 5_000_000, monsterAccuracy: 45_000, playerEvasionMelee: 0,
    });
    const control = unknownThreatFight({
      maxHitpoints: 5_000_000, monsterAccuracy: 45_000, playerEvasionMelee: 0, withUnknownThreat: false,
    });
    expect(short.afflictionStacks.expectedLower).toBeGreaterThan(0);
    expect(short.afflictionStacks.expectedLower).toBeLessThan(25);
    expect(long.afflictionStacks.expectedLower).toBeGreaterThan(short.afflictionStacks.expectedLower);
    expect(long.afflictionStacks.expectedLower).toBeLessThanOrEqual(50);
    expect(long.autoEatThresholdHp).toBe(75);
    expect(control.autoEatThresholdHp).toBe(150);
    expect(long.enemyMaxHitAfterDr).toBe(100);
    expect(long.isIdleSafe).toBe(false);
    expect(control.isIdleSafe).toBe(true);
  });
});
