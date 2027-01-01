import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { serialize } from 'node:v8';
import { gunzipSync } from 'node:zlib';
import { createOverviewJob, xpForLevel, type CompletionSnapshot, type EstimatorConfig } from '@melvor-idle-mods/estimator-core';
import type { CapeCatalogV2 } from '../save/catalog-capture.ts';
import { readCheckpoint } from '../save/checkpoints/read.ts';
import { decodeSave, type ParsedSaveFile } from '../save/decode.ts';
import { buildSnapshotFromSave } from '../save/game-adapter.ts';
import { SIMULATION_WORK_LIMIT_MS } from '../worker/protocol.ts';
import type { Checkpoint, Claim, State, Variant } from './model.ts';

export interface Trial {
  claim: Claim;
  variant: Variant;
}

export interface Scenario {
  save: ParsedSaveFile;
  config: EstimatorConfig;
  trials: Trial[];
}

export const webConfig: EstimatorConfig = {
  enabled: true, allowManualBossClears: true, dailyUptimeHours: 24,
  defaultHintMetric: 'netTimeSaved', roadmapOrder: 'netTimeSaved', simulationFidelity: 'full',
};

/** Seed a whole-XP control above the strict threshold; a fresh level 1 starts at zero. */
export function startingXp(level: number): number {
  return level === 1 ? 0 : xpForLevel(level) + 1;
}

export function loadCatalog(): CapeCatalogV2 {
  const data = readFileSync('packages/web/static/catalog.json.gz.b64', 'utf8');
  const catalog: CapeCatalogV2 = JSON.parse(gunzipSync(Buffer.from(data, 'base64')).toString('utf8'));
  if (catalog.format !== 'cape-catalog-v2') throw Error('Unexpected catalog format');
  return catalog;
}

export function identify<T>({ claim, variant }: Trial, action: () => T): T {
  try {
    return action();
  } catch (cause) {
    throw Error(`${claim.id} [${variant.label}]: ${cause instanceof Error ? cause.message : String(cause)}`, { cause });
  }
}

/** Group by the complete input, not by an experiment label or an approximation of the save. */
export function scenarios(claims: Claim[], catalog: CapeCatalogV2) {
  const fixtures = new Map<Checkpoint, ParsedSaveFile>();
  const grouped = new Map<string, Scenario>();
  const states = new Map<State, Scenario>();
  function prepare(state: State): Scenario {
    let control = fixtures.get(state.base);
    if (!control) {
      control = decodeSave(readCheckpoint(state.base));
      fixtures.set(state.base, control);
    }
    const save = state.prepare ? structuredClone(control) : control;
    state.prepare?.(save, catalog);
    const config = { ...webConfig, allowManualBossClears: state.manual ?? true };
    const key = createHash('sha256').update(serialize([save, config])).digest('hex');
    let scenario = grouped.get(key);
    if (!scenario) {
      scenario = { save, config, trials: [] };
      grouped.set(key, scenario);
    }
    states.set(state, scenario);
    return scenario;
  }
  for (const claim of claims) for (const variant of claim.variants) {
    const trial = { claim, variant };
    identify(trial, () => (states.get(variant.state) ?? prepare(variant.state)).trials.push(trial));
  }
  return [...grouped.values()];
}

export const now = () => performance.now();

/** Start the shared worker budget before reconstruction. Zero settles without starting another phase. */
export function overview(reconstruct: () => CompletionSnapshot, config: EstimatorConfig, clock = now) {
  const deadline = clock() + SIMULATION_WORK_LIMIT_MS;
  const snapshot = reconstruct();
  if (!snapshot.isSupportedMode) throw Error(snapshot.unsupportedReason ?? 'Unsupported checkpoint mode');
  const job = createOverviewJob(snapshot, config, deadline, clock);
  while (!job.stepBatch(Math.max(0, Math.min(12, deadline - clock())))) { /* cooperative worker slices */ }
  return { snapshot, job, timed: job.snapshot() };
}

export function reconstructScenario({ save, config }: Scenario, catalog: CapeCatalogV2) {
  return overview(() => buildSnapshotFromSave(save, catalog), config);
}
