import { describe, expect, it } from "vitest";
import {
  captureCompletionSnapshot,
  invalidateStaticCatalogCache,
  wasLastStaticCatalogCacheHit,
} from "./snapshot.ts";

describe("snapshot", () => {
  it("captures shaft alternatives as distinct paid sources, never a free source", () => {
    const shafts = { id: "melvorF:Arrow_Shafts", namespace: "melvorF", name: "Shafts" };
    const normal = { id: "melvorD:Normal_Logs" };
    const redwood = { id: "melvorD:Redwood_Logs" };
    const fletching = {
      id: "melvorD:Fletching", namespace: "melvorD", name: "Fletching", level: 99, hasMastery: true,
      actions: { allObjects: [{ ...shafts, product: shafts, baseQuantity: 15, alternativeCosts: [
        { itemCosts: [{ item: normal, quantity: 1 }], quantityMultiplier: 1 },
        { itemCosts: [{ item: redwood, quantity: 1 }], quantityMultiplier: 9 },
      ] }] },
    };
    const snap = captureCompletionSnapshot({
      skills: { allObjects: [fletching] }, items: { allObjects: [shafts] },
    } as unknown as Game);
    expect(snap.items[shafts.id]!.sources).toMatchObject([
      { inputs: [{ itemId: normal.id, quantity: 1 }], quantity: 15 },
      { inputs: [{ itemId: redwood.id, quantity: 1 }], quantity: 135 },
    ]);
  });

  it("withholds malformed shaft alternatives without removing ordinary free gathering", () => {
    const shafts = { id: "melvorF:Arrow_Shafts", namespace: "melvorF", name: "Shafts" };
    const ore = { id: "melvorD:Ore", namespace: "melvorD", name: "Ore" };
    const fletching = { id: "melvorD:Fletching", namespace: "melvorD", name: "Fletching", level: 99,
      hasMastery: true, actions: { allObjects: [
        { ...shafts, product: shafts, alternativeCosts: [{ itemCosts: [], quantityMultiplier: 1 }] },
      ] } };
    const mining = { id: "melvorD:Mining", namespace: "melvorD", name: "Mining", level: 99,
      hasMastery: true, actions: { allObjects: [{ ...ore, product: ore, alternativeCosts: [] }] } };
    const snap = captureCompletionSnapshot({
      skills: { allObjects: [fletching, mining] }, items: { allObjects: [shafts, ore] },
    } as unknown as Game);
    expect(snap.items[shafts.id]!.sources).toEqual([]);
    expect(snap.items[ore.id]!.sources).toHaveLength(1);
  });
  it("captures Freeze as a stun without misclassifying Frostburn", () => {
    const elementalImpact = (kind: "Frostburn" | "Freeze") => ({
      attack: {
        id: `melvorF:ElementalImpact${kind}`,
        defaultChance: 5,
        cantMiss: true,
        onhitEffects: [{
          effect: { id: `melvorD:${kind}` },
          baseChance: 100,
          ...(kind === "Freeze" ? { initialParams: { turns: 1 } } : {}),
        }],
        damage: [{ maxRoll: "MaxHit", maxPercent: 100 }],
      },
    });
    const snap = captureCompletionSnapshot({
      monsters: {
        allObjects: [{
          id: "melvorF:Elementalist",
          namespace: "melvorF",
          name: "Elementalist",
          specialAttacks: [elementalImpact("Frostburn"), elementalImpact("Freeze")],
        }],
      },
    } as unknown as Game);
    expect(snap.monsters["melvorF:Elementalist"]?.specialAttacks).toMatchObject([
      { id: "melvorF:ElementalImpactFrostburn", chance: 5, stunChance: 0, stunTurns: 0 },
      { id: "melvorF:ElementalImpactFreeze", chance: 5, stunChance: 100, stunTurns: 1 },
    ]);
  });

  it("keeps Lemon Cake in the item log without granting a mastery level or assuming its recipe is unlocked", () => {
    const cake = { id: "melvorF:Lemon_Cake", namespace: "melvorF", name: "Lemon Cake" };
    const shrimp = { id: "melvorD:Shrimp", namespace: "melvorD", name: "Shrimp" };
    const cooking = {
      id: "melvorD:Cooking",
      namespace: "melvorD",
      name: "Cooking",
      level: 99,
      hasMastery: true,
      actions: { allObjects: [
        { ...cake, hasMastery: false, product: cake },
        { ...shrimp, hasMastery: true, product: shrimp },
        { id: "melvorD:Trout", namespace: "melvorD" },
      ] },
    };
    const snap = captureCompletionSnapshot({
      skills: { allObjects: [cooking] },
      items: { allObjects: [cake, shrimp] },
    } as unknown as Game);
    const skill = snap.skills[cooking.id]!;
    expect(skill.masteryActions.map((action) => action.id)).toEqual([shrimp.id, "melvorD:Trout"]);
    expect(skill.realmCurrentMasteryLevels).toBe(2);
    expect(snap.items[cake.id]?.sources).toEqual([]);
    expect(snap.items[shrimp.id]?.sources).toContainEqual(expect.objectContaining({ sourceId: cooking.id }));
    expect(snap.currentProgress.masteryMax).toBe(54_945);
  });

  it("asks the live game for realm-scoped skill modifiers", () => {
    class ModifierQuery {
      constructor(public scope: { realm?: unknown }) {}
    }
    const skill = {
      id: "melvorD:Mining",
      namespace: "melvorD",
      name: "Mining",
      level: 99,
      xp: 13_034_431,
      modQuery: new ModifierQuery({}),
      actions: { allObjects: [] },
    };
    const snap = captureCompletionSnapshot({
      defaultRealm: { id: "melvorD:Melvor" },
      skills: { allObjects: [skill] },
      modifiers: {
        getValue: (id: string, query: ModifierQuery) => (id === "melvorD:flatSkillInterval" && query.scope.realm ? -200 : 0),
      },
    } as unknown as Game);
    expect(snap.skills["melvorD:Mining"]?.flatIntervalModMs).toBe(-200);
  });

  it("keeps native Agility obstacle bonuses separate from global GP and falls back to scoped modifiers", () => {
    const obstacle = { id: "melvorF:PitJump", namespace: "melvorF", name: "Pit Jump", level: 30 };
    const gp = { id: "melvorD:GP", modQuery: {} };
    const skill = {
      id: "melvorD:Agility",
      namespace: "melvorD",
      name: "Agility",
      level: 99,
      hasMastery: true,
      actions: { allObjects: [obstacle] },
      actionMastery: new Map(),
      getCurrencyModifierQuery: () => obstacle,
    };
    const capture = (getCurrencyModifier?: (currency: unknown, action: unknown) => number) =>
      captureCompletionSnapshot({
        defaultRealm: { id: "melvorD:Melvor" },
        gp,
        skills: { allObjects: [{ ...skill, getCurrencyModifier }] },
        modifiers: {
          getValue: (id: string, query: unknown) => {
            if (id === "melvorD:currencyGain") return query === obstacle ? 15 : 10;
            return id === "melvorD:flatCurrencyGain" && query === obstacle ? 7 : 0;
          },
        },
      } as unknown as Game).skills[skill.id]?.masteryActions[0];

    expect(capture((currency, action) => currency === gp && action === obstacle ? 65 : 0)).toMatchObject({
      agilityGpGainPct: 55, agilityFlatGp: 7,
    });
    expect(capture()).toMatchObject({ agilityGpGainPct: 5, agilityFlatGp: 7 });
  });

  it("extracts Base Game skills, items, monsters, pets, and flags while ignoring expansion entries", () => {
    const mockMap = (entries: Array<[string, number]>) => ({
      getCompValue: (ns: string) =>
        ns === "melvorBaseGame"
          ? entries.filter(([k]) => k === "melvorD" || k === "melvorF").reduce((s, [, v]) => s + v, 0)
          : 0,
    });

    const wcSkill = {
      id: "melvorD:Woodcutting",
      namespace: "melvorD",
      name: "Woodcutting",
      level: 85,
      virtualLevel: 85,
      xp: 3_258_594,
      isCombat: false,
      hasMastery: true,
      isUnlocked: true,
      modQuery: {},
      _masteryPoolXP: new Map([["realm", 1_000_000]]),
      getMasteryPoolCap: () => 5_500_000,
      getBaseMasteryPoolCap: () => 5_500_000,
      getTrueTotalMasteryActionsInRealm: () => 11,
      totalUnlockedMasteryActionsInRealm: new Map([["realm", 9]]),
      getTotalCurrentMasteryLevelInRealm: () => 321,
      masteryTokenChance: 0.0654,
      actions: {
        allObjects: [
          {
            id: "melvorD:Normal_Tree",
            namespace: "melvorD",
            name: "Normal Tree",
            level: 1,
            baseInterval: 3000,
            baseExperience: 10,
            baseQuantity: 1,
            product: { id: "melvorD:Normal_Logs" },
            potions: [{ id: "melvorD:Test_Potion_I" }, { id: "melvorD:Test_Potion_II" }],
            nonShardItemCosts: [{ id: "melvorD:Shrimp" }],
          },
          {
            id: "melvorTotH:Spruce_Tree",
            namespace: "melvorTotH",
            name: "Spruce Tree",
            level: 105,
            baseInterval: 8000,
            baseExperience: 300,
            baseQuantity: 1,
            product: { id: "melvorTotH:Spruce_Logs" },
          },
        ],
      },
      actionMastery: new Map(),
    };

    const fmAction = {
      id: "melvorD:Yew_Logs",
      namespace: "melvorD",
      name: "Yew Logs",
      level: 60,
      baseInterval: 7000,
      baseExperience: 202,
      log: { id: "melvorD:Yew_Logs" },
      primaryProducts: [{ id: "melvorD:Coal_Ore", namespace: "melvorD" }],
      secondaryProducts: [{ id: "melvorF:Ash", namespace: "melvorF" }],
    };
    const fmSkill = {
      id: "melvorD:Firemaking",
      namespace: "melvorD",
      name: "Firemaking",
      level: 99,
      virtualLevel: 99,
      xp: 13_152_113,
      isCombat: false,
      hasMastery: true,
      isUnlocked: true,
      _masteryPoolXP: new Map([["realm", 2_141_977]]),
      getMasteryPoolCap: () => 5_500_000,
      // Mastery level 92 on the sample log bakes -9.2% into the modifier.
      getPercentageIntervalModifier: () => -29.2,
      getMasteryLevel: () => 92,
      actions: { allObjects: [fmAction] },
      actionMastery: new Map(),
      // Live skill-level product maps: chance is a percentage, quantity per product.
      primaryProducts: new Map([[{ id: "melvorD:Coal_Ore" }, { chance: 40, quantity: 1 }]]),
      secondaryProducts: new Map([[{ id: "melvorF:Ash" }, { chance: 20, quantity: 1 }]]),
    };

    const mockGame = {
      defaultRealm: "realm",
      currentGamemode: { id: "melvorF:Hardcore", name: "Hardcore", isPermaDeath: true },
      registeredNamespaces: { hasNamespace: (ns: string) => ns === "melvorTotH" },
      gp: { amount: 12_500_000 },
      slayerCoins: { amount: 50_000 },
      modifiers: { getValue: () => 0 },
      skills: { allObjects: [wcSkill, fmSkill] },
      items: {
        allObjects: [
          {
            id: "melvorD:Normal_Logs",
            namespace: "melvorD",
            name: "Normal Logs",
            ignoreCompletion: false,
            sellsFor: { quantity: 1 },
            type: "Logs",
            category: "Woodcutting",
          },
          {
            id: "melvorF:Cape_of_Completion",
            namespace: "melvorF",
            name: "Cape of Completion",
            ignoreCompletion: true,
            sellsFor: { quantity: 0 },
            type: "Cape",
            category: "Combat",
          },
          {
            id: "melvorTotH:Spruce_Logs",
            namespace: "melvorTotH",
            name: "Spruce Logs",
            ignoreCompletion: false,
            sellsFor: { quantity: 100 },
            type: "Logs",
            category: "Woodcutting",
          },
          {
            id: "melvorD:Coal_Ore",
            namespace: "melvorD",
            name: "Coal Ore",
            ignoreCompletion: false,
            sellsFor: { quantity: 1 },
            type: "Ore",
            category: "Mining",
          },
          {
            id: "melvorF:Ash",
            namespace: "melvorF",
            name: "Ash",
            ignoreCompletion: false,
            sellsFor: { quantity: 1 },
            type: "Misc",
            category: "Firemaking",
          },
        ],
      },
      monsters: { allObjects: [] },
      dungeons: { allObjects: [] },
      slayerAreas: { allObjects: [] },
      strongholds: { allObjects: [] },
      pets: {
        allObjects: [
          { id: "melvorD:Beavis", namespace: "melvorD", name: "Beavis", ignoreCompletion: false, skill: wcSkill },
          { id: "melvorTotH:ExpPet", namespace: "melvorTotH", name: "ExpPet", ignoreCompletion: false },
        ],
      },
      shop: { purchases: { allObjects: [] }, upgradesPurchased: new Map() },
      bank: { getQty: () => 25, itemUpgrades: new Map() },
      stats: { itemFindCount: () => 5, monsterKillCount: () => 0 },
      petManager: { isPetUnlocked: () => false },
      combat: {
        player: {
          attackType: "melee",
          stats: { maxHitpoints: 990, attackInterval: 2400, accuracy: 10_000, minHit: 50, maxHit: 300, evasion: { melee: 8000, ranged: 8000, magic: 8000 } },
          equipment: { checkForItem: () => false },
        },
        getDungeonCompleteCount: () => 0,
      },
      agility: { activeCourse: { builtObstacles: new Map(), builtPillars: new Map() } },
      astrology: { actions: { allObjects: [] } },
      summoning: { actions: { allObjects: [] }, getMarkCount: () => 0 },
      township: { tasks: { tasksCompleted: 12 }, totalBuildings: 4 },
      farming: { plots: { allObjects: [] } },
      completion: {
        totalProgressBaseGame: 62.5,
        skillLevelProgress: { currentCount: mockMap([["melvorD", 85]]), maximumCount: mockMap([["melvorD", 2376]]) },
        masteryProgress: { currentCount: mockMap([["melvorD", 1]]), maximumCount: mockMap([["melvorD", 990]]) },
        itemProgress: { currentCount: mockMap([["melvorD", 1]]), maximumCount: mockMap([["melvorD", 1281]]) },
        monsterProgress: { currentCount: mockMap([["melvorD", 0]]), maximumCount: mockMap([["melvorD", 161]]) },
        petProgress: { currentCount: mockMap([["melvorD", 0]]), maximumCount: mockMap([["melvorD", 56]]) },
      },
    } as unknown as Game;

    const snap = captureCompletionSnapshot(mockGame);
    expect(snap.currentProgress.masteryMax).toBe(990);
    expect(snap.isHardcore).toBe(true);
    expect(snap.isSupportedMode).toBe(true);
    expect(snap.hasExpansionsActive).toBe(true);
    expect(Object.keys(snap.skills)).toEqual(["melvorD:Woodcutting", "melvorD:Firemaking"]);
    const wc = snap.skills["melvorD:Woodcutting"]!;
    expect(wc.baseMasteryPoolCap).toBe(5_500_000);
    expect(wc.realmTotalMasteryActions).toBe(11);
    expect(wc.realmUnlockedMasteryActions).toBe(9);
    expect(wc.realmCurrentMasteryLevels).toBe(321);
    expect(wc.masteryTokenChancePct).toBeCloseTo(0.0654, 6);
    expect(wc.masteryActions[0]?.potionIds).toEqual(["melvorD:Test_Potion_I", "melvorD:Test_Potion_II"]);
    const fm = snap.skills["melvorD:Firemaking"]!;
    expect(fm.intervalModPct).toBeCloseTo(-20, 6);
    expect(fm.baseMasteryPoolCap).toBe(500_000);

    // Regression: with the realm getters absent, the unlocked/total/levels fallbacks must model
    // the base action set at the player's CURRENT level — a Lv 30 snapshot unlocks only the
    // level-1 tree, never the level-99 or realm-wide counts masteryFormulaCounts would inherit.
    const lowWc = {
      ...wcSkill,
      level: 30,
      virtualLevel: 30,
      getTrueTotalMasteryActionsInRealm: undefined,
      totalUnlockedMasteryActionsInRealm: new Map(),
      getTotalCurrentMasteryLevelInRealm: undefined,
    };
    const lowSnap = captureCompletionSnapshot({
      ...mockGame,
      skills: { allObjects: [lowWc, fmSkill] },
    } as unknown as Game);
    const lowCap = lowSnap.skills["melvorD:Woodcutting"]!;
    expect(lowCap.realmTotalMasteryActions).toBe(1);
    expect(lowCap.realmUnlockedMasteryActions).toBe(1);
    expect(lowCap.realmCurrentMasteryLevels).toBe(
      lowCap.masteryActions.reduce((s, a) => s + a.masteryLevel, 0)
    );
    expect(snap.skills["melvorD:Woodcutting"]?.masteryActions.map((a) => a.id)).toEqual(["melvorD:Normal_Tree"]);
    expect(Object.keys(snap.items).sort()).toEqual(["melvorD:Coal_Ore", "melvorD:Normal_Logs", "melvorF:Ash"]);
    expect(Object.keys(snap.pets)).toEqual(["melvorD:Beavis"]);
    expect(snap.currentProgress.totalPercent).toBe(62.5);

    // Firemaking per-product chance/quantity captured from the skill-level product maps
    // (chance is a percentage: 40 → 0.4, 20 → 0.2).
    const coalSrc = snap.items["melvorD:Coal_Ore"]?.sources.find((s) => s.sourceId === "melvorD:Firemaking");
    expect(coalSrc?.probability).toBeCloseTo(0.4, 9);
    expect(coalSrc?.quantity).toBe(1);
    const ashSrc = snap.items["melvorF:Ash"]?.sources.find((s) => s.sourceId === "melvorD:Firemaking");
    expect(ashSrc?.probability).toBeCloseTo(0.2, 9);

    // Without the skill-level maps the legacy literals stay (mock fallback: 1 / 0.4).
    const fmNoMaps = { ...fmSkill, primaryProducts: undefined, secondaryProducts: undefined };
    const snapNoMaps = captureCompletionSnapshot({
      ...mockGame,
      skills: { allObjects: [wcSkill, fmNoMaps] },
    } as unknown as Game);
    const coalFallback = snapNoMaps.items["melvorD:Coal_Ore"]?.sources.find(
      (s) => s.sourceId === "melvorD:Firemaking"
    );
    expect(coalFallback?.probability).toBe(1);
    const ashFallback = snapNoMaps.items["melvorF:Ash"]?.sources.find(
      (s) => s.sourceId === "melvorD:Firemaking"
    );
    expect(ashFallback?.probability).toBe(0.4);

    // Per-product floors keep a near-zero chance from implying infinite grind time and a zero
    // quantity from dividing by zero: a 0.005% chance floors to the 0.0001 fraction minimum and a
    // 0 quantity floors to 1. Per-action product entries supply only ids — the chance/quantity
    // fields below (99 / 5) must be ignored in favor of the skill-level map, and a product the
    // action references but the (present) map lacks (Ash) falls back to the legacy literal. The
    // per-action scaling API (getPrimaryProductInfo / computeProductInfo) must never be consulted;
    // it returns divergent values so any accidental use would fail the assertions below.
    const fmFloorSkill = {
      ...fmSkill,
      getPrimaryProductInfo: () => ({ chance: 999, quantity: 50 }),
      computeProductInfo: () => ({ chance: 999, quantity: 50 }),
      actions: {
        allObjects: [
          {
            ...fmAction,
            primaryProducts: [
              { id: "melvorD:Coal_Ore", namespace: "melvorD", chance: 99, quantity: 5 },
              { id: "melvorF:Ash", namespace: "melvorF" },
            ],
            secondaryProducts: [],
          },
        ],
      },
      primaryProducts: new Map([[{ id: "melvorD:Coal_Ore" }, { chance: 0.005, quantity: 0 }]]),
      secondaryProducts: new Map(),
    };
    const snapFloors = captureCompletionSnapshot({
      ...mockGame,
      skills: { allObjects: [wcSkill, fmFloorSkill] },
    } as unknown as Game);
    const coalFloor = snapFloors.items["melvorD:Coal_Ore"]?.sources.find(
      (s) => s.sourceId === "melvorD:Firemaking"
    );
    // The map's 0.005% floors to 0.0001 (the action's 99% is ignored); the map's 0 quantity floors
    // to 1 (the action's 5 is ignored).
    expect(coalFloor?.probability).toBeCloseTo(0.0001, 9);
    expect(coalFloor?.quantity).toBe(1);
    // Ash is referenced by the action but absent from the (present) skill-level map → legacy fallback.
    const ashPrimary = snapFloors.items["melvorF:Ash"]?.sources.find(
      (s) => s.sourceId === "melvorD:Firemaking"
    );
    expect(ashPrimary?.probability).toBe(1);

    // Live modifier properties read directly (verified against the running game: the manager
    // exposes numeric modifier props; getValue(id) alone throws). Absent props fall back to 0.
    const snapHerb = captureCompletionSnapshot({
      ...mockGame,
      modifiers: { randomHerblorePotionChance: 40 },
    } as unknown as Game);
    expect(snapHerb.globalModifiers.randomHerblorePotionChancePct).toBe(40);
    expect(snap.globalModifiers.randomHerblorePotionChancePct).toBe(0);
  });

  it("caches static base catalog per game instance while updating dynamic quantities and honoring invalidation", () => {
    let bankQty = 10;
    let shopGetterCalls = 0;
    const itemObj = {
      id: "melvorD:Normal_Logs",
      namespace: "melvorD",
      name: "Normal Logs",
      ignoreCompletion: false,
      sellsFor: { quantity: 1 },
      type: "Logs",
      category: "Woodcutting",
    };
    const mockGame = {
      defaultRealm: "realm",
      currentGamemode: { id: "melvorD:Standard", name: "Standard", isPermaDeath: false },
      registeredNamespaces: { hasNamespace: () => false },
      gp: { amount: 0 },
      slayerCoins: { amount: 0 },
      modifiers: { getValue: () => 0 },
      skills: { allObjects: [] },
      items: { allObjects: [itemObj] },
      monsters: { allObjects: [] },
      dungeons: { allObjects: [] },
      slayerAreas: { allObjects: [] },
      strongholds: { allObjects: [] },
      pets: { allObjects: [] },
      shop: {
        purchases: {
          get allObjects() {
            shopGetterCalls += 1;
            return [];
          },
        },
        upgradesPurchased: new Map(),
      },
      bank: { getQty: () => bankQty, itemUpgrades: new Map() },
      stats: { itemFindCount: () => (bankQty > 0 ? 1 : 0), monsterKillCount: () => 0 },
      petManager: { isPetUnlocked: () => false },
      combat: {
        player: {
          attackType: "melee",
          stats: { maxHitpoints: 100, attackInterval: 2400, accuracy: 100, minHit: 1, maxHit: 10, evasion: { melee: 100, ranged: 100, magic: 100 } },
          equipment: { checkForItem: () => false },
        },
        getDungeonCompleteCount: () => 0,
      },
      agility: { activeCourse: { builtObstacles: new Map(), builtPillars: new Map() } },
      astrology: { actions: { allObjects: [] } },
      summoning: { actions: { allObjects: [] }, getMarkCount: () => 0 },
      township: { tasks: { tasksCompleted: 0 }, totalBuildings: 0 },
      farming: { plots: { allObjects: [] } },
      completion: {},
    } as unknown as Game;

    const first = captureCompletionSnapshot(mockGame);
    expect(wasLastStaticCatalogCacheHit()).toBe(false);
    expect(first.items["melvorD:Normal_Logs"]?.bankQty).toBe(10);
    expect(first.skillCatalog?.herbloreTierMasteryLevels).toEqual([1, 20, 50, 90]);
    expect(first.townshipCatalog?.townHallMaxUpgrades).toBe(8);
    expect(first.combat.damageReductionCapPct).toBe(95);
    const callsAfterFirst = shopGetterCalls;
    expect(callsAfterFirst).toBeGreaterThan(0);

    bankQty = 42;
    const second = captureCompletionSnapshot(mockGame);
    expect(wasLastStaticCatalogCacheHit()).toBe(true);
    expect(second.items["melvorD:Normal_Logs"]?.bankQty).toBe(42);
    expect(shopGetterCalls).toBe(callsAfterFirst);

    invalidateStaticCatalogCache(mockGame);
    captureCompletionSnapshot(mockGame);
    expect(wasLastStaticCatalogCacheHit()).toBe(false);
    expect(shopGetterCalls).toBeGreaterThan(callsAfterFirst);
  });

  it("captures specialAttacks, stronghold tier passives, and dynamic agility/township state", () => {
    let agilityObsCost = 50_000;
    let hallModifierMult = 1;
    const completedTasks = new Set<unknown>();
    const task1 = {
      id: "melvorF:Task1",
      namespace: "melvorF",
      goals: { itemGoals: [{ item: { id: "melvorD:Normal_Logs" }, quantity: 50 }] },
    };

    const mockGame = {
      defaultRealm: "realm",
      currentGamemode: { id: "melvorD:Standard", name: "Standard", isPermaDeath: false },
      registeredNamespaces: { hasNamespace: () => false },
      gp: { amount: 1_000_000 },
      slayerCoins: { amount: 0 },
      modifiers: { getValue: () => 0 },
      skills: { allObjects: [] },
      items: {
        allObjects: [],
        equipment: {
          allObjects: [
            {
              id: "melvorF:Stormsnap",
              namespace: "melvorF",
              name: "Stormsnap",
              ignoreCompletion: false,
              validSlots: [{ id: "melvorD:Weapon" }],
              occupies: [],
              equipmentStats: [{ key: "attackSpeed", value: 2600 }],
              modifiers: [],
              specialAttacks: [
                {
                  chance: 20,
                  attack: { id: "melvorF:StormsnapSpecial", attackCount: 1, cantMiss: true, damage: [{ maxRoll: "Fixed", maxPercent: 100 }] },
                },
              ],
            },
          ],
        },
      },
      monsters: {
        allObjects: [
          {
            id: "melvorF:BossTest",
            namespace: "melvorF",
            name: "Boss Test",
            combatLevel: 200,
            isBoss: true,
            levels: { Hitpoints: 100, Attack: 80, Strength: 80, Defence: 80, Ranged: 1, Magic: 90 },
            equipmentStats: [{ key: "attackSpeed", value: 3000 }],
            specialAttacks: [
              {
                chance: 25,
                attack: { id: "melvorF:BossSpec", attackCount: 2, damage: [{ maxRoll: "Normal", maxPercent: 120 }] },
              },
            ],
            lootTable: { totalWeight: 1, drops: [] },
          },
        ],
      },
      dungeons: { allObjects: [] },
      strongholds: {
        allObjects: [
          {
            id: "melvorF:StrongholdOfTheGods",
            namespace: "melvorF",
            name: "Stronghold of the Gods",
            monsters: [{ id: "melvorF:BossTest" }],
            tiers: {
              Standard: { requiredItems: [] },
              Augmented: { requiredItems: [{ id: "melvorF:Aug_Gem" }] },
              Superior: {
                requiredItems: [{ id: "melvorF:Sup_Gem" }],
                passives: [
                  {
                    id: "melvorF:StrongholdDamageModifier82",
                    modifiers: [{ modifier: { id: "melvorD:damageDealtToAllMonsters" }, value: 82 }],
                  },
                ],
              },
            },
          },
        ],
      },
      pets: { allObjects: [] },
      shop: { purchases: { allObjects: [] }, upgradesPurchased: new Map() },
      combat: {
        player: {
          attackType: "melee",
          stats: { maxHitpoints: 100, attackInterval: 2400, accuracy: 100, minHit: 1, maxHit: 10, evasion: { melee: 100, ranged: 100, magic: 100 } },
          equipment: { checkForItem: () => false },
        },
        getDungeonCompleteCount: () => 0,
      },
      agility: {
        activeCourse: { builtObstacles: new Map(), builtPillars: new Map() },
        actions: {
          allObjects: [
            { id: "melvorF:Cargo_Net", namespace: "melvorF", name: "Cargo Net", category: 0, level: 1, baseInterval: 3000, baseExperience: 10 },
          ],
        },
        pillars: { allObjects: [] },
        getObstacleBuildCosts: () => ({
          getCurrencyQuantityArray: () => [{ currency: { id: "melvorD:GP" }, quantity: agilityObsCost }],
          getItemQuantityArray: () => [],
        }),
      },
      astrology: { actions: { allObjects: [] } },
      summoning: { actions: { allObjects: [] }, getMarkCount: () => 0 },
      township: {
        buildings: {
          allObjects: [
            {
              id: "melvorF:House",
              namespace: "melvorF",
              tier: 1,
              maxUpgrades: 8,
              biomes: [{}],
              provides: new Map([["b1", { population: 20 }]]),
            },
          ],
          getObjectByID: (id: string) =>
            id === "melvorF:Town_Hall"
              ? { maxUpgrades: 8, costs: new Map([["b1", [{ resource: { id: "melvorF:GP" }, quantity: 100_000_000 }]]]) }
              : undefined,
        },
        modifyBuildingResourceCost: (q: number) => q * hallModifierMult,
        tasks: { tasks: { allObjects: [task1] }, completedTasks, tasksCompleted: 0 },
        totalBuildings: 0,
      },
      farming: { plots: { allObjects: [] } },
      completion: {},
    } as unknown as Game;

    const first = captureCompletionSnapshot(mockGame);
    expect(first.combatCatalog?.equipment["melvorF:Stormsnap"]?.specialAttacks?.[0]?.cantMiss).toBe(true);
    expect(first.monsters["melvorF:BossTest"]?.magicLevel).toBe(90);
    expect(first.monsters["melvorF:BossTest"]?.minHit).toBe(1);
    expect(first.monsters["melvorF:BossTest"]?.specialAttacks?.[0]?.attackCount).toBe(2);
    expect(first.strongholds?.["melvorF:StrongholdOfTheGods"]?.tierRequiredItems?.augmented).toEqual(["melvorF:Aug_Gem"]);
    expect(first.strongholds?.["melvorF:StrongholdOfTheGods"]?.superiorPassives?.[0]?.value).toBe(82);
    expect(first.agilityCatalog?.obstacles[0]?.liveGpCost).toBe(50_000);
    expect(first.townshipCatalog?.townHallGpCost).toBe(100_000_000);
    expect(first.townshipCatalog?.incompleteTasksCount).toBe(1);
    expect(first.townshipCatalog?.housingBuildings?.[0]?.popPerBuilding).toBe(20);

    // Mutate dynamic state and verify cached static catalog still refreshes dynamic costs/tasks.
    agilityObsCost = 30_000;
    hallModifierMult = 0.5;
    completedTasks.add(task1);
    const second = captureCompletionSnapshot(mockGame);
    expect(wasLastStaticCatalogCacheHit()).toBe(true);
    expect(second.agilityCatalog?.obstacles[0]?.liveGpCost).toBe(30_000);
    expect(second.townshipCatalog?.townHallGpCost).toBe(50_000_000);
    expect(second.townshipCatalog?.incompleteTasksCount).toBe(0);
  });

  it.each([true, false])("strips only applied Ancient Sword and Guardian Amulet conditions (active: %s)", (isActive) => {
    const damage = { id: "melvorD:damageDealtToAllMonsters" };
    const resistance = { id: "melvorD:flatResistance" };
    const sword = { modifiers: [{ modifier: damage, value: -20 }] };
    const amulet = {
      modifiers: [
        { modifier: resistance, value: 5 },
        { modifier: { id: "melvorD:attackInterval" }, value: 10 },
        { modifier: resistance, value: 8, damageType: { id: "melvorItA:Abyssal" } },
      ],
    };
    const weapon = { id: "melvorD:Ancient_Sword", modifiers: [{ modifier: damage, value: 20 }], conditionalModifiers: [sword] };
    const unrelated = { modifiers: [{ modifier: resistance, value: 3 }] };
    const snap = captureCompletionSnapshot({
      combat: {
        activeConditionalModifiers: new Map([
          [sword, { isActive, mult: 1 }],
          [amulet, { isActive, mult: 2 }],
          [unrelated, { isActive: true, mult: 1 }],
        ]),
        player: {
          equipment: { equippedArray: [
            { item: weapon },
            { item: { id: "melvorF:Guardian_Amulet", conditionalModifiers: [amulet] } },
          ] },
        },
      },
      modifiers: {
        damageDealtToAllMonsters: isActive ? 7 : 27,
        flatResistance: isActive ? 13 : 3,
        attackInterval: isActive ? 16 : -4,
      },
    } as unknown as Game);
    expect(snap.combat.passiveModifiers).toMatchObject({ damageDealtPct: 7, damageReductionPct: 3, attackIntervalPct: -4 });
  });

  it.each([
    "melvorF:Gold_Sapphire_Necklace",
    "melvorF:Gold_Emerald_Necklace",
    "melvorF:Gold_Diamond_Necklace",
  ])("removes %s resistance only while the live matchup is active", (id) => {
    const matchup = { modifiers: [{ modifier: { id: "melvorD:flatResistance" }, value: 1 }] };
    const item = { id, conditionalModifiers: [matchup] };
    const active = { isActive: true, mult: 1 };
    const game = {
      combat: {
        activeConditionalModifiers: new Map([[matchup, active]]),
        player: { equipment: { equippedArray: [{ item, providesStats: false }] } },
      },
      modifiers: { flatResistance: 5 },
    };
    expect(captureCompletionSnapshot(game as unknown as Game).combat.passiveModifiers?.damageReductionPct).toBe(4);
    active.isActive = false;
    game.modifiers.flatResistance = 4;
    expect(captureCompletionSnapshot(game as unknown as Game).combat.passiveModifiers?.damageReductionPct).toBe(4);
  });

  it.each([true, false])("removes the live Shell set condition only while bleeding (%s)", (bleeding) => {
    const shell = {
      modifiers: [
        { modifier: { id: "melvorD:flatResistance" }, damageType: { id: "melvorD:Normal" }, value: 5 },
        { modifier: { id: "melvorD:evasion" }, value: 30 },
      ],
    };
    const snap = captureCompletionSnapshot({
      combat: {
        activeConditionalModifiers: new Map([[shell, { isActive: bleeding, mult: 1 }]]),
        player: { activeItemSynergies: new Set([{ conditionalModifiers: [shell] }]) },
      },
      modifiers: { flatResistance: bleeding ? 12 : 7, evasion: bleeding ? 39 : 9 },
    } as unknown as Game);
    expect(snap.combat.passiveModifiers).toMatchObject({ damageReductionPct: 7, evasionPct: 9 });
  });

  it("retains Dragon's Burn without requiring a synergy and ignores inactive or empty familiar slots", () => {
    const dragon = { id: "melvorF:Summoning_Familiar_Dragon" };
    const equipped = { item: dragon, quantity: 1, slot: { id: "melvorD:Summon1" } };
    const capture = (isEmpty: boolean) => captureCompletionSnapshot({
      combat: {
        player: {
          equipment: { equippedArray: [{ ...equipped, isEmpty }] },
          equipmentSets: [{ equipment: { equippedArray: [equipped] } }],
        },
      },
    } as unknown as Game);
    expect(capture(true).combat.dragonBurnChancePct).toBeUndefined();
    expect(capture(false).combat.dragonBurnChancePct).toBe(10);
  });

  it("retains active Wolf + Unicorn lifesteal without carrying over worn bleed gear into base-game loadouts", () => {
    const bleed = (value: number) => ({ modifier: { id: "melvorD:bleedLifesteal" }, value });
    const normal = { modifiers: [bleed(100)] };
    const crown = { namespace: "melvorF", id: "melvorF:Elder_Crown", conditionalModifiers: [normal] };
    const ring = { namespace: "melvorTotH", id: "melvorTotH:Blood_Ring", modifiers: [bleed(25)] };
    const shield = { namespace: "melvorAoD", id: "melvorAoD:Darksteel_Shield" };
    const allObjects = [crown, ring, shield];
    const snap = captureCompletionSnapshot({
      items: { allObjects, equipment: { allObjects } },
      combat: {
        activeConditionalModifiers: new Map([[normal, { isActive: true, mult: 1 }]]),
        player: {
          equipment: { equippedArray: [{ item: crown }, { item: ring, providesStats: false }, { item: shield }] },
          activeSummoningSynergy: { summons: [{ id: "melvorF:Wolf" }, { id: "melvorF:Unicorn" }], modifiers: [bleed(50)] },
        },
      },
      modifiers: { bleedLifesteal: 175 },
    } as unknown as Game);
    expect(snap.combat.passiveModifiers?.bleedLifestealPct).toBe(50);
    expect(snap.combatCatalog?.ownedEquipmentIds).toEqual([crown.id]);
    expect(Object.keys(snap.combatCatalog!.equipment)).toEqual([crown.id]);
  });

  it("subtracts reconstructed gear bonuses once without inventing fight conditions for saves", () => {
    const snap = captureCompletionSnapshot({
      combat: {
        player: {
          attackType: "melee",
          equipment: { equippedArray: [
            { item: { id: "melvorF:Elder_Crown" } },
            { item: { id: "melvorD:Ancient_Sword", modifiers: [{ modifier: { id: "melvorD:damageDealtToAllMonsters" }, value: 20 }] } },
            { item: { id: "melvorF:Gold_Sapphire_Necklace" } },
          ] },
        },
      },
      modifiers: { flatAttackInterval: -150, lifesteal: 12, damageDealtToAllMonsters: 24, flatResistance: 6 },
    } as unknown as Game);
    expect(snap.combat.passiveModifiers).toMatchObject({
      flatAttackIntervalMs: -50, lifestealPct: 2, damageDealtPct: 4, damageReductionPct: 6,
    });
  });

  it("captures v1.3.1 curse statGroups, attack-style XP ratios, constant mastery intervals, and Township pet chance", () => {
    class ConstantIntervalSkill {
      get masteryModifiedInterval(): number {
        return 1700;
      }
    }
    class RecipeIntervalSkill {
      get activeRecipe(): { baseInterval: number } {
        throw new Error("no active recipe");
      }
      get masteryModifiedInterval(): number {
        return this.activeRecipe.baseInterval * 0.6;
      }
    }
    const skillFields = {
      namespace: "melvorD",
      virtualLevel: 99,
      xp: 0,
      isCombat: false,
      hasMastery: true,
      isUnlocked: true,
      _masteryPoolXP: new Map([["realm", 0]]),
      getMasteryPoolCap: () => 5_500_000,
      getBaseMasteryPoolCap: () => 5_500_000,
      getTrueTotalMasteryActionsInRealm: () => 1,
      totalUnlockedMasteryActionsInRealm: new Map([["realm", 1]]),
      getTotalCurrentMasteryLevelInRealm: () => 1,
      masteryTokenChance: 0.01,
      actions: {
        allObjects: [
          { id: "melvorD:Bar", namespace: "melvorD", name: "Bar", level: 1, baseInterval: 2000, baseExperience: 10, product: { id: "melvorD:Bar" } },
        ],
      },
      actionMastery: new Map(),
    };
    const artisan = Object.assign(Object.create(ConstantIntervalSkill.prototype) as object, skillFields, {
      id: "melvorD:Smithing",
      name: "Smithing",
      level: 99,
    });
    const pyromaniac = Object.assign(Object.create(RecipeIntervalSkill.prototype) as object, skillFields, {
      id: "melvorD:Firemaking",
      name: "Firemaking",
      level: 99,
    });
    const mockGame = {
      defaultRealm: "realm",
      currentGamemode: { id: "melvorD:Standard", name: "Standard", isPermaDeath: false },
      registeredNamespaces: { hasNamespace: () => false },
      gp: { amount: 0 },
      slayerCoins: { amount: 0 },
      modifiers: { getValue: () => 0 },
      skills: { allObjects: [artisan, pyromaniac] },
      items: { allObjects: [], equipment: { allObjects: [] } },
      monsters: { allObjects: [] },
      dungeons: { allObjects: [] },
      strongholds: { allObjects: [] },
      pets: { allObjects: [] },
      shop: { purchases: { allObjects: [] }, upgradesPurchased: new Map() },
      combat: {
        player: {
          attackType: "melee",
          stats: { maxHitpoints: 100, attackInterval: 2400, accuracy: 100, minHit: 1, maxHit: 10, evasion: { melee: 100, ranged: 100, magic: 100 } },
          equipment: { checkForItem: () => false },
        },
        getDungeonCompleteCount: () => 0,
      },
      attackStyles: {
        allObjects: [
          { id: "melvorD:Stab", experienceGain: [{ skill: { id: "melvorD:Attack" }, ratio: 4 }] },
          { id: "melvorD:Slash", experienceGain: [{ skill: { id: "melvorD:Strength" }, ratio: 4 }] },
          { id: "melvorD:Defensive", experienceGain: [{ skill: { id: "melvorD:Magic" }, ratio: 2 }, { skill: { id: "melvorD:Defence" }, ratio: 2 }] },
        ],
      },
      curseSpells: {
        allObjects: [
          {
            id: "melvorD:Decay",
            namespace: "melvorD",
            name: "Decay",
            level: 35,
            runesRequired: [],
            effect: {
              target: "Target",
              statGroups: {
                debuff: {
                  modifiers: [
                    { modifier: { id: "melvorD:evasion" }, value: -10 },
                    { modifier: { id: "melvorD:damageTaken" }, value: 5 },
                  ],
                },
              },
            },
          },
          {
            id: "melvorD:BlindingI",
            namespace: "melvorD",
            name: "Blinding I",
            level: 10,
            runesRequired: [],
            effect: { modifiers: [{ modifier: { id: "melvorD:accuracyRating" }, value: -5 }] },
          },
        ],
      },
      agility: { activeCourse: { builtObstacles: new Map(), builtPillars: new Map() }, actions: { allObjects: [] }, pillars: { allObjects: [] } },
      astrology: { actions: { allObjects: [] } },
      summoning: { actions: { allObjects: [] }, getMarkCount: () => 0 },
      township: {
        chanceForPet: 1 / 120,
        buildings: { allObjects: [], getObjectByID: () => undefined },
        tasks: { tasks: { allObjects: [] }, completedTasks: new Set(), tasksCompleted: 0 },
        totalBuildings: 0,
      },
      farming: { plots: { allObjects: [] } },
      completion: {},
    } as unknown as Game;

    const snapshot = captureCompletionSnapshot(mockGame);

    expect(snapshot.combatCatalog?.curses).toEqual([
      expect.objectContaining({ id: "melvorD:Decay", evasionReductionPct: 10, damageTakenPct: 5, accuracyReductionPct: 0 }),
      expect.objectContaining({ id: "melvorD:BlindingI", accuracyReductionPct: 5, evasionReductionPct: 0, damageTakenPct: 0 }),
    ]);
    expect(snapshot.combatCatalog?.attackStyleXpRatios).toEqual({
      "melvorD:Attack": 4,
      "melvorD:Strength": 4,
      "melvorD:Magic": 2,
      "melvorD:Defence": 2,
    });
    expect(snapshot.skills["melvorD:Smithing"]?.masteryModifiedIntervalMs).toBe(1700);
    expect(snapshot.skills["melvorD:Firemaking"]).not.toHaveProperty("masteryModifiedIntervalMs");
    expect(snapshot.townshipPetChancePerTick).toBeCloseTo(1 / 120, 12);
    expect(snapshot.numberMultiplier).toBe(10);
  });

  it("extracts Melvor v1.3.1 live APIs: 2H occupiesSlots, SlayerArea, flatResistance, scoped mods, ItemUpgrade, Fishing junk, SpecialAttack, and Township", () => {
    const passiveSlotRef = { id: "melvorD:Passive" };
    const oreQuery = { category: "Ore" };
    const essenceQuery = { category: "Essence" };
    const gpQuery = { currency: "GP" };
    const scQuery = { currency: "SC" };
    const normalDmgQuery = { dmg: "Normal" };
    const wcModQuery = { skill: "WC" };
    const slayerArea = {
      id: "melvorF:Dark_Waters",
      slayerLevelRequired: 90,
      areaEffect: {
        target: "Player",
        magnitude: 20,
        modifiers: [{ modifier: { id: "melvorD:accuracyRating" }, value: -1 }],
      },
      entryRequirements: [
        { type: "SlayerItem", item: { id: "melvorF:Slayer_Skillcape" } },
        { type: "DungeonCompletion", dungeon: { id: "melvorF:Into_the_Mist" } },
        { type: "ShopPurchase", purchase: { id: "melvorF:Dark_Waters_Access" } },
      ],
    };
    const monsterObj = {
      id: "melvorF:Umbora",
      namespace: "melvorF",
      name: "Umbora",
      combatLevel: 700,
      isBoss: false,
      canSlayer: true,
      levels: { Hitpoints: 100, Attack: 90, Strength: 90, Defence: 90, Ranged: 1, Magic: 90 },
      equipmentStats: [{ key: "attackSpeed", value: 3000 }],
      currencyDrops: [{ currency: { id: "melvorD:GP" }, min: 100, max: 300 }],
      specialAttacks: [
        {
          chance: 35,
          attack: {
            id: "melvorF:StunStrike",
            defaultChance: 10,
            attackCount: 1,
            attackInterval: -1,
            prehitEffects: [{ effect: { id: "melvorD:Stun" }, baseChance: 80, initialParams: { turns: 2 } }],
            damage: [{ maxRoll: "Normal", maxPercent: 110 }],
          },
        },
      ],
      lootTable: { totalWeight: 1, drops: [] },
    };
    const baseItem = { id: "melvorD:Shield_Base", name: "Shield Base", namespace: "melvorD" };
    const gp = { amount: 5_000_000, modQuery: gpQuery };
    const net = { id: "melvorF:Cargo_Net", namespace: "melvorF", name: "Cargo Net", level: 1, baseInterval: 3000 };
    const climb = { ...net, id: "melvorF:Tree_Climb", name: "Tree Climb" };
    const netQuery = {};
    const climbQuery = {};
    const taskGoalMonster = {
      id: "melvorF:KillTask",
      namespace: "melvorF",
      goals: {
        itemGoals: [],
        allGoals: [
          { monster: { id: "melvorF:Umbora" }, quantity: 25 },
          { skill: { id: "melvorD:Woodcutting" }, quantity: 50_000 },
        ],
      },
    };
    const mockGame = {
      defaultRealm: "realm",
      currentGamemode: { id: "melvorD:Standard", name: "Standard", isPermaDeath: false, combatTriangleType: "Standard" },
      normalCombatTriangleSet: {
        Standard: {
          damageModifier: { melee: { ranged: 1.1, magic: 0.85, melee: 1 } },
          reductionModifier: { melee: { ranged: 1.25, magic: 0.75, melee: 1 } },
        },
      },
      registeredNamespaces: { hasNamespace: () => false },
      gp,
      slayerCoins: { amount: 200_000, modQuery: scQuery },
      normalDamage: { modQuery: normalDmgQuery, resistancCap: 85 },
      equipmentSlots: { getObjectByID: (id: string) => (id === "melvorD:Passive" ? passiveSlotRef : undefined) },
      modifiers: {
        getValue: (id: string, q: unknown) => {
          if (id === "melvorD:flatResistance" && q === normalDmgQuery) return 12;
          if (id === "melvorD:maxHitpoints" && q === normalDmgQuery) return 7;
          if (id === "melvorD:currencyGain" && q === gpQuery) return 15;
          if (id === "melvorD:currencyGain" && q === scQuery) return 8;
          if (id === "melvorD:currencyGain" && q === netQuery) return 35;
          if (id === "melvorD:currencyGain" && q === climbQuery) return 12;
          if (id === "melvorD:flatCurrencyGain" && q === gpQuery) return 2;
          if (id === "melvorD:flatCurrencyGain" && q === netQuery) return 9;
          if (id === "melvorD:flatCurrencyGain" && q === climbQuery) return 5;
          if (id === "melvorD:currencyGainFromSlayerTasks" && q === scQuery) return 25;
          if (id === "melvorD:noMiningNodeDamageChance" && q === oreQuery) return 18;
          if (id === "melvorD:noMiningNodeDamageChance" && q === essenceQuery) return 9;
          if (id === "melvorD:skillInterval" && q === wcModQuery) return -12;
          return 0;
        },
        thievingStunAvoidanceChance: 10,
      },
      skills: {
        allObjects: [
          {
            id: "melvorD:Woodcutting",
            namespace: "melvorD",
            name: "Woodcutting",
            level: 99,
            virtualLevel: 99,
            xp: 13_034_431,
            isCombat: false,
            hasMastery: true,
            isUnlocked: true,
            modQuery: wcModQuery,
            getPercentageIntervalModifier: () => -40, // action-0 leakage that modQuery must ignore
            actions: { allObjects: [{ id: "melvorD:Normal_Tree", namespace: "melvorD", name: "Normal Tree", level: 1, baseInterval: 3000, baseExperience: 10 }] },
            actionMastery: new Map(),
          },
          {
            id: "melvorD:Agility",
            namespace: "melvorD",
            name: "Agility",
            hasMastery: true,
            actions: { allObjects: [net, climb] },
            getCurrencyModifierQuery(currency: unknown, action: unknown) {
              if (currency !== gp) return undefined;
              return action === net ? netQuery : action === climb ? climbQuery : undefined;
            },
          },
        ],
      },
      mining: {
        categories: {
          allObjects: [
            { id: "melvorD:Ore", modQuery: oreQuery },
            { id: "melvorD:Essence", modQuery: essenceQuery },
          ],
        },
      },
      fishing: {
        areas: { allObjects: [{ id: "melvorD:Shallow", namespace: "melvorD", name: "Shallow", fishChance: 90, junkChance: 8, specialChance: 2, fish: [] }] },
        getAreaChances: () => ({ fish: 90, junk: 8, special: 2 }),
        junkItems: [{ id: "melvorD:Old_Boot", namespace: "melvorD" }],
      },
      items: {
        allObjects: [
          { id: "melvorD:Old_Boot", namespace: "melvorD", name: "Old Boot", ignoreCompletion: false, sellsFor: { quantity: 1 }, type: "Junk", category: "Fishing" },
          { id: "melvorF:Upgraded_Shield", namespace: "melvorF", name: "Upgraded Shield", ignoreCompletion: false, sellsFor: { quantity: 100 }, type: "Shield", category: "Combat" },
          { id: "melvorF:Downgraded_Item", namespace: "melvorF", name: "Downgraded", ignoreCompletion: false, sellsFor: { quantity: 1 }, type: "Misc", category: "Misc" },
        ],
        equipment: {
          allObjects: [
            {
              id: "melvorF:Cloudburst_Staff",
              namespace: "melvorF",
              name: "Cloudburst Staff",
              ignoreCompletion: false,
              validSlots: [{ id: "melvorD:Weapon" }],
              occupiesSlots: [{ id: "melvorD:Shield" }],
              equipmentStats: [{ key: "attackSpeed", value: 2600 }, { key: "resistance", value: 5 }],
              modifiers: [{ modifier: { id: "melvorD:evasion" }, value: 4 }],
              equipRequirements: [{ type: "DungeonCompletion", dungeon: { id: "melvorF:Water_God_Dungeon" }, count: 1 }],
              specialAttacks: [{ id: "melvorF:SpecA", defaultChance: 10, attackCount: 1, attackInterval: -1, damage: [{ maxRoll: "Normal", maxPercent: 100 }] }],
              overrideSpecialChances: [55],
            },
          ],
        },
      },
      bank: {
        getQty: () => 0,
        itemUpgrades: new Map([
          [
            baseItem,
            [
              {
                upgradedItem: { id: "melvorF:Upgraded_Shield", namespace: "melvorF" },
                upgradedQuantity: 2,
                itemCosts: [{ item: baseItem, quantity: 1 }],
                currencyCosts: [
                  { currency: { id: "melvorD:GP" }, quantity: 500_000 },
                  { currency: { id: "melvorD:SlayerCoins" }, quantity: 25_000 },
                ],
                isDowngrade: false,
              },
              {
                upgradedItem: { id: "melvorF:Downgraded_Item", namespace: "melvorF" },
                upgradedQuantity: 1,
                itemCosts: [{ item: baseItem, quantity: 1 }],
                currencyCosts: [],
                isDowngrade: true,
              },
            ],
          ],
        ]),
      },
      monsters: { allObjects: [monsterObj] },
      monsterAreas: new Map([[monsterObj, slayerArea]]),
      dungeons: { allObjects: [] },
      slayerAreas: { allObjects: [slayerArea] },
      strongholds: { allObjects: [] },
      pets: { allObjects: [] },
      shop: { purchases: { allObjects: [] }, upgradesPurchased: new Map() },
      stats: { itemFindCount: () => 0, monsterKillCount: () => 0 },
      petManager: { isPetUnlocked: () => false },
      combat: {
        player: {
          attackType: "melee",
          prayerPoints: 12_345,
          isEquipmentSlotUnlocked: (slot: unknown) => slot === passiveSlotRef,
          activeSummoningSynergy: { summons: [{ id: "melvorF:Leprechaun" }, { id: "melvorF:Monkey" }], modifiers: [] },
          equipment: {
            checkForItem: () => false,
            equippedArray: [
              // Armor with equipmentStats resistance=30 and flatResistance mod=2 -> passive DR must be 12 - 2 = 10 (NOT subtracting 30!).
              { isEmpty: false, providesStats: true, item: { id: "melvorF:Armor", equipmentStats: [{ key: "resistance", value: 30 }], modifiers: [
                { modifier: { id: "melvorD:flatResistance" }, value: 2 },
                { modifier: { id: "melvorD:maxHitpoints" }, value: 3 },
                { modifier: { id: "melvorD:maxHitpoints" }, damageType: { id: "melvorItA:Abyssal" }, value: 50 },
              ] } },
              // Passive slot item (providesStats: false, occupiedBy: undefined) -> flatResistance mod=3 must also be subtracted -> 12 - 2 - 3 = 7.
              { isEmpty: false, providesStats: false, item: { id: "melvorF:PassiveItem", modifiers: [{ modifier: { id: "melvorD:flatResistance" }, value: 3 }] } },
            ],
          },
          stats: { maxHitpoints: 990, attackInterval: 2400, accuracy: 1000, minHit: 1, maxHit: 100, evasion: { melee: 1000, ranged: 1000, magic: 1000 } },
        },
        getDungeonCompleteCount: () => 0,
      },
      agility: { activeCourse: { builtObstacles: new Map(), builtPillars: new Map() } },
      astrology: { actions: { allObjects: [] } },
      summoning: { actions: { allObjects: [] }, getMarkCount: () => 0 },
      township: {
        currentEducation: 45,
        currentHappiness: 92,
        taxRate: 0.8,
        baseXPRate: 1200,
        townData: { health: 98 },
        buildings: { allObjects: [{ id: "melvorF:House", namespace: "melvorF" }, { id: "melvorTotH:ExpHouse", namespace: "melvorTotH" }] },
        countNumberOfBuildings: (b: { id: string }) => (b.id === "melvorF:House" ? 14 : 99),
        tasks: {
          tasks: { allObjects: [taskGoalMonster] },
          completedTasks: new Set(),
          getTasksCompletedInRealm: () => 37,
          tasksCompleted: 120,
        },
      },
      farming: { plots: { allObjects: [] } },
      completion: {},
    } as unknown as Game;

    const snap = captureCompletionSnapshot(mockGame);
    expect(snap.combatCatalog?.equipment["melvorF:Cloudburst_Staff"]?.is2H).toBe(true);
    expect(snap.combatCatalog?.equipment["melvorF:Cloudburst_Staff"]?.dungeonReqId).toBe("melvorF:Water_God_Dungeon");
    expect(snap.combatCatalog?.equipment["melvorF:Cloudburst_Staff"]?.evasionPct).toBe(4);
    expect(snap.combatCatalog?.equipment["melvorF:Cloudburst_Staff"]?.specialAttacks?.[0]?.chance).toBe(55);
    expect(snap.combatCatalog?.equipment["melvorF:Cloudburst_Staff"]?.specialAttacks?.[0]?.attackIntervalMs).toBe(0);
    expect(snap.monsters["melvorF:Umbora"]?.inSlayerArea).toBe(true);
    expect(snap.monsters["melvorF:Umbora"]?.slayerLevelReq).toBe(90);
    expect(snap.monsters["melvorF:Umbora"]?.slayerAreaRequiresShopId).toBe("melvorF:Dark_Waters_Access");
    expect(snap.monsters["melvorF:Umbora"]?.slayerAreaEffect?.accuracyPct).toBe(-20);
    expect(snap.monsters["melvorF:Umbora"]?.specialAttacks?.[0]?.stunChance).toBe(80);
    expect(snap.monsters["melvorF:Umbora"]?.specialAttacks?.[0]?.stunTurns).toBe(2);
    expect(snap.combat.passiveSlotUnlocked).toBe(true);
    expect(snap.combat.prayerPoints).toBe(12_345);
    expect(snap.combat.passiveModifiers?.damageReductionPct).toBe(7);
    expect(snap.combat.passiveModifiers?.maxHitpointsPct).toBe(4);
    expect(snap.combat.passiveModifiers?.slayerCoinGainPct).toBe(8);
    expect(snap.combat.passiveModifiers?.slayerTaskCurrencyPct).toBe(25);
    expect(snap.activeSummoningSynergyKey).toBe("melvorF:Leprechaun|melvorF:Monkey");
    expect(snap.skills["melvorD:Woodcutting"]?.intervalModPct).toBe(-12);
    expect(snap.globalModifiers.currencyGainPct).toBe(15);
    // Only GP% is applied globally later. Each obstacle keeps its full scoped flat bonus.
    expect(snap.skills["melvorD:Agility"]?.masteryActions).toMatchObject([
      { id: net.id, agilityGpGainPct: 20, agilityFlatGp: 9 },
      { id: climb.id, agilityGpGainPct: -3, agilityFlatGp: 5 },
    ]);
    expect(snap.globalModifiers.noMiningNodeDamageOrePct).toBe(18);
    expect(snap.globalModifiers.noMiningNodeDamageEssencePct).toBe(9);
    expect(snap.globalModifiers.thievingStunAvoidancePct).toBe(10);
    expect(snap.items["melvorD:Old_Boot"]?.sources.length).toBe(1);
    expect(snap.items["melvorF:Upgraded_Shield"]?.sources[0]?.gpCost).toBe(500_000);
    expect(snap.items["melvorF:Upgraded_Shield"]?.sources[0]?.slayerCoinCost).toBe(25_000);
    expect(snap.items["melvorF:Upgraded_Shield"]?.sources[0]?.quantity).toBe(2);
    expect(snap.items["melvorF:Downgraded_Item"]?.sources.length).toBe(0);
    expect(snap.townshipBuildingCount).toBe(14);
    expect(snap.townshipTasksCompleted).toBe(37);
    expect(snap.townshipCatalog?.educationPct).toBe(45);
    expect(snap.townshipCatalog?.happinessPct).toBe(92);
    expect(snap.townshipCatalog?.incompleteTasks?.[0]?.monsterGoals).toEqual([{ monsterId: "melvorF:Umbora", quantity: 25 }]);
    expect(snap.townshipCatalog?.incompleteTasks?.[0]?.skillXpGoals).toEqual([{ skillId: "melvorD:Woodcutting", quantity: 50_000 }]);
  });

  it("hardens against throwing mining.getRockGemChance, throwing agility.activeCourse, and RNG astrology.getRandomItemQuantity", () => {
    const defaultRealm = { id: "melvorD:Melvor" };
    const topaz = {
      id: "melvorD:Topaz",
      name: "Topaz",
      namespace: "melvorD",
      ignoreCompletion: false,
      sellsFor: { quantity: 100 },
      type: "Gem",
      category: "Mining",
    };
    const stardust = {
      id: "melvorF:Stardust",
      name: "Stardust",
      namespace: "melvorF",
      ignoreCompletion: false,
      sellsFor: { quantity: 10 },
      type: "Misc",
      category: "Astrology",
    };
    const goldenStardust = {
      id: "melvorF:Golden_Stardust",
      name: "Golden Stardust",
      namespace: "melvorF",
      ignoreCompletion: false,
      sellsFor: { quantity: 20 },
      type: "Misc",
      category: "Astrology",
    };
    const chapeauNoir = {
      id: "melvorF:Chapeau_Noir",
      name: "Chapeau Noir",
      namespace: "melvorF",
      ignoreCompletion: false,
      sellsFor: { quantity: 1000 },
      type: "Helmet",
      category: "Thieving",
      modifiers: [
        { modifier: { id: "melvorD:combatLootDoublingChance" }, value: 10 },
        { modifier: { id: "melvorD:skillItemDoublingChance" }, value: 10, skill: { id: "melvorD:Thieving" } },
      ],
    };
    const allItems = [topaz, stardust, goldenStardust, chapeauNoir];
    const itemsById = new Map(allItems.map((it) => [it.id, it]));
    const stdQuery = { tag: "std" };
    const goldQuery = { tag: "gold" };
    let randomQtyCalls = 0;

    const modifiers = {
      miningGemChance: 4, // 1% base + 4% = 5%
      offItemChance: 10, // * 1.1 => 5.5% total gem chance
      getValue: (id: string, q: unknown) => {
        if (id === "melvorD:flatBaseRandomProductQuantity" && q === stdQuery) return 1; // base 1 + 1 = 2
        if (id === "melvorD:flatBaseRandomProductQuantity" && q === goldQuery) return 0; // base 1
        return 0;
      },
    };

    const baseCourse = {
      builtObstacles: new Map([[0, { id: "melvorF:Cargo_Net" }]]),
      builtPillars: new Map([[0, { id: "melvorF:Pillar_of_Combat" }]]),
    };
    const agility = {
      courses: new Map([[defaultRealm, baseCourse]]),
      get activeCourse() {
        throw new Error("Agility course does not exist for currently selected realm");
      },
    };

    const mockGame = {
      defaultRealm,
      currentGamemode: { id: "melvorD:Standard", name: "Standard" },
      gp: { amount: 0 },
      slayerCoins: { amount: 0 },
      modifiers,
      randomGemTable: {
        totalWeight: 40,
        drops: [{ item: topaz, weight: 20 }],
      },
      mining: {
        actions: { allObjects: [{ id: "melvorD:Copper", namespace: "melvorD", giveGems: true }] },
        getRockGemChance: () => {
          throw new Error("Tried to get active rock data, but none is selected.");
        },
      },
      agility,
      astrology: {
        actions: {
          allObjects: [
            {
              id: "melvorF:Deedree",
              name: "Deedree",
              namespace: "melvorF",
              level: 1,
              skills: [],
              standardModifiers: [],
              uniqueModifiers: [
                {
                  timesBought: 1,
                  maxCount: 5,
                  costs: [{ quantity: 50 }, { quantity: 100 }],
                  stats: {
                    describePlain: () => "+1% chance to gain Bird Nest in Woodcutting",
                    modifiers: [
                      {
                        modifier: { id: "melvorD:randomProductChance" },
                        value: 1,
                        skill: { id: "melvorD:Woodcutting" },
                        item: { id: "melvorD:Bird_Nest" },
                      },
                    ],
                  },
                },
              ],
            },
          ],
        },
        getRandomItemChance: (item: { id: string }) => (item.id === "melvorF:Stardust" ? 10 : 2),
        getItemModifierQuery: (item: { id: string }) => (item.id === "melvorF:Stardust" ? stdQuery : goldQuery),
        getDoublingChance: () => 25,
        getRandomItemQuantity: () => {
          randomQtyCalls += 1;
          throw new Error("Should not call RNG getRandomItemQuantity when getItemModifierQuery exists");
        },
      },
      skills: { allObjects: [] },
      items: {
        allObjects: allItems,
        equipment: { allObjects: [] },
        getObjectByID: (id: string) => itemsById.get(id),
      },
      monsters: { allObjects: [] },
      dungeons: { allObjects: [] },
      combatAreas: { allObjects: [] },
      slayerAreas: { allObjects: [] },
      pets: { allObjects: [] },
      shop: { purchases: { allObjects: [] }, upgradesPurchased: new Map() },
      bank: { getQty: () => 0 },
      stats: { itemFindCount: () => 0, monsterKillCount: () => 0 },
      combat: {
        player: { stats: { maxHitpoints: 100 }, equipment: { equippedArray: [] } },
      },
      completion: {},
    } as unknown as Game;

    const snap1 = captureCompletionSnapshot(mockGame);
    // 5.5% gem chance * (20/40 Topaz weight) = 0.0275
    const topazSrc1 = snap1.items["melvorD:Topaz"]?.sources.find((s) => s.sourceName === "Mining: Gem drop");
    expect(topazSrc1?.probability).toBeCloseTo(0.0275, 6);
    // Agility read from defaultRealm course without touching throwing activeCourse
    expect(snap1.agilityBuiltObstacleIds).toEqual(["melvorF:Cargo_Net"]);
    expect(snap1.agilityBuiltPillarId).toBe("melvorF:Pillar_of_Combat");
    // Astrology Stardust deterministic expected yield:
    // Stardust: 10% * (1 + 1) * 1.25 = 0.25; Golden: 2% * 1 * 1.25 = 0.025
    expect(randomQtyCalls).toBe(0);
    expect(snap1.astrologyRandomItems?.stardustPerAction).toBeCloseTo(0.25, 6);
    expect(snap1.astrologyRandomItems?.goldenStardustPerAction).toBeCloseTo(0.025, 6);
    expect(snap1.items["melvorF:Chapeau_Noir"]?.modifiers).toEqual([
      { modifierId: "melvorD:combatLootDoublingChance", value: 10 },
      { modifierId: "melvorD:skillItemDoublingChance", value: 10, skillId: "melvorD:Thieving" },
    ]);
    expect(snap1.astrologyConstellations?.[0]?.slots?.[0]?.description).toBe(
      "+1% chance to gain Bird Nest in Woodcutting"
    );

    // Changing live modifiers updates Mining gem probability on warm static catalog without recomputing catalog
    modifiers.miningGemChance = 9; // 1% + 9% = 10%, * 1.1 = 11%, * 0.5 = 0.055
    const snap2 = captureCompletionSnapshot(mockGame);
    const topazSrc2 = snap2.items["melvorD:Topaz"]?.sources.find((s) => s.sourceName === "Mining: Gem drop");
    expect(topazSrc2?.probability).toBeCloseTo(0.055, 6);
    modifiers.miningGemChance = 199;
    const capped = captureCompletionSnapshot(mockGame);
    expect(capped.items["melvorD:Topaz"]?.sources.find((s) => s.sourceName === "Mining: Gem drop")?.probability)
      .toBeCloseTo(0.5);
    expect(capped.globalModifiers.miningGemChanceBonusPct).toBe(199);
  });

  it("keeps Summoning alternatives and currencies separate from shards and captures live reductions", () => {
    const monkeyQuery = {
      skillId: "melvorD:Summoning",
      actionId: "melvorF:Monkey",
      categoryId: "melvorD:TabletsFamiliars",
      realmId: "melvorD:Melvor",
    };
    const mockGame = {
      defaultRealm: { id: "melvorD:Melvor" },
      skills: {
        allObjects: [{
          id: "melvorD:Summoning",
          namespace: "melvorD",
          name: "Summoning",
          level: 99,
          virtualLevel: 99,
          xp: 13_034_431,
          isCombat: false,
          hasMastery: true,
          isUnlocked: true,
          baseInterval: 5000,
          actions: {
            allObjects: [{
              id: "melvorF:Monkey",
              namespace: "melvorF",
              name: "Monkey",
              level: 55,
              baseQuantity: 25,
              baseExperience: 26,
              product: { id: "melvorF:Monkey_Tablet" },
              itemCosts: [
                { item: { id: "melvorF:Summoning_Shard_Green" }, quantity: 10 },
                { item: { id: "melvorF:Summoning_Shard_Silver" }, quantity: 8 },
                { item: { id: "melvorF:Summoning_Shard_Black" }, quantity: 6 },
              ],
              nonShardOptions: [{ itemId: "melvorF:Silver_Topaz_Ring", quantity: 6 }],
              currencyCosts: [],
              category: { id: "melvorD:TabletsFamiliars" },
              tier: 3,
            }, {
              id: "melvorF:Leprechaun",
              namespace: "melvorF",
              name: "Leprechaun",
              level: 45,
              baseQuantity: 25,
              baseExperience: 23,
              product: { id: "melvorF:Leprechaun_Tablet" },
              itemCosts: [
                { item: { id: "melvorF:Summoning_Shard_Green" }, quantity: 8 },
                { item: { id: "melvorF:Summoning_Shard_Silver" }, quantity: 6 },
              ],
              nonShardOptions: [],
              currencyCosts: [{ currency: { id: "melvorD:GP" }, quantity: 1000 }],
              category: { id: "melvorD:TabletsFamiliars" },
              tier: 2,
            }],
          },
          actionMastery: new Map(),
          getActionModifierQuery: (action: unknown) => {
            if (action && typeof action === "object" && "id" in action && action.id === "melvorF:Monkey") {
              return monkeyQuery;
            }
            return undefined;
          },
        }],
      },
      items: {
        allObjects: [
          { id: "melvorF:Silver_Topaz_Ring", namespace: "melvorF", name: "Silver Topaz Ring", sellsFor: { quantity: 180 }, type: "Ring", category: "Combat" },
          { id: "melvorF:Summoning_Shard_Green", namespace: "melvorF", name: "Green Shard", sellsFor: { quantity: 0 }, type: "Shard", category: "Summoning" },
          { id: "melvorF:Summoning_Shard_Silver", namespace: "melvorF", name: "Silver Shard", sellsFor: { quantity: 0 }, type: "Shard", category: "Summoning" },
          { id: "melvorF:Summoning_Shard_Black", namespace: "melvorF", name: "Black Shard", sellsFor: { quantity: 0 }, type: "Shard", category: "Summoning" },
        ],
        equipment: { allObjects: [] },
        getObjectByID: () => undefined,
      },
      modifiers: {
        getValue: (id: string, query?: unknown) => {
          if (id === "melvorD:skillCostReduction") return query === monkeyQuery ? 10 : 0;
          if (id === "melvorD:nonShardSummoningCostReduction") return query === monkeyQuery ? 5 : 0;
          if (id === "melvorD:flatSummoningShardCost") return query === monkeyQuery ? -1 : 0;
          if (id === "melvorD:flatTier3SummoningShardCost") return -1;
          return 0;
        },
      },
      monsters: { allObjects: [] },
      dungeons: { allObjects: [] },
      combatAreas: { allObjects: [] },
      slayerAreas: { allObjects: [] },
      pets: { allObjects: [] },
      shop: { purchases: { allObjects: [] }, upgradesPurchased: new Map() },
      bank: { getQty: () => 0 },
      stats: { itemFindCount: () => 0, monsterKillCount: () => 0 },
      combat: { player: { stats: { maxHitpoints: 100 }, equipment: { equippedArray: [] } } },
      completion: {},
    } as unknown as Game;
    const snap = captureCompletionSnapshot(mockGame);
    const actions = snap.skills["melvorD:Summoning"]?.masteryActions ?? [];
    const monkey = actions.find((a) => a.id === "melvorF:Monkey");
    const leprechaun = actions.find((a) => a.id === "melvorF:Leprechaun");
    expect(monkey?.inputs).toEqual([
      { itemId: "melvorF:Summoning_Shard_Green", quantity: 10 },
      { itemId: "melvorF:Summoning_Shard_Silver", quantity: 8 },
      { itemId: "melvorF:Summoning_Shard_Black", quantity: 6 },
    ]);
    expect(monkey?.nonShardOptions).toEqual([{ itemId: "melvorF:Silver_Topaz_Ring", quantity: 6 }]);
    expect(monkey?.currencyCosts).toEqual([]);
    expect(monkey?.capturedMasteryLevel).toBe(monkey?.masteryLevel);
    expect(monkey?.capturedPoolPct).toBeDefined();
    expect(monkey?.summoningCostModifiers).toEqual({
      shardCostReductionPct: 10,
      nonShardCostReductionPct: 15,
      flatShardCost: -2,
    });
    expect(leprechaun?.nonShardOptions).toEqual([]);
    expect(leprechaun?.currencyCosts).toEqual([{ currencyId: "melvorD:GP", quantity: 1000 }]);
  });
});
