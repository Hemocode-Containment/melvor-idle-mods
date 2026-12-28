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
  maxHit: number;
  specialAttacks?: CatalogSpecial[];
  specialSummary?: { playerSkipRatio: number; peakRawHit: number };
}

interface CatalogSpecial {
  id?: string;
  stunChance?: number;
  stunTurns?: number;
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

  it.each([
    ["melvorD:FrozenMammoth", "melvorD:Frostburn"],
    ["melvorD:FrozenArcher", "melvorD:Frostburn"],
    ["melvorD:IceMonster", "melvorD:Frostburn"],
    ["melvorD:IceTroll", "melvorD:Frostburn"],
    ["melvorD:Ice", "melvorD:Frostburn"],
    ["melvorD:ProtectorofIce", "melvorD:Frostburn"],
    ["melvorF:Elementalist", "melvorF:ElementalImpactFrostburn"],
    ["melvorF:CursedLich", "melvorF:CursedFrostShards"],
  ])("keeps %s's %s without including Frostburn in the stun estimate", (monsterId, specialId) => {
    const monster = readCatalog().data.monsters.find(({ base }) => base.id === monsterId)?.base;
    const frostburn = monster?.specialAttacks?.find(({ id }) => id === specialId);
    expect(frostburn).toMatchObject({ stunChance: 0, stunTurns: 0 });
    if (monsterId === "melvorF:Elementalist") {
      // Its real Stun and Freeze specials each retain their 5% one-turn contribution.
      expect(monster?.specialSummary?.playerSkipRatio).toBeCloseTo(0.065, 6);
    } else {
      expect(monster?.specialSummary).toMatchObject({ playerSkipRatio: 0, peakRawHit: monster?.maxHit });
    }
  });

  it("records rate table entries under the attack or item source that can trigger them", () => {
    const catalog = readCatalog();
    const { combatCatalog, items, monsters } = catalog.data;
    const short = (id: string) => id.slice(id.lastIndexOf(":") + 1);
    const monsterAttackIds = new Set(
      monsters.flatMap(({ base }) =>
        (base.specialAttacks ?? []).flatMap(({ id }) => id ? [id, short(id)] : [])
      )
    );
    const playerAttackIds = new Set([
      ...Object.values(combatCatalog.equipment).flatMap((e) => e.specialAttacks ?? []),
      ...(combatCatalog.spells ?? []).flatMap((s) => s.specialAttack ? [s.specialAttack] : []),
    ].flatMap(({ id }) => id ? [id, short(id)] : []));
    const itemIds = new Set([
      ...items.map(({ id }) => id),
      ...Object.keys(catalog.allItemModifiers ?? {}),
      ...Object.keys(catalog.itemStatModifiers ?? {}),
    ]);
    const damageAttackIds = [...Object.keys(BLEED_ATTACKS), ...Object.keys(DOT_ATTACKS)];
    const playerDamageAttackIds = damageAttackIds.filter((id) => playerAttackIds.has(short(id)));
    const monsterDamageAttackIds = damageAttackIds.filter((id) => !playerAttackIds.has(short(id)));
    const controlIds = Object.keys(PLAYER_STUNS_AND_SLOWS);
    const playerControlIds = controlIds.filter((id) => !id.includes(":"));
    const itemControlIds = controlIds.filter((id) => id.includes(":"));
    const hasBane = monsters.some(({ base }) => base.id === "melvorF:Bane");
    const monsterAttackKeys = [
      // Only regular Bane uses Unknown Threat; the catalog currently ships Instrument of Fear.
      ...Object.keys(MONSTER_ATTACK_EFFECTS).filter((id) => id !== "UnknownThreat" || hasBane),
      ...Object.keys(MONSTER_SPECIAL_EFFECTS),
      ...Object.keys(MONSTER_SLOWS),
      ...monsterDamageAttackIds,
    ];
    const playerAttackKeys = [
      ...Object.keys(PLAYER_ATTACK_EFFECTS),
      ...playerDamageAttackIds,
      ...playerControlIds,
    ];
    const itemKeys = [
      ...Object.keys(BLEED_GEAR),
      ...Object.keys(DOT_GEAR),
      ...Object.keys(GEAR_EFFECTS),
      ...itemControlIds,
    ].filter((id) => /^melvor[DF]:/.test(id));
    expect({
      monsterAttacks: monsterAttackKeys.filter((id) => !monsterAttackIds.has(id) && !monsterAttackIds.has(short(id))),
      playerAttacks: playerAttackKeys.filter((id) => !playerAttackIds.has(id) && !playerAttackIds.has(short(id))),
      items: itemKeys.filter((id) => !itemIds.has(id)),
    }).toEqual({ monsterAttacks: [], playerAttacks: [], items: [] });
  });
});
