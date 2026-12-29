import { describe, expect, it } from "vitest";
import type { StaticBaseCatalog } from "@melvor-idle-mods/estimator-core";
import { mapSkillAction, serializeStaticCatalog } from "./catalog-capture.ts";

describe("catalog-capture serialization", () => {
  it("strips live *Ref handles, including circular game references", () => {
    const circularItem: Record<string, unknown> = { id: "melvorD:Test" };
    circularItem.game = { item: circularItem };
    const fakeCatalog = {
      items: [{ id: "melvorD:Test", itemRef: circularItem }],
      monsters: [{ id: "melvorD:Monster", monsterRef: circularItem }],
      dungeons: [{ id: "melvorD:Dungeon", dungeonRef: circularItem }],
      pets: [{ id: "melvorD:Pet", petRef: circularItem }],
      agilityObstacles: [{ obsRef: circularItem }],
      agilityPillars: [{ pillarRef: circularItem }],
      townshipStatic: { tasks: [{ taskRef: circularItem }] },
      kept: { nested: [{ itemRef: circularItem, value: 42 }] },
    };

    const serialized = serializeStaticCatalog(fakeCatalog as unknown as StaticBaseCatalog);
    const roundTripped: unknown = JSON.parse(JSON.stringify(serialized));
    const text = JSON.stringify(roundTripped);
    expect(text).not.toContain('Ref"');
    expect(roundTripped).toEqual({
      items: [{ id: "melvorD:Test" }],
      monsters: [{ id: "melvorD:Monster" }],
      dungeons: [{ id: "melvorD:Dungeon" }],
      pets: [{ id: "melvorD:Pet" }],
      agilityObstacles: [{}],
      agilityPillars: [{}],
      townshipStatic: { tasks: [{}] },
      kept: { nested: [{ value: 42 }] },
    });
  });

  it("captures each neutral Summoning alternative through getAltRecipeCosts and leaves costs unapplied", () => {
    const action = {
      id: "melvorF:Monkey",
      namespace: "melvorF",
      name: "Monkey",
      level: 55,
      baseQuantity: 25,
      baseExperience: 26,
      product: { id: "melvorF:Monkey_Tablet" },
      itemCosts: [{ item: { id: "melvorF:Summoning_Shard_Green" }, quantity: 10 }],
      nonShardItemCosts: [{ id: "melvorF:Silver_Topaz_Ring" }, { id: "melvorD:Gold_Topaz_Ring" }],
      currencyCosts: [],
      category: { id: "melvorD:TabletsFamiliars" },
      tier: 3,
    };
    const requests: Array<[unknown, string]> = [];
    const neutralSummoning = {
      getAltRecipeCosts(recipe: unknown, item: { id: string }) {
        requests.push([recipe, item.id]);
        const qty = item.id === "melvorF:Silver_Topaz_Ring" ? 6 : 5;
        return { getItemQuantityArray: () => [{ item: { id: "melvorF:Summoning_Shard_Green" }, quantity: 10 }, { item, quantity: qty }] };
      },
    };
    const template = mapSkillAction(action, "melvorD:Summoning", neutralSummoning);
    expect(requests).toEqual([[action, "melvorF:Silver_Topaz_Ring"], [action, "melvorD:Gold_Topaz_Ring"]]);
    expect(template?.nonShardOptions).toEqual([
      { itemId: "melvorF:Silver_Topaz_Ring", quantity: 6 },
      { itemId: "melvorD:Gold_Topaz_Ring", quantity: 5 },
    ]);
    expect(template?.itemCosts).toEqual([{ itemId: "melvorF:Summoning_Shard_Green", quantity: 10 }]);
    expect(template?.currencyCosts).toEqual([]);
    expect(mapSkillAction({ ...action, nonShardItemCosts: [] }, "melvorD:Summoning", undefined)?.nonShardOptions).toEqual([]);
    expect(mapSkillAction(action, "melvorD:Summoning", {})?.nonShardOptions).toBeUndefined();
  });

  it("captures base Fletching recipe alternatives with items and multipliers together", () => {
    const action = {
      id: "melvorF:Arrow_Shafts",
      namespace: "melvorF",
      name: "Arrow Shafts",
      level: 1,
      baseQuantity: 15,
      baseExperience: 5,
      product: { id: "melvorF:Arrow_Shafts" },
      itemCosts: [],
      alternativeCosts: [
        { itemCosts: [{ item: { id: "melvorD:Normal_Logs" }, quantity: 1 }], quantityMultiplier: 1 },
        { itemCosts: [{ item: { id: "melvorD:Redwood_Logs" }, quantity: 1 }], quantityMultiplier: 9 },
        { itemCosts: [{ item: { id: "melvorTotH:Spruce_Logs" }, quantity: 1 }], quantityMultiplier: 10 },
      ],
      potions: [],
      currencyDrops: [],
    };
    const template = mapSkillAction(action, "melvorD:Fletching", undefined);
    expect(template?.baseQuantity).toBe(15);
    expect(template?.itemCosts).toEqual([]);
    expect(template?.alternativeCosts).toEqual([
      { itemCosts: [{ itemId: "melvorD:Normal_Logs", quantity: 1 }], quantityMultiplier: 1 },
      { itemCosts: [{ itemId: "melvorD:Redwood_Logs", quantity: 1 }], quantityMultiplier: 9 },
    ]);
    expect(mapSkillAction({ ...action, alternativeCosts: [{ itemCosts: [] }] }, "melvorD:Fletching", undefined)?.alternativeCosts)
      .toBeUndefined();
  });
});
