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
