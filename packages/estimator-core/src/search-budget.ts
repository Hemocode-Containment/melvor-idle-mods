const ROUND_MS = 60_000;

/**
 * One clock per recommendation. Callers time only the synchronous advance of
 * its cursor; neither a queued turn nor a suspended generator spends budget.
 * A boundary observes the current incumbent, never an earlier unobserved one.
 */
export class RecommendationRounds {
  private spent = 0;
  private previous?: string;
  private completed = 0;

  get round(): number { return this.completed; }

  /** Return true only for consecutive full rounds with the same actionable result. */
  charge(activeMs: number, instructions: () => unknown | undefined): boolean {
    this.spent += Math.max(0, activeMs);
    if (this.spent < ROUND_MS) return false;
    // A non-yielding step can overshoot. Don't charge part of that step to
    // the next observation: the new incumbent hasn't had that time to improve.
    this.spent = 0;
    this.completed++;
    const current = instructions();
    const key = current == null ? undefined : JSON.stringify(current);
    const stable = key !== undefined && key === this.previous;
    this.previous = key;
    return stable;
  }
}

// Only derived scores and presentation fields are ignored. In particular,
// preserve quantities, gear, ordered prerequisites, safety and stopping rules.
const scoreFields: Record<string, true> = {
  hours: true, elapsedHours: true, activeHours: true, trainingHours: true, prepHours: true, expectedHours: true,
  startsAtHour: true, gpPerHour: true, xpPerHour: true, rate: true, eta: true, etaHours: true, acquisitionHours: true,
  earlyPenaltyHours: true, grossTimeSavedHours: true, netTimeSavedHours: true, roiHoursPerHour: true,
  cumulativeSavedHours: true, projectedTotalHours: true, rationale: true, searchStopped: true,
};

/** Canonicalize an already validated pick, independent of object insertion order. */
export function actionableInstructions(value: unknown): unknown | undefined {
  if (value == null || value === "") return undefined;
  if (typeof value !== "object") return value;
  if (Array.isArray(value)) {
    const items = value.map(actionableInstructions).filter((item) => item !== undefined);
    return items.length ? items : undefined;
  }
  const decision: Record<string, unknown> = {};
  let populated = false;
  for (const key of Object.keys(value).sort()) {
    if (Object.hasOwn(scoreFields, key)) continue;
    const field = actionableInstructions((value as Record<string, unknown>)[key]);
    if (field === undefined) continue;
    decision[key] = field;
    populated = true;
  }
  return populated ? decision : undefined;
}

/** Thrown when a bounded search phase uses up its working-time limit. */
export class SearchBudgetExceeded extends Error {}

export interface SearchBudget {
  limitMs: number;
  spentMs: number;
  now: () => number;
}

/** A finite `limitMs` (floored at 0) bounds the search; undefined, NaN or Infinity mean no limit. */
export function createSearchBudget(limitMs: number | undefined, now?: () => number): SearchBudget {
  return {
    limitMs: limitMs !== undefined && Number.isFinite(limitMs) ? Math.max(0, limitMs) : Infinity,
    now: now ?? (() => performance.now()),
    spentMs: 0,
  };
}

/** Charge only time spent inside `work` chunks, never the gap between job slices. */
export function* runSearchBudget<T>(
  budget: SearchBudget,
  work: Generator<void, T>
): Generator<void, T> {
  let closed = false;
  try {
    for (;;) {
      const started = budget.now();
      const next = work.next();
      budget.spentMs += Math.max(0, budget.now() - started);
      if (next.done) {
        closed = true;
        return next.value;
      }
      if (budget.spentMs >= budget.limitMs) throw new SearchBudgetExceeded();
      yield;
    }
  } finally {
    if (!closed) work.return(undefined as T);
  }
}

export type PhaseStep = "done" | "budget" | "running";

/**
 * Advances a sliced job inside a search budget: every slice is charged to `budget`.
 * Returns `"done"` when the job finishes, `"budget"` once the budget is spent and
 * `"running"` when `budgetMs` of the caller's time has passed.
 */
export function stepWithinBudget(
  job: { stepBatch(ms: number): boolean },
  budget: SearchBudget,
  budgetMs: number
): PhaseStep {
  if (budget.spentMs >= budget.limitMs) return "budget";
  const sliceMs = Math.max(0, budgetMs);
  const end = budget.now() + sliceMs;
  for (;;) {
    const started = budget.now();
    const finished = job.stepBatch(Math.min(8, sliceMs));
    budget.spentMs += Math.max(0, budget.now() - started);
    if (finished) return "done";
    if (budget.spentMs >= budget.limitMs) return "budget";
    if (budget.now() >= end) return "running";
  }
}
