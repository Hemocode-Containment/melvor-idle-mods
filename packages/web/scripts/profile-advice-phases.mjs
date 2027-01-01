import { createCurrentMethodsJob } from "../../estimator-core/src/current-methods.ts";
import { createGpComparisonJob } from "../../estimator-core/src/current-gp-comparison.ts";
import { createPetFarmJob } from "../../estimator-core/src/pets-sim.ts";
import { createSearchBudget, stepWithinBudget } from "../../estimator-core/src/search-budget.ts";
import { createSkillcapeAdviceSession } from "../../estimator-core/src/skillcape-routes.ts";

/** Publish a phase's timing and any inputs for the next phase only when it stops. */
function timedPhase(step, finish) {
  let timing;
  return {
    stepBatch(ms) {
      if (!timing && step(ms)) timing = finish();
      return timing !== undefined;
    },
    timing() {
      return timing;
    },
  };
}

/** Run the same advice jobs as the planner, without computing its unrelated baseline and roadmap. */
export function prepareAdviceProfile(snapshot, config, onStage, maxForecastFrontierStats) {
  let methods;
  let gpResult = { comparison: { rows: [] } };
  let session;

  function capeSession() {
    session ??= createSkillcapeAdviceSession(snapshot, methods, config, gpResult, { onStage, maxForecastFrontierStats });
    return session;
  }

  function budgetedPhase(job, limitMs, store) {
    const budget = createSearchBudget(limitMs);
    let status;
    return timedPhase((ms) => {
      status = stepWithinBudget(job, budget, ms);
      return status !== "running";
    }, () => {
      const result = job.finalize();
      store?.(result);
      return { ms: budget.spentMs, stopped: status === "budget" };
    });
  }

  return {
    methodIndex() {
      const start = performance.now();
      const job = createCurrentMethodsJob(snapshot, config);
      let spentMs = performance.now() - start;
      return timedPhase((ms) => {
        const started = performance.now();
        const done = job.stepBatch(ms);
        spentMs += performance.now() - started;
        return done;
      }, () => {
        methods = job.methods;
        return { ms: spentMs, stopped: false };
      });
    },
    gp(limitMs = config.searchBudgetMs) {
      return budgetedPhase(createGpComparisonJob(snapshot, methods, config), limitMs, (result) => {
        gpResult = result;
      });
    },
    pets(limitMs = config.searchBudgetMs) {
      return budgetedPhase(createPetFarmJob(snapshot, methods, config), limitMs);
    },
    routes(limitMs = config.searchBudgetMs) {
      const job = capeSession().searchRoutes(limitMs);
      return timedPhase((ms) => job.stepBatch(ms), () => job.finalize().timing);
    },
    max(limitMs = config.searchBudgetMs) {
      const job = capeSession().searchMax(limitMs);
      return timedPhase((ms) => job.stepBatch(ms), () => job.finalize().timing);
    },
    deepSearch(skillId, options) {
      return capeSession().deepSearch(skillId, options);
    },
  };
}
