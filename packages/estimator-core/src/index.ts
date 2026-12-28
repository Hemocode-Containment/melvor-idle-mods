export {
  buildStaticBaseCatalog,
  captureCompletionSnapshot,
  invalidateStaticCatalogCache,
  warmStaticCatalogCache,
  wasLastStaticCatalogCacheHit,
  type StaticBaseCatalog,
} from "./snapshot.ts";
export {
  buildCompletionEstimatePlan,
  createCompletionPlanJob,
  describeMasteryPlanSteps,
  type CompletionPlanJob,
} from "./planner.ts";
export { navigateToUnlockTarget } from "./navigate.ts";
export { DEFAULT_ESTIMATOR_CONFIG } from "./types.ts";
export type {
  CombatLoadoutSummaryEntry,
  CompletionEstimatePlan,
  CompletionSnapshot,
  EstimatorConfig,
  HintMetric,
  ModEffectSpec,
  NavTarget,
  SkillMasteryPlan,
  SimulationFidelity,
  TownHallAdvice,
  UnlockRecommendation,
  UnlockRoadmapStep,
} from "./types.ts";
export type { CombatXpSegment } from "./combat-sim.ts";
export {
  AFFLICTION,
  BLEED_ATTACKS,
  BLEED_GEAR,
  DOT_ATTACKS,
  DOT_GEAR,
  GEAR_EFFECTS,
  MONSTER_ATTACK_EFFECTS,
  MONSTER_SPECIAL_EFFECTS,
  MONSTER_SLOWS,
  PLAYER_ATTACK_EFFECTS,
  PLAYER_STUNS_AND_SLOWS,
  modifyInterval,
  xpForLevel,
  xpToLevel,
} from "./rates.ts";
