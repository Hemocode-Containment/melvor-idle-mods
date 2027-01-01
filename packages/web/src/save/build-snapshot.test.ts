import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { gunzipSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { createCompletionPlanJob, xpForLevel } from "@melvor-idle-mods/estimator-core";
import { buildVirtualCombatLoadout } from "../../../estimator-core/src/combat-sim.ts";
import { emptySimModifiers } from "../../../estimator-core/src/mastery-sim.ts";
import { fishingActionBatch } from "../../../estimator-core/src/current-skill-methods.ts";
import { buildSummoningSynergies, type CapeCatalogV2 } from "./catalog-capture.ts";
import { decodeSave } from "./decode.ts";
import { buildSnapshotFromSave } from "./game-adapter.ts";
import { collectActiveModifiers, createModifierTable } from "./modifiers.ts";
import { createSyntheticParsedSave } from "./test-fixtures.ts";

const CATALOG_PATH = resolve(process.cwd(), "packages/web/static/catalog.json.gz.b64");
const catalogRaw = gunzipSync(
  Buffer.from(readFileSync(CATALOG_PATH, "utf8").replace(/\s+/g, ""), "base64")
).toString("utf8");
const catalog = JSON.parse(catalogRaw) as CapeCatalogV2;

describe("buildSnapshotFromSave (synthetic fixtures)", () => {
  it("preserves modifier resistance in virtual Passive gear from the shipped catalog", () => {
    const guardian = "melvorF:Guardian_Amulet";
    const fury = "melvorD:Fury_of_the_Elemental_Zodiac";
    const frozen = JSON.parse(catalogRaw) as CapeCatalogV2;
    const original = frozen.data.combatCatalog.equipment[guardian]!;
    const capture = (hasGuardian: boolean) => buildSnapshotFromSave(createSyntheticParsedSave({
      dungeonCompletions: { "melvorF:Into_the_Mist": 1 },
      bankItems: { [fury]: 1, ...(hasGuardian ? { [guardian]: 1 } : {}) },
    }), frozen);
    const mods = emptySimModifiers();
    const control = buildVirtualCombatLoadout({ snapshot: capture(false), style: "melee", mods });
    const snapshot = capture(true);
    const loadout = buildVirtualCombatLoadout({ snapshot, style: "melee", mods });

    expect(original.flatResistancePct).toBeUndefined();
    expect(frozen.data.combatCatalog.equipment[guardian]).toBe(original);
    expect(snapshot.combatCatalog!.equipment[guardian]?.flatResistancePct).toBe(5);
    expect(loadout.slots["melvorD:Amulet"]?.id).toBe(fury);
    expect(loadout.slots["melvorD:Passive"]?.id).toBe(guardian);
    expect(loadout.damageReductionPct).toBe(control.damageReductionPct + 5);
  });

  it("excludes non-Normal resistance modifiers when hydrating a frozen catalog", () => {
    const guardian = "melvorF:Guardian_Amulet";
    const frozen = JSON.parse(catalogRaw) as CapeCatalogV2;
    frozen.allItemModifiers[guardian]!.modifiers.push({
      modifierId: "melvorD:flatResistance", value: 99, damageTypeId: "melvorItA:Abyssal",
    });
    const snapshot = buildSnapshotFromSave(createSyntheticParsedSave(), frozen);
    expect(snapshot.combatCatalog!.equipment[guardian]?.flatResistancePct).toBe(5);
    expect(frozen.data.combatCatalog.equipment[guardian]?.flatResistancePct).toBeUndefined();
  });

  it("detects Passive slot unlock from Into the Mist completions and checks Passive-slot items", () => {
    const lockedSave = createSyntheticParsedSave({
      dungeonCompletions: {},
      equipment: [{ slot: "melvorD:Passive", item: "melvorF:Aorpheat_s_Signet_Ring" }],
    });
    const unlockedSave = createSyntheticParsedSave({
      dungeonCompletions: { "melvorF:Into_the_Mist": 1 },
      equipment: [{ slot: "melvorD:Passive", item: "melvorF:Aorpheat_s_Signet_Ring" }],
    });

    const lockedSnap = buildSnapshotFromSave(lockedSave, catalog);
    const unlockedSnap = buildSnapshotFromSave(unlockedSave, catalog);

    expect(lockedSnap.combat.passiveSlotUnlocked).toBe(false);
    expect(unlockedSnap.combat.passiveSlotUnlocked).toBe(true);
  });

  it("applies Dragon Burn only when the selected equipment set has the tablet equipped", () => {
    const dragon = "melvorF:Summoning_Familiar_Dragon";
    const save = createSyntheticParsedSave({
      bankItems: { [dragon]: 100 },
      equipment: [{ slot: "melvorD:Summon2", item: dragon }],
    });
    const player = save.combat.player;
    player.equipmentSets.push({ equipment: [], spells: {}, prayers: [] });
    player.equipmentSet = 1;
    expect(buildSnapshotFromSave(save, catalog).combat.dragonBurnChancePct).toBeUndefined();
    player.equipmentSet = 0;
    expect(buildSnapshotFromSave(save, catalog).combat.dragonBurnChancePct).toBe(10);
  });
  it("requires Barbarian Gloves in the selected equipment set", () => {
    const save = createSyntheticParsedSave({
      skills: { "melvorD:Fishing": { xp: 22_406, unlocked: true } },
      equipment: [{ slot: "melvorD:Gloves", item: "melvorD:Barbarian_Gloves" }],
    });
    const player = save.combat.player;
    player.equipmentSets.push({ equipment: [], spells: {}, prayers: [] });
    const catchSalmon = (selected: number) => {
      player.equipmentSet = selected;
      const snapshot = buildSnapshotFromSave(save, catalog);
      const skill = snapshot.skills["melvorD:Fishing"]!;
      const action = skill.masteryActions.find((a) => a.id === "melvorD:Leaping_Salmon")!;
      return fishingActionBatch(snapshot, skill, action);
    };
    expect(catchSalmon(1)).toBeUndefined();
    expect(catchSalmon(0)?.outputs["melvorD:Leaping_Salmon"]).toBeGreaterThan(0);
  });

  it("restores committed Fishing area fish IDs and access metadata in the snapshot", () => {
    const snap = buildSnapshotFromSave(createSyntheticParsedSave({}), catalog);
    const areas = snap.skillCatalog?.fishingAreas ?? [];
    expect(areas.find((area) => area.id === "melvorD:ShallowShores")?.fishIds).toContain("melvorD:Raw_Shrimp");
    expect(areas.find((area) => area.id === "melvorD:BarbarianFishing")?.requiredItemId)
      .toBe("melvorD:Barbarian_Gloves");
    expect(areas.find((area) => area.id === "melvorD:SecretArea")).toMatchObject({
      isSecret: true,
      fishIds: ["melvorD:Raw_Seahorse", "melvorD:Raw_Skeleton_Fish", "melvorD:Raw_Magic_Fish"],
    });
  });

  it("propagates committed base Arrow Shaft alternatives into the Fletching snapshot", () => {
    const snap = buildSnapshotFromSave(createSyntheticParsedSave({}), catalog);
    const action = snap.skills["melvorD:Fletching"]?.masteryActions.find(
      (candidate) => candidate.id === "melvorF:Arrow_Shafts"
    );
    expect(action?.alternativeCosts).toEqual([
      { itemCosts: [{ itemId: "melvorD:Normal_Logs", quantity: 1 }], quantityMultiplier: 1 },
      { itemCosts: [{ itemId: "melvorD:Oak_Logs", quantity: 1 }], quantityMultiplier: 2 },
      { itemCosts: [{ itemId: "melvorD:Willow_Logs", quantity: 1 }], quantityMultiplier: 3 },
      { itemCosts: [{ itemId: "melvorD:Teak_Logs", quantity: 1 }], quantityMultiplier: 4 },
      { itemCosts: [{ itemId: "melvorD:Maple_Logs", quantity: 1 }], quantityMultiplier: 5 },
      { itemCosts: [{ itemId: "melvorD:Mahogany_Logs", quantity: 1 }], quantityMultiplier: 6 },
      { itemCosts: [{ itemId: "melvorD:Yew_Logs", quantity: 1 }], quantityMultiplier: 7 },
      { itemCosts: [{ itemId: "melvorD:Magic_Logs", quantity: 1 }], quantityMultiplier: 8 },
      { itemCosts: [{ itemId: "melvorD:Redwood_Logs", quantity: 1 }], quantityMultiplier: 9 },
    ]);
  });

  it("does not apply Summoning synergy modifiers when mark levels have not unlocked the synergy", () => {
    const lockedSynergySave = createSyntheticParsedSave({
      equipment: [
        { slot: "melvorD:Summon1", item: "melvorF:Summoning_Familiar_Crow" },
        { slot: "melvorD:Summon2", item: "melvorF:Summoning_Familiar_Monkey" },
      ],
      skills: {
        "melvorD:Summoning": {
          xp: 1_000_000,
          unlocked: true,
          skillSpecific: { marksUnlocked: { "melvorF:Crow": 1, "melvorF:Monkey": 1 } },
        },
      },
    });
    const unlockedSynergySave = createSyntheticParsedSave({
      equipment: [
        { slot: "melvorD:Summon1", item: "melvorF:Summoning_Familiar_Crow" },
        { slot: "melvorD:Summon2", item: "melvorF:Summoning_Familiar_Monkey" },
      ],
      skills: {
        "melvorD:Summoning": {
          xp: 1_000_000,
          unlocked: true,
          skillSpecific: { marksUnlocked: { "melvorF:Crow": 31, "melvorF:Monkey": 31 } },
        },
      },
    });

    const lockedMods = collectActiveModifiers(lockedSynergySave, catalog);
    const unlockedMods = collectActiveModifiers(unlockedSynergySave, catalog);

    expect(lockedMods.some((m) => m.source.startsWith("synergy:"))).toBe(false);
    expect(unlockedMods.some((m) => m.source.startsWith("synergy:"))).toBe(true);
    expect(buildSnapshotFromSave(lockedSynergySave, catalog).activeSummoningSynergyKey).toBeUndefined();
    expect(buildSnapshotFromSave(unlockedSynergySave, catalog).activeSummoningSynergyKey).toBe(
      "melvorF:Crow|melvorF:Monkey"
    );
  });

  it("captures expansion synergy metadata without changing base-game summoning templates", () => {
    const spectre = { id: "melvorTotH:Spectre", tier: 5, product: { id: "melvorTotH:Summoning_Familiar_Spectre" } };
    const capture = buildSummoningSynergies({
      summoning: {
        synergies: [
          {
            summons: [{ id: "melvorF:GolbinThief" }, spectre],
            modifiers: [{ modifier: { id: "melvorD:currencyGainBasedOnSummonDamage" }, value: 1000, currency: { id: "melvorD:GP" } }],
          },
          {
            summons: [{ id: "melvorF:Cyclops" }, spectre],
            modifiers: [{ modifier: { id: "melvorD:flatCurrencyGainOnHitOnSlayerTask" }, value: 1, currency: { id: "melvorD:SlayerCoins" }, damageType: { id: "melvorD:Normal" } }],
          },
          { summons: [{ id: "melvorF:Wolf" }, spectre], modifiers: [] },
        ],
      },
    });
    expect(capture.activeOnlySummoning).toEqual(catalog.activeOnlySummoning);
    expect(capture.synergyOrder).toContain("melvorF:Wolf|melvorTotH:Spectre");
    expect(catalog.summoningTemplates.some((mark) => mark.id === spectre.id)).toBe(false);
  });

  it.each([
    {
      familiar: "Cyclops",
      spectreMarks: 31,
      modifier: "melvorD:flatCurrencyGainOnHitOnSlayerTask",
      currencyId: "melvorD:SlayerCoins",
      damageTypeId: "melvorD:Normal",
      payout: 1,
    },
    {
      familiar: "GolbinThief",
      spectreMarks: 6,
      modifier: "melvorD:currencyGainBasedOnSummonDamage",
      currencyId: "melvorD:GP",
      damageTypeId: undefined,
      payout: 1000,
    },
  ])("captures the unlocked $familiar–Spectre effect without expanding base completion", ({
    familiar, spectreMarks, modifier, currencyId, damageTypeId, payout,
  }) => {
    const familiarItem = familiar === "GolbinThief" ? "Golbin_Thief" : familiar;
    const key = `melvorF:${familiar}|melvorTotH:Spectre`;
    const save = (baseMarks: number, otherMarks: number) => createSyntheticParsedSave({
      activeNamespaces: ["melvorD", "melvorF", "melvorTotH"],
      equipment: [
        { slot: "melvorD:Summon1", item: `melvorF:Summoning_Familiar_${familiarItem}` },
        { slot: "melvorD:Summon2", item: "melvorTotH:Summoning_Familiar_Spectre" },
      ],
      skills: {
        "melvorD:Summoning": {
          xp: 1_000_000,
          unlocked: true,
          skillSpecific: { marksUnlocked: { [`melvorF:${familiar}`]: baseMarks, "melvorTotH:Spectre": otherMarks } },
        },
      },
    });

    const unlocked = save(61, spectreMarks);
    const snapshot = buildSnapshotFromSave(unlocked, catalog);
    const baseline = buildSnapshotFromSave(save(60, spectreMarks), catalog);
    const active = collectActiveModifiers(unlocked, catalog);
    const table = createModifierTable(active);
    expect(active.filter((entry) => entry.source === `synergy:${key}`)).toHaveLength(1);
    expect(table.getValue(modifier, { currencyId, damageTypeId })).toBe(payout);
    expect(table.getValue(modifier, { currencyId: "melvorItA:AbyssalPieces", damageTypeId })).toBe(0);
    if (damageTypeId) expect(table.getValue(modifier, { currencyId, damageTypeId: "melvorItA:Abyssal" })).toBe(0);
    expect(snapshot.activeSummoningSynergyKey).toBe(key);
    if (familiar === "Cyclops") {
      expect(snapshot.combat.passiveModifiers?.slayerCoinPerTaskHitPerResistance).toBe(1);
      expect(snapshot.combatGp?.perTaskHitPerResistance).toBe(0);
    } else {
      expect(snapshot.combatGp?.summonDamagePct).toBe(1000);
      expect(snapshot.combat.passiveModifiers?.slayerCoinPerTaskHitPerResistance).toBe(0);
    }
    expect(snapshot.summoningMarks).toEqual(baseline.summoningMarks?.map((mark) =>
      mark.id === `melvorF:${familiar}` ? { ...mark, count: 61 } : mark
    ));
    expect(snapshot.synergyCatalog).toEqual(baseline.synergyCatalog);
    expect(snapshot.unlockedSummoningSynergies).toEqual(baseline.unlockedSummoningSynergies);
    expect(snapshot.summoningMarks?.some((mark) => mark.id === "melvorTotH:Spectre")).toBe(false);
    expect(snapshot.synergyCatalog?.some((entry) => entry.key === key)).toBe(false);
    expect(snapshot.unlockedSummoningSynergies?.includes(key)).toBe(false);

    for (const locked of [save(60, spectreMarks), save(61, spectreMarks - 1)]) {
      const lockedSnapshot = buildSnapshotFromSave(locked, catalog);
      expect(lockedSnapshot.activeSummoningSynergyKey).toBeUndefined();
      expect(collectActiveModifiers(locked, catalog).some((entry) => entry.source === `synergy:${key}`)).toBe(false);
      expect(lockedSnapshot.combat.passiveModifiers?.slayerCoinPerTaskHitPerResistance).toBe(0);
      expect(lockedSnapshot.combatGp?.summonDamagePct).toBe(0);
    }
  });

  it("only activates Spectre synergy in the active equipment set", () => {
    const save = createSyntheticParsedSave({
      equipment: [
        { slot: "melvorD:Summon1", item: "melvorF:Summoning_Familiar_Cyclops" },
        { slot: "melvorD:Summon2", item: "melvorTotH:Summoning_Familiar_Spectre" },
      ],
      skills: {
        "melvorD:Summoning": {
          xp: 1_000_000,
          unlocked: true,
          skillSpecific: { marksUnlocked: { "melvorF:Cyclops": 61, "melvorTotH:Spectre": 31 } },
        },
      },
    });
    const sets = save.combat.player.equipmentSets;
    sets.push({ ...sets[0]!, equipment: [] });
    save.combat.player.equipmentSet = 1;
    expect(buildSnapshotFromSave(save, catalog).combat.passiveModifiers?.slayerCoinPerTaskHitPerResistance).toBe(0);
  });

  it("uses only Melvor's Agility course and mastery when the Abyss is selected", () => {
    const abyss = "melvorItA:Abyssal";
    const melvor = "melvorD:Melvor";
    const cap = catalog.skillTemplates.find((s) => s.id === "melvorD:Agility")!.baseMasteryPoolCap!;
    const capture = (withMelvor: boolean) => {
      const save = createSyntheticParsedSave({
        activeNamespaces: ["melvorD", "melvorF", "melvorTotH", "melvorAoD", "melvorItA"],
        skills: {
          "melvorD:Agility": {
            xp: 13_100_000,
            unlocked: true,
            mastery: {
              actionMastery: { "melvorItA:Tier_1_1": 1_000_000 },
              masteryPool: { [abyss]: withMelvor ? 0 : cap / 4, ...(withMelvor ? { [melvor]: cap / 4 } : {}) },
            },
            skillSpecific: {
              courses: {
                [abyss]: { builtObstacles: { 0: "melvorItA:Tier_1_1" }, builtPillars: { 0: "melvorItA:WrathObelisk" } },
                ...(withMelvor ? {
                  [melvor]: { builtObstacles: { 0: "melvorF:CargoNet" }, builtPillars: { 0: "melvorF:PillarofGenerosity" } },
                } : {}),
              },
            },
          },
        },
      });
      save.realm = abyss;
      return buildSnapshotFromSave(save, catalog);
    };

    const both = capture(true);
    const abyssOnly = capture(false);
    expect(both.agilityBuiltObstacleIds).toEqual(["melvorF:CargoNet"]);
    expect(both.agilityBuiltPillarId).toBe("melvorF:PillarofGenerosity");
    expect(abyssOnly.agilityBuiltObstacleIds).toEqual([]);
    expect(abyssOnly.agilityBuiltPillarId).toBeUndefined();
    // Cargo Net is active; the built pillar is inactive until the first ten slots are filled.
    expect(both.globalModifiers.currencyGainPct - abyssOnly.globalModifiers.currencyGainPct).toBe(3);

    const skill = both.skills["melvorD:Agility"]!;
    const empty = abyssOnly.skills["melvorD:Agility"]!;
    expect(skill.realmCurrentMasteryLevels).toBe(skill.realmTotalMasteryActions);
    expect(skill.masteryPoolXp).toBe(cap / 4);
    expect(empty.masteryPoolXp).toBe(0);
    expect(skill.masteryXpModPct - empty.masteryXpModPct).toBe(5);
    const cargo = skill.masteryActions.find((a) => a.id === "melvorF:CargoNet")!;
    const emptyCargo = empty.masteryActions.find((a) => a.id === "melvorF:CargoNet")!;
    expect(cargo.agilityGpGainPct! - emptyCargo.agilityGpGainPct!).toBe(10);
    expect(both.agilityCatalog?.obstacles.find((o) => o.id === "melvorF:CargoNet")?.gpReward).toBe(6);
  });

  it.each([false, true])("halves only the mastered obstacle's debuffs (fallback catalog: %s)", (fallback) => {
    const ids = ["CargoNet", "MonkeyBars", "PitJump", "GapJump", "CliffBalance", "TreeHop",
      "WaterTrap", "SpikeJump", "CaveMaze", "BoulderMove"].map((id) => `melvorF:${id}`);
    const agilityCatalog = fallback
      ? { ...catalog, allAgilityObstacleModifiers: {} }
      : catalog;
    const capture = (masteryXp: number) => {
      const save = createSyntheticParsedSave({
        skills: {
          "melvorD:Agility": {
            xp: xpForLevel(99),
            mastery: { actionMastery: Object.fromEntries([ids[2], ids[4], ids[8]].map((id) => [id!, masteryXp])) },
            skillSpecific: { courses: { "melvorD:Melvor": {
              builtObstacles: Object.fromEntries(ids.map((id, index) => [index, id])),
              builtPillars: { 0: "melvorF:PillarofGenerosity" },
            } } },
          },
        },
      });
      return collectActiveModifiers(save, agilityCatalog);
    };
    const at98 = capture(xpForLevel(99) - 1);
    const at99 = capture(xpForLevel(99));
    const value = (entries: typeof at99, source: string, modifierId: string, skillId?: string) =>
      entries.find((entry) => entry.source === source && entry.effect.modifierId === modifierId
        && entry.effect.skillId === skillId)?.effect.value;
    expect(value(at98, `agility:${ids[2]}`, "melvorD:skillXP", "melvorD:Agility")).toBe(-4);
    expect(value(at99, `agility:${ids[2]}`, "melvorD:skillXP", "melvorD:Agility")).toBe(-2);
    expect(value(at99, `agility:${ids[2]}`, "melvorD:skillXP")).toBe(3);
    expect(value(at98, `agility:${ids[4]}`, "melvorD:flatPrayerPointCost")).toBe(2);
    expect(value(at99, `agility:${ids[4]}`, "melvorD:flatPrayerPointCost")).toBe(1);
    expect(value(at99, `agility:${ids[8]}`, "melvorD:flatPrayerPointCost")).toBe(-1);
    expect(value(at99, `agility:${ids[1]}`, "melvorD:skillInterval", "melvorD:Firemaking")).toBe(-4);
    expect(value(at99, "pillar:melvorF:PillarofGenerosity", "melvorD:currencyGain")).toBe(10);
    expect(value(at99, `agility:${ids[6]}`, "melvorD:skillXP")).toBe(-6);
  });

  it("halves positive interval penalties and fractional negative effects at mastery 99", () => {
    const ids = ["CargoNet", "RopeJump", "PitJump", "GapJump", "CliffBalance", "TreeHop",
      "WaterTrap", "SpikeJump", "CaveMaze", "BoulderMove", "PipeMaze", "BoulderBalance", "BalanceTrap"]
      .map((id, i) => `melvor${i >= 10 ? "TotH" : "F"}:${id}`);
    const capture = (last: string) => collectActiveModifiers(createSyntheticParsedSave({ skills: {
      "melvorD:Agility": {
        xp: xpForLevel(120),
        mastery: { actionMastery: {
          [ids[10]!]: xpForLevel(99), [last]: xpForLevel(99),
        } },
        skillSpecific: { courses: { "melvorD:Melvor": {
          builtObstacles: Object.fromEntries(ids.map((id, index) => [index, index === 12 ? last : id])),
        } } },
      },
    } }), catalog);
    const active = capture(ids[12]!);
    expect(active.find((entry) => entry.source === `agility:${ids[12]}`
      && entry.effect.modifierId === "melvorD:skillInterval")?.effect.value).toBe(5);
    expect(active.find((entry) => entry.source === `agility:${ids[12]}`
      && entry.effect.modifierId === "melvorD:globalItemDoublingChance")?.effect.value).toBe(5);
    expect(active.find((entry) => entry.source === `agility:${ids[10]}`
      && entry.effect.modifierId === "melvorD:combatLootDoublingChance")?.effect.value).toBe(-10);
    expect(capture("melvorTotH:CaveTrap").find((entry) => entry.source === "agility:melvorTotH:CaveTrap"
      && entry.effect.modifierId === "melvorD:flatMaxHitpoints")?.effect.value).toBe(-2.5);
  });

  it("keeps built obstacle and pillar ownership while disabling effects after a course gap", () => {
    const ids = ["CargoNet", "RopeJump", "PitJump", "GapJump", "CliffBalance", "TreeHop",
      "WaterTrap", "SpikeJump", "CaveMaze", "BoulderMove"].map((id) => `melvorF:${id}`);
    const capture = (gap: boolean) => {
      const built = Object.fromEntries(ids.map((id, index) => [index, id]));
      if (gap) delete built[1];
      return createSyntheticParsedSave({ skills: { "melvorD:Agility": {
        xp: xpForLevel(99),
        skillSpecific: { courses: { "melvorD:Melvor": {
          builtObstacles: built, builtPillars: { 0: "melvorF:PillarofGenerosity" },
        } } },
      } } });
    };
    const intact = capture(false);
    const gap = capture(true);
    const all = collectActiveModifiers(intact, catalog);
    const partial = collectActiveModifiers(gap, catalog);
    expect(all.some((entry) => entry.source === `agility:${ids[2]}`)).toBe(true);
    expect(partial.some((entry) => entry.source === `agility:${ids[0]}`)).toBe(true);
    expect(partial.some((entry) => entry.source === `agility:${ids[2]}`)).toBe(false);
    expect(partial.some((entry) => entry.source === "pillar:melvorF:PillarofGenerosity")).toBe(false);
    const snapshot = buildSnapshotFromSave(gap, catalog);
    expect(snapshot.agilityBuiltObstacleIds).toContain(ids[2]);
    expect(snapshot.agilityBuiltPillarId).toBe("melvorF:PillarofGenerosity");
  });

  it("applies Traps Potion GP only to Agility obstacles with a penalty", () => {
    const capture = (charges: number) => buildSnapshotFromSave(createSyntheticParsedSave({
      potionsActive: { "melvorD:Agility": { item: "melvorTotH:Traps_Potion_IV", charges } },
    }), catalog).skills["melvorD:Agility"]!.masteryActions;
    const active = capture(10);
    const depleted = capture(0);
    const bonus = (id: string) =>
      active.find((a) => a.id === id)!.agilityGpGainPct! - depleted.find((a) => a.id === id)!.agilityGpGainPct!;

    expect(bonus("melvorF:PitJump")).toBe(50); // Reduced skill XP.
    expect(bonus("melvorF:CliffBalance")).toBe(50); // Increased prayer cost.
    expect(bonus("melvorF:CaveMaze")).toBe(0); // Reduced prayer cost.
    expect(bonus("melvorF:MonkeyBars")).toBe(0); // Reduced skill interval.
  });

  it.each([0, 10])("does not carry Reaper Potion lifesteal into a replacement loadout (%i charges)", (charges) => {
    const save = createSyntheticParsedSave({
      activeNamespaces: ["melvorD", "melvorF", "melvorTotH"],
      potionsActive: { "melvorD:Combat": { item: "melvorTotH:Reaper_Potion_IV", charges } },
    });
    expect(buildSnapshotFromSave(save, catalog).combat.passiveModifiers?.bleedLifestealPct).toBe(0);
  });

  it("ignores depleted active potions with 0 charges", () => {
    const depletedSave = createSyntheticParsedSave({
      potionsActive: {
        "melvorD:Woodcutting": { item: "melvorF:Bird_Nest_Potion_IV", charges: 0 },
      },
    });
    const activeSave = createSyntheticParsedSave({
      potionsActive: {
        "melvorD:Woodcutting": { item: "melvorF:Bird_Nest_Potion_IV", charges: 10 },
      },
    });

    expect(collectActiveModifiers(depletedSave, catalog).some((m) => m.source.startsWith("potion:"))).toBe(false);
    expect(collectActiveModifiers(activeSave, catalog).some((m) => m.source.startsWith("potion:"))).toBe(true);
  });

  it("projects completion from a Standard save and identifies unsupported Adventure saves", () => {
    const standardSave = createSyntheticParsedSave({
      gameMode: "melvorD:Standard",
      gp: 15_000_000,
    });
    const standardSnap = buildSnapshotFromSave(standardSave, catalog);
    const plan = createCompletionPlanJob(standardSnap, {
      enabled: true,
      allowManualBossClears: true,
      dailyUptimeHours: 24,
      defaultHintMetric: "netTimeSaved",
      roadmapOrder: "netTimeSaved",
      simulationFidelity: "fast",
    }).initialPlan;

    expect(plan.isSupportedMode).toBe(true);
    expect(plan.categories.length).toBe(5);
    expect(plan.totalExpectedHours).toBeGreaterThan(0);
    expect(plan.itemDemandRows?.length).toBeGreaterThan(0);
    expect(plan.monsterRows?.length).toBeGreaterThan(0);

    const adventureSave = createSyntheticParsedSave({ gameMode: "melvorF:Adventure" });
    const adventureSnap = buildSnapshotFromSave(adventureSave, catalog);
    expect(adventureSnap.isSupportedMode).toBe(false);
    expect(adventureSnap.unsupportedReason).toBeTruthy();
  });

  it("reads Thieving GP bonuses from equipped gear and pets, not from unworn purchases", () => {
    const npc = (overrides: Parameters<typeof createSyntheticParsedSave>[0]) => {
      const snap = buildSnapshotFromSave(createSyntheticParsedSave(overrides), catalog);
      return snap.skills["melvorD:Thieving"]!.masteryActions.find((a) => a.id === "melvorF:MAN")!;
    };
    const cape = "melvorF:Thieving_Skillcape";
    const bare = npc({ shopPurchased: { [cape]: 1 } });
    // Man's own mastery level 1 already grants +1%.
    expect(bare).toMatchObject({ thievingGpGainPct: 1, thievingFlatGp: 0, thievingFlatRewardGp: 0, thievingMinGpPct: 0 });

    const geared = npc({
      shopPurchased: { [cape]: 1 },
      pets: ["melvorF:Snek"],
      equipment: [
        { slot: "melvorD:Helmet", item: "melvorAoD:Golden_Wreath" },
        { slot: "melvorD:Cape", item: cape },
        { slot: "melvorD:Gloves", item: "melvorF:Gloves_of_Silence" },
        { slot: "melvorD:Consumable", item: "melvorF:Thiefs_Moneysack" },
      ],
    });
    expect(geared).toMatchObject({
      thievingGpGainPct: 151,
      thievingFlatGp: 150,
      thievingFlatRewardGp: 100,
      thievingMinGpPct: 20,
    });
  });

  it("separates Golden Wreath GP from Thieving gear on a decoded save", () => {
    const save = decodeSave(readFileSync(resolve(process.cwd(), "fixtures/saves/fresh.txt"), "utf8"));
    const equipment = save.combat.player.equipmentSets[save.combat.player.equipmentSet]!.equipment;
    equipment.splice(0, equipment.length, ...createSyntheticParsedSave({
      equipment: [
        { slot: "melvorD:Helmet", item: "melvorAoD:Golden_Wreath" },
        { slot: "melvorD:Cape", item: "melvorF:Thieving_Skillcape" },
        { slot: "melvorD:Gloves", item: "melvorF:Gloves_of_Silence" },
        { slot: "melvorD:Consumable", item: "melvorF:Thiefs_Moneysack" },
      ],
    }).combat.player.equipmentSets[0]!.equipment);
    const action = buildSnapshotFromSave(save, catalog).skills["melvorD:Thieving"]!.masteryActions
      .find((a) => a.id === "melvorF:MAN")!;
    expect(action).toMatchObject({ thievingFlatGp: 150, thievingFlatRewardGp: 100 });
  });

  it("reads combat GP effects from the equipped familiar", () => {
    const golbin = { slot: "melvorD:Summon1", item: "melvorF:Summoning_Familiar_Golbin_Thief" };
    expect(buildSnapshotFromSave(createSyntheticParsedSave({}), catalog).combatGp?.perHit).toBe(0);
    expect(buildSnapshotFromSave(createSyntheticParsedSave({ equipment: [golbin] }), catalog).combatGp?.perHit).toBeGreaterThan(0);
  });

  it("keeps equipped Slayer Coin gain separate from GP and task-only bonuses", () => {
    const equipment = [
      { slot: "melvorD:Helmet", item: "melvorF:Slayer_Helmet_Basic" },
      { slot: "melvorD:Boots", item: "melvorF:Boots_Of_Stealth" },
    ];
    const snap = buildSnapshotFromSave(createSyntheticParsedSave({ equipment }), catalog);
    expect(snap.globalModifiers.currencyGainPct).toBe(5);
    expect(snap.combat.passiveModifiers?.slayerCoinGainPct).toBe(2);
    expect(snap.combat.passiveModifiers?.slayerTaskCurrencyPct).toBe(0);
  });

  it.each([
    ["melvorD:Bronze_Throwing_Knife", 2000],
    ["melvorF:Bronze_Javelin", 2200],
  ] as const)("keeps Knight's Defender inactive when %s occupies Weapon from the Quiver", (item, interval) => {
    const save = createSyntheticParsedSave({
      equipment: [
        { slot: "melvorD:Quiver", item },
        { slot: "melvorD:Shield", item: "melvorF:Knights_Defender" },
      ],
    });
    expect(collectActiveModifiers(save, catalog).filter((mod) => mod.source.endsWith("Knights_Defender:conditional"))).toEqual([]);
    const { combat } = buildSnapshotFromSave(save, catalog);
    expect(combat.attackType).toBe("ranged");
    expect(combat.attackIntervalMs).toBe(interval);
    expect(combat.passiveModifiers?.flatAttackIntervalMs).toBe(0);
  });

  it("keeps Knight's Defender active with ordinary ammunition and no weapon or a melee weapon", () => {
    const arrows = "melvorD:Bronze_Arrows";
    // Even a ranged attack type is not enough to make ammunition occupy Weapon.
    const ammoCatalog = {
      ...catalog,
      allItemEquipment: {
        ...catalog.allItemEquipment,
        [arrows]: { ...catalog.allItemEquipment[arrows]!, attackType: "ranged" },
      },
    };
    const equipment = [
      { slot: "melvorD:Quiver", item: arrows },
      { slot: "melvorD:Shield", item: "melvorF:Knights_Defender" },
    ];
    const unarmedSave = createSyntheticParsedSave({ equipment });
    const conditional = collectActiveModifiers(unarmedSave, ammoCatalog)
      .filter((mod) => mod.source.endsWith("Knights_Defender:conditional"))
      .map((mod) => [mod.effect.modifierId, mod.effect.value]);
    expect(conditional).toEqual([
      ["melvorD:flatMeleeDefenceBonus", 7],
      ["melvorD:flatAttackInterval", -100],
      ["melvorD:flatResistance", -3],
    ]);
    const unarmed = buildSnapshotFromSave(unarmedSave, ammoCatalog);
    expect(unarmed.combat.attackType).toBe("melee");
    expect(unarmed.combat.attackIntervalMs).toBe(3900);
    expect(unarmed.combat.passiveModifiers?.flatAttackIntervalMs).toBe(0);

    equipment.push({ slot: "melvorD:Weapon", item: "melvorD:Bronze_Sword" });
    const armed = buildSnapshotFromSave(createSyntheticParsedSave({ equipment }), ammoCatalog);
    expect(armed.combat.attackType).toBe("melee");
    expect(armed.combat.attackIntervalMs).toBe(2300);
  });

  it("prefers the Weapon slot over a weapon-occupying Quiver item", () => {
    const save = createSyntheticParsedSave({
      equipment: [
        { slot: "melvorD:Quiver", item: "melvorD:Bronze_Throwing_Knife" },
        { slot: "melvorD:Weapon", item: "melvorD:Bronze_Sword" },
        { slot: "melvorD:Shield", item: "melvorF:Knights_Defender" },
      ],
    });
    expect(collectActiveModifiers(save, catalog).some((mod) =>
      mod.source.endsWith("Knights_Defender:conditional")
    )).toBe(true);
    expect(buildSnapshotFromSave(save, catalog).combat.attackType).toBe("melee");
  });

  it("applies damage-type conditions of equipped items, such as the Slayer Harvest Scroll", () => {
    const equipment = [{ slot: "melvorD:Consumable", item: "melvorF:Slayer_Harvest_Scroll" }];
    const snap = buildSnapshotFromSave(createSyntheticParsedSave({ equipment }), catalog);
    expect(snap.combat.passiveModifiers?.slayerCoinLifestealPct).toBe(50);
  });

  it("keeps only unlocked Wolf + Unicorn bleed lifesteal when changing gear, including the Passive slot", () => {
    const capture = (wolfMarks: number) => buildSnapshotFromSave(createSyntheticParsedSave({
      activeNamespaces: ["melvorD", "melvorF", "melvorTotH", "melvorAoD"],
      dungeonCompletions: { "melvorF:Into_the_Mist": 1 },
      equipment: [
        { slot: "melvorD:Summon1", item: "melvorF:Summoning_Familiar_Wolf" },
        { slot: "melvorD:Summon2", item: "melvorF:Summoning_Familiar_Unicorn" },
        { slot: "melvorD:Passive", item: "melvorF:Elder_Crown" },
        { slot: "melvorD:Ring", item: "melvorTotH:Blood_Ring" },
        { slot: "melvorD:Shield", item: "melvorAoD:Darksteel_Shield" },
      ],
      skills: {
        "melvorD:Summoning": {
          xp: 3_000_000,
          unlocked: true,
          skillSpecific: { marksUnlocked: { "melvorF:Wolf": wolfMarks, "melvorF:Unicorn": 6 } },
        },
      },
    }), catalog);

    expect(capture(30).combat.passiveModifiers?.bleedLifestealPct).toBe(0);
    const unlocked = capture(31);
    expect(unlocked.combat.passiveModifiers?.bleedLifestealPct).toBe(50);
    expect(unlocked.combatCatalog?.ownedEquipmentIds).toContain("melvorF:Elder_Crown");
    expect(unlocked.combatCatalog?.equipment["melvorTotH:Blood_Ring"]).toBeUndefined();
    expect(unlocked.combatCatalog?.equipment["melvorAoD:Darksteel_Shield"]).toBeUndefined();
  });

  it("keeps Wolf lifesteal but pays Slayer Coins only once the Cyclops synergy unlocks", () => {
    const capture = (wolfMarks: number) => {
      const save = createSyntheticParsedSave({
        equipment: [
          { slot: "melvorD:Summon1", item: "melvorF:Summoning_Familiar_Cyclops" },
          { slot: "melvorD:Summon2", item: "melvorF:Summoning_Familiar_Wolf" },
          { slot: "melvorD:Helmet", item: "melvorF:Elder_Crown" },
        ],
        skills: {
          "melvorD:Summoning": {
            xp: 1_000_000,
            unlocked: true,
            skillSpecific: { marksUnlocked: { "melvorF:Wolf": wolfMarks, "melvorF:Cyclops": 6 } },
          },
        },
      });
      return buildSnapshotFromSave(save, catalog).combat.passiveModifiers;
    };

    // The selected helmet, unlike the familiar, is reapplied by the combat loadout.
    expect(capture(30)).toMatchObject({ lifestealPct: 2, slayerCoinLifestealPct: 0 });
    expect(capture(31)).toMatchObject({ lifestealPct: 2, slayerCoinLifestealPct: 200 });
  });

  it("treats the Leprechaun as worn only in the active equipment set", () => {
    const leprechaun = { slot: "melvorD:Summon1", item: "melvorF:Summoning_Familiar_Leprechaun" };
    const active = createSyntheticParsedSave({ equipment: [leprechaun] });
    const inactive = createSyntheticParsedSave({ equipment: [leprechaun] });
    const sets = inactive.combat.player.equipmentSets;
    sets.push(sets[0]!);
    sets[0] = { ...sets[0]!, equipment: [] };

    expect(buildSnapshotFromSave(active, catalog).leprechaunEquipped).toBe(true);
    const snap = buildSnapshotFromSave(inactive, catalog);
    expect(snap.items[leprechaun.item]!.equipped).toBe(true);
    expect(snap.leprechaunEquipped).toBe(false);
  });

  it("includes Melvor realm-scoped masteryXP modifiers in skill modQuery", () => {
    const wcPoolCap =
      catalog.skillTemplates.find((s) => s.id === "melvorD:Woodcutting")?.baseMasteryPoolCap ?? 4_500_000;
    const withoutPool = createSyntheticParsedSave({
      skills: {
        "melvorD:Woodcutting": {
          xp: 1_000_000,
          unlocked: true,
          mastery: { actionMastery: {}, masteryPool: { "melvorD:Melvor": 0 } },
        },
      },
    });
    const withPoolAndWreath = createSyntheticParsedSave({
      equipment: [{ slot: "melvorD:Helmet", item: "melvorAoD:Golden_Wreath" }],
      skills: {
        "melvorD:Woodcutting": {
          xp: 1_000_000,
          unlocked: true,
          mastery: {
            actionMastery: {},
            masteryPool: { "melvorD:Melvor": Math.ceil(wcPoolCap * 0.15) },
          },
        },
      },
    });

    const baseSnap = buildSnapshotFromSave(withoutPool, catalog);
    const boostedSnap = buildSnapshotFromSave(withPoolAndWreath, catalog);

    expect(boostedSnap.skills["melvorD:Woodcutting"]!.masteryXpModPct).toBeCloseTo(
      baseSnap.skills["melvorD:Woodcutting"]!.masteryXpModPct + 8,
      6
    );
  });
});
