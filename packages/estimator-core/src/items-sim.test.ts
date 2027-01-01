import { describe, expect, it } from "vitest";
import { evaluateBestMonsterFight } from "./combat-sim.ts";
import { indexCurrentMethods } from "./current-methods.ts";
import type { CurrentMethod } from "./current-method-model.ts";
import { estimateDynamicGpEconomy, estimateItemsAndEconomy, projectCollection } from "./items-sim.ts";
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
      "melvorD:Hitpoints": { ...makeSkill("melvorD:Hitpoints", "Hitpoints", 99, 13_500_000), isCombat: true, hasMastery: false },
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
      masteryMax: 54_945,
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

describe("joint collection projection", () => {
  const method = (id: string, overrides: Partial<CurrentMethod> = {}): CurrentMethod => ({
    id, name: id, setup: [], leadSkillIds: [], hours: 0, lane: "active",
    xp: {}, inputs: {}, outputs: {}, gp: 0, gpCost: 0, idleSafe: true, ...overrides,
  });

  const cats = [
    ["melvorF:Marcy", 35, 1],
    ["melvorF:Roger", 35, 2],
    ["melvorF:Ace", 40, 4],
    ["melvorF:Layla", 60, 6],
    ["melvorF:MisterFuzzbutt", 80, 8],
    ["melvorF:OctaviusLepidus", 95, 10],
  ] as const;

  const catSnapshot = (count = 10): CompletionSnapshot => {
    const base = makeSnapshot({});
    return {
      ...base,
      townshipMalcsCats: count,
      skills: { ...base.skills, "melvorD:Township": makeSkill("melvorD:Township", "Township", 99, 13_500_000) },
      pets: Object.fromEntries(cats.map(([id, , buildings]) => [id, {
        id, name: id, unlocked: false, acquiredBy: "Township", sourceKind: "townshipShop" as const,
        requiresTownshipBuildings: buildings,
      }])),
      shopCatalog: cats.map(([id, level, buildings]) => ({
        id, name: id, gpCost: 1_000_000, scCost: 0, itemCosts: [], containsItemIds: [],
        containsPetId: id, modifiers: [], requiresSkillId: "melvorD:Township",
        requiresSkillLevel: level, requiresTownshipBuildings: buildings,
      })),
    };
  };

  it("buys all six verified cats once from the same GP and exposes the first purchase", () => {
    const snap = catSnapshot();
    const methods = indexCurrentMethods(snap, []);
    const needed = { items: 0, monsters: 0, pets: 6 };
    const funded = projectCollection(snap, methods, { remainingGp: 6_000_000 }, needed);
    expect(funded.pets.hours).toBe(0);
    expect(funded.pets.purchasedPetIds).toEqual(cats.map(([id]) => id));
    expect(funded.pets.next).toMatchObject({ action: "Buy melvorF:Marcy", upfrontGp: 1_000_000, quantity: 1 });
    const short = projectCollection(snap, methods, { remainingGp: 5_999_999 }, needed);
    expect(short.pets.hours).toBeUndefined();
    expect(short.pets.purchasedPetIds).toBeUndefined();
    expect(short.pets.blocker).toContain("Octavius");
    expect(projectCollection(snap, methods, {}, needed).pets.purchasedPetIds).toBeUndefined();
  });

  it("does not infer cat eligibility or a price from total buildings, missing gates or invalid shop rows", () => {
    const base = catSnapshot();
    const marcy = base.pets["melvorF:Marcy"]!;
    const shop = base.shopCatalog![0]!;
    const one = { ...base, pets: { [marcy.id]: marcy }, shopCatalog: [shop] };
    const project = (snap: CompletionSnapshot) => projectCollection(snap, indexCurrentMethods(snap, []),
      { remainingGp: 1_000_000 }, { items: 0, monsters: 0, pets: 1 }).pets;
    expect(project(one).purchasedPetIds).toEqual([marcy.id]);
    for (const variant of [
      { ...one, townshipMalcsCats: undefined, townshipBuildingCount: 100 },
      { ...one, townshipMalcsCats: 0 },
      { ...one, skills: { ...one.skills, "melvorD:Township": makeSkill("melvorD:Township", "Township", 34, 0) } },
      { ...one, shopCatalog: [] },
      { ...one, shopCatalog: [{ ...shop, gpCost: 0 }] },
      { ...one, shopCatalog: [{ ...shop, requiresTownshipBuildings: 2 }] },
      { ...one, shopCatalog: [{ ...shop, requiresTownshipTasks: 1 }], townshipTasksCompleted: 0 },
      { ...one, shopCatalog: [{ ...shop, requiresTownshipTasks: NaN }] },
      { ...one, shopCatalog: [{ ...shop, buyLimit: NaN }] },
      { ...one, shopCatalog: [{ ...shop, itemCosts: [{ itemId: "test:Token", quantity: 1 }] }] },
      { ...one, shopPurchasedIds: [shop.id] },
    ]) {
      expect(project(variant).hours).toBeUndefined();
      expect(project(variant).purchasedPetIds).toBeUndefined();
    }
    expect(project({ ...one, pets: { [marcy.id]: { ...marcy, unlocked: true } } }).purchasedPetIds).toBeUndefined();
  });

  it("keeps an actionable purchase without claiming a complete joint route when other work is unresolved", () => {
    const base = catSnapshot();
    const id = "melvorF:Marcy";
    const pet = base.pets[id]!;
    const snap = { ...base, pets: { [id]: pet }, shopCatalog: [base.shopCatalog![0]!],
      items: { "test:Unknown": makeItem("test:Unknown") } };
    const result = projectCollection(snap, indexCurrentMethods(snap, []),
      { remainingGp: 1_000_000 }, { items: 1, monsters: 0, pets: 1 });
    expect(result.items.blocker).toContain("test:Unknown");
    expect(result.pets.next?.upfrontGp).toBe(1_000_000);
    expect(result.pets.purchasedPetIds).toBeUndefined();

    const b = { id: "melvorF:B", name: "B", acquiredBy: "Township",
      unlocked: false, sourceKind: "townshipTick" as const };
    const withRoll = { ...base, pets: { [id]: pet, [b.id]: b }, shopCatalog: [base.shopCatalog![0]!] };
    const unresolved = projectCollection(withRoll, indexCurrentMethods(withRoll, []),
      { remainingGp: 1_000_000 }, { items: 0, monsters: 0, pets: 2 });
    expect(unresolved.pets.blocker).toContain("B");
    expect(unresolved.pets.next?.upfrontGp).toBe(1_000_000);
    expect(unresolved.pets.purchasedPetIds).toBeUndefined();
  });

  it("prices B from the saved first tick without adding the concurrent Township level tick", () => {
    const b = { id: "melvorF:B", name: "B", unlocked: false, acquiredBy: "Township",
      sourceKind: "townshipTick" as const };
    const base = catSnapshot();
    const snap = { ...base, pets: { [b.id]: b },
      townshipSavedClock: { active: true, created: true, ticksLeft: 2, maxTicks: 72_000 } };
    const methods = indexCurrentMethods(snap, []);
    const needed = { items: 0, monsters: 0, pets: 1 };
    const firstTick = 2 / 72_000;
    const projected = projectCollection(snap, methods, { skillsWallHours: firstTick }, needed);
    expect(projected.pets.hours).toBe(0);
    expect(projected.pets.wallHours).toBe(119 + firstTick);
    expect(projected.overlapBlocker).toBeUndefined();
    expect(projected.pets.next?.action).toBe("Wait for Township updates");
    for (const progress of [
      { skillsHours: 1 }, { masteryHours: 1 }, { skillsWallHours: 1 },
      { monsterKills: { "melvorD:Golbin": 1 } }, { dungeonClears: { "test:Dungeon": 1 } },
    ]) {
      const concurrent = projectCollection(snap, methods, progress, needed);
      expect(concurrent.pets.wallHours).toBe(119 + firstTick);
      expect(concurrent.overlapBlocker).toContain("joint timing");
    }
    for (const clock of [
      undefined,
      { active: false, created: true, ticksLeft: 2, maxTicks: 72_000 },
      { active: true, created: false, ticksLeft: 2, maxTicks: 72_000 },
      { active: true, created: true, ticksLeft: 0, maxTicks: 72_000 },
      { active: true, created: true, ticksLeft: 72_001, maxTicks: 72_000 },
      { active: true, created: true, ticksLeft: 2, maxTicks: 71_999 },
    ]) {
      const invalid = { ...snap, townshipSavedClock: clock };
      const blocked = projectCollection(invalid, methods, {}, needed);
      expect(blocked.pets.wallHours).toBeUndefined();
      expect(blocked.pets.blocker).toContain("active Township timer");
    }
  });

  it("credits a scheduled Village Golbin at the threshold despite unknown Raid progress", () => {
    const id = "melvorD:Golbin";
    const pet = "melvorD:GoldenGolbin";
    const base = makeSnapshot({});
    const snap = { ...base, monsters: { [id]: { ...base.monsters[id]!, killCount: 42_068 } },
      pets: { [pet]: { id: pet, name: "Golden Golbin", unlocked: false, acquiredBy: "Golbin",
        sourceKind: "monster" as const, sourceId: id, weight: 42_069 } } };
    const fight = method("fight Golbin", { hours: 0.25, sourceKind: "monster", sourceId: id,
      requiredEquipmentIds: [] });
    const methods = indexCurrentMethods(snap, [fight]);
    const needed = { items: 0, monsters: 0, pets: 1 };
    const one = projectCollection(snap, methods, {}, needed);
    expect(one.pets.hours).toBe(0.25);
    expect(one.pets.next?.quantity).toBe(1);
    const credited = projectCollection(snap, methods, { monsterKills: { [id]: 1 } }, needed);
    expect(credited.pets.hours).toBe(0);
    expect(credited.pets.next).toBeUndefined();
    const tooEarly = { ...snap, monsters: { [id]: { ...snap.monsters[id]!, killCount: 42_067 } } };
    expect(projectCollection(tooEarly, methods, {}, needed).pets.blocker).toContain("unresolved");
    const noFight = projectCollection(snap, indexCurrentMethods(snap, []), {}, needed);
    expect(noFight.pets.blocker).toContain("idle-safe");
  });

  it("shares collection GP with gear while retaining fixed-pet and item objectives", () => {
    const base = catSnapshot();
    const marcy = base.pets["melvorF:Marcy"]!;
    const boss = "melvorD:Golbin";
    const dungeon = "test:Dungeon";
    const fixed = "test:FixedPet";
    const item = "test:Gear";
    const snap = { ...base,
      items: { [item]: makeItem(item) },
      monsters: { [boss]: { ...base.monsters[boss]!, killCount: 0 } },
      dungeons: { [dungeon]: { id: dungeon, name: dungeon, completions: 0,
        monsterIds: [boss], fixedPetClears: true, isGatekeeper: false } },
      pets: { [marcy.id]: marcy, [fixed]: { id: fixed, name: fixed, unlocked: false,
        acquiredBy: "Dungeon", sourceKind: "dungeon" as const, sourceId: dungeon, weight: 1 } },
      shopCatalog: [base.shopCatalog![0]!],
    };
    const clear = method("clear", { hours: 0.5, sourceKind: "dungeon", sourceId: dungeon, requiredEquipmentIds: [] });
    const buy = method("buy gear", { sourceKind: "shop", sourceId: item, gpCost: 10,
      outputs: { [item]: 1 }, guaranteedOutputs: { [item]: 1 } });
    const methods = indexCurrentMethods(snap, [clear, buy]);
    const needed = { items: 1, monsters: 1, pets: 2 };
    const funded = projectCollection(snap, methods, { remainingGp: 1_000_010 }, needed);
    expect(funded.items.hours).toBe(0);
    expect(funded.monsters.hours).toBe(0);
    expect(funded.pets.hours).toBe(0.5);
    expect(funded.pets.purchasedPetIds).toEqual([marcy.id]);
    expect(funded.pets.next?.action).toBe("clear");
    const short = projectCollection(snap, methods, { remainingGp: 1_000_009 }, needed);
    expect(short.items.hours).toBe(0);
    expect(short.pets.hours).toBeUndefined();
    expect(short.pets.purchasedPetIds).toBeUndefined();
  });

  it("settles an explicitly guaranteed available chest without an encounter", () => {
    const chest = "test:Chest";
    const reward = "test:Reward";
    const snap = makeSnapshot({
      [chest]: makeItem(chest, [], 1, true),
      [reward]: makeItem(reward, [{ kind: "chest", sourceId: chest, sourceName: "Open", probability: 1, quantity: 1 }]),
    }, { lockedItemIds: [] });
    const open = method("open", { sourceKind: "chest", sourceId: chest,
      inputs: { [chest]: 1 }, outputs: { [reward]: 1 }, guaranteedOutputs: { [reward]: 1 } });
    const fight = method("unnecessary fight", { sourceKind: "monster", sourceId: "melvorD:Golbin",
      hours: 1, requiredEquipmentIds: [], outputs: { [reward]: 1 }, guaranteedOutputs: { [reward]: 1 } });
    const result = projectCollection(snap, indexCurrentMethods(snap, [open, fight]),
      { remainingStock: { [chest]: 1 }, remainingGp: 0 }, { items: 1, monsters: 0, pets: 0 });
    expect(result.items.hours).toBe(0);
    expect(result.items.next?.action).toBe("open");
    expect(result.monsters.hours).toBe(0);
    expect(result.items.next?.action).not.toBe("unnecessary fight");
  });

  it("does not open locked, spent or expected chests, or infer a guaranteed stack", () => {
    const chest = "test:Chest";
    const reward = "test:Reward";
    const snap = makeSnapshot({
      [chest]: makeItem(chest, [], 1, true),
      [reward]: makeItem(reward, [{ kind: "chest", sourceId: chest, sourceName: "Open", probability: 1, quantity: 1 }]),
    }, { lockedItemIds: [chest] });
    const open = method("open", { sourceKind: "chest", sourceId: chest, inputs: { [chest]: 1 },
      outputs: { [reward]: 1 }, guaranteedOutputs: { [reward]: 1 } });
    const indexed = indexCurrentMethods(snap, [open]);
    const locked = projectCollection(snap, indexed, { remainingStock: { [chest]: 1 }, remainingGp: 0 },
      { items: 1, monsters: 0, pets: 0 });
    expect(locked.items.hours).toBeUndefined();
    expect(locked.items.next?.action).toContain("Unlock");
    const spent = projectCollection(snap, indexed, { remainingStock: {}, remainingGp: 0 },
      { items: 1, monsters: 0, pets: 0 });
    expect(spent.items.hours).toBeUndefined();
    expect(spent.items.next).toBeUndefined();
    snap.lockedItemIds = [];
    const averageOnly = indexCurrentMethods(snap, [{ ...open, guaranteedOutputs: undefined }]);
    expect(projectCollection(snap, averageOnly, { remainingStock: { [chest]: 1 }, remainingGp: 0 },
      { items: 1, monsters: 0, pets: 0 }).items.hours).toBeUndefined();
  });

  it("never turns tiny joint weighted outcomes into guaranteed discoveries", () => {
    const chest = "test:Chest";
    for (let missing = 0; missing <= 2; missing++) {
      for (let opens = 0; opens <= 2; opens++) {
        const snap = makeSnapshot({
          [chest]: makeItem(chest, [], opens, true),
          ...Object.fromEntries(["A", "B"].map((id, index) => {
            const item = `test:${id}`;
            return [item, makeItem(item, [{ kind: "chest", sourceId: chest, sourceName: "Open",
              probability: 1 / 3, quantity: 1 }], 0, index >= missing)];
          })),
        });
        // Enumerate all three outcomes, including the irrelevant result.
        const outcomes = Array.from({ length: 3 ** opens }, (_, n) => {
          const hits = new Set<number>();
          for (let i = 0; i < opens; i++) { hits.add(n % 3); n = Math.floor(n / 3); }
          return Array.from({ length: missing }, (_, i) => hits.has(i)).every(Boolean);
        });
        expect(outcomes.every(Boolean)).toBe(missing === 0);
        const projected = projectCollection(snap, indexCurrentMethods(snap, []),
          { remainingStock: { [chest]: opens }, remainingGp: 0 }, { items: missing, monsters: 0, pets: 0 });
        expect(projected.items.hours === 0).toBe(outcomes.every(Boolean));
        if (missing && opens) expect(projected.items.next?.action.toLowerCase()).toContain("inspect");
      }
    }
  });

  it("prices a fixed-roster dungeon once for its missing waves and counted monster pet", () => {
    const a = "test:A";
    const b = "test:B";
    const dungeon = "test:Dungeon";
    const pet = "test:Pet";
    const base = makeSnapshot({});
    const monster = base.monsters["melvorD:Golbin"]!;
    const clear = method("clear", { hours: 0.5, sourceKind: "dungeon", sourceId: dungeon,
      requiredEquipmentIds: [] });
    // Exhaust all missing-log masks and 0..2 previously scheduled complete
    // runs. The roster [A,A,B] is deterministic, so enumerate its wave kills.
    for (let mask = 0; mask < 4; mask++) for (let previous = 0; previous <= 2; previous++) {
      const snap = makeSnapshot({}, {
        monsters: {
          [a]: { ...monster, id: a, name: a, killCount: mask & 1 ? 0 : 2 },
          [b]: { ...monster, id: b, name: b, killCount: mask & 2 ? 0 : 1 },
        },
        dungeons: { [dungeon]: { id: dungeon, name: dungeon, completions: 0,
          monsterIds: [a, a, b], fixedPetClears: false, isGatekeeper: false } },
        pets: { [pet]: { id: pet, name: pet, unlocked: false, acquiredBy: "Monster",
          sourceKind: "monster", sourceId: a, weight: 2 } },
      });
      const prior = { [a]: previous * 2, [b]: previous };
      const needsLog = Boolean(mask && previous === 0);
      const needsPet = snap.monsters[a]!.killCount + prior[a]! < 2;
      // The clear can advance the pet when the log requires it. Otherwise the
      // unsupported solo pet encounter stays blocked rather than inventing one.
      const result = projectCollection(snap, indexCurrentMethods(snap, [clear]),
        { monsterKills: prior, dungeonClears: { [dungeon]: previous }, remainingGp: 0 },
        { items: 0, monsters: Number(Boolean(mask & 1)) + Number(Boolean(mask & 2)), pets: 1 });
      expect(result.monsters.hours).toBe(needsLog ? 0.5 : 0);
      expect(result.pets.hours).toBe(needsPet && !needsLog ? undefined : 0);
      if (needsLog) expect(result.monsters.next).toMatchObject({ action: "clear", quantity: 1 });
    }
  });

  it("retains dungeon encounter and unknown-drop blockers for unsupported routes", () => {
    const boss = "test:Boss";
    const dungeon = "test:Dungeon";
    const reward = "test:Random";
    const base = makeSnapshot({});
    const snap = makeSnapshot({ [reward]: makeItem(reward, [
      { kind: "dungeon", sourceId: dungeon, sourceName: "Dungeon", probability: 0.5, quantity: 1 },
    ]) }, {
      monsters: { [boss]: { ...base.monsters["melvorD:Golbin"]!, id: boss, name: boss, killCount: 0 } },
      dungeons: { [dungeon]: { id: dungeon, name: dungeon, completions: 0,
        monsterIds: [boss], fixedPetClears: false, isGatekeeper: false } },
    });
    const clear = method("clear", { hours: 0.5, sourceKind: "dungeon", sourceId: dungeon,
      requiredEquipmentIds: [] });
    const needed = { items: 1, monsters: 1, pets: 0 };
    const projected = projectCollection(snap, indexCurrentMethods(snap, [clear]), {}, needed);
    expect(projected.monsters.hours).toBe(0.5);
    expect(projected.items.hours).toBeUndefined();
    expect(projected.items.blocker).toContain("shared rolls");
    for (const invalid of [
      { ...clear, idleSafe: false },
      { ...clear, progressionBlocker: "unknown gate" },
      { ...clear, inputs: { "test:Food": 1 } },
    ]) {
      const blocked = projectCollection(snap, indexCurrentMethods(snap, [invalid]), {}, needed);
      expect(blocked.monsters.hours).toBeUndefined();
      expect(blocked.monsters.blocker).toContain("idle-safe");
      expect(blocked.items.hours).toBeUndefined();
    }
    const incomplete = { ...snap, dungeons: { [dungeon]: { ...snap.dungeons[dungeon]!,
      monsterIds: [boss, "test:MissingWave"] } } };
    expect(projectCollection(incomplete, indexCurrentMethods(incomplete, [clear]), {}, needed)
      .monsters.hours).toBeUndefined();
    for (const id of ["melvorF:Into_the_Mist", "melvorF:Impending_Darkness", "melvorTotH:Lair_of_the_Spider_Queen"]) {
      const variable = { ...snap, dungeons: { [id]: { ...snap.dungeons[dungeon]!, id } } };
      const variableClear = { ...clear, sourceId: id };
      expect(projectCollection(variable, indexCurrentMethods(variable, [variableClear]), {}, needed)
        .monsters.hours).toBeUndefined();
      const pet = "test:FixedPet";
      const withPet = { ...variable,
        dungeons: { [id]: { ...variable.dungeons[id]!, fixedPetClears: true } },
        pets: { [pet]: { id: pet, name: pet, unlocked: false, acquiredBy: "Dungeon",
          sourceKind: "dungeon" as const, sourceId: id, weight: 1 } } };
      const blockedPet = projectCollection(withPet, indexCurrentMethods(withPet, [variableClear]), {},
        { ...needed, pets: 1 });
      expect(blockedPet.pets.hours).toBeUndefined();
      expect(blockedPet.monsters.hours).toBeUndefined();
      const guaranteed = { ...variableClear, outputs: { [reward]: 1 }, guaranteedOutputs: { [reward]: 1 } };
      expect(projectCollection(variable, indexCurrentMethods(variable, [guaranteed]), {}, needed)
        .items.hours).toBeUndefined();
    }
  });

  it("prefers a faster solo encounter when it is available", () => {
    const boss = "test:Boss";
    const dungeon = "test:Dungeon";
    const base = makeSnapshot({});
    const snap = makeSnapshot({}, {
      monsters: { [boss]: { ...base.monsters["melvorD:Golbin"]!, id: boss, name: boss, killCount: 0 } },
      dungeons: { [dungeon]: { id: dungeon, name: dungeon, completions: 0,
        monsterIds: [boss], fixedPetClears: false, isGatekeeper: false } },
    });
    const solo = method("solo", { hours: 0.2, sourceKind: "monster", sourceId: boss, requiredEquipmentIds: [] });
    const clear = method("clear", { hours: 0.5, sourceKind: "dungeon", sourceId: dungeon, requiredEquipmentIds: [] });
    const projected = projectCollection(snap, indexCurrentMethods(snap, [solo, clear]), {},
      { items: 0, monsters: 1, pets: 0 });
    expect(projected.monsters.hours).toBe(0.2);
    expect(projected.monsters.next?.action).toBe("solo");
  });

  it("credits a forced shared clear before choosing a cheaper competing dungeon", () => {
    const a = "test:A";
    const b = "test:B";
    const small = "test:SmallDungeon";
    const shared = "test:SharedDungeon";
    const monster = makeSnapshot({}).monsters["melvorD:Golbin"]!;
    const smallClear = method("small", { hours: 0.1, sourceKind: "dungeon", sourceId: small,
      requiredEquipmentIds: [] });
    const sharedClear = method("shared", { hours: 0.5, sourceKind: "dungeon", sourceId: shared,
      requiredEquipmentIds: [] });
    for (const order of [[a, b], [b, a]]) {
      const snap = makeSnapshot({}, {
        monsters: Object.fromEntries(order.map((id) => [id, { ...monster, id, name: id, killCount: 0 }])),
        dungeons: {
          [small]: { id: small, name: small, completions: 0, monsterIds: [a], isGatekeeper: false },
          [shared]: { id: shared, name: shared, completions: 0, monsterIds: [a, a, b], isGatekeeper: false },
        },
      });
      const needed = { items: 0, monsters: 2, pets: 0 };
      const result = projectCollection(snap, indexCurrentMethods(snap, [smallClear, sharedClear]), {}, needed);
      expect(result.monsters.hours).toBe(0.5);
      expect(result.monsters.next).toMatchObject({ action: "shared", quantity: 1 });
      const unsafe = { ...sharedClear, idleSafe: false };
      const blocked = projectCollection(snap, indexCurrentMethods(snap, [smallClear, unsafe]), {}, needed);
      expect(blocked.monsters.hours).toBeUndefined();
      expect(blocked.monsters.blocker).toContain("idle-safe");
      const alreadyKilled = { ...snap, monsters: { ...snap.monsters, [b]: { ...snap.monsters[b]!, killCount: 1 } } };
      const onlyA = projectCollection(alreadyKilled, indexCurrentMethods(alreadyKilled, [smallClear, sharedClear]), {},
        { ...needed, monsters: 1 });
      expect(onlyA.monsters.hours).toBe(0.1);
      expect(onlyA.monsters.next?.action).toBe("small");
    }
  });

  it("shares repeated dungeon waves with monster logs and fixed pets", () => {
    const boss = "melvorD:Golbin";
    const dungeon = "test:Dungeon";
    const pet = "test:Pet";
    const snap = makeSnapshot({}, {
      monsters: { [boss]: { ...makeSnapshot({}).monsters[boss]!, killCount: 0 } },
      dungeons: { [dungeon]: { id: dungeon, name: dungeon, completions: 1,
        monsterIds: [boss, boss], fixedPetClears: true, isGatekeeper: false } },
      pets: { [pet]: { id: pet, name: pet, unlocked: false, acquiredBy: "Dungeon",
        sourceKind: "dungeon", sourceId: dungeon, weight: 3 } },
    });
    const clear = method("clear", { hours: 0.5, sourceKind: "dungeon", sourceId: dungeon, requiredEquipmentIds: [] });
    const projected = projectCollection(snap, indexCurrentMethods(snap, [clear]),
      { remainingStock: {}, remainingGp: 0 }, { items: 0, monsters: 1, pets: 1 });
    expect(projected.pets.hours).toBe(1);
    expect(projected.monsters.hours).toBe(0);
    expect(projected.pets.next?.quantity).toBe(2);
  });

  it("credits one log fight toward a counted pet and respects saved and scheduled kills", () => {
    const boss = "melvorD:Golbin";
    const pet = "test:Pet";
    const snap = makeSnapshot({}, {
      monsters: { [boss]: { ...makeSnapshot({}).monsters[boss]!, killCount: 0 } },
      pets: { [pet]: { id: pet, name: pet, unlocked: false, acquiredBy: "Monster",
        sourceKind: "monster", sourceId: boss, weight: 3 } },
    });
    const fight = method("fight", { hours: 0.25, sourceKind: "monster", sourceId: boss, requiredEquipmentIds: [] });
    const indexed = indexCurrentMethods(snap, [fight]);
    const projected = projectCollection(snap, indexed, { remainingStock: {}, remainingGp: 0 },
      { items: 0, monsters: 1, pets: 1 });
    expect(projected.monsters.hours).toBe(0.25);
    expect(projected.pets.hours).toBe(0.5);
    const scheduled = projectCollection(snap, indexed,
      { remainingStock: {}, remainingGp: 0, monsterKills: { [boss]: 3 } },
      { items: 0, monsters: 1, pets: 1 });
    expect(scheduled.monsters.hours).toBe(0);
    expect(scheduled.pets.hours).toBe(0);
  });

  it("does not charge a separate Chicken fight before a required Coop clear, in either log order", () => {
    const dungeon = "melvorD:Chicken_Coop";
    const chicken = "melvorD:Chicken";
    const chick = "melvorD:Chick";
    const boss = "melvorD:MummaChicken";
    const chest = "melvorD:Egg_Chest";
    const monster = makeSnapshot({}).monsters["melvorD:Golbin"]!;
    const solo = method("solo", { sourceKind: "monster", sourceId: chicken, requiredEquipmentIds: [], hours: 0.1 });
    const clear = method("coop", { sourceKind: "dungeon", sourceId: dungeon, requiredEquipmentIds: [], hours: 0.5,
      outputs: { [chest]: 1.25 } });
    for (const order of [[chicken, chick, boss], [boss, chick, chicken]]) {
      const snap = makeSnapshot({
        [chest]: makeItem(chest, [{ kind: "dungeon", sourceId: dungeon, sourceName: "Dungeon: Chicken Coop",
          probability: 1, quantity: 1 }]),
      }, {
        monsters: Object.fromEntries(order.map((id) => [id, { ...monster, id, name: id, killCount: 0 }])),
        dungeons: { [dungeon]: { id: dungeon, name: "Chicken Coop", completions: 0,
          monsterIds: [chicken, chicken, chicken, chicken, chick, boss], rewardChestId: chest, isGatekeeper: false } },
      });
      const result = projectCollection(snap, indexCurrentMethods(snap, [solo, clear]), {},
        { items: 1, monsters: 3, pets: 0 });
      expect(result.monsters.hours).toBe(0.5);
      expect(result.monsters.next).toMatchObject({ action: "coop", quantity: 1 });
      expect(result.monsters.next?.setup.join(" ")).toContain(chest);
      expect(result.items.hours).toBeUndefined();
      expect(result.items.blocker).toContain("bank space");
    }
  });

  it("credits a joint Volcanic Cave clear only when all competing stacks fit", () => {
    const dungeon = "melvorD:Volcanic_Cave";
    const boss = "melvorD:Golbin";
    const chest = "melvorD:Elite_Chest";
    const cape = "melvorD:Fire_Cape";
    const book = "melvorD:Futures_Prophecy";
    const reward = { kind: "dungeon" as const, sourceId: dungeon, sourceName: "Dungeon: Volcanic Cave", probability: 1, quantity: 1 };
    const base = makeSnapshot({ [chest]: makeItem(chest, [reward]), [cape]: makeItem(cape, [reward]) }, {
      monsters: { [boss]: { ...makeSnapshot({}).monsters[boss]!, killCount: 0 } },
      dungeons: { [dungeon]: { id: dungeon, name: "Volcanic Cave", completions: 0, monsterIds: [boss],
        rewardChestId: chest, oneTimeRewardId: book, isGatekeeper: false } },
    });
    const clear = method("cave", { sourceKind: "dungeon", sourceId: dungeon, requiredEquipmentIds: [], hours: 0.5 });
    const project = (snapshot: CompletionSnapshot, progress = {}) =>
      projectCollection(snapshot, indexCurrentMethods(snapshot, [clear]), progress, { items: 2, monsters: 1, pets: 0 });
    const fit = project({ ...base, bankFreeSlotsLowerBound: 5 });
    expect(fit.items.hours).toBe(0.5);
    expect(fit.monsters.hours).toBe(0);
    expect(fit.items.next?.action).toBe("cave");
    for (const slots of [undefined, 4, -1, 5.5]) {
      const blocked = project({ ...base, bankFreeSlotsLowerBound: slots });
      expect(blocked.items.hours).toBeUndefined();
      expect(blocked.items.blocker).toContain("bank space");
      expect(blocked.monsters.hours).toBe(0.5);
    }
    const alreadyCleared = { ...base, bankFreeSlotsLowerBound: 4,
      dungeons: { [dungeon]: { ...base.dungeons[dungeon]!, completions: 1 } } };
    expect(project(alreadyCleared).items.hours).toBe(0.5);
    expect(project(alreadyCleared, { skillsHours: 1 }).items.hours).toBeUndefined();
    expect(project(alreadyCleared, { remainingGp: base.gp - 1 }).items.hours).toBeUndefined();
    expect(project(alreadyCleared, { dungeonClears: { [dungeon]: 1 } }).items.hours).toBeUndefined();
    expect(project(alreadyCleared, { remainingStock: { "melvorAoD:Unknown_Stack": 1 } }).items.hours).toBeUndefined();
    const competingOutput = { ...clear, guaranteedOutputs: { "test:Extra": 1 } };
    expect(projectCollection(alreadyCleared, indexCurrentMethods(alreadyCleared, [competingOutput]), {},
      { items: 2, monsters: 1, pets: 0 }).items.hours).toBeUndefined();
    const unverifiedExpansion = { ...alreadyCleared, hasExpansionsActive: true };
    expect(project(unverifiedExpansion).items.hours).toBeUndefined();

    const withStack = { ...alreadyCleared, bankFreeSlotsLowerBound: 3,
      items: { ...base.items, [cape]: makeItem(cape, [reward], 1, true) } };
    const stacked = projectCollection(withStack, indexCurrentMethods(withStack, [clear]), {},
      { items: 1, monsters: 1, pets: 0 });
    expect(stacked.items.hours).toBe(0.5);
    const moved = { ...clear, requiredEquipmentIds: [cape] };
    const movedResult = projectCollection(withStack, indexCurrentMethods(withStack, [moved]),
      { remainingStock: { [cape]: 1 } }, { items: 1, monsters: 1, pets: 0 });
    expect(movedResult.items.hours).toBeUndefined();
  });

  it("does not reuse a reserved reward slot for a different dungeon", () => {
    const coop = "melvorD:Chicken_Coop";
    const den = "melvorF:Dragons_Den";
    const egg = "melvorD:Egg_Chest";
    const elder = "melvorF:Elder_Chest";
    const boss = "melvorD:Golbin";
    const snap = makeSnapshot({
      [egg]: makeItem(egg, [{ kind: "dungeon", sourceId: coop, sourceName: "Dungeon: Chicken Coop", probability: 1, quantity: 1 }]),
      [elder]: makeItem(elder, [{ kind: "dungeon", sourceId: den, sourceName: "Dungeon: Dragons Den", probability: 1, quantity: 1 }]),
    }, { bankFreeSlotsLowerBound: 4, dungeons: {
      [coop]: { id: coop, name: "Chicken Coop", completions: 1, monsterIds: [boss],
        rewardChestId: egg, isGatekeeper: false },
      [den]: { id: den, name: "Dragons Den", completions: 1, monsterIds: [boss],
        rewardChestId: elder, isGatekeeper: false },
    } });
    const clears = [method("coop", { sourceKind: "dungeon", sourceId: coop, requiredEquipmentIds: [], hours: 0.5 }),
      method("den", { sourceKind: "dungeon", sourceId: den, requiredEquipmentIds: [], hours: 0.5 })];
    const methods = indexCurrentMethods(snap, clears);
    expect(projectCollection(snap, methods, {}, { items: 2, monsters: 0, pets: 0 }).items.hours).toBe(1);
    const short = { ...snap, bankFreeSlotsLowerBound: 3 };
    expect(projectCollection(short, methods, {}, { items: 2, monsters: 0, pets: 0 }).items.hours).toBeUndefined();
  });

  it("shares a fixed-pet clear once and reserves repeated rare stacks across clears", () => {
    const dungeon = "melvorD:Chicken_Coop";
    const boss = "melvorD:Golbin";
    const chest = "melvorD:Egg_Chest";
    const pet = "test:Fixed";
    const reward = { kind: "dungeon" as const, sourceId: dungeon, sourceName: "Dungeon: Chicken Coop", probability: 1, quantity: 1 };
    const snap = makeSnapshot({ [chest]: makeItem(chest, [reward]) }, {
      bankFreeSlotsLowerBound: 3,
      monsters: { [boss]: { ...makeSnapshot({}).monsters[boss]!, killCount: 0 } },
      dungeons: { [dungeon]: { id: dungeon, name: "Chicken Coop", completions: 0, monsterIds: [boss],
        rewardChestId: chest, fixedPetClears: true, isGatekeeper: false } },
      pets: { [pet]: { id: pet, name: pet, unlocked: false, acquiredBy: "Dungeon",
        sourceKind: "dungeon", sourceId: dungeon, weight: 2 } },
    });
    const clear = method("coop", { sourceKind: "dungeon", sourceId: dungeon, requiredEquipmentIds: [], hours: 0.5 });
    const result = projectCollection(snap, indexCurrentMethods(snap, [clear]), {}, { items: 1, monsters: 1, pets: 1 });
    expect(result.pets.hours).toBe(1);
    expect(result.items.hours).toBe(0);
    expect(result.monsters.hours).toBe(0);
    expect(result.pets.next?.quantity).toBe(2);
  });

  it("groups direct clear rewards in one conditional action without promising stock or chest contents", () => {
    const id = "melvorD:Volcanic_Cave";
    const chest = "melvorD:Elite_Chest";
    const cape = "melvorD:Fire_Cape";
    const book = "melvorD:Futures_Prophecy";
    const loot = "test:Loot";
    const reward = { kind: "dungeon" as const, sourceId: id, sourceName: "Dungeon: Volcanic Cave", probability: 1, quantity: 1 };
    const snap = makeSnapshot({
      [chest]: makeItem(chest, [reward]), [cape]: makeItem(cape, [reward]),
      [book]: makeItem(book, [{ ...reward, sourceName: "Dungeon First Clear: Volcanic Cave" }]),
      [loot]: makeItem(loot, [{ kind: "chest", sourceId: chest, sourceName: "Open", probability: 0.2, quantity: 1 }]),
    }, { dungeons: { [id]: { id, name: "Volcanic Cave", monsterIds: ["melvorD:Golbin"], completions: 1,
      rewardChestId: chest, oneTimeRewardId: book, isGatekeeper: false } } });
    const clear = method("cave", { sourceKind: "dungeon", sourceId: id, requiredEquipmentIds: [], hours: 0.5,
      outputs: { [chest]: 1.25, [cape]: 1.25 } });
    const needed = { items: 4, monsters: 0, pets: 0 };
    const run = () => projectCollection(snap, indexCurrentMethods(snap, [clear]), {}, needed).items;
    const result = run();
    expect(result.hours).toBeUndefined();
    expect(result.next).toMatchObject({ action: "cave", quantity: 1 });
    expect(result.next?.setup.join(" ")).toContain("free bank slots");
    expect(result.next?.stop).toContain(chest);
    expect(result.next?.stop).toContain(cape);
    expect(result.next?.stop).not.toContain(book);
    expect(result.next?.stop).not.toContain(loot);
    for (const invalid of [{ ...clear, idleSafe: false }, { ...clear, progressionBlocker: "gate" },
      { ...clear, inputs: { "test:Food": 1 } }]) {
      expect(projectCollection(snap, indexCurrentMethods(snap, [invalid]), {}, needed).items.next).toBeUndefined();
    }
    snap.hasExpansionsActive = true;
    expect(run().next).toBeUndefined();
    snap.expansion = { entitledNamespaces: ["melvorAoD"], acquiredItemIds: ["melvorAoD:Ring_of_Deception"],
      activeEquipmentIds: [], discoveredPoiIds: [], activePoiIds: [], awardedMapBonusIds: [],
      unavailableActiveEffects: [], unavailableBaselineEvidence: [], unavailableDetours: [] };
    expect(run().next).toBeUndefined();
  });

  it("uses the funded preset that actually guarantees the shared chest rather than the fastest fight", () => {
    const id = "test:Dungeon";
    const boss = "melvorD:Golbin";
    const chest = "test:Chest";
    const loot = "test:Loot";
    const snap = makeSnapshot({ [chest]: makeItem(chest), [loot]: makeItem(loot) }, {
      lockedItemIds: [],
      monsters: { [boss]: { ...makeSnapshot({}).monsters[boss]!, killCount: 0 } },
      dungeons: { [id]: { id, name: id, monsterIds: [boss], completions: 0, isGatekeeper: false } },
    });
    const fast = method("fast", { sourceKind: "dungeon", sourceId: id, hours: 0.25, requiredEquipmentIds: [],
      outputs: { [chest]: 1.2 } });
    const assured = { ...fast, id: "assured", name: "assured", hours: 0.5, guaranteedOutputs: { [chest]: 1 } };
    const open = method("open", { sourceKind: "chest", sourceId: chest, inputs: { [chest]: 1 },
      outputs: { [loot]: 1 }, guaranteedOutputs: { [loot]: 1 } });
    const result = projectCollection(snap, indexCurrentMethods(snap, [fast, assured, open]),
      { remainingGp: 0 }, { items: 2, monsters: 1, pets: 0 });
    expect(result.items.hours).toBe(0.5);
    expect(result.items.next).toMatchObject({ action: "assured", quantity: 1 });
    expect(result.monsters.hours).toBe(0);
  });

  it("shares a guaranteed dungeon chest with a wave log and a fixed-clear pet", () => {
    const boss = "melvorD:Golbin";
    const dungeon = "test:Dungeon";
    const chest = "test:Chest";
    const reward = "test:Reward";
    const pet = "test:Pet";
    const snap = makeSnapshot({
      [chest]: makeItem(chest, [], 0, true),
      [reward]: makeItem(reward, [{ kind: "chest", sourceId: chest, sourceName: "Open", probability: 1, quantity: 1 }]),
    }, {
      lockedItemIds: [],
      monsters: { [boss]: { ...makeSnapshot({}).monsters[boss]!, killCount: 0 } },
      dungeons: { [dungeon]: { id: dungeon, name: dungeon, completions: 0,
        monsterIds: [boss], rewardChestId: chest, fixedPetClears: true, isGatekeeper: false } },
      pets: { [pet]: { id: pet, name: pet, unlocked: false, acquiredBy: "Dungeon",
        sourceKind: "dungeon", sourceId: dungeon, weight: 1 } },
    });
    const clear = method("clear", { hours: 0.5, sourceKind: "dungeon", sourceId: dungeon,
      requiredEquipmentIds: [], outputs: { [chest]: 1 }, guaranteedOutputs: { [chest]: 1 } });
    const open = method("open", { sourceKind: "chest", sourceId: chest, inputs: { [chest]: 1 },
      outputs: { [reward]: 1 }, guaranteedOutputs: { [reward]: 1 } });
    const projected = projectCollection(snap, indexCurrentMethods(snap, [clear, open]),
      { remainingStock: {}, remainingGp: 0 }, { items: 1, monsters: 1, pets: 1 });
    expect(projected.items.hours).toBe(0);
    expect(projected.monsters.hours).toBe(0);
    expect(projected.pets.hours).toBe(0.5);
    expect(projected.pets.next?.action).toBe("clear");
  });

  it("rejects fractional encounter credits and fractional stock", () => {
    const ingredient = "test:Token";
    const reward = "test:Reward";
    const snap = makeSnapshot({ [ingredient]: makeItem(ingredient, [], 2, true), [reward]: makeItem(reward) });
    const buy = method("buy", { sourceKind: "shop", sourceId: reward, gpCost: 1,
      inputs: { [ingredient]: 1 }, outputs: { [reward]: 1 }, guaranteedOutputs: { [reward]: 1 } });
    const indexed = indexCurrentMethods(snap, [buy]);
    const partial = projectCollection(snap, indexed, { remainingStock: { [ingredient]: 1.5 }, remainingGp: 1 },
      { items: 1, monsters: 0, pets: 0 });
    expect(partial.items.hours).toBeUndefined();
    const random = projectCollection(snap, indexed,
      { remainingStock: { [ingredient]: 2 }, remainingGp: 1, monsterKills: { "test:Boss": 1.5 } },
      { items: 1, monsters: 0, pets: 0 });
    expect(random.items.blocker).toContain("whole, guaranteed");
  });

  it("uses only explicit assured drops and refuses depleted combat equipment", () => {
    const boss = "melvorD:Golbin";
    const reward = "test:Reward";
    const sword = "test:Sword";
    const snap = makeSnapshot({
      [reward]: makeItem(reward),
      [sword]: { ...makeItem(sword, [], 1, true), type: "Equipment" },
    }, { monsters: { [boss]: { ...makeSnapshot({}).monsters[boss]!, killCount: 0 } } });
    const fight = method("fight", { hours: 0.25, sourceKind: "monster", sourceId: boss,
      requiredEquipmentIds: [sword], outputs: { [reward]: 1 }, guaranteedOutputs: { [reward]: 1 } });
    const indexed = indexCurrentMethods(snap, [fight]);
    const projected = projectCollection(snap, indexed, { remainingStock: { [sword]: 1 }, remainingGp: 0 },
      { items: 1, monsters: 1, pets: 0 });
    expect(projected.items.hours).toBe(0.25);
    expect(projected.monsters.hours).toBe(0);
    const depleted = projectCollection(snap, indexed, { remainingStock: {}, remainingGp: 0 },
      { items: 1, monsters: 1, pets: 0 });
    expect(depleted.items.hours).toBeUndefined();
    expect(depleted.monsters.hours).toBeUndefined();
    const expectedOnly = indexCurrentMethods(snap, [{ ...fight, guaranteedOutputs: undefined }]);
    expect(projectCollection(snap, expectedOnly, { remainingStock: { [sword]: 1 }, remainingGp: 0 },
      { items: 1, monsters: 1, pets: 0 }).items.hours).toBeUndefined();
  });

  it("spends whole shared stock and GP once across funded purchases", () => {
    const ingredient = "test:Token";
    const a = "test:A";
    const b = "test:B";
    const snap = makeSnapshot({ [ingredient]: makeItem(ingredient, [], 1, true),
      [a]: makeItem(a), [b]: makeItem(b) });
    const buy = (id: string) => method(id, { sourceKind: "shop", sourceId: id,
      inputs: { [ingredient]: 1 }, gpCost: 10, outputs: { [id]: 1 }, guaranteedOutputs: { [id]: 1 } });
    const indexed = indexCurrentMethods(snap, [buy(a), buy(b)]);
    const insufficient = projectCollection(snap, indexed, { remainingStock: { [ingredient]: 1 }, remainingGp: 20 },
      { items: 2, monsters: 0, pets: 0 });
    expect(insufficient.items.hours).toBeUndefined();
    const funded = projectCollection(snap, indexed, { remainingStock: { [ingredient]: 2 }, remainingGp: 20 },
      { items: 2, monsters: 0, pets: 0 });
    expect(funded.items.hours).toBe(0);
    expect(funded.items.next?.upfrontGp).toBe(10);
  });
});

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

  it("does not bypass an unavailable alternative basket through a static recursive source", () => {
    const shafts = "melvorF:Arrow_Shafts";
    const arrows = "test:Arrows";
    const missing = "test:MissingLogs";
    const snap = makeSnapshot({
      [shafts]: makeItem(shafts, [{ kind: "skill", sourceId: "melvorD:Fletching",
        sourceName: "Fletching: Shafts", probability: 1, quantity: 15 }], 0, true),
      [arrows]: makeItem(arrows, [{ kind: "skill", sourceId: "melvorD:Fletching",
        sourceName: "Fletching: Arrows", probability: 1, quantity: 15, inputs: [{ itemId: shafts, quantity: 15 }] }]),
    });
    snap.skills["melvorD:Fletching"]!.masteryActions = [{
      id: shafts, name: "Shafts", productId: shafts, productQty: 15, levelReq: 1, masteryLevel: 1,
      masteryXp: 0, baseIntervalMs: 2000, baseXp: 5, inputs: [],
      alternativeCosts: [{ itemCosts: [{ itemId: missing, quantity: 1 }], quantityMultiplier: 1 }],
    }];
    const blocked = estimate(snap, { masteryRemainingBySkill: { "melvorD:Fletching": 10 } });
    expect(blocked.blockers.some((blocker) => blocker.includes(arrows))).toBe(true);
    snap.items[missing] = makeItem(missing, [], 1, true);
    const funded = estimate(snap);
    expect(funded.blockers.some((blocker) => blocker.includes(arrows))).toBe(false);
  });

  it("blocks an unproven monster container stack while retaining the separately discovered chest", () => {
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
    expect(result.blockers.some((b) => b.includes(reward))).toBe(true);
    expect(result.grindCredit.killsByMonster["melvorD:Golbin"]).toBeCloseTo(10);
    expect(result.slayerAreaKillsCredited["test:Area"]).toBeCloseTo(10);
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

  it("blocks Signet overlap when eligible attacks and ring equipment are unknown", () => {
    const snap = makeSnapshot({ "melvorD:Signet_Ring_Half_B": makeItem("melvorD:Signet_Ring_Half_B") });
    snap.monsters["melvorD:Golbin"]!.combatLevel = 200;
    const alone = estimate(snap);
    const overlapped = estimate(snap, { remainingMonstersHours: 1 });
    expect(alone.blockers.some((b) => b.includes("Signet_Ring_Half_B"))).toBe(true);
    expect(overlapped.blockers).toEqual(alone.blockers);
    expect(overlapped.grindCredit.killsByMonster["melvorD:Golbin"]).toBeUndefined();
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

  it("prices missing dungeon chest rewards per clear including doubled stacks", () => {
    const dungeon = "test:Dungeon";
    const chest = "test:Chest";
    const source = { kind: "chest" as const, sourceId: chest, sourceName: "Open: Chest", probability: 0.25, quantity: 1 };
    const snap = makeSnapshot({
      "test:A": makeItem("test:A", [source]),
      "test:B": makeItem("test:B", [source]),
    }, { dungeons: { [dungeon]: {
      id: dungeon, name: dungeon, completions: 0, monsterIds: ["melvorD:Golbin"],
      rewardChestId: chest, isGatekeeper: false,
    } } });
    const both = estimate(snap);
    expect(both.dungeonClearsCredited[dungeon]).toBeCloseTo(6);
    expect(both.randomCredits.dungeons.has(dungeon)).toBe(true);
    snap.items["test:A"]!.discovered = true;
    const one = estimate(snap);
    expect(one.dungeonClearsCredited[dungeon]).toBeCloseTo(4);
    snap.globalModifiers.combatLootDoublingPct = 100;
    const doubled = estimate(snap);
    expect(doubled.dungeonClearsCredited[dungeon]).toBeCloseTo(1 / (1 - 0.75 ** 2));
    snap.items[chest] = makeItem(chest, [], 1, true);
    const banked = estimate(snap);
    expect(banked.dungeonClearsCredited[dungeon]).toBeCloseTo(0.75 / (1 - 0.75 ** 2));
  });

  it("uses a safe source rather than an unsafe monster alternative", () => {
    const item = "test:Item";
    const snap = makeSnapshot({
      [item]: makeItem(item, [
        { kind: "monster", sourceId: "test:MissingMonster", sourceName: "Monster", probability: 1, quantity: 1 },
        { kind: "skill", sourceId: "melvorD:Smithing", sourceName: "Smithing", probability: 1, quantity: 1 },
      ]),
    });
    const result = estimate(snap);
    expect(result.blockers.some((b) => b.includes(item))).toBe(false);
    expect(result.grindCredit.killsByMonster["test:MissingMonster"]).toBeUndefined();
  });

  it("does not rank modified Smithing costs directly or through dependent recipes", () => {
    const bar = "test:Steel";
    const product = "test:Product";
    const steelSource = {
      kind: "skill" as const, sourceId: "melvorD:Smithing", sourceName: "Smithing: Steel",
      probability: 1, quantity: 1, inputs: [{ itemId: "melvorD:Coal_Ore", quantity: 2 }],
    };
    const snap = makeSnapshot({
      [bar]: makeItem(bar, [steelSource]),
      [product]: makeItem(product, [{
        kind: "skill", sourceId: "melvorD:Fletching", sourceName: "Fletching: Product",
        probability: 1, quantity: 1, inputs: [{ itemId: bar, quantity: 1 }],
      }]),
    });
    snap.skills["melvorD:Smithing"]!.masteryActions = [{
      id: bar, name: "Steel", productId: bar, productQty: 1, levelReq: 1,
      masteryLevel: 1, masteryXp: 0, baseIntervalMs: 2000, baseXp: 1,
      inputs: [{ itemId: "melvorD:Coal_Ore", quantity: 2 }],
    }];
    const mods = emptySimModifiers();
    expect(estimate(snap, { mods }).blockers.some((blocker) => blocker.includes(bar))).toBe(false);
    mods.smithingCoalCostPct = -50;
    const direct = estimate(snap, { mods });
    expect(direct.blockers.some((blocker) => blocker.includes(bar))).toBe(true);
    snap.items[bar]!.discovered = true;
    const indirect = estimate(snap, { mods });
    expect(indirect.blockers.some((blocker) => blocker.includes(product))).toBe(true);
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

  it("blocks locked stronghold tiers while retaining the available Standard reward", () => {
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
    expect(result.strongholdPrerequisiteClearsCredited[id]).toBeUndefined();
    expect(result.strongholdClearsCredited[id]).toBeUndefined();
    expect(result.grindCredit.killsByMonster["melvorD:Golbin"]).toBe(1);
    expect(result.blockers).toContainEqual(expect.stringContaining("test:A1"));
    expect(result.blockers).toContainEqual(expect.stringContaining("test:Superior"));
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
        [stronghold]: { id: stronghold, name: stronghold, monsterIds: ["melvorD:Golbin", "melvorD:Golbin"],
          tierRequiredItems: { standard: [], augmented: [], superior: [] } },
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
    });

    herbSnap.skills["melvorD:Herblore"]!.masteryActions[0]!.masteryLevel = 1;
    const hDirect = estimateItemsAndEconomy({
      snapshot: herbSnap,
      mods: emptySimModifiers(),
      allowManualBossClears: true,
      masteryRemainingBySkill: { "melvorD:Herblore": 50 },
      passiveGpEarned: 0,
      slayerCoinsPerHour: 50_000,
      remainingMonstersHours: 0,
    });
    expect(hLocked.blockers).toContainEqual(expect.stringContaining("Attack_Potion_I"));
    expect(hDirect.blockers).toContainEqual(expect.stringContaining("Attack_Potion_I"));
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
      progressionMode: "milestone",
    });

    expect(lateGp.activeGpPerHour).toBeGreaterThan(earlyGp.activeGpPerHour);
    expect(lateGp.townshipPassiveGpPerHour).toBe(2_500_000);
    expect(lateGp.netGpToFarm).toBe(earlyGp.netGpToFarm);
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
    const base = estimateItemsAndEconomy({
      snapshot: snap,
      mods: emptySimModifiers(),
      allowManualBossClears: true,
      masteryRemainingBySkill: {},
      passiveGpEarned: 0,
      slayerCoinsPerHour: 50_000,
      remainingMonstersHours: 0,
    });

    snap.fishingSecretAreaUnlocked = true;
    snap.skillCatalog = {
      ...snap.skillCatalog!,
      fishingAreas: [{ id: "melvorD:SecretArea", name: "Secret", isSecret: true, fishChance: 70, junkChance: 10, specialChance: 20, fishIds: [] }],
      fishingSpecialWeights: [{ itemId: "melvorD:Ancient_Ring_Of_Mastery", weight: 1, totalWeight: 1000 }],
    };
    const boosted = estimateItemsAndEconomy({
      snapshot: snap,
      mods: emptySimModifiers(),
      allowManualBossClears: true,
      masteryRemainingBySkill: {},
      passiveGpEarned: 0,
      slayerCoinsPerHour: 50_000,
      remainingMonstersHours: 0,
    });

    expect(base.blockers.some((b) => b.includes("Fishing specials"))).toBe(true);
    expect(boosted.blockers.some((b) => b.includes("Fishing specials"))).toBe(true);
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

    it("does not price hypothetical Agility slots behind a built course gap", () => {
      const snapshot = course(2);
      snapshot.agilityBuiltObstacleIds = ["melvorF:CargoNet", "melvorF:RopeSwing"];
      const economy = estimateDynamicGpEconomy({ snapshot, mods: emptySimModifiers(), progressionMode: "milestone" });
      expect(economy.bestMethodName).toBe("Agility Course");
      expect(economy.activeGpPerHour).toBeCloseTo(4625 * 3_600_000 / 1450);
      expect(estimate(snapshot).blockers).toContain(
        "Agility: filling the course gap can reactivate obstacles or a pillar. Rebuild costs and the resulting rates are unverified."
      );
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
      progressionMode: "milestone",
    });
    expect(eco.bestMethodName).toBe("Dragon Javelins");
    expect(eco.activeGpPerHour).toBeGreaterThan(1_000_000);
    expect(eco.townshipPassiveGpPerHour).toBeUndefined();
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
    // A skill-hour aggregate cannot establish how many eligible special rolls occurred.
    expect(resWithFish.blockers.some((b) => b.includes("Fishing specials"))).toBe(true);
    expect(resNoFish.blockers.some((b) => b.includes("Fishing specials"))).toBe(true);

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

  it("uses unlocked Leprechaun+Monkey GP synergy without projecting Town Hall income", () => {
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
    });
    snap.unlockedSummoningSynergies = ["melvorF:Leprechaun|melvorF:Monkey"];
    const unlockedGp = estimateDynamicGpEconomy({
      snapshot: snap,
      mods: emptySimModifiers(),
      totalGpNeeded: 300_000_000,
      progressionMode: "milestone",
    });
    expect(unlockedGp.activeGpPerHour).toBeGreaterThan(lockedGp.activeGpPerHour * 2);
    expect(unlockedGp.bestMethodName).toContain("Leprechaun+Monkey");
    expect(unlockedGp.netGpToFarm).toBe(300_000_000);
  });

  it("values raw fish sales after live and simulated special shifts and junk removal", () => {
    const snapshot = makeFishingSaleSnapshot();
    const mods = emptySimModifiers();
    const run = () => estimateDynamicGpEconomy({ snapshot, mods, progressionMode: "milestone" });
    const fullCatchRate = 10_000 * 3600 * 1.004;

    expect(run().activeGpPerHour).toBeCloseTo(0.75 * fullCatchRate);
    snapshot.globalModifiers.fishingSpecialShiftPct = 5;
    expect(run().activeGpPerHour).toBeCloseTo(0.70 * fullCatchRate);
    mods.fishingSpecialBonusPct = 10;
    expect(run().activeGpPerHour).toBeCloseTo(0.60 * fullCatchRate);
    snapshot.globalModifiers.cannotFishJunk = true;
    expect(run().activeGpPerHour).toBeCloseTo(0.75 * fullCatchRate);
  });

  it("values cape catches after doubling but excludes junk, specials and Lost Chests", () => {
    const snapshot = makeFishingSaleSnapshot();
    const fish = snapshot.skills["melvorD:Fishing"]!;
    const mods = emptySimModifiers();
    const run = () => estimateDynamicGpEconomy({ snapshot, mods, progressionMode: "milestone" });
    fish.fishingDoubleItems = true;
    fish.fishingAdditionalPrimaryPct = 100;
    expect(run().activeGpPerHour).toBeCloseTo(0.75 * (2 * 1.004 + 1) * 10_000 * 3600);
    fish.masteryActions[0]!.masteryLevel = 99;
    expect(run().activeGpPerHour).toBeCloseTo(0.87 * 5 * 10_000 * 3600);
    mods.skillDoubleItemsFlag[fish.id] = true;
    expect(run().activeGpPerHour).toBeCloseTo(0.87 * 5 * 10_000 * 3600);
    delete snapshot.skillCatalog;
    fish.masteryActions = [];
    expect(run()).toMatchObject({ bestMethodName: "Mining + Gem Gloves", activeGpPerHour: 650_000 });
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
    expect(economy.activeGpPerHour).toBeCloseTo((0.6 * (10_000 * 1.004 + 0.75 * 10_000) - 180) / (1 / 3600 + 0.00008));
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
    // Synthetic NPCs lack captured failure damage, so make both attempts certain.
    snap.globalModifiers.thievingStealth = 1_000;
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

  it("requires both discovered marks and Summoning levels before advising a synergy", () => {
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
    const missingMarks = estimateDynamicGpEconomy({ snapshot: snap, mods: emptySimModifiers() });
    expect(missingMarks.bestMethodName).toBe("Thieving: Knight");
    snap.summoningMarkCounts = { "melvorF:Leprechaun": 1, "melvorF:Monkey": 1 };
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
    expect(eco.townshipPassiveGpPerHour).toBeUndefined();
    expect(eco.townHallAdvice).toMatchObject({ status: "unknown", reason: expect.stringContaining("count") });
    expect(eco.townHallAdvice.builtHalls).toBeUndefined();
  });

  it.each([
    [79, 40_000, 0, "locked"],
    [80, 39_999, 1, "locked"],
    [80, 40_000, 1, "unknown"],
    [80, 39_999, 8, "complete"],
  ] as const)("uses saved Town Hall conditions at level %i, population %i and %i built", (level, population, builtHalls, status) => {
    const snap = makeSnapshot({}, { townshipPopulation: population, townHallCount: builtHalls, townshipGpPerHour: 1000 });
    snap.skills["melvorD:Township"] = makeSkill("melvorD:Township", "Township", level, 0);
    const eco = estimateDynamicGpEconomy({
      snapshot: snap, mods: emptySimModifiers(), totalGpNeeded: 300_000_000, progressionMode: "milestone",
    });
    expect(eco.townshipPassiveGpPerHour).toBe(1000);
    expect(eco.netGpToFarm).toBe(300_000_000);
    expect(eco.townHallAdvice).toMatchObject({ status, builtHalls, maxHalls: 8 });
    if (status === "unknown") expect(eco.townHallAdvice).toMatchObject({ reason: expect.stringContaining("repair costs") });
  });

  it.each(["owned", "milestone"] as const)("preserves missing and zero tax without spending future income in %s mode", (progressionMode) => {
    const snapshot = makeSnapshot({});
    const estimate = () => estimateDynamicGpEconomy({
      snapshot, mods: emptySimModifiers(), totalGpNeeded: 500_000, progressionMode,
    });
    const missing = estimate();
    expect(missing.townshipPassiveGpPerHour).toBeUndefined();
    expect(missing.netGpToFarm).toBe(500_000);
    snapshot.townshipGpPerHour = 0;
    const zero = estimate();
    expect(zero.townshipPassiveGpPerHour).toBe(0);
    expect(zero.netGpToFarm).toBe(500_000);
    snapshot.townshipGpPerHour = 100_000;
    expect(estimate().netGpToFarm).toBe(500_000);
  });

  it("reports a known Town Hall lock even when the saved count is missing", () => {
    const snap = makeSnapshot({}, { townshipPopulation: 39_999 });
    snap.skills["melvorD:Township"] = makeSkill("melvorD:Township", "Township", 80, 0);
    const advice = estimateDynamicGpEconomy({ snapshot: snap, mods: emptySimModifiers() }).townHallAdvice;
    expect(advice).toMatchObject({ status: "locked", reason: "Population 39999 is below 40,000." });
    expect(advice.builtHalls).toBeUndefined();
  });

  it("distinguishes a locked Township and unavailable Township level", () => {
    const snap = makeSnapshot({}, { townHallCount: 0, townshipPopulation: 40_000 });
    const status = () => estimateDynamicGpEconomy({ snapshot: snap, mods: emptySimModifiers() }).townHallAdvice;
    expect(status()).toMatchObject({ status: "unknown", reason: expect.stringContaining("Township level") });
    snap.skills["melvorD:Township"] = { ...makeSkill("melvorD:Township", "Township", 80, 0), unlocked: false };
    expect(status()).toMatchObject({ status: "locked", reason: "Township is locked." });
  });

  it("distinguishes unverified Town Hall tax from a missing population", () => {
    const snap = makeSnapshot({}, { townHallCount: 1 });
    snap.skills["melvorD:Township"] = makeSkill("melvorD:Township", "Township", 80, 0);
    const status = () => estimateDynamicGpEconomy({ snapshot: snap, mods: emptySimModifiers() }).townHallAdvice;
    expect(status()).toMatchObject({ status: "unknown", builtHalls: 1, reason: expect.stringContaining("population") });
    snap.townshipPopulation = 40_000;
    expect(status()).toMatchObject({ status: "unknown", builtHalls: 1, reason: expect.stringContaining("Current tax income is unavailable") });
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
