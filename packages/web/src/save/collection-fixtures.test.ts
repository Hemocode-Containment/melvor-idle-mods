import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { gunzipSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import type { CapeCatalogV2 } from "./catalog-capture.ts";
import { decodeSave } from "./decode.ts";
import { buildSnapshotFromSave } from "./game-adapter.ts";

const catalog = JSON.parse(gunzipSync(Buffer.from(readFileSync(
  resolve(process.cwd(), "packages/web/static/catalog.json.gz.b64"), "utf8",
).replace(/\s+/g, ""), "base64")).toString("utf8")) as CapeCatalogV2;

// Starting observations and limits: .agents/references/items-and-skills.md.
describe("Dragons Den collection fixture reconstruction", () => {
  it.each([
    ["one-missing-pet-missing", false, false, true],
    ["two-missing-pet-missing", false, false, false],
    ["one-missing-pet-owned", true, false, true],
    ["two-missing-pet-owned", true, false, false],
    ["one-missing-hat", false, true, true],
    ["two-missing-hat", false, true, false],
  ])("reconstructs %s", (tag, petOwned, hat, crossbowFound) => {
    const parsed = decodeSave(readFileSync(resolve(process.cwd(), "fixtures/saves", `${tag}.txt`), "utf8"));
    expect(parsed.diagnostics.exactEofMatch).toBe(true);
    const snapshot = buildSnapshotFromSave(parsed, catalog);
    expect(parsed.stats.items["melvorF:Twin_Exiles"]?.TimesFound ?? 0).toBe(0);
    expect(parsed.stats.items["melvorF:Ancient_Crossbow"]?.TimesFound ?? 0).toBe(crossbowFound ? 1 : 0);
    expect(snapshot.items["melvorF:Twin_Exiles"]).toMatchObject({ discovered: false, bankQty: 0 });
    expect(snapshot.items["melvorF:Ancient_Crossbow"]).toMatchObject({ discovered: crossbowFound, bankQty: 0 });
    expect(snapshot.items["melvorF:Elder_Chest"]?.bankQty).toBe(0);
    // Nine occupied slots out of twenty. Allow room to stow the Rapier and optional hat.
    expect(snapshot.bankFreeSlotsLowerBound).toBe(hat ? 9 : 10);
    expect(snapshot.pets["melvorF:Harley"]?.unlocked).toBe(petOwned);
    expect(snapshot.dungeons["melvorF:Dragons_Den"]).toMatchObject({ completions: 1, petId: "melvorF:Harley", fixedPetClears: false });
    const slots = parsed.combat.player.equipmentSets[parsed.combat.player.equipmentSet ?? 0]!.equipment;
    const helmet = slots.find((slot) => slot.slot === "melvorD:Helmet" && slot.equipped);
    expect(helmet?.item ?? null).toBe(hat ? "melvorF:Chapeau_Noir" : null);
  });
});
