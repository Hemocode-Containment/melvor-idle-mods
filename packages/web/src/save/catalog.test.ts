import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { gunzipSync } from "node:zlib";
import {
  BLEED_ATTACKS,
  BLEED_GEAR,
  DOT_ATTACKS,
  DOT_GEAR,
  GEAR_EFFECTS,
  MONSTER_ATTACK_EFFECTS,
  MONSTER_SPECIAL_EFFECTS,
  MONSTER_SLOWS,
  PLAYER_ATTACK_EFFECTS,
  PLAYER_STUNS_AND_SLOWS,
} from "@melvor-idle-mods/estimator-core";
import { describe, expect, it } from "vitest";

interface CatalogMonsterBase {
  id: string;
  specialAttacks?: Array<{ id?: string; stunChance?: number; stunTurns?: number }>;
}

interface CatalogSpecial {
  id?: string;
  stunChance?: number;
}

interface CatalogShape {
  format: string;
  allItemModifiers?: Record<string, unknown>;
  itemStatModifiers?: Record<string, unknown>;
  data: {
    items: Array<{ id: string }>;
    monsters: Array<{ base: CatalogMonsterBase }>;
    combatCatalog: {
      equipment: Record<string, { specialAttacks?: CatalogSpecial[] }>;
      spells?: Array<{ specialAttack?: CatalogSpecial }>;
    };
  };
}

let cached: CatalogShape | undefined;
const readCatalog = (): CatalogShape => {
  if (cached) return cached;
  const b64 = readFileSync(resolve(process.cwd(), "packages/web/static/catalog.json.gz.b64"), "utf8").replace(/\s+/g, "");
  cached = JSON.parse(gunzipSync(Buffer.from(b64, "base64")).toString("utf8")) as CatalogShape;
  return cached;
};

describe("committed static catalog", () => {
  it("is cape-catalog-v2 with base skill templates, pet modifiers, and no live *Ref handles", () => {
    const b64 = readFileSync(
      resolve(process.cwd(), "packages/web/static/catalog.json.gz.b64"),
      "utf8"
    ).replace(/\s+/g, "");
    const raw = gunzipSync(Buffer.from(b64, "base64")).toString("utf8");
    const catalog = JSON.parse(raw) as {
      format: string;
      data: { items: unknown[]; monsters: unknown[]; pets: unknown[] };
      skillTemplates: Array<{ id: string; actions: unknown[]; poolBonuses: unknown[] }>;
      petModifiers: Record<string, unknown>;
    };

    expect(catalog.format).toBe("cape-catalog-v2");
    expect(catalog.data.items.length).toBeGreaterThan(1000);
    expect(catalog.data.monsters.length).toBeGreaterThan(100);
    expect(catalog.data.pets.length).toBeGreaterThan(50);
    expect(catalog.skillTemplates.length).toBe(24);
    const woodcutting = catalog.skillTemplates.find((s) => s.id === "melvorD:Woodcutting");
    expect(woodcutting?.actions.length).toBeGreaterThan(0);
    expect(woodcutting?.poolBonuses.length).toBeGreaterThan(0);
    expect(Object.keys(catalog.petModifiers).length).toBeGreaterThan(0);
    expect(raw).not.toMatch(/(?:item|monster|dungeon|pet|obs|pillar|task)Ref"/);
  });

  it("records Frostburn as damage over time, not as a stun", () => {
    const catalog = readCatalog();
    const stuns = [
      ...catalog.data.monsters.flatMap((m) => m.base.specialAttacks ?? []),
      ...Object.values(catalog.data.combatCatalog.equipment).flatMap((e) => e.specialAttacks ?? []),
    ].filter((s) => /Frostburn|CursedFrostShards|ElementalImpactFrostburn/.test(s.id ?? "") && (s.stunChance ?? 0) > 0);
    expect(stuns).toEqual([]);
  });

  it("has a catalog entry for every attack and item named in the rate tables", () => {
    const catalog = readCatalog();
    const short = (id: string) => id.split(":").pop() ?? id;
    const attackIds = new Set(
      [
        ...catalog.data.monsters.flatMap((m) => m.base.specialAttacks ?? []),
        ...Object.values(catalog.data.combatCatalog.equipment).flatMap((e) => e.specialAttacks ?? []),
        ...(catalog.data.combatCatalog.spells ?? []).flatMap((s) => (s.specialAttack ? [s.specialAttack] : [])),
      ]
        .map((s) => short(String(s.id)))
        .concat(["Stun", "Freeze", "Sleep"])
    );
    const itemIds = new Set(
      [
        ...catalog.data.items.map((i) => i.id),
        ...Object.keys(catalog.allItemModifiers ?? {}),
        ...Object.keys(catalog.data.combatCatalog.equipment),
        ...Object.keys(catalog.itemStatModifiers ?? {}),
      ].map(short)
    );
    const missing: string[] = [];
    for (const table of [
      BLEED_ATTACKS,
      DOT_ATTACKS,
      MONSTER_ATTACK_EFFECTS,
      MONSTER_SPECIAL_EFFECTS,
      MONSTER_SLOWS,
      PLAYER_ATTACK_EFFECTS,
      PLAYER_STUNS_AND_SLOWS,
    ]) {
      for (const key of Object.keys(table)) if (!attackIds.has(short(key)) && !itemIds.has(short(key))) missing.push(key);
    }
    // The catalog holds base-game items only; expansion gear keys are kept for reference but cannot be checked.
    for (const table of [BLEED_GEAR, DOT_GEAR, GEAR_EFFECTS]) {
      for (const key of Object.keys(table)) {
        if (/^melvor[DF]:/.test(key) && !itemIds.has(short(key))) missing.push(key);
      }
    }
    expect(missing).toEqual([]);
  });
});
