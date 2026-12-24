import type {
  CompletionEstimatePlan,
  EstimatorConfig,
} from "@melvor-idle-mods/estimator-core";
import type { BankSlotRecommendation } from "../advice/bank-slot.ts";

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

export type WorkerRequest = RunEstimateRequest;

export interface StageMessage {
  type: "stage";
  id: number;
  message: string;
  batch?: number;
}

export interface BaselineMessage {
  type: "baseline";
  id: number;
  plan: CompletionEstimatePlan;
  snapshot: SnapshotSummary;
  bankAdvice: BankSlotRecommendation;
  names: DisplayNameMaps;
}

export interface CompleteMessage {
  type: "complete";
  id: number;
  plan: CompletionEstimatePlan;
  snapshot: SnapshotSummary;
  bankAdvice: BankSlotRecommendation;
  names: DisplayNameMaps;
}

export interface ErrorMessage {
  type: "error";
  id: number;
  message: string;
}

export type WorkerResponse =
  | StageMessage
  | BaselineMessage
  | CompleteMessage
  | ErrorMessage;
