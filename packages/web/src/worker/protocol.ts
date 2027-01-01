import type {
  AnalysisGoal,
  AnalysisResult,
  CapeRoute,
  CapeStep,
  EstimatorConfig,
  OverviewResult,
} from "@melvor-idle-mods/estimator-core";
import type { BankSlotRecommendation } from "../advice/bank-slot.ts";

export const SIMULATION_LIMIT_MS = 60_000;
export const SIMULATION_WORK_LIMIT_MS = SIMULATION_LIMIT_MS - 1_000;

/** Stable display key for the finding associated with a goal. */
export function analysisGoalKey(goal: AnalysisGoal): string {
  return goal.kind === "skill"
    ? `skill:${goal.skillId}`
    : `supplies:${goal.skillId}:${goal.level}:${goal.methodId}`;
}

export interface SnapshotSummary {
  characterName: string;
  gp: number;
  slayerCoins: number;
  gamemodeId: string;
  gamemodeName: string;
  isHardcore: boolean;
  hasExpansionsActive: boolean;
  /** Excluded shortcuts, not evidence against a complete Base Game route. */
  unavailableDetours?: string[];
  passiveSlotUnlocked: boolean;
}

export interface DisplayNameMaps {
  skills: Record<string, string>;
  dungeons: Record<string, string>;
  monsters: Record<string, string>;
  items: Record<string, string>;
  slayerAreas: Record<string, string>;
}

export interface RunEstimateRequest {
  type: "run";
  id: number;
  rawSave: string;
  config: EstimatorConfig;
  catalogUrl: string;
}

/** Focus a recommendation as soon as its inputs are available. */
export interface AnalyzeRequest {
  type: "analyze";
  id: number;
  op: number;
  goal: AnalysisGoal;
}

/** Continue the paused search and its active-time round under a new operation token. */
export interface ResumeRequest {
  type: "resume";
  id: number;
  op: number;
}

/** Pauses the active operation at the end of its current slice. */
export interface PauseRequest {
  type: "pause";
  id: number;
  op: number;
}

/** Park all work for this save, independently of a focused operation's pause. */
export interface SuspendRequest {
  type: "suspend";
  id: number;
  paused: boolean;
}

export type WorkerRequest = RunEstimateRequest | AnalyzeRequest | ResumeRequest | PauseRequest | SuspendRequest;

export interface StageMessage {
  type: "stage";
  id: number;
  op?: number;
  message: string;
  batch?: number;
}

export interface SimulationStartMessage {
  type: "simulationStart";
  id: number;
  deadlineEpochMs: number;
}

export interface HeartbeatMessage {
  type: "heartbeat";
  id: number;
}

interface OverviewEnvelope extends OverviewResult {
  id: number;
  revision?: number;
  snapshot: SnapshotSummary;
  bankAdvice: BankSlotRecommendation;
  names: DisplayNameMaps;
}

export interface BaselineMessage extends OverviewEnvelope {
  type: "baseline";
}

export interface OverviewMessage {
  type: "overview";
  id: number;
  revision?: number;
  result: OverviewResult & { bankAdvice?: BankSlotRecommendation };
}

export interface CompleteMessage extends OverviewEnvelope {
  type: "complete";
}

/** One shared step table per message, never a reference to another operation or revision. */
interface IndexedSupplies {
  kind: "indexedSupplies";
  options: (Omit<CapeRoute, "steps"> & { steps: number[] })[];
  stepTable: CapeStep[];
  reason?: string;
}

/** Ledger branches can share setup even when a merge changed the duration or final level. */
function sameStep(a: CapeStep, b: CapeStep): boolean {
  for (const name in a) {
    const key = name as keyof CapeStep;
    if (!Object.is(a[key], b[key]) || !Object.hasOwn(b, key)) return false;
  }
  for (const key in b) if (!Object.hasOwn(a, key)) return false;
  return true;
}

/** Keep live updates small and send repeated preparation steps only once on pause or completion. */
export function encodeAnalysisResult(
  result: AnalysisResult | undefined,
  status: AnalysisMessage["status"],
): AnalysisMessage["result"] {
  if (result?.kind !== "supplies") return result;
  if (status === "running") return { ...result, options: result.options.slice(0, 1) };
  if (result.options.length <= 5) return result;

  // Materializing a route copies its steps but retains the ledger's supplies arrays.
  // Use identity as a cheap candidate lookup, not as proof of step equality.
  const bySetup = new Map<string[], number>();
  const stepTable: CapeStep[] = [];
  let reused = false;
  const indexStep = (step: CapeStep): number => {
    const index = bySetup.get(step.supplies);
    if (index !== undefined && sameStep(stepTable[index]!, step)) {
      reused = true;
      return index;
    }
    bySetup.set(step.supplies, stepTable.length);
    return stepTable.push(step) - 1;
  };
  const options = result.options.map(route => ({ ...route, steps: route.steps.map(indexStep) }));
  return reused ? { ...result, kind: "indexedSupplies", options, stepTable } : result;
}

/** Restore the ordinary immutable routes before the dashboard receives a finding. */
export function decodeAnalysisResult(result: AnalysisMessage["result"]): AnalysisResult | undefined {
  if (result?.kind !== "indexedSupplies") return result;
  const { stepTable, options, ...rest } = result;
  return {
    ...rest, kind: "supplies",
    options: options.map(route => ({ ...route, steps: route.steps.map(index => stepTable[index]!) })),
  };
}

/** Running supply results contain only the leader. Paused and terminal results contain every option. */
export interface AnalysisMessage {
  type: "analysis";
  id: number;
  op: number;
  goal: AnalysisGoal;
  status: "running" | "paused" | "complete";
  result?: AnalysisResult | IndexedSupplies;
  revision?: number;
  round?: number;
  stable?: boolean;
  pausedBy?: "cancel";
}

export interface ErrorMessage {
  type: "error";
  id: number;
  op?: number;
  message: string;
}

export type WorkerResponse =
  | StageMessage
  | SimulationStartMessage
  | HeartbeatMessage
  | BaselineMessage
  | OverviewMessage
  | CompleteMessage
  | AnalysisMessage
  | ErrorMessage;
