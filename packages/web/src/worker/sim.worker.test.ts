import { describe, expect, it, vi } from "vitest";
import type { AnalysisGoal, AnalysisResult, EstimatorConfig, OverviewJob, OverviewResult } from "@melvor-idle-mods/estimator-core";
import type * as EstimatorCore from "@melvor-idle-mods/estimator-core";
import { analysisGoalKey, decodeAnalysisResult, encodeAnalysisResult, type WorkerRequest, type WorkerResponse } from "./protocol.ts";
import { clearCatalogCacheForTests, createEstimateWorker, loadCatalogWithRetry } from "./sim.worker.ts";
import * as lane from "./pet-lane.ts";

const fixtures = vi.hoisted(() => ({ job: undefined as unknown }));
vi.mock("@melvor-idle-mods/estimator-core", async (importOriginal) => ({
  ...await importOriginal<typeof EstimatorCore>(),
  createOverviewJob: () => fixtures.job,
}));
vi.mock("../save/decode.ts", () => ({ decodeSave: () => ({ characterName: "Test" }) }));
vi.mock("../save/game-adapter.ts", () => ({ buildSnapshotFromSave: () => ({
  gp: 0, slayerCoins: 0, gamemodeId: "test", gamemodeName: "Test", isHardcore: false,
  hasExpansionsActive: false, combat: {}, skills: {}, dungeons: {}, monsters: {}, items: {},
}) }));
vi.mock("../advice/bank-slot.ts", () => ({ computeBankSlotAdvice: () => ({}) }));

const catalog = { format: "cape-catalog-v2", data: { items: [] }, skillTemplates: [] };
const config = {} as EstimatorConfig;
const skillGoal = { kind: "skill", skillId: "test:skill" } as const;
const suppliesGoal = { kind: "supplies", skillId: "test:skill", level: 99, methodId: "test:method" } as const;
const route = (action: string, elapsedHours = 1) => ({
  steps: [{ action, hours: 1, startsAtHour: 0, kind: "supply" as const, supplies: [], reason: action }],
  elapsedHours, trainingHours: 0, prepHours: 1,
});
const skillResult = { kind: "skill", targets: [{ level: 99, stock: { level: 99, reached: false }, stretches: [
  { methodId: "a", name: "A", batches: 1, trainingHours: 1, xpPerHour: 1, manual: false, missing: [], missingGp: 0 },
] }, { level: 120, stock: { level: 120, reached: true }, stretches: [] }] } as AnalysisResult;

function harness() {
  clearCatalogCacheForTests();
  let clock = 0;
  let phase: OverviewResult["phases"]["methods"] = "running";
  let initialDone = false;
  let suppliesReady = false;
  let refineLeft = 2;
  let delegated = false;
  let revision = 0;
  let advanceCount = 0;
  let gpPriority = 0;
  let analysisSteps = 0;
  let focusValues: (AnalysisResult | undefined)[] = [];
  let focusStepMs = 1;
  let endless = false;
  let onMessage: ((message: WorkerResponse) => void) | undefined;
  let onStep: ((step: number) => void) | undefined;
  const messages: WorkerResponse[] = [];
  const snapshot = () => ({
    plan: {}, skills: [], phases: { roadmap: "complete", methods: phase, gp: suppliesReady ? "complete" : "running",
      pets: "running", routes: "running" },
  }) as unknown as OverviewResult;
  const fakeJob = {
    initialPlan: {} as OverviewJob["initialPlan"],
    get revision() { return revision; },
    get canRefine() { return initialDone && refineLeft > 0; },
    get methodsReady() { return phase === "complete"; },
    takePets() {
      if (delegated) throw new Error("Pet scan was assigned twice");
      delegated = true;
      return true;
    },
    returnPets() {
      if (!delegated) throw new Error("Local pet scan already owns this save");
      delegated = false;
      refineLeft++;
    },
    get suppliesReady() { return suppliesReady; },
    prioritizeSupplies() { gpPriority++; },
    snapshot,
    stepBatch() {
      advanceCount++;
      clock += 10;
      phase = "complete";
      initialDone = true;
      revision++;
      return true;
    },
    refineBatch() {
      advanceCount++;
      clock += 10;
      suppliesReady = true;
      refineLeft--;
      revision++;
      return refineLeft === 0;
    },
    *analysis(_goal: AnalysisGoal): Generator<AnalysisResult | undefined, AnalysisResult> {
      const values = focusValues;
      for (const value of values) {
        analysisSteps++;
        clock += focusStepMs;
        onStep?.(analysisSteps);
        yield value;
      }
      while (endless) {
        analysisSteps++;
        clock += focusStepMs;
        yield undefined;
      }
      return values.filter((value): value is AnalysisResult => value !== undefined).at(-1) ?? skillResult;
    },
  } satisfies Partial<OverviewJob>;
  fixtures.job = fakeJob;
  const worker = createEstimateWorker(async () => ({ ok: true, json: async () => catalog }) as Response, () => clock);
  const send = (request: WorkerRequest) => worker.handle(request, (message) => {
    messages.push(message);
    onMessage?.(message);
  });
  const run = (id = 1) => send({ type: "run", id, rawSave: "test", config, catalogUrl: `catalog-${id}` });
  return {
    messages, send, run,
    onMessage(callback: (message: WorkerResponse) => void) { onMessage = callback; },
    onStep(callback: (step: number) => void) { onStep = callback; },
    setFocus(values: (AnalysisResult | undefined)[], options: { stepMs?: number; endless?: boolean } = {}) {
      focusValues = values;
      focusStepMs = options.stepMs ?? 1;
      endless = options.endless ?? false;
    },
    addTime(ms: number) { clock += ms; },
    get advanceCount() { return advanceCount; },
    get analysisSteps() { return analysisSteps; },
    get gpPriority() { return gpPriority; },
  };
}

// Exercise the worker's real task queue; the injected clock controls all budgets.
async function until(predicate: () => boolean): Promise<void> {
  for (let i = 0; i < 100 && !predicate(); i++) await new Promise((resolve) => setTimeout(resolve, 1));
  expect(predicate()).toBe(true);
}

describe("estimate worker", () => {
  it("retries failed catalog loads and validates the format", async () => {
    clearCatalogCacheForTests();
    const fetcher = vi.fn()
      .mockResolvedValueOnce({ ok: false, status: 503 })
      .mockResolvedValueOnce({ ok: true, json: async () => catalog });
    await expect(loadCatalogWithRetry("retry", fetcher)).rejects.toThrow("503");
    await expect(loadCatalogWithRetry("retry", fetcher)).resolves.toEqual(catalog);
    expect(fetcher).toHaveBeenCalledTimes(2);
  });

  it("publishes a baseline and cutoff checkpoint before continuing to one complete result", async () => {
    const h = harness();
    await h.run();
    const baseline = h.messages.findIndex((m) => m.type === "baseline");
    const overview = h.messages.findIndex((m) => m.type === "overview");
    const complete = h.messages.findIndex((m) => m.type === "complete");
    expect(baseline).toBeGreaterThan(-1);
    expect(overview).toBeGreaterThan(baseline);
    expect(complete).toBeGreaterThan(overview);
    expect(h.messages.filter((m) => m.type === "complete")).toHaveLength(1);
    const revisions = h.messages.flatMap((m) => "revision" in m && m.revision !== undefined ? [m.revision] : []);
    expect(revisions).toEqual([...revisions].sort((a, b) => a - b));
  });

  it.each([false, true])("waits for the delegated pet result or returns ownership on failure (%s)", async (fail) => {
    const h = harness();
    let notify!: () => void;
    const pick = { petId: "pet", petName: "Pet", method: "Fish", expectedHours: 4, setup: [] };
    const helper = {
      ready: false, failed: false, done: false, revision: 0,
      result: { active: pick, searchStopped: true as const },
      start: vi.fn(), suspend: vi.fn(), close: vi.fn(),
    };
    const spawn = vi.spyOn(lane, "createPetLane").mockImplementation((_req, wake) => {
      notify = wake;
      return helper;
    });
    try {
      // Ready after the primary index, while the primary is still searching.
      h.onMessage((m) => {
        if (m.type === "overview" && h.advanceCount === 2) helper.ready = true;
      });
      const running = h.run();
      await until(() => h.advanceCount === 3);
      expect(h.messages.some((m) => m.type === "complete")).toBe(false);
      expect(h.messages.some((m) => m.type === "overview" && m.result.plan.petFarms?.active === pick)).toBe(true);
      helper.failed = fail;
      helper.done = !fail;
      helper.revision++;
      notify();
      await running;
      expect(helper.start).toHaveBeenCalledTimes(1);
      expect(helper.close).toHaveBeenCalledTimes(1);
      expect(h.messages.filter((m) => m.type === "complete")).toHaveLength(1);
      if (fail) expect(h.advanceCount).toBe(4);
      else expect(h.messages.at(-1)).toMatchObject({
        type: "complete", phases: { pets: "partial" }, plan: { petFarms: { active: pick, searchStopped: true } },
      });
    } finally {
      spawn.mockRestore();
    }
  });

  it("parks all work on suspension and excludes the parked time from active rounds", async () => {
    const h = harness();
    h.setFocus([skillResult], { stepMs: 1, endless: true });
    let focus: Promise<void> | undefined;
    h.onMessage((m) => {
      if (m.type === "baseline") {
        focus = h.send({ type: "analyze", id: 1, op: 1, goal: skillGoal });
      }
      if (m.type === "analysis" && m.status === "running" && m.result) {
        void h.send({ type: "suspend", id: 1, paused: true });
      }
    });
    const overview = h.run();
    await until(() => h.messages.some((m) => m.type === "analysis" && m.result !== undefined));
    const steps = h.analysisSteps;
    const advances = h.advanceCount;
    h.addTime(500_000);
    await new Promise((resolve) => setTimeout(resolve, 5));
    expect(h.analysisSteps).toBe(steps);
    expect(h.advanceCount).toBe(advances);
    await h.send({ type: "pause", id: 1, op: 1 });
    await focus;
    expect(h.messages.at(-1)).toMatchObject({ type: "analysis", status: "paused", pausedBy: "cancel", round: 0 });
    h.onMessage(() => {});
    await h.send({ type: "suspend", id: 1, paused: false });
    await overview;
  });

  it("preempts an overview for focus, resumes the same cursor after cancel, and ignores stale operations", async () => {
    const h = harness();
    h.setFocus([skillResult, undefined, skillResult]);
    let active: Promise<void> | undefined;
    h.onMessage((m) => {
      if (m.type === "baseline") active = h.send({ type: "analyze", id: 1, op: 1, goal: skillGoal });
      if (m.type === "analysis" && m.op === 1 && m.result) void h.send({ type: "pause", id: 1, op: 1 });
    });
    const overview = h.run();
    await until(() => h.messages.some((m) => m.type === "analysis" && m.status === "paused"));
    await active;
    const paused = h.messages.find((m) => m.type === "analysis" && m.status === "paused");
    const count = h.messages.length;
    await h.send({ type: "resume", id: 1, op: 1 });
    await h.send({ type: "pause", id: 999, op: 1 });
    expect(h.messages).toHaveLength(count);
    await h.send({ type: "resume", id: 1, op: 2 });
    expect(h.messages.some((m) => m.type === "analysis" && m.op === 2 && m.status === "running" &&
      JSON.stringify(m.result) === JSON.stringify(paused?.type === "analysis" && paused.result))).toBe(true);
    expect(h.messages.some((m) => m.type === "analysis" && m.op === 2 && m.status === "complete")).toBe(true);
    expect(h.analysisSteps).toBe(3);
    await overview;
  });

  it("accepts a new goal immediately after cancelling the previous operation", async () => {
    const h = harness();
    await h.run();
    h.setFocus([skillResult, undefined, skillResult]);
    let next: Promise<void> | undefined;
    h.onMessage((message) => {
      if (message.type === "analysis" && message.op === 1 && message.result) {
        void h.send({ type: "pause", id: 1, op: 1 });
        h.setFocus([{ kind: "supplies", options: [route("supply")] }]);
        next = h.send({ type: "analyze", id: 1, op: 2, goal: suppliesGoal });
      }
    });
    await h.send({ type: "analyze", id: 1, op: 1, goal: skillGoal });
    await next;
    expect(h.messages).toContainEqual(expect.objectContaining({ type: "analysis", op: 2, status: "complete" }));
    expect(h.messages.some((message) => message.type === "error" && message.op === 2)).toBe(false);
    await h.send({ type: "analyze", id: 1, op: 3, goal: skillGoal });
    expect(h.messages).toContainEqual(expect.objectContaining({
      type: "analysis", op: 3, status: "complete", result: skillResult,
    }));
  });

  it("retains a paused skill cursor when another goal is analyzed", async () => {
    const h = harness();
    await h.run();
    h.setFocus([skillResult, undefined, skillResult]);
    h.onMessage((message) => {
      if (message.type === "analysis" && message.op === 1 && message.result) {
        void h.send({ type: "pause", id: 1, op: 1 });
      }
    });
    await h.send({ type: "analyze", id: 1, op: 1, goal: skillGoal });
    const stepsAtPause = h.analysisSteps;
    const supplies: AnalysisResult = { kind: "supplies", options: [route("supply")] };
    h.setFocus([supplies]);
    await h.send({ type: "analyze", id: 1, op: 2, goal: suppliesGoal });
    await h.send({ type: "analyze", id: 1, op: 3, goal: skillGoal });
    expect(h.analysisSteps - stepsAtPause).toBe(3);
    expect(h.messages).toContainEqual(expect.objectContaining({
      type: "analysis", op: 3, status: "complete", result: skillResult,
    }));
  });

  it("prioritizes GP for supplies and publishes leaders until the full terminal result", async () => {
    const h = harness();
    const first: AnalysisResult = { kind: "supplies", options: [route("first", 3)] };
    const notBetter: AnalysisResult = { kind: "supplies", options: [...first.options, route("other", 4)] };
    const best: AnalysisResult = { kind: "supplies", options: [route("best", 1), route("first", 3), route("other", 4)] };
    h.setFocus([first, notBetter, best]);
    let focus: Promise<void> | undefined;
    h.onMessage((m) => {
      if (m.type === "baseline") focus = h.send({ type: "analyze", id: 1, op: 1, goal: suppliesGoal });
    });
    const overview = h.run();
    await until(() => focus !== undefined);
    await focus;
    await overview;
    expect(h.gpPriority).toBeGreaterThan(0);
    const updates = h.messages.filter((m) => m.type === "analysis" && m.result?.kind === "supplies");
    expect(updates.map((m) => m.type === "analysis" && m.result?.kind === "supplies" ? m.result.options.length : -1))
      .toEqual([1, 1, 3]);
    expect(updates.at(-1)).toMatchObject({ status: "complete", result: best });
  });

  it("flushes every discovered supply option on explicit pause, including non-leaders", async () => {
    const h = harness();
    await h.run();
    const first: AnalysisResult = { kind: "supplies", options: [route("first", 1)] };
    const later: AnalysisResult = { kind: "supplies", options: [...first.options, route("other", 2)] };
    h.setFocus([first, later], { endless: true });
    h.onStep((step) => { if (step === 2) void h.send({ type: "pause", id: 1, op: 1 }); });
    await h.send({ type: "analyze", id: 1, op: 1, goal: suppliesGoal });
    const results = h.messages.filter((message) => message.type === "analysis" && message.result?.kind === "supplies");
    expect(results).toHaveLength(2);
    expect(results[0]).toMatchObject({ status: "running", result: first });
    expect(results[1]).toMatchObject({ status: "paused", result: later });
  });

  it("keeps small and unrelated supply routes uncompressed and does not merge distinct step shapes", () => {
    const one = route("one");
    expect(encodeAnalysisResult({ kind: "supplies", options: [one] }, "complete"))
      .toEqual({ kind: "supplies", options: [one] });
    const distinct = Array.from({ length: 6 }, (_, i) => route(`option ${i}`));
    expect(encodeAnalysisResult({ kind: "supplies", options: distinct }, "complete"))
      .toEqual({ kind: "supplies", options: distinct });

    const original = one.steps[0]!;
    const withUndefined = { ...original, skillId: undefined };
    const options = Array.from({ length: 6 }, (_, i) => ({
      ...one, steps: i === 0 ? [original, withUndefined] : [original],
    }));
    const result: AnalysisResult = { kind: "supplies", options, reason: "Retained reason" };
    const packed = encodeAnalysisResult(result, "complete");
    expect(packed?.kind).toBe("indexedSupplies");
    expect(decodeAnalysisResult(structuredClone(packed))).toStrictEqual(result);
    expect(encodeAnalysisResult(result, "running")).toEqual({ ...result, options: [options[0]] });
  });

  it("preserves ranked supply branches and merged steps across a packed pause and resume", async () => {
    const h = harness();
    await h.run();
    const common = route("Mine ore").steps[0]!;
    const options = Array.from({ length: 7 }, (_, i) => ({
      ...route("Prepare", i + 1),
      steps: [{ ...common }, { ...common, supplies: [...common.supplies], startsAtHour: 1, hours: i + 1, manual: i === 6 }],
      ...(i === 6 ? { blockedBy: "Missing evidence" } : {}),
    }));
    const paused = { kind: "supplies" as const, options: options.slice(0, 6) };
    const complete = { kind: "supplies" as const, options };
    h.setFocus([paused, complete]);
    h.onStep(step => { if (step === 1) void h.send({ type: "pause", id: 1, op: 1 }); });
    await h.send({ type: "analyze", id: 1, op: 1, goal: suppliesGoal });
    const snapshot = structuredClone(h.messages.at(-1));
    if (snapshot?.type !== "analysis") throw new Error("Expected a paused supply result");
    expect(snapshot.status).toBe("paused");
    expect(snapshot.result?.kind).toBe("indexedSupplies");
    expect(decodeAnalysisResult(snapshot.result)).toStrictEqual(paused);
    await h.send({ type: "resume", id: 1, op: 2 });
    const terminal = structuredClone(h.messages.at(-1));
    if (terminal?.type !== "analysis") throw new Error("Expected completed supply results");
    expect(terminal.status).toBe("complete");
    expect(terminal.result?.kind).toBe("indexedSupplies");
    expect(decodeAnalysisResult(terminal.result)).toStrictEqual(complete);
    expect(decodeAnalysisResult(snapshot.result)).toStrictEqual(paused);
  });

  it("requires two active rounds with an incumbent, without counting queued or empty time", async () => {
    const h = harness();
    h.setFocus([undefined, skillResult], { stepMs: 60_000, endless: true });
    await h.run();
    await h.send({ type: "analyze", id: 1, op: 1, goal: skillGoal });
    const terminal = h.messages.find((m) => m.type === "analysis" && m.status === "complete");
    expect(terminal).toMatchObject({ stable: true, round: 3, result: skillResult });
    expect(h.analysisSteps).toBeGreaterThanOrEqual(3);
    expect(h.messages.filter((m) => m.type === "heartbeat").length).toBeGreaterThan(0);
  });

  it("suppresses a superseded catalog load and uses stable goal keys", async () => {
    clearCatalogCacheForTests();
    let release!: () => void;
    const pending = new Promise<void>((resolve) => { release = resolve; });
    const h = harness();
    const worker = createEstimateWorker(async () => { await pending; return { ok: true, json: async () => catalog } as Response; });
    const messages: WorkerResponse[] = [];
    const old = worker.handle({ type: "run", id: 1, rawSave: "test", config, catalogUrl: "old" }, (m) => messages.push(m));
    const replacement = worker.handle({ type: "run", id: 2, rawSave: "test", config, catalogUrl: "new" }, (m) => messages.push(m));
    release();
    await Promise.all([old, replacement]);
    expect(messages.some((m) => m.id === 1 && m.type === "baseline")).toBe(false);
    expect(messages.some((m) => m.id === 2 && m.type === "complete")).toBe(true);
    expect(analysisGoalKey(skillGoal)).toBe("skill:test:skill");
    expect(analysisGoalKey(suppliesGoal)).toBe("supplies:test:skill:99:test:method");
    expect(h.messages).toEqual([]);
  });
});
