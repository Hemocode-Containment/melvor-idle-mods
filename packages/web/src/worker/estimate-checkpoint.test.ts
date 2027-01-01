import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import type { EstimatorConfig, OverviewResult } from "@melvor-idle-mods/estimator-core";
import { readCheckpoint } from "../save/checkpoints/read.ts";
import { CHECKPOINT_NAMES } from "../save/checkpoints/recipes.ts";
import { decodeAnalysisResult, type WorkerRequest, type WorkerResponse } from "./protocol.ts";
import { createEstimateWorker } from "./sim.worker.ts";

const rawSave = readCheckpoint("fresh");
const catalog = gunzipSync(Buffer.from(
  readFileSync(new URL("../../static/catalog.json.gz.b64", import.meta.url), "utf8"), "base64",
)).toString("utf8");
const config: EstimatorConfig = {
  enabled: true,
  allowManualBossClears: true,
  dailyUptimeHours: 24,
  defaultHintMetric: "netTimeSaved",
  roadmapOrder: "netTimeSaved",
  simulationFidelity: "fast",
};

function harness(fetchCatalog: typeof fetch = async () => new Response(catalog)) {
  const worker = createEstimateWorker((url, init) => url === "offline"
    ? Promise.resolve(new Response(null, { status: 503 }))
    : fetchCatalog(url, init));
  const messages: WorkerResponse[] = [];
  let listener: ((message: WorkerResponse) => void) | undefined;
  const send = (request: WorkerRequest) => worker.handle(request, (message) => {
    messages.push(message);
    listener?.(message);
  });
  const run = (id: number, catalogUrl = "fresh") => send({ type: "run", id, rawSave, config, catalogUrl });

  // Subscribe between real worker slices, without advancing a clock or polling for a fixed delay.
  function until(matches: (message: WorkerResponse) => boolean): Promise<void> {
    return new Promise((resolve, reject) => {
      listener = (message) => {
        if (matches(message)) resolve();
        else if (message.type === "error") reject(new Error(message.message));
        else if (message.type === "complete") reject(new Error("Overview ended before the requested checkpoint"));
        else return;
        listener = undefined;
      };
    });
  }

  // A failed replacement import cancels the old generation without starting another background search.
  async function stop(background: Promise<void>) {
    await Promise.all([run(2, "offline"), background]);
  }
  return { messages, run, send, until, stop };
}

function stock(result: OverviewResult, skillId: string) {
  return result.skills.find((row) => row.skillId === skillId)?.targets;
}

describe("estimate worker with the tracked fresh save", () => {
  it("publishes the baseline first and preserves focused stock checkpoints across pause, resume and reanalysis", async () => {
    const h = harness();
    const background = h.run(1);
    const goal = { kind: "skill", skillId: "melvorD:Woodcutting" } as const;
    try {
      await h.until((m) => m.type === "baseline");
      const baseline = h.messages.find((m) => m.type === "baseline");
      expect(baseline).toMatchObject({ snapshot: { characterName: CHECKPOINT_NAMES.fresh }, plan: { isComplete: false } });
      expect(h.messages.some((m) => m.type === "overview")).toBe(false);
      expect(stock(baseline!, goal.skillId)).toEqual([]);

      const active = h.send({ type: "analyze", id: 1, op: 1, goal });
      await h.send({ type: "analyze", id: 1, op: 2, goal });
      expect(h.messages.at(-1)).toMatchObject({ type: "error", op: 2, message: expect.stringContaining("already running") });
      await h.until((m) => m.type === "analysis" && m.op === 1 && m.result?.kind === "skill");
      const first = h.messages.at(-1);
      if (first?.type !== "analysis" || first.result?.kind !== "skill") throw new Error("Missing skill preview");
      expect(first.status).toBe("running");
      const indexed = h.messages.findIndex((m) => m.type === "overview" && m.result.phases.methods === "complete");
      expect(h.messages.indexOf(baseline!)).toBeLessThan(indexed);
      expect(indexed).toBeGreaterThan(h.messages.findIndex((m) => m.type === "analysis" && m.op === 1));
      expect(indexed).toBeLessThan(h.messages.indexOf(first));
      expect(h.messages.some((m) => m.type === "complete")).toBe(false);

      await h.send({ type: "pause", id: 1, op: 1 });
      await active;
      const paused = h.messages.at(-1);
      expect(paused).toMatchObject({ type: "analysis", status: "paused", pausedBy: "cancel", result: first.result });
      await h.send({ type: "resume", id: 1, op: 1 });
      await h.send({ type: "resume", id: 0, op: 3 });
      expect(h.messages.at(-1)).toBe(paused);

      await h.until((m) => m.type === "overview" && !!stock(m.result, goal.skillId)?.length);
      const partial = h.messages.at(-1);
      if (partial?.type !== "overview") throw new Error("Missing stock checkpoint");
      const previews = first.result.targets.map((target) => target.stock);
      expect(stock(partial.result, goal.skillId)).toEqual(previews);
      expect(previews.some((target) => target.currentStock?.steps.length)).toBe(true);
      const resumeAt = h.messages.length;
      await h.send({ type: "resume", id: 1, op: 3 });
      expect(h.messages[resumeAt]).toMatchObject({ type: "analysis", op: 3, status: "running", result: first.result });
      const resumed = h.messages.at(-1);
      if (resumed?.type !== "analysis" || resumed.result?.kind !== "skill") throw new Error("Missing resumed skill");
      expect(resumed.status).toBe("complete");
      expect(resumed.result.targets).toEqual(expect.arrayContaining(first.result.targets));
      const settled = resumed.result.targets.map((target) => target.stock);
      expect(settled.some((target) => !previews.some((prior) => prior.level === target.level))).toBe(true);
      await h.until((m) => m.type === "overview" && stock(m.result, goal.skillId)?.length === settled.length);
      const updated = h.messages.at(-1);
      if (updated?.type !== "overview") throw new Error("Missing updated stock checkpoint");
      expect(updated.revision).toBeGreaterThan(partial.revision!);
      expect(stock(updated.result, goal.skillId)).toEqual(settled);
      expect(stock(partial.result, goal.skillId)).toEqual(previews);

      await h.send({ type: "analyze", id: 1, op: 4, goal });
      expect(h.messages.at(-1)).toMatchObject({ type: "analysis", op: 4, status: "complete", result: resumed.result });
      await h.send({ type: "resume", id: 1, op: 5 });
      expect(h.messages.at(-1)).toMatchObject({ type: "error", op: 5, message: expect.stringContaining("no paused") });
    } finally {
      await h.stop(background);
    }
  });

  it("waits for GP, exhausts a real deficient stretch and rejects an unconfirmed supply method", async () => {
    const h = harness();
    const background = h.run(1);
    const skillId = "melvorD:Firemaking";
    try {
      await h.until((m) => m.type === "baseline");
      const active = h.send({ type: "analyze", id: 1, op: 1, goal: { kind: "skill", skillId } });
      await h.until((m) => m.type === "analysis" && m.result?.kind === "skill" &&
        m.result.targets.some((target) => target.stretches.some((stretch) => stretch.missing.length > 0)));
      await h.send({ type: "pause", id: 1, op: 1 });
      await active;
      const paused = h.messages.at(-1);
      if (paused?.type !== "analysis" || paused.result?.kind !== "skill") throw new Error("Missing Firemaking preview");
      expect(paused.status).toBe("paused");
      const target = paused.result.targets.find((entry) => entry.stretches.some((stretch) => stretch.missing.length));
      const stretch = target?.stretches.find((entry) => entry.missing.length);
      if (!target || !stretch) throw new Error("Expected a stretch requiring supplies");
      const goal = { kind: "supplies", skillId, level: target.level, methodId: stretch.methodId } as const;
      expect(h.messages.some((m) => m.type === "overview" && m.result.phases.gp === "complete")).toBe(false);
      await h.send({ type: "analyze", id: 1, op: 2, goal });
      const done = h.messages.at(-1);
      if (done?.type !== "analysis") throw new Error("Missing supply options");
      const result = decodeAnalysisResult(done.result);
      if (result?.kind !== "supplies") throw new Error("Missing supply options");
      expect(done).toMatchObject({ op: 2, goal, status: "complete" });
      expect(done.stable).not.toBe(true);
      const gpReady = h.messages.findIndex((m) => m.type === "overview" && m.result.phases.gp === "complete");
      expect(gpReady).toBeGreaterThan(h.messages.indexOf(paused));
      const baseline = h.messages.find((m) => m.type === "baseline");
      if (!baseline?.bankAdvice.nextShopSlot.available) throw new Error("Fresh Standard shop slot is unavailable");
      expect(baseline.bankAdvice.nextShopSlot.hoursEstimate).toBeUndefined();
      const priced = h.messages[gpReady];
      if (priced?.type !== "overview") throw new Error("Missing GP comparison");
      const rate = priced.result.plan.gpComparison?.active?.gpPerHour;
      expect(rate).toBeGreaterThan(0);
      const slot = priced.result.bankAdvice?.nextShopSlot;
      expect(slot?.hoursEstimate).toBeCloseTo(baseline.bankAdvice.nextShopSlot.costGp / rate!, 8);
      expect(h.messages.findIndex((m) => m.type === "analysis" && decodeAnalysisResult(m.result)?.kind === "supplies"))
        .toBeGreaterThan(gpReady);
      const best = result.options[0];
      expect(best?.steps.some((step) => step.action && step.hours > 0)).toBe(true);
      expect(best?.blockedBy).toBeUndefined();
      expect(result.options.every((option) => option.elapsedHours >= best!.elapsedHours)).toBe(true);
      await h.send({ type: "analyze", id: 1, op: 3, goal: { ...goal, methodId: "missing-method" } });
      expect(h.messages.at(-1)).toMatchObject({ type: "error", op: 3,
        message: "Analyze a training stretch with missing supplies first." });
    } finally {
      await h.stop(background);
    }
  });

  it.each(["loads", "fails"])("ignores a superseded catalog that %s and retries a failed import", async (outcome) => {
    let release!: () => void;
    const pending = new Promise<void>((resolve) => { release = resolve; });
    let retry = false;
    const h = harness(async (url) => {
      if (url === `delayed-${outcome}`) {
        await pending;
        if (outcome === "fails") throw new Error("Catalog unavailable");
      } else if (!retry) {
        retry = true;
        return new Response(null, { status: 502 });
      }
      return new Response(catalog);
    });
    const obsolete = h.run(0, `delayed-${outcome}`);
    const focus = h.send({ type: "analyze", id: 0, op: 1, goal: { kind: "skill", skillId: "melvorD:Woodcutting" } });
    const since = h.messages.length;
    await h.run(1, `retry-${outcome}`);
    expect(h.messages.at(-1)).toMatchObject({ type: "error", id: 1, message: expect.stringContaining("HTTP 502") });
    release();
    await Promise.all([obsolete, focus]);
    expect(h.messages.slice(since).every((m) => m.id === 1)).toBe(true);
    const replacement = h.run(3, `retry-${outcome}`);
    try {
      await h.until((m) => m.type === "baseline" && m.id === 3);
      expect(h.messages.at(-1)).toMatchObject({ snapshot: { characterName: CHECKPOINT_NAMES.fresh } });
    } finally {
      await h.stop(replacement);
    }
  });
});
