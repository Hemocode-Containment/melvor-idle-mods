import { performance } from "node:perf_hooks";

const TIMING_STAGES = { "max-timing-start": true, "max-timing-end": true } as const;
const TIMING_REGIONS = { acquisition: true, refresh: true, forecast: true } as const;

export type MaxTimingRegion = keyof typeof TIMING_REGIONS;

export interface MaxTimingSnapshot {
  acquisition: number;
  refresh: number;
  forecast: number;
  other: number;
}

function isMaxTimingRegion(detail: string | number | undefined): detail is MaxTimingRegion {
  return typeof detail === "string" && Object.hasOwn(TIMING_REGIONS, detail);
}

/** Collect exclusive wall time for one focused Max phase, including any open region at cutoff. */
export function createMaxTiming(now: () => number = () => performance.now()) {
  const totals: MaxTimingSnapshot = { acquisition: 0, refresh: 0, forecast: 0, other: 0 };
  const stack: MaxTimingRegion[] = [];
  let since: number | undefined;

  return {
    start(at = now()) {
      if (since !== undefined) return;
      since = at;
    },
    onStage(stage: string, detail?: string | number) {
      if (since === undefined || !Object.hasOwn(TIMING_STAGES, stage) || !isMaxTimingRegion(detail)) return;
      const at = now();
      const current = stack.at(-1);
      if (stage === "max-timing-end" && detail !== current) return;
      totals[current ?? "other"] += at - since;
      since = at;
      if (stage === "max-timing-start") stack.push(detail);
      else stack.pop();
    },
    snapshot(): MaxTimingSnapshot | undefined {
      if (since === undefined) return undefined;
      const result: MaxTimingSnapshot = { ...totals };
      result[stack.at(-1) ?? "other"] += now() - since;
      return result;
    },
  };
}
