import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { gunzipSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { buildCompletionEstimatePlan } from "@melvor-idle-mods/estimator-core";
import type { CompletionSnapshot } from "@melvor-idle-mods/estimator-core";
import type { ParsedMelvorSave } from "@melvor-idle-mods/save-parser";
import { computeBankSlotAdvice } from "../advice/bank-slot.ts";
import type { CapeCatalogV2 } from "./catalog-capture.ts";
import { decodeSave } from "./decode.ts";
import { buildSnapshotFromSave } from "./game-adapter.ts";
import { collectActiveModifiers } from "./modifiers.ts";
import { createSyntheticParsedSave } from "./test-fixtures.ts";

const EXAMPLE_SAVE_PATH = resolve(process.cwd(), "example_save.txt");
const CATALOG_PATH = resolve(process.cwd(), "packages/web/static/catalog.json.gz.b64");
const catalogRaw = gunzipSync(
  Buffer.from(readFileSync(CATALOG_PATH, "utf8").replace(/\s+/g, ""), "base64")
).toString("utf8");
const catalog = JSON.parse(catalogRaw) as CapeCatalogV2;
// example_save.txt is a local (untracked) fixture; skip in CI or when absent.
const hasExampleSave = process.env.CI !== "true" && existsSync(EXAMPLE_SAVE_PATH);
const loaded = hasExampleSave
  ? (() => {
      const parsedFixture = decodeSave(readFileSync(EXAMPLE_SAVE_PATH, "utf8"));
      return { parsed: parsedFixture, snapshot: buildSnapshotFromSave(parsedFixture, catalog) };
    })()
  : undefined;
const parsed = loaded?.parsed as ParsedMelvorSave;
const snapshot = loaded?.snapshot as CompletionSnapshot;

describe("buildSnapshotFromSave (always-run CI synthetic fixtures)", () => {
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

  it("runs planner end-to-end on synthetic Standard and unsupported Adventure saves", () => {
    const standardSave = createSyntheticParsedSave({
      gameMode: "melvorD:Standard",
      gp: 15_000_000,
    });
    const standardSnap = buildSnapshotFromSave(standardSave, catalog);
    const plan = buildCompletionEstimatePlan(standardSnap, {
      enabled: true,
      allowManualBossClears: true,
      dailyUptimeHours: 24,
      defaultHintMetric: "netTimeSaved",
      roadmapOrder: "netTimeSaved",
      simulationFidelity: "fast",
    });

    expect(plan.isSupportedMode).toBe(true);
    expect(plan.categories.length).toBe(5);
    expect(plan.totalExpectedHours).toBeGreaterThan(0);
    expect(plan.itemDemandRows?.length).toBeGreaterThan(0);
    expect(plan.monsterRows?.length).toBeGreaterThan(0);

    const adventureSave = createSyntheticParsedSave({ gameMode: "melvorF:Adventure" });
    const adventureSnap = buildSnapshotFromSave(adventureSave, catalog);
    expect(adventureSnap.isSupportedMode).toBe(false);
    expect(adventureSnap.unsupportedReason).toBeTruthy();
  }, 20_000);
});

describe.skipIf(!hasExampleSave)("buildSnapshotFromSave on example_save.txt", () => {
  it("reproduces the live-game snapshot's deterministic scalar fields", () => {
    expect(snapshot.gamemodeId).toBe("melvorF:Hardcore");
    expect(snapshot.isHardcore).toBe(true);
    expect(snapshot.hasExpansionsActive).toBe(true);
    expect(snapshot.gp).toBe(13_943_891);
    expect(snapshot.slayerCoins).toBe(81_016);

    expect(snapshot.combat).toMatchObject({
      maxHitpoints: 560,
      autoEatThresholdPct: 40,
      autoEatEfficiencyPct: 90,
      damageReductionPct: 3,
      passiveSlotUnlocked: false,
      prayerPoints: 3998,
      attackIntervalMs: 6900,
      attackType: "melee",
      accuracy: 8029,
      minHit: 1,
      maxHit: 96,
      evasionMelee: 11774,
      evasionRanged: 12313,
      evasionMagic: 4189,
    });

    expect(snapshot.globalModifiers).toMatchObject({
      offItemChancePct: 10,
      currencyGainPct: -2,
      thievingStealth: 115,
      flatMiningNodeHp: 5,
      potionPreservationPct: 5,
      farmingCropsCannotDiePct: 1,
      woodcuttingTreeLimit: 2,
      fishingSpecialShiftPct: 4,
    });

    expect(snapshot.skills["melvorD:Woodcutting"]).toMatchObject({
      level: 90,
      xpModPct: 16,
      masteryXpModPct: 19,
      intervalModPct: -40,
      doublingPct: 14,
    });
    expect(snapshot.skills["melvorD:Cooking"]?.masteryActions[0]).toMatchObject({
      id: "melvorD:Shrimp",
      masteryLevel: 44,
      perfectChancePct: 23,
      successChancePct: 96.4,
      currentIntervalMs: 1900,
    });

    expect(snapshot.currentProgress).toMatchObject({
      skillLevelsCurrent: 1723,
      skillLevelsMax: 2376,
      masteryCurrent: 14310,
      masteryMax: 54945,
      itemsCurrent: 524,
      itemsMax: 1281,
      monstersCurrent: 45,
      monstersMax: 161,
      petsCurrent: 17,
      petsMax: 56,
    });
    expect(snapshot.currentProgress.totalPercent).toBeCloseTo(39.55481140441938, 10);
    expect(snapshot.townshipPopulation).toBe(44921);
    expect(snapshot.townshipGpPerHour).toBe(0);
    expect(snapshot.townshipPetChancePerTick).toBeCloseTo(1 / 120, 12);
    expect(snapshot.townshipCatalog?.educationPct).toBe(81);
    expect(snapshot.townshipCatalog?.happinessPct).toBe(111);
    expect(snapshot.farmingPlotCount).toBe(26);
    expect(snapshot.farmingPlotsByCategory).toEqual({ allotment: 13, herb: 9, tree: 4 });
    expect(snapshot.activeSummoningSynergyKey).toBe("melvorF:Crow|melvorF:Monkey");
  });

  it("reproduces live dynamic item-source probabilities", () => {
    const topazSources = snapshot.items["melvorD:Topaz"]?.sources ?? [];
    const gemDrop = topazSources.find((s) => s.sourceName === "Mining: Gem drop");
    expect(gemDrop?.probability).toBeCloseTo(0.5555, 10);
    const special = topazSources.find((s) => s.sourceName === "Fishing: Special Table");
    expect(special?.probability).toBeCloseTo(0.026777744718833686, 12);

    const circlet = snapshot.items["melvorD:Circlet_of_Rhaelyx"]?.sources.find(
      (s) => s.requiresSkillId === "melvorD:Woodcutting"
    );
    expect(circlet?.probability).toBeCloseTo(0.0000063148, 12);
    const signet = snapshot.items["melvorD:Signet_Ring_Half_A"]?.sources.find(
      (s) => s.requiresSkillId === "melvorD:Mining"
    );
    expect(signet?.probability).toBeCloseTo(0.000006606060606060607, 14);
  });

  it("feeds the planner end-to-end with populated breakaway detail fields and accurate bank-slot advice", () => {
    const plan = buildCompletionEstimatePlan(snapshot, {
      enabled: true,
      allowManualBossClears: true,
      dailyUptimeHours: 24,
      defaultHintMetric: "netTimeSaved",
      roadmapOrder: "netTimeSaved",
      simulationFidelity: "fast",
    });

    expect(plan.progressPercent).toBeGreaterThan(0);
    expect(plan.totalExpectedHours).toBeGreaterThan(0);
    expect(plan.skillMasteryPlans.length).toBeGreaterThan(0);
    expect(plan.combatXpDetail?.xpSegments).toBeInstanceOf(Array);
    expect(plan.grindCreditDetail?.grindCredit).toBeDefined();
    expect(plan.petRows?.length).toBeGreaterThan(0);
    expect(plan.itemDemandRows?.length).toBeGreaterThan(0);
    expect(plan.monsterRows?.length).toBeGreaterThan(0);

    const bankSlot = computeBankSlotAdvice(parsed, {
      activeGpPerHour: plan.economySummary?.activeGpPerHour,
      passiveGpPerHour: plan.economySummary?.passiveGpPerHour,
    });
    expect(bankSlot.nextShopSlot.atHardcoreCap).toBe(true);
    expect(bankSlot.nextShopSlot.available).toBe(false);
    // Already-claimed Museum 10..40 milestones must be in completedSources, never recommended.
    expect(bankSlot.recommended.id).not.toBe("melvorF:Bank_Slot_Token:museum-40");
    expect(bankSlot.completedSources.some((s) => s.id === "melvorF:Bank_Slot_Token:museum-40")).toBe(true);
  });
});
