import type {
  CompletionEstimatePlan,
  EstimatorConfig,
  SkillcapeSkillAdvice,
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

/** Searches one skill's deep routes from the last completed estimate; one search budget per request. */
export interface SkillRoutesRequest {
  type: "skillRoutes";
  id: number;
  skillId: string;
}

/** Continues the paused deep search with a fresh budget. */
export interface ResumeSkillRoutesRequest {
  type: "resumeSkillRoutes";
  id: number;
}

/** Stops slicing the running deep search at the end of its current slice. */
export interface PauseSkillRoutesRequest {
  type: "pauseSkillRoutes";
  id: number;
}

export type WorkerRequest =
  | RunEstimateRequest
  | SkillRoutesRequest
  | ResumeSkillRoutesRequest
  | PauseSkillRoutesRequest;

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

/** Result of one press of a skill's deep search: concluded routes, or the same search paused. */
export interface SkillRoutesMessage {
  type: "skillRoutes";
  id: number;
  skill: SkillcapeSkillAdvice;
  status: "paused" | "complete";
  /** Only present when a cancellation, rather than the search budget, paused the search. */
  pausedBy?: "cancel";
  slice: number;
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
  | SkillRoutesMessage
  | ErrorMessage;
