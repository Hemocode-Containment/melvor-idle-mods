import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { gunzipSync } from "node:zlib";
import { describe, expect, it } from "vitest";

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
});
