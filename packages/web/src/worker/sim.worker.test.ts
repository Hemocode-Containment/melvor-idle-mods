import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { gunzipSync } from "node:zlib";
import { describe, expect, it, vi } from "vitest";
import type { EstimatorConfig } from "@melvor-idle-mods/estimator-core";
import type { CapeCatalogV2 } from "../save/catalog-capture.ts";
import { readCheckpoint } from "../save/checkpoints/read.ts";
import type { SkillRoutesMessage, WorkerRequest, WorkerResponse } from "./protocol.ts";
import { createEstimateWorker } from "./sim.worker.ts";

const catalog = JSON.parse(
  gunzipSync(
    Buffer.from(
      readFileSync(resolve(process.cwd(), "packages/web/static/catalog.json.gz.b64"), "utf8").replace(/\s+/g, ""),
      "base64"
    )
  ).toString("utf8")
) as CapeCatalogV2;
const CATALOG_URL = "catalog.json";
const WOODCUTTING = "melvorD:Woodcutting";
const FISHING = "melvorD:Fishing";

/** One worker with a fake catalog fetch, recording every message it emits. */
function harness(
  searchBudgetMs: number,
  {
    fetchImpl = async () => ({ ok: true, json: async () => catalog }) as Response,
    onMessage,
  }: { fetchImpl?: typeof fetch; onMessage?: (msg: WorkerResponse) => void } = {}
) {
  const messages: WorkerResponse[] = [];
  const worker = createEstimateWorker(fetchImpl);
  const send = (req: WorkerRequest) =>
    worker.handle(req, (msg) => {
      messages.push(msg);
      onMessage?.(msg);
    });
  const config: EstimatorConfig = {
    enabled: true,
    allowManualBossClears: true,
    dailyUptimeHours: 24,
    defaultHintMetric: "netTimeSaved",
    roadmapOrder: "netTimeSaved",
    simulationFidelity: "fast",
    searchBudgetMs,
  };
  const run = (id: number, catalogUrl = CATALOG_URL) =>
    send({ type: "run", id, rawSave: readCheckpoint("fresh"), config, catalogUrl });
  const skillRoutes = () => messages.filter((msg): msg is SkillRoutesMessage => msg.type === "skillRoutes");
  return { messages, send, run, skillRoutes };
}

describe("estimate worker", () => {
  it.each(["loads", "fails"] as const)("ignores a superseded run when its catalog %s", async (outcome) => {
    const delayedUrl = `delayed-${outcome}.json`;
    let releaseCatalog!: () => void;
    const pendingCatalog = new Promise<void>((resolve) => { releaseCatalog = resolve; });
    const { messages, run, send } = harness(0, {
      fetchImpl: async (url) => {
        if (url === delayedUrl) {
          await pendingCatalog;
          if (outcome === "fails") throw new Error("Catalog unavailable");
        }
        return { ok: true, json: async () => catalog } as Response;
      },
    });

    const superseded = run(1, delayedUrl);
    await run(2);
    expect(messages.at(-1)).toMatchObject({ type: "complete", id: 2 });
    const messageCount = messages.length;
    releaseCatalog();
    await superseded;
    expect(messages).toHaveLength(messageCount);

    await send({ type: "skillRoutes", id: 2, skillId: WOODCUTTING });
    expect(messages.at(-1)).toMatchObject({ type: "skillRoutes", id: 2, status: "paused" });
  });

  it("stops a superseded run at the next batch yield", async () => {
    let beginFirstBatch!: () => void;
    const firstBatch = new Promise<void>((resolve) => { beginFirstBatch = resolve; });
    const { messages, run } = harness(0, {
      onMessage: (msg) => {
        if (msg.type === "stage" && msg.id === 1 && msg.batch === 1) beginFirstBatch();
      },
    });

    const superseded = run(1);
    await firstBatch;
    const messageCount = messages.length;
    await Promise.all([run(2), superseded]);
    expect(messages.slice(messageCount).every((msg) => msg.id === 2)).toBe(true);
    expect(messages.at(-1)).toMatchObject({ type: "complete", id: 2 });
  });

  it("reports an error when routes are requested without a completed estimate", async () => {
    const { messages, send } = harness(0);
    await send({ type: "skillRoutes", id: 1, skillId: WOODCUTTING });
    await send({ type: "resumeSkillRoutes", id: 1 });
    await send({ type: "pauseSkillRoutes", id: 1 });
    expect(messages).toEqual([{ type: "error", id: 1, message: "Load a save before searching routes." }]);
  });

  it("keeps a paused deep search across presses, discards it for another skill and reports unknown skills", async () => {
    // A zero budget ends every press after one chunk, so each press below pauses deterministically.
    const { messages, send, run, skillRoutes } = harness(0);
    await run(7);
    expect(messages.at(-1)).toMatchObject({ type: "complete", id: 7 });

    await send({ type: "skillRoutes", id: 7, skillId: "melvorD:NoSuchSkill" });
    expect(messages.at(-1)).toEqual({ type: "error", id: 7, message: "That skill is not in this save." });

    await send({ type: "skillRoutes", id: 7, skillId: WOODCUTTING });
    expect(messages).toContainEqual({
      type: "stage",
      id: 7,
      message: "Searching routes for Woodcutting (slice 1)…",
    });
    expect(skillRoutes()).toEqual([
      {
        type: "skillRoutes",
        id: 7,
        status: "paused",
        slice: 1,
        skill: expect.objectContaining({ skillId: WOODCUTTING, deepSearch: "paused" }),
      },
    ]);
    expect(skillRoutes()[0]).not.toHaveProperty("pausedBy");

    await send({ type: "skillRoutes", id: 7, skillId: WOODCUTTING });
    expect(skillRoutes().at(-1)).toMatchObject({
      status: "paused",
      slice: 2,
      skill: expect.objectContaining({ skillId: WOODCUTTING, deepSearch: "paused" }),
    });

    await send({ type: "skillRoutes", id: 7, skillId: FISHING });
    expect(skillRoutes().at(-1)).toMatchObject({ status: "paused", slice: 1, skill: { skillId: FISHING } });
    await send({ type: "resumeSkillRoutes", id: 7 });
    expect(skillRoutes().at(-1)).toMatchObject({ status: "paused", slice: 2, skill: { skillId: FISHING } });

    // A new Estimate drops the paused search along with the completed run.
    await run(8);
    expect(messages.at(-1)).toMatchObject({ type: "complete", id: 8 });
    await send({ type: "resumeSkillRoutes", id: 8 });
    expect(skillRoutes()).toHaveLength(4);
  });

  it("keeps one running search and ignores stale pause and resume requests", async () => {
    const searchBudgetMs = 1_000;
    const { messages, send, run, skillRoutes } = harness(searchBudgetMs);
    await run(2);

    vi.useFakeTimers({ toFake: ["setTimeout"] });
    let now = 0;
    const clock = vi.spyOn(performance, "now").mockImplementation(() => (now += 12));
    try {
      const pressing = send({ type: "skillRoutes", id: 2, skillId: WOODCUTTING });
      const duplicate = send({ type: "skillRoutes", id: 2, skillId: FISHING });
      await send({ type: "pauseSkillRoutes", id: 1 });
      await vi.advanceTimersToNextTimerAsync();
      expect(skillRoutes()).toHaveLength(0);

      await send({ type: "pauseSkillRoutes", id: 2 });
      await vi.advanceTimersToNextTimerAsync();
      expect(skillRoutes()).toHaveLength(1);
      expect(skillRoutes()[0]).toMatchObject({
        id: 2,
        status: "paused",
        pausedBy: "cancel",
        slice: 1,
        skill: { skillId: WOODCUTTING },
      });
      expect(now).toBeLessThan(searchBudgetMs);
      await Promise.all([pressing, duplicate]);

      await send({ type: "resumeSkillRoutes", id: 1 });
      expect(skillRoutes()).toHaveLength(1);

      const resuming = send({ type: "resumeSkillRoutes", id: 2 });
      // Cancellation before this slice's first batch must not advance the work clock.
      const beforeBatch = now;
      await send({ type: "pauseSkillRoutes", id: 2 });
      await vi.advanceTimersToNextTimerAsync();
      await resuming;
      expect(skillRoutes()).toHaveLength(2);
      expect(skillRoutes()[1]).toMatchObject({
        id: 2,
        status: "paused",
        pausedBy: "cancel",
        slice: 2,
        skill: expect.objectContaining({ skillId: WOODCUTTING, deepSearch: "paused" }),
      });
      expect(now).toBe(beforeBatch);
      expect(messages.filter((msg) => msg.type === "stage" && msg.message.startsWith("Searching routes"))).toEqual([
        { type: "stage", id: 2, message: "Searching routes for Woodcutting (slice 1)…" },
        { type: "stage", id: 2, message: "Searching routes for Woodcutting (slice 2)…" },
      ]);
      expect(messages.filter((msg) => msg.type === "error")).toEqual([]);
    } finally {
      clock.mockRestore();
      vi.useRealTimers();
    }
  });
});
