import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { gunzipSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { buildCompletionEstimatePlan } from "@melvor-idle-mods/estimator-core";
import { computeBankSlotAdvice } from "../advice/bank-slot.ts";
import type { CapeCatalogV2 } from "./catalog-capture.ts";
import { decodeSave } from "./decode.ts";
import { buildSnapshotFromSave } from "./game-adapter.ts";

// Requires an untracked local example_save.txt at the repo root; run via `npm run test:integration`.
const EXAMPLE_SAVE_PATH = resolve(process.cwd(), "example_save.txt");
const CATALOG_PATH = resolve(process.cwd(), "packages/web/static/catalog.json.gz.b64");
const catalogRaw = gunzipSync(
  Buffer.from(readFileSync(CATALOG_PATH, "utf8").replace(/\s+/g, ""), "base64")
).toString("utf8");
const catalog = JSON.parse(catalogRaw) as CapeCatalogV2;

describe("example_save.txt integration", () => {
  it("decodes the local example save string into a parsed save", () => {
    const raw = readFileSync(EXAMPLE_SAVE_PATH, "utf8");
    const parsed = decodeSave(raw);

    expect(parsed.header.saveVersion).toBe(131);
    expect(parsed.characterName.length).toBeGreaterThan(0);
    expect(Object.keys(parsed.skills).length).toBeGreaterThan(0);
    expect(Object.keys(parsed.bank.tabs[0] ?? {}).length).toBeGreaterThanOrEqual(0);
    expect(parsed.gameMode.length).toBeGreaterThan(0);
  });

  it("feeds the planner end-to-end with populated breakaway detail fields and bank-slot advice", () => {
    const parsed = decodeSave(readFileSync(EXAMPLE_SAVE_PATH, "utf8"));
    const snapshot = buildSnapshotFromSave(parsed, catalog);
    const plan = buildCompletionEstimatePlan(snapshot, {
      enabled: true,
      allowManualBossClears: true,
      dailyUptimeHours: 24,
      defaultHintMetric: "netTimeSaved",
      roadmapOrder: "netTimeSaved",
      simulationFidelity: "fast",
    });

    expect(plan.progressPercent).toBeGreaterThan(0);
    expect(plan.totalExpectedHours).toBeGreaterThan(0);
    expect(plan.skillMasteryPlans.length).toBeGreaterThan(0);
    expect(plan.combatXpDetail?.xpSegments).toBeInstanceOf(Array);
    expect(plan.grindCreditDetail?.grindCredit).toBeDefined();
    expect(plan.petRows?.length).toBeGreaterThan(0);
    expect(plan.itemDemandRows?.length).toBeGreaterThan(0);
    expect(plan.monsterRows?.length).toBeGreaterThan(0);

    const bankSlot = computeBankSlotAdvice(parsed, {
      activeGpPerHour: plan.economySummary?.activeGpPerHour,
      passiveGpPerHour: plan.economySummary?.passiveGpPerHour,
    });
    expect(bankSlot.recommended.id).toBeTruthy();
    expect(bankSlot.completedSources.length + bankSlot.tokenSources.length).toBeGreaterThan(0);
  });
});
