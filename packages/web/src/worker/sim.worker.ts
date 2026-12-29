import {
  createOverviewJob,
  type AnalysisGoal,
  type AnalysisResult,
  type CompletionSnapshot,
  type OverviewJob,
  type OverviewResult,
} from "@melvor-idle-mods/estimator-core";
import { computeBankSlotAdvice } from "../advice/bank-slot.ts";
import type { CapeCatalogV2 } from "../save/catalog-capture.ts";
import { decodeSave, type ParsedSaveFile } from "../save/decode.ts";
import { buildSnapshotFromSave } from "../save/game-adapter.ts";
import {
  SIMULATION_LIMIT_MS,
  SIMULATION_WORK_LIMIT_MS,
  type DisplayNameMaps,
  type RunEstimateRequest,
  type SnapshotSummary,
  type WorkerRequest,
  type WorkerResponse,
} from "./protocol.ts";

const EXPECTED_CATALOG_FORMAT = "cape-catalog-v2";
const SLICE_MS = 12;
const ROUTES_CHECKPOINT_INTERVAL_MS = 250;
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
    passiveSlotUnlocked: Boolean(snapshot.combat.passiveSlotUnlocked),
  };
}

/** Yields briefly so posted messages flush before the next synchronous batch of work. */
function yieldToEventLoop(): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, 0);
  });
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
  let completedJob: OverviewJob | undefined;
  let lastOp = -Infinity;
  let continuation: {
    goal: AnalysisGoal;
    work: Generator<AnalysisResult | undefined, AnalysisResult>;
    result?: AnalysisResult;
    op: number;
    running: boolean;
    pause: boolean;
  } | undefined;

  async function runAnalysis(
    id: number,
    generation: number,
    current: NonNullable<typeof continuation>,
    deadlineEpochMs: number,
    emit: (msg: WorkerResponse) => void
  ): Promise<void> {
    const op = current.op;
    const deadline = Math.min(
      deadlineEpochMs - performance.timeOrigin - (SIMULATION_LIMIT_MS - SIMULATION_WORK_LIMIT_MS),
      now() + SIMULATION_WORK_LIMIT_MS
    );
    const publish = (status: "running" | "paused" | "complete", pausedBy?: "cancel" | "time") => {
      emit({ type: "analysis", id, op, goal: current.goal, status,
        ...(current.result === undefined ? {} : { result: current.result }),
        ...(pausedBy === undefined ? {} : { pausedBy }) });
    };

    publish("running");
    for (;;) {
      await yieldToEventLoop();
      if (generation !== runGeneration || continuation !== current || current.op !== op) return;
      if (current.pause || now() >= deadline) {
        current.running = false;
        publish("paused", current.pause ? "cancel" : "time");
        return;
      }
      const sliceEnd = Math.min(now() + SLICE_MS, deadline);
      do {
        const next = current.work.next();
        if (next.value !== undefined) current.result = next.value;
        if (next.done) {
          continuation = undefined;
          publish("complete");
          return;
        }
        if (next.value !== undefined) {
          publish("running");
          break;
        }
      } while (generation === runGeneration && continuation === current && current.op === op &&
        !current.pause && now() < sliceEnd);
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
    const startedAt = now();
    const workDeadline = startedAt + SIMULATION_WORK_LIMIT_MS;
    emit({
      type: "simulationStart",
      id,
      deadlineEpochMs: performance.timeOrigin + startedAt + SIMULATION_LIMIT_MS,
    });

    emit({ type: "stage", id, message: "Reconstructing completion snapshot…" });
    const snapshot = buildSnapshotFromSave(parsed, catalog);
    const summary = toSnapshotSummary(parsed, snapshot);
    const names = buildDisplayNameMaps(snapshot, catalog);

    emit({ type: "stage", id, message: "Simulating baseline completion plan…" });
    const job = createOverviewJob(snapshot, config, workDeadline, now);
    const nextSlotCost = snapshot.shopCatalog?.find(
      (entry) => entry.id === "melvorD:Extra_Bank_Slot"
    )?.gpCost;
    const bankAdviceFor = (plan: OverviewResult["plan"]) => computeBankSlotAdvice(parsed, {
      nextShopSlotCostGp: nextSlotCost,
      activeGpPerHour: plan.economySummary?.activeGpPerHour,
      passiveGpPerHour: plan.economySummary?.passiveGpPerHour,
      currentGp: snapshot.gp,
      cartographyPois: catalog.cartographyPois,
    });

    emit({
      type: "baseline",
      id,
      ...job.snapshot(),
      plan: job.initialPlan,
      snapshot: summary,
      bankAdvice: bankAdviceFor(job.initialPlan),
      names,
    });

    let lastRouteCheckAt = 0;
    let publishedTargets = 0;
    for (;;) {
      await yieldToEventLoop();
      if (generation !== runGeneration) return;
      const previousPhase = job.activePhase;
      const remaining = workDeadline - now();
      // A zero slice settles an expired job without advancing any searches.
      if (job.stepBatch(Math.min(SLICE_MS, Math.max(0, remaining)))) break;

      const activePhase = job.activePhase;
      const transitioned = previousPhase !== activePhase;
      if (activePhase === "routes") {
        const checkpointAt = now();
        if (!transitioned && checkpointAt - lastRouteCheckAt < ROUTES_CHECKPOINT_INTERVAL_MS) continue;
        lastRouteCheckAt = checkpointAt;
        const result = job.snapshot();
        // Reached targets are present from the baseline, so growth counts only settled previews.
        const targets = result.skills.reduce((count, row) => count + row.targets.length, 0);
        if (transitioned || targets > publishedTargets) {
          publishedTargets = targets;
          emit({ type: "overview", id, result });
        }
      } else if (transitioned) {
        emit({ type: "overview", id, result: job.snapshot() });
      }
    }

    const result = job.snapshot();
    const bankAdvice = bankAdviceFor(result.plan);
    completedJob = job;
    emit({ type: "complete", id, ...result, snapshot: summary, bankAdvice, names });
  }

  return {
    async handle(req, emit) {
      const generation = req.type === "run" ? ++runGeneration : runGeneration;
      try {
        switch (req.type) {
          case "run":
            runId = req.id;
            completedJob = undefined;
            continuation = undefined;
            lastOp = -Infinity;
            await runEstimate(req, generation, emit);
            return;
          case "pause":
            if (req.id === runId && continuation?.running && req.op === continuation.op) {
              continuation.pause = true;
            }
            return;
          case "analyze":
          case "resume": {
            if (req.id !== runId || req.op <= lastOp) return;
            if (continuation?.running) {
              emit({ type: "error", id: req.id, op: req.op, message: "An analysis is already running." });
              return;
            }
            lastOp = req.op;
            if (req.type === "analyze") {
              continuation = undefined;
              if (!completedJob) throw new Error("Load a save and finish the overview before starting analysis.");
              continuation = {
                goal: req.goal,
                work: completedJob.analysis(req.goal),
                op: req.op,
                running: true,
                pause: false,
              };
            } else {
              if (!continuation) throw new Error("There is no paused analysis to resume.");
              continuation.op = req.op;
              continuation.running = true;
              continuation.pause = false;
            }
            await runAnalysis(req.id, generation, continuation, req.deadlineEpochMs, emit);
            return;
          }
        }
      } catch (err) {
        if (generation !== runGeneration) return;
        if (req.type !== "run") {
          if (continuation && continuation.op !== req.op) return;
          continuation = undefined;
        }
        emit({ type: "error", id: req.id,
          ...(req.type === "run" ? {} : { op: req.op }),
          message: err instanceof Error ? err.message : String(err) });
      }
    },
  };
}

// Worker global bootstrap (no-op when imported directly in Vitest).
const workerGlobal = globalThis as unknown as {
  onmessage?: ((ev: MessageEvent<WorkerRequest>) => void) | null;
  postMessage?: (msg: WorkerResponse) => void;
};
if (typeof workerGlobal.postMessage === "function" && typeof document === "undefined") {
  const worker = createEstimateWorker();
  workerGlobal.onmessage = (ev: MessageEvent<WorkerRequest>) => {
    void worker.handle(ev.data, (msg) => workerGlobal.postMessage!(msg));
  };
}
