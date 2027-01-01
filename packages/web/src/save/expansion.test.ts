import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { gunzipSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { DEFAULT_ESTIMATOR_CONFIG, ownedExpansionAlternatives, xpForLevel, type CompletionSnapshot } from "@melvor-idle-mods/estimator-core";
import { createCompletionProjectionJob } from "../../../estimator-core/src/planner.ts";
import { fishingActionBatch } from "../../../estimator-core/src/current-skill-methods.ts";
import { emptySimModifiers } from "../../../estimator-core/src/mastery-sim.ts";
import { masteryFormulaCounts, masteryXpPerAction, unlockedMasteryActions } from "../../../estimator-core/src/rates.ts";
import { buildRoutedUnlocks } from "../../../estimator-core/src/unlocks.ts";
import { buildExpansionCatalog, type CapeCatalogV2 } from "./catalog-capture.ts";
import { decodeSave, type ParsedSaveFile } from "./decode.ts";
import { buildSnapshotFromSave } from "./game-adapter.ts";
import { collectActiveModifiers } from "./modifiers.ts";
import { masteryForNamespaces } from "./mastery-entitlement.ts";
import { createSyntheticParsedSave } from "./test-fixtures.ts";

const catalog = JSON.parse(gunzipSync(Buffer.from(readFileSync(resolve(process.cwd(), "packages/web/static/catalog.json.gz.b64"), "utf8"), "base64")).toString("utf8")) as CapeCatalogV2;
const wreath = "melvorAoD:Golden_Wreath";
const namespaces = ["melvorD", "melvorF", "melvorAoD"];

/** Keep the real reconstructed modifier delta, but isolate one funded Base Game objective. */
function nearCompleteWoodcutting(snapshot: CompletionSnapshot, remainingXp: number): void {
  const tree = snapshot.skills["melvorD:Woodcutting"]!.masteryActions.find((action) => action.id === "melvorD:Normal")!;
  for (const skill of Object.values(snapshot.skills)) {
    skill.level = 99;
    skill.virtualLevel = 99;
    skill.xp = xpForLevel(99) + 1;
    skill.masteryActions = [];
  }
  const woodcutting = snapshot.skills["melvorD:Woodcutting"]!;
  woodcutting.level = 98;
  woodcutting.virtualLevel = 98;
  woodcutting.xp = xpForLevel(99) - remainingXp;
  woodcutting.masteryPoolXp = woodcutting.baseMasteryPoolCap;
  woodcutting.masteryActions = [{ ...tree, masteryLevel: 99, masteryXp: xpForLevel(99) + 1 }];
  const logs = snapshot.items["melvorD:Normal_Logs"]!;
  snapshot.items = { [logs.id]: { ...logs, discovered: true, bankQty: 0 } };
  snapshot.monsters = {};
  snapshot.dungeons = {};
  snapshot.pets = {};
  snapshot.shopCatalog = [];
  snapshot.agilityCatalog = { obstacles: [], pillars: [] };
  snapshot.potionCatalog = [];
  snapshot.synergyCatalog = [];
  snapshot.astrologyConstellations = [];
  snapshot.gp = 0;
  snapshot.currentProgress = {
    skillLevelsCurrent: 2375, skillLevelsMax: 2376, masteryCurrent: 1, masteryMax: 1,
    itemsCurrent: 1, itemsMax: 1, monstersCurrent: 0, monstersMax: 0,
    petsCurrent: 0, petsMax: 0, totalPercent: 99.99,
  };
}


describe("expansion evidence and owned alternatives", () => {
  it.each([
    ["cape-locked", "melvorTotH:Superior_Fishing_Skillcape", 0, 0, false, 119],
    ["cape-ready", "melvorTotH:Superior_Fishing_Skillcape", 0, 0, false, 120],
    ["cape-banked", "melvorTotH:Superior_Fishing_Skillcape", 1, 1, false, 120],
    ["cape-regular", "melvorD:Fishing_Skillcape", 0, 0, false, 120],
    ["cove-locked", "melvorAoD:Misty_Jewel", 0, 0, false, 90],
    ["cove-found", "melvorAoD:Misty_Jewel", 0, 1, false, 90],
    ["cove-gem", "melvorAoD:Misty_Jewel", 0, 1, false, 90],
    ["cove-parrot", "melvorAoD:Ghostly_Parrot", 1, 1, false, 90],
    ["market-no-chart", "melvorAoD:Torn_Map", 0, 0, false, 90],
    ["market-chart", "melvorAoD:Torn_Map", 1, 1, false, 90],
    ["market-low-level", "melvorAoD:Ancient_Scythe", 0, 0, true, 90],
    ["market-ready", "melvorAoD:Ancient_Scythe", 0, 0, true, 90],
    ["market-scythe", "melvorAoD:Ancient_Scythe", 1, 1, true, 90],
  ])("reconstructs observed start %s", (tag, item, bank, found, discovered, fishingLevel) => {
    const parsed = decodeSave(readFileSync(resolve(process.cwd(), `fixtures/saves/${tag}.txt`), "utf8"));
    const snapshot = buildSnapshotFromSave(parsed, catalog);
    expect(snapshot.gp).toBe(74_000_000);
    expect(parsed.bank.tabs.reduce((sum, tab) => sum + (tab[item] ?? 0), 0)).toBe(bank);
    expect(parsed.stats.items[item]?.TimesFound ?? 0).toBe(found);
    expect(snapshot.expansion?.discoveredPoiIds.includes("melvorAoD:AncientMarket")).toBe(discovered);
    expect(snapshot.skills["melvorD:Fishing"]?.virtualLevel).toBe(fishingLevel);
    expect(snapshot.expansion?.activeEquipmentIds).not.toContain(item);
    if (item.startsWith("melvorTotH:") || item.startsWith("melvorAoD:")) {
      expect(snapshot.expansion?.acquiredItemIds.includes(item)).toBe(bank > 0);
    }
  });

  it.each(["cape-ready", "cape-regular"])("reconstructs paid cape alternatives from %s without granting GP or items", (tag) => {
    const save = decodeSave(readFileSync(resolve(process.cwd(), `fixtures/saves/${tag}.txt`), "utf8"));
    const before = JSON.stringify(save);
    const baseline = buildSnapshotFromSave(save, catalog);
    const options = ownedExpansionAlternatives(baseline);
    const regular = options.find((entry) => entry.id === "buy-fishing-cape")!;
    const superior = options.find((entry) => entry.id === "buy-superior-fishing-cape")!;
    expect(regular).toMatchObject({ eligibility: "purchase-now", upfrontGp: 1_000_000 });
    expect(superior).toMatchObject({ eligibility: "purchase-now", upfrontGp: 10_000_000 });
    expect(regular.snapshot.gp).toBe(73_000_000);
    expect(superior.snapshot.gp).toBe(64_000_000);
    expect(regular.snapshot.items["melvorD:Fishing_Skillcape"]?.discovered).toBe(true);
    expect(baseline.items["melvorD:Fishing_Skillcape"]?.discovered).toBe(false);
    expect(regular.snapshot.skills["melvorD:Fishing"]!.fishingDoubleItems).toBe(true);
    expect(superior.snapshot.skills["melvorD:Fishing"]!.fishingAdditionalPrimaryPct).toBe(100);
    expect(superior.snapshot.expansion!.unavailableDetours.join(" ")).toContain("Barrier");
    expect(superior.snapshot.expansion!.unavailableDetours.join(" ")).toContain("maps");
    expect(JSON.stringify(save)).toBe(before);
  });

  it("uses the banked ordinary cape as the no-cost comparison", () => {
    const save = decodeSave(readFileSync(resolve(process.cwd(), "fixtures/saves/cape-ready.txt"), "utf8"));
    save.bank.tabs[0]!["melvorD:Fishing_Skillcape"] = 1;
    save.stats.items["melvorD:Fishing_Skillcape"] = { TimesFound: 1 };
    const options = ownedExpansionAlternatives(buildSnapshotFromSave(save, catalog));
    const ordinary = options.find((entry) => entry.id === "owned-fishing-cape")!;
    expect(ordinary.snapshot.gp).toBe(74_000_000);
    expect(ordinary.snapshot.items["melvorD:Fishing_Skillcape"]?.bankQty).toBe(0);
    expect(options.some((entry) => entry.id === "buy-fishing-cape")).toBe(false);
    expect(options.some((entry) => entry.id === "buy-superior-fishing-cape")).toBe(true);
  });

  it("prices the ordinary cape at Fishing 99 without requiring an expansion", () => {
    const save = decodeSave(readFileSync(resolve(process.cwd(), "fixtures/saves/cape-locked.txt"), "utf8"));
    save.header.activeNamespaces = ["melvorD", "melvorF"];
    save.skills["melvorD:Fishing"]!.levelCap = 99;
    save.skills["melvorD:Fishing"]!.xp = xpForLevel(99) + 1;
    const baseline = buildSnapshotFromSave(save, catalog);
    const options = ownedExpansionAlternatives(baseline);
    const regular = options.find((entry) => entry.id === "buy-fishing-cape")!;
    expect(regular).toMatchObject({ eligibility: "purchase-now", upfrontGp: 1_000_000 });
    expect(regular.snapshot.gp).toBe(baseline.gp - 1_000_000);
    expect(regular.snapshot.skills["melvorD:Fishing"]!.fishingDoubleItems).toBe(true);
    expect(regular.snapshot.items["melvorD:Fishing_Skillcape"]?.discovered).toBe(true);
    expect(options.some((entry) => entry.id === "buy-superior-fishing-cape")).toBe(false);
    expect(buildRoutedUnlocks(baseline, DEFAULT_ESTIMATOR_CONFIG).some((entry) => entry.id === "fishing-99-cape")).toBe(false);

    save.skills["melvorD:Fishing"]!.xp = xpForLevel(99);
    expect(ownedExpansionAlternatives(buildSnapshotFromSave(save, catalog))
      .some((entry) => entry.id === "buy-fishing-cape")).toBe(false);
    save.skills["melvorD:Fishing"]!.xp = xpForLevel(99) + 1;
    save.skills["melvorD:Fishing"]!.levelCap = 98;
    expect(ownedExpansionAlternatives(buildSnapshotFromSave(save, catalog))
      .some((entry) => entry.id === "buy-fishing-cape")).toBe(false);
  });

  it("offers a banked regular cape without spending GP at Fishing 119", () => {
    const save = decodeSave(readFileSync(resolve(process.cwd(), "fixtures/saves/cape-locked.txt"), "utf8"));
    save.bank.tabs[0]!["melvorD:Fishing_Skillcape"] = 1;
    save.stats.items["melvorD:Fishing_Skillcape"] = { TimesFound: 1 };
    save.header.gp = 0;
    save.currencies["melvorD:GP"]!.quantity = 0;
    const options = ownedExpansionAlternatives(buildSnapshotFromSave(save, catalog));
    const cape = options.find((entry) => entry.id === "owned-fishing-cape")!;
    expect(cape.snapshot.gp).toBe(0);
    expect(cape.snapshot.items["melvorD:Fishing_Skillcape"]?.bankQty).toBe(0);
    expect(cape.snapshot.skills["melvorD:Fishing"]!.fishingDoubleItems).toBe(true);
    expect(options.some((entry) => entry.id === "buy-superior-fishing-cape")).toBe(false);
  });

  it.each(["purchase", "claimed token"])("counts a permanent %s slot before buying a cape", (source) => {
    const save = decodeSave(readFileSync(resolve(process.cwd(), "fixtures/saves/cape-locked.txt"), "utf8"));
    while (Object.keys(save.bank.tabs[0]!).length < 20) {
      save.bank.tabs[0]![`melvorD:Test_${Object.keys(save.bank.tabs[0]!).length}`] = 1;
    }
    const ids = () => ownedExpansionAlternatives(buildSnapshotFromSave(save, catalog)).map((entry) => entry.id);
    expect(ids()).not.toContain("buy-fishing-cape");
    if (source === "purchase") save.shop.itemsPurchased["melvorD:Extra_Bank_Slot"] = 1;
    else save.stats.items["melvorF:Bank_Slot_Token"] = { TimesFound: 1, TimesClaimed: 1 };
    expect(ids()).toContain("buy-fishing-cape");
    if (source === "claimed token") {
      save.stats.items["melvorF:Bank_Slot_Token"]!.TimesClaimed = 0;
      expect(ids()).not.toContain("buy-fishing-cape");
    }
  });

  it("withholds paid capes when current purchase premises are missing", () => {
    const load = () => decodeSave(readFileSync(resolve(process.cwd(), "fixtures/saves/cape-ready.txt"), "utf8"));
    const assertNoPaid = (save: ParsedSaveFile) => {
      const snapshot = buildSnapshotFromSave(save, catalog);
      expect(ownedExpansionAlternatives(snapshot).filter((entry) => entry.eligibility === "purchase-now")).toEqual([]);
      expect(buildRoutedUnlocks(snapshot, DEFAULT_ESTIMATOR_CONFIG).some((entry) => entry.id === "fishing-99-cape")).toBe(false);
    };
    const locked = load();
    locked.skills["melvorD:Fishing"]!.xp = xpForLevel(99);
    assertNoPaid(locked);
    const inactive = load();
    inactive.skills["melvorD:Fishing"]!.unlocked = false;
    assertNoPaid(inactive);
    const poor = load();
    poor.header.gp = 0;
    poor.currencies["melvorD:GP"]!.quantity = 0;
    assertNoPaid(poor);
    const full = load();
    while (Object.keys(full.bank.tabs[0]!).length < 20) {
      full.bank.tabs[0]![`melvorD:Test_${Object.keys(full.bank.tabs[0]!).length}`] = 1;
    }
    assertNoPaid(full);
    const occupied = load();
    const slot = occupied.combat.player.equipmentSets[0]!.equipment.find((entry) => entry.slot === "melvorD:Cape")!;
    slot.equipped = true;
    slot.item = "melvorD:Fishing_Skillcape";
    assertNoPaid(occupied);
    const combat = load();
    combat.combat.combatActive = true;
    assertNoPaid(combat);
    const bought = load();
    bought.shop.itemsPurchased["melvorTotH:Superior_Fishing_Skillcape"] = 1;
    expect(ownedExpansionAlternatives(buildSnapshotFromSave(bought, catalog)).some((entry) => entry.id === "buy-superior-fishing-cape")).toBe(false);
  });

  it("does not choose a paid cape without a positive same-goal saving", () => {
    const save = decodeSave(readFileSync(resolve(process.cwd(), "fixtures/saves/cape-ready.txt"), "utf8"));
    const snapshot = buildSnapshotFromSave(save, catalog);
    const options = ownedExpansionAlternatives(snapshot);
    nearCompleteWoodcutting(snapshot, 500_000);
    snapshot.gp = 74_000_000;
    for (const option of options) {
      nearCompleteWoodcutting(option.snapshot, 500_000);
      option.snapshot.gp = snapshot.gp - (option.upfrontGp ?? 0);
    }
    expect(ownedExpansionAlternatives(snapshot).filter((option) => option.eligibility === "purchase-now")).toHaveLength(2);
    const config = { ...DEFAULT_ESTIMATOR_CONFIG, dailyUptimeHours: 24 };
    const baseline = createCompletionProjectionJob(snapshot, { ...config, routeDetours: false }).finalize();
    const compared = createCompletionProjectionJob(snapshot, { ...config, routeDetours: true }).finalize();
    expect(compared.totalExpectedHours!).toBeLessThanOrEqual(baseline.totalExpectedHours!);
    expect(compared.bestLongTermUnlock?.id ?? "").not.toMatch(/fishing-cape/);
  });

  it("charges a paid winner once, compares equal goals, and rejects a blocked ordinary comparison", () => {
    // Isolate the ranking logic with controlled interval deltas, not game claims about cape effects.
    const save = decodeSave(readFileSync(resolve(process.cwd(), "fixtures/saves/cape-ready.txt"), "utf8"));
    const snapshot = buildSnapshotFromSave(save, catalog);
    const options = ownedExpansionAlternatives(snapshot);
    const ordinary = options.find((entry) => entry.id === "buy-fishing-cape")!;
    const superior = options.find((entry) => entry.id === "buy-superior-fishing-cape")!;
    for (const [s, gp, ms] of [[snapshot, 74_000_000, 3000], [ordinary.snapshot, 73_000_000, 600],
      [superior.snapshot, 64_000_000, 300]] as const) {
      nearCompleteWoodcutting(s, 100);
      s.gp = gp;
      s.skills["melvorD:Woodcutting"]!.masteryActions[0]!.currentIntervalMs = ms;
    }
    const project = () => createCompletionProjectionJob(snapshot, { ...DEFAULT_ESTIMATOR_CONFIG, routeDetours: true }).finalize();
    const winner = project();
    expect(winner.bestLongTermUnlock?.id).toBe(superior.id);
    expect(winner.nextStretch?.upfrontGp).toBe(10_000_000);
    superior.snapshot.skills["melvorD:Woodcutting"]!.masteryActions[0]!.currentIntervalMs = 600;
    const tied = project();
    expect(tied.bestLongTermUnlock?.id).toBe(ordinary.id);
    expect(tied.nextStretch?.upfrontGp).toBe(1_000_000);
    ordinary.snapshot.skills["melvorD:Woodcutting"]!.unlocked = false;
    expect(project().bestLongTermUnlock?.id).not.toBe(superior.id);
  });

  it("reconstructs the eligible banked superior cape and adds its undoubled resource", () => {
    const save = decodeSave(readFileSync(resolve(process.cwd(), "fixtures/saves/cape-banked.txt"), "utf8"));
    const before = JSON.stringify(save);
    const baseline = buildSnapshotFromSave(save, catalog);
    const alternative = ownedExpansionAlternatives(baseline).find((entry) => entry.id === "owned-superior-fishing-cape")!;
    const trial = alternative.snapshot;
    const fish = baseline.skills["melvorD:Fishing"]!;
    const boosted = trial.skills["melvorD:Fishing"]!;
    const action = fish.masteryActions.find((entry) => entry.id === "melvorD:Raw_Salmon")!;
    const rate = (snapshot: CompletionSnapshot, skill: typeof fish, masteryLevel: number) =>
      fishingActionBatch(snapshot, skill, { ...action, masteryLevel })!.outputs[action.productId!]!;
    expect(fish.fishingDoubleItems).toBe(false);
    expect(boosted.fishingDoubleItems).toBe(true);
    expect(boosted.fishingAdditionalPrimaryPct).toBe(100);
    expect(rate(trial, boosted, 1)).toBeCloseTo(0.7 * (2 * 1.004 + 1), 10);
    expect(rate(trial, boosted, 99)).toBeCloseTo(0.96 * 5, 10);
    expect(rate(baseline, fish, 99)).toBeCloseTo(0.96 * 2, 10);
    expect(trial.expansion?.activeCapeItemId).toBe("melvorTotH:Superior_Fishing_Skillcape");
    expect(trial.expansion?.unavailableBaselineEvidence).toEqual([]);
    expect(Object.keys(trial.items)).toEqual(Object.keys(baseline.items));
    expect(JSON.stringify(save)).toBe(before);
    const flags = emptySimModifiers();
    flags.skillDoubleItemsFlag["melvorD:Fishing"] = true;
    expect(fishingActionBatch(trial, boosted, action, flags)!.outputs[action.productId!]).toBeCloseTo(rate(trial, boosted, 1), 10);
  });

  it("captures the regular cape once and withholds an unverified stacked extra roll", () => {
    const save = decodeSave(readFileSync(resolve(process.cwd(), "fixtures/saves/cape-banked.txt"), "utf8"));
    const cape = save.combat.player.equipmentSets[0]!.equipment.find((slot) => slot.slot === "melvorD:Cape")!;
    cape.equipped = true;
    cape.item = "melvorD:Fishing_Skillcape";
    const regular = buildSnapshotFromSave(save, catalog);
    const skill = regular.skills["melvorD:Fishing"]!;
    const salmon = skill.masteryActions.find((action) => action.id === "melvorD:Raw_Salmon")!;
    expect(fishingActionBatch(regular, skill, salmon)!.outputs[salmon.productId!]).toBeCloseTo(0.7 * 2 * 1.004, 10);
    cape.item = "melvorTotH:Superior_Fishing_Skillcape";
    const familiar = save.combat.player.equipmentSets[0]!.equipment.find((slot) => slot.slot === "melvorD:Summon1")!;
    familiar.equipped = true;
    familiar.item = "melvorF:Summoning_Familiar_Octopus";
    const stacked = buildSnapshotFromSave(save, catalog);
    expect(stacked.skills["melvorD:Fishing"]!.fishingAdditionalPrimaryPct).toBe(103);
    expect(stacked.expansion!.unavailableBaselineEvidence).toContain(
      "Fishing: additional primary resource chances outside 0–100% are not verified.",
    );
    cape.equipped = false;
    cape.item = undefined;
    const octopus = buildSnapshotFromSave(save, catalog);
    expect(octopus.skills["melvorD:Fishing"]!.fishingAdditionalPrimaryPct).toBe(3);
    expect(octopus.expansion!.unavailableBaselineEvidence).toEqual([]);
    expect(fishingActionBatch(octopus, octopus.skills["melvorD:Fishing"]!, salmon)!.outputs[salmon.productId!])
      .toBeCloseTo(0.7 * (1.004 + 0.03), 10);
  });

  it("does not offer an ineligible or displaced superior cape as free gear", () => {
    const load = (tag: string) => decodeSave(readFileSync(resolve(process.cwd(), `fixtures/saves/${tag}.txt`), "utf8"));
    for (const tag of ["cape-locked", "cape-ready", "cape-regular"]) {
      expect(ownedExpansionAlternatives(buildSnapshotFromSave(load(tag), catalog)).some((a) => a.id === "owned-superior-fishing-cape")).toBe(false);
    }
    const save = load("cape-banked");
    save.skills["melvorD:Fishing"]!.xp = xpForLevel(120) - 1;
    expect(ownedExpansionAlternatives(buildSnapshotFromSave(save, catalog)).some((a) => a.id === "owned-superior-fishing-cape")).toBe(false);
    save.skills["melvorD:Fishing"]!.xp = xpForLevel(120) + 1;
    save.skills["melvorD:Fishing"]!.levelCap = 99;
    expect(ownedExpansionAlternatives(buildSnapshotFromSave(save, catalog)).some((a) => a.id === "owned-superior-fishing-cape")).toBe(false);
    save.skills["melvorD:Fishing"]!.levelCap = -1;
    const cape = save.combat.player.equipmentSets[0]!.equipment.find((slot) => slot.slot === "melvorD:Cape")!;
    cape.equipped = true;
    cape.item = "melvorD:Fishing_Skillcape";
    expect(ownedExpansionAlternatives(buildSnapshotFromSave(save, catalog))).toEqual([]);
    cape.equipped = false;
    cape.item = undefined;
    save.header.activeNamespaces = ["melvorD", "melvorF"];
    expect(ownedExpansionAlternatives(buildSnapshotFromSave(save, catalog)).some((a) => a.id === "owned-superior-fishing-cape")).toBe(false);
  });

  it("does not stack a routed skillcape on an equipped expansion cape", () => {
    const save = decodeSave(readFileSync(resolve(process.cwd(), "fixtures/saves/cape-banked.txt"), "utf8"));
    const snapshot = ownedExpansionAlternatives(buildSnapshotFromSave(save, catalog))[0]!.snapshot;
    const upgrades = buildRoutedUnlocks(snapshot, DEFAULT_ESTIMATOR_CONFIG);
    expect(upgrades.some((entry) => entry.id === "fishing-99-cape")).toBe(false);
    expect(upgrades.some((entry) => entry.id.endsWith("-99-cape"))).toBe(false);
  });
  it.each([
    [500_000, true],
    [1, false],
  ])("compares an owned Wreath on the same remaining Woodcutting goal (%i XP)", (remainingXp, shouldSave) => {
    const snapshot = buildSnapshotFromSave(createSyntheticParsedSave({
      activeNamespaces: namespaces, bankItems: { [wreath]: 1 },
    }), catalog);
    const alternative = ownedExpansionAlternatives(snapshot)[0]!;
    nearCompleteWoodcutting(snapshot, remainingXp);
    nearCompleteWoodcutting(alternative.snapshot, remainingXp);
    const config = { ...DEFAULT_ESTIMATOR_CONFIG, dailyUptimeHours: 24 };
    const base = createCompletionProjectionJob(snapshot, { ...config, routeDetours: false }).finalize();
    const trial = createCompletionProjectionJob(alternative.snapshot, { ...config, routeDetours: false }).finalize();
    const compared = createCompletionProjectionJob(snapshot, { ...config, routeDetours: true }).finalize();
    expect(base.blockers).toBeUndefined();
    expect(trial.blockers).toBeUndefined();
    expect(compared.blockers).toBeUndefined();
    expect(base.totalExpectedHours).toBeGreaterThan(0);
    if (shouldSave) {
      expect(compared.bestLongTermUnlock?.id).toBe("owned-golden-wreath");
      expect(trial.totalExpectedHours!).toBeLessThan(base.totalExpectedHours!);
      expect(compared.totalExpectedHours).toBe(trial.totalExpectedHours);
      expect(compared.bestLongTermUnlock!.netTimeSavedHours).toBeCloseTo(base.totalExpectedHours! - trial.totalExpectedHours!, 8);
      expect(compared.bestLongTermUnlock!.roiHoursPerHour).toBeUndefined();
      expect(compared.bestRoiUnlock).toBeNull();
      expect(compared.totalConcurrentWallHours).toBe(0);
      expect(compared.nextStretch?.setup).toContain(alternative.setup[0]);
    } else {
      expect(trial.totalExpectedHours).toBe(base.totalExpectedHours);
      expect(compared.bestLongTermUnlock?.id).not.toBe("owned-golden-wreath");
      expect(compared.totalExpectedHours).toBe(base.totalExpectedHours);
    }
  });

  it.each([
    ["unavailableActiveEffects", "Consumable depletion is unpriced."],
    ["unavailableBaselineEvidence", "Mastery action counts are not verified."],
  ] as const)("withholds the projection when %s is required", (field, issue) => {
    const snapshot = buildSnapshotFromSave(createSyntheticParsedSave({
      activeNamespaces: namespaces, bankItems: { [wreath]: 1 },
    }), catalog);
    const alternative = ownedExpansionAlternatives(snapshot)[0]!;
    nearCompleteWoodcutting(snapshot, 500_000);
    nearCompleteWoodcutting(alternative.snapshot, 500_000);
    snapshot.expansion![field] = [issue];
    const plan = createCompletionProjectionJob(snapshot, {
      ...DEFAULT_ESTIMATOR_CONFIG, dailyUptimeHours: 24, routeDetours: true,
    }).finalize();
    expect(plan.blockers).toContain(issue);
    expect(plan.totalExpectedHours).toBeUndefined();
    expect(plan.totalActiveHours).toBeUndefined();
    expect(plan.totalConcurrentWallHours).toBeUndefined();
    expect(plan.bestLongTermUnlock?.id).not.toBe("owned-golden-wreath");
  });

  it("propagates an equipped expansion consumable's real depletion blocker to projection", () => {
    const snapshot = buildSnapshotFromSave(createSyntheticParsedSave({
      activeNamespaces: namespaces,
      equipment: [{ slot: "melvorD:Consumable", item: "melvorAoD:Candelabra_Lit" }],
    }), catalog);
    nearCompleteWoodcutting(snapshot, 500_000);
    const issue = snapshot.expansion!.unavailableActiveEffects[0]!;
    const plan = createCompletionProjectionJob(snapshot, {
      ...DEFAULT_ESTIMATOR_CONFIG, dailyUptimeHours: 24, routeDetours: false,
    }).finalize();
    expect(plan.blockers).toContain(issue);
    expect(plan.nextStretch).toBeUndefined();
    expect(plan.totalExpectedHours).toBeUndefined();
  });

  it("captures expansion descriptors separately without marking incomplete routes priced", () => {
    class AncientMarket {
      get id() { return "melvorAoD:AncientMarket"; }
      get namespace() { return "melvorAoD"; }
      get level() { return 6; }
      poi = { id: "melvorAoD:AncientMarket" };
      artefacts = { small: { totalWeight: 1011, drops: [{ item: { id: "melvorAoD:Ancient_Scythe" }, weight: 2 }] } };
    }
    const site = new AncientMarket();
    const baseAction = { id: "melvorD:Shrimp", namespace: "melvorD", level: 1 };
    const capture = buildExpansionCatalog({
      skills: { allObjects: [
        { id: "melvorAoD:Archaeology", actions: { allObjects: [site] } },
        { id: "melvorD:Fishing", actions: { allObjects: [baseAction] } },
      ] },
      archaeology: { actions: { allObjects: [site] } },
      monsters: { allObjects: [{ id: "melvorAoD:Captain", barrierPercent: 80 }, { id: "melvorD:Chicken", barrierPercent: 0 }] },
    });
    expect(capture.actions).toHaveLength(1);
    expect(capture.actions[0]?.action).toMatchObject({ id: site.id, level: 6 });
    expect(capture.actions[0]?.pricingComplete).toBe(false);
    expect(capture.digsites[0]).toMatchObject({ id: site.id, poiId: site.id, pricingComplete: false, artefacts: { small: { totalWeight: 1011, drops: [{ itemId: "melvorAoD:Ancient_Scythe", weight: 2 }] } } });
    expect(capture.encounters).toEqual([{ id: "melvorAoD:Captain", barrierPercent: 80, pricingComplete: false }]);
    expect(catalog.data.items.every((item) => /^(melvorD|melvorF):/.test(item.id))).toBe(true);
    expect(catalog.expansion?.format).toBe("cape-expansion-v1");
    expect(catalog.expansion?.actions.length).toBeGreaterThan(900);
    expect(catalog.expansion?.actions.every((entry) => entry.pricingComplete === false)).toBe(true);
    expect(catalog.expansion?.digsites.length).toBe(18);
    expect(catalog.expansion?.digsites.find((entry) => entry.id === site.id)).toMatchObject({
      id: site.id,
      level: 6,
      poiId: site.id,
      mapCreationCost: { items: [{ itemId: "melvorAoD:Paper", quantity: 100 }] },
      pricingComplete: false,
    });
    expect(catalog.expansion?.archaeologyTools?.length).toBe(4);
    expect(catalog.expansion?.museumRewards?.length).toBe(31);
    expect(catalog.expansion?.cartography?.paperRecipes.length).toBe(20);
    expect(catalog.expansion?.consumables?.find((entry) => entry.id === "melvorAoD:Candelabra_Lit")?.consumesOn?.length).toBe(21);
    expect(catalog.expansion?.itemUpgrades?.find((entry) => entry.toItemId === "melvorAoD:Candelabra_Lit")).toMatchObject({
      fromItemId: "melvorAoD:Candelabra",
      upgradedQuantity: 1,
      itemCosts: [
        { itemId: "melvorAoD:Candelabra", quantity: 1 },
        { itemId: "melvorAoD:Candles", quantity: 3 },
      ],
    });
    expect(catalog.expansion?.shopPurchases?.find((entry) => entry.id === "melvorTotH:Superior_Fishing_Skillcape")).toMatchObject({
      currencies: [{ currencyId: "melvorD:GP", type: "Fixed", cost: 10_000_000 }],
    });
    expect(catalog.expansion?.encounters.find((entry) => entry.id === "melvorAoD:CursedPirateCaptain")).toMatchObject({
      id: "melvorAoD:CursedPirateCaptain",
      barrierPercent: 50,
      lootChance: 33,
      pricingComplete: false,
    });
  });

  it.each([
    [9, 1, 28, 27.0212121212],
    [98, 11, 117, 294.975],
  ])("uses Melvor realm counts for Normal Tree at level %i without adding Cape goals", (level, unlocked, current, gain) => {
    const snapshot = buildSnapshotFromSave(createSyntheticParsedSave({
      activeNamespaces: [...namespaces, "melvorTotH", "melvorItA"],
      skills: { "melvorD:Woodcutting": {
        xp: xpForLevel(level) + 1,
        mastery: { actionMastery: { "melvorD:Normal": xpForLevel(level) + 1 } },
      } },
    }), catalog);
    const skill = snapshot.skills["melvorD:Woodcutting"]!;
    const tree = skill.masteryActions.find((action) => action.id === "melvorD:Normal")!;
    const counts = masteryFormulaCounts(skill);
    expect(counts).toEqual({ unlockedActions: unlocked, totalCurrentLevels: current, trueTotalActions: 20 });
    expect(masteryXpPerAction({
      unlockedActions: counts.unlockedActions, totalCurrentMasteryLevels: counts.totalCurrentLevels,
      trueTotalActions: counts.trueTotalActions, trueMaxMasteryLevels: counts.trueTotalActions * 99,
      actionMasteryLevel: tree.masteryLevel, modifiedIntervalMs: tree.baseIntervalMs,
      masteryXpModPct: 0, skillLevel: skill.level,
    }).actionMasteryXp).toBeCloseTo(gain, 8);
    expect(unlockedMasteryActions(skill, 40)).toBe(5);
    expect(unlockedMasteryActions(skill, 65)).toBe(9);
    expect(unlockedMasteryActions(skill, 100)).toBe(12);
    expect(skill.masteryActions).toHaveLength(9);
    expect(snapshot.currentProgress.masteryMax).toBe(54_945);
  });

  it("preserves known realm unlocks while projecting a partial snapshot", () => {
    const snapshot = buildSnapshotFromSave(createSyntheticParsedSave({
      skills: { "melvorD:Woodcutting": { xp: xpForLevel(25) + 1 } },
    }), catalog);
    const skill = snapshot.skills["melvorD:Woodcutting"]!;
    const partial = { ...skill, realmMasteryUnlockLevels: undefined, realmUnlockedMasteryActions: 5 };
    expect(unlockedMasteryActions(partial, 25)).toBe(5);
    expect(unlockedMasteryActions(partial, 35)).toBe(6);
    expect(unlockedMasteryActions(partial, 10)).toBe(2);
    expect(unlockedMasteryActions({ ...partial, realmUnlockedMasteryActions: 0 }, 35)).toBe(4);
  });

  it("uses only entitled realm actions and corresponding mastery pool caps", () => {
    for (const template of catalog.skillTemplates.filter((skill) => skill.hasMastery)) {
      const byNs = template.totalMasteryActionsByNamespace;
      const base = (byNs.melvorD ?? 0) + (byNs.melvorF ?? 0);
      for (const [ns, total] of [
        [["melvorD", "melvorF"], base],
        [["melvorD", "melvorF", "melvorAoD"], base + (byNs.melvorAoD ?? 0)],
        [["melvorD", "melvorF", "melvorTotH"], base + (byNs.melvorTotH ?? 0)],
        [["melvorD", "melvorF", "melvorAoD", "melvorTotH"], base + (byNs.melvorAoD ?? 0) + (byNs.melvorTotH ?? 0)],
      ] as Array<[string[], number]>) {
        expect(masteryForNamespaces(template, ns)).toMatchObject({ verified: true, total, poolCap: total * 500_000 });
      }
    }
    const wc = catalog.skillTemplates.find((skill) => skill.id === "melvorD:Woodcutting")!;
    const broken = { ...wc, realmActionLevels: wc.realmActionLevels.slice(1) };
    expect(masteryForNamespaces(broken, ["melvorD", "melvorF"]).verified).toBe(false);
    for (const activeNamespaces of [
      ["melvorD", "melvorF"],
      ["melvorD", "melvorF", "melvorAoD"],
      ["melvorD", "melvorF", "melvorTotH"],
      ["melvorD", "melvorF", "melvorAoD", "melvorTotH"],
    ]) {
      const reconstructed = buildSnapshotFromSave(createSyntheticParsedSave({ activeNamespaces }), catalog);
      for (const template of catalog.skillTemplates.filter((skill) => skill.hasMastery)) {
        const skill = reconstructed.skills[template.id]!;
        expect(skill.realmMasteryUnlockLevels).toEqual(masteryForNamespaces(template, activeNamespaces).levels);
        expect(skill.realmMasteryUnlockLevels).toHaveLength(skill.realmTotalMasteryActions);
      }
    }
    const snapshot = buildSnapshotFromSave(createSyntheticParsedSave({ activeNamespaces: ["melvorD", "melvorF"] }), catalog);
    expect(snapshot.skills["melvorD:Woodcutting"]?.realmTotalMasteryActions).toBe(9);
    expect(snapshot.skills["melvorD:Woodcutting"]?.baseMasteryPoolCap).toBe(4_500_000);
    expect(unlockedMasteryActions(snapshot.skills["melvorD:Woodcutting"]!, 99)).toBe(9);
    const malformed = { ...catalog, skillTemplates: catalog.skillTemplates.map((skill) => skill === wc ? broken : skill) };
    const partial = buildSnapshotFromSave(createSyntheticParsedSave(), malformed);
    expect(partial.expansion?.unavailableBaselineEvidence).toHaveLength(1);
    const partialSkill = partial.skills["melvorD:Woodcutting"]!;
    expect(partialSkill.realmMasteryUnlockLevels).toBeUndefined();
    expect(unlockedMasteryActions(partialSkill, 99)).toBe(9);
    expect(masteryFormulaCounts(partialSkill)).toEqual({ unlockedActions: 1, trueTotalActions: 9, totalCurrentLevels: 9 });
  });

  it("reconstructs an owned Wreath without changing the baseline or completion counts", () => {
    const save = createSyntheticParsedSave({ activeNamespaces: namespaces, bankItems: { [wreath]: 1 } });
    const before = JSON.stringify(save);
    const snapshot = buildSnapshotFromSave(save, catalog);
    const alternatives = ownedExpansionAlternatives(snapshot);
    expect(alternatives).toHaveLength(1);
    const variant = alternatives[0]!.snapshot;
    expect(snapshot.expansion?.acquiredItemIds).toContain(wreath);
    expect(snapshot.expansion?.activeEquipmentIds).not.toContain(wreath);
    expect(variant.expansion?.activeEquipmentIds).toContain(wreath);
    expect(variant.skills["melvorD:Woodcutting"]!.xpModPct).toBe(snapshot.skills["melvorD:Woodcutting"]!.xpModPct + 3);
    expect(variant.skills["melvorD:Woodcutting"]!.masteryXpModPct).toBe(snapshot.skills["melvorD:Woodcutting"]!.masteryXpModPct + 3);
    expect(Object.keys(variant.items)).toEqual(Object.keys(snapshot.items));
    expect(variant.expansion?.ownedAlternatives).toBeUndefined();
    expect(JSON.stringify(save)).toBe(before);
  });

  it("does not treat entitlement, past discovery, an occupied slot or equipped gear as a free Wreath", () => {
    const cases = [
      createSyntheticParsedSave({ activeNamespaces: namespaces, itemStats: { [wreath]: { TimesFound: 1 } } }),
      createSyntheticParsedSave({ activeNamespaces: ["melvorD", "melvorF"], bankItems: { [wreath]: 1 } }),
      createSyntheticParsedSave({ activeNamespaces: namespaces, bankItems: { [wreath]: 1 }, equipment: [{ slot: "melvorD:Helmet", item: "melvorD:Bronze_Helmet" }] }),
      createSyntheticParsedSave({ activeNamespaces: namespaces, equipment: [{ slot: "melvorD:Helmet", item: wreath }] }),
    ];
    for (const save of cases) expect(ownedExpansionAlternatives(buildSnapshotFromSave(save, catalog))).toEqual([]);
    const altered = { ...catalog, allItemModifiers: { ...catalog.allItemModifiers, [wreath]: {
      ...catalog.allItemModifiers[wreath]!,
      modifiers: catalog.allItemModifiers[wreath]!.modifiers.map((m) =>
        m.modifierId === "melvorD:masteryXP" ? { ...m, realmId: "melvorItA:Abyssal" } : m),
    } } };
    expect(ownedExpansionAlternatives(buildSnapshotFromSave(createSyntheticParsedSave({
      activeNamespaces: namespaces, bankItems: { [wreath]: 1 },
    }), altered))).toEqual([]);
  });

  it("does not model a finite Candelabra stack as a permanent free bonus", () => {
    const save = createSyntheticParsedSave({
      activeNamespaces: namespaces,
      equipment: [{ slot: "melvorD:Consumable", item: "melvorAoD:Candelabra_Lit" }],
    });
    const snapshot = buildSnapshotFromSave(save, catalog);
    expect(snapshot.expansion?.activeEquipmentIds).toContain("melvorAoD:Candelabra_Lit");
    expect(snapshot.expansion?.unavailableActiveEffects).toHaveLength(1);
    expect(collectActiveModifiers(save, catalog).some((entry) => entry.source.includes("Candelabra_Lit"))).toBe(false);
    expect(ownedExpansionAlternatives(snapshot)).toEqual([]);
  });

  it("applies only awarded milestones and discovered POIs on the occupied known hex", () => {
    const poi = catalog.cartographyPois["melvorAoD:RagnarDungeonRuins"]!;
    const capture = (position: number[] | undefined, discovered: boolean, awarded: boolean, entitlement = true) => {
      const save = createSyntheticParsedSave({ activeNamespaces: entitlement ? namespaces : ["melvorD", "melvorF"], skills: { "melvorAoD:Cartography": { skillSpecific: { worldMaps: { [poi.mapId!]: { position, pois: { [poi.id]: { discovered } }, bonuses: { "melvorAoD:100": awarded, "melvorAoD:200": awarded } } } } } } });
      return collectActiveModifiers(save, catalog).map((entry) => entry.source);
    };
    expect(capture([poi.q!, poi.r!], true, true)).toContain(`poi:${poi.id}`);
    expect(capture([poi.q!, poi.r!], true, true)).toContain("cartography:melvorAoD:100");
    expect(capture([poi.q!, poi.r!], true, false)).not.toContain("cartography:melvorAoD:100");
    expect(capture(undefined, true, false)).not.toContain(`poi:${poi.id}`);
    expect(capture([poi.q! + 1, poi.r!], true, false)).not.toContain(`poi:${poi.id}`);
    expect(capture([poi.q!, poi.r!], false, false)).not.toContain(`poi:${poi.id}`);
    expect(capture([poi.q!, poi.r!], true, true, false)).not.toContain(`poi:${poi.id}`);
  });
});
