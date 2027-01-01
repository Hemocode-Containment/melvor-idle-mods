import {
  createOverviewJob,
  actionableInstructions,
  RecommendationRounds,
  type AnalysisGoal,
  type AnalysisResult,
  type CapeRoute,
  type CompletionSnapshot,
  type OverviewJob,
  type OverviewResult,
} from "@melvor-idle-mods/estimator-core";
import { computeBankSlotAdvice } from "../advice/bank-slot.ts";
import { yieldToEventLoop } from "./yield.ts";
import type { CapeCatalogV2 } from "../save/catalog-capture.ts";
import { decodeSave, type ParsedSaveFile } from "../save/decode.ts";
import { buildSnapshotFromSave } from "../save/game-adapter.ts";
import {
  createPetLane,
  createPetLaneHandler,
  type PetLane,
  type PetLaneRequest,
  type PetLaneResponse,
} from "./pet-lane.ts";
import {
  SIMULATION_LIMIT_MS,
  SIMULATION_WORK_LIMIT_MS,
  analysisGoalKey,
  encodeAnalysisResult,
  type DisplayNameMaps,
  type RunEstimateRequest,
  type SnapshotSummary,
  type WorkerRequest,
  type WorkerResponse,
} from "./protocol.ts";

const EXPECTED_CATALOG_FORMAT = "cape-catalog-v2";
const SLICE_MS = 12;
const MAX_STEPS_PER_SLICE = 64;
const catalogCache = new Map<string, Promise<CapeCatalogV2>>();

export function validateCatalog(raw: unknown): CapeCatalogV2 {
  if (!raw || typeof raw !== "object") {
    throw new Error("Invalid catalog payload: expected a JSON object.");
  }
  const candidate = raw as Partial<CapeCatalogV2>;
  if (candidate.format !== EXPECTED_CATALOG_FORMAT) {
    throw new Error(
      `Unsupported catalog format "${String(candidate.format ?? "unknown")}" (expected "${EXPECTED_CATALOG_FORMAT}"). Reload the page to fetch the latest bundle.`
    );
  }
  if (
    !candidate.data ||
    !Array.isArray(candidate.data.items) ||
    !Array.isArray(candidate.skillTemplates)
  ) {
    throw new Error("Catalog payload is missing required static registries.");
  }
  return candidate as CapeCatalogV2;
}

/**
 * Loads and caches the static catalog with non-sticky failure semantics:
 * any rejected fetch/parse clears the cache entry so the next attempt retries cleanly.
 */
export function loadCatalogWithRetry(
  catalogUrl: string,
  fetchImpl: typeof fetch = fetch
): Promise<CapeCatalogV2> {
  const existing = catalogCache.get(catalogUrl);
  if (existing) return existing;

  const pending = fetchImpl(catalogUrl)
    .then(async (res) => {
      if (!res.ok) {
        throw new Error(`Failed to load static catalog (HTTP ${res.status}).`);
      }
      const parsed: unknown = await res.json();
      return validateCatalog(parsed);
    })
    .catch((err) => {
      catalogCache.delete(catalogUrl);
      throw err;
    });

  catalogCache.set(catalogUrl, pending);
  return pending;
}

export function clearCatalogCacheForTests(): void {
  catalogCache.clear();
}

export function buildDisplayNameMaps(
  snapshot: CompletionSnapshot,
  catalog: CapeCatalogV2
): DisplayNameMaps {
  const skills: Record<string, string> = {};
  for (const [id, skill] of Object.entries(snapshot.skills)) {
    skills[id] = skill.name;
  }
  const dungeons: Record<string, string> = {};
  for (const [id, dungeon] of Object.entries(snapshot.dungeons)) {
    dungeons[id] = dungeon.name;
  }
  const monsters: Record<string, string> = {};
  for (const [id, monster] of Object.entries(snapshot.monsters)) {
    monsters[id] = monster.name;
  }
  const items: Record<string, string> = {};
  for (const [id, item] of Object.entries(snapshot.items)) {
    items[id] = item.name;
  }
  const slayerAreas: Record<string, string> = {};
  for (const cat of catalog.data.combatCatalog?.slayerCategories ?? []) {
    slayerAreas[cat.id] = cat.name;
  }
  for (const monster of Object.values(snapshot.monsters)) {
    if (monster.slayerAreaId && !slayerAreas[monster.slayerAreaId]) {
      slayerAreas[monster.slayerAreaId] = monster.slayerAreaId
        .replace(/^[^:]+:/, "")
        .replaceAll("_", " ");
    }
  }
  return { skills, dungeons, monsters, items, slayerAreas };
}

function toSnapshotSummary(
  parsed: ParsedSaveFile,
  snapshot: CompletionSnapshot
): SnapshotSummary {
  return {
    characterName: parsed.characterName,
    gp: snapshot.gp,
    slayerCoins: snapshot.slayerCoins,
    gamemodeId: snapshot.gamemodeId,
    gamemodeName: snapshot.gamemodeName,
    isHardcore: snapshot.isHardcore,
    hasExpansionsActive: snapshot.hasExpansionsActive,
    unavailableDetours: snapshot.expansion?.unavailableDetours,
    passiveSlotUnlocked: Boolean(snapshot.combat.passiveSlotUnlocked),
  };
}

export interface EstimateWorker {
  /** Handles one request; stages, results and errors all leave through `emit`. */
  handle(req: WorkerRequest, emit: (msg: WorkerResponse) => void): Promise<void>;
}

export function createEstimateWorker(
  fetchImpl: typeof fetch = fetch,
  now: () => number = () => performance.now()
): EstimateWorker {
  let runGeneration = 0;
  let runId: number | undefined;
  let lastOp = -Infinity;
  let suspended = false;
  let wakeWaiters: (() => void)[] = [];
  let job: OverviewJob | undefined;
  let petLane: PetLane | undefined;
  let overviewFinished = false;
  let lastHeartbeat = -Infinity;
  let continuation: {
    goal: AnalysisGoal;
    work?: Generator<AnalysisResult | undefined, AnalysisResult>;
    result?: AnalysisResult;
    op: number;
    running: boolean;
    pause: boolean;
    revision: number;
    leader?: CapeRoute;
    rounds: RecommendationRounds;
  } | undefined;
  const pausedSearches = new Map<string, NonNullable<typeof continuation>>();

  function wake(): void {
    for (const resolve of wakeWaiters.splice(0)) resolve();
  }

  function waitForWake(): Promise<void> {
    // The web bundle targets ES2022, before Promise.withResolvers.
    return new Promise((resolve) => { wakeWaiters.push(resolve); });
  }

  function heartbeat(id: number, emit: (msg: WorkerResponse) => void): void {
    const time = now();
    if (time - lastHeartbeat >= 1_000) {
      lastHeartbeat = time;
      emit({ type: "heartbeat", id });
    }
  }

  async function runAnalysis(
    id: number,
    generation: number,
    current: NonNullable<typeof continuation>,
    emit: (msg: WorkerResponse) => void
  ): Promise<void> {
    const op = current.op;
    let publishedRound = current.rounds.round;
    const publish = (status: "running" | "paused" | "complete", stable = false) => {
      const result = encodeAnalysisResult(current.result, status);
      emit({
        type: "analysis", id, op, goal: current.goal, status,
        revision: ++current.revision, round: current.rounds.round,
        ...(result === undefined ? {} : { result }),
        ...(status === "paused" ? { pausedBy: "cancel" as const } : {}),
        ...(stable ? { stable: true } : {}),
      });
    };
    const valid = () => generation === runGeneration && continuation === current && current.op === op;
    const instructions = () => {
      const result = current.result;
      if (!result) return undefined;
      if (result.kind === "supplies") {
        const leader = result.options[0];
        return leader && !leader.blockedBy && leader.steps.length > 0
          ? actionableInstructions(leader) : undefined;
      }
      // The generator compares 99 and 120 sequentially. A completed first
      // target alone must not stop the unfinished second target.
      if (result.targets.length < 2) return undefined;
      const targets = result.targets.flatMap((target) => {
        const best = target.stretches[0];
        return best ? [{ level: target.level, best }] : [];
      });
      return targets.length > 0 ? actionableInstructions(targets) : undefined;
    };

    publish("running");
    try {
      for (;;) {
        await yieldToEventLoop();
        if (!valid()) return;
        if (current.pause) {
          current.running = false;
          publish("paused");
          wake();
          return;
        }
        if (suspended) {
          await waitForWake();
          continue;
        }
        if (!job) {
          if (overviewFinished) throw new Error("The overview could not be loaded.");
          await waitForWake();
          continue;
        }
        const methodsReady = job.methodsReady;
        const ready = methodsReady && (current.goal.kind !== "supplies" || job.suppliesReady);
        if (!ready) {
          if (current.goal.kind === "supplies") job.prioritizeSupplies();
          if (overviewFinished) throw new Error("Method indexing did not finish; analysis is unavailable.");
          await waitForWake();
          continue;
        }
        current.work ??= job.analysis(current.goal);
        heartbeat(id, emit);
        const start = now();
        let done = false;
        let changed = false;
        for (let steps = 0; steps < MAX_STEPS_PER_SLICE; steps++) {
          const next = current.work.next();
          if (next.value !== undefined) {
            current.result = next.value;
            if (next.value.kind === "skill") {
              changed = true;
            } else {
              const leader = next.value.options[0];
              // The supply generator reuses immutable routes until a new
              // winner replaces one. Don't stringify its full step history.
              if (leader !== current.leader) {
                current.leader = leader;
                changed = true;
              }
            }
          }
          if (next.done) {
            done = true;
            break;
          }
          if (changed || now() - start >= SLICE_MS) break;
        }
        const stable = current.rounds.charge(Math.max(0, now() - start), instructions);
        if (!valid()) return;
        if (done || stable) {
          current.running = false;
          continuation = undefined;
          pausedSearches.delete(analysisGoalKey(current.goal));
          publish("complete", !done && stable);
          wake();
          return;
        }
        if (changed || current.rounds.round !== publishedRound) {
          publishedRound = current.rounds.round;
          publish("running");
        }
      }
    } catch (err) {
      if (!valid()) return;
      continuation = undefined;
      pausedSearches.delete(analysisGoalKey(current.goal));
      wake();
      emit({ type: "error", id, op, message: err instanceof Error ? err.message : String(err) });
    }
  }

  async function runEstimate(
    req: RunEstimateRequest,
    generation: number,
    emit: (msg: WorkerResponse) => void
  ): Promise<void> {
    const { id, rawSave, config, catalogUrl } = req;
    emit({ type: "stage", id, message: "Decoding save…" });
    const parsed = decodeSave(rawSave);
    emit({ type: "stage", id, message: "Loading static v1.3.1 catalog…" });
    const catalog = await loadCatalogWithRetry(catalogUrl, fetchImpl);
    if (generation !== runGeneration) return;
    while (suspended && generation === runGeneration) await waitForWake();
    if (generation !== runGeneration) return;

    const startedAt = now();
    let clockValue = startedAt;
    let clockStarted: number | undefined = startedAt;
    const activeNow = () => clockValue + (clockStarted === undefined ? 0 : Math.max(0, now() - clockStarted));
    const stopClock = () => {
      if (clockStarted !== undefined) {
        clockValue += Math.max(0, now() - clockStarted);
        clockStarted = undefined;
      }
    };
    const startClock = () => { if (clockStarted === undefined) clockStarted = now(); };
    const workDeadline = startedAt + SIMULATION_WORK_LIMIT_MS;
    emit({ type: "simulationStart", id, deadlineEpochMs: performance.timeOrigin + startedAt + SIMULATION_LIMIT_MS });
    emit({ type: "stage", id, message: "Reconstructing completion snapshot…" });
    const snapshot = buildSnapshotFromSave(parsed, catalog);
    const summary = toSnapshotSummary(parsed, snapshot);
    const names = buildDisplayNameMaps(snapshot, catalog);
    emit({ type: "stage", id, message: "Simulating baseline completion plan…" });
    const currentJob = createOverviewJob(snapshot, config, workDeadline, activeNow);
    job = currentJob;
    const nextSlotCost = snapshot.shopCatalog?.find((entry) => entry.id === "melvorD:Extra_Bank_Slot")?.gpCost;
    const bankAdviceFor = (activeGpPerHour?: number) => computeBankSlotAdvice(parsed, {
      nextShopSlotCostGp: nextSlotCost,
      activeGpPerHour,
      currentGp: snapshot.gp,
      cartographyPois: catalog.cartographyPois,
    });
    let revision = 0;
    let bankRate: number | undefined;
    let bankAdvice = bankAdviceFor();
    emit({ type: "baseline", id, revision: ++revision, ...currentJob.snapshot(), plan: currentJob.initialPlan,
      snapshot: summary, bankAdvice, names });
    stopClock();
    wake();

    let initialDone = false;
    let observedRevision = currentJob.revision;
    let ownsPets = false;
    let petRevision = -1;
    // Prepare at most one independent index. No scan starts until the primary
    // has explicitly handed off the pet cursor, and no overview is duplicated.
    petLane = createPetLane(req, wake);
    const publication = () => {
      const result = currentJob.snapshot();
      if (ownsPets && petLane) {
        result.phases.pets = petLane.done
          ? petLane.result?.searchStopped ? "partial" : "complete"
          : "running";
        result.plan.petFarms = petLane.result;
        if (!petLane.done) result.plan.advicePending = true;
      }
      // Price the slot only from a funded, settled active route. A tax tick is
      // not a continuous source of income, and the baseline is not a GP ranking.
      const rate = result.phases.gp === "complete" ? result.plan.gpComparison?.active?.gpPerHour : undefined;
      if (bankRate === rate) return result;
      bankRate = rate;
      bankAdvice = bankAdviceFor(rate);
      return { ...result, bankAdvice };
    };
    for (;;) {
      await yieldToEventLoop();
      if (generation !== runGeneration) return;
      if (suspended) {
        await waitForWake();
        continue;
      }
      if (petLane?.failed) {
        petLane.close();
        petLane = undefined;
        if (ownsPets) currentJob.returnPets();
        ownsPets = false;
      } else if (petLane?.ready && !ownsPets && currentJob.methodsReady) {
        // Keep working while the helper indexes. Hand off only if the primary
        // has not started the scan by the time the helper is ready.
        if (currentJob.takePets()) {
          ownsPets = true;
          petLane.start();
        } else {
          petLane.close();
          petLane = undefined;
        }
      }
      if (ownsPets && petLane && petRevision !== petLane.revision) {
        petRevision = petLane.revision;
        emit({ type: "overview", id, revision: ++revision, result: publication() });
      }
      if (initialDone && !currentJob.canRefine && ownsPets && !petLane?.done) {
        heartbeat(id, emit);
        await waitForWake();
        continue;
      }
      // A focused search owns the worker once its prerequisites are ready. Until then
      // the overview keeps advancing, with GP prioritized for a supply request.
      if (continuation?.running && currentJob.methodsReady &&
          (continuation.goal.kind !== "supplies" || currentJob.suppliesReady)) {
        wake();
        await waitForWake();
        continue;
      }
      if (continuation?.running && continuation.goal.kind === "supplies") currentJob.prioritizeSupplies();
      heartbeat(id, emit);
      startClock();
      let done: boolean;
      try {
        if (!initialDone) {
          done = currentJob.stepBatch(Math.min(SLICE_MS, Math.max(0, workDeadline - activeNow())));
          if (done) initialDone = true;
        } else {
          done = !currentJob.canRefine || currentJob.refineBatch(SLICE_MS);
        }
      } finally {
        stopClock();
      }
      if (generation !== runGeneration) return;
      wake();
      if (currentJob.revision !== observedRevision || (initialDone && done)) {
        observedRevision = currentJob.revision;
        if (!initialDone || currentJob.canRefine || (ownsPets && !petLane?.done)) {
          emit({ type: "overview", id, revision: ++revision, result: publication() });
        }
      }
      if (initialDone && done && !currentJob.canRefine && (!ownsPets || petLane?.done)) {
        const result = publication();
        petLane?.close();
        petLane = undefined;
        overviewFinished = true;
        emit({ type: "complete", id, revision: ++revision, ...result, snapshot: summary,
          bankAdvice, names });
        wake();
        return;
      }
    }
  }

  return {
    async handle(req, emit) {
      const generation = req.type === "run" ? ++runGeneration : runGeneration;
      try {
        switch (req.type) {
          case "run":
            petLane?.close();
            petLane = undefined;
            runId = req.id;
            job = undefined;
            overviewFinished = false;
            continuation = undefined;
            pausedSearches.clear();
            lastOp = -Infinity;
            lastHeartbeat = -Infinity;
            suspended = false;
            wake();
            await runEstimate(req, generation, emit);
            return;
          case "suspend":
            if (req.id === runId) {
              suspended = req.paused;
              petLane?.suspend(suspended);
              wake();
            }
            return;
          case "pause":
            if (req.id === runId && continuation?.running && req.op === continuation.op) {
              continuation.pause = true;
              wake();
            }
            return;
          case "analyze":
          case "resume": {
            if (req.id !== runId || req.op <= lastOp) return;
            lastOp = req.op;
            if (continuation?.running && !continuation.pause) {
              emit({ type: "error", id: req.id, op: req.op, message: "An analysis is already running." });
              return;
            }
            // A new request may immediately follow cancel, before the old
            // coroutine has had its next turn to acknowledge that pause.
            if (continuation?.pause) continuation.running = false;
            if (req.type === "analyze") {
              continuation = pausedSearches.get(analysisGoalKey(req.goal)) ?? {
                goal: req.goal, op: req.op, running: true, pause: false,
                revision: 0, rounds: new RecommendationRounds(),
              };
              continuation.op = req.op;
              continuation.running = true;
              continuation.pause = false;
              continuation.revision = 0;
              pausedSearches.set(analysisGoalKey(req.goal), continuation);
            } else {
              if (!continuation) throw new Error("There is no paused analysis to resume.");
              continuation.op = req.op;
              continuation.running = true;
              continuation.pause = false;
              continuation.revision = 0;
            }
            wake();
            await runAnalysis(req.id, generation, continuation, emit);
            return;
          }
        }
      } catch (err) {
        if (generation !== runGeneration) return;
        if (req.type === "run") {
          petLane?.close();
          petLane = undefined;
          overviewFinished = true;
        }
        if (req.type !== "run" && req.type !== "suspend") {
          if (continuation && continuation.op !== req.op) return;
          continuation = undefined;
        }
        wake();
        emit({ type: "error", id: req.id,
          ...(req.type === "run" || req.type === "suspend" ? {} : { op: req.op }),
          message: err instanceof Error ? err.message : String(err) });
      }
    },
  };
}

// Worker global bootstrap (no-op when imported directly in Vitest).
const workerGlobal = globalThis as unknown as {
  onmessage?: ((ev: MessageEvent<WorkerRequest | PetLaneRequest>) => void) | null;
  postMessage?: (msg: WorkerResponse | PetLaneResponse) => void;
};
if (typeof workerGlobal.postMessage === "function" && typeof document === "undefined") {
  let primary: EstimateWorker | undefined;
  let pets: ((request: PetLaneRequest) => void) | undefined;
  const emit = (msg: WorkerResponse | PetLaneResponse) => workerGlobal.postMessage!(msg);
  workerGlobal.onmessage = ({ data }) => {
    if (data.type === "pet-lane") {
      pets ??= createPetLaneHandler(loadCatalogWithRetry, emit);
      pets(data);
    } else {
      primary ??= createEstimateWorker();
      void primary.handle(data, emit);
    }
  };
}
