import {
  createCompletionPlanJob,
  type CompletionSnapshot,
} from "@melvor-idle-mods/estimator-core";
import { computeBankSlotAdvice } from "../advice/bank-slot.ts";
import type { CapeCatalogV2 } from "../save/catalog-capture.ts";
import { decodeSave, type ParsedSaveFile } from "../save/decode.ts";
import { buildSnapshotFromSave } from "../save/game-adapter.ts";
import type {
  DisplayNameMaps,
  RunEstimateRequest,
  SnapshotSummary,
  WorkerResponse,
} from "./protocol.ts";

const EXPECTED_CATALOG_FORMAT = "cape-catalog-v2";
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

export async function runEstimatePipeline(
  req: RunEstimateRequest,
  emit: (msg: WorkerResponse) => void,
  fetchImpl: typeof fetch = fetch
): Promise<void> {
  const { id, rawSave, config, catalogUrl } = req;
  try {
    emit({ type: "stage", id, message: "Decoding save…" });
    const parsed = decodeSave(rawSave);

    emit({ type: "stage", id, message: "Loading static v1.3.1 catalog…" });
    const catalog = await loadCatalogWithRetry(catalogUrl, fetchImpl);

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
        message: `Evaluating unlock roadmap (batch ${batch})…`,
        batch,
      });
      // Yield briefly inside the worker so messages flush promptly to the main thread.
      await new Promise<void>((resolve) => {
        setTimeout(resolve, 0);
      });
      done = job.stepBatch(12);
    }

    const finalPlan = job.finalize();
    const finalBankAdvice = computeBankSlotAdvice(parsed, {
      nextShopSlotCostGp: nextSlotCost,
      activeGpPerHour: finalPlan.economySummary?.activeGpPerHour,
      passiveGpPerHour: finalPlan.economySummary?.passiveGpPerHour,
      currentGp: snapshot.gp,
      cartographyPois: catalog.cartographyPois,
    });

    emit({
      type: "complete",
      id,
      plan: finalPlan,
      snapshot: summary,
      bankAdvice: finalBankAdvice,
      names,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    emit({ type: "error", id, message });
  }
}

// Worker global bootstrap (no-op when imported directly in Vitest).
const workerGlobal = globalThis as unknown as {
  onmessage?: ((ev: MessageEvent<RunEstimateRequest>) => void) | null;
  postMessage?: (msg: WorkerResponse) => void;
  Window?: unknown;
};
if (typeof workerGlobal.postMessage === "function" && typeof document === "undefined") {
  workerGlobal.onmessage = (ev: MessageEvent<RunEstimateRequest>) => {
    const req = ev.data;
    if (!req || req.type !== "run") return;
    void runEstimatePipeline(req, (msg) => workerGlobal.postMessage!(msg));
  };
}
