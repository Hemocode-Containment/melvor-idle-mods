import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { createMaxTiming } from "./profile-max-timing.ts";

const cli = fileURLToPath(new URL("./profile-advice.mjs", import.meta.url));
const freshSave = fileURLToPath(new URL("../../../fixtures/saves/fresh.txt", import.meta.url));
const privatePath = "missing-profile-privacy-test.txt";

function runProfile(save: string, ...args: string[]) {
  const result = spawnSync(process.execPath, [cli, save, ...args], { encoding: "utf8", timeout: 5_000 });
  if (result.error) throw result.error;
  return result;
}

describe("bounded advice profiler", () => {
  it("profiles just the selected part and reports the one-minute default", () => {
    const result = runProfile(freshSave, "--phase", "method-index");
    expect(result.status).toBe(0);
    expect(result.stderr).toBe("");
    expect(result.stdout).toContain("Wall-clock limit: 60 s; cap per phase: 60 s");
    expect(result.stdout).toMatch(/^method index\s+\d+\.\d+\s+complete$/m);
    expect(result.stdout).not.toMatch(/GP comparison|pet farms|Max Skillcape|Deep search/);
    expect(result.stdout).not.toMatch(/^Progress:/m);
    expect(result.stdout).not.toMatch(/^Max timing \(exclusive ms\):/m);
    expect(result.stdout).not.toMatch(/^Frontier (sizes|comparisons|gates):/m);
    expect(result.stdout).not.toContain(freshSave);
  });

  it("rejects time limits above the ceiling and does not print the save path", () => {
    const result = runProfile(privatePath, "--seconds", "301");
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("maximum 300");
    expect(result.stdout + result.stderr).not.toContain(privatePath);
  });

  it.each([
    { mode: "overview", args: [] },
    { mode: "a focused skill", args: ["--skill", "Woodcutting"] },
    { mode: "method index", args: ["--phase", "method-index"] },
    { mode: "GP", args: ["--phase", "gp"] },
    { mode: "pets", args: ["--phase", "pets"] },
    { mode: "routes", args: ["--phase", "routes"] },
    { mode: "a duplicate flag", args: ["--phase", "max", "--frontier-stats"] },
  ])("rejects frontier diagnostics with $mode", ({ args }) => {
    const result = runProfile(privatePath, ...args, "--frontier-stats");
    expect(result.status).toBe(1);
    expect(result.stdout).toBe("");
    expect(result.stderr).toContain("Usage:");
    expect(result.stderr).not.toContain(privatePath);
  });

  it.each([
    { instance: "before", args: ["--frontier-stats", "--phase", "max"] },
    { instance: "after", args: ["--phase", "max", "--frontier-stats"] },
  ])("accepts --frontier-stats $instance --phase max and keeps unreadable save paths private", ({ args }) => {
    const result = runProfile(privatePath, ...args);
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("Advice timing report failed.");
    expect(result.stderr).not.toContain("Usage:");
    expect(result.stdout).toMatch(/^Max Skillcape\s+—\s+not run$/m);
    expect(result.stdout).not.toMatch(/^Frontier (sizes|comparisons|gates):/m);
    expect(result.stdout + result.stderr).not.toContain(privatePath);
  });

  it("ends at the wall deadline before a slow child can report results", () => {
    const result = runProfile(freshSave, "--frontier-stats", "--phase", "max", "--seconds", "0.001");
    expect(result.status).toBe(0);
    expect(result.stdout).toContain("the whole-run wall limit was reached");
    expect(result.stdout).toMatch(/^Max Skillcape\s+—\s+not run$/m);
    expect(result.stdout).not.toMatch(/^Progress:/m);
    expect(result.stdout).not.toMatch(/^Max timing \(exclusive ms\):/m);
    expect(result.stdout).not.toMatch(/^Frontier (sizes|comparisons|gates):/m);
    expect(result.stdout + result.stderr).not.toContain(freshSave);
  });
});

describe("Max timing collection", () => {
  it("attributes nested regions exclusively to the stack top and counts setup as other", () => {
    let clock = 100;
    const timing = createMaxTiming(() => clock);
    timing.start();
    clock += 5;
    timing.onStage("max-timing-start", "acquisition");
    clock += 10;
    timing.onStage("max-timing-start", "refresh");
    clock += 20;
    timing.onStage("max-timing-end", "refresh");
    clock += 15;
    timing.onStage("max-timing-end", "acquisition");
    clock += 7;
    timing.onStage("max-timing-start", "forecast");
    clock += 30;
    timing.onStage("max-timing-end", "forecast");
    clock += 3;

    expect(timing.snapshot()).toEqual({ acquisition: 25, refresh: 20, forecast: 30, other: 15 });
  });

  it("includes open region time in capped snapshots without mutating or double-counting", () => {
    let clock = 200;
    const timing = createMaxTiming(() => clock);
    timing.start();
    clock += 4;
    timing.onStage("max-timing-start", "acquisition");
    clock += 10;
    timing.onStage("max-timing-start", "refresh");
    clock += 20;

    const capped = timing.snapshot();
    expect(capped).toEqual({ acquisition: 10, refresh: 20, forecast: 0, other: 4 });

    clock += 3;
    expect(timing.snapshot()).toEqual({ acquisition: 10, refresh: 23, forecast: 0, other: 4 });
    expect(capped).toEqual({ acquisition: 10, refresh: 20, forecast: 0, other: 4 });

    timing.onStage("max-timing-end", "refresh");
    clock += 4;
    timing.onStage("max-timing-end", "acquisition");
    clock += 2;
    expect(timing.snapshot()).toEqual({ acquisition: 14, refresh: 23, forecast: 0, other: 6 });
  });

  it("ignores unknown stages and details and mismatched region ends", () => {
    let clock = 0;
    const timing = createMaxTiming(() => clock);
    timing.start();
    clock += 5;
    timing.onStage("max-defer", "acquisition");
    timing.onStage("max-timing-start", "private-skill");
    timing.onStage("max-timing-start", "other");
    timing.onStage("max-timing-end", "forecast");
    timing.onStage("max-timing-start", 42);
    clock += 5;
    expect(timing.snapshot()).toEqual({ acquisition: 0, refresh: 0, forecast: 0, other: 10 });

    timing.onStage("max-timing-start", "forecast");
    clock += 7;
    timing.onStage("max-timing-end", "refresh");
    timing.onStage("max-timing-end", "forecast");
    clock += 3;
    expect(timing.snapshot()).toEqual({ acquisition: 0, refresh: 0, forecast: 7, other: 13 });
  });
});
