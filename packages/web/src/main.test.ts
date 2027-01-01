// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from "vitest";
import type {
  AnalysisGoal,
  AnalysisResult,
  CapeTarget,
  CompletionEstimatePlan,
  GpComparison,
  GpPick,
  OverviewResult,
  SkillcapeSkillAdvice,
  SkillMasteryPlan,
  TargetAnalysis,
} from "@melvor-idle-mods/estimator-core";
import type { BankSlotRecommendation } from "./advice/bank-slot.ts";
import { analysisGoalKey, type WorkerRequest, type WorkerResponse } from "./worker/protocol.ts";
import {
  clearCatalogCacheForTests,
  loadCatalogWithRetry,
  validateCatalog,
} from "./worker/sim.worker.ts";

import { mountApp, type WorkerLike } from "./main.ts";

function makeMockPlan(overrides: Partial<CompletionEstimatePlan> = {}): CompletionEstimatePlan {
  return {
    computedAt: Date.now(),
    gamemodeName: "Standard Mode",
    isSupportedMode: true,
    progressPercent: 45.2,
    isComplete: false,
    unlocksPending: false,
    totalExpectedHours: 420.5,
    totalActiveHours: 380.2,
    totalConcurrentWallHours: 110.0,
    categories: [
      { key: "skills", label: "Skills (Lv 99)", current: 1800, maximum: 2376, remainingActiveHours: 40, remainingWallHours: 20 },
      { key: "mastery", label: "Mastery (All 99)", current: 20000, maximum: 54945, remainingActiveHours: 250, remainingWallHours: 0 },
      { key: "items", label: "Items", current: 600, maximum: 1281, remainingActiveHours: 60, remainingWallHours: 0 },
      { key: "monsters", label: "Monsters", current: 80, maximum: 161, remainingActiveHours: 10, remainingWallHours: 0 },
      { key: "pets", label: "Pets", current: 25, maximum: 56, remainingActiveHours: 20, remainingWallHours: 10 },
    ],
    bestLongTermUnlock: null,
    bestRoiUnlock: null,
    runnerUpUnlocks: [],
    unlockRoadmap: [],
    skillMasteryPlans: [],
    itemDemandRows: Array.from({ length: 120 }, (_, i) => ({
      itemId: `melvorD:Item_${i}`,
      itemName: i === 119 ? "Rare Dragon Shield" : `Common Item ${i}`,
      source: "drop:melvorD:Dragon",
      hours: i * 0.1,
    })),
    monsterRows: [
      { monsterId: "melvorD:Dragon", monsterName: "Red Dragon", killsNeeded: 1, bestStyle: "ranged" },
    ],
    petRows: [],
    assumptionsNote: "Assumes 24h/day progression.",
    ...overrides,
  };
}

function makeMockBankAdvice(): BankSlotRecommendation {
  return {
    current: {
      usedSlots: 100,
      baseSlots: 20,
      shopSlotsPurchased: 88,
      abyssalShopSlotsPurchased: 0,
      tokensClaimed: 5,
      tokensFound: 5,
      modifierBankSlots: 10,
      isHardcore: true,
      hardcoreShopCap: 88,
      atHardcoreShopCap: true,
      atAbyssalHardcoreShopCap: false,
      estimatedMaxSlots: 123,
      estimatedFreeSlots: 23,
      estimatedPercentFull: 81.3,
      slotsToFreeFor80Percent: 2,
      note: "Estimated",
    },
    nextShopSlot: { available: false, atHardcoreCap: true },
    tokenSources: [
      {
        id: "melvorF:PillarofGenerosity",
        label: "Agility Pillar: Pillar of Generosity (+10 slots)",
        kind: "agilityPillar",
        slotsGranted: 10,
        claimed: false,
        claimableNow: true,
        progressLabel: "Ready",
        hoursEstimate: 0,
        hoursPerSlot: 0,
      },
    ],
    completedSources: [],
    recommended: {
      id: "melvorF:PillarofGenerosity",
      label: "Agility Pillar: Pillar of Generosity (+10 slots)",
      reason: "Ready to build for +10 slots.",
      slotsGranted: 10,
      hoursEstimate: 0,
    },
  };
}

/** A single mock worker plus its post log, used to emit pinned baseline and complete plans. */
interface MockWorkerEntry {
  emit: (msg: WorkerResponse) => void;
  posted: WorkerRequest[];
  terminated: boolean;
  worker: WorkerLike;
}

/** Mounts the app with a manual mock worker so tests can pin exact plans and emissions. */
function mountWithMockWorker(root: HTMLElement): MockWorkerEntry[] {
  const workers: MockWorkerEntry[] = [];
  mountApp(root, {
    catalogUrl: "./assets/catalog-test.json",
    createWorker: () => {
      const entry = {
        posted: [] as WorkerRequest[],
        terminated: false,
        worker: null as unknown as WorkerLike,
        emit: (msg: WorkerResponse) => {
          entry.worker.onmessage?.({ data: msg } as MessageEvent<WorkerResponse>);
        },
      };
      entry.worker = {
        onmessage: null,
        onerror: null,
        postMessage: (msg) => entry.posted.push(msg),
        terminate: () => {
          entry.terminated = true;
        },
      };
      workers.push(entry);
      return entry.worker;
    },
  });
  return workers;
}

/** Starts a mock worker run so the test can drive baseline and complete responses. */
function startMockRun(root: HTMLElement, rawSave: string): MockWorkerEntry {
  const workers = mountWithMockWorker(root);
  root.querySelector<HTMLTextAreaElement>("#save-text")!.value = rawSave;
  root.querySelector<HTMLButtonElement>("#run")!.click();
  return workers[0]!;
}

const BASELINE_PHASES: OverviewResult["phases"] = {
  roadmap: "running",
  methods: "pending",
  gp: "pending",
  pets: "pending",
  routes: "pending",
};

const COMPLETE_PHASES: OverviewResult["phases"] = {
  roadmap: "complete",
  methods: "complete",
  gp: "complete",
  pets: "complete",
  routes: "complete",
};

/** Emits a pinned plan for the run's request, including standard display names for skill steps. */
function emitMockPlan(
  entry: MockWorkerEntry,
  plan: CompletionEstimatePlan,
  type: "baseline" | "complete" = "complete",
  {
    skills = [],
    phases = type === "baseline" ? BASELINE_PHASES : COMPLETE_PHASES,
    hasExpansionsActive = false,
    unavailableDetours,
  }: Partial<Pick<OverviewResult, "skills" | "phases">> & { hasExpansionsActive?: boolean; unavailableDetours?: string[] } = {}
): void {
  entry.emit({
    type,
    id: entry.posted[0]!.id,
    plan,
    skills,
    phases,
    snapshot: {
      characterName: "Cape Test",
      gp: 1_000,
      slayerCoins: 0,
      gamemodeId: "melvorD:Standard",
      gamemodeName: "Standard Mode",
      isHardcore: false,
      hasExpansionsActive,
      unavailableDetours,
      passiveSlotUnlocked: false,
    },
    bankAdvice: makeMockBankAdvice(),
    names: {
      skills: {
        "melvorD:Mining": "Mining",
        "melvorD:Farming": "Farming",
        "melvorD:Firemaking": "Firemaking",
        "melvorD:Woodcutting": "Woodcutting",
      },
      dungeons: {},
      monsters: {},
      items: { "melvorD:Coal_Ore": "Coal Ore" },
      slayerAreas: {},
    },
  });
}

/** Builds a minimal mastery plan so the mastery table remains exercised alongside skill advice. */
function makeMockMasteryPlan(overrides: Partial<SkillMasteryPlan> = {}): SkillMasteryPlan {
  return {
    skillId: "melvorD:Woodcutting",
    skillName: "Woodcutting",
    totalActiveHours: 12.3,
    totalGatherHours: 1.5,
    totalWallHours: 12.3,
    remainingActionsCount: 420,
    currentPoolPct: 10,
    targetPoolPct: 25,
    steps: [
      {
        actionId: "melvorD:Normal_Tree",
        actionName: "Cut Normal Tree",
        fromLevel: 40,
        toLevel: 50,
        activeHours: 2.5,
        gatherHours: 0.5,
        actionsCount: 100,
        usesBankedInputs: true,
        reason: "Fastest mastery XP.",
      },
    ],
    poolTargets: [
      {
        actionId: "melvorD:Oak_Tree",
        actionName: "Cut Oak Tree",
        fromLevel: 50,
        toLevel: 60,
        poolXpSpent: 10_000,
        reason: "Reach the 25% pool threshold.",
      },
    ],
    nextActionSummary: "Cut Normal Tree",
    poolSummary: "10% → 25% pool",
    ...overrides,
  };
}

const FIREMAKING_GOAL = { kind: "skill", skillId: "melvorD:Firemaking" } as const;
const WOODCUTTING_GOAL = { kind: "skill", skillId: "melvorD:Woodcutting" } as const;
const SUPPLY_GOAL = {
  kind: "supplies",
  skillId: FIREMAKING_GOAL.skillId,
  level: 99,
  methodId: "melvorD:Yew_Log",
} as const;

const STOCK_99: CapeTarget = {
  level: 99,
  reached: false,
  currentStock: {
    steps: [{
      kind: "train",
      action: "Light Maple Logs",
      skillId: FIREMAKING_GOAL.skillId,
      startsAtHour: 0,
      hours: 2,
      supplies: ["Maple Logs"],
      reason: "Use the logs already in your bank.",
    }],
    elapsedHours: 2,
    trainingHours: 2,
    prepHours: 0,
    blockedBy: "Need more logs to reach level 99.",
  },
};

const OVERVIEW_SKILLS: SkillcapeSkillAdvice[] = [
  { skillId: FIREMAKING_GOAL.skillId, skillName: "Firemaking", targets: [STOCK_99], summaryStopped: true },
  { skillId: WOODCUTTING_GOAL.skillId, skillName: "Woodcutting", targets: [{ level: 99, reached: true }, { level: 120, reached: false }] },
  { skillId: "melvorD:Fishing", skillName: "Fishing", targets: [], locked: true },
  { skillId: "melvorD:Cooking", skillName: "Cooking", targets: [{ level: 99, reached: true }, { level: 120, reached: true }] },
];

const STRETCH_99: TargetAnalysis = {
  level: 99,
  stock: STOCK_99,
  stretches: [{
    methodId: SUPPLY_GOAL.methodId,
    name: "Light Yew Logs",
    batches: 150,
    trainingHours: 0.5,
    xpPerHour: 52_000,
    manual: false,
    missing: [{ itemId: "melvorD:Coal_Ore", quantity: 12 }],
    missingGp: 0,
  }],
};

const STRETCH_120: TargetAnalysis = {
  level: 120,
  stock: { level: 120, reached: false },
  stretches: [{
    methodId: "melvorD:Redwood_Log",
    name: "Light Redwood Logs",
    batches: 50,
    trainingHours: 0.25,
    xpPerHour: 58_000,
    manual: false,
    missing: [],
    missingGp: 0,
  }],
};

const SUPPLY_RESULT: AnalysisResult = {
  kind: "supplies",
  options: [{
    steps: [{
      kind: "supply",
      action: "Gather Coal Ore",
      startsAtHour: 0,
      hours: 1,
      supplies: ["Coal Ore"],
      reason: "Prepare the shortfall.",
    }],
    elapsedHours: 1,
    prepHours: 1,
    trainingHours: 0,
  }],
};

/** Makes skill actions available without running any simulation. */
function completeMockOverview(root: HTMLElement, entry: MockWorkerEntry): void {
  emitMockPlan(entry, makeMockPlan(), "complete", {
    skills: OVERVIEW_SKILLS,
    phases: { ...COMPLETE_PHASES, routes: "partial" },
  });
  root.querySelector<HTMLButtonElement>("#tab-skills")!.click();
}

/** Locates a skill result using the dashboard's stable goal selector. */
function skillRow(root: HTMLElement, skillId = FIREMAKING_GOAL.skillId as string): HTMLElement {
  return root.querySelector<HTMLElement>(`[data-skill-row='${skillId}']`)!;
}

/** Reads the current skill action after the dashboard accepts a worker result. */
function analyzeButton(root: HTMLElement, skillId = FIREMAKING_GOAL.skillId as string): HTMLButtonElement {
  return root.querySelector<HTMLButtonElement>(`button[data-analyze='${skillId}']`)!;
}

/** Reads the current action for the short training stretch. */
function findSuppliesButton(root: HTMLElement): HTMLButtonElement {
  return root.querySelector<HTMLButtonElement>(`button[data-find-supplies='${analysisGoalKey(SUPPLY_GOAL)}']`)!;
}

/** Reads the sole continuation, which disappears whenever its generator is discarded. */
function resumeButton(root: HTMLElement): HTMLButtonElement | null {
  return root.querySelector<HTMLButtonElement>("button[data-analysis-resume]");
}

/** Settled, queued, and skipped results must not announce active work. */
function expectNoDashboardActivity(root: HTMLElement): void {
  expect(root.querySelector(".section-spinner, [aria-busy='true']")).toBeNull();
}

/** Emits a result for one press without posting any other work. */
function emitMockAnalysis(
  entry: MockWorkerEntry,
  goal: AnalysisGoal,
  op: number,
  status: "running" | "paused" | "complete",
  result?: AnalysisResult,
  pausedBy?: "cancel"
): void {
  entry.emit({ type: "analysis", id: entry.posted[0]!.id, op, goal, status, result, pausedBy });
}

describe("Web App UI (mountApp)", () => {
  beforeEach(() => {
    document.body.innerHTML = `<div id="root"></div>`;
    clearCatalogCacheForTests();
  });

  it("terminates a stalled worker before baseline and unlocks Estimate", () => {
    vi.useFakeTimers();
    try {
      const root = document.getElementById("root")!;
      const worker = startMockRun(root, "SAVE");
      vi.advanceTimersByTime(75_000);
      expect(worker.terminated).toBe(false);

      worker.emit({ type: "simulationStart", id: worker.posted[0]!.id, deadlineEpochMs: Date.now() + 59_750 });
      vi.advanceTimersByTime(59_749);
      expect(worker.terminated).toBe(false);
      vi.advanceTimersByTime(1);
      expect(worker.terminated).toBe(true);
      expect(root.textContent).toContain("simulation worker stopped responding before the estimate was ready.");
      expect(root.querySelector<HTMLButtonElement>("#run")!.disabled).toBe(false);
    } finally {
      vi.useRealTimers();
    }
  });

  it("keeps a checkpoint when the hard watchdog fires without worker messages", () => {
    vi.useFakeTimers();
    try {
      const root = document.getElementById("root")!;
      const worker = startMockRun(root, "SAVE");
      const id = worker.posted[0]!.id;
      worker.emit({ type: "simulationStart", id, deadlineEpochMs: Date.now() + 60_000 });
      emitMockPlan(worker, makeMockPlan({ unlocksPending: true, advicePending: true }), "baseline");
      worker.emit({ type: "overview", id, result: {
        plan: makeMockPlan({ progressPercent: 68.4, unlocksPending: true, advicePending: true }),
        skills: [],
        phases: { roadmap: "complete", methods: "running", gp: "pending", pets: "pending", routes: "notRun" },
      } });
      vi.advanceTimersByTime(60_000);
      expect(worker.terminated).toBe(true);
      expect(root.textContent).toContain("68.4%");
      expect(root.querySelector("#status")!.textContent).toContain("simulation worker stopped responding");
      expect(root.textContent).not.toContain("Evaluating roadmap…");
      expectNoDashboardActivity(root);
      expect(root.querySelector<HTMLButtonElement>("#run")!.disabled).toBe(false);
    } finally {
      vi.useRealTimers();
    }
  });

  it("keeps the latest checkpoint on a late result, and ignores stale delivery", () => {
    vi.useFakeTimers();
    try {
      const root = document.getElementById("root")!;
      const worker = startMockRun(root, "SAVE");
      const id = worker.posted[0]!.id;
      worker.emit({ type: "simulationStart", id, deadlineEpochMs: Date.now() + 60_000 });
      emitMockPlan(worker, makeMockPlan({ unlocksPending: true, advicePending: true }), "baseline");
      const phases = { roadmap: "complete", methods: "running", gp: "pending", pets: "pending", routes: "notRun" } as const;
      worker.emit({ type: "overview", id, result: {
        plan: makeMockPlan({ progressPercent: 71.5, unlocksPending: true, advicePending: true }),
        skills: [],
        phases,
      } });
      const deliverLate = worker.worker.onmessage!;
      vi.setSystemTime(Date.now() + 60_000);
      deliverLate({ data: { type: "stage", id, message: "late" } } as MessageEvent<WorkerResponse>);
      expect(worker.terminated).toBe(true);
      expect(root.textContent).toContain("71.5%");
      expect(root.querySelector("#status")!.textContent).toContain("simulation worker stopped responding");
      expect(root.querySelector<HTMLButtonElement>("#run")!.disabled).toBe(false);
      deliverLate({ data: { type: "stage", id, message: "stale" } } as MessageEvent<WorkerResponse>);
      expect(root.querySelector("#status")!.textContent).not.toContain("stale");
    } finally {
      vi.useRealTimers();
    }
  });

  it("retains baseline and reports the actual worker failure", () => {
    const root = document.getElementById("root")!;
    const worker = startMockRun(root, "SAVE");
    emitMockPlan(worker, makeMockPlan({ unlocksPending: true, advicePending: true }), "baseline");
    worker.emit({ type: "error", id: worker.posted[0]!.id, message: "Failed during roadmap" });
    expect(worker.terminated).toBe(true);
    expect(root.textContent).toContain("Failed during roadmap");
    expect(root.textContent).toContain("45.2%");
    expect(root.querySelector<HTMLButtonElement>("#run")!.disabled).toBe(false);
  });

  it("keeps base-only scope visible outside Save & settings for an expansion-enabled save", () => {
    const root = document.getElementById("root")!;
    const workers = mountWithMockWorker(root);
    const status = root.querySelector("#status")!;
    const controls = root.querySelector<HTMLDetailsElement>(".controls-panel")!;
    const notice = status.previousElementSibling!;
    const expansions = ["Throne of the Herald", "Atlas of Discovery", "Into the Abyss"];
    expect(controls.open).toBe(true);
    expect(notice.previousElementSibling).toBe(root.querySelector(".privacy-note"));
    expect(notice.closest("header")).toBe(root.querySelector("header"));
    expect(controls.contains(notice)).toBe(false);
    expect(notice.closest("details")).toBeNull();

    const assertNotice = () => {
      expect(notice.textContent).toContain("Only Base Game goals count toward completion.");
      expect(notice.textContent).toContain("Eligible expansion bonuses can help.");
      expect([...notice.querySelectorAll("button")].map((button) => ({
        label: button.textContent,
        type: button.type,
        disabled: button.disabled,
        pressed: button.getAttribute("aria-pressed"),
      }))).toEqual(expansions.map((label) => ({ label, type: "button", disabled: true, pressed: null })));
    };
    assertNotice();

    root.querySelector<HTMLTextAreaElement>("#save-text")!.value = "FAKE_EXPANSION_SAVE";
    root.querySelector<HTMLButtonElement>("#run")!.click();
    emitMockPlan(workers[0]!, makeMockPlan(), "complete", { hasExpansionsActive: true });
    expect(status.textContent).toBe("Overview ready");
    expect(controls.open).toBe(false);
    expect(status.previousElementSibling).toBe(notice);
    assertNotice();
  });

  it("disconnects table observers on filter changes and when a new estimate replaces cached tabs", () => {
    const originalRO = globalThis.ResizeObserver;
    const instances: Array<{ disconnected: boolean }> = [];
    globalThis.ResizeObserver = class MockResizeObserver {
      private record = { disconnected: false };
      constructor(_cb: ResizeObserverCallback) { instances.push(this.record); }
      observe(): void {}
      unobserve(): void {}
      disconnect(): void { this.record.disconnected = true; }
    } as unknown as typeof ResizeObserver;

    try {
      const root = document.getElementById("root")!;
      const workers = mountWithMockWorker(root);
      root.querySelector<HTMLTextAreaElement>("#save-text")!.value = "FAKE_SAVE_STRING";
      root.querySelector<HTMLButtonElement>("#run")!.click();
      emitMockPlan(workers[0]!, makeMockPlan());

      root.querySelector<HTMLButtonElement>("#tab-items")!.click();
      const count = instances.length;
      const input = root.querySelector<HTMLInputElement>("#panel-items .table-filter")!;
      input.value = "Dragon Shield";
      input.dispatchEvent(new Event("input"));
      expect(instances.length).toBe(count + 1);
      expect(instances[count - 1]!.disconnected).toBe(true);

      root.querySelector<HTMLButtonElement>("#tab-monsters")!.click();
      root.querySelector<HTMLButtonElement>("#run")!.click();
      expect(instances.length).toBeGreaterThan(0);
      expect(instances.every((instance) => instance.disconnected)).toBe(true);
    } finally {
      globalThis.ResizeObserver = originalRO;
    }
  });

  it("disconnects cached pet-table observers even when all pets become unlocked", () => {
    const originalRO = globalThis.ResizeObserver;
    const instances: Array<{ disconnected: boolean }> = [];
    globalThis.ResizeObserver = class MockResizeObserver {
      private record = { disconnected: false };
      constructor(_cb: ResizeObserverCallback) { instances.push(this.record); }
      observe(): void {}
      unobserve(): void {}
      disconnect(): void { this.record.disconnected = true; }
    } as unknown as typeof ResizeObserver;

    try {
      const root = document.getElementById("root")!;
      const worker = startMockRun(root, "SAVE");
      const plan = makeMockPlan({ petRows: [{
        petId: "cat", petName: "Cat", sourceKind: "dungeon", expectedHours: 1,
        wallHours: 0,
      }] });
      emitMockPlan(worker, plan, "baseline");
      root.querySelector<HTMLButtonElement>("#tab-pets")!.click();
      const petObserver = instances[instances.length - 1]!;
      const categories = plan.categories.map((category) =>
        category.key === "pets" ? { ...category, current: category.maximum } : category
      );
      emitMockPlan(worker, makeMockPlan({ ...plan, categories }), "complete");
      expect(root.querySelector("#panel-pets")!.textContent).toContain("All base-game pets unlocked.");
      expect(petObserver.disconnected).toBe(false);
      root.querySelector<HTMLButtonElement>("#run")!.click();
      expect(petObserver.disconnected).toBe(true);
    } finally {
      globalThis.ResizeObserver = originalRO;
    }
  });

  it("updates blocked and available Cape results without losing the item reader's place", () => {
    const root = document.getElementById("root")!;
    const worker = startMockRun(root, "SAVE");
    const id = worker.posted[0]!.id;
    const blocker = "Item melvorD:Burnt_Cave_Fish needs verification.";
    const base = makeMockPlan({
      categories: makeMockPlan().categories.map((category) =>
        category.key === "items" ? { ...category, remainingActiveHours: undefined, remainingWallHours: undefined, notes: blocker } : category
      ),
      blockers: [blocker],
      nextStretch: {
        action: "Cut oak logs", quantity: 25, upfrontGp: 1_500,
        setup: ["Equip axe"], inputs: ["Axe charges"], stop: "Switch at 25 logs",
      },
    });
    emitMockPlan(worker, base, "baseline", { phases: COMPLETE_PHASES });
    const summary = () => root.querySelector<HTMLElement>(".summary-panel")!;
    const text = () => summary().textContent!;
    expect(text()).toContain("45.2%");
    expect(text()).toContain("Cape time unavailable.");
    expect(text().split("Item Burnt Cave Fish needs verification.")).toHaveLength(2);
    expect(text()).not.toContain("melvorD:");
    expect(text()).toContain("25 × Cut oak logs");
    expect(text()).toContain("1,500 GP");
    expect(text()).toContain("Equip axe");
    expect(text()).toContain("Axe charges");
    expect(text()).toContain("Switch at 25 logs");
    expect(text()).not.toContain("420.5");
    expect(text()).not.toContain("380.2");
    expect(summary().querySelectorAll(".grid .card")).toHaveLength(4);
    expect(root.querySelector("#panel-roadmap")!.textContent).toContain("cannot be ranked");
    expect(root.querySelector("#panel-roadmap")!.textContent).not.toContain("No beneficial unlocks");

    root.querySelector<HTMLButtonElement>("#tab-items")!.click();
    const panel = root.querySelector<HTMLElement>("#panel-items")!;
    let filter = panel.querySelector<HTMLInputElement>("input[type=search]")!;
    filter.value = "Rare Dragon";
    filter.dispatchEvent(new Event("input", { bubbles: true }));
    filter.focus();
    filter.setSelectionRange(2, 6, "backward");
    let table = panel.querySelector<HTMLElement>(".table-wrap")!;
    table.scrollLeft = 31;
    table.scrollTop = 17;
    window.scrollTo(0, 42);
    expect(panel.querySelector("thead")!.textContent).not.toContain("hours");

    const checkpoint = (plan: CompletionEstimatePlan) => worker.emit({
      type: "overview", id, result: { plan, skills: [], phases: COMPLETE_PHASES },
    });
    const available = makeMockPlan({ totalExpectedHours: 0, totalActiveHours: 0, totalConcurrentWallHours: 0 });
    checkpoint(available);
    expect(text()).toContain("Average time to Cape0 h");
    expect(text()).toContain("Average active time0 h");
    expect(text()).toContain("Average concurrent time0 h");
    expect(text()).not.toContain(blocker);
    expect(text()).not.toContain("Cut oak logs");
    expect(panel.querySelector("thead")!.textContent).toContain("Avg. hours");
    expect(root.querySelector("#tab-items")!.getAttribute("aria-selected")).toBe("true");
    filter = panel.querySelector<HTMLInputElement>("input[type=search]")!;
    table = panel.querySelector<HTMLElement>(".table-wrap")!;
    expect(document.activeElement).toBe(filter);
    expect([filter.value, filter.selectionStart, filter.selectionEnd, filter.selectionDirection])
      .toEqual(["Rare Dragon", 2, 6, "backward"]);
    expect([table.scrollLeft, table.scrollTop, window.scrollY]).toEqual([31, 17, 42]);

    checkpoint(base);
    expect(text()).toContain("Item Burnt Cave Fish needs verification.");
    expect(text()).not.toContain("Average time to Cape");
    expect(panel.querySelector("thead")!.textContent).not.toContain("hours");
    expect(panel.querySelector<HTMLInputElement>("input[type=search]")!.value).toBe("Rare Dragon");
    expect(document.activeElement).toBe(panel.querySelector("input[type=search]"));
    expect(root.querySelector("#tab-items")!.getAttribute("aria-selected")).toBe("true");
  });

  it("renders conditional Raw Cave Fish discovery independently of Cape totals and preserves the item filter", () => {
    const root = document.getElementById("root")!;
    const worker = startMockRun(root, "CAVE_FISH_SAVE");
    const discovery = {
      routes: [
        {
          id: "net" as const,
          label: "Fishing Net · Trench of Despair",
          expectedSeconds: 143,
          perAttemptSuccess: 0.025,
          conditions: ["Bank has room for the side catch", "Stable 3.575 s mean cast time"],
        },
        {
          id: "fisherman" as const,
          label: "Pickpocket Fisherman",
          expectedSeconds: 2_960,
          perAttemptSuccess: 0.0338,
          attemptCap: 450,
          worstCaseFoodPerFail: 2,
          foodItemId: "melvorD:Strawberry_Cake_Perfect",
          foodItemName: "Perfect Strawberry Cake",
          foodSource: "equipped" as const,
          budgetedFoodQty: 900,
          fallbackProbability: 0.000001,
          conditions: ["Thieving level 54", "Food budget covers failed stuns"],
        },
      ],
      blockers: ["Import-time travel and restocking are not priced."],
    };
    const pendingFields = {
      capePending: true,
      totalExpectedHours: undefined,
      totalActiveHours: undefined,
      totalConcurrentWallHours: undefined,
      blockers: ["Cape timing is still pending."],
    };
    const pending = {
      ...makeMockPlan(pendingFields),
      caveFishDiscovery: discovery,
    } as CompletionEstimatePlan;
    emitMockPlan(worker, pending, "baseline", { phases: COMPLETE_PHASES });

    root.querySelector<HTMLButtonElement>("#tab-items")!.click();
    const panel = root.querySelector<HTMLElement>("#panel-items")!;
    const section = panel.querySelector<HTMLElement>("[data-cave-fish-discovery]");
    expect(section).not.toBeNull();
    expect(section!.textContent).toContain("Raw Cave Fish first discovery");
    expect(section!.textContent).toContain("Fishing Net · Trench of Despair");
    expect(section!.textContent).toContain("Pickpocket Fisherman");
    expect(section!.textContent).toContain("143 s");
    expect(section!.textContent).toContain("Average active time:");
    expect(section!.textContent).toContain("Safe food cap: 450 attempts (900 × Perfect Strawberry Cake equipped, up to 2 per failure; 0.0001% fallback chance).");
    expect(section!.textContent).not.toContain("percentile");
    expect(section!.textContent).not.toContain("median");
    expect(section!.textContent).toContain("2.5%");
    expect(section!.textContent).toContain("Bank has room for the side catch");
    expect(section!.textContent).toContain("Import-time travel and restocking are not priced.");
    expect(section!.textContent).toContain("Includes stun time and any dynamic food-budget Fishing fallback");
    expect(section!.textContent).toContain("excludes setup, restocking, and bank/check-in time");
    expect([...section!.querySelectorAll<HTMLElement>("[data-cave-fish-route]")]
      .map((node) => node.dataset.caveFishRoute)).toEqual(["net", "fisherman"]);

    const filter = panel.querySelector<HTMLInputElement>("input[type=search]")!;
    filter.value = "Rare Dragon";
    filter.dispatchEvent(new Event("input", { bubbles: true }));
    filter.focus();
    expect(document.activeElement).toBe(filter);

    const updated = {
      ...pending,
      caveFishDiscovery: {
        ...discovery,
        routes: [discovery.routes[0]!],
        blockers: [],
      },
    } as CompletionEstimatePlan;
    worker.emit({
      type: "overview", id: worker.posted[0]!.id,
      result: { plan: updated, skills: [], phases: COMPLETE_PHASES },
    });
    const updatedSection = panel.querySelector<HTMLElement>("[data-cave-fish-discovery]");
    expect(updatedSection).not.toBeNull();
    expect(updatedSection!.textContent).toContain("Fishing Net · Trench of Despair");
    expect(updatedSection!.textContent).not.toContain("Pickpocket Fisherman");
    expect(updatedSection!.textContent).not.toContain("Import-time travel");
    expect(panel.querySelector<HTMLInputElement>("input[type=search]")).toBe(filter);
    expect(document.activeElement).toBe(filter);
    expect(filter.value).toBe("Rare Dragon");
    expect(panel.querySelectorAll("tbody tr")).toHaveLength(1);

    const without = makeMockPlan(pendingFields) as CompletionEstimatePlan;
    worker.emit({
      type: "overview", id: worker.posted[0]!.id,
      result: { plan: without, skills: [], phases: COMPLETE_PHASES },
    });
    expect(panel.querySelector("[data-cave-fish-discovery]")).toBeNull();
    expect(panel.querySelector<HTMLInputElement>("input[type=search]")).toBe(filter);
    expect(document.activeElement).toBe(filter);
    expect(filter.value).toBe("Rare Dragon");
  });

  it("shows combat timing as unavailable on the initial plan", () => {
    const root = document.getElementById("root")!;
    const worker = startMockRun(root, "SAVE");
    const reason = "Combat XP awards are unverified.";
    const plan = makeMockPlan({
      combatSummary: { ownedLoadouts: [], milestoneLoadouts: [], slayerCoinsPerHour: 72 },
      combatXpDetail: {
        blockers: [reason], bySkillHours: {}, remainingXpBySkill: { "melvorD:Attack": 0.4 }, xpSegments: [],
      },
    });
    emitMockPlan(worker, plan, "baseline", { phases: COMPLETE_PHASES });
    root.querySelector<HTMLButtonElement>("#tab-combat")!.click();
    const combat = root.querySelector<HTMLElement>("#panel-combat")!;
    expect(combat.textContent).toContain("Combat time unavailable.");
    expect(combat.textContent).toContain(reason);
    expect(combat.textContent).toContain("Attack0.4");
    expect(combat.textContent).toContain("Slayer coins / h72");
    expect(combat.textContent).not.toContain("Average combat skill time");
    expect(combat.textContent).not.toContain("Average upkeep time");
  });

  it("refreshes cached combat details without exposing unverified durations", () => {
    const root = document.getElementById("root")!;
    const worker = startMockRun(root, "SAVE");
    const plan = makeMockPlan({
      combatXpDetail: {
        bySkillHours: { "melvorD:Attack": 123.45 },
        remainingXpBySkill: { "melvorD:Attack": 456 },
        xpSegments: [],
      },
    });
    emitMockPlan(worker, plan, "baseline", { phases: COMPLETE_PHASES });
    root.querySelector<HTMLButtonElement>("#tab-combat")!.click();
    const combat = root.querySelector<HTMLElement>("#panel-combat")!;
    expect(combat.textContent).toContain("123.45");
    expect(combat.textContent).toContain("Avg. hours");
    const blocked = { ...plan, blockers: ["Combat safety is unverified."], capePending: true };
    worker.emit({ type: "overview", id: worker.posted[0]!.id,
      result: { plan: blocked, skills: [], phases: COMPLETE_PHASES } });
    expect(root.querySelector(".summary-panel")!.textContent).toContain("Combat safety is unverified.");
    expect(root.querySelector(".summary-panel")!.textContent).toContain("Cape time unavailable");
    expect(root.querySelector(".summary-panel")!.textContent).not.toContain("Cape time pending");
    expect(combat.textContent).not.toContain("123.45");
    expect(combat.textContent).not.toContain("Avg. hours");
    expect(combat.textContent).toContain("456");
    expect(root.querySelector("#tab-combat")!.getAttribute("aria-selected")).toBe("true");

    const reason = "Combat XP timing needs a verified sequence of hits.";
    const untimed = {
      ...plan,
      combatSummary: { ownedLoadouts: [], milestoneLoadouts: [], slayerCoinsPerHour: 72 },
      combatXpDetail: {
        blockers: [reason], bySkillHours: {}, remainingXpBySkill: { "melvorD:Attack": 0.4 }, xpSegments: [],
      },
    };
    worker.emit({ type: "overview", id: worker.posted[0]!.id,
      result: { plan: untimed, skills: [], phases: COMPLETE_PHASES } });
    expect(combat.textContent).toContain("Combat time unavailable.");
    expect(combat.textContent).toContain(reason);
    expect(combat.textContent).toContain("Slayer coins / h72");
    expect(combat.textContent).toContain("Attack0.4");
    expect(combat.textContent).not.toContain("Average combat skill time");
    expect(combat.textContent).not.toContain("Average upkeep time");
    expect(combat.textContent).not.toContain("Avg. hours");
    worker.emit({ type: "overview", id: worker.posted[0]!.id,
      result: { plan, skills: [], phases: COMPLETE_PHASES } });
    expect(combat.textContent).toContain("123.45");
    expect(combat.textContent).not.toContain(reason);
  });

  it("distinguishes pending Cape work from blockers and does not claim incomplete roadmap results are negative", () => {
    const root = document.getElementById("root")!;
    const worker = startMockRun(root, "SAVE");
    const pending = makeMockPlan({ capePending: true, totalExpectedHours: undefined, totalActiveHours: undefined, totalConcurrentWallHours: undefined });
    const excluded = "Ancient Market: the cost of replacing maps is unknown.";
    emitMockPlan(worker, pending, "baseline", { phases: COMPLETE_PHASES, hasExpansionsActive: true, unavailableDetours: [excluded] });
    const details = root.querySelector<HTMLDetailsElement>("#panel-roadmap details")!;
    expect(details.textContent).toContain(excluded);
    details.open = true;
    expect(root.querySelector(".summary-panel")!.textContent).toContain("Cape time pending");
    expect(root.querySelector(".summary-panel")!.textContent).not.toContain("Cape time unavailable");
    expect(root.querySelector(".summary-panel")!.textContent).not.toContain("Average time to Cape");
    expect(root.querySelector("#panel-roadmap")!.textContent).toContain("waiting for a complete Cape route");

    worker.emit({
      type: "overview", id: worker.posted[0]!.id,
      result: { plan: makeMockPlan(), skills: [], phases: { ...COMPLETE_PHASES, roadmap: "partial" } },
    });
    const roadmap = root.querySelector("#panel-roadmap")!;
    expect(roadmap.querySelector("details")?.open).toBe(true);
    expect(root.querySelector(".summary-panel")!.textContent).toContain("Average time to Cape");
    expect(root.querySelector(".summary-panel")!.textContent).not.toContain(excluded);
    expect(roadmap.textContent).toContain("Search incomplete: roadmap.");
    expect(roadmap.textContent).not.toContain("No beneficial unlocks");
    expect(roadmap.textContent).not.toContain("Not evaluated within the minute.");
  });

  it("renders pinned 5-category summary, unsupported-mode banner, working tabs, and unclipped item search", () => {
    const workers: Array<{
      worker: WorkerLike;
      emit: (msg: WorkerResponse) => void;
      terminated: boolean;
      posted: WorkerRequest[];
    }> = [];

    const root = document.getElementById("root")!;
    mountApp(root, {
      catalogUrl: "./assets/catalog-test.json",
      createWorker: () => {
        const entry = {
          terminated: false,
          posted: [] as WorkerRequest[],
          worker: null as unknown as WorkerLike,
          emit: (msg: WorkerResponse) => {
            entry.worker.onmessage?.({ data: msg } as MessageEvent<WorkerResponse>);
          },
        };
        entry.worker = {
          onmessage: null,
          onerror: null,
          postMessage: (msg) => {
            entry.posted.push(msg);
          },
          terminate: () => {
            entry.terminated = true;
          },
        };
        workers.push(entry);
        return entry.worker;
      },
    });

    const textArea = root.querySelector<HTMLTextAreaElement>("#save-text")!;
    const runBtn = root.querySelector<HTMLButtonElement>("#run")!;
    const cancelBtn = root.querySelector<HTMLButtonElement>("#cancel")!;
    const controlsPanel = root.querySelector<HTMLDetailsElement>(".controls-panel")!;

    expect(controlsPanel.open).toBe(true);
    expect(root.querySelector('label[for="save-file"]')).not.toBeNull();
    expect(textArea.getAttribute("aria-label")).toBeTruthy();

    textArea.value = "FAKE_SAVE_STRING";
    runBtn.click();

    expect(workers.length).toBe(1);
    expect(runBtn.disabled).toBe(true);
    expect(cancelBtn.hidden).toBe(false);

    const reqId = workers[0]!.posted[0]!.id;
    workers[0]!.emit({
      type: "complete",
      id: reqId,
      skills: [],
      phases: COMPLETE_PHASES,
      plan: makeMockPlan({
        economySummary: {
          currentGp: 5_000_000,
          totalGpNeeded: 300_000_000,
          gpDeficit: 295_000_000,
          bestGpMethodName: "Dragon Javelins",
          activeGpPerHour: 3_000_000,
          passiveGpPerHour: 0,
          gpGrindHours: 98,
          currentSlayerCoins: 1000,
          slayerCoinsNeeded: 0,
          slayerCoinsDeficit: 0,
          slayerCoinsPerHour: 0,
          scGrindHours: 0,
          currentGpMethod: {
            name: "Mining (Ruby Ore + Gem Gloves)",
            gpPerHour: 700_000,
            setup: ["Equip Gem Gloves (500,000 GP per 2,000 charges)"],
          },
          townHallAdvice: {
            status: "locked",
            builtHalls: 0,
            maxHalls: 8,
            reason: "Township level 1 is below 80; Population 0 is below 40,000.",
          },
        },
        isSupportedMode: false,
        gamemodeName: "Adventure Mode",
        unsupportedReason: "Adventure Mode skill unlock gating is not modeled.",
      }),
      snapshot: {
        characterName: "Test Hero",
        gp: 5_000_000,
        slayerCoins: 1000,
        gamemodeId: "melvorF:Adventure",
        gamemodeName: "Adventure Mode",
        isHardcore: false,
        hasExpansionsActive: false,
        passiveSlotUnlocked: true,
      },
      bankAdvice: makeMockBankAdvice(),
      names: {
        skills: {},
        dungeons: {},
        monsters: { "melvorD:Dragon": "Red Dragon" },
        items: {},
        slayerAreas: {},
      },
    });

    expect(runBtn.disabled).toBe(false);
    expect(cancelBtn.hidden).toBe(true);
    expect(controlsPanel.open).toBe(false);
    expect(root.textContent).toContain("Unsupported gamemode:");
    expect(root.textContent).toContain("Adventure Mode skill unlock gating is not modeled.");
    expect(root.textContent).toContain("Skills (Lv 99)");
    expect(root.textContent).toContain("Passive slot unlocked");
    expect(root.querySelectorAll(".table-scroll-frame").length).toBeGreaterThan(0);
    expect(root.querySelectorAll(".summary-panel th.num").length).toBe(3);

    expect([...root.querySelectorAll("[role=tab]")].map((tab) => tab.id)).toEqual(
      ["roadmap", "skills", "items", "combat", "monsters", "pets", "bank"].map((key) => `tab-${key}`)
    );

    // Home / End keyboard navigation on the tablist
    const firstTab = root.querySelector<HTMLButtonElement>("#tab-roadmap")!;
    expect(firstTab.getAttribute("aria-selected")).toBe("true");
    firstTab.dispatchEvent(new KeyboardEvent("keydown", { key: "End", bubbles: true }));
    expect(root.querySelector<HTMLButtonElement>("#tab-bank")!.getAttribute("aria-selected")).toBe("true");
    root.querySelector<HTMLButtonElement>("#tab-bank")!.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Home", bubbles: true })
    );
    expect(firstTab.getAttribute("aria-selected")).toBe("true");

    // Switch to Items & Economy tab and verify all 120 rows render and filter cleanly
    const itemsTab = root.querySelector<HTMLButtonElement>("#tab-items")!;
    itemsTab.click();
    const advice = root.querySelector("#panel-items .tab-content .rec-grid")!;
    expect(advice.textContent).toContain("Best GP method now");
    expect(advice.textContent).toContain("Setup: Equip Gem Gloves (500,000 GP per 2,000 charges)");
    expect(root.querySelector("#panel-items")!.textContent).toContain("Town Halls locked");
    expect(root.querySelector("#panel-items")!.textContent).toContain("Township level 1 is below 80");
    expect(root.querySelector("#panel-items")!.textContent).not.toContain("more GP first");
    expect(root.querySelectorAll("#panel-items tbody tr").length).toBe(120);
    // Humanized source label instead of raw melvorD: ID
    expect(root.querySelector("#panel-items")?.textContent).toContain("Drop: Red Dragon");

    const filterInput = root.querySelector<HTMLInputElement>("#panel-items .table-filter")!;
    filterInput.value = "Dragon Shield";
    filterInput.dispatchEvent(new Event("input"));
    expect(root.querySelectorAll("#panel-items tbody tr").length).toBe(1);
    expect(root.querySelector("#panel-items tbody")?.textContent).toContain("Rare Dragon Shield");

    // Switch to Bank Slots tab and verify non-token pillar source renders
    root.querySelector<HTMLButtonElement>("#tab-bank")!.click();
    expect(root.querySelector("#panel-bank")?.textContent).toContain("Pillar of Generosity");

    // Errors re-open the Save & settings panel so the user can fix input.
    runBtn.click();
    workers[1]!.emit({ type: "error", id: workers[1]!.posted[0]!.id, message: "Bad save" });
    expect(controlsPanel.open).toBe(true);
  });

  it("terminates the worker cleanly when Cancel is clicked", () => {
    let terminated = false;
    const root = document.getElementById("root")!;
    mountApp(root, {
      catalogUrl: "./assets/catalog-test.json",
      createWorker: () => ({
        onmessage: null,
        onerror: null,
        postMessage: () => {},
        terminate: () => {
          terminated = true;
        },
      }),
    });

    root.querySelector<HTMLTextAreaElement>("#save-text")!.value = "FAKE_SAVE";
    root.querySelector<HTMLButtonElement>("#run")!.click();
    root.querySelector<HTMLButtonElement>("#cancel")!.click();

    expect(terminated).toBe(true);
    expect(root.querySelector<HTMLButtonElement>("#run")!.disabled).toBe(false);
    expect(root.querySelector("#status")!.textContent).toMatch(/cancelled/i);
  });

  it("recovers cleanly after a transient catalog fetch failure (non-sticky cache)", async () => {
    let calls = 0;
    const fakeFetch = vi.fn(async () => {
      calls += 1;
      if (calls === 1) {
        return new Response("Service Unavailable", { status: 503 });
      }
      return new Response(
        JSON.stringify({
          format: "cape-catalog-v2",
          data: { items: [] },
          skillTemplates: [],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    }) as unknown as typeof fetch;

    await expect(loadCatalogWithRetry("./catalog-retry.json", fakeFetch)).rejects.toThrow(/HTTP 503/);
    const catalog = await loadCatalogWithRetry("./catalog-retry.json", fakeFetch);
    expect(catalog.format).toBe("cape-catalog-v2");
    expect(calls).toBe(2);
  });

  it("rejects mismatched catalog format versions with an actionable error", () => {
    expect(() => validateCatalog({ format: "cape-catalog-v1" })).toThrow(/Unsupported catalog format/);
  });

  it("keeps Pets advice pending until results arrive and separates current farming from completion time", () => {
    const root = document.getElementById("root")!;
    const entry = startMockRun(root, "FAKE_SAVE_STRING");
    const petRows = [
      {
        petId: "dungeon-cat",
        petName: "Dungeon Cat",
        sourceKind: "dungeon",
        expectedHours: 0,
      },
      {
        petId: "township-dog",
        petName: "Township Dog",
        sourceKind: "townshipTick",
        expectedHours: 0,
        wallHours: 120,
      },
      {
        petId: "cave-bat",
        petName: "Cave Bat",
        sourceKind: "dungeon",
        blocker: "No idle-safe clear for melvorF:Volcanic_Cave.",
      },
    ];
    const petFarms = {
      active: {
        petId: "dungeon-cat",
        petName: "Dungeon Cat",
        method: "Clear Spider Forest",
        expectedHours: 6.25,
        setup: ["Equip your ranged kit"],
      },
      passive: {
        petId: "township-dog",
        petName: "Township Dog",
        method: "Wait for Township ticks",
        expectedHours: 120,
        setup: [],
      },
      manual: {
        petId: "manual-bat",
        petName: "Manual Bat",
        method: "Clear the dungeon with manual eating",
        expectedHours: 3,
        setup: ["Bring cooked fish"],
      },
    };
    emitMockPlan(entry, makeMockPlan({ petRows }), "baseline", {
      phases: { ...COMPLETE_PHASES, pets: "running", routes: "pending" },
    });
    root.querySelector<HTMLButtonElement>("#tab-pets")!.click();

    let panel = root.querySelector<HTMLElement>("#panel-pets")!;
    expect(panel.textContent).toContain("Checking pet farms…");
    expect(panel.textContent).not.toContain("Clear Spider Forest");
    expect(panel.querySelector("h3")?.textContent).toBe("Remaining pet time in the completion plan");
    expect([...panel.querySelectorAll("tbody tr")].map((row) =>
      [...row.querySelectorAll("td")].map((cell) => cell.textContent)
    )).toEqual([
      ["Dungeon Cat", "dungeon", "0", "—", ""],
      ["Township Dog", "townshipTick", "0", "120", ""],
      ["Cave Bat", "dungeon", "—", "—", "Unavailable: No idle-safe clear for Volcanic Cave."],
    ]);
    const filter = panel.querySelector<HTMLInputElement>(".table-filter")!;
    filter.value = "volcanic cave";
    filter.dispatchEvent(new Event("input"));
    expect([...panel.querySelectorAll("tbody td:first-child")].map((cell) => cell.textContent)).toEqual(["Cave Bat"]);
    filter.value = "";
    filter.dispatchEvent(new Event("input"));

    emitMockPlan(entry, makeMockPlan({ advicePending: false, petRows, petFarms }));
    panel = root.querySelector<HTMLElement>("#panel-pets")!;
    const [active, passive, manual] = [...panel.querySelectorAll(".rec-grid .rec-card")];
    expect(active?.querySelector(".label")?.textContent).toBe("Quickest active pet farm now");
    expect(active?.textContent).toContain("Dungeon Cat");
    expect(active?.textContent).toContain("Clear Spider Forest");
    expect(active?.textContent).toContain("6.25 h average elapsed time (modeled, not a guarantee)");
    expect(active?.textContent).toContain("Setup: Equip your ranged kit");
    expect(passive?.querySelector(".label")?.textContent).toBe("Quickest passive pet now");
    expect(passive?.textContent).toContain("Township Dog");
    expect(passive?.textContent).toContain("Wait for Township ticks");
    expect(passive?.textContent).toContain("120 h average elapsed time");
    expect(manual?.querySelector(".label")?.textContent).toBe("Manual play required — not idle-safe");
    expect(manual?.textContent).toContain("Manual Bat");
    expect(manual?.textContent).toContain("Setup: Bring cooked fish");
  });

  it("distinguishes unavailable Pets farming recommendations from unlocking every base-game pet", () => {
    const root = document.getElementById("root")!;
    const entry = startMockRun(root, "FAKE_SAVE_STRING");
    const plan = makeMockPlan({ petFarms: {} });
    emitMockPlan(entry, plan, "baseline", { phases: { ...COMPLETE_PHASES, routes: "running" } });
    root.querySelector<HTMLButtonElement>("#tab-pets")!.click();

    let panel = root.querySelector<HTMLElement>("#panel-pets")!;
    expect(panel.textContent).toContain("No remaining pet has an idle-safe active farm");
    expect(panel.textContent).toContain("No remaining pet has a passive farm");
    expect(panel.textContent).not.toContain("All base-game pets unlocked.");

    const categories = plan.categories.map((category) =>
      category.key === "pets" ? { ...category, current: category.maximum } : category
    );
    emitMockPlan(entry, makeMockPlan({ categories, advicePending: true }));
    panel = root.querySelector<HTMLElement>("#panel-pets")!;
    expect(panel.textContent).toBe("All base-game pets unlocked.");
    expect(panel.querySelector(".rec-grid, .table-filter")).toBeNull();
  });

  it("sorts the filtered Pets rows by raw average hours and keeps header focus", () => {
    const root = document.getElementById("root")!;
    const entry = startMockRun(root, "FAKE_SAVE_STRING");
    const pets = [
      ["Slow Gecko", 10],
      ["Round Beetle", 2.002],
      ["Short Cat", 2],
      ["Round Bat", 2.001],
      ["Passive Gecko", undefined],
      ["Tied Gnat", 2.002],
    ] as const;
    const petRows = pets.map(([petName, activeHours]) => ({
      petId: petName,
      petName,
      sourceKind: activeHours === undefined ? "townshipTick" : "dungeon",
      expectedHours: activeHours ?? 0,
      wallHours: activeHours === undefined ? 120 : undefined,
    }));
    emitMockPlan(entry, makeMockPlan({ petRows }));
    root.querySelector<HTMLButtonElement>("#tab-pets")!.click();
    const panel = root.querySelector<HTMLElement>("#panel-pets")!;
    const filter = panel.querySelector<HTMLInputElement>(".table-filter")!;
    const activeHeader = "thead th:nth-child(3)";
    const headerButton = () => panel.querySelector<HTMLButtonElement>(`${activeHeader} button`)!;
    const names = () => [...panel.querySelectorAll("tbody tr td:first-child")].map((cell) => cell.textContent);
    const search = (query: string): void => {
      filter.value = query;
      filter.dispatchEvent(new Event("input"));
    };

    expect(panel.querySelectorAll("thead th button")).toHaveLength(4);
    expect(panel.querySelector("[aria-sort]")).toBeNull();
    expect(names()).toEqual(pets.map(([name]) => name));
    search("dungeon");
    expect(panel.textContent).toContain("Showing 5 of 6 rows");
    expect(names()).toEqual(["Slow Gecko", "Round Beetle", "Short Cat", "Round Bat", "Tied Gnat"]);

    // Keyboard activation of a native button produces a click with detail 0.
    const firstHeader = headerButton();
    expect(firstHeader.type).toBe("button");
    firstHeader.focus();
    firstHeader.dispatchEvent(new MouseEvent("click", { bubbles: true, detail: 0 }));
    expect(document.activeElement).toBe(headerButton());
    expect(panel.querySelector(activeHeader)?.getAttribute("aria-sort")).toBe("ascending");
    expect(names()).toEqual(["Short Cat", "Round Bat", "Round Beetle", "Tied Gnat", "Slow Gecko"]);
    expect([...panel.querySelectorAll("tbody td:nth-child(3)")].slice(0, 4).map((cell) => cell.textContent))
      .toEqual(["2", "2", "2", "2"]);
    search("");
    expect(names()).toEqual(["Passive Gecko", "Short Cat", "Round Bat", "Round Beetle", "Tied Gnat", "Slow Gecko"]);

    search("gecko");
    headerButton().click();
    expect(panel.querySelector(activeHeader)?.getAttribute("aria-sort")).toBe("descending");
    expect(names()).toEqual(["Slow Gecko", "Passive Gecko"]);
    search("");
    expect(names()).toEqual(["Slow Gecko", "Round Beetle", "Tied Gnat", "Round Bat", "Short Cat", "Passive Gecko"]);

    panel.querySelector<HTMLButtonElement>("thead th:first-child button")!.click();
    expect(panel.querySelector("thead th:first-child")?.getAttribute("aria-sort")).toBe("ascending");
    expect(panel.querySelector(activeHeader)?.getAttribute("aria-sort")).toBeNull();
    expect(names()).toEqual(["Passive Gecko", "Round Bat", "Round Beetle", "Short Cat", "Slow Gecko", "Tied Gnat"]);
  });

  it("refreshes pet rows while keeping the active filter, sort, focus and table scroll", () => {
    const root = document.getElementById("root")!;
    const worker = startMockRun(root, "SAVE");
    const plan = makeMockPlan({ petRows: [
      { petId: "cat", petName: "Cat", sourceKind: "dungeon", expectedHours: 2 },
      { petId: "fox", petName: "Fox", sourceKind: "monster", expectedHours: 7 },
    ] });
    emitMockPlan(worker, plan, "baseline", { phases: COMPLETE_PHASES });
    root.querySelector<HTMLButtonElement>("#tab-pets")!.click();
    const panel = root.querySelector<HTMLElement>("#panel-pets")!;
    const filter = panel.querySelector<HTMLInputElement>("input[type=search]")!;
    filter.value = "cat";
    filter.dispatchEvent(new Event("input", { bubbles: true }));
    panel.querySelector<HTMLButtonElement>("th:nth-child(3) button")!.click();
    const header = panel.querySelector<HTMLButtonElement>("th:nth-child(3) button")!;
    header.focus();
    panel.querySelector<HTMLElement>(".table-wrap")!.scrollLeft = 24;
    worker.emit({ type: "overview", id: worker.posted[0]!.id, result: {
      plan: { ...plan, petRows: [
        ...plan.petRows!,
        { petId: "cat3", petName: "Blocked Cat", sourceKind: "monster", blocker: "No verified roll." },
        { petId: "cat2", petName: "Second Cat", sourceKind: "dungeon", expectedHours: 1 },
      ] }, skills: [], phases: COMPLETE_PHASES,
    } });
    expect(panel.querySelector<HTMLInputElement>("input[type=search]")!.value).toBe("cat");
    expect([...panel.querySelectorAll("tbody td:first-child")].map((cell) => cell.textContent))
      .toEqual(["Second Cat", "Cat", "Blocked Cat"]);
    expect(panel.querySelector("tbody tr:last-child td:last-child")?.textContent).toBe("Unavailable: No verified roll.");
    expect(panel.querySelector("th:nth-child(3)")!.getAttribute("aria-sort")).toBe("ascending");
    expect(document.activeElement).toBe(panel.querySelector("th:nth-child(3) button"));
    expect(panel.querySelector<HTMLElement>(".table-wrap")!.scrollLeft).toBe(24);
    panel.querySelector<HTMLButtonElement>("th:nth-child(3) button")!.click();
    expect([...panel.querySelectorAll("tbody td:first-child")].map((cell) => cell.textContent))
      .toEqual(["Cat", "Second Cat", "Blocked Cat"]);
  });

  it("retains the Pets filter and sort at completion, and clears both for the next estimate", () => {
    const root = document.getElementById("root")!;
    const workers = mountWithMockWorker(root);
    const save = root.querySelector<HTMLTextAreaElement>("#save-text")!;
    const run = root.querySelector<HTMLButtonElement>("#run")!;
    const pets = [
      ["Quick Cat", "dungeon", 2],
      ["Forest Fox", "monster", 12],
      ["Slow Cat", "dungeon", 10],
    ] as const;
    const petRows = pets.map(([petName, sourceKind, hours]) => ({
      petId: petName,
      petName,
      sourceKind,
      expectedHours: hours,
    }));
    save.value = "FIRST_FAKE_SAVE";
    run.click();
    emitMockPlan(workers[0]!, makeMockPlan({ advicePending: true, petRows }), "baseline");
    expect(root.querySelector<HTMLButtonElement>("#run")!.disabled).toBe(true);
    root.querySelector<HTMLButtonElement>("#tab-pets")!.click();
    let panel = root.querySelector<HTMLElement>("#panel-pets")!;
    const filter = panel.querySelector<HTMLInputElement>(".table-filter")!;
    filter.value = "cat";
    filter.dispatchEvent(new Event("input"));
    const timeHeader = panel.querySelector<HTMLButtonElement>("th:nth-child(3) button")!;
    timeHeader.click();
    timeHeader.click();
    expect([...panel.querySelectorAll("tbody td:first-child")].map((cell) => cell.textContent))
      .toEqual(["Slow Cat", "Quick Cat"]);

    emitMockPlan(workers[0]!, makeMockPlan({ advicePending: false, petRows }));
    expect(root.querySelector("#tab-pets")?.getAttribute("aria-selected")).toBe("true");
    panel = root.querySelector<HTMLElement>("#panel-pets")!;
    expect(panel.querySelector<HTMLInputElement>(".table-filter")?.value).toBe("cat");
    expect(panel.querySelector("th[aria-sort]")?.getAttribute("aria-sort")).toBe("descending");
    expect([...panel.querySelectorAll("tbody td:first-child")].map((cell) => cell.textContent))
      .toEqual(["Slow Cat", "Quick Cat"]);

    save.value = "SECOND_FAKE_SAVE";
    run.click();
    emitMockPlan(workers[1]!, makeMockPlan({ advicePending: true, petRows }), "baseline");
    expect(root.querySelector("#tab-pets")?.getAttribute("aria-selected")).toBe("true");
    panel = root.querySelector<HTMLElement>("#panel-pets")!;
    expect(panel.querySelector<HTMLInputElement>(".table-filter")?.value).toBe("");
    expect(panel.querySelector("th[aria-sort]")).toBeNull();
    expect([...panel.querySelectorAll("tbody td:first-child")].map((cell) => cell.textContent))
      .toEqual(["Quick Cat", "Forest Fox", "Slow Cat"]);
  });

  it("persists keyboard tab selection across baseline and complete renders", () => {
    const workers: Array<{
      worker: WorkerLike;
      emit: (msg: WorkerResponse) => void;
      posted: WorkerRequest[];
    }> = [];
    const root = document.getElementById("root")!;
    mountApp(root, {
      catalogUrl: "./assets/catalog-test.json",
      createWorker: () => {
        const entry = {
          posted: [] as WorkerRequest[],
          worker: null as unknown as WorkerLike,
          emit: (msg: WorkerResponse) => {
            entry.worker.onmessage?.({ data: msg } as MessageEvent<WorkerResponse>);
          },
        };
        entry.worker = {
          onmessage: null,
          onerror: null,
          postMessage: (msg) => entry.posted.push(msg),
          terminate: () => {},
        };
        workers.push(entry);
        return entry.worker;
      },
    });

    root.querySelector<HTMLTextAreaElement>("#save-text")!.value = "FAKE_SAVE_STRING";
    root.querySelector<HTMLButtonElement>("#run")!.click();
    const reqId = workers[0]!.posted[0]!.id;
    const payload = {
      id: reqId,
      plan: makeMockPlan(),
      skills: [],
      phases: COMPLETE_PHASES,
      snapshot: {
        characterName: "Keyboard Test",
        gp: 1_000,
        slayerCoins: 0,
        gamemodeId: "melvorD:Standard",
        gamemodeName: "Standard Mode",
        isHardcore: false,
        hasExpansionsActive: false,
        passiveSlotUnlocked: false,
      },
      bankAdvice: makeMockBankAdvice(),
      names: { skills: {}, dungeons: {}, monsters: {}, items: {}, slayerAreas: {} },
    };

    workers[0]!.emit({ type: "baseline", ...payload, phases: BASELINE_PHASES });
    root
      .querySelector<HTMLButtonElement>("#tab-skills")!
      .dispatchEvent(new KeyboardEvent("keydown", { key: "End", bubbles: true }));
    expect(root.querySelector<HTMLButtonElement>("#tab-bank")!.getAttribute("aria-selected")).toBe("true");

    workers[0]!.emit({ type: "complete", ...payload });
    expect(root.querySelector<HTMLButtonElement>("#tab-bank")!.getAttribute("aria-selected")).toBe("true");

    root
      .querySelector<HTMLButtonElement>("#tab-bank")!
      .dispatchEvent(new KeyboardEvent("keydown", { key: "Home", bubbles: true }));
    expect(root.querySelector<HTMLButtonElement>("#tab-roadmap")!.getAttribute("aria-selected")).toBe("true");

    root
      .querySelector<HTMLButtonElement>("#tab-roadmap")!
      .dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
    expect(root.querySelector<HTMLButtonElement>("#tab-skills")!.getAttribute("aria-selected")).toBe("true");

    root.querySelector<HTMLButtonElement>("#run")!.click();
    workers[1]!.emit({
      type: "complete",
      ...payload,
      id: workers[1]!.posted[0]!.id,
      plan: makeMockPlan({
        economySummary: {
          currentGp: 1_000,
          totalGpNeeded: 0,
          gpDeficit: 0,
          bestGpMethodName: "Dragon Javelins",
          activeGpPerHour: 3_000_000,
          passiveGpPerHour: 0,
          gpGrindHours: 0,
          currentSlayerCoins: 0,
          slayerCoinsNeeded: 0,
          slayerCoinsDeficit: 0,
          slayerCoinsPerHour: 0,
          scGrindHours: 0,
        },
      }),
    });
    expect(root.querySelector<HTMLButtonElement>("#tab-skills")!.getAttribute("aria-selected")).toBe("true");
    root.querySelector<HTMLButtonElement>("#tab-items")!.click();
    expect(root.querySelector("#panel-items")!.textContent).toContain("No modeled method available");
    expect(root.querySelector("#panel-items")!.textContent).toContain(
      "None of the modeled methods is reachable at your current levels."
    );
  });

  it("renders GP method cards and filterable skill lanes independently of projections", () => {
    const root = document.getElementById("root")!;
    const workers = mountWithMockWorker(root);
    root.querySelector<HTMLTextAreaElement>("#save-text")!.value = "PINNED_GP_SAVE";
    root.querySelector<HTMLButtonElement>("#run")!.click();

    const activeWinner: GpPick = {
      name: "Fisherman (Leprechaun + Monkey)",
      gpPerHour: 450_000,
      setup: ["Equip Leprechaun", "Equip Monkey"],
      leadSkillIds: ["melvorD:Thieving"],
      skillIds: ["melvorD:Thieving", "melvorD:Summoning", "melvorD:Fishing"],
    };
    const activeDirect: GpPick = {
      name: "Thieving (Leprechaun)",
      gpPerHour: 300_000,
      setup: ["Equip Leprechaun"],
      leadSkillIds: ["melvorD:Thieving"],
      skillIds: ["melvorD:Thieving"],
    };
    const miningPick: GpPick = {
      name: "Mining (Ruby Ore)",
      gpPerHour: 600_000,
      setup: ["Equip Gem Gloves"],
      leadSkillIds: ["melvorD:Mining"],
      skillIds: ["melvorD:Mining"],
    };
    const alphaPick: GpPick = {
      name: "Alpha method",
      gpPerHour: 300_000,
      setup: [],
      leadSkillIds: ["melvorD:Alpha"],
      skillIds: ["melvorD:Alpha"],
    };
    const zetaPick: GpPick = {
      name: "Zeta method",
      gpPerHour: 300_000,
      setup: [],
      leadSkillIds: ["melvorD:Zeta"],
      skillIds: ["melvorD:Zeta"],
    };
    const passivePick: GpPick = {
      name: "Township Taxes",
      gpPerHour: 120_000,
      setup: ["Build Town Hall"],
      leadSkillIds: ["melvorD:Township"],
      skillIds: ["melvorD:Township", "melvorD:Farming"],
    };
    const manualPick: GpPick = {
      name: "Manual Dungeon Run",
      gpPerHour: 900_000,
      setup: ["Use prayer potions"],
      leadSkillIds: ["melvorD:Attack"],
      skillIds: ["melvorD:Attack", "melvorD:Hitpoints"],
    };
    const manualOnlyPick: GpPick = {
      name: "Manual Smithing",
      gpPerHour: 80_000,
      setup: ["Use Smithing potion"],
      leadSkillIds: ["melvorD:Smithing"],
      skillIds: ["melvorD:Smithing"],
    };
    const gpComparison: GpComparison = {
      active: activeWinner,
      passive: passivePick,
      manual: manualPick,
      rows: [
        { skillId: "melvorD:Thieving", skillName: "Thieving", lane: "active", best: activeWinner, direct: activeDirect },
        { skillId: "melvorD:Zeta", skillName: "Zeta", lane: "active", best: zetaPick },
        { skillId: "melvorD:Summoning", skillName: "Summoning", lane: "active", best: activeWinner },
        { skillId: "melvorD:Farming", skillName: "Farming", lane: "active", reason: "Locked" },
        { skillId: "melvorD:Mining", skillName: "Mining", lane: "active", best: miningPick, direct: miningPick },
        { skillId: "melvorD:Smithing", skillName: "Smithing", lane: "active", manual: manualOnlyPick },
        { skillId: "melvorD:Alpha", skillName: "Alpha", lane: "active", best: alphaPick, direct: alphaPick },
        { skillId: "melvorD:Fishing", skillName: "Fishing", lane: "active", best: activeWinner, direct: activeWinner },
        { skillId: "melvorD:Astrology", skillName: "Astrology", lane: "active", reason: "Missing supply data" },
        { skillId: "melvorD:Farming", skillName: "Farming", lane: "passive", best: passivePick },
        { skillId: "melvorD:Cooking", skillName: "Cooking", lane: "passive", reason: "No profitable method" },
        { skillId: "melvorD:Township", skillName: "Township", lane: "passive", best: passivePick },
      ],
    };

    workers[0]!.emit({
      type: "complete",
      id: workers[0]!.posted[0]!.id,
      plan: makeMockPlan({ gpComparison }),
      skills: [],
      phases: COMPLETE_PHASES,
      snapshot: {
        characterName: "GP Test",
        gp: 1_000,
        slayerCoins: 0,
        gamemodeId: "melvorD:Standard",
        gamemodeName: "Standard Mode",
        isHardcore: false,
        hasExpansionsActive: false,
        passiveSlotUnlocked: false,
      },
      bankAdvice: makeMockBankAdvice(),
      names: { skills: {}, dungeons: {}, monsters: {}, items: {}, slayerAreas: {} },
    });

    root.querySelector<HTMLButtonElement>("#tab-items")!.click();
    const panel = root.querySelector<HTMLElement>("#panel-items")!;
    const content = panel.querySelector<HTMLElement>(".tab-content")!;
    expect(content.querySelector(".filterable-table")).not.toBeNull();

    const advice = content.querySelector<HTMLElement>(".rec-grid")!;
    expect(advice.textContent).toContain("Best GP method now");
    expect(advice.textContent).toContain(activeWinner.name);
    expect(advice.textContent).toContain("~450,000 GP/h at your current levels (modeled).");
    expect(advice.textContent).toContain("Setup: Equip Leprechaun");
    expect(advice.textContent).toContain("Setup: Equip Monkey");
    expect(advice.textContent).toContain("Best passive GP method now");
    expect(advice.textContent).toContain(passivePick.name);
    expect(advice.textContent).toContain("Setup: Build Town Hall");
    expect(advice.textContent).toContain("Manual play required — not idle-safe");
    expect(advice.textContent).toContain(manualPick.name);
    expect(advice.textContent).toContain("Setup: Use prayer potions");
    expect(panel.textContent).not.toContain("Town Hall status");
    expect(panel.textContent).not.toContain("Current GP");

    const comparison = content.querySelector<HTMLElement>(".gp-skill-comparison")!;
    expect(comparison.querySelector("h3")?.textContent).toBe("GP by skill now");
    expect(comparison.textContent).toContain("repeated rates are not additive");
    const tables = [...comparison.querySelectorAll<HTMLElement>(".filterable-table")];
    expect(tables).toHaveLength(2);
    const [activeTable, passiveTable] = tables as [HTMLElement, HTMLElement];

    /** Returns the table row for a skill by its first cell. */
    const rowFor = (table: HTMLElement, skill: string) =>
      [...table.querySelectorAll<HTMLTableRowElement>("tbody tr")].find(
        (tr) => tr.querySelector("td")?.textContent === skill
      )!;

    expect([...activeTable.querySelectorAll("thead th")].map((th) => th.textContent)).toEqual([
      "Skill",
      "Best method including support",
      "Net GP/h",
      "Best led by this skill",
      "Net GP/h",
    ]);
    expect([...activeTable.querySelectorAll("tbody tr td:first-child")].map((td) => td.textContent)).toEqual([
      "Mining",
      "Fishing",
      "Summoning",
      "Thieving",
      "Alpha",
      "Zeta",
      "Astrology",
      "Farming",
      "Smithing",
    ]);

    const thievingRow = rowFor(activeTable, "Thieving");
    expect(thievingRow.textContent).toContain("Fisherman (Leprechaun + Monkey)");
    expect(thievingRow.textContent).toContain("Leads this method");
    expect(thievingRow.textContent).toContain("450,000");
    expect(thievingRow.textContent).toContain("Thieving (Leprechaun)");
    expect(thievingRow.textContent).toContain("300,000");
    const summoningRow = rowFor(activeTable, "Summoning");
    expect(summoningRow.textContent).toContain("Supplies support");
    expect(summoningRow.querySelectorAll("td")[4]?.textContent).toBe("—");
    expect(summoningRow.textContent).toContain("No profitable direct method");
    const fishingRow = rowFor(activeTable, "Fishing");
    expect(fishingRow.querySelectorAll("td")[3]?.textContent).toBe("Same");
    expect(fishingRow.querySelectorAll("td")[4]?.textContent).toBe("—");
    const smithingRow = rowFor(activeTable, "Smithing");
    expect(smithingRow.textContent).toContain("Manual only — not idle-safe: Manual Smithing");
    expect(smithingRow.textContent).toContain("80,000 GP/h");
    expect(smithingRow.textContent).toContain("Setup: Use Smithing potion");
    expect(smithingRow.querySelectorAll("td")[2]?.textContent).toBe("—");
    const astrologyRow = rowFor(activeTable, "Astrology");
    expect(astrologyRow.textContent).toContain("Missing supply data");
    expect(astrologyRow.querySelectorAll("td")[2]?.textContent).toBe("—");
    expect(rowFor(activeTable, "Farming").textContent).toContain("Locked");

    expect([...passiveTable.querySelectorAll("tbody tr td:first-child")].map((td) => td.textContent)).toEqual([
      "Farming",
      "Township",
      "Cooking",
    ]);
    expect(rowFor(passiveTable, "Farming").textContent).toContain("Supplies support");
    expect(rowFor(passiveTable, "Township").textContent).toContain("Leads this method");
    expect(rowFor(passiveTable, "Cooking").textContent).toContain("No profitable method");

    const filter = activeTable.querySelector<HTMLInputElement>(".table-filter")!;
    filter.value = "Summoning";
    filter.dispatchEvent(new Event("input"));
    expect(activeTable.querySelectorAll("tbody tr")).toHaveLength(1);
    expect(activeTable.querySelector("tbody")?.textContent).toContain("Summoning");
    expect(passiveTable.querySelectorAll("tbody tr")).toHaveLength(3);
  });

  it("keeps saved Town Hall status separate and replaces pending GP advice on completion", () => {
    const root = document.getElementById("root")!;
    const workers = mountWithMockWorker(root);
    root.querySelector<HTMLTextAreaElement>("#save-text")!.value = "PINNED_PENDING_GP_SAVE";
    root.querySelector<HTMLButtonElement>("#run")!.click();
    const reqId = workers[0]!.posted[0]!.id;
    const snapshot = {
      characterName: "Pending GP Hero",
      gp: 2_000_000,
      slayerCoins: 0,
      gamemodeId: "melvorD:Standard",
      gamemodeName: "Standard Mode",
      isHardcore: false,
      hasExpansionsActive: false,
      passiveSlotUnlocked: false,
    };
    const pendingEco: NonNullable<CompletionEstimatePlan["economySummary"]> = {
      currentGp: 2_000_000,
      totalGpNeeded: 100_000_000,
      gpDeficit: 98_000_000,
      bestGpMethodName: "Projected baseline winner",
      activeGpPerHour: 100_000,
      gpGrindHours: 10,
      currentSlayerCoins: 0,
      slayerCoinsNeeded: 0,
      slayerCoinsDeficit: 0,
      slayerCoinsPerHour: 0,
      scGrindHours: 0,
      currentGpMethod: {
        name: "Stale current method",
        gpPerHour: 100_000,
        setup: ["Stale setup"],
      },
      townHallAdvice: {
        status: "unknown",
        builtHalls: 1,
        maxHalls: 8,
        reason: "Future repair costs are unverified.",
      },
    };

    workers[0]!.emit({
      type: "baseline",
      id: reqId,
      plan: makeMockPlan({ economySummary: pendingEco, capePending: true, totalExpectedHours: undefined }),
      skills: [],
      phases: { ...COMPLETE_PHASES, gp: "running", pets: "pending", routes: "pending" },
      snapshot,
      bankAdvice: makeMockBankAdvice(),
      names: { skills: {}, dungeons: {}, monsters: {}, items: {}, slayerAreas: {} },
    });
    root.querySelector<HTMLButtonElement>("#tab-items")!.click();
    let panel = root.querySelector<HTMLElement>("#panel-items")!;
    expect(panel.textContent).toContain("Comparing GP methods…");
    expect(panel.textContent).not.toContain("Best GP method now");
    expect(panel.textContent).not.toContain("No modeled method available");
    expect(panel.textContent).not.toContain("Stale current method");
    expect(panel.textContent).not.toContain("Stale setup");
    expect(panel.textContent).not.toContain("GP by skill now");
    expect(panel.textContent).toContain("Town Hall status");
    expect(panel.textContent).toContain("1 of 8 built.");
    expect(panel.textContent).toContain("Future repair costs are unverified.");
    expect(panel.textContent).toContain("Current Township tax: unavailable.");
    expect(panel.textContent).not.toContain("Projected baseline winner");

    const finalActive: GpPick = {
      name: "Final Active Method",
      gpPerHour: 500_000,
      setup: ["Equip final gear"],
      leadSkillIds: ["melvorD:Mining"],
      skillIds: ["melvorD:Mining"],
    };
    const finalPassive: GpPick = {
      name: "Township Taxes",
      gpPerHour: 120_000,
      setup: ["Build Town Hall"],
      leadSkillIds: ["melvorD:Township"],
      skillIds: ["melvorD:Township"],
    };
    const finalComparison: GpComparison = {
      active: finalActive,
      passive: finalPassive,
      rows: [
        { skillId: "melvorD:Mining", skillName: "Mining", lane: "active", best: finalActive, direct: finalActive },
        { skillId: "melvorD:Township", skillName: "Township", lane: "passive", best: finalPassive, direct: finalPassive },
      ],
    };
    const finalEco: NonNullable<CompletionEstimatePlan["economySummary"]> = {
      ...pendingEco,
      passiveGpPerHour: 0,
      currentGpMethod: { name: "Legacy should not win", gpPerHour: 1, setup: [] },
    };

    workers[0]!.emit({
      type: "complete",
      id: reqId,
      plan: makeMockPlan({ gpComparison: finalComparison, economySummary: finalEco }),
      skills: [],
      phases: COMPLETE_PHASES,
      snapshot,
      bankAdvice: makeMockBankAdvice(),
      names: { skills: {}, dungeons: {}, monsters: {}, items: {}, slayerAreas: {} },
    });

    panel = root.querySelector<HTMLElement>("#panel-items")!;
    expect(root.querySelector<HTMLButtonElement>("#tab-items")!.getAttribute("aria-selected")).toBe("true");
    expect(panel.textContent).not.toContain("Comparing GP methods…");
    expect(panel.textContent).toContain("GP by skill now");
    expect(panel.textContent).not.toContain("Stale current method");
    expect(panel.textContent).not.toContain("Legacy should not win");
    expect(panel.textContent).toContain("Current Township tax: 0 GP per update.");
    expect(panel.textContent).not.toContain("Current Township tax: unavailable.");

    const content = panel.querySelector<HTMLElement>(".tab-content")!;
    expect(content.querySelector(".gp-skill-comparison")).not.toBeNull();
    expect(content.querySelector(".grid")).not.toBeNull();
    expect(content.querySelector(".filterable-table")).not.toBeNull();
    const cards = [...panel.querySelectorAll<HTMLElement>(".rec-grid > .card")];
    expect(cards).toHaveLength(3);
    const activeCard = cards.find((card) => card.textContent?.includes("Best GP method now"))!;
    const passiveCard = cards.find((card) => card.textContent?.includes("Best passive GP method now"))!;
    const hallCard = cards.find((card) => card.textContent?.includes("Town Hall status"))!;
    expect(new Set([activeCard, passiveCard, hallCard]).size).toBe(3);
    expect(activeCard.textContent).toContain(finalActive.name);
    expect(activeCard.textContent).toContain("Setup: Equip final gear");
    expect(passiveCard.textContent).toContain(finalPassive.name);
    expect(passiveCard.textContent).not.toContain("Payback unknown");
    expect(hallCard.textContent).toContain("Payback unknown");
    expect(hallCard.textContent).toContain("1 of 8 built.");
    expect(hallCard.textContent).toContain("Future repair costs are unverified.");
    expect(hallCard.textContent).not.toContain("GP first");
  });

  it("preserves empty active-candidate wording in GP comparison", () => {
    const root = document.getElementById("root")!;
    const workers = mountWithMockWorker(root);
    root.querySelector<HTMLTextAreaElement>("#save-text")!.value = "PINNED_EMPTY_GP_SAVE";
    root.querySelector<HTMLButtonElement>("#run")!.click();
    const passivePick: GpPick = {
      name: "Township Taxes",
      gpPerHour: 120_000,
      setup: ["Build Town Hall"],
      leadSkillIds: ["melvorD:Township"],
      skillIds: ["melvorD:Township"],
    };
    workers[0]!.emit({
      type: "complete",
      id: workers[0]!.posted[0]!.id,
      skills: [],
      phases: COMPLETE_PHASES,
      plan: makeMockPlan({
        gpComparison: {
          passive: passivePick,
          rows: [
            {
              skillId: "melvorD:Township",
              skillName: "Township",
              lane: "passive",
              best: passivePick,
              direct: passivePick,
            },
          ],
        },
      }),
      snapshot: {
        characterName: "Empty GP Hero",
        gp: 1_000,
        slayerCoins: 0,
        gamemodeId: "melvorD:Standard",
        gamemodeName: "Standard Mode",
        isHardcore: false,
        hasExpansionsActive: false,
        passiveSlotUnlocked: false,
      },
      bankAdvice: makeMockBankAdvice(),
      names: { skills: {}, dungeons: {}, monsters: {}, items: {}, slayerAreas: {} },
    });

    root.querySelector<HTMLButtonElement>("#tab-items")!.click();
    const panel = root.querySelector<HTMLElement>("#panel-items")!;
    const cards = [...panel.querySelectorAll<HTMLElement>(".rec-grid > .card")];
    expect(cards).toHaveLength(2);
    const activeCard = cards.find((card) => card.textContent?.includes("Best GP method now"))!;
    const passiveCard = cards.find((card) => card.textContent?.includes("Best passive GP method now"))!;
    expect(activeCard.textContent).toContain("No modeled method available");
    expect(activeCard.textContent).toContain(
      "None of the modeled methods is reachable at your current levels."
    );
    expect(activeCard.textContent).not.toContain("Manual play required");
    expect(passiveCard.textContent).toContain("Township Taxes");
    expect(panel.textContent).toContain("GP by skill now");
    expect(panel.textContent).toContain("Leads this method");
    expect(panel.textContent).not.toContain("Town Hall status");
    expect(panel.textContent).not.toContain("Current GP");
  });

  it("names the overview and analysis limits while keeping uptime, roadmap metric, and fidelity", () => {
    const root = document.getElementById("root")!;
    const workers = mountWithMockWorker(root);
    expect(root.textContent).toContain(
      "Recommendations update as the search continues. Pause at any time or switch tabs to pause automatically."
    );
    expect(root.querySelector("#search-budget, #route-detours")).toBeNull();

    root.querySelector<HTMLInputElement>("#uptime")!.value = "6";
    root.querySelector<HTMLSelectElement>("#metric")!.value = "roi";
    root.querySelector<HTMLSelectElement>("#fidelity")!.value = "fast";
    root.querySelector<HTMLTextAreaElement>("#save-text")!.value = "SAVE";
    root.querySelector<HTMLButtonElement>("#run")!.click();

    expect(workers[0]!.posted).toEqual([expect.objectContaining({
      type: "run",
      config: expect.objectContaining({
        dailyUptimeHours: 6, defaultHintMetric: "roi", roadmapOrder: "roi", simulationFidelity: "fast",
      }),
    })]);
  });

  it("reveals overview checkpoints without interrupting the reader or overstating coverage", () => {
    const root = document.getElementById("root")!;
    const worker = startMockRun(root, "PROGRESSIVE_SAVE");
    const id = worker.posted[0]!.id;
    const tab = (key: string) => root.querySelector<HTMLButtonElement>(`#tab-${key}`)!;
    const panel = (key: string) => root.querySelector<HTMLElement>(`#panel-${key}`)!;
    const phaseStatus = (phase: keyof OverviewResult["phases"]) =>
      root.querySelector<HTMLElement>(`[data-phase-status='${phase}']`);
    const target = (level: 99 | 120, skillId?: string) =>
      skillRow(root, skillId).querySelector<HTMLElement>(`[data-skill-target='${level}']`)!;
    const checkpoint = (plan: CompletionEstimatePlan, skills: SkillcapeSkillAdvice[], phases: OverviewResult["phases"]) =>
      worker.emit({ type: "overview", id, result: structuredClone({ plan, skills, phases }) });
    const expectPhase = (label: string, key?: string, phase?: keyof OverviewResult["phases"]) => {
      expect(root.querySelector("[data-overview-status]")?.textContent).toBe(label);
      expect(root.querySelector("#status")?.textContent).toBe(label);
      const spinningTabs = [...root.querySelectorAll("[role='tab']")].filter((node) =>
        node.querySelector(".section-spinner")
      );
      expect(spinningTabs).toEqual(key ? [tab(key)] : []);
      if (!key) return;
      expect(tab(key).getAttribute("aria-label") ?? tab(key).textContent).toContain(label);
      expect(tab(key).querySelector(".section-spinner")?.getAttribute("aria-hidden")).toBe("true");
      if (!phase) return; // A tab not yet opened must still announce its own active phase.
      const status = phaseStatus(phase)!;
      expect(status.textContent).toBe(label);
      expect(status.querySelector(".section-spinner")?.getAttribute("aria-hidden")).toBe("true");
      const busy = [...root.querySelectorAll("[aria-busy='true']")];
      expect(busy).toEqual([status.closest("[aria-busy='true']")]);
    };

    const baselineSkills = OVERVIEW_SKILLS.map((skill) => ({
      ...skill,
      targets: skill.targets.filter(({ reached }) => reached),
    }));
    const baseline = makeMockPlan({
      unlocksPending: true,
      advicePending: true,
      skillMasteryPlans: [makeMockMasteryPlan()],
      combatXpDetail: {
        bySkillHours: { "melvorD:Attack": 2 },
        remainingXpBySkill: { "melvorD:Attack": 1_234 },
        xpSegments: [],
      },
      petRows: [
        { petId: "quick-cat", petName: "Quick Cat", sourceKind: "dungeon", expectedHours: 2 },
        { petId: "slow-cat", petName: "Slow Cat", sourceKind: "dungeon", expectedHours: 10 },
      ],
    });
    const roadmapReady = {
      ...baseline,
      unlocksPending: false,
      unlockRoadmap: [{
        step: 1,
        id: "test-agility",
        name: "Build a better obstacle",
        category: "Agility",
        acquisitionHours: 1,
        netTimeSavedHours: 4,
        cumulativeSavedHours: 4,
        projectedTotalHours: 416.5,
        rationale: "Saves time across several skills.",
        navTarget: { kind: "skill" as const, skillId: "melvorD:Agility", label: "Agility" },
      }],
    };
    const gpReady: CompletionEstimatePlan = {
      ...roadmapReady,
      gpComparison: {
        active: {
          name: "Pickpocket the Fisherman", gpPerHour: 450_000, setup: [],
          leadSkillIds: ["melvorD:Thieving"], skillIds: ["melvorD:Thieving"],
        },
        rows: [],
      },
    };
    const petsReady: CompletionEstimatePlan = {
      ...gpReady,
      petFarms: {
        active: { petId: "quick-cat", petName: "Quick Cat", method: "Clear the Chicken Coop", expectedHours: 2, setup: [] },
      },
    };
    const stock99Skills = baselineSkills.map((skill) => skill.skillId === FIREMAKING_GOAL.skillId
      ? { ...skill, targets: [STOCK_99] }
      : skill);
    const finalSkills = stock99Skills.map((skill) => skill.skillId === FIREMAKING_GOAL.skillId
      ? { ...skill, targets: [STOCK_99, {
        ...STOCK_99,
        level: 120 as const,
        currentStock: {
          ...STOCK_99.currentStock!,
          blockedBy: "Need more logs to reach level 120.",
          steps: [{ ...STOCK_99.currentStock!.steps[0]!, action: "Light Mahogany Logs" }],
        },
      }] }
      : skill);

    worker.emit({ type: "simulationStart", id, deadlineEpochMs: Date.now() + 60_000 });
    emitMockPlan(worker, baseline, "baseline", { skills: baselineSkills });
    const summaryStatus = root.querySelector("[data-overview-status]");
    expect(root.querySelector("[aria-label='Completion summary']")?.textContent).toContain("45.2%");
    expectPhase("Evaluating roadmap…", "roadmap", "roadmap");
    expect(tab("roadmap").textContent).toContain("Waiting");
    expect(tab("roadmap").textContent).not.toMatch(/\b0\b/);
    expect(panel("roadmap").textContent).toContain("Evaluating roadmap…");
    expect(panel("roadmap").textContent).not.toContain("No beneficial unlocks");

    tab("bank").click();
    expect(panel("bank").textContent).toContain("Pillar of Generosity");
    tab("combat").click();
    expect(panel("combat").textContent).toContain("1,234");
    tab("monsters").click();
    expect(panel("monsters").textContent).toContain("Red Dragon");
    tab("skills").click();
    expect(panel("skills").textContent).toContain("Cut Normal Tree");
    expect(phaseStatus("routes")?.textContent).toBe("Waiting");
    expect(target(99).textContent).toContain("Waiting");
    expect(target(120).textContent).toContain("Waiting");
    expect(target(120).textContent).not.toContain("Not evaluated");
    expect(target(99, "melvorD:Fishing").textContent).toContain("Locked in this save.");
    expect(target(120, "melvorD:Cooking").textContent).toContain("Reached.");
    expect(analyzeButton(root, "melvorD:Fishing")).toBeNull();

    const disclosure = skillRow(root).querySelector<HTMLDetailsElement>("details[data-skill-disclosure]")!;
    disclosure.open = true;
    const mastery = panel("skills").querySelector<HTMLDetailsElement>("[data-skill-disclosure='mastery:melvorD:Woodcutting']")!;
    mastery.open = true;
    const masteryScroll = mastery.querySelector<HTMLElement>(".table-wrap")!;
    masteryScroll.scrollLeft = 26;

    tab("items").click();
    expect(panel("items").textContent).toContain("Rare Dragon Shield");
    const gp = () => panel("items").querySelector("[data-gp-advice]")!;
    expect(gp().textContent).toBe("Waiting");
    expect(gp().getAttribute("aria-busy")).toBeNull();
    expect(gp().textContent).not.toMatch(/no modeled|0 methods/i);

    const filter = panel("items").querySelector<HTMLInputElement>("input[type='search']")!;
    filter.focus();
    filter.value = "Rare Dragon";
    filter.dispatchEvent(new Event("input", { bubbles: true }));
    filter.setSelectionRange(2, 6, "backward");
    const itemScroll = panel("items").querySelector<HTMLElement>(".table-wrap")!;
    itemScroll.scrollLeft = 31;
    itemScroll.scrollTop = 17;
    window.scrollTo(0, 42);
    const keepItemPlace = () => {
      expect(panel("items").querySelector("input[type='search']")).toBe(filter);
      expect(document.activeElement).toBe(filter);
      expect([filter.value, filter.selectionStart, filter.selectionEnd, filter.selectionDirection])
        .toEqual(["Rare Dragon", 2, 6, "backward"]);
      expect(panel("items").querySelector(".table-wrap")).toBe(itemScroll);
      expect([itemScroll.scrollLeft, itemScroll.scrollTop, window.scrollY]).toEqual([31, 17, 42]);
      expect(panel("items").textContent).toContain("Rare Dragon Shield");
      expect(panel("items").textContent).not.toContain("Common Item 118");
    };

    const methodsRunning = { ...BASELINE_PHASES, roadmap: "complete", methods: "running" } as const;
    checkpoint(roadmapReady, baselineSkills, methodsRunning);
    expectPhase("Preparing methods…");
    expectNoDashboardActivity(root);
    expect(root.querySelector("[data-overview-status]")).toBe(summaryStatus);
    keepItemPlace();
    expect(tab("roadmap").textContent).toMatch(/\b1\b/);
    expect(tab("roadmap").textContent).not.toContain("Waiting");

    checkpoint(roadmapReady, baselineSkills, { ...methodsRunning, methods: "complete", gp: "running" });
    expectPhase("Comparing GP methods…", "items", "gp");
    expect(gp().textContent).not.toMatch(/no modeled|0 methods/i);
    keepItemPlace();

    const petsRunning = { ...COMPLETE_PHASES, pets: "running", routes: "pending" } as const;
    checkpoint(gpReady, baselineSkills, petsRunning);
    expectPhase("Checking pet farms…", "pets");
    expect(gp().textContent).toContain("Pickpocket the Fisherman");
    expect(gp().getAttribute("aria-busy")).toBeNull();
    keepItemPlace();

    tab("roadmap").click();
    expect(panel("roadmap").textContent).toContain("Build a better obstacle");
    expect(phaseStatus("roadmap")).toBeNull();

    // The first visit to Pets uses the newest checkpoint, not the baseline captured by the tab builder.
    expect(panel("pets")).toBeNull();
    tab("pets").click();
    expectPhase("Checking pet farms…", "pets", "pets");
    expect(panel("pets").textContent).toContain("Quick Cat");
    expect(panel("pets").textContent).not.toContain("No modeled pet farm");
    const petTimeHeader = () => panel("pets").querySelector<HTMLButtonElement>("thead th:nth-child(3) button")!;
    petTimeHeader().click();
    petTimeHeader().click();
    const sortedPets = () => [...panel("pets").querySelectorAll("tbody tr td:first-child")]
      .map((cell) => cell.textContent);
    expect(sortedPets()).toEqual(["Slow Cat", "Quick Cat"]);
    const petScroller = panel("pets").querySelector<HTMLElement>(".table-wrap")!;
    petScroller.scrollLeft = 19;

    const routesRunning = { ...COMPLETE_PHASES, routes: "running" } as const;
    checkpoint(petsReady, baselineSkills, routesRunning);
    expectPhase("Checking current supplies…", "skills");
    const petAdvice = panel("pets").querySelector("[data-pet-advice]")!;
    expect(petAdvice.textContent).toContain("Clear the Chicken Coop");
    expect(petAdvice.getAttribute("aria-busy")).toBeNull();
    expect(panel("pets").querySelector("th[aria-sort]")?.getAttribute("aria-sort")).toBe("descending");
    expect(sortedPets()).toEqual(["Slow Cat", "Quick Cat"]);
    expect(petScroller.scrollLeft).toBe(19);
    expect(document.activeElement).toBe(petTimeHeader());

    tab("items").click();
    expect(panel("items").querySelector("input[type='search']")).toBe(filter);
    tab("items").dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true }));
    const skillTab = tab("skills");
    expect(skillTab.getAttribute("aria-selected")).toBe("true");
    expect(document.activeElement).toBe(skillTab);
    expectPhase("Checking current supplies…", "skills", "routes");
    const keepSkillPlace = () => {
      expect(tab("skills")).toBe(skillTab);
      expect(skillTab.getAttribute("aria-selected")).toBe("true");
      expect(document.activeElement).toBe(skillTab);
      expect(skillRow(root).querySelector("details[data-skill-disclosure]")).toBe(disclosure);
      expect(disclosure.open).toBe(true);
      expect(panel("skills").querySelector("[data-skill-disclosure='mastery:melvorD:Woodcutting']")).toBe(mastery);
      expect(mastery.open).toBe(true);
      expect(mastery.querySelector(".table-wrap")).toBe(masteryScroll);
      expect(masteryScroll.scrollLeft).toBe(26);
    };
    keepSkillPlace();

    const targetCount = () => Number(root.querySelector("[data-skill-target-count]")?.textContent?.match(/^\d+/)?.[0]);
    const countBefore99 = targetCount();
    checkpoint(petsReady, stock99Skills, routesRunning);
    expectPhase("Checking current supplies…", "skills", "routes");
    expect(targetCount()).toBe(countBefore99 + 1);
    expect(root.querySelectorAll("[data-skill-overview] .section-spinner")).toHaveLength(1);
    expect(target(99).textContent).toContain("Light Maple Logs");
    expect(target(120).textContent).toContain("Waiting");
    expect(target(120).textContent).not.toContain("Not evaluated");
    const finished99 = target(99);
    const stockScroll = finished99.querySelector<HTMLElement>(".table-wrap")!;
    stockScroll.scrollLeft = 23;
    keepSkillPlace();

    emitMockPlan(worker, { ...structuredClone(petsReady), advicePending: false }, "complete", {
      skills: structuredClone(finalSkills),
      phases: { ...COMPLETE_PHASES, routes: "partial" },
    });
    expectPhase("Overview ready · incomplete: current supplies");
    expectNoDashboardActivity(root);
    expect(root.querySelector("[data-overview-status]")).toBe(summaryStatus);
    expect(target(99)).toBe(finished99);
    expect(finished99.querySelector(".table-wrap")).toBe(stockScroll);
    expect(stockScroll.scrollLeft).toBe(23);
    expect(target(120).textContent).toContain("Light Mahogany Logs");
    expect(target(120).textContent).toContain("base-game methods only");
    expect(target(120, WOODCUTTING_GOAL.skillId).textContent).toContain("Not evaluated within the minute.");
    expect(target(120, "melvorD:Fishing").textContent).toContain("Locked in this save.");
    expect(target(120, "melvorD:Cooking").textContent).toContain("Reached.");
    expect(root.querySelector("[data-skill-overview]")?.textContent).not.toContain("Waiting");
    expect(analyzeButton(root).disabled).toBe(false);
    keepSkillPlace();

    checkpoint(baseline, baselineSkills, BASELINE_PHASES);
    expectPhase("Overview ready · incomplete: current supplies");
    expectNoDashboardActivity(root);
    expect(target(99)).toBe(finished99);
    expect(target(120).textContent).toContain("Light Mahogany Logs");
    expect(worker.posted.map(({ type }) => type)).toEqual(["run"]);
  });

  it.each(["cancel", "error"] as const)(
    "retains the usable checkpoint and settles active regions on overview %s",
    (outcome) => {
      const root = document.getElementById("root")!;
      const worker = startMockRun(root, "INTERRUPTED_OVERVIEW");
      emitMockPlan(worker, makeMockPlan({ unlocksPending: true, advicePending: true }), "baseline");
      const roadmap = root.querySelector<HTMLElement>("#panel-roadmap")!;
      expect(roadmap.querySelector("[aria-busy='true'] .section-spinner")).not.toBeNull();
      if (outcome === "cancel") root.querySelector<HTMLButtonElement>("#cancel")!.click();
      else worker.worker.onerror?.(new ErrorEvent("error", { message: "Overview worker failed" }));
      expect(root.querySelector("#panel-roadmap")).toBe(roadmap);
      expect(root.querySelector("[aria-label='Completion summary']")?.textContent).toContain("45.2%");
      expect(root.querySelector("#status")?.textContent)
        .toContain(outcome === "cancel" ? "Estimation cancelled." : "Overview worker failed");
      expect(roadmap.textContent).toContain("Search incomplete: roadmap.");
      expect(roadmap.textContent).not.toContain("No beneficial unlocks");
      expectNoDashboardActivity(root);
      expect(worker.terminated).toBe(true);
    }
  );

  it("shows roadmap and mastery before analysis becomes available", () => {
    const root = document.getElementById("root")!;
    const worker = startMockRun(root, "SAVE");
    const plan = makeMockPlan({ skillMasteryPlans: [makeMockMasteryPlan()] });
    emitMockPlan(worker, plan, "baseline", { skills: OVERVIEW_SKILLS });
    expect(root.querySelector("#panel-roadmap")!.textContent).toContain("Evaluating roadmap…");
    expect(root.querySelector("#panel-roadmap")!.textContent).not.toContain("No beneficial unlocks");

    root.querySelector<HTMLButtonElement>("#tab-skills")!.click();
    expect(root.querySelector("#panel-skills")!.textContent).toContain("Mastery");
    expect(root.querySelector("#panel-skills")!.textContent).toContain("Cut Normal Tree");
    expect(analyzeButton(root)?.disabled ?? true).toBe(true);

    emitMockPlan(worker, {
      ...plan,
      unlockRoadmap: [{
        step: 1,
        id: "test-agility",
        name: "Build a better obstacle",
        category: "Agility",
        acquisitionHours: 1,
        netTimeSavedHours: 4,
        cumulativeSavedHours: 4,
        projectedTotalHours: 416.5,
        rationale: "Saves time across several skills.",
        navTarget: { kind: "skill", skillId: "melvorD:Agility", label: "Agility" },
      }],
    }, "complete", { skills: OVERVIEW_SKILLS, phases: { ...COMPLETE_PHASES, routes: "partial" } });
    const action = analyzeButton(root);
    expect(action.textContent).toBe("Analyze");
    expect(action.disabled).toBe(false);
    expect(action.closest("summary")).toBeNull();
    expect(analyzeButton(root, "melvorD:Fishing")).toBeNull();
    expect(analyzeButton(root, "melvorD:Cooking")).toBeNull();
    expect(skillRow(root).textContent).toContain("Light Maple Logs");
    expect(skillRow(root).textContent).toContain("Not evaluated within the minute.");

    root.querySelector<HTMLButtonElement>("#tab-roadmap")!.click();
    const roadmap = root.querySelector("#panel-roadmap")!;
    expect(roadmap.textContent).toContain("Build a better obstacle");
    expect(roadmap.textContent).not.toContain("Evaluating roadmap…");
    expect(worker.posted.map(({ type }) => type)).toEqual(["run"]);
  });

  it("starts focused work while overview refinement is still running", () => {
    const root = document.getElementById("root")!;
    const worker = startMockRun(root, "SAVE");
    emitMockPlan(worker, makeMockPlan(), "baseline", {
      skills: OVERVIEW_SKILLS,
      phases: { ...COMPLETE_PHASES, gp: "running", pets: "pending", routes: "pending" },
    });
    root.querySelector<HTMLButtonElement>("#tab-skills")!.click();
    expect(analyzeButton(root).disabled).toBe(false);
    analyzeButton(root).click();
    expect(worker.posted.at(-1)).toEqual({
      type: "analyze", id: worker.posted[0]!.id, op: expect.any(Number), goal: FIREMAKING_GOAL,
    });
    const action = skillRow(root).querySelector(`[data-analysis-action='${analysisGoalKey(FIREMAKING_GOAL)}']`)!;
    expect(action.textContent).toContain("Analyzing training…");
    expect(action.textContent).not.toContain("Best route found so far");
  });

  it("rejects stale revisions while preserving findings across empty focus updates", () => {
    const root = document.getElementById("root")!;
    const worker = startMockRun(root, "SAVE");
    const id = worker.posted[0]!.id;
    emitMockPlan(worker, makeMockPlan(), "baseline", {
      skills: OVERVIEW_SKILLS, phases: { ...COMPLETE_PHASES, routes: "running" },
    });
    worker.emit({ type: "overview", id, revision: 4, result: {
      plan: makeMockPlan({ progressPercent: 80 }), skills: OVERVIEW_SKILLS,
      phases: { ...COMPLETE_PHASES, routes: "running" },
    } });
    worker.emit({ type: "overview", id, revision: 3, result: {
      plan: makeMockPlan({ progressPercent: 10 }), skills: [],
      phases: COMPLETE_PHASES,
    } });
    expect(root.textContent).toContain("80%");
    expect(root.textContent).not.toContain("10%");

    root.querySelector<HTMLButtonElement>("#tab-skills")!.click();
    analyzeButton(root).click();
    const request = worker.posted.at(-1)!;
    if (request.type !== "analyze") throw new Error("Expected focused work.");
    worker.emit({ type: "analysis", id, op: request.op, goal: request.goal, status: "running",
      revision: 2, round: 1, result: { kind: "skill", targets: [STRETCH_99] } });
    worker.emit({ type: "analysis", id, op: request.op, goal: request.goal, status: "running",
      revision: 1, round: 0, result: { kind: "skill", targets: [STRETCH_120] } });
    expect(skillRow(root).textContent).toContain("Light Yew Logs");
    expect(skillRow(root).textContent).not.toContain("Light Redwood Logs");
    worker.emit({ type: "analysis", id, op: request.op, goal: request.goal, status: "complete",
      revision: 3, round: 2, stable: true });
    expect(skillRow(root).textContent).toContain("Light Yew Logs");
    expect(skillRow(root).textContent).toContain("Unchanged for another round");
    expect(root.querySelector<HTMLButtonElement>("#run")!.disabled).toBe(true);
  });

  it("replaces supply prefixes and paginates all terminal alternatives", () => {
    const root = document.getElementById("root")!;
    const worker = startMockRun(root, "SAVE");
    completeMockOverview(root, worker);
    analyzeButton(root).click();
    const skill = worker.posted.at(-1)!;
    if (skill.type !== "analyze") throw new Error("Expected skill request.");
    emitMockAnalysis(worker, skill.goal, skill.op, "complete", { kind: "skill", targets: [STRETCH_99] });
    findSuppliesButton(root).click();
    const supply = worker.posted.at(-1)!;
    if (supply.type !== "analyze" || SUPPLY_RESULT.kind !== "supplies") throw new Error("Expected supply request.");
    const action = () => skillRow(root).querySelector(`[data-analysis-action='${analysisGoalKey(SUPPLY_GOAL)}']`)!;
    expect(action().textContent).toContain("Finding supplies…");
    const options = Array.from({ length: 6 }, (_, index) => ({
      ...SUPPLY_RESULT.options[0]!,
      steps: [{ ...SUPPLY_RESULT.options[0]!.steps[0]!, action: `Gather material ${index + 1}` }],
      elapsedHours: index + 1,
    }));
    emitMockAnalysis(worker, supply.goal, supply.op, "running", { kind: "supplies", options: [options[0]!] });
    emitMockAnalysis(worker, supply.goal, supply.op, "running", { kind: "supplies", options: [options[1]!] });
    expect(skillRow(root).textContent).not.toContain("Gather material 1");
    expect(skillRow(root).textContent).toContain("Gather material 2");
    emitMockAnalysis(worker, supply.goal, supply.op, "complete", { kind: "supplies", options });
    const panel = skillRow(root).querySelector<HTMLElement>("[data-supply-findings]")!;
    const buttons = [...panel.querySelectorAll("button")];
    const previous = buttons.find((button) => button.textContent === "Previous options")!;
    const next = buttons.find((button) => button.textContent === "Next options")!;
    expect(panel.textContent).toContain("1–5 of 6");
    expect(panel.textContent).toContain("Gather material 1");
    expect(panel.textContent).not.toContain("Gather material 6");
    expect(previous.disabled).toBe(true);
    next.click();
    expect(panel.textContent).toContain("6–6 of 6");
    expect(panel.textContent).toContain("Gather material 6");
    expect(next.disabled).toBe(true);
    previous.click();
    expect(panel.textContent).toContain("1–5 of 6");
  });

  it("pages indexed supply results locally after worker loss and ignores older operations", () => {
    const root = document.getElementById("root")!;
    const worker = startMockRun(root, "SAVE");
    completeMockOverview(root, worker);
    analyzeButton(root).click();
    const skill = worker.posted.at(-1)!;
    if (skill.type !== "analyze") throw new Error("Expected skill request.");
    emitMockAnalysis(worker, skill.goal, skill.op, "complete", { kind: "skill", targets: [STRETCH_99] });
    findSuppliesButton(root).click();
    const supply = worker.posted.at(-1)!;
    if (supply.type !== "analyze" || SUPPLY_RESULT.kind !== "supplies") throw new Error("Expected supply request.");
    const route = SUPPLY_RESULT.options[0]!;
    const message: WorkerResponse = {
      type: "analysis", id: supply.id, op: supply.op, goal: supply.goal, status: "complete",
      result: {
        kind: "indexedSupplies",
        options: Array.from({ length: 6 }, (_, i) => ({ ...route, steps: i === 5 ? [0, 1] : [0] })),
        stepTable: [route.steps[0]!, { ...route.steps[0]!, action: "Last branch", manual: true, startsAtHour: 1 }],
      },
    };
    worker.emit(message);
    worker.emit({ ...message, op: skill.op, result: { kind: "supplies", options: [] } });
    worker.worker.onerror?.(new ErrorEvent("error", { message: "Worker stopped" }));
    expect(worker.terminated).toBe(true);
    const panel = skillRow(root).querySelector<HTMLElement>("[data-supply-findings]")!;
    expect(panel.textContent).toContain("1–5 of 6");
    expect(panel.textContent).not.toContain("Last branch");
    [...panel.querySelectorAll("button")].find(button => button.textContent === "Next options")!.click();
    expect(panel.textContent).toContain("6–6 of 6");
    expect(panel.textContent).toContain("Gather Coal Ore");
    expect(panel.textContent).toContain("Last branch");
    expect(panel.textContent).toContain("Manual play required — not idle-safe");
  });

  it("renews the watchdog for progress, even when focus finishes during overview", () => {
    vi.useFakeTimers();
    try {
      const root = document.getElementById("root")!;
      const worker = startMockRun(root, "SAVE");
      const id = worker.posted[0]!.id;
      worker.emit({ type: "simulationStart", id, deadlineEpochMs: Date.now() + 60_000 });
      emitMockPlan(worker, makeMockPlan(), "baseline", {
        skills: OVERVIEW_SKILLS, phases: { ...COMPLETE_PHASES, routes: "running" },
      });
      root.querySelector<HTMLButtonElement>("#tab-skills")!.click();
      analyzeButton(root).click();
      const request = worker.posted.at(-1)!;
      if (request.type !== "analyze") throw new Error("Expected focused work.");
      vi.advanceTimersByTime(59_000);
      worker.emit({ type: "heartbeat", id });
      vi.advanceTimersByTime(59_000);
      emitMockAnalysis(worker, request.goal, request.op, "complete", { kind: "skill", targets: [STRETCH_99] });
      vi.advanceTimersByTime(59_999);
      expect(worker.terminated).toBe(false);
      vi.advanceTimersByTime(1);
      expect(worker.terminated).toBe(true);
      expect(root.textContent).toContain("Light Yew Logs");
    } finally {
      vi.useRealTimers();
    }
  });

  it("keeps manual suspension across visibility changes and clears it on reimport", () => {
    vi.useFakeTimers();
    const visibility = vi.spyOn(document, "hidden", "get");
    try {
      visibility.mockReturnValue(false);
      const root = document.getElementById("root")!;
      const workers = mountWithMockWorker(root);
      const save = root.querySelector<HTMLTextAreaElement>("#save-text")!;
      save.value = "FIRST_SAVE";
      root.querySelector<HTMLButtonElement>("#run")!.click();
      const worker = workers[0]!;
      const id = worker.posted[0]!.id;
      worker.emit({ type: "simulationStart", id, deadlineEpochMs: Date.now() + 60_000 });
      emitMockPlan(worker, makeMockPlan(), "baseline", {
        skills: OVERVIEW_SKILLS, phases: { ...COMPLETE_PHASES, routes: "running" },
      });
      root.querySelector<HTMLButtonElement>("#tab-skills")!.click();
      analyzeButton(root).click();
      const request = worker.posted.at(-1)!;
      if (request.type !== "analyze") throw new Error("Expected focused work.");
      emitMockAnalysis(worker, request.goal, request.op, "running", { kind: "skill", targets: [STRETCH_99] });
      const pause = root.querySelector<HTMLButtonElement>("#pause")!;
      expect(pause.closest("details")).toBeNull();
      pause.click();
      expect(worker.posted.at(-1)).toEqual({ type: "suspend", id, paused: true });
      expect(root.dataset.paused).toBe("true");
      expect(pause.textContent).toBe("Resume");
      expect(root.querySelector("#status")?.textContent).toContain("paused");
      expectNoDashboardActivity(root);
      visibility.mockReturnValue(true);
      document.dispatchEvent(new Event("visibilitychange"));
      visibility.mockReturnValue(false);
      document.dispatchEvent(new Event("visibilitychange"));
      expect(worker.posted.at(-1)).toEqual({ type: "suspend", id, paused: true });
      vi.advanceTimersByTime(180_000);
      expect(worker.terminated).toBe(false);
      pause.click();
      expect(worker.posted.at(-1)).toEqual({ type: "suspend", id, paused: false });
      expect(root.dataset.paused).toBeUndefined();
      vi.advanceTimersByTime(59_999);
      expect(worker.terminated).toBe(false);

      visibility.mockReturnValue(true);
      document.dispatchEvent(new Event("visibilitychange"));
      expect(worker.posted.at(-1)).toEqual({ type: "suspend", id, paused: true });
      save.value = "SECOND_SAVE";
      save.dispatchEvent(new Event("input"));
      expect(worker.terminated).toBe(true);
      expect(root.dataset.paused).toBeUndefined();
      visibility.mockReturnValue(false);
      document.dispatchEvent(new Event("visibilitychange"));
      root.querySelector<HTMLButtonElement>("#run")!.click();
      expect(workers[1]!.posted.map(({ type }) => type)).toEqual(["run"]);
    } finally {
      visibility.mockRestore();
      vi.useRealTimers();
    }
  });

  it("continues monitoring focused work after overview completion", () => {
    vi.useFakeTimers();
    try {
      const root = document.getElementById("root")!;
      const worker = startMockRun(root, "SAVE");
      emitMockPlan(worker, makeMockPlan(), "baseline", {
        skills: OVERVIEW_SKILLS, phases: { ...COMPLETE_PHASES, routes: "running" },
      });
      root.querySelector<HTMLButtonElement>("#tab-skills")!.click();
      analyzeButton(root).click();
      emitMockPlan(worker, makeMockPlan(), "complete", { skills: OVERVIEW_SKILLS });
      expect(root.querySelector<HTMLButtonElement>("#run")!.disabled).toBe(true);
      vi.advanceTimersByTime(60_000);
      expect(worker.terminated).toBe(true);
    } finally {
      vi.useRealTimers();
    }
  });

  it("does not offer analysis when method indexing did not finish", () => {
    const root = document.getElementById("root")!;
    const worker = startMockRun(root, "SAVE");
    emitMockPlan(worker, makeMockPlan(), "complete", {
      skills: OVERVIEW_SKILLS,
      phases: { ...COMPLETE_PHASES, methods: "partial", gp: "notRun", pets: "notRun", routes: "notRun" },
    });
    root.querySelector<HTMLButtonElement>("#tab-skills")!.click();
    const action = analyzeButton(root);
    expect(action?.disabled ?? true).toBe(true);
    action?.click();
    expect(worker.posted.map(({ type }) => type)).toEqual(["run"]);
  });

  it("shows a finished 99 comparison before 120 during an ongoing analysis", () => {
    vi.useFakeTimers();
    try {
      const root = document.getElementById("root")!;
      const worker = startMockRun(root, "SAVE");
      completeMockOverview(root, worker);
      vi.advanceTimersByTime(7_000);
      analyzeButton(root).click();
      const request = worker.posted.at(-1)!;
      if (request.type !== "analyze") throw new Error("Expected the Analyze button to post an analysis.");
      expect(request).toEqual({
        type: "analyze", id: worker.posted[0]!.id, op: expect.any(Number),
        goal: FIREMAKING_GOAL,
      });
      expect(analyzeButton(root, WOODCUTTING_GOAL.skillId).disabled).toBe(true);

      emitMockAnalysis(worker, request.goal, request.op, "running", {
        kind: "skill", targets: [STRETCH_99],
      });
      expect(skillRow(root).textContent).toContain("Training only · next stretch");
      expect(skillRow(root).textContent).toContain("Light Yew Logs");
      expect(skillRow(root).textContent).toContain("Coal Ore");
      expect(skillRow(root).textContent).not.toContain("Light Redwood Logs");
      expect(findSuppliesButton(root).disabled).toBe(true);
      const action = skillRow(root).querySelector(`[data-analysis-action='${analysisGoalKey(FIREMAKING_GOAL)}']`);
      expect(action?.textContent).toContain("Best route found so far");
      expect(action?.textContent).toContain("Looking for a better route…");
      expect(action?.querySelector(".section-spinner")?.getAttribute("aria-hidden")).toBe("true");
      expect(root.querySelectorAll(".section-spinner")).toHaveLength(1);
      expect(root.querySelector("[aria-busy='true']"))
        .toBe(skillRow(root).querySelector("[data-skill-analysis-results]"));

      emitMockAnalysis(worker, request.goal, request.op, "complete", {
        kind: "skill", targets: [STRETCH_99, STRETCH_120],
      });
      expect(skillRow(root).textContent).toContain("Light Yew Logs");
      expect(skillRow(root).textContent).toContain("Light Redwood Logs");
      expect(findSuppliesButton(root).textContent).toBe("Find these supplies");
      expect(findSuppliesButton(root).disabled).toBe(false);
      expect(analyzeButton(root, WOODCUTTING_GOAL.skillId).disabled).toBe(false);
      expect(resumeButton(root)).toBeNull();
      expectNoDashboardActivity(root);
      vi.advanceTimersByTime(60_000);
      expect(worker.terminated).toBe(false);
      expect(worker.posted.map(({ type }) => type)).toEqual(["run", "analyze"]);
    } finally {
      vi.useRealTimers();
    }
  });

  it("pauses on Cancel, resumes, and ignores stale responses from the same run", () => {
    vi.useFakeTimers();
    try {
      const root = document.getElementById("root")!;
      const worker = startMockRun(root, "SAVE");
      completeMockOverview(root, worker);
      analyzeButton(root).click();
      const request = worker.posted.at(-1)!;
      if (request.type !== "analyze") throw new Error("Expected an analysis request.");
      root.querySelector<HTMLButtonElement>("#cancel")!.click();
      expect(worker.posted.at(-1)).toEqual({ type: "pause", id: request.id, op: request.op });

      emitMockAnalysis(worker, request.goal, request.op, "paused", {
        kind: "skill", targets: [STRETCH_99],
      }, "cancel");
      expect(worker.terminated).toBe(false);
      expect(skillRow(root).textContent).toContain("Light Yew Logs");
      expect(resumeButton(root)?.textContent).toBe("Resume");
      expect(root.querySelectorAll("button[data-analysis-resume]")).toHaveLength(1);
      expectNoDashboardActivity(root);

      vi.advanceTimersByTime(70_000);
      expect(worker.terminated).toBe(false);
      expect(worker.posted.map(({ type }) => type)).toEqual(["run", "analyze", "pause"]);
      resumeButton(root)!.click();
      const resumed = worker.posted.at(-1)!;
      if (resumed.type !== "resume") throw new Error("Expected a resume request.");
      expect(resumed).toEqual({ type: "resume", id: request.id, op: request.op + 1 });
      expect(resumeButton(root)).toBeNull();

      emitMockAnalysis(worker, request.goal, request.op, "complete", {
        kind: "skill", targets: [STRETCH_120],
      });
      worker.emit({ type: "stage", id: request.id, op: request.op, message: "Stale stage" });
      worker.emit({ type: "error", id: request.id, op: request.op, message: "Stale operation error" });
      expect(root.textContent).not.toContain("Stale stage");
      expect(root.textContent).not.toContain("Stale operation error");
      expect(skillRow(root).textContent).toContain("Light Yew Logs");
      expect(skillRow(root).textContent).not.toContain("Light Redwood Logs");
      expect(analyzeButton(root, WOODCUTTING_GOAL.skillId).disabled).toBe(true);
      expect(skillRow(root).querySelector(`[data-analysis-action='${analysisGoalKey(FIREMAKING_GOAL)}'] .section-spinner`)).not.toBeNull();
      expect(skillRow(root).querySelector("[data-skill-analysis-results]")?.getAttribute("aria-busy")).toBe("true");

      emitMockAnalysis(worker, request.goal, resumed.op, "complete", {
        kind: "skill", targets: [STRETCH_99, STRETCH_120],
      });
      expect(skillRow(root).textContent).toContain("Light Redwood Logs");
      expect(analyzeButton(root, WOODCUTTING_GOAL.skillId).disabled).toBe(false);
      expect(resumeButton(root)).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it("starts a separate supply search from a paused skill without losing its findings", () => {
    vi.useFakeTimers();
    try {
      const root = document.getElementById("root")!;
      const worker = startMockRun(root, "SAVE");
      completeMockOverview(root, worker);
      analyzeButton(root).click();
      const request = worker.posted.at(-1)!;
      if (request.type !== "analyze") throw new Error("Expected an analysis request.");
      vi.advanceTimersByTime(59_000);
      emitMockAnalysis(worker, request.goal, request.op, "paused", {
        kind: "skill", targets: [STRETCH_99],
      }, "cancel");
      expect(resumeButton(root)?.textContent).toBe("Resume");
      expect(skillRow(root).textContent).toContain("Light Yew Logs");
      expect(worker.posted.map(({ type }) => type)).toEqual(["run", "analyze"]);

      findSuppliesButton(root).click();
      const supply = worker.posted.at(-1)!;
      if (supply.type !== "analyze") throw new Error("Expected a new analysis request.");
      expect(supply).toEqual({
        type: "analyze", id: request.id, op: request.op + 1, goal: SUPPLY_GOAL,
      });
      expect(resumeButton(root)).toBeNull();
      expect(skillRow(root).textContent).toContain("Light Yew Logs");
      expect(skillRow(root).textContent).not.toContain("No modeled source with this setup.");

      emitMockAnalysis(worker, supply.goal, supply.op, "running", SUPPLY_RESULT);
      expect(skillRow(root).textContent).toContain("Gather Coal Ore");
      expect(skillRow(root).textContent).toContain("Best route found so far");
      const action = skillRow(root).querySelector(`[data-analysis-action='${analysisGoalKey(SUPPLY_GOAL)}']`);
      expect(action?.textContent).toContain("Looking for a better route…");
      expect(action?.querySelector(".section-spinner")).not.toBeNull();
      expect(root.querySelectorAll(".section-spinner")).toHaveLength(1);
      expect(root.querySelector("[aria-busy='true']"))
        .toBe(skillRow(root).querySelector("[data-supply-findings]"));
      emitMockAnalysis(worker, supply.goal, supply.op, "paused", SUPPLY_RESULT, "cancel");
      expectNoDashboardActivity(root);
      expect(root.querySelectorAll("button[data-analysis-resume]")).toHaveLength(1);
      expect(skillRow(root).textContent).toContain("Gather Coal Ore");
      expect(skillRow(root).textContent).toContain("Light Yew Logs");
      expect(analyzeButton(root, WOODCUTTING_GOAL.skillId).disabled).toBe(false);

      resumeButton(root)!.click();
      const resumed = worker.posted.at(-1)!;
      if (resumed.type !== "resume") throw new Error("Expected a supply resume request.");
      emitMockAnalysis(worker, supply.goal, resumed.op, "complete", SUPPLY_RESULT);
      expect(skillRow(root).textContent).toContain("Light Yew Logs");
      expect(skillRow(root).textContent).toContain("Gather Coal Ore");
      expect(resumeButton(root)).toBeNull();
      expect(worker.posted.map(({ type }) => type)).toEqual(["run", "analyze", "analyze", "resume"]);
    } finally {
      vi.useRealTimers();
    }
  });

  it("preserves partial findings on an operation error and resets them for a new save", () => {
    const root = document.getElementById("root")!;
    const workers = mountWithMockWorker(root);
    const save = root.querySelector<HTMLTextAreaElement>("#save-text")!;
    const run = root.querySelector<HTMLButtonElement>("#run")!;
    save.value = "FIRST_SAVE";
    run.click();
    const worker = workers[0]!;
    completeMockOverview(root, worker);
    analyzeButton(root).click();
    const request = worker.posted.at(-1)!;
    if (request.type !== "analyze") throw new Error("Expected an analysis request.");
    emitMockAnalysis(worker, request.goal, request.op, "running", {
      kind: "skill", targets: [STRETCH_99],
    });
    worker.emit({ type: "error", id: request.id, op: request.op, message: "Recipe indexing failed" });
    expect(root.textContent).toContain("Recipe indexing failed");
    expect(skillRow(root).textContent).toContain("Light Yew Logs");
    expectNoDashboardActivity(root);
    expect(resumeButton(root)).toBeNull();
    expect(worker.terminated).toBe(true);
    expect(run.disabled).toBe(false);

    run.click();
    const nextWorker = workers[1]!;
    completeMockOverview(root, nextWorker);
    analyzeButton(root).click();
    const next = nextWorker.posted.at(-1)!;
    if (next.type !== "analyze") throw new Error("Expected a new analysis request.");
    emitMockAnalysis(nextWorker, next.goal, next.op, "paused", {
      kind: "skill", targets: [STRETCH_99],
    }, "cancel");
    expect(resumeButton(root)).not.toBeNull();
    const deliverStale = nextWorker.worker.onmessage!;
    save.value = "SECOND_SAVE";
    run.click();
    const replacement = workers[2]!;
    expect(nextWorker.terminated).toBe(true);
    expect(replacement.posted[0]).toMatchObject({ type: "run", rawSave: "SECOND_SAVE" });
    completeMockOverview(root, replacement);
    deliverStale({
      data: { type: "analysis", id: next.id, op: next.op, goal: next.goal, status: "complete",
        result: { kind: "skill", targets: [STRETCH_99, STRETCH_120] } },
    } as MessageEvent<WorkerResponse>);
    expect(skillRow(root).textContent).not.toContain("Light Yew Logs");
    expect(skillRow(root).textContent).not.toContain("Gather Coal Ore");
    expect(root.textContent).not.toContain("Recipe indexing failed");
    expect(resumeButton(root)).toBeNull();
    expect(replacement.posted.map(({ type }) => type)).toEqual(["run"]);
  });

  it.each(["deadline", "worker error"] as const)(
    "keeps the latest analysis finding after a %s terminates the worker, without offering Continue",
    (failure) => {
      vi.useFakeTimers();
      try {
        const root = document.getElementById("root")!;
        const worker = startMockRun(root, "SAVE");
        completeMockOverview(root, worker);
        analyzeButton(root).click();
        const request = worker.posted.at(-1)!;
        if (request.type !== "analyze") throw new Error("Expected an analysis request.");
        emitMockAnalysis(worker, request.goal, request.op, "running", {
          kind: "skill", targets: [STRETCH_99],
        });
        const deliverLate = worker.worker.onmessage!;
        vi.advanceTimersByTime(59_999);
        expect(worker.terminated).toBe(false);
        if (failure === "deadline") {
          vi.advanceTimersByTime(1);
          expect(root.textContent).toContain("simulation worker stopped responding");
        } else {
          worker.worker.onerror?.(new ErrorEvent("error", { message: "Analysis worker crashed" }));
          expect(root.textContent).toContain("Analysis worker crashed");
        }
        expect(worker.terminated).toBe(true);
        expect(root.textContent).toContain("Run Estimate again to start a new search.");
        expect(root.querySelector<HTMLButtonElement>("#run")!.disabled).toBe(false);
        expect(resumeButton(root)).toBeNull();
        expectNoDashboardActivity(root);

        deliverLate({
          data: {
            type: "analysis", id: request.id, op: request.op, goal: request.goal, status: "complete",
            result: { kind: "skill", targets: [STRETCH_99, STRETCH_120] },
          },
        } as MessageEvent<WorkerResponse>);
        expect(skillRow(root).textContent).toContain("Light Yew Logs");
        expect(skillRow(root).textContent).not.toContain("Light Redwood Logs");
        expect(worker.posted.map(({ type }) => type)).toEqual(["run", "analyze"]);
      } finally {
        vi.useRealTimers();
      }
    }
  );

  it.each([true, false])("qualifies partial GP and pet results (active GP pick: %s)", (hasActivePick) => {
    const root = document.getElementById("root")!;
    const entry = startMockRun(root, "PINNED_CUT_SEARCH_SAVE");
    const winner: GpPick = {
      name: "Fisherman (Leprechaun + Monkey)",
      gpPerHour: 450_000,
      setup: ["Equip Leprechaun"],
      leadSkillIds: ["melvorD:Thieving"],
      skillIds: ["melvorD:Thieving"],
    };
    emitMockPlan(entry, makeMockPlan({
      skillMasteryPlans: [],
      gpComparison: {
        active: hasActivePick ? winner : undefined,
        rows: [
          { skillId: "melvorD:Thieving", skillName: "Thieving", lane: "active", best: hasActivePick ? winner : undefined },
          { skillId: "melvorD:Cooking", skillName: "Cooking", lane: "passive", reason: "No profitable method" },
        ],
        searchStopped: { evaluatedMethods: 3, totalMethods: 40 },
      },
      petFarms: { searchStopped: true },
    }), "complete", { phases: { ...COMPLETE_PHASES, gp: "partial", pets: "partial" } });
    expect(root.textContent).toContain("Overview ready · incomplete: GP comparison, pet farms");

    root.querySelector<HTMLButtonElement>("#tab-items")!.click();
    const items = root.querySelector<HTMLElement>("#panel-items")!;
    expect(items.textContent).toContain("Best GP method found so far");
    expect(items.textContent).toContain("Best passive GP method found so far");
    expect(items.textContent).toContain("Searched 3 of 40 methods; rates are the best found so far.");
    expect([...items.querySelectorAll(".rec-card .value")].slice(0, 2).map((value) => value.textContent)).toEqual([
      hasActivePick ? winner.name : "Not found before the search budget",
      "Not found before the search budget",
    ]);
    const cooking = [...items.querySelectorAll("tr")].find((row) => row.cells[0]?.textContent === "Cooking")!;
    expect(cooking.cells[1]?.textContent).toBe("Not found before the search budget");
    expect(cooking.cells[3]?.textContent).toBe("Not found before the search budget");
    expect(items.textContent).not.toContain("No modeled method available");
    expect(items.textContent).not.toContain("No profitable passive method");

    root.querySelector<HTMLButtonElement>("#tab-pets")!.click();
    const pets = root.querySelector<HTMLElement>("#panel-pets")!;
    expect(pets.textContent).toContain("Quickest active pet farm found so far");
    expect(pets.textContent).toContain("Quickest passive pet farm found so far");
    expect([...pets.querySelectorAll(".rec-card .value")].map((value) => value.textContent)).toEqual([
      "No farm found before the search budget.",
      "No farm found before the search budget.",
    ]);
    expect(pets.textContent).not.toContain("No modeled pet farm available");
  });
});
