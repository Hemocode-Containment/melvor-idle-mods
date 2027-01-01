import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { gunzipSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { buildCompletionEstimatePlan, DEFAULT_ESTIMATOR_CONFIG } from "@melvor-idle-mods/estimator-core";
import { currentSkillMethods } from "../../../../estimator-core/src/current-skill-methods.ts";
import { xpToLevel } from "@melvor-idle-mods/save-parser";
import { computeBankSlotAdvice } from "../../advice/bank-slot.ts";
import { activeBuiltCourseIds } from "../../../../estimator-core/src/agility.ts";
import { buildVirtualCombatLoadout, evaluateBestMonsterFight, evaluateDetailedMonsterFight } from "../../../../estimator-core/src/combat-sim.ts";
import { emptySimModifiers } from "../../../../estimator-core/src/mastery-sim.ts";
import { nextPassiveEvent } from "../../../../estimator-core/src/farming-township-sim.ts";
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

  it.each([
    ["hall-single-worn", 126_035, 10, 189_052],
    ["hall-double-low", 126_035, 10, 189_052],
    ["hall-double-worn", 126_035, 19.4, 366_761],
    ["hall-double-repair", 126_035, 19.4, 366_761],
    ["hall-double-summer", 108_030, 19.4, 392_959],
    ["gardens-worn", 125_494, 19.4, 365_187],
    ["gardens-repair", 125_494, 19.4, 365_187],
  ])("reconstructs the reimported %s Township start", (tag, population, tax, gp) => {
    const parsed = decodeSave(readFileSync(resolve(process.cwd(), `fixtures/saves/${tag}.txt`), "utf8"));
    const specific = parsed.skills["melvorD:Township"]!.skillSpecific as {
      tickTimer: { ticksLeft: number; maxTicks: number; active: boolean };
    };
    expect(specific.tickTimer).toEqual({ ticksLeft: 2, maxTicks: 72_000, active: true });
    const snapshot = buildSnapshotFromSave(parsed, catalog);
    expect(snapshot.townshipPopulation).toBe(population);
    expect(snapshot.townshipSavedClock).toMatchObject({ ticksLeft: 2, maxTicks: 72_000, active: true });
    expect(snapshot.townshipCatalog?.taxRate).toBe(tax);
    expect(snapshot.townshipGpPerHour).toBe(gp);
  });

  it.each([
    ["hall-after-repair", 23_500_000, 20, 378_105, 72],
    ["gardens-after-repair", 24_998_125, 19.4, 366_761, 72],
    ["hall-spring-end", 25_000_000, 19.4, 366_761, 1],
  ])("reconstructs the one-tick %s control", (tag, gp, tax, payout, seasonTicks) => {
    const parsed = decodeSave(readFileSync(resolve(process.cwd(), `fixtures/saves/${tag}.txt`), "utf8"));
    const snapshot = buildSnapshotFromSave(parsed, catalog);
    expect(snapshot.gp).toBe(gp);
    expect(snapshot.townshipPopulation).toBe(126_035);
    expect(snapshot.townshipCatalog?.taxRate).toBe(tax);
    expect(snapshot.townshipGpPerHour).toBe(payout);
    expect(snapshot.townshipSavedClock).toMatchObject({
      ticksLeft: 1, maxTicks: 72_000, active: true, seasonTicksRemaining: seasonTicks,
    });
    expect(nextPassiveEvent(snapshot, snapshot.skills["melvorD:Township"]!, emptySimModifiers()))
      .toMatchObject({ kind: "township", wallHours: 50 / 3_600_000, xp: 126_035 });
  });

  it("does not invent tax for missing Hall efficiency", () => {
    const parsed = decodeSave(readCheckpoint("economy"));
    const specific = parsed.skills["melvorD:Township"]!.skillSpecific as {
      biomes: Record<string, { buildingsBuilt: Record<string, number>; buildingEfficiency: Record<string, number> }>;
    };
    const grasslands = specific.biomes["melvorF:Grasslands"]!;
    grasslands.buildingsBuilt["melvorF:Town_Hall"] = 1;
    delete grasslands.buildingEfficiency["melvorF:Town_Hall"];
    const snapshot = buildSnapshotFromSave(parsed, catalog);
    expect(snapshot.townshipCatalog?.taxRate).toBeUndefined();
    expect(snapshot.townshipGpPerHour).toBeUndefined();
    expect(snapshot.townshipSavedClock?.populationKnown).toBe(false);
    expect(nextPassiveEvent(snapshot, snapshot.skills["melvorD:Township"]!, emptySimModifiers())).toBeUndefined();
  });
});

describe("real save checkpoints", () => {
  it.each([
    ...[10, 20, 30, 40, 50, 60, 70, 80, 90, 99].map((level) => [`tier-${level}`, level - 1, 1.5] as const),
    ...[10, 25, 50, 95].map((pct) => [`pool-${pct}`, 1, pct * 100_000 - 0.5] as const),
  ])("reconstructs all nine single-tree cuts from wood-%s", (tag, level, pool) => {
    const parsed = decodeSave(readFileSync(resolve(`fixtures/saves/wood-${tag}.txt`), "utf8"));
    expect(parsed.diagnostics).toMatchObject({ exactEofMatch: true, warnings: [] });
    const snapshot = buildSnapshotFromSave(parsed, catalog);
    const id = "melvorD:Woodcutting";
    const wood = snapshot.skills[id]!;
    expect(wood).toMatchObject({ level: 98, realmTotalMasteryActions: 20, realmUnlockedMasteryActions: 11,
      realmCurrentMasteryLevels: 11 + 9 * level, masteryPoolXp: pool });
    const methods = [...currentSkillMethods(snapshot, DEFAULT_ESTIMATOR_CONFIG, new Set([id]))];
    expect(wood.masteryActions).toHaveLength(9);
    for (const tree of wood.masteryActions) {
      const cut = methods.find((method) => method.id === `skill:${id}:${tree.id}`)!;
      expect(tree.masteryLevel).toBe(level);
      const seconds = tree.baseIntervalMs / 1000;
      const expected = (11 * (11 + 9 * level) / 1980 + level * 2) * seconds / 2 * (pool >= 1_000_000 ? 1.05 : 1);
      expect(cut.masteryByAction![tree.id]).toBeCloseTo(expected, 8);
      expect(cut.outputs[tree.productId!]).toBeCloseTo(1 + Math.floor(level / 10) * 0.05 + (pool >= 2_500_000 ? 0.05 : 0), 8);
      expect(cut.guaranteedOutputs![tree.productId!]).toBe(1);
      expect(cut.verifiedCrossing?.masteryLevels).toContain(level + 1);
      if (tag.startsWith("pool-")) expect(cut.verifiedCrossing?.poolPcts).toContain(Number(tag.slice(5)));
    }
  });

  it.each([
    ["wood-10-pool-exact", 10, 1_154, 1.5],
    ["wood-99-pool-short", 99, 13_034_431, 1],
    ["wood-99-pool-exact", 99, 13_034_431, 1.5],
  ])("keeps skill and Normal Tree mastery below the threshold level at equality in %s", (tag, level, threshold, pool) => {
    const parsed = decodeSave(readFileSync(resolve(process.cwd(), `fixtures/saves/${tag}.txt`), "utf8"));
    expect(parsed.diagnostics.exactEofMatch).toBe(true);
    expect(parsed.diagnostics.warnings).toEqual([]);
    const wood = parsed.skills["melvorD:Woodcutting"]!;
    const mastery = wood.mastery!.actionMastery;
    const normal = "melvorD:Normal";
    const start = threshold - 0.5;
    expect(wood.xp).toBe(start);
    expect(mastery[normal]).toBe(start);

    // Independent awards from the same parsed start, not cumulative training.
    for (const gain of [0, 0.5, 0.75, 1.5]) {
      wood.xp = start + gain;
      mastery[normal] = start + gain;
      const expected = gain > 0.5 ? level : level - 1;
      expect(xpToLevel(wood.xp)).toBe(expected);
      const snapshot = buildSnapshotFromSave(parsed, catalog);
      const skill = snapshot.skills["melvorD:Woodcutting"]!;
      expect(skill).toMatchObject({ level: expected, virtualLevel: expected, xp: start + gain, masteryPoolXp: pool });
      expect(skill.masteryActions.find((a) => a.id === normal)).toMatchObject({
        masteryLevel: expected, masteryXp: start + gain,
      });
      if (level === 10) expect(skill.realmUnlockedMasteryActions).toBe(expected === 10 ? 2 : 1);
    }

    for (const [skillXp, masteryXp] of [[threshold, threshold + 0.25], [threshold + 0.25, threshold]] as const) {
      wood.xp = skillXp;
      mastery[normal] = masteryXp;
      const skill = buildSnapshotFromSave(parsed, catalog).skills["melvorD:Woodcutting"]!;
      expect(skill.level).toBe(skillXp > threshold ? level : level - 1);
      expect(skill.masteryActions.find((a) => a.id === normal)?.masteryLevel)
        .toBe(masteryXp > threshold ? level : level - 1);
    }
  });

  it.each([
    ["gap", 2, 990, 0],
    ["full", 10, 930, -200],
  ])("reconstructs the %s course and isolates the Pillar of Combat respawn bonus", (course, count, hp, deltaMs) => {
    const [plain, pillar] = ["plain", "pillar"].map((variant) => buildSnapshotFromSave(
      decodeSave(readFileSync(resolve(process.cwd(), "fixtures/saves", `agility-${variant}-${course}.txt`), "utf8")),
      catalog
    ));
    expect(plain).toBeDefined();
    expect(pillar).toBeDefined();
    for (const save of [plain!, pillar!]) {
      expect(activeBuiltCourseIds(save).size).toBe(count);
      expect(save.combat.maxHitpoints).toBe(hp);
    }
    expect(pillar!.agilityBuiltPillarId).toBe("melvorF:PillarofCombat");
    expect(pillar!.combat.monsterRespawnMs - plain!.combat.monsterRespawnMs).toBe(deltaMs);
  });

  it.each([
    ["hp99-none", 99, 990], ["hp99-shield", 99, 1020],
    ["hp100-none", 100, 1000], ["hp100-shield", 100, 1030],
    ["hp10-none", 10, 100], ["hp10-ring", 10, 70],
    ["hp99-zon", 99, 1019], ["hp99-both", 99, 1050],
    ["hp100-zon", 100, 1030], ["hp100-both", 100, 1060],
    ["hp98-both", 98, 1040], ["hp97-both", 97, 1030],
    ["hp10-course", 10, 20], ["hp10-floor", 10, 10],
  ])("reconstructs observed %s HP from the exported synthetic save", (id, level, hp) => {
    // .agents/references/hp-observations.md: live Standard max HP and Auto Eat III.
    const parsed = decodeSave(readFileSync(resolve(process.cwd(), "fixtures/saves", `${id}.txt`), "utf8"));
    expect(parsed.diagnostics.exactEofMatch).toBe(true);
    const snapshot = buildSnapshotFromSave(parsed, catalog);
    expect(snapshot.skills["melvorD:Hitpoints"]?.level).toBe(level);
    expect(snapshot.combat.baseMaxHitpoints).toBe(level * 10);
    expect(snapshot.combat.maxHitpoints).toBe(hp);
    expect(snapshot.currentProgress.skillLevelsCurrent).toBeLessThanOrEqual(snapshot.currentProgress.skillLevelsMax);

    const mods = emptySimModifiers();
    const loadout = buildVirtualCombatLoadout({ snapshot, mods, style: "melee", progressionMode: "owned" });
    const active = parsed.combat.player.equipmentSets[parsed.combat.player.equipmentSet ?? 0]!.equipment
      .filter((slot) => slot.equipped && slot.item)
      .map((slot) => snapshot.combatCatalog?.equipment[slot.item!])
      .filter((gear) => gear !== undefined);
    const flatMaxHitpoints = (snapshot.combat.passiveModifiers?.flatMaxHitpoints ?? 0)
      + active.reduce((sum, gear) => sum + (gear.flatMaxHitpoints ?? 0), 0);
    const maxHitpointsPct = (snapshot.combat.passiveModifiers?.maxHitpointsPct ?? 0)
      + active.reduce((sum, gear) => sum + (gear.maxHitpointsPct ?? 0), 0);
    const fight = evaluateDetailedMonsterFight({
      snapshot, mods, monster: snapshot.monsters["melvorD:Plant"]!,
      loadout: { ...loadout, flatMaxHitpoints, maxHitpointsPct },
    });
    expect(fight.autoEatThresholdHp).toBeCloseTo(hp * 0.4);
  });

  it("keeps Base Game skill completion unchanged beyond level 99 HP", () => {
    const snapshot = (id: string) => buildSnapshotFromSave(
      decodeSave(readFileSync(resolve(process.cwd(), "fixtures/saves", `${id}.txt`), "utf8")),
      catalog
    );
    const at99 = snapshot("hp99-none");
    const at100 = snapshot("hp100-none");
    expect(at100.currentProgress.skillLevelsCurrent).toBe(at99.currentProgress.skillLevelsCurrent);
    expect(at100.currentProgress.skillLevelsMax).toBe(at99.currentProgress.skillLevelsMax);
    expect(at100.combat.maxHitpoints).toBe(1000);
  });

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
      expect(fight(100).autoEatThresholdHp).toBeCloseTo(
        (pet === "melvorItA:Zon" ? 1030 : currentHp + 10) * 0.4
      );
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
    expect(plan.totalExpectedHours).toBeUndefined();
    expect(plan.blockers?.length).toBeGreaterThan(0);
    expect(plan.capePending).toBe(false);
    expect(plan.bestLongTermUnlock).toBeNull();

    const economy = plan.economySummary;
    expect(economy).toBeDefined();
    const bankAdvice = computeBankSlotAdvice(parsed, {
      activeGpPerHour: plan.gpComparison?.searchStopped ? undefined : plan.gpComparison?.active?.gpPerHour,
    });
    expect(bankAdvice.recommended.id).toBeTruthy();
    if (bankAdvice.recommended.id !== "none") expect(bankAdvice.recommended.slotsGranted).toBeGreaterThan(0);
    expect(bankAdvice.completedSources.length + bankAdvice.tokenSources.length).toBeGreaterThan(0);
    expect(economy?.activeGpPerHour).toBeGreaterThan(0);
    expect(economy?.passiveGpPerHour).toBe(snapshot.townshipGpPerHour);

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
      expect(economy?.townHallAdvice).toMatchObject({
        status: "locked", builtHalls: 0, maxHalls: 8, reason: expect.stringContaining("Township level 1 is below 80"),
      });
      if (!bankAdvice.nextShopSlot.available) throw new Error("The Standard checkpoint has no shop cap");
      const rate = plan.gpComparison?.active?.gpPerHour;
      if (!rate || plan.gpComparison?.searchStopped) {
        expect(bankAdvice.nextShopSlot.hoursEstimate).toBeUndefined();
      } else {
        expect(bankAdvice.nextShopSlot.hoursEstimate).toBeCloseTo(bankAdvice.nextShopSlot.costGp / rate, 8);
      }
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
      expect(economy?.townHallAdvice).toMatchObject({
        status: "unknown", builtHalls: 0, maxHalls: 8, reason: expect.stringContaining("repair costs"),
      });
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
