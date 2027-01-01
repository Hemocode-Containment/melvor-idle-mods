import { fork } from "node:child_process";
import { readFileSync } from "node:fs";
import { performance } from "node:perf_hooks";
import { fileURLToPath } from "node:url";
import { gunzipSync } from "node:zlib";
import { BASE_SKILLS } from "../../estimator-core/src/base-skills.ts";
import { createMaxTiming } from "./profile-max-timing.ts";

// Only the parent prints. Child output and exceptions may contain private data.
const USAGE = `Usage: npm run --silent profile:advice -- <save file> [--seconds N] [--skill-minutes N]
       [--phase method-index|gp|pets|routes|max | --skill <base skill ID or name>] [--frontier-stats]
  --seconds N        Whole-run wall limit (default 60, maximum 300).
  --skill-minutes N  Optional tighter cap per deep skill (maximum 1 minute).
  --phase / --skill  Profile only the requested part and its prerequisites.
                     Max and deep routes need GP funding; all advice needs the method index.
                     A focused skill can still project Level 120 after reaching 99.
  --frontier-stats   Report supply frontier counters (only with --phase max).
  No selection: profile all advice phases, then sample unlocked skills below Level 99.
  Each phase and deep skill is capped at one minute even in a longer run.`;
const DEFAULT_SECONDS = 60;
const MAX_SECONDS = 300;
const PART_LIMIT_MS = 60_000;
const PART_WORK_MS = PART_LIMIT_MS - 750;
const ASPECT_LIMIT_MS = 60_000;
const CATALOG_URL = new URL("../static/catalog.json.gz.b64", import.meta.url);
const PHASE_LABELS = new Map([
  ["method-index", "method index"],
  ["gp", "GP comparison"],
  ["pets", "pet farms"],
  ["routes", "current-supplies routes"],
  ["max", "Max Skillcape"],
]);
const ADVICE_PHASES = ["gp", "pets", "routes", "max"];
const PHASE_METHODS = { gp: "gp", pets: "pets", routes: "routes", max: "max", "method-index": "methodIndex" };
const INHERITING_STAGES = new Set(["goal-segments", "choose-method", "choose-solved"]);
const ASPECTS = [
  ["unlock detours", "detours"],
  ["manual methods", "manual"],
  ["Level 120", "level120"],
];
const PHASE_WIDTHS = [24, 8, 16];
const SKILL_WIDTHS = [15, 8, 9, 8, 8, 8, 16];
const ASPECT_WIDTHS = [15, 10, 18];
const seconds = (ms) => (ms / 1000).toFixed(1);
const measured = (ms) => ms === undefined ? "—" : seconds(ms);

function positiveDecimal(value, max) {
  if (!/^(?:\d+(?:\.\d+)?|\.\d+)$/.test(value ?? "")) return undefined;
  const parsed = Number(value);
  return parsed > 0 && parsed <= max ? parsed : undefined;
}

function parseArgs(args) {
  const options = { seconds: DEFAULT_SECONDS };
  const seen = new Set();
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (!arg.startsWith("-")) {
      if (options.savePath || !arg) return undefined;
      options.savePath = arg;
      continue;
    }
    if (seen.has(arg)) return undefined;
    seen.add(arg);
    if (arg === "--frontier-stats") {
      options.frontierStats = true;
      continue;
    }
    const value = args[++i];
    switch (arg) {
      case "--seconds":
        options.seconds = positiveDecimal(value, MAX_SECONDS);
        if (options.seconds === undefined) return undefined;
        break;
      case "--skill-minutes":
        options.skillMinutes = positiveDecimal(value, PART_LIMIT_MS / 60_000);
        if (options.skillMinutes === undefined) return undefined;
        break;
      case "--phase":
        if (!PHASE_LABELS.has(value)) return undefined;
        options.phase = value;
        break;
      case "--skill": {
        if (!value) return undefined;
        const selector = value.toLowerCase();
        options.skill = BASE_SKILLS.find(([id, name]) => id.toLowerCase() === selector || name.toLowerCase() === selector);
        if (!options.skill) return undefined;
        break;
      }
      default:
        return undefined;
    }
  }
  if (!options.savePath || (options.phase && options.skill) || (options.frontierStats && options.phase !== "max")) {
    return undefined;
  }
  return options;
}

function scheduledPhases({ phase, skill }) {
  if (skill) return ["method-index", "gp"];
  if (phase === "method-index") return [phase];
  if (phase === "max") return ["method-index", "gp", "max"];
  return ["method-index", ...(phase ? [phase] : ADVICE_PHASES)];
}

function intervalTags(stage, detail, inherited) {
  if (stage.startsWith("detour-")) return ["detours"];
  const tags = [];
  if (typeof detail === "string" && detail.endsWith(":120")) tags.push("level120");
  if (stage === "manual") tags.push("manual");
  if (tags.length > 0) return tags;
  if (INHERITING_STAGES.has(stage) && inherited) return inherited;
  return ["base99"];
}

function createProgress() {
  const counts = { unlocks: 0, segments: 0, solves: 0, applied: 0, detourSegments: 0, detourSolves: 0 };
  let unlockStartedAt;
  let detourMs = 0;
  return {
    onStage(stage) {
      switch (stage) {
        case "progress-unlock-start":
          unlockStartedAt = performance.now();
          break;
        case "progress-unlock-done":
          counts.unlocks++;
          if (unlockStartedAt !== undefined) {
            detourMs += performance.now() - unlockStartedAt;
            unlockStartedAt = undefined;
          }
          break;
        case "progress-segment-done":
          counts.segments++;
          if (unlockStartedAt !== undefined) counts.detourSegments++;
          break;
        case "choose-solved":
          counts.solves++;
          if (unlockStartedAt !== undefined) counts.detourSolves++;
          break;
        case "progress-max-applied":
          counts.applied++;
          break;
      }
    },
    snapshot() {
      const openMs = unlockStartedAt === undefined ? 0 : performance.now() - unlockStartedAt;
      return { ...counts, detourMs: Math.round(detourMs + openMs) };
    },
  };
}

function printProgress(progress) {
  if (!progress) return;
  const { unlocks, segments, solves, applied, detourSegments, detourSolves, detourMs } = progress;
  console.log(`Progress: unlocks=${unlocks} segments=${segments} solves=${solves} applied=${applied} ` +
    `detourSegments=${detourSegments} detourSolves=${detourSolves} detourMs=${Math.round(detourMs)}`);
}

function printMaxTiming(timing) {
  if (!timing || typeof timing !== "object") return;
  const keys = ["acquisition", "refresh", "forecast", "other"];
  if (!keys.every((key) => typeof timing[key] === "number" && Number.isFinite(timing[key]))) return;
  console.log(`Max timing (exclusive ms): acquisition=${Math.round(timing.acquisition)} ` +
    `refresh=${Math.round(timing.refresh)} forecast=${Math.round(timing.forecast)} other=${Math.round(timing.other)}`);
}

function printFrontierStats(stats) {
  if (!stats) return;
  const sizes = [
    "candidateCount", "sizeSum", "sizeMax", "size0To31", "size32To255", "size256To2047", "size2048Plus",
    "candidateRejectDominated", "candidateRejectHull",
  ];
  const comparisons = [
    "comparisons", "economyComparisons", "rejectBasic", "rejectStock", "rejectXp", "rejectValue", "passes",
    "saleLookups", "saleCacheMisses",
  ];
  const gates = [
    "cashRejectAfterBasic", "cashRejectAlsoStock", "cashRejectAlsoXp", "cashRejectWithSale",
    "stockStrictChecks", "avoidableStockStrictChecks", "sameStockSalePairs",
  ];
  const isCounter = (key) => Number.isFinite(stats[key]) && stats[key] >= 0;
  if (!sizes.every(isCounter) || !comparisons.every(isCounter)) return;
  const counters = (keys) => keys.map((key) => `${key}=${stats[key]}`).join(" ");
  console.log(`Frontier sizes: ${counters(sizes)}`);
  console.log(`Frontier comparisons: ${counters(comparisons)}`);
  if (gates.every(isCounter)) console.log(`Frontier gates: ${counters(gates)}`);
}

function printRow(widths, ...cells) {
  console.log(cells.map((cell, col) => col === 0
    ? cell.padEnd(widths[col])
    : cell.padStart(widths[col])).join("  "));
}

function send(message) {
  process.send(message);
}

function runPhase(profile, phase, deadline, progress, timing, frontierStats) {
  const now = performance.now();
  const partDeadline = Math.min(deadline, now + PART_WORK_MS);
  if (partDeadline - now <= 0) return false;
  send({ type: "phase-start", phase });
  const started = performance.now();
  const availableMs = partDeadline - started;
  if (availableMs <= 0) {
    send({ type: "phase-row", phase, status: "incomplete" });
    return false;
  }
  timing?.start(started);
  // Inner budgets count work; allow for uncharged slicing and reporting before the wall deadline.
  const reserveMs = Math.min(500, availableMs * 0.15);
  const job = profile[PHASE_METHODS[phase]](availableMs - reserveMs);
  let spentMs = performance.now() - started;
  let remainingMs;
  while ((remainingMs = partDeadline - performance.now()) > 0) {
    const batchStart = performance.now();
    const done = job.stepBatch(Math.min(12, remainingMs));
    spentMs += performance.now() - batchStart;
    if (done) {
      const { ms, stopped } = job.timing();
      const maxTiming = timing?.snapshot();
      send({
        type: "phase-row", phase, ms, status: stopped ? "budget capped" : "complete",
        progress: progress?.snapshot(), ...(maxTiming ? { maxTiming } : {}),
        ...(frontierStats ? { frontierStats: { ...frontierStats } } : {}),
      });
      return true;
    }
  }
  const maxTiming = timing?.snapshot();
  send({
    type: "phase-row", phase, ms: spentMs, status: "time capped",
    progress: progress?.snapshot(), ...(maxTiming ? { maxTiming } : {}),
    ...(frontierStats ? { frontierStats: { ...frontierStats } } : {}),
  });
  return false;
}

function runDeepSample(profile, [skillId, skillName], deadline, chargedLimit, capStatus, focused) {
  send({ type: "deep-start", skillName });
  const progress = focused ? createProgress() : undefined;
  const totals = {};
  let tags;
  let intervalStartMs = 0;
  const closeInterval = (chargedMs) => {
    const elapsed = chargedMs - intervalStartMs;
    if (!(elapsed > 0) || !tags) return;
    for (const tag of tags) totals[tag] = (totals[tag] ?? 0) + elapsed;
  };
  const deep = profile.deepSearch(skillId, {
    onStage(stage, detail) {
      progress?.onStage(stage);
      if (stage.startsWith("progress-")) return;
      const chargedMs = Math.min(deep.chargedMs, chargedLimit);
      closeInterval(chargedMs);
      tags = intervalTags(stage, detail, tags);
      intervalStartMs = chargedMs;
    },
  });
  let status;
  let remainingMs;
  while ((remainingMs = Math.min(deadline - performance.now(), chargedLimit - deep.chargedMs)) > 0) {
    status = deep.stepBatch(Math.min(12, remainingMs));
    if (status === "done") break;
    if (status === "paused" && Math.min(deadline - performance.now(), chargedLimit - deep.chargedMs) > 0) {
      deep.resume();
    }
  }
  const chargedMs = Math.min(deep.chargedMs, chargedLimit);
  closeInterval(chargedMs);
  send({
    type: "deep-row", skillName, totals, chargedMs, status: status === "done" ? "complete" : capStatus,
    progress: progress?.snapshot(),
  });
}

async function runProfile(options, gracefulUntil) {
  const workDeadline = performance.now() + Math.max(0, gracefulUntil - Date.now());
  const [
    { prepareAdviceProfile },
    { DEFAULT_ESTIMATOR_CONFIG, xpForLevel },
    { decodeSave },
    { buildSnapshotFromSave },
    frontier,
  ] = await Promise.all([
    import("./profile-advice-phases.mjs"),
    import("@melvor-idle-mods/estimator-core"),
    import("../src/save/decode.ts"),
    import("../src/save/game-adapter.ts"),
    options.frontierStats ? import("../../estimator-core/src/current-method-model.ts") : undefined,
  ]);
  if (performance.now() >= workDeadline) return;
  const catalog = gunzipSync(Buffer.from(readFileSync(CATALOG_URL, "utf8").replace(/\s+/g, ""), "base64"));
  const snapshot = buildSnapshotFromSave(decodeSave(readFileSync(options.savePath, "utf8")), JSON.parse(catalog));
  const overview = !options.phase && !options.skill;
  const skills = options.phase ? [] : (options.skill ? [options.skill] : BASE_SKILLS).filter(([id]) => {
    const skill = snapshot.skills[id];
    return skill?.unlocked && skill.xp < xpForLevel(options.skill ? 120 : 99);
  });
  if (!options.phase) send({ type: "deep-plan", count: skills.length });
  if (options.skill && skills.length === 0) return;

  const skillLimit = options.skillMinutes === undefined ? PART_LIMIT_MS : options.skillMinutes * 60_000;
  const maxProgress = options.phase === "max" ? createProgress() : undefined;
  const maxTiming = options.phase === "max" ? createMaxTiming() : undefined;
  const maxForecastFrontierStats = frontier?.createSupplyFrontierStats();
  const profile = prepareAdviceProfile(snapshot, {
    ...DEFAULT_ESTIMATOR_CONFIG,
    allowManualBossClears: true,
    simulationFidelity: "fast",
    searchBudgetMs: skillLimit,
  }, maxProgress && ((stage, detail) => {
    maxProgress.onStage(stage);
    maxTiming.onStage(stage, detail);
  }), maxForecastFrontierStats);
  const phases = scheduledPhases(options);
  const started = performance.now();
  const phaseDeadline = overview && skills.length > 0 ? started + (workDeadline - started) / 2 : workDeadline;
  let methodsReady = false;
  let gpReady = false;
  for (const [index, phase] of phases.entries()) {
    if (phase !== "method-index" && !methodsReady || phase === "max" && !gpReady) continue;
    const now = performance.now();
    const remaining = phaseDeadline - now;
    // An overview reserves half for deep routes. A focused run keeps its prerequisites short.
    let allowance = remaining;
    if (phase === "method-index" && options.phase !== phase) allowance = Math.min(2_000, remaining * 0.15);
    else if (overview) allowance /= phases.length - index;
    else if (phase === "gp" && options.phase !== phase) allowance = Math.min(10_000, remaining / 4);
    const ready = runPhase(profile, phase, now + Math.min(PART_LIMIT_MS, allowance),
      phase === "max" ? maxProgress : undefined, phase === "max" ? maxTiming : undefined,
      phase === "max" ? maxForecastFrontierStats : undefined);
    if (phase === "method-index") methodsReady = ready;
    if (phase === "gp") gpReady = ready;
  }

  if (!gpReady) return;
  const partCapMs = Math.min(skillLimit, PART_WORK_MS);
  for (const [index, skill] of skills.entries()) {
    const now = performance.now();
    const remaining = workDeadline - now;
    if (remaining <= 0) break;
    const share = remaining / (skills.length - index);
    const [wallMs, capStatus] = [
      [share, overview ? "sample capped" : "time capped"],
      [remaining, "time capped"],
      [partCapMs, "skill capped"],
    ].sort(([a], [b]) => a - b)[0];
    runDeepSample(profile, skill, now + wallMs, partCapMs, capStatus, !overview);
  }
}

function supervise(options) {
  const limitMs = options.seconds * 1000;
  const graceMs = Math.min(750, limitMs * 0.1);
  const gracefulUntil = Date.now() + limitMs - graceMs;
  const phases = scheduledPhases(options);
  const phaseRows = new Map();
  const focus = options.phase ? PHASE_LABELS.get(options.phase) : options.skill?.[1] ?? "all advice phases and deep-route samples";
  console.log(`Advice timing report: ${focus}. Wall-clock limit: ${options.seconds} s; cap per phase: 60 s; ` +
    `cap per deep skill: ${options.skillMinutes === undefined ? 60 : options.skillMinutes * 60} s.\n`);
  printRow(PHASE_WIDTHS, "Phase", "seconds", "status");

  let child;
  let partWatchdog;
  let timeoutScope;
  let finished = false;
  let activePhase;
  let activeSkill;
  let skillsExpected;
  let sampled = 0;
  let concluded = 0;
  let printedSkills = false;
  const aspectTotals = {};

  function printPhase(phase, ms, status) {
    phaseRows.set(phase, status);
    printRow(PHASE_WIDTHS, PHASE_LABELS.get(phase), measured(ms), status);
  }

  function fillPhaseRows() {
    for (const phase of phases) {
      if (!phaseRows.has(phase)) printPhase(phase, undefined, phase === activePhase ? "incomplete" : "not run");
    }
  }

  function startSkillTable() {
    if (printedSkills) return;
    fillPhaseRows();
    printedSkills = true;
    console.log("");
    printRow(SKILL_WIDTHS, "Deep search", "base 99", "Level 120", "manual", "detours", "charged", "status");
  }

  function finish(reason) {
    if (finished) return;
    finished = true;
    clearTimeout(watchdog);
    clearTimeout(partWatchdog);
    if (reason === "watchdog") child?.kill("SIGKILL");
    fillPhaseRows();
    if (!options.phase) {
      startSkillTable();
      if (activeSkill) {
        printRow(SKILL_WIDTHS, activeSkill, "—", "—", "—", "—", "—", "incomplete");
        sampled++;
      }
      if (skillsExpected === undefined) console.log("Deep-route coverage: not determined.");
      else if (options.skill && skillsExpected === 0) console.log("The selected skill is unavailable, locked, or already at level 99.");
      else console.log(`Deep-route coverage: ${concluded} complete, ${sampled - concluded} capped or incomplete, ` +
        `${skillsExpected - sampled} not sampled (${skillsExpected} eligible).`);

      const fullCoverage = !options.skill && reason === "done" && skillsExpected !== undefined &&
        concluded === skillsExpected && phaseRows.get("gp") === "complete";
      console.log("");
      printRow(ASPECT_WIDTHS, "Aspect", "measured s", "threshold");
      for (const [label, tag] of ASPECTS) {
        const ms = aspectTotals[tag];
        const threshold = (ms ?? 0) > ASPECT_LIMIT_MS ? "yes" : fullCoverage ? "no" : "unknown";
        printRow(ASPECT_WIDTHS, label, measured(ms ?? (fullCoverage ? 0 : undefined)), `over 60 s: ${threshold}`);
      }
    }
    if (reason === "watchdog") {
      console.log(timeoutScope === "part"
        ? "Time limit reached: a selected part exceeded its 60 s ceiling; profiling stopped."
        : "Time limit reached: the whole-run wall limit was reached; profiling stopped.");
      console.log("Only measurements received before termination are reported.");
    }
    if (reason === "failed") {
      console.error("Advice timing report failed. Check that the save is readable and valid and the game catalog is available.");
      process.exitCode = 1;
    }
  }

  const watchdog = setTimeout(() => {
    timeoutScope = "whole-run";
    finish("watchdog");
  }, limitMs);
  try {
    child = fork(fileURLToPath(import.meta.url), [], { execArgv: [], stdio: ["ignore", "ignore", "ignore", "ipc"] });
    child.on("error", () => finish("failed"));
    child.on("exit", () => finish("failed"));
    child.on("message", (message) => {
      if (finished) return;
      switch (message.type) {
        case "phase-start":
        case "deep-start":
          if (message.type === "phase-start") activePhase = message.phase;
          else {
            startSkillTable();
            activeSkill = message.skillName;
          }
          partWatchdog = setTimeout(() => {
            timeoutScope = "part";
            finish("watchdog");
          }, PART_LIMIT_MS);
          break;
        case "phase-row":
          clearTimeout(partWatchdog);
          for (const phase of phases) {
            if (phase === message.phase) break;
            if (!phaseRows.has(phase)) printPhase(phase, undefined, "not run");
          }
          printPhase(message.phase, message.ms, message.status);
          printProgress(message.progress);
          printMaxTiming(message.maxTiming);
          printFrontierStats(message.frontierStats);
          activePhase = undefined;
          break;
        case "deep-plan":
          skillsExpected = message.count;
          break;
        case "deep-row":
          clearTimeout(partWatchdog);
          activeSkill = undefined;
          sampled++;
          if (message.status === "complete") concluded++;
          for (const [, tag] of ASPECTS) {
            if (message.totals[tag] !== undefined) aspectTotals[tag] = (aspectTotals[tag] ?? 0) + message.totals[tag];
          }
          printRow(SKILL_WIDTHS, message.skillName, measured(message.totals.base99), measured(message.totals.level120),
            measured(message.totals.manual), measured(message.totals.detours), measured(message.chargedMs), message.status);
          printProgress(message.progress);
          break;
        case "done":
        case "failed":
          finish(message.type);
          break;
      }
    });
    child.send({ options, gracefulUntil }, (error) => { if (error) finish("failed"); });
  } catch {
    finish("failed");
  }
}

if (typeof process.send === "function") {
  process.once("message", async ({ options, gracefulUntil }) => {
    try {
      await runProfile(options, gracefulUntil);
      send({ type: "done" });
    } catch {
      send({ type: "failed" });
    } finally {
      process.disconnect();
    }
  });
} else {
  const args = process.argv.slice(2);
  if (args.length === 1 && args[0] === "--help") console.log(USAGE);
  else {
    const options = parseArgs(args);
    if (options) supervise(options);
    else {
      console.error(USAGE);
      process.exitCode = 1;
    }
  }
}
