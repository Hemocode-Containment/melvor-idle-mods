import type {
  AnalysisGoal,
  AnalysisResult,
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

/** Starts a new analysis with a deadline measured from browser dispatch. */
export interface AnalyzeRequest {
  type: "analyze";
  id: number;
  op: number;
  goal: AnalysisGoal;
  deadlineEpochMs: number;
}

/** Continues the paused analysis with a fresh deadline and operation token. */
export interface ResumeRequest {
  type: "resume";
  id: number;
  op: number;
  deadlineEpochMs: number;
}

/** Pauses the active operation at the end of its current slice. */
export interface PauseRequest {
  type: "pause";
  id: number;
  op: number;
}

export type WorkerRequest = RunEstimateRequest | AnalyzeRequest | ResumeRequest | PauseRequest;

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

interface OverviewEnvelope extends OverviewResult {
  id: number;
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
  result: OverviewResult;
}

export interface CompleteMessage extends OverviewEnvelope {
  type: "complete";
}

/** Current operation status and any cumulative findings for its goal. */
export interface AnalysisMessage {
  type: "analysis";
  id: number;
  op: number;
  goal: AnalysisGoal;
  status: "running" | "paused" | "complete";
  result?: AnalysisResult;
  pausedBy?: "cancel" | "time";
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
  | BaselineMessage
  | OverviewMessage
  | CompleteMessage
  | AnalysisMessage
  | ErrorMessage;
