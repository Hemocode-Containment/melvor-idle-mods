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

interface CatalogSummoningAction {
  id: string;
  itemCosts: Array<{ itemId: string; quantity: number }>;
  alternativeCosts?: Array<{
    itemCosts: Array<{ itemId: string; quantity: number }>;
    quantityMultiplier: number;
  }>;
  nonShardOptions?: Array<{ itemId: string; quantity: number }>;
  currencyCosts?: Array<{ currencyId: string; quantity: number }>;
}

interface CatalogShape {
  format: string;
  allItemModifiers?: Record<string, unknown>;
  itemStatModifiers?: Record<string, unknown>;
  skillTemplates?: Array<{
    id: string;
    actions: CatalogSummoningAction[];
    poolBonuses: unknown[];
  }>;
  data: {
    items: Array<{ id: string; sellsForGp?: number }>;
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
      skillTemplates: Array<{
        id: string;
        actions: Array<{
          id: string;
          itemCosts: Array<{ itemId: string; quantity: number }>;
          nonShardOptions?: Array<{ itemId: string; quantity: number }>;
          currencyCosts?: Array<{ currencyId: string; quantity: number }>;
        }>;
        poolBonuses: unknown[];
      }>;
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

  it("stores neutral full-base Summoning recipe alternatives and separate fixed currencies", () => {
    const catalog = readCatalog();
    const summoning = catalog.skillTemplates?.find((s) => s.id === "melvorD:Summoning");
    expect(summoning).toBeDefined();
    const actionById = new Map<string, CatalogSummoningAction>((summoning?.actions ?? []).map((a) => [a.id, a]));
    const expectedOptionCounts: Record<string, number> = {
      "melvorF:GolbinThief": 8, "melvorF:Occultist": 1, "melvorF:Wolf": 32, "melvorF:Ent": 9,
      "melvorF:Mole": 10, "melvorF:Octopus": 19, "melvorF:Minotaur": 8, "melvorF:Centaur": 14,
      "melvorF:Witch": 14, "melvorF:Pig": 32, "melvorF:Crow": 6, "melvorF:Leprechaun": 0,
      "melvorF:Cyclops": 0, "melvorF:Yak": 8, "melvorF:Unicorn": 1, "melvorF:Dragon": 1,
      "melvorF:Monkey": 20, "melvorF:Salamander": 9, "melvorF:Bear": 8, "melvorF:Devil": 5,
    };
    expect(Object.keys(expectedOptionCounts).sort()).toEqual([...actionById.keys()].sort());
    const sellsFor = new Map(catalog.data.items.map((item) => [item.id, item.sellsForGp]));
    for (const [id, count] of Object.entries(expectedOptionCounts)) {
      const action = actionById.get(id);
      expect(action?.nonShardOptions, id).toHaveLength(count);
      for (const option of action?.nonShardOptions ?? []) {
        expect(option.quantity, option.itemId).toBe(Math.ceil(1000 / Math.max(20, sellsFor.get(option.itemId) ?? 0)));
      }
    }
    expect(actionById.get("melvorF:Monkey")?.nonShardOptions).toContainEqual({
      itemId: "melvorF:Silver_Topaz_Ring",
      quantity: 6,
    });
    expect(actionById.get("melvorF:Monkey")?.itemCosts).toHaveLength(3);
    expect(actionById.get("melvorF:Leprechaun")?.nonShardOptions).toEqual([]);
    expect(actionById.get("melvorF:Leprechaun")?.currencyCosts).toEqual([{ currencyId: "melvorD:GP", quantity: 1000 }]);
    expect(actionById.get("melvorF:Cyclops")?.currencyCosts).toEqual([{ currencyId: "melvorD:SlayerCoins", quantity: 1000 }]);
  });

  it("stores Fishing area fish IDs and access metadata for current rate evaluation", () => {
    const catalog = readCatalog() as CatalogShape & {
      fishingAreas: Array<{
        id: string;
        fishIds?: string[];
        isSecret?: boolean;
        requiredItemId?: string;
      }>;
    };
    const byId = new Map(catalog.fishingAreas.map((area) => [area.id, area]));
    expect(byId.get("melvorD:ShallowShores")?.fishIds).toEqual([
      "melvorD:Raw_Shrimp", "melvorD:Raw_Lobster", "melvorD:Raw_Crab",
    ]);
    expect(byId.get("melvorD:BarbarianFishing")?.requiredItemId).toBe("melvorD:Barbarian_Gloves");
    expect(byId.get("melvorD:SecretArea")).toMatchObject({
      isSecret: true,
      fishIds: ["melvorD:Raw_Seahorse", "melvorD:Raw_Skeleton_Fish", "melvorD:Raw_Magic_Fish"],
    });
  });

  it("stores verified base-game Arrow Shaft alternatives with their output multipliers", () => {
    const catalog = readCatalog();
    const fletching = catalog.skillTemplates?.find((s) => s.id === "melvorD:Fletching");
    const action = fletching?.actions.find((a) => a.id === "melvorF:Arrow_Shafts");
    expect(action?.alternativeCosts).toEqual([
      { itemCosts: [{ itemId: "melvorD:Normal_Logs", quantity: 1 }], quantityMultiplier: 1 },
      { itemCosts: [{ itemId: "melvorD:Oak_Logs", quantity: 1 }], quantityMultiplier: 2 },
      { itemCosts: [{ itemId: "melvorD:Willow_Logs", quantity: 1 }], quantityMultiplier: 3 },
      { itemCosts: [{ itemId: "melvorD:Teak_Logs", quantity: 1 }], quantityMultiplier: 4 },
      { itemCosts: [{ itemId: "melvorD:Maple_Logs", quantity: 1 }], quantityMultiplier: 5 },
      { itemCosts: [{ itemId: "melvorD:Mahogany_Logs", quantity: 1 }], quantityMultiplier: 6 },
      { itemCosts: [{ itemId: "melvorD:Yew_Logs", quantity: 1 }], quantityMultiplier: 7 },
      { itemCosts: [{ itemId: "melvorD:Magic_Logs", quantity: 1 }], quantityMultiplier: 8 },
      { itemCosts: [{ itemId: "melvorD:Redwood_Logs", quantity: 1 }], quantityMultiplier: 9 },
    ]);
  });
});
