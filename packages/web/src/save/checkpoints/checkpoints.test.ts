import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { gunzipSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { buildCompletionEstimatePlan } from "@melvor-idle-mods/estimator-core";
import { xpToLevel } from "@melvor-idle-mods/save-parser";
import { computeBankSlotAdvice } from "../../advice/bank-slot.ts";
import { evaluateBestMonsterFight } from "../../../../estimator-core/src/combat-sim.ts";
import { emptySimModifiers } from "../../../../estimator-core/src/mastery-sim.ts";
import type { CapeCatalogV2 } from "../catalog-capture.ts";
import { decodeSave } from "../decode.ts";
import { buildSnapshotFromSave } from "../game-adapter.ts";
import { readCheckpoint } from "./read.ts";

const CATALOG_PATH = resolve(process.cwd(), "packages/web/static/catalog.json.gz.b64");
const catalogRaw = gunzipSync(
  Buffer.from(readFileSync(CATALOG_PATH, "utf8").replace(/\s+/g, ""), "base64")
).toString("utf8");
const catalog = JSON.parse(catalogRaw) as CapeCatalogV2;

const CHECKPOINTS = [
  { id: "fresh", name: "Cape Fresh", gp: 0 },
  { id: "economy", name: "Cape Economy", gp: 25_000_000 },
  { id: "combat", name: "Cape Combat", gp: 100_000_000 },
] as const;

const VANILLA_NAMESPACES = [
  "melvorBaseGame",
  "melvorTrue",
  "melvorD",
  "melvorF",
  "melvorBirthday2023",
  "melvorAprilFools2024",
  "melvorTotH",
  "melvorAoD",
  "melvorItA",
].sort();

const ECONOMY_LEVELS = {
  "melvorD:Attack": 50,
  "melvorD:Strength": 50,
  "melvorD:Defence": 50,
  "melvorD:Hitpoints": 60,
  "melvorD:Woodcutting": 60,
  "melvorD:Mining": 60,
  "melvorD:Smithing": 60,
  "melvorD:Fishing": 60,
  "melvorD:Cooking": 60,
  "melvorD:Thieving": 77,
  "melvorD:Township": 80,
};

const COMBAT_LEVELS = {
  "melvorD:Attack": 99,
  "melvorD:Strength": 99,
  "melvorD:Defence": 99,
  "melvorD:Hitpoints": 99,
  "melvorD:Ranged": 99,
  "melvorD:Magic": 99,
  "melvorD:Prayer": 99,
  "melvorD:Slayer": 99,
  "melvorD:Fishing": 90,
  "melvorD:Cooking": 90,
  "melvorD:Runecrafting": 90,
};

const COMBAT_BANK = {
  "melvorF:Staff_of_Air": 1,
  "melvorF:Burning_Madness_Ring": 1,
  "melvorF:Shield_Of_Magic_Power": 1,
  "melvorD:Shark": 1_000,
  "melvorD:Air_Rune": 10_000,
  "melvorD:Mind_Rune": 10_000,
  "melvorF:Climbing_Boots": 1,
  "melvorF:Blazing_Lantern": 1,
};

const COMBAT_CLEARS = {
  "melvorD:Chicken_Coop": 1,
  "melvorD:Undead_Graveyard": 1,
  "melvorD:Spider_Forest": 1,
  "melvorD:Frozen_Cove": 1,
  "melvorD:Deep_Sea_Ship": 1,
  "melvorD:Volcanic_Cave": 100,
  "melvorD:Bandit_Base": 1,
  "melvorD:Hall_of_Wizards": 1,
  "melvorF:Air_God_Dungeon": 1,
  "melvorF:Water_God_Dungeon": 11,
  "melvorF:Earth_God_Dungeon": 1,
  "melvorF:Fire_God_Dungeon": 1,
  "melvorF:Dragons_Den": 1,
  "melvorF:Miolite_Caves": 1,
  "melvorF:Infernal_Stronghold": 1,
  "melvorF:Into_the_Mist": 1,
  "melvorF:Impending_Darkness": 1,
};

/** Finds unresolved parser namespace IDs such as "#123". */
function collectFallbackIds(value: unknown, out: string[] = []): string[] {
  if (typeof value === "string") {
    if (/^#\d+$/.test(value)) out.push(value);
    return out;
  }
  if (Array.isArray(value)) {
    for (const item of value) collectFallbackIds(item, out);
    return out;
  }
  if (value && typeof value === "object") {
    for (const item of Object.values(value)) collectFallbackIds(item, out);
  }
  return out;
}

describe("Town Hall save reconstruction", () => {
  it.each([
    [0, 0, 0],
    [1, 10, 189_052],
    [8, 80, 1_512_420],
  ])("reconstructs %i fully efficient Halls", (halls, taxRate, gpPerHour) => {
    const parsed = decodeSave(readCheckpoint("economy"));
    const specific = parsed.skills["melvorD:Township"]!.skillSpecific as {
      biomes: Record<string, { buildingsBuilt: Record<string, number>; buildingEfficiency: Record<string, number> }>;
    };
    const grasslands = specific.biomes["melvorF:Grasslands"]!;
    if (halls > 0) {
      grasslands.buildingsBuilt["melvorF:Town_Hall"] = halls;
      grasslands.buildingEfficiency["melvorF:Town_Hall"] = 100;
    }
    const snapshot = buildSnapshotFromSave(parsed, catalog);
    expect(snapshot.townshipPopulation).toBe(126_035);
    expect(snapshot.townHallCount).toBe(halls);
    expect(snapshot.townshipCatalog?.taxRate).toBe(taxRate);
    expect(snapshot.townshipGpPerHour).toBe(gpPerHour);
  });

  it("retains Township GP production modifiers for fully efficient Halls", () => {
    const parsed = decodeSave(readCheckpoint("economy"));
    const specific = parsed.skills["melvorD:Township"]!.skillSpecific as {
      townData: { season: string };
      biomes: Record<string, { buildingsBuilt: Record<string, number>; buildingEfficiency: Record<string, number> }>;
    };
    specific.townData.season = "melvorF:Summer";
    const grasslands = specific.biomes["melvorF:Grasslands"]!;
    grasslands.buildingsBuilt["melvorF:Town_Hall"] = 1;
    grasslands.buildingEfficiency["melvorF:Town_Hall"] = 100;
    const snapshot = buildSnapshotFromSave(parsed, catalog);
    expect(snapshot.townshipCatalog?.taxRate).toBe(10);
    expect(snapshot.townshipGpPerHour).toBe(Math.floor(snapshot.townshipPopulation! * 1.5 * 1.25));
  });

  it("does not report a tax or GP rate for a degraded Hall", () => {
    const parsed = decodeSave(readCheckpoint("economy"));
    const specific = parsed.skills["melvorD:Township"]!.skillSpecific as {
      biomes: Record<string, { buildingsBuilt: Record<string, number>; buildingEfficiency: Record<string, number> }>;
    };
    const grasslands = specific.biomes["melvorF:Grasslands"]!;
    grasslands.buildingsBuilt["melvorF:Town_Hall"] = 1;
    grasslands.buildingEfficiency["melvorF:Town_Hall"] = 50;
    const snapshot = buildSnapshotFromSave(parsed, catalog);
    expect(snapshot.townHallCount).toBe(1);
    expect(snapshot.townshipCatalog?.taxRate).toBeUndefined();
    expect(snapshot.townshipGpPerHour).toBeUndefined();
  });
});

describe("real save checkpoints", () => {
  it("applies unlocked HP pets once for the current and virtual Hitpoints level", () => {
    const capture = (pet?: string) => {
      const parsed = decodeSave(readCheckpoint("combat"));
      for (const tier of ["I", "II", "III"]) parsed.shop.itemsPurchased[`melvorD:Auto_Eat_Tier_${tier}`] = 1;
      if (pet) parsed.pets.push(pet);
      return buildSnapshotFromSave(parsed, catalog);
    };
    for (const [pet, currentHp, virtualHp] of [
      [undefined, 990, 1030],
      ["melvorD:FinnTheCat", 1000, 1040],
      ["melvorItA:Zon", 1019, 1060],
    ] as const) {
      const snapshot = capture(pet);
      const monster = snapshot.monsters["melvorD:Plant"]!;
      const fight = (level?: number) => evaluateBestMonsterFight({
        snapshot, monster, mods: emptySimModifiers(), progressionMode: "owned", forcedStyle: "melee",
        levelOverrides: level === undefined ? undefined : { "melvorD:Hitpoints": level },
      });
      expect(snapshot.combat.maxHitpoints).toBe(currentHp);
      expect(snapshot.combat.baseMaxHitpoints).toBe(990);
      expect(fight().autoEatThresholdHp).toBeCloseTo(currentHp * 0.4);
      expect(fight(99).autoEatThresholdHp).toBeCloseTo(currentHp * 0.4);
      expect(fight(103).autoEatThresholdHp).toBeCloseTo(virtualHp * 0.4);
    }
  });

  it.each(CHECKPOINTS)("decodes $name and feeds the fast planner", ({ id, name, gp }) => {
    const parsed = decodeSave(readCheckpoint(id));
    expect(parsed.header).toMatchObject({
      saveVersion: 131,
      saveName: name,
      gameMode: "melvorD:Standard",
      gp,
      activeTraining: false,
      customNamespaces: [],
    });
    expect(parsed.diagnostics.exactEofMatch).toBe(true);
    expect(parsed.diagnostics.warnings).toEqual([]);
    expect(parsed.characterName).toBe(name);
    expect(parsed.gameMode).toBe("melvorD:Standard");
    expect(parsed.activeAction).toBeUndefined();
    expect(parsed.pausedAction).toBeUndefined();
    expect(parsed.paused).toBe(false);
    expect(parsed.combat.combatActive).toBe(false);
    expect(parsed.tutorial.complete).toBe(true);
    expect(parsed.header.activeNamespaces.slice().sort()).toEqual(VANILLA_NAMESPACES);
    expect(parsed.header.mods).toBeUndefined();
    expect(parsed.mods).toEqual({});
    expect(parsed.settings.autoCloudSave).toBe(false);
    expect(parsed.scheduledPushNotifications).toEqual([]);
    expect(parsed.news).toEqual([]);
    expect(parsed.lastLoadedGameVersion).toBe("v1.3.1");
    expect(parsed.combat.combatPaused).toBe(false);
    expect(parsed.combat.fightInProgress).toBe(false);
    expect(parsed.header.activeTrainingName).toBeUndefined();
    expect(Object.keys(parsed.header.namespaces).sort()).toEqual([
      "melvorAoD",
      "melvorD",
      "melvorF",
      "melvorItA",
      "melvorTotH",
    ]);
    expect(collectFallbackIds(parsed)).toEqual([]);

    const snapshot = buildSnapshotFromSave(parsed, catalog);
    expect(snapshot.gp).toBe(gp);
    const plan = buildCompletionEstimatePlan(snapshot, {
      enabled: true,
      allowManualBossClears: true,
      dailyUptimeHours: 24,
      defaultHintMetric: "netTimeSaved",
      roadmapOrder: "netTimeSaved",
      simulationFidelity: "fast",
      // The fixture verifies save reconstruction and the baseline, not exhaustive route ordering.
      searchBudgetMs: 1_000,
    });
    expect(plan.isSupportedMode).toBe(true);
    expect(Number.isFinite(plan.totalExpectedHours)).toBe(true);
    expect(plan.totalExpectedHours).toBeGreaterThan(0);

    const economy = plan.economySummary;
    expect(economy).toBeDefined();
    const bankAdvice = computeBankSlotAdvice(parsed, {
      activeGpPerHour: economy?.activeGpPerHour,
      passiveGpPerHour: economy?.passiveGpPerHour,
    });
    expect(bankAdvice.recommended.id).toBeTruthy();
    expect(bankAdvice.recommended.slotsGranted).toBeGreaterThan(0);
    expect(Number.isFinite(bankAdvice.nextShopSlot.hoursEstimate)).toBe(true);
    expect(bankAdvice.completedSources.length + bankAdvice.tokenSources.length).toBeGreaterThan(0);
    expect((economy?.activeGpPerHour ?? 0) + (economy?.passiveGpPerHour ?? 0)).toBeGreaterThan(0);

    const bankEntries = parsed.bank.tabs.flatMap((tab) => Object.entries(tab));
    if (id === "fresh") {
      expect(Object.keys(parsed.skills)).toHaveLength(28);
      expect(parsed.skills["melvorD:Hitpoints"]?.xp).toBe(1_155);
      for (const [skillId, skill] of Object.entries(parsed.skills)) {
        expect(xpToLevel(skill.xp), skillId).toBe(skillId === "melvorD:Hitpoints" ? 10 : 1);
      }
      expect(
        Object.fromEntries(
          Object.entries(snapshot.skills)
            .filter(([, skill]) => skill.level !== 1)
            .map(([skillId, skill]) => [skillId, skill.level])
        )
      ).toEqual({ "melvorD:Hitpoints": 10 });
      expect(bankEntries).toEqual([]);
      expect(snapshot.combat.passiveSlotUnlocked).toBe(false);
      expect(economy?.townHallAdvice?.status).toBe("locked");
      expect(economy?.townHallAdvice?.builtHalls).toBe(0);
      expect(bankAdvice.nextShopSlot.hoursEstimate).toBeGreaterThan(0);
    } else if (id === "economy") {
      expect(
        Object.fromEntries(
          Object.entries(snapshot.skills)
            .filter(([, skill]) => skill.level !== 1)
            .map(([skillId, skill]) => [skillId, skill.level])
        )
      ).toEqual(ECONOMY_LEVELS);
      expect(bankEntries).toEqual([["melvorD:Lobster", 500]]);
      expect(parsed.stats.items["melvorD:Lobster"]?.TimesFound).toBe(500);
      expect(snapshot.items["melvorD:Lobster"]).toMatchObject({ bankQty: 500, discovered: true });
      expect(snapshot.townshipPopulation).toBe(126_035);
      expect(snapshot.townHallCount).toBe(0);
      const townHall = economy?.townHallAdvice;
      expect(townHall?.builtHalls).toBe(0);
      expect(townHall?.gpPerHourPerHall).toBeGreaterThan(0);
      expect(["build", "save", "covered"]).toContain(townHall?.status);
    } else {
      expect(
        Object.fromEntries(
          Object.entries(snapshot.skills)
            .filter(([, skill]) => skill.level !== 1)
            .map(([skillId, skill]) => [skillId, skill.level])
        )
      ).toEqual(COMBAT_LEVELS);
      const player = parsed.combat.player;
      expect(player.equipmentSet).toBe(0);
      expect(player.equipmentSets[0]?.equipment.filter((slot) => slot.equipped)).toMatchObject([
        { slot: "melvorD:Helmet", item: "melvorF:Elder_Crown", quantity: 1 },
        { slot: "melvorD:Weapon", item: "melvorD:Sunset_Rapier", quantity: 1 },
      ]);
      expect(player.equipmentSets[0]?.spells).toEqual({ spell: "melvorD:WindStrike" });
      for (const itemId of ["melvorF:Elder_Crown", "melvorD:Sunset_Rapier"]) {
        expect(parsed.stats.items[itemId]?.TimesFound, itemId).toBe(1);
        expect(snapshot.items[itemId], itemId).toMatchObject({ equipped: true, bankQty: 0, discovered: true });
      }
      expect(bankEntries).toHaveLength(Object.keys(COMBAT_BANK).length);
      expect(Object.fromEntries(bankEntries)).toEqual(COMBAT_BANK);
      expect(parsed.bank.tabs[0]).toMatchObject({
        "melvorF:Climbing_Boots": 1,
        "melvorF:Blazing_Lantern": 1,
      });
      for (const [itemId, quantity] of Object.entries(COMBAT_BANK)) {
        expect(parsed.stats.items[itemId]?.TimesFound, itemId).toBe(quantity);
        expect(snapshot.items[itemId], itemId).toMatchObject({ bankQty: quantity, discovered: true });
      }
      for (const itemId of ["melvorF:Climbing_Boots", "melvorF:Blazing_Lantern"]) {
        expect(snapshot.items[itemId], itemId).toMatchObject({ bankQty: 1, equipped: false, discovered: true });
        expect(snapshot.combatCatalog?.ownedEquipmentIds, itemId).toContain(itemId);
      }
      for (const itemId of [
        "melvorF:Warlock_Ring",
        "melvorF:Burning_Essence",
        "melvorD:Pirate_Booty",
        "melvorF:Water_Chest",
        "melvorF:Water_Shard",
      ]) {
        expect(bankEntries.some(([bankItemId]) => bankItemId === itemId), itemId).toBe(false);
        expect(snapshot.items[itemId]?.bankQty, itemId).toBe(0);
      }
      expect(Object.keys(parsed.combat.event.dungeonCompletions)).toHaveLength(17);
      expect(parsed.combat.event.dungeonCompletions).toEqual(COMBAT_CLEARS);
      for (const [dungeonId, clears] of Object.entries(COMBAT_CLEARS)) {
        expect(snapshot.dungeons[dungeonId]?.completions, dungeonId).toBe(clears);
      }
      expect(parsed.stats.monsters).toMatchObject({
        "melvorD:GreenDragon": { KilledByPlayer: 2 },
        "melvorD:BlueDragon": { KilledByPlayer: 2 },
        "melvorD:RedDragon": { KilledByPlayer: 2 },
        "melvorD:BlackDragon": { KilledByPlayer: 2 },
        "melvorF:ElderDragon": { KilledByPlayer: 1 },
        "melvorF:Bane": { KilledByPlayer: 4 },
        "melvorF:BaneInstrumentOfFear": { KilledByPlayer: 1 },
      });
      expect(parsed.stats.items).toMatchObject({
        "melvorD:Pirate_Booty": { TimesFound: 1, TimesOpened: 1 },
        "melvorF:Warlock_Ring": { TimesFound: 10 },
        "melvorF:Burning_Essence": { TimesFound: 500 },
      });
      expect(snapshot.combat.passiveSlotUnlocked).toBe(true);
    }
  }, 60_000);
});
