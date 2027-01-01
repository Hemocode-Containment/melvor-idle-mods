import {
  createCurrentMethodsJob,
  createPetFarmJob,
  createPetFarmRounds,
  type PetFarmAdvice,
} from "@melvor-idle-mods/estimator-core";
import type { CapeCatalogV2 } from "../save/catalog-capture.ts";
import { decodeSave } from "../save/decode.ts";
import { buildSnapshotFromSave } from "../save/game-adapter.ts";
import type { RunEstimateRequest } from "./protocol.ts";
import { yieldToEventLoop } from "./yield.ts";

const STARTUP_MS = 1_000;
const HEARTBEAT_MS = 500;
const STALL_MS = 5_000;
const SLICE_MS = 12;

type Envelope = { type: "pet-lane"; id: number };
type Prepare = Omit<RunEstimateRequest, "type"> & Envelope & { action: "prepare" };
export type PetLaneRequest = Prepare | (Envelope & (
  | { action: "start" }
  | { action: "suspend"; paused: boolean }
));
export type PetLaneResponse = Envelope & (
  | { action: "heartbeat" | "ready" | "error" }
  | { action: "result"; revision: number; done: boolean; result: PetFarmAdvice }
);

export interface PetLane {
  ready: boolean;
  failed: boolean;
  done: boolean;
  revision: number;
  result?: PetFarmAdvice;
  start(): void;
  suspend(paused: boolean): void;
  close(): void;
}

/** Prepare a second index speculatively. Only the primary can grant this worker the pet scan. */
export function createPetLane(req: RunEstimateRequest, notify: () => void): PetLane | undefined {
  const device = globalThis.navigator as Navigator & { deviceMemory?: number };
  if (typeof Worker === "undefined" || !(device?.hardwareConcurrency >= 4) ||
      (device.deviceMemory !== undefined && device.deviceMemory <= 4)) return undefined;

  let deadline = performance.now() + STARTUP_MS;
  let worker: Worker;
  try {
    worker = new Worker(globalThis.location.href, { type: "module" });
  } catch {
    return undefined;
  }
  const header = { type: "pet-lane", id: req.id } as const;
  let closed = false;
  let started = false;
  let pausedAt: number | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;

  function close(): void {
    if (closed) return;
    closed = true;
    clearTimeout(timer);
    worker.terminate();
  }

  function fail(): void {
    if (closed) return;
    lane.failed = true;
    lane.ready = false;
    close();
    notify();
  }

  // Preparation has a fixed cost ceiling, not a new second for every heartbeat.
  // Once ready, a parked worker owes no heartbeat until it owns the scan.
  function watch(): void {
    clearTimeout(timer);
    if (closed || pausedAt !== undefined || (lane.ready && !started)) return;
    const now = performance.now();
    if (started) deadline = now + STALL_MS;
    timer = setTimeout(fail, Math.max(0, deadline - now));
  }

  function send(message: PetLaneRequest): void {
    try {
      worker.postMessage(message);
    } catch {
      fail();
    }
  }

  const lane: PetLane = {
    ready: false, failed: false, done: false, revision: 0,
    start() {
      if (closed || !lane.ready || started) return;
      started = true;
      watch();
      send({ ...header, action: "start" });
    },
    suspend(paused) {
      if (closed || paused === (pausedAt !== undefined)) return;
      if (paused) pausedAt = performance.now();
      else {
        deadline += performance.now() - pausedAt!;
        pausedAt = undefined;
      }
      watch();
      send({ ...header, action: "suspend", paused });
    },
    close,
  };
  worker.onerror = (event) => {
    event.preventDefault(); // Keep a nested-worker failure local to this lane.
    fail();
  };
  worker.onmessageerror = fail;
  worker.onmessage = ({ data }: MessageEvent<PetLaneResponse>) => {
    if (closed || data.type !== header.type || data.id !== header.id) return;
    if (data.action === "error" || (pausedAt === undefined && !lane.ready && performance.now() > deadline)) {
      fail();
      return;
    }
    if (data.action === "ready") {
      if (lane.ready) return;
      lane.ready = true;
    } else if (data.action === "result") {
      if (!started || data.revision <= lane.revision) return;
      lane.revision = data.revision;
      lane.result = data.result;
      lane.done = data.done;
      if (data.done) close();
    }
    watch();
    notify();
  };
  watch();
  send({ ...req, ...header, action: "prepare" });
  return lane;
}

/** One dedicated child per import. The primary terminates it on replacement or completion. */
export function createPetLaneHandler(
  loadCatalog: (url: string) => Promise<CapeCatalogV2>,
  emit: (message: PetLaneResponse) => void,
): (request: PetLaneRequest) => void {
  let id: number | undefined;
  let ready = false;
  let started = false;
  let paused = false;
  let wake: (() => void) | undefined;

  function waitUntilRunnable(): Promise<void> | undefined {
    if (paused || (ready && !started)) return new Promise((resolve) => { wake = resolve; });
  }

  async function run(req: Prepare): Promise<void> {
    const header = { type: "pet-lane", id: req.id } as const;
    let lastPulse = performance.now();
    emit({ ...header, action: "heartbeat" });
    async function yieldSlice(): Promise<void> {
      const now = performance.now();
      if (now - lastPulse >= HEARTBEAT_MS) {
        lastPulse = now;
        emit({ ...header, action: "heartbeat" });
      }
      await yieldToEventLoop();
      await waitUntilRunnable();
    }

    const catalog = await loadCatalog(req.catalogUrl);
    await waitUntilRunnable();
    const snapshot = buildSnapshotFromSave(decodeSave(req.rawSave), catalog);
    const index = createCurrentMethodsJob(snapshot, req.config);
    while (!index.stepBatch(SLICE_MS)) await yieldSlice();
    ready = true;
    emit({ ...header, action: "ready" });
    await waitUntilRunnable();

    const job = createPetFarmJob(snapshot, index.methods, req.config);
    const rounds = createPetFarmRounds();
    let revision = 0;
    let advice: PetFarmAdvice | undefined;
    const current = () => advice ??= job.snapshot();
    for (;;) {
      const previous = job.revision;
      const before = performance.now();
      const exhausted = job.stepBatch(SLICE_MS);
      const activeMs = performance.now() - before;
      const changed = previous !== job.revision;
      if (changed || exhausted) advice = undefined;
      const done = exhausted || rounds.charge(activeMs, current);
      if (changed || done) {
        // snapshot() retains searchStopped on a stable but unexhausted scan.
        emit({ ...header, action: "result", revision: ++revision, result: current(), done });
      }
      if (done) return;
      await yieldSlice();
    }
  }

  return (request) => {
    if (request.action === "prepare") {
      if (id !== undefined) return;
      id = request.id;
      void run(request).catch(() => emit({ type: "pet-lane", id: request.id, action: "error" }));
      return;
    }
    if (id !== request.id) return;
    if (request.action === "suspend") paused = request.paused;
    else if (ready) started = true;
    if (!paused && (!ready || started)) {
      wake?.();
      wake = undefined;
    }
  };
}
