import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { gunzipSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { ownedExpansionAlternatives } from "@melvor-idle-mods/estimator-core";
import { miningActionBatch } from "../../../estimator-core/src/current-skill-methods.ts";
import type { CapeCatalogV2 } from "./catalog-capture.ts";
import { decodeSave, type ParsedSaveFile } from "./decode.ts";
import { buildSnapshotFromSave } from "./game-adapter.ts";
import { ownedGhostlyParrot } from "./expansion-detours.ts";

const catalog = JSON.parse(gunzipSync(Buffer.from(readFileSync(
  resolve(process.cwd(), "packages/web/static/catalog.json.gz.b64"), "utf8",
).replace(/\s+/g, ""), "base64")).toString("utf8")) as CapeCatalogV2;
const withDescriptors: CapeCatalogV2 = {
  ...catalog,
  expansion: {
    format: "cape-expansion-v1", actions: [],
    digsites: [{ id: "melvorAoD:AncientMarket", poiId: "melvorAoD:AncientMarket", level: 6, artefacts: {}, pricingComplete: false }],
    encounters: [{ id: "melvorAoD:CursedPirateCaptain", pricingComplete: false }],
  },
};
function fixture(tag: string) {
  const parsed = decodeSave(readFileSync(resolve(process.cwd(), `fixtures/saves/${tag}.txt`), "utf8"));
  expect(parsed.diagnostics.exactEofMatch).toBe(true);
  return parsed;
}
function notes(tag: string, data = withDescriptors) {
  return buildSnapshotFromSave(fixture(tag), data).expansion!.unavailableDetours.join("\n");
}

describe("owned Ghostly Parrot transition", () => {
  it("moves only the banked cape and applies the evidenced token and gem rates", () => {
    const save = fixture("cove-parrot");
    const original = JSON.stringify(save);
    const baseline = buildSnapshotFromSave(save, catalog);
    const option = ownedExpansionAlternatives(baseline).find((entry) => entry.id === "owned-ghostly-parrot")!;
    expect(option).toBeDefined();
    const equipped = option.snapshot;
    expect(equipped.gp).toBe(baseline.gp);
    expect(equipped.currentProgress).toEqual(baseline.currentProgress);
    expect(equipped.expansion!.unavailableBaselineEvidence).toContain(
      "Ghostly Parrot: nest, Firemaking and rare-drop modifiers are not verified for the remaining work.",
    );
    expect(baseline.expansion!.unavailableBaselineEvidence).not.toContain(
      "Ghostly Parrot: nest, Firemaking and rare-drop modifiers are not verified for the remaining work.",
    );
    expect(equipped.expansion!.activeCapeItemId).toBe("melvorAoD:Ghostly_Parrot");
    expect(ownedGhostlyParrot(save, catalog, 0)!.bank.tabs.reduce(
      (sum, tab) => sum + (tab["melvorAoD:Ghostly_Parrot"] ?? 0), 0,
    )).toBe(0);
    expect(equipped.globalModifiers.offItemChancePct).toBe(10);
    const mining = baseline.skills["melvorD:Mining"]!;
    const boostedMining = equipped.skills["melvorD:Mining"]!;
    expect(boostedMining.masteryTokenChancePct).toBeCloseTo(mining.masteryTokenChancePct * 1.1);
    const action = mining.masteryActions.find((entry) => entry.id === "melvorD:Copper_Ore")!;
    const boostedAction = boostedMining.masteryActions.find((entry) => entry.id === action.id)!;
    const before = miningActionBatch(baseline, mining, action)!;
    const after = miningActionBatch(equipped, boostedMining, boostedAction)!;
    expect(after.outputs["melvorD:Topaz"]).toBeCloseTo(before.outputs["melvorD:Topaz"]! * 1.1);
    expect(after.outputs["melvorD:Copper_Ore"]).toBe(before.outputs["melvorD:Copper_Ore"]);
    expect(equipped.monsters).toEqual(baseline.monsters);
    expect(JSON.stringify(save)).toBe(original);
  });

  it("moves exactly one copy when more than one is banked", () => {
    const save = fixture("cove-parrot");
    for (const tab of save.bank.tabs) {
      if ((tab["melvorAoD:Ghostly_Parrot"] ?? 0) > 0) tab["melvorAoD:Ghostly_Parrot"] = 2;
    }
    const option = ownedExpansionAlternatives(buildSnapshotFromSave(save, catalog))
      .find((entry) => entry.id === "owned-ghostly-parrot")!;
    expect(ownedGhostlyParrot(save, catalog, 0)!.bank.tabs.reduce(
      (sum, tab) => sum + (tab["melvorAoD:Ghostly_Parrot"] ?? 0), 0,
    )).toBe(1);
    expect(option.snapshot.globalModifiers.offItemChancePct).toBe(10);
  });

  it("does not equip unowned gear or displace an occupied Cape", () => {
    const unowned = buildSnapshotFromSave(fixture("cove-found"), catalog);
    expect(ownedExpansionAlternatives(unowned).some((entry) => entry.id === "owned-ghostly-parrot")).toBe(false);
    const save = fixture("cove-parrot");
    const cape = save.combat.player.equipmentSets[0]!.equipment.find((entry) => entry.slot === "melvorD:Cape")!;
    cape.equipped = true;
    cape.item = "melvorD:Fishing_Skillcape";
    expect(ownedExpansionAlternatives(buildSnapshotFromSave(save, catalog))
      .some((entry) => entry.id === "owned-ghostly-parrot")).toBe(false);
  });

  it("withholds the transition for missing entitlement, combat, and changed modifiers", () => {
    const ids = (save: ParsedSaveFile, data = catalog) =>
      ownedExpansionAlternatives(buildSnapshotFromSave(save, data)).map((entry) => entry.id);
    const noEntitlement = fixture("cove-parrot");
    noEntitlement.header.activeNamespaces = ["melvorD", "melvorF"];
    expect(ids(noEntitlement)).not.toContain("owned-ghostly-parrot");
    const combat = fixture("cove-parrot");
    combat.combat.combatActive = true;
    expect(ids(combat)).not.toContain("owned-ghostly-parrot");
    const modified = structuredClone(catalog);
    modified.allItemModifiers["melvorAoD:Ghostly_Parrot"]!.modifiers[0]!.value = 11;
    expect(ids(fixture("cove-parrot"), modified)).not.toContain("owned-ghostly-parrot");
  });
});

describe("expansion detour fixture explanations", () => {
  it.each([
    ["market-no-chart", "not yet discovered"],
    ["market-chart", "not yet discovered"],
    ["market-low-level", "requires Archaeology 6"],
    ["market-ready", "charged map selected"],
    ["market-scythe", "Ancient Scythe already owned"],
  ])("reports the saved Market state for %s", (tag, expected) => {
    expect(notes(tag)).toContain(expected);
    expect(notes(tag)).toContain("Travel, digging and map replacement are not timed");
  });
  it.each([
    ["cove-locked", "Misty Jewel not yet found"],
    ["cove-found", "Misty Jewel previously found"],
    ["cove-gem", "Misty Jewel previously found"],
    ["cove-parrot", "Ghostly Parrot already owned"],
  ])("reports the saved Cove state for %s", (tag, expected) => {
    expect(notes(tag)).toContain(expected);
    expect(notes(tag)).toContain("Barrier safety and resupply are unverified");
  });
  it("retains generic exclusions and the separate Post-99 caveat without descriptors", () => {
    const result = notes("market-ready", { ...catalog, expansion: undefined });
    expect(result).toContain("Cartography travel, surveys and POI unlocks are not fully priced");
    expect(result).toContain("Barrier encounter damage, safety and resupply are not fully priced");
    expect(result).toContain("Post-99 expansion unlock acquisition and upkeep are not priced");
    expect(result).not.toContain("Ancient Market:");
  });
  it("uses the saved selected map and tools, not discovery alone", () => {
    const save = fixture("market-ready");
    const data = save.skills["melvorAoD:Archaeology"]!.skillSpecific as {
      digsites: Record<string, { maps: Array<{ charges: number }>; selectedMap: number; selectedTools: string[] }>;
    };
    const site = data.digsites["melvorAoD:AncientMarket"]!;
    expect(site.maps[site.selectedMap]!.charges).toBeGreaterThan(0);
    expect(site.selectedTools).toContain("melvorAoD:Trowel");
    site.maps[site.selectedMap]!.charges = 0;
    expect(buildSnapshotFromSave(save, withDescriptors).expansion!.unavailableDetours.join("\\n")).toContain("no charged map selected");
    site.maps[site.selectedMap]!.charges = 1;
    site.selectedTools = [];
    expect(buildSnapshotFromSave(save, withDescriptors).expansion!.unavailableDetours.join("\\n")).toContain("no tools selected");
  });
  it("recognizes a historical Jewel find without a banked Jewel", () => {
    const save = fixture("cove-found");
    expect(save.stats.items["melvorAoD:Misty_Jewel"]?.TimesFound).toBe(1);
    expect(save.bank.tabs.reduce((sum, tab) => sum + (tab["melvorAoD:Misty_Jewel"] ?? 0), 0)).toBe(0);
    expect(buildSnapshotFromSave(save, withDescriptors).expansion!.unavailableDetours.join("\\n")).toContain("Misty Jewel previously found");
  });
  it("distinguishes a found chart from a discovered Market without assuming a banked copy", () => {
    const save = fixture("market-no-chart");
    save.stats.items["melvorAoD:Torn_Map"] = { ...save.stats.items["melvorAoD:Torn_Map"], TimesFound: 1 };
    const result = buildSnapshotFromSave(save, catalog).expansion!.unavailableDetours.join("\n");
    expect(result).toContain("not yet discovered");
    expect(result).toContain("Torn Chart previously found; survey and discovery remain");
    expect(result).not.toContain("Torn Chart not yet found");
  });

  it("shows the selected charges and Scythe tool separately", () => {
    const save = fixture("market-ready");
    const data = save.skills["melvorAoD:Archaeology"]!.skillSpecific as {
      digsites: Record<string, { maps: Array<{ charges: number }>; selectedMap: number; selectedTools: string[] }>;
    };
    const site = data.digsites["melvorAoD:AncientMarket"]!;
    site.selectedTools = ["melvorAoD:Sieve"];
    const result = buildSnapshotFromSave(save, catalog).expansion!.unavailableDetours.join("\n");
    expect(result).toContain("Selected map has 1 charge");
    expect(result).toContain("Trowel not selected; the Ancient Scythe is a small artefact");
    expect(result).toContain("Ancient Scythe acquisition not timed");
  });

  it.each([[0, 100], [99, 1], [100, 0], [101, 0]])(
    "reports the observed map replacement Paper shortfall for %i banked Paper",
    (paper, shortfall) => {
      const save = fixture("market-ready");
      const data = save.skills["melvorAoD:Archaeology"]!.skillSpecific as {
        digsites: Record<string, { maps: Array<{ charges: number }>; selectedMap: number }>;
      };
      const site = data.digsites["melvorAoD:AncientMarket"]!;
      site.maps[site.selectedMap]!.charges = 0;
      for (const tab of save.bank.tabs) delete tab["melvorAoD:Paper"];
      save.bank.tabs[0]!["melvorAoD:Paper"] = paper;
      const result = buildSnapshotFromSave(save, catalog).expansion!.unavailableDetours.join("\n");
      expect(result).toContain(`Saved Paper: ${paper}; the observed Standard replacement consumed 100 Paper (shortfall ${shortfall})`);
      expect(result).toContain("Travel, digging and map replacement are not timed");
    },
  );

  it("does not price a new map when a charged spare is saved", () => {
    const save = fixture("market-ready");
    const data = save.skills["melvorAoD:Archaeology"]!.skillSpecific as {
      digsites: Record<string, { maps: Array<{ charges: number }>; selectedMap: number }>;
    };
    const site = data.digsites["melvorAoD:AncientMarket"]!;
    site.maps.push({ ...site.maps[site.selectedMap]!, charges: 7 });
    site.maps[site.selectedMap]!.charges = 0;
    const result = buildSnapshotFromSave(save, catalog).expansion!.unavailableDetours.join("\n");
    expect(result).toContain("no charged map selected");
    expect(result).toContain("another saved map has charges and must be selected");
    expect(result).not.toContain("observed Standard replacement");
  });

  it("explains the Jewel source only when the historical combat gate is unmet", () => {
    const locked = fixture("cove-locked");
    const result = buildSnapshotFromSave(locked, catalog).expansion!.unavailableDetours.join("\n");
    expect(result).toContain("Misty Jewel not yet found");
    expect(result).toContain("Shipwreck Cove dig site, Archaeology 110 and tiny artefacts");
    expect(result).toContain("Ancient Wall Chart not yet found");
    locked.stats.items["melvorAoD:Ancient_Wall_Chart"] = { ...locked.stats.items["melvorAoD:Ancient_Wall_Chart"], TimesFound: 1 };
    expect(buildSnapshotFromSave(locked, catalog).expansion!.unavailableDetours.join("\n"))
      .toContain("Ancient Wall Chart previously found, dig site not yet discovered");
    const unlocked = buildSnapshotFromSave(fixture("cove-found"), catalog).expansion!.unavailableDetours.join("\n");
    expect(unlocked).toContain("Misty Jewel previously found");
    expect(unlocked).not.toContain("Jewel source:");
  });

  it("does not apply the observed Standard replacement cost in another game mode", () => {
    const save = fixture("market-ready");
    save.gameMode = "melvorF:Hardcore";
    const data = save.skills["melvorAoD:Archaeology"]!.skillSpecific as {
      digsites: Record<string, { maps: Array<{ charges: number }>; selectedMap: number }>;
    };
    const site = data.digsites["melvorAoD:AncientMarket"]!;
    site.maps[site.selectedMap]!.charges = 0;
    const result = buildSnapshotFromSave(save, catalog).expansion!.unavailableDetours.join("\n");
    expect(result).toContain("no charged map selected");
    expect(result).not.toContain("observed Standard replacement");
    expect(result).toContain("map replacement are not timed");
  });

  it("does not add baseline evidence exclusions for detours", () => {
    const save = fixture("market-ready");
    const baseline = buildSnapshotFromSave(save, { ...catalog, expansion: undefined });
    const described = buildSnapshotFromSave(save, withDescriptors);
    expect(described.expansion!.unavailableBaselineEvidence).toEqual(baseline.expansion!.unavailableBaselineEvidence);
  });
});
