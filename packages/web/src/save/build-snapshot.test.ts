import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { gunzipSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { buildCompletionEstimatePlan } from "@melvor-idle-mods/estimator-core";
import type { CapeCatalogV2 } from "./catalog-capture.ts";
import { buildSnapshotFromSave } from "./game-adapter.ts";
import { collectActiveModifiers } from "./modifiers.ts";
import { createSyntheticParsedSave } from "./test-fixtures.ts";

const CATALOG_PATH = resolve(process.cwd(), "packages/web/static/catalog.json.gz.b64");
const catalogRaw = gunzipSync(
  Buffer.from(readFileSync(CATALOG_PATH, "utf8").replace(/\s+/g, ""), "base64")
).toString("utf8");
const catalog = JSON.parse(catalogRaw) as CapeCatalogV2;

describe("buildSnapshotFromSave (synthetic fixtures)", () => {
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
  });

  it("reads Thieving GP bonuses from equipped gear and pets, not from unworn purchases", () => {
    const npc = (overrides: Parameters<typeof createSyntheticParsedSave>[0]) => {
      const snap = buildSnapshotFromSave(createSyntheticParsedSave(overrides), catalog);
      return snap.skills["melvorD:Thieving"]!.masteryActions.find((a) => a.id === "melvorF:MAN")!;
    };
    const cape = "melvorF:Thieving_Skillcape";
    const bare = npc({ shopPurchased: { [cape]: 1 } });
    // Man's own mastery level 1 already grants +1%.
    expect(bare).toMatchObject({ thievingGpGainPct: 1, thievingFlatGp: 0, thievingMinGpPct: 0 });

    const geared = npc({
      shopPurchased: { [cape]: 1 },
      pets: ["melvorF:Snek"],
      equipment: [
        { slot: "melvorD:Cape", item: cape },
        { slot: "melvorD:Gloves", item: "melvorF:Gloves_of_Silence" },
        { slot: "melvorD:Consumable", item: "melvorF:Thiefs_Moneysack" },
      ],
    });
    expect(geared).toMatchObject({ thievingGpGainPct: 151, thievingFlatGp: 150, thievingMinGpPct: 20 });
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
