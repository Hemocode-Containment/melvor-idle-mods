import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { setImmediate as nextTask } from "node:timers/promises";
import { gunzipSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import type { EstimatorConfig } from "@melvor-idle-mods/estimator-core";
import type { CapeCatalogV2 } from "../save/catalog-capture.ts";
import { readCheckpoint } from "../save/checkpoints/read.ts";
import { analysisGoalKey, type WorkerRequest, type WorkerResponse } from "./protocol.ts";
import { createEstimateWorker } from "./sim.worker.ts";

const catalog = JSON.parse(
  gunzipSync(Buffer.from(
    readFileSync(resolve(process.cwd(), "packages/web/static/catalog.json.gz.b64"), "utf8").replace(/\s+/g, ""),
    "base64"
  )).toString("utf8")
) as CapeCatalogV2;

function harness(options: {
  fetchImpl?: typeof fetch;
  now?: () => number;
  onMessage?: (msg: WorkerResponse) => void;
} = {}) {
  const messages: WorkerResponse[] = [];
  const worker = createEstimateWorker(
    options.fetchImpl ?? (async () => ({ ok: true, json: async () => catalog }) as Response),
    options.now
  );
  const config: EstimatorConfig = {
    enabled: true,
    allowManualBossClears: true,
    dailyUptimeHours: 24,
    defaultHintMetric: "netTimeSaved",
    roadmapOrder: "netTimeSaved",
    simulationFidelity: "fast",
  };
  const send = (req: WorkerRequest) => worker.handle(req, (msg) => {
    messages.push(msg);
    options.onMessage?.(msg);
  });
  const run = (id: number, catalogUrl = "catalog.json") =>
    send({ type: "run", id, rawSave: readCheckpoint("fresh"), config, catalogUrl });
  return { messages, send, run };
}

describe("estimate worker", () => {
  it.each(["loads", "fails"] as const)("ignores a superseded run when its catalog %s", async (outcome) => {
    let release!: () => void;
    const pending = new Promise<void>((resolve) => { release = resolve; });
    let clock = 0;
    const { messages, run } = harness({
      now: () => (clock += 1_000),
      fetchImpl: async (url) => {
        if (url === `delayed-${outcome}`) {
          await pending;
          if (outcome === "fails") throw new Error("Catalog unavailable");
        }
        return { ok: true, json: async () => catalog } as Response;
      },
    });
    const obsolete = run(1, `delayed-${outcome}`);
    await run(2, `other-${outcome}`);
    expect(messages.at(-1)).toMatchObject({ type: "complete", id: 2 });
    const count = messages.length;
    release();
    await obsolete;
    expect(messages).toHaveLength(count);
  });

  it("starts its clock only after a catalog wait longer than a minute", async () => {
    let clock = 0;
    const { messages, run } = harness({
      now: () => clock,
      fetchImpl: async () => {
        clock += 120_000;
        return { ok: true, json: async () => catalog } as Response;
      },
      onMessage: (msg) => { if (msg.type === "baseline") clock += 59_000; },
    });
    await run(3, "waited-catalog");
    const start = messages.find((msg) => msg.type === "simulationStart");
    expect(start).toEqual({ type: "simulationStart", id: 3, deadlineEpochMs: performance.timeOrigin + 180_000 });
    expect(messages.findIndex((msg) => msg.type === "simulationStart"))
      .toBeLessThan(messages.findIndex((msg) => msg.type === "baseline"));
    expect(messages.at(-1)).toMatchObject({ type: "complete", id: 3 });
  });

  it("publishes baseline before a cutoff and exactly one normalized terminal result", async () => {
    let clock = 0;
    const { messages, run } = harness({
      now: () => clock,
      onMessage: (msg) => { if (msg.type === "baseline") clock = 59_000; },
    });
    await run(4, "baseline-cutoff");
    const baseline = messages.find((msg) => msg.type === "baseline");
    const terminal = messages.filter((msg) => msg.type === "complete");
    expect(baseline).toBeDefined();
    expect(terminal).toHaveLength(1);
    expect(messages.at(-1)).toBe(terminal[0]);
    expect(terminal[0]!.plan.unlocksPending).toBe(false);
    expect(terminal[0]!.plan.advicePending).toBe(false);
    expect(Object.values(terminal[0]!.phases)).not.toContain("pending");
    expect(Object.values(terminal[0]!.phases)).not.toContain("running");
  });

  it("publishes a running phase before its first slice and retains it on cutoff", async () => {
    let clock = 0;
    const { messages, run } = harness({
      now: () => clock,
      onMessage: (msg) => {
        if (msg.type === "baseline") clock = 59_000;
      },
    });
    await run(8, "running-cutoff");
    const baseline = messages.find((msg) => msg.type === "baseline");
    const terminal = messages.find((msg) => msg.type === "complete");
    expect(baseline).toMatchObject({ phases: { roadmap: "running" } });
    expect(messages.filter((msg) => msg.type === "overview")).toHaveLength(0);
    expect(terminal?.type === "complete" && terminal.plan.unlockRoadmap).toEqual(
      baseline?.type === "baseline" && baseline.plan.unlockRoadmap
    );
    expect(terminal).toMatchObject({
      phases: { roadmap: "partial", methods: "notRun", gp: "notRun", pets: "notRun", routes: "notRun" },
      plan: { unlocksPending: false, advicePending: false },
    });
  });

  it("yields after baseline and suppresses a superseded generation", async () => {
    let startSecond!: () => void;
    const baseline = new Promise<void>((resolve) => { startSecond = resolve; });
    let clock = 0;
    const { messages, run } = harness({
      now: () => (clock += 1_000),
      onMessage: (msg) => { if (msg.type === "baseline" && msg.id === 5) startSecond(); },
    });
    const first = run(5, "superseded-at-baseline");
    await baseline;
    const count = messages.length;
    await Promise.all([first, run(6, "replacement-catalog")]);
    expect(messages.slice(count).every((msg) => msg.id === 6)).toBe(true);
    expect(messages.filter((msg) => msg.type === "complete" && msg.id === 6)).toHaveLength(1);
  });

  it("throttles stock checkpoints to newly finished targets and flushes one terminal result", async () => {
    let clock = 0;
    const routeCheckpoints: { at: number; targets: number }[] = [];
    const { messages, run } = harness({
      now: () => (clock += routeCheckpoints.length ? 1 : 0),
      onMessage: (msg) => {
        if (msg.type === "baseline") clock = 5_900;
        if (msg.type !== "overview") return;
        const { phases, skills } = msg.result;
        if (phases.routes === "running") {
          routeCheckpoints.push({ at: clock, targets: skills.reduce((count, row) => count + row.targets.length, 0) });
          if (routeCheckpoints.length === 2) clock = 59_000;
        } else if (phases.methods === "complete") {
          clock = 39_000;
        }
      },
    });
    await run(9, "stock-checkpoints");

    expect(routeCheckpoints).toHaveLength(2);
    for (let i = 1; i < routeCheckpoints.length; i++) {
      expect(routeCheckpoints[i]!.at - routeCheckpoints[i - 1]!.at).toBeGreaterThanOrEqual(250);
      expect(routeCheckpoints[i]!.targets).toBeGreaterThan(routeCheckpoints[i - 1]!.targets);
    }
    const terminal = messages.filter((msg) => msg.type === "complete");
    expect(terminal).toHaveLength(1);
    expect(messages.at(-1)).toBe(terminal[0]);
    expect(terminal[0]!.phases).toMatchObject({ methods: "complete", pets: "notRun", routes: "partial" });
    expect(terminal[0]!.skills.reduce((count, row) => count + row.targets.length, 0))
      .toBeGreaterThanOrEqual(routeCheckpoints.at(-1)!.targets);
  });

  it("sends result-only overview checkpoints and does not start deep or Max work", async () => {
    let clock = 0;
    const { messages, run, send } = harness({ now: () => (clock += 200) });
    await run(7, "checkpoint-catalog");
    const updates = messages.filter((msg) => msg.type === "overview");
    expect(updates.length).toBeGreaterThan(0);
    for (const update of updates) {
      expect(Object.keys(update).sort()).toEqual(["id", "result", "type"]);
      expect(Object.keys(update.result).sort()).toEqual(["phases", "plan", "skills"]);
      expect(update.result.plan.skillcapes?.max).toBeUndefined();
    }
    await send({ type: "analyze", id: 7, op: 1, goal: { kind: "skill", skillId: "melvorD:Woodcutting" },
      deadlineEpochMs: performance.timeOrigin + clock + 60_000 });
    expect(messages.some((msg) => msg.type === "analysis" || (msg.type === "error" && msg.op === 1))).toBe(true);
  });

  it("pauses an active operation, rejects busy and stale requests, and resumes only on a new press", async () => {
    let clock = 0;
    let tick = 10;
    const { messages, run, send } = harness({
      now: () => (clock += tick),
      onMessage: (msg) => {
        if (msg.type === "overview" && msg.result.phases.methods === "complete") clock = 59_000;
      },
    });
    await run(10, "analysis-pause");
    tick = 0.01;
    const deadline = () => performance.timeOrigin + clock + 60_000;
    const goal = { kind: "skill", skillId: "melvorD:Woodcutting" } as const;
    const active = send({ type: "analyze", id: 10, op: 1, goal, deadlineEpochMs: deadline() });
    await send({ type: "analyze", id: 10, op: 2, goal, deadlineEpochMs: deadline() });
    expect(messages.at(-1)).toMatchObject({ type: "error", op: 2, message: expect.stringContaining("running") });
    await send({ type: "pause", id: 10, op: 1 });
    await active;
    expect(messages.at(-1)).toMatchObject({ type: "analysis", op: 1, status: "paused", pausedBy: "cancel" });
    const count = messages.length;
    await nextTask();
    expect(messages).toHaveLength(count);
    await send({ type: "resume", id: 10, op: 1, deadlineEpochMs: deadline() });
    await send({ type: "pause", id: 9, op: 1 });
    expect(messages).toHaveLength(count);
    await send({ type: "resume", id: 10, op: 3, deadlineEpochMs: deadline() });
    expect(messages.at(-1)).toMatchObject({ type: "analysis", op: 3, status: "complete", result: { kind: "skill" } });
    await send({ type: "resume", id: 10, op: 4, deadlineEpochMs: deadline() });
    expect(messages.at(-1)).toMatchObject({ type: "error", op: 4, message: expect.stringContaining("no paused") });
  });

  it("cuts off at the dispatch deadline and gives an explicit resume a fresh minute", async () => {
    let clock = 0;
    let tick = 10;
    const { messages, run, send } = harness({
      now: () => (clock += tick),
      onMessage: (msg) => {
        if (msg.type === "overview" && msg.result.phases.methods === "complete") clock = 59_000;
      },
    });
    await run(11, "analysis-time");
    tick = 0.01;
    const goal = { kind: "skill", skillId: "melvorD:Woodcutting" } as const;
    await send({ type: "analyze", id: 11, op: 1, goal, deadlineEpochMs: performance.timeOrigin + clock + 1_000 });
    expect(messages.at(-1)).toMatchObject({ type: "analysis", op: 1, status: "paused", pausedBy: "time" });
    const count = messages.length;
    await nextTask();
    expect(messages).toHaveLength(count);
    await send({ type: "resume", id: 11, op: 2, deadlineEpochMs: performance.timeOrigin + clock + 60_000 });
    expect(messages.at(-1)).toMatchObject({ type: "analysis", op: 2, status: "complete" });
  });

  it("retains published findings at a timed pause and on the next explicit press", async () => {
    let clock = 0;
    let tick = 10;
    let expire = true;
    const { messages, run, send } = harness({
      now: () => (clock += tick),
      onMessage: (msg) => {
        if (msg.type === "overview" && msg.result.phases.methods === "complete") clock = 59_000;
        if (msg.type === "analysis" && msg.status === "running" && msg.result && expire) {
          expire = false;
          clock += 60_000;
        }
      },
    });
    await run(13, "analysis-partial");
    tick = 0.01;
    const goal = { kind: "skill", skillId: "melvorD:Woodcutting" } as const;
    expect(analysisGoalKey(goal)).toBe("skill:melvorD:Woodcutting");
    expect(analysisGoalKey({ kind: "supplies", skillId: goal.skillId, level: 99, methodId: "a:b" }))
      .toBe("supplies:melvorD:Woodcutting:99:a:b");
    await send({ type: "analyze", id: 13, op: 1, goal, deadlineEpochMs: performance.timeOrigin + clock + 60_000 });
    const paused = messages.at(-1);
    expect(paused).toMatchObject({ type: "analysis", status: "paused", pausedBy: "time",
      result: { kind: "skill", targets: [expect.any(Object)] } });
    const count = messages.length;
    await nextTask();
    expect(messages).toHaveLength(count);
    await send({ type: "resume", id: 13, op: 2, deadlineEpochMs: performance.timeOrigin + clock + 60_000 });
    expect(messages[count]).toMatchObject({ type: "analysis", op: 2, status: "running",
      result: paused?.type === "analysis" ? paused.result : undefined });
    expect(messages.at(-1)).toMatchObject({ type: "analysis", op: 2, status: "complete" });
  });

  it("suppresses active analysis from a superseded generation", async () => {
    let clock = 0;
    const { messages, run, send } = harness({
      now: () => (clock += 10),
      onMessage: (msg) => {
        if (msg.type === "overview" && msg.result.phases.methods === "complete") clock = 59_000;
      },
    });
    await run(14, "analysis-old");
    const active = send({ type: "analyze", id: 14, op: 1,
      goal: { kind: "skill", skillId: "melvorD:Woodcutting" },
      deadlineEpochMs: performance.timeOrigin + clock + 60_000 });
    const replacement = run(15, "analysis-new");
    const count = messages.length;
    await Promise.all([active, replacement]);
    expect(messages.slice(count).every((msg) => msg.id === 15)).toBe(true);
    const after = messages.length;
    await send({ type: "resume", id: 14, op: 2, deadlineEpochMs: performance.timeOrigin + clock + 60_000 });
    expect(messages).toHaveLength(after);
  });

  it("switches a paused deficient skill to its confirmed supply options", async () => {
    let clock = 0;
    let tick = 10;
    let pause: (() => void) | undefined;
    const { messages, run, send } = harness({
      now: () => (clock += tick),
      onMessage: (msg) => {
        if (msg.type === "overview" && msg.result.phases.methods === "complete") clock = 59_000;
        if (msg.type === "analysis" && msg.op === 1 && msg.status === "running" &&
            msg.result?.kind === "skill" &&
            msg.result.targets.some((target) => target.stretches.some((stretch) => stretch.missing.length > 0))) {
          pause?.();
        }
      },
    });
    await run(16, "analysis-real-supplies");
    tick = 0.01;
    const deadline = () => performance.timeOrigin + clock + 60_000;
    pause = () => { void send({ type: "pause", id: 16, op: 1 }); };
    await send({ type: "analyze", id: 16, op: 1,
      goal: { kind: "skill", skillId: "melvorD:Firemaking" }, deadlineEpochMs: deadline() });
    const paused = messages.at(-1);
    expect(paused).toMatchObject({ type: "analysis", op: 1, status: "paused", pausedBy: "cancel" });
    if (paused?.type !== "analysis" || paused.result?.kind !== "skill") throw new Error("Missing skill findings");
    const target = paused.result.targets.find((entry) => entry.stretches.some((stretch) => stretch.missing.length > 0));
    const stretch = target?.stretches.find((entry) => entry.missing.length > 0);
    expect(target).toBeDefined();
    expect(stretch).toBeDefined();
    if (!target || !stretch) throw new Error("Missing deficient stretch");
    const goal = { kind: "supplies", skillId: "melvorD:Firemaking", level: target.level,
      methodId: stretch.methodId } as const;
    await send({ type: "analyze", id: 16, op: 2, goal, deadlineEpochMs: deadline() });
    expect(messages.at(-1)).toMatchObject({ type: "analysis", op: 2, goal, status: "complete",
      result: { kind: "supplies", options: [expect.any(Object)] } });
    await send({ type: "resume", id: 16, op: 3, deadlineEpochMs: deadline() });
    expect(messages.at(-1)).toMatchObject({ type: "error", op: 3, message: expect.stringContaining("no paused") });
  });

  it("drops a paused skill when switching to supplies and reports the actual generator error", async () => {
    let clock = 0;
    const { messages, run, send } = harness({
      now: () => (clock += 10),
      onMessage: (msg) => {
        if (msg.type === "overview" && msg.result.phases.methods === "complete") clock = 59_000;
      },
    });
    await run(12, "analysis-switch");
    const deadline = () => performance.timeOrigin + clock + 60_000;
    const active = send({ type: "analyze", id: 12, op: 1,
      goal: { kind: "skill", skillId: "melvorD:Woodcutting" }, deadlineEpochMs: deadline() });
    await send({ type: "pause", id: 12, op: 1 });
    await active;
    await send({ type: "analyze", id: 12, op: 2,
      goal: { kind: "supplies", skillId: "melvorD:Woodcutting", level: 99, methodId: "missing-method" },
      deadlineEpochMs: deadline() });
    expect(messages.at(-1)).toMatchObject({ type: "error", op: 2,
      message: "Analyze a training stretch with missing supplies first." });
    await send({ type: "resume", id: 12, op: 3, deadlineEpochMs: deadline() });
    expect(messages.at(-1)).toMatchObject({ type: "error", op: 3, message: expect.stringContaining("no paused") });
  });
});
