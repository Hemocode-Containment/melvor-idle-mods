import type { AnalysisGoal, AnalysisResult, CompletionSnapshot, EstimatorConfig, OverviewResult } from '../../../estimator-core/src/types.ts';
import type { CurrentMethods } from '../../../estimator-core/src/current-methods.ts';
import type { CapeCatalogV2 } from '../save/catalog-capture.ts';
import type { ParsedSaveFile } from '../save/decode.ts';
import type { BankSlotRecommendation } from '../advice/bank-slot.ts';

export type Checkpoint = 'fresh' | 'economy' | 'combat';
export interface State {
  base: Checkpoint;
  /** Every change from the control, printed alongside the measured values. */
  changes?: string;
  prepare?: (save: ParsedSaveFile, catalog: CapeCatalogV2) => void;
  /** Throw for a broken setup. Return a reason only for a verified adapter loss. */
  verify?: (snapshot: CompletionSnapshot, save: ParsedSaveFile) => string | void;
  manual?: boolean;
}
export type Phase = keyof OverviewResult['phases'] | 'max' | 'bank';
export interface Context {
  snapshot: CompletionSnapshot;
  save: ParsedSaveFile;
  catalog: CapeCatalogV2;
  config: EstimatorConfig;
  methods: CurrentMethods;
  timed: OverviewResult;
  /** Separately completed phases; use these only as focused, not timed, results. */
  focused: Partial<OverviewResult['plan']>;
  bank: BankSlotRecommendation;
  focusedBank?: BankSlotRecommendation;
  focusedSkills?: OverviewResult['skills'];
  analysis: (goal: AnalysisGoal) => AnalysisResult | undefined;
  adapterLoss?: string;
}
export interface Observation {
  /** Measured guide-side values, actual eligibility, setup, units and conditional limits. */
  result: string;
  /** Actual relevant visible choice (or explicit absence), not a forced method. */
  planner: string;
  /** Additional focused or direct comparison and decision implications. */
  comparison?: string;
  /** A measured tradeoff can matter even when a separate part of the claim is blocked. */
  cost?: string;
  issue?: 'safety' | 'invalid' | 'cost' | 'coverage' | 'evidence' | 'inconclusive';
  /** Specific unresolved input or discrepancy and next action. */
  reason?: string;
}
export interface Variant {
  label: string;
  state: State;
  measure: (context: Context) => Observation;
}
export interface Claim {
  id: `${string}:${string}`;
  section: string;
  claim: string;
  assumptions: string;
  output: string;
  code: string;
  phases: Phase[];
  variants: Variant[];
  /** Unsupported part of a decision or sequence. Required for zero variants. */
  blocker?: string;
  evidence?: string;
  related?: string[];
}
export interface Note {
  stem: string;
  claims: Claim[];
  exclusions?: { section: string; reason: string }[];
}
