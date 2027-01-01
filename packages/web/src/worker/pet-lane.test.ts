import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { EstimatorConfig } from "@melvor-idle-mods/estimator-core";
import type { CapeCatalogV2 } from "../save/catalog-capture.ts";
import { createPetLane, createPetLaneHandler, type PetLaneRequest, type PetLaneResponse } from "./pet-lane.ts";

const f = vi.hoisted(() => ({ index: vi.fn(), pet: vi.fn(), rounds: vi.fn() }));
vi.mock("@melvor-idle-mods/estimator-core", () => ({
  createCurrentMethodsJob: f.index, createPetFarmJob: f.pet, createPetFarmRounds: f.rounds,
}));
vi.mock("../save/decode.ts", () => ({ decodeSave: () => ({}) }));
vi.mock("../save/game-adapter.ts", () => ({ buildSnapshotFromSave: () => ({}) }));

const req = { type: "run", id: 1, rawSave: "save", catalogUrl: "catalog", config: {} as EstimatorConfig } as const;
const prepare = { ...req, type: "pet-lane", action: "prepare" } as const;
const message = (action: "ready" | "heartbeat" | "error"): PetLaneResponse => ({ type: "pet-lane", id: 1, action });
class FakeWorker {
  static last: FakeWorker;
  onmessage?: (event: MessageEvent<PetLaneResponse>) => void;
  onerror?: (event: ErrorEvent) => void;
  onmessageerror?: () => void;
  postMessage = vi.fn();
  terminate = vi.fn();
  constructor() { FakeWorker.last = this; }
  emit(data: PetLaneResponse) { this.onmessage?.({ data } as MessageEvent<PetLaneResponse>); }
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("Worker", FakeWorker);
  vi.stubGlobal("navigator", { hardwareConcurrency: 8, deviceMemory: 8 });
  vi.stubGlobal("location", { href: "https://example.test/worker.js" });
  f.index.mockReset(); f.pet.mockReset(); f.rounds.mockReset();
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

describe("pet lane parent", () => {
  it("rejects low capacity and missing Worker", () => {
    vi.stubGlobal("navigator", { hardwareConcurrency: 3 });
    expect(createPetLane(req, vi.fn())).toBeUndefined();
    vi.stubGlobal("navigator", { hardwareConcurrency: 8, deviceMemory: 4 });
    expect(createPetLane(req, vi.fn())).toBeUndefined();
    vi.stubGlobal("Worker", undefined);
    expect(createPetLane(req, vi.fn())).toBeUndefined();
  });
  it("fails a slow preparation despite heartbeats and ignores events after close", () => {
    const notify = vi.fn();
    const lane = createPetLane(req, notify)!;
    const worker = FakeWorker.last;
    vi.advanceTimersByTime(500);
    worker.emit(message("heartbeat"));
    vi.advanceTimersByTime(500);
    expect(lane.failed).toBe(true);
    expect(worker.terminate).toHaveBeenCalledOnce();
    const count = notify.mock.calls.length;
    worker.emit(message("ready"));
    expect(notify).toHaveBeenCalledTimes(count);
    expect(lane.ready).toBe(false);
  });
  it("only starts after ready, forwards suspension, and retains results on a stall", () => {
    const notify = vi.fn();
    const lane = createPetLane(req, notify)!;
    const worker = FakeWorker.last;
    lane.start();
    expect(worker.postMessage).toHaveBeenCalledTimes(1);
    worker.emit(message("ready"));
    lane.start();
    lane.start();
    expect(worker.postMessage).toHaveBeenCalledTimes(2);
    worker.emit({ type: "pet-lane", id: 1, action: "result", revision: 1, done: false, result: { searchStopped: true } });
    worker.emit({ type: "pet-lane", id: 1, action: "result", revision: 1, done: true, result: {} });
    expect(lane.done).toBe(false);
    lane.suspend(true);
    vi.advanceTimersByTime(10_000);
    expect(lane.failed).toBe(false);
    lane.suspend(false);
    const callsBeforeHeartbeat = notify.mock.calls.length;
    worker.emit(message("heartbeat"));
    expect(notify).toHaveBeenCalledTimes(callsBeforeHeartbeat + 1);
    vi.advanceTimersByTime(5_000);
    expect(lane.failed).toBe(true);
    expect(lane.result).toEqual({ searchStopped: true });
    expect(notify).toHaveBeenCalled();
  });
});

describe("pet lane child", () => {
  it("indexes without pet work, parks on suspension and resumes the same job", async () => {
    const stepIndex = vi.fn().mockReturnValueOnce(false).mockReturnValue(true);
    const stepPet = vi.fn().mockReturnValueOnce(false).mockReturnValue(true);
    const job = { revision: 1, stepBatch: stepPet, snapshot: () => ({ searchStopped: true as const }) };
    f.index.mockReturnValue({ methods: {}, stepBatch: stepIndex });
    f.pet.mockReturnValue(job);
    f.rounds.mockReturnValue({ charge: () => false });
    const emitted: PetLaneResponse[] = [];
    const handle = createPetLaneHandler(async () => ({} as CapeCatalogV2), (event) => emitted.push(event));
    handle(prepare);
    await vi.advanceTimersByTimeAsync(1);
    expect(emitted.some((event) => event.action === "ready")).toBe(true);
    expect(f.pet).not.toHaveBeenCalled();
    handle({ type: "pet-lane", id: 1, action: "suspend", paused: true });
    handle({ type: "pet-lane", id: 1, action: "start" });
    await vi.advanceTimersByTimeAsync(50);
    expect(f.pet).not.toHaveBeenCalled();
    handle({ type: "pet-lane", id: 1, action: "suspend", paused: false });
    await vi.advanceTimersByTimeAsync(20);
    expect(f.pet).toHaveBeenCalledOnce();
    expect(stepPet).toHaveBeenCalledTimes(2);
    expect(emitted.some((event) => event.action === "result" && event.done)).toBe(true);
  });
  it("marks a stable unexhausted search as a terminal partial", async () => {
    f.index.mockReturnValue({ methods: {}, stepBatch: () => true });
    f.pet.mockReturnValue({ revision: 0, stepBatch: () => false, snapshot: () => ({ searchStopped: true }) });
    f.rounds.mockReturnValue({ charge: () => true });
    const events: PetLaneResponse[] = [];
    const handle = createPetLaneHandler(async () => ({} as CapeCatalogV2), (event) => events.push(event));
    handle(prepare);
    await vi.advanceTimersByTimeAsync(0);
    handle({ type: "pet-lane", id: 1, action: "start" });
    await vi.advanceTimersByTimeAsync(0);
    expect(events.at(-1)).toMatchObject({ action: "result", done: true, result: { searchStopped: true } });
  });
  it("reports catalog failure", async () => {
    const events: PetLaneResponse[] = [];
    const handle = createPetLaneHandler(async () => { throw new Error("offline"); }, (event) => events.push(event));
    handle(prepare as PetLaneRequest);
    await vi.advanceTimersByTimeAsync(0);
    expect(events.at(-1)?.action).toBe("error");
  });
});
