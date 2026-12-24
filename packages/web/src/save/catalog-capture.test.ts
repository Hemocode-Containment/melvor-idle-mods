import { describe, expect, it } from "vitest";
import type { StaticBaseCatalog } from "@melvor-idle-mods/estimator-core";
import { serializeStaticCatalog } from "./catalog-capture.ts";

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
});
