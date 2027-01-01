import { describe, expect, it } from "vitest";
import { buildVirtualCombatLoadout, estimateSlayerCoinsPerHour, evaluateBestMonsterFight, evaluateDetailedMonsterFight } from "./combat-sim.ts";
import { emptySimModifiers } from "./mastery-sim.ts";
import type {
  CombatEquipmentItemSnapshot,
  CompletionSnapshot,
  MonsterSnapshot,
  SkillSnapshot,
  SpecialAttackSpec,
} from "./types.ts";

const ENHANCEMENT_SLOTS = ["melvorD:Enhancement1", "melvorD:Enhancement2", "melvorD:Enhancement3"];

function makeSkill(id: string, name: string, level: number): SkillSnapshot {
  return {
    id,
    name,
    level,
    virtualLevel: level,
    xp: 13_034_431,
    unlocked: true,
    isCombat: true,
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

function makeSnapshot(
  equipment: Record<string, CombatEquipmentItemSnapshot>,
  ownedEquipmentIds: string[],
  spells: NonNullable<CompletionSnapshot["combatCatalog"]>["spells"] = []
): CompletionSnapshot {
  const monster: MonsterSnapshot = {
    id: "test:LowLevel_Monster",
    name: "Test Monster",
    combatLevel: 50,
    killCount: 0,
    isBoss: false,
    maxHitpoints: 50_000,
    attackType: "ranged",
    maxHit: 10,
    attackIntervalMs: 3000,
    evasionMelee: 30_000,
    evasionRanged: 30_000,
    evasionMagic: 30_000,
    accuracy: 100,
    damageReductionPct: 0,
    slayerLevelReq: 0,
    inSlayerArea: false,
    dropItems: [],
  };
  const skills: Record<string, SkillSnapshot> = {};
  for (const [id, name] of [
    ["melvorD:Attack", "Attack"],
    ["melvorD:Strength", "Strength"],
    ["melvorD:Defence", "Defence"],
    ["melvorD:Hitpoints", "Hitpoints"],
    ["melvorD:Ranged", "Ranged"],
    ["melvorD:Magic", "Magic"],
    ["melvorD:Prayer", "Prayer"],
    ["melvorD:Slayer", "Slayer"],
  ] as const) {
    skills[id] = makeSkill(id, name, 99);
  }
  return {
    gamemodeId: "melvorD:Standard",
    gamemodeName: "Standard",
    isHardcore: false,
    isSupportedMode: true,
    hasExpansionsActive: false,
    gp: 0,
    slayerCoins: 0,
    combat: {
      maxHitpoints: 9900,
      autoEatThresholdPct: 40,
      autoEatEfficiencyPct: 100,
      damageReductionPct: 0,
      attackIntervalMs: 2400,
      attackType: "melee",
      accuracy: 2000,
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
      ownedEquipmentIds,
      spells,
      prayers: [],
      slayerCategories: [],
    },
    skills,
    items: {},
    monsters: { [monster.id]: monster },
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
      skillLevelsCurrent: 0,
      skillLevelsMax: 0,
      masteryCurrent: 0,
      masteryMax: 0,
      itemsCurrent: 0,
      itemsMax: 0,
      monstersCurrent: 0,
      monstersMax: 0,
      petsCurrent: 0,
      petsMax: 0,
      totalPercent: 0,
    },
  };
}

const meleeWeapon = () =>
  makeGear("test:Melee_Weapon", "melvorD:Weapon", {
    attackType: "melee",
    attackSpeedMs: 2400,
    slashAttackBonus: 200,
    meleeStrengthBonus: 200,
  });

const superiorEnhancements = () => [
  makeGear("melvorF:Undead_Enhancement_Superior", "melvorD:Enhancement1", {
    validSlots: ENHANCEMENT_SLOTS,
    cantEquipWith: ["melvorF:Undead_Enhancement_1"],
    meleeMaxHitPct: 6,
  }),
  makeGear("melvorF:Magic_Enhancement_Superior", "melvorD:Enhancement1", {
    validSlots: ENHANCEMENT_SLOTS,
    magicMaxHitPct: 6,
    runePreservationPct: 4,
  }),
  makeGear("melvorF:Dragon_Enhancement_Superior", "melvorD:Enhancement1", {
    validSlots: ENHANCEMENT_SLOTS,
    damageToMonstersInAreaPct: 6,
  }),
  makeGear("melvorF:Gods_Enhancement_Superior", "melvorD:Enhancement1", {
    validSlots: ENHANCEMENT_SLOTS,
    damageReductionPct: 2,
    maxHitpointsPct: 4,
  }),
];

const special = (id: string, overrides: Partial<SpecialAttackSpec> = {}): SpecialAttackSpec => ({
  id,
  chance: 100,
  attackCount: 1,
  attackIntervalMs: 50,
  cantMiss: false,
  lifestealPct: 0,
  isDragonbreath: false,
  stunChance: 0,
  stunTurns: 0,
  healPct: 0,
  damageEntries: [
    { kind: "MaxHit", minPct: 100, maxPct: 100, fixedValue: 0, roll: true, character: "Attacker" },
  ],
  ...overrides,
});

describe("fight evidence eligibility", () => {
  it("uses observed HP floors and mixed bonuses while leaving unverified cases unresolved", () => {
    const weapon = meleeWeapon();
    const snapshot = makeSnapshot({ [weapon.id]: weapon }, [weapon.id]);
    snapshot.numberMultiplier = 10;
    snapshot.combat.baseMaxHitpoints = 100;
    snapshot.combat.maxHitpoints = 10;
    snapshot.skills["melvorD:Hitpoints"]!.level = 10;
    const monster = { ...snapshot.monsters["test:LowLevel_Monster"]!, maxHit: 3 };
    const mods = emptySimModifiers();
    const base = buildVirtualCombatLoadout({ snapshot, style: "melee", mods, progressionMode: "owned" });
    const fight = (flatMaxHitpoints: number, maxHitpointsPct = 0, maxHpOverride?: number) =>
      evaluateDetailedMonsterFight({
        snapshot, monster, mods, maxHpOverride,
        loadout: { ...base, flatMaxHitpoints, maxHitpointsPct },
      });

    expect(fight(-11).autoEatThresholdHp).toBe(4);
    expect(fight(-8).autoEatThresholdHp).toBe(8);
    expect(fight(-3).autoEatThresholdHp).toBe(28);
    expect(fight(-11).eligibility).toBe("idle");
    expect(fight(-11, 3).eligibility).toBe("unresolved");
    expect(fight(-2.5).eligibility).toBe("unresolved");
    const mixed = fight(3, 3, 990);
    expect(mixed.autoEatThresholdHp).toBe(420);
    expect(mixed.eligibility).toBe("idle");
    expect(fight(1, 3, 990).eligibility).toBe("unresolved");
    expect(fight(3, 3, 960).eligibility).toBe("unresolved");
  });

  it("keeps safe, unknown, mixed-HP and unpriced setups separate without penalizing time", () => {
    const weapon = meleeWeapon();
    const snapshot = makeSnapshot({ [weapon.id]: weapon }, [weapon.id]);
    const monster = snapshot.monsters["test:LowLevel_Monster"]!;
    const mods = emptySimModifiers();
    const loadout = buildVirtualCombatLoadout({
      snapshot, style: "melee", mods, progressionMode: "owned",
      ownedSupplies: { usePrayer: false },
    });
    const fight = (overrides: Partial<typeof loadout> = {}, foe: MonsterSnapshot = monster, allowManualClears = true) =>
      evaluateDetailedMonsterFight({ snapshot, monster: foe, loadout: { ...loadout, ...overrides }, mods, allowManualClears });
    expect(fight().eligibility).toBe("idle");
    expect(fight({ flatMaxHitpoints: 1, maxHitpointsPct: 3 }).eligibility).toBe("unresolved");
    expect(evaluateDetailedMonsterFight({ snapshot, monster, loadout, mods, maxHpOverride: 500 }).eligibility).toBe("unresolved");
    expect(fight({ potionChargesPerHour: 1 }).eligibility).toBe("unresolved");
    const unknown = { ...monster, specialAttacks: [special("test:Unverified")] };
    expect(fight({}, unknown).eligibility).toBe("unresolved");
    const sequence = {
      ...monster,
      maxHit: 1500,
      specialAttacks: [special("melvorD:Volley", { attackCount: 3 })],
    };
    expect(fight({ damageReductionPct: 0 }, sequence).eligibility).toBe("unresolved");
    const unknownWeapon = { ...weapon, specialAttacks: [special("test:UnverifiedPlayer")] };
    expect(fight({ slots: { ...loadout.slots, "melvorD:Weapon": unknownWeapon } }).eligibility).toBe("unresolved");
    const unsafe = { ...monster, maxHit: 5000 };
    expect(fight({}, unsafe).eligibility).toBe("unsafe");
    expect(fight({}, unsafe, false).secondsPerKill).toBe(fight({}, unsafe, true).secondsPerKill);
  });
});

describe("paired dungeon safety controls", () => {
  const fixed = (id: string, value: number, overrides: Partial<SpecialAttackSpec> = {}): SpecialAttackSpec =>
    special(id, {
      damageEntries: [{ kind: "Fixed", minPct: 0, maxPct: value, fixedValue: 0, roll: false, character: "Attacker" }],
      ...overrides,
    });

  const claws = () => fixed("melvorD:RazorSharpClaws", 52, {
    chance: 70, attackCount: 2, attackIntervalMs: 200,
  });
  const breath = () => fixed("melvorD:Dragonbreath", 6, {
    chance: 30, attackCount: 30, attackIntervalMs: 100, isDragonbreath: true, cantMiss: true,
  });
  const volley = () => special("melvorD:Volley", {
    chance: 30, attackCount: 3, attackIntervalMs: 200, cantMiss: true,
  });

  function control(level: number, style: "melee" | "ranged" | "magic", dr: number, hardcore = false) {
    const weapon = meleeWeapon();
    const snapshot = makeSnapshot({ [weapon.id]: weapon }, [weapon.id]);
    snapshot.numberMultiplier = 10;
    snapshot.gamemodeId = hardcore ? "melvorF:Hardcore" : "melvorD:Standard";
    snapshot.isHardcore = hardcore;
    snapshot.combat.baseMaxHitpoints = level * 10;
    snapshot.combat.maxHitpoints = level * 10;
    const mods = emptySimModifiers();
    const base = buildVirtualCombatLoadout({ snapshot, style: "melee", mods, progressionMode: "owned" });
    const loadout = { ...base, style, damageReductionPct: dr, flatMaxHitpoints: 0, maxHitpointsPct: 0 };
    const monster = snapshot.monsters["test:LowLevel_Monster"]!;
    const fight = (foe: Partial<MonsterSnapshot>) => evaluateDetailedMonsterFight({
      snapshot, mods, loadout, monster: { ...monster, specialSummary: undefined, ...foe },
    });
    return { snapshot, loadout, fight };
  }

  it("keeps the Zombie Leader unsafe at both Auto Eat I thresholds", () => {
    for (const level of [34, 35]) {
      const { snapshot, fight } = control(level, "magic", 3);
      snapshot.combat.autoEatThresholdPct = 20;
      expect(fight({ id: "melvorD:ZombieLeader", attackType: "melee", maxHit: 106 })).toMatchObject({
        enemyMaxHitAfterDr: 102, autoEatThresholdHp: level * 2, eligibility: "unsafe",
      });
    }
  });

  it("distinguishes the Kraken's 153 damage at levels 38 and 39", () => {
    for (const [level, eligibility] of [[38, "unsafe"], [39, "idle"]] as const) {
      const { fight } = control(level, "melee", 25);
      expect(fight({ id: "melvorD:TheKraken", attackType: "melee", maxHit: 204 })).toMatchObject({
        enemyMaxHitAfterDr: 153, autoEatThresholdHp: level * 4, eligibility,
      });
    }
  });

  it.each([
    [41, "ranged", 15, false, 162],
    [42, "ranged", 15, false, 162],
    [37, "magic", 26, true, 148],
    [38, "magic", 26, true, 148],
  ] as const)("keeps Miolite level %i %s Sleep timing unresolved", (level, style, dr, hardcore, awakePeak) => {
    const { fight } = control(level, style, dr, hardcore);
    const result = fight({
      id: "melvorF:MioliteMonarch", attackType: "magic", maxHit: 183,
      specialAttacks: [fixed("melvorF:DrowsySporesEnemy", 20, { chance: 25, cantMiss: true, stunChance: 100, stunTurns: 1 })],
    });
    expect(awakePeak).toBeLessThanOrEqual(result.autoEatThresholdHp);
    expect(result.enemyMaxHitAfterDr).toBeGreaterThan(result.autoEatThresholdHp);
    expect(result.eligibility).toBe("unresolved");
    expect(result.safetyReason).toContain("Sleep");
    for (const [id, attackType, maxHit] of [
      ["melvorF:MioliteSprig", "melee", 72],
      ["melvorF:MioliteTrio", "magic", 120],
      ["melvorF:MioliteWarden", "melee", 152],
    ] as const) {
      const wave = fight({
        id, attackType, maxHit,
        specialAttacks: [fixed("melvorF:Spores", 15, { chance: 10, stunChance: 100, stunTurns: 1 })],
      });
      expect(wave.eligibility).toBe("unresolved");
      expect(wave.safetyReason).toContain("Drowsy");
    }
  });

  it.each([
    [41, false, 15, 162],
    [42, false, 15, 162],
    [37, true, 26, 148],
    [38, true, 26, 148],
  ] as const)("bounds the documented Monarch hit at level %i", (level, hardcore, dr, expected) => {
    const { snapshot, loadout } = control(level, hardcore ? "magic" : "ranged", dr, hardcore);
    const gear = hardcore
      ? ["Air_Adept_Wizard_Hat", "Air_Adept_Wizard_Robes", "Air_Adept_Wizard_Bottoms", "Air_Adept_Wizard_Boots",
        "Magic_Wand_Powerful", "Rune_Shield_T_G", "Silver_Diamond_Ring", "Paladin_Gloves"]
      : ["Ice_Helmet", "Ice_Boots", "Ice_Shortbow", "Green_Dhide_Body_U", "Green_Dhide_Chaps_U",
        "Green_Dhide_Vambraces_U", "Elite_Amulet_of_Ranged", "Silver_Diamond_Ring", "Obsidian_Cape", "Rune_Arrows"];
    const prayers = (hardcore ? ["Mystic_Will", "Mystic_Lore"] : ["Hawk_Eye", "Safeguard"]).map((id) => ({
      id: `melvorF:${id}`, name: id, level: 1, pointsPerPlayer: 0, pointsPerEnemy: 0, pointsPerRegen: 0,
      accuracyPct: 0, meleeAccuracyPct: 0, rangedAccuracyPct: 0, magicAccuracyPct: 0, meleeMaxHitPct: 0,
      rangedMaxHitPct: 0, magicMaxHitPct: 0, minHitFromMaxPct: 0, damageReductionPct: 0, evasionPct: 0,
      meleeEvasionPct: 0, rangedEvasionPct: 0, magicEvasionPct: 0,
    }));
    const kit = {
      ...loadout, attackSpeedMs: 2600, prayers,
      slots: Object.fromEntries(gear.map((id, index) => {
        const namespace = hardcore && !["Magic_Wand_Powerful", "Rune_Shield_T_G"].includes(id) ? "melvorF" : "melvorD";
        return [`slot${index}`, makeGear(`${namespace}:${id}`, `slot${index}`)];
      })),
      spell: hardcore ? {
        id: "melvorD:WindWave", name: "Wind Wave", level: 1, maxHit: 100,
        allowDamageModifiers: true, runesPerCast: [],
      } : undefined,
    };
    const spores = fixed("melvorF:DrowsySporesEnemy", 20, {
      chance: 25, cantMiss: true, stunChance: 100, stunTurns: 1,
    });
    const monster = {
      ...snapshot.monsters["test:LowLevel_Monster"]!,
      id: "melvorF:MioliteMonarch", attackType: "magic" as const, maxHit: 183,
      attackIntervalMs: 3000, specialAttacks: [spores], specialSummary: undefined,
    };
    const fight = (changes: Partial<typeof monster> = {}, kitChanges: Partial<typeof kit> = {}) =>
      evaluateDetailedMonsterFight({
        snapshot, mods: emptySimModifiers(), monster: { ...monster, ...changes },
        loadout: { ...kit, ...kitChanges },
      });
    const bounded = fight();
    if (hardcore) {
      expect(bounded.enemyMaxHitAfterDr).toBe(expected);
      expect(bounded.safetyReason).toContain("Drowsy");
    } else {
      // The actual Ice Shortbow has an interval-changing special, even if omitted here.
      expect(bounded.enemyMaxHitAfterDr).toBeGreaterThan(expected);
      expect(bounded.safetyReason).toContain("Sleep");
    }
    expect(bounded.eligibility).toBe("unresolved");
    expect(bounded.isIdleSafe).toBe(false);
    expect(fight({ attackIntervalMs: 2950 }).enemyMaxHitAfterDr).toBeGreaterThan(expected);
    expect(fight({}, { attackSpeedMs: 2650 }).enemyMaxHitAfterDr).toBeGreaterThan(expected);
    expect(fight({ specialAttacks: [{ ...spores, attackCount: 2 }] }).enemyMaxHitAfterDr).toBeGreaterThan(expected);
    expect(fight({}, { slots: { ...kit.slots, extra: makeGear("test:Extra", "extra") } }).enemyMaxHitAfterDr).toBeGreaterThan(expected);
    expect(fight({ specialAttacks: [{ ...spores, healPct: 1 }] }).enemyMaxHitAfterDr).toBeGreaterThan(expected);
    expect(fight({}, { slots: { ...kit.slots, slot0: { ...kit.slots.slot0!, id: "test:Air_Adept_Wizard_Hat" } } }).enemyMaxHitAfterDr).toBeGreaterThan(expected);
  });

  it("does not certify Drowsy upkeep when even the Sleep-amplified hit is below threshold", () => {
    for (const hardcore of [false, true]) {
      const { fight } = control(99, "magic", 26, hardcore);
      const result = fight({
        id: "melvorF:MioliteMonarch", attackType: "magic", maxHit: 183,
        specialAttacks: [fixed("melvorF:DrowsySporesEnemy", 20, {
          chance: 25, cantMiss: true, stunChance: 100, stunTurns: 1,
        })],
      });
      expect(result.enemyMaxHitAfterDr).toBeLessThanOrEqual(result.autoEatThresholdHp);
      expect(result.eligibility).toBe("unresolved");
      expect(result.safetyReason).toContain("Drowsy");
      expect(result.isIdleSafe).toBe(false);
    }
  });

  it.each([89, 90])("bounds Prat and Malcs at the individual hit at Hardcore level %i", (level) => {
    const { fight } = control(level, "melee", 32, true);
    const prat = fight({
      id: "melvorD:PratTheProtectorOfSecrets", attackType: "ranged", maxHit: 501, specialAttacks: [volley()],
    });
    const malcs = fight({
      id: "melvorD:MalcsTheGuardianOfMelvor", attackType: "melee", maxHit: 982, specialAttacks: [claws(), breath()],
    });
    const fireSpirit = fight({ id: "melvorD:FireSpirit", attackType: "magic", maxHit: 339 });
    expect(fireSpirit).toMatchObject({ enemyMaxHitAfterDr: 284, autoEatThresholdHp: level * 4, eligibility: "idle" });
    expect(prat).toMatchObject({ enemyMaxHitAfterDr: 300, autoEatThresholdHp: level * 4, eligibility: "idle" });
    expect(malcs).toMatchObject({ enemyMaxHitAfterDr: 353, autoEatThresholdHp: level * 4, eligibility: "idle" });
    expect(malcs.foodHpPerHour).toBeGreaterThan(0);
  });

  it("keeps unverified intervals, other monsters, and DoT overlaps unresolved", () => {
    const { fight } = control(90, "melee", 32, true);
    const malcs = { id: "melvorD:MalcsTheGuardianOfMelvor", attackType: "melee" as const, maxHit: 982 };
    expect(fight({ ...malcs, specialAttacks: [{ ...claws(), attackIntervalMs: 0 }, breath()] }).eligibility).toBe("unresolved");
    expect(fight({ ...malcs, id: "test:Other", specialAttacks: [claws(), breath()] }).eligibility).toBe("unresolved");
    expect(fight({
      ...malcs,
      specialAttacks: [
        { ...claws(), chance: 60 },
        { ...breath(), chance: 20 },
        fixed("melvorD:Venom", 1, { chance: 20 }),
      ],
    }).eligibility).toBe("unresolved");
  });

  it("does not count a standalone Frostburn tick twice in the same damage window", () => {
    const { snapshot, fight } = control(100, "melee", 0);
    snapshot.combat.autoEatThresholdPct = 3;
    const frostburn = fixed("melvorD:Frostburn", 0);
    const result = fight({
      id: "test:FrostburnTarget", attackType: "melee", maxHit: 1, specialAttacks: [frostburn],
    });
    expect(result).toMatchObject({ enemyMaxHitAfterDr: 30, autoEatThresholdHp: 30, eligibility: "idle" });
  });

  it("uses a nonlethal inclusive threshold and never waives upkeep blockers", () => {
    const { snapshot, loadout, fight } = control(90, "melee", 0);
    const strike = fixed("melvorD:RazorSharpClaws", 36, {
      chance: 100, attackCount: 2, attackIntervalMs: 200,
    });
    const foe = {
      id: "melvorD:MalcsTheGuardianOfMelvor", attackType: "melee" as const, maxHit: 982,
      specialAttacks: [strike],
    };
    expect(fight(foe)).toMatchObject({ enemyMaxHitAfterDr: 360, autoEatThresholdHp: 360, eligibility: "idle" });
    snapshot.combat.autoEatThresholdPct = 0;
    expect(fight(foe).eligibility).toBe("unsafe");
    snapshot.combat.autoEatThresholdPct = 40;
    loadout.potionChargesPerHour = 1;
    expect(fight(foe).eligibility).toBe("unresolved");
    loadout.potionChargesPerHour = 0;
    strike.damageEntries[0]!.maxPct = 90;
    expect(fight(foe).eligibility).toBe("unsafe");
  });
});

it("never combines an owned two-handed weapon with a defensive shield without a replacement", () => {
  const weapon = makeGear("test:Two_Handed_Weapon", "melvorD:Weapon", {
    attackType: "melee", is2H: true, occupiesSlots: ["melvorD:Shield"], meleeStrengthBonus: 200,
  });
  const shield = makeGear("test:Dragon_Shield", "melvorD:Shield", { dragonBreathReductionPct: 100, damageReductionPct: 10 });
  const snapshot = makeSnapshot({ [weapon.id]: weapon, [shield.id]: shield }, [weapon.id, shield.id]);
  const loadout = buildVirtualCombatLoadout({
    snapshot, style: "melee", mods: emptySimModifiers(), progressionMode: "owned",
    preferDefense: true, preferDragonbreathShield: true,
  });
  expect(loadout.slots["melvorD:Weapon"]?.id).toBe(weapon.id);
  expect(loadout.slots["melvorD:Shield"]).toBeUndefined();
  expect(loadout.dragonBreathReductionPct).toBe(0);
});

it("does not equip a required Slayer shield over a two-handed weapon", () => {
  const weapon = makeGear("test:Two_Handed_Weapon", "melvorD:Weapon", {
    attackType: "melee", is2H: true, occupiesSlots: ["melvorD:Shield"], meleeStrengthBonus: 200,
  });
  const shield = makeGear("test:Required_Shield", "melvorD:Shield", { damageReductionPct: 10 });
  const snapshot = makeSnapshot({ [weapon.id]: weapon, [shield.id]: shield }, [weapon.id, shield.id]);
  const loadout = buildVirtualCombatLoadout({
    snapshot, style: "melee", mods: emptySimModifiers(), progressionMode: "owned",
    requiredSlayerItemId: shield.id,
  });
  expect(loadout.slots["melvorD:Weapon"]?.id).toBe(weapon.id);
  expect(loadout.slots["melvorD:Shield"]).toBeUndefined();
  expect(loadout.hasSlayerBypass).toBe(false);
});

it("retains a verified lower Slayer category when the higher random target is unsafe", () => {
  const weapon = meleeWeapon();
  const snapshot = makeSnapshot({ [weapon.id]: weapon }, [weapon.id]);
  const safe = { ...snapshot.monsters["test:LowLevel_Monster"]!, id: "test:Safe", maxHit: 0 };
  const unsafe = { ...safe, id: "test:Unsafe", maxHit: 12_000 };
  snapshot.monsters = { [safe.id]: safe, [unsafe.id]: unsafe };
  snapshot.combatCatalog!.slayerCategories = [
    { id: "test:SafeCategory", name: "Safe", levelReq: 1, currencyPercent: 10, monsterIds: [safe.id] },
    { id: "test:UnsafeCategory", name: "Unsafe", levelReq: 80, currencyPercent: 10, monsterIds: [unsafe.id] },
  ];
  const rates = estimateSlayerCoinsPerHour(snapshot, emptySimModifiers(), 99);
  expect(rates.fightsPerHour.map(({ monster }) => monster.id)).toEqual([safe.id]);
  expect(rates.slayerXpPerHour).toBeGreaterThan(0);
});

describe("Enhancement slot loadout construction", () => {
  it("equips owned Superior Enhancements in valid distinct slots and applies their stats", () => {
    const enhancements = superiorEnhancements();
    const equipment = Object.fromEntries(
      [meleeWeapon(), ...enhancements].map((item) => [item.id, item])
    );
    const mods = emptySimModifiers();
    const baselineSnapshot = makeSnapshot({ [meleeWeapon().id]: meleeWeapon() }, [meleeWeapon().id]);
    const snapshot = makeSnapshot(
      equipment,
      [meleeWeapon().id, ...enhancements.map((item) => item.id)]
    );

    const baseline = buildVirtualCombatLoadout({
      snapshot: baselineSnapshot,
      style: "melee",
      mods,
      progressionMode: "owned",
    });
    const loadout = buildVirtualCombatLoadout({
      snapshot,
      style: "melee",
      mods,
      progressionMode: "owned",
    });

    const placed = ENHANCEMENT_SLOTS.map((slot) => loadout.slots[slot]);
    expect(placed.every(Boolean)).toBe(true);
    expect(new Set(placed.map((item) => item!.id)).size).toBe(3);
    placed.forEach((item, index) => {
      expect(item!.validSlots).toContain(ENHANCEMENT_SLOTS[index]);
    });
    expect(placed.some((item) => item!.id === "melvorF:Undead_Enhancement_Superior")).toBe(true);
    expect(loadout.maxHit).toBeGreaterThan(baseline.maxHit);
  });

  it("does not copy one owned Enhancement into multiple slots or equip conflicting items", () => {
    const undead = superiorEnhancements()[0]!;
    const conflicting = makeGear("melvorF:Undead_Enhancement_1", "melvorD:Enhancement1", {
      cantEquipWith: [undead.id],
    });
    const snapshot = makeSnapshot(
      { [meleeWeapon().id]: meleeWeapon(), [undead.id]: undead, [conflicting.id]: conflicting },
      [meleeWeapon().id, undead.id, conflicting.id]
    );
    const loadout = buildVirtualCombatLoadout({
      snapshot,
      style: "melee",
      mods: emptySimModifiers(),
      progressionMode: "owned",
    });
    const equipped = ENHANCEMENT_SLOTS.flatMap((slot) => (loadout.slots[slot] ? [loadout.slots[slot]!] : []));
    expect(equipped.length).toBeLessThanOrEqual(1);
    for (const a of equipped) {
      for (const b of equipped) {
        if (a === b) continue;
        expect(a.id).not.toBe(b.id);
        expect(a.cantEquipWith ?? []).not.toContain(b.id);
        expect(b.cantEquipWith ?? []).not.toContain(a.id);
      }
    }
  });

  it("does not treat unowned Superior Enhancements as milestone loadout upgrades", () => {
    const enhancements = superiorEnhancements();
    const weapon = meleeWeapon();
    const equipment = Object.fromEntries([weapon, ...enhancements].map((item) => [item.id, item]));
    const snapshot = makeSnapshot(equipment, [weapon.id]);
    const loadout = buildVirtualCombatLoadout({
      snapshot,
      style: "melee",
      mods: emptySimModifiers(),
      progressionMode: "milestone",
    });
    expect(ENHANCEMENT_SLOTS.every((slot) => loadout.slots[slot] === undefined)).toBe(true);
  });
});

describe("status-only gear candidate pruning", () => {
  const baitAndScrolls = () => {
    const weapon = meleeWeapon();
    const bait = makeGear("test:Max_Hit_Bait", "melvorD:Consumable", { maxHitPct: 8 });
    const meleeScroll = makeGear("melvorF:Melee_Hinder_Scroll", "melvorD:Consumable");
    const magicScroll = makeGear("melvorF:Magic_Hinder_Scroll", "melvorD:Consumable");
    return { weapon, bait, meleeScroll, magicScroll };
  };

  it("finds a matching status scroll that the initial stat ranking did not equip", () => {
    const { weapon, bait, meleeScroll, magicScroll } = baitAndScrolls();
    const equipment = Object.fromEntries(
      [weapon, bait, meleeScroll, magicScroll].map((item) => [item.id, item])
    );
    const snapshot = makeSnapshot(equipment, Object.keys(equipment));
    const monster = snapshot.monsters["test:LowLevel_Monster"]!;

    const initial = buildVirtualCombatLoadout({
      snapshot,
      style: "melee",
      mods: emptySimModifiers(),
      progressionMode: "owned",
    });
    expect(initial.slots["melvorD:Consumable"]?.id).toBe(bait.id);

    const best = evaluateBestMonsterFight({
      snapshot,
      monster,
      mods: emptySimModifiers(),
      progressionMode: "owned",
      forcedStyle: "melee",
    });
    expect(best.loadout.slots["melvorD:Consumable"]?.id).toBe(meleeScroll.id);
  });

  it("rejects a status scroll whose style does not match the loadout", () => {
    const { weapon, bait, magicScroll } = baitAndScrolls();
    const equipment = Object.fromEntries([weapon, bait, magicScroll].map((item) => [item.id, item]));
    const snapshot = makeSnapshot(equipment, Object.keys(equipment));
    const monster = snapshot.monsters["test:LowLevel_Monster"]!;

    const best = evaluateBestMonsterFight({
      snapshot,
      monster,
      mods: emptySimModifiers(),
      progressionMode: "owned",
      forcedStyle: "melee",
    });
    expect(best.loadout.slots["melvorD:Consumable"]?.id).toBe(bait.id);
  });

  it("keeps a style-compatible status ring in the bounded magic search", () => {
    const magicWeapon = makeGear("test:Magic_Weapon", "melvorD:Weapon", {
      attackType: "magic",
      attackSpeedMs: 2400,
      magicAttackBonus: 100,
      magicDamageBonus: 100,
    });
    const bait = makeGear("test:Magic_Bait_Ring", "melvorD:Ring", { magicDamageBonus: 0.1 });
    const spiritRing = makeGear("melvorF:Ring_Of_Spirit_Power", "melvorD:Ring", {
      specialAttacks: [special("melvorF:SpiritPower", { stunChance: 10, stunTurns: 1 })],
    });
    const equipment = Object.fromEntries([magicWeapon, bait, spiritRing].map((item) => [item.id, item]));
    const snapshot = makeSnapshot(equipment, Object.keys(equipment), [
      {
        id: "melvorD:WaterSurge",
        name: "Water Surge",
        level: 85,
        maxHit: 100,
        allowDamageModifiers: true,
        runesPerCast: [],
      },
    ]);
    const monster = {
      ...snapshot.monsters["test:LowLevel_Monster"]!,
      attackType: "melee",
    } as MonsterSnapshot;
    snapshot.monsters[monster.id] = monster;

    const best = evaluateBestMonsterFight({
      snapshot,
      monster,
      mods: emptySimModifiers(),
      progressionMode: "owned",
      forcedStyle: "magic",
    });
    expect(best.loadout.slots["melvorD:Ring"]?.id).toBe(spiritRing.id);
  });
});
