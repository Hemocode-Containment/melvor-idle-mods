import {
  estimateDigSiteArtefactExpectation,
  evaluateBarrierEncounterModel,
  xpToLevel,
} from "@melvor-idle-mods/estimator-core";
import type { CapeCatalogV2 } from "./catalog-capture.ts";
import type { ParsedSaveFile } from "./decode.ts";

/** Reconstruct only the observed, banked Parrot equip, not its acquisition. */
export function ownedGhostlyParrot(
  parsed: ParsedSaveFile,
  catalog: CapeCatalogV2,
  selectedSetIndex: number,
): ParsedSaveFile | undefined {
  const id = "melvorAoD:Ghostly_Parrot";
  const item = catalog.allItemModifiers?.[id];
  const set = parsed.combat.player.equipmentSets[selectedSetIndex];
  const cape = set?.equipment.find((slot) => slot.slot === "melvorD:Cape");
  const modifier = item?.modifiers[0];
  if (!parsed.header.activeNamespaces?.includes("melvorAoD") ||
      parsed.gameMode !== "melvorD:Standard" ||
      (parsed.header.customNamespaces?.length ?? 0) > 0 ||
      (parsed.header.mods?.mods.length ?? 0) > 0 ||
      parsed.combat.combatActive || parsed.combat.fightInProgress ||
      !set || cape?.equipped ||
      item?.modifiers.length !== 1 || modifier?.modifierId !== "melvorD:offItemChance" ||
      modifier.value !== 10 || Object.keys(modifier).length !== 2 ||
      item.statModifiers.length !== 0 || (item.conditionalModifiers?.length ?? 0) !== 0 ||
      !parsed.bank.tabs.some((tab) => (tab[id] ?? 0) >= 1)) return undefined;

  let remaining = 1;
  const tabs = parsed.bank.tabs.map((tab) => {
    if (!remaining || (tab[id] ?? 0) < 1) return tab;
    remaining = 0;
    return { ...tab, [id]: tab[id]! - 1 };
  });
  const equipment = set.equipment.filter((slot) => slot.slot !== "melvorD:Cape");
  equipment.push({ slot: "melvorD:Cape", equipped: true, item: id, quantity: 1, quickEquip: [] });
  const equipmentSets = parsed.combat.player.equipmentSets.map((entry, index) =>
    index === selectedSetIndex ? { ...entry, equipment } : entry);
  return {
    ...parsed,
    bank: { ...parsed.bank, tabs },
    combat: { ...parsed.combat, player: { ...parsed.combat.player, equipmentSets } },
  };
}

/** Explain supported saved-state gates without treating unpriced detours as routes. */
export function atlasDetours(
  parsed: ParsedSaveFile,
  expansion: CapeCatalogV2["expansion"],
  discoveredPoiIds: readonly string[],
  acquired: ReadonlySet<string>,
  bankQty: ReadonlyMap<string, number>,
): string[] {
  const notes: string[] = [
    "Cartography travel, surveys and POI unlocks are not fully priced.",
    "Archaeology maps, tools, excavation and replacement are not fully priced.",
    "Unowned expansion equipment acquisition and upkeep are not fully priced, except the supported immediate Fishing cape purchase.",
    "Barrier encounter damage, safety and resupply are not fully priced.",
  ];
  const found = (id: string): boolean => (parsed.stats.items[id]?.TimesFound ?? 0) > 0;
  const archaeology = parsed.skills["melvorAoD:Archaeology"];
  const data = archaeology?.skillSpecific as {
    digsites?: Record<string, {
      maps: Array<{ charges: number }>;
      selectedMap: number;
      selectedTools: string[];
    }>;
  } | undefined;
  const market = expansion?.digsites.find((site) => site.id === "melvorAoD:AncientMarket");
  if (market?.poiId && market.level !== undefined && archaeology) {
    const site = data?.digsites?.[market.id];
    const map = site?.maps[site.selectedMap];
    const status = !discoveredPoiIds.includes(market.poiId) ? "not yet discovered"
      : xpToLevel(archaeology.xp, 130) < market.level ? `requires Archaeology ${market.level}`
      : !map || map.charges <= 0 ? "no charged map selected"
      : site!.selectedTools.length === 0 ? "charged map selected; no tools selected"
      : `charged map selected; saved tools: ${site!.selectedTools.map((tool) => tool.split(":").pop()!.replaceAll("_", " ")).join(", ")}`;
    const details: string[] = [];
    if (!discoveredPoiIds.includes(market.poiId)) {
      details.push(found("melvorAoD:Torn_Map")
        ? "Torn Chart previously found; survey and discovery remain"
        : "Torn Chart not yet found; it comes from large artefacts at Old Village");
    } else if (map && map.charges > 0) {
      details.push(`Selected map has ${map.charges} charge${map.charges === 1 ? "" : "s"}; excavation preservation affects depletion`);
      if (!site!.selectedTools.includes("melvorAoD:Trowel")) {
        details.push("Trowel not selected; the Ancient Scythe is a small artefact");
      }
    } else if (site?.maps.some((candidate) => candidate.charges > 0)) {
      details.push("another saved map has charges and must be selected");
    } else if (parsed.gameMode === "melvorD:Standard") {
      const paper = bankQty.get("melvorAoD:Paper") ?? 0;
      const paperCost = market.mapCreationCost?.items
        .filter((item) => item.itemId === "melvorAoD:Paper")
        .reduce((sum, item) => sum + item.quantity, 0) ?? 100;
      details.push(`Saved Paper: ${paper}; the observed Standard replacement consumed ${paperCost} Paper (shortfall ${Math.max(0, paperCost - paper)}), and required selection`);
    }
    const scytheDrop = estimateDigSiteArtefactExpectation(market, "small", "melvorAoD:Ancient_Scythe");
    const dropSummary = scytheDrop
      ? ` Scythe small-artefact odds: ${(scytheDrop.probabilityPerSizeRoll * 100).toFixed(4)}% (~${scytheDrop.expectedRollsPerDrop.toFixed(1)} small rolls).`
      : "";
    const reward = acquired.has("melvorAoD:Ancient_Scythe") ? "Ancient Scythe already owned" : "Ancient Scythe acquisition not timed";
    notes.push(`Ancient Market: ${status}. ${details.map((detail) => `${detail}. `).join("")}${reward}.${dropSummary} Travel, digging and map replacement are not timed.`);
  }
  const captain = expansion?.encounters.find((enemy) => enemy.id === "melvorAoD:CursedPirateCaptain");
  if (captain) {
    const jewelFound = found("melvorAoD:Misty_Jewel");
    const reward = acquired.has("melvorAoD:Ghostly_Parrot") ? "Ghostly Parrot already owned" : "Ghostly Parrot acquisition not timed";
    const jewelRoute = jewelFound ? "" : ` Jewel source: Shipwreck Cove dig site, Archaeology 110 and tiny artefacts; ${
      discoveredPoiIds.includes("melvorAoD:ShipwreckCove") ? "dig site discovered"
        : found("melvorAoD:Ancient_Wall_Chart") ? "Ancient Wall Chart previously found, dig site not yet discovered"
        : "Ancient Wall Chart not yet found, dig site not yet discovered"
    }.`;
    const barrierModel = evaluateBarrierEncounterModel(captain);
    const parrotKills = barrierModel?.expectedKillsFor("melvorAoD:Ghostly_Parrot");
    const barrierNote = barrierModel
      ? ` Barrier pool: ${barrierModel.maxBarrier} HP (${barrierModel.barrierRegenPerCycle} regen / ${barrierModel.barrierRegenEveryTurns} turns)${parrotKills ? `; Parrot ~${parrotKills.toFixed(2)} kills` : ""}.`
      : "";
    notes.push(`Shipwreck Cove: Misty Jewel ${jewelFound ? "previously found" : "not yet found"}.${jewelRoute} ${reward}.${barrierNote} Barrier safety and resupply are unverified.`);
  }
  if (expansion?.museumRewards?.length) {
    const tokenTotal = expansion.museumRewards.reduce((sum, reward) =>
      sum + (reward.items?.filter((item) => item.itemId === "melvorF:Bank_Slot_Token").reduce((s, i) => s + i.quantity, 0) ?? 0), 0);
    notes.push(`Archaeology Museum: ${expansion.museumRewards.length} milestones captured (${tokenTotal} Bank Slot Tokens across donation thresholds).`);
  }
  return notes;
}
