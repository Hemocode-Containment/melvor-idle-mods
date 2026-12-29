import {
  createCompletionPlanJob,
  type CompletionPlanJob,
  type CompletionSnapshot,
  type SkillcapeDeepSearchJob,
} from "@melvor-idle-mods/estimator-core";
import { computeBankSlotAdvice } from "../advice/bank-slot.ts";
import type { CapeCatalogV2 } from "../save/catalog-capture.ts";
import { decodeSave, type ParsedSaveFile } from "../save/decode.ts";
import { buildSnapshotFromSave } from "../save/game-adapter.ts";
import type {
  DisplayNameMaps,
  RunEstimateRequest,
  SnapshotSummary,
  WorkerRequest,
  WorkerResponse,
} from "./protocol.ts";

const EXPECTED_CATALOG_FORMAT = "cape-catalog-v2";
const SLICE_MS = 12;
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

interface CompletedRun {
  id: number;
  job: CompletionPlanJob;
  snapshot: CompletionSnapshot;
}

interface SkillSearch {
  skillId: string;
  skillName: string;
  slice: number;
  job: SkillcapeDeepSearchJob;
  paused: boolean;
  pauseRequested: boolean;
}

/**
 * One worker instance. The last completed estimate stays available for on-demand
 * deep searches; at most one search is running or paused.
 */
export function createEstimateWorker(fetchImpl: typeof fetch = fetch): EstimateWorker {
  let runGeneration = 0;
  let completed: CompletedRun | undefined;
  let search: SkillSearch | undefined;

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

    emit({ type: "stage", id, message: "Reconstructing completion snapshot…" });
    const snapshot = buildSnapshotFromSave(parsed, catalog);
    const summary = toSnapshotSummary(parsed, snapshot);
    const names = buildDisplayNameMaps(snapshot, catalog);

    emit({ type: "stage", id, message: "Simulating baseline completion plan…" });
    const job = createCompletionPlanJob(snapshot, config);
    const nextSlotCost = snapshot.shopCatalog?.find(
      (entry) => entry.id === "melvorD:Extra_Bank_Slot"
    )?.gpCost;
    const initialBankAdvice = computeBankSlotAdvice(parsed, {
      nextShopSlotCostGp: nextSlotCost,
      activeGpPerHour: job.initialPlan.economySummary?.activeGpPerHour,
      passiveGpPerHour: job.initialPlan.economySummary?.passiveGpPerHour,
      currentGp: snapshot.gp,
      cartographyPois: catalog.cartographyPois,
    });

    emit({
      type: "baseline",
      id,
      plan: job.initialPlan,
      snapshot: summary,
      bankAdvice: initialBankAdvice,
      names,
    });

    let done = false;
    let batch = 0;
    while (!done) {
      batch += 1;
      emit({
        type: "stage",
        id,
        message: `Evaluating unlock roadmap and current-save advice (batch ${batch})…`,
        batch,
      });
      await yieldToEventLoop();
      if (generation !== runGeneration) return;
      done = job.stepBatch(SLICE_MS);
    }

    const finalPlan = job.finalize();
    const finalBankAdvice = computeBankSlotAdvice(parsed, {
      nextShopSlotCostGp: nextSlotCost,
      activeGpPerHour: finalPlan.economySummary?.activeGpPerHour,
      passiveGpPerHour: finalPlan.economySummary?.passiveGpPerHour,
      currentGp: snapshot.gp,
      cartographyPois: catalog.cartographyPois,
    });

    completed = { id, job, snapshot };
    emit({
      type: "complete",
      id,
      plan: finalPlan,
      snapshot: summary,
      bankAdvice: finalBankAdvice,
      names,
    });
  }

  /** Runs one press of a deep search in batches until it concludes or pauses. */
  async function runSlice(
    state: SkillSearch,
    id: number,
    emit: (msg: WorkerResponse) => void
  ): Promise<void> {
    try {
      if (state.paused) {
        state.job.resume();
        state.paused = false;
      }
      state.slice += 1;
      emit({
        type: "stage",
        id,
        message: `Searching routes for ${state.skillName} (slice ${state.slice})…`,
      });
      for (;;) {
        await yieldToEventLoop();
        if (search !== state) return;
        const status = state.pauseRequested ? "running" : state.job.stepBatch(SLICE_MS);
        if (status === "running" && !state.pauseRequested) continue;
        const canceled = status === "running";
        if (canceled) state.job.pause();
        const skill = state.job.finalize();
        state.paused = status !== "done";
        state.pauseRequested = false;
        if (!state.paused) search = undefined;
        emit({
          type: "skillRoutes",
          id,
          skill,
          status: state.paused ? "paused" : "complete",
          ...(canceled ? { pausedBy: "cancel" as const } : {}),
          slice: state.slice,
        });
        return;
      }
    } catch (err) {
      if (search === state) search = undefined;
      throw err;
    }
  }

  return {
    async handle(req, emit) {
      const generation = req.type === "run" ? ++runGeneration : runGeneration;
      try {
        switch (req.type) {
          case "run":
            completed = undefined;
            search = undefined;
            await runEstimate(req, generation, emit);
            return;
          case "pauseSkillRoutes":
            if (completed?.id === req.id && search && !search.paused) search.pauseRequested = true;
            return;
          case "resumeSkillRoutes":
            if (completed?.id === req.id && search?.paused) await runSlice(search, req.id, emit);
            return;
          case "skillRoutes": {
            if (!completed || completed.id !== req.id) {
              emit({ type: "error", id: req.id, message: "Load a save before searching routes." });
              return;
            }
            const skill = completed.snapshot.skills[req.skillId];
            if (!skill) {
              emit({ type: "error", id: req.id, message: "That skill is not in this save." });
              return;
            }
            if (search && !search.paused) return;
            if (search?.skillId !== req.skillId) {
              search = {
                skillId: req.skillId,
                skillName: skill.name,
                slice: 0,
                job: completed.job.deepSearch(req.skillId),
                paused: false,
                pauseRequested: false,
              };
            }
            await runSlice(search, req.id, emit);
            return;
          }
        }
      } catch (err) {
        if (generation !== runGeneration) return;
        emit({ type: "error", id: req.id, message: err instanceof Error ? err.message : String(err) });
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
