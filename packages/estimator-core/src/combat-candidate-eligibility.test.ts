import { describe, expect, it } from "vitest";
import { buildVirtualCombatLoadout, evaluateBestMonsterFight } from "./combat-sim.ts";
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
