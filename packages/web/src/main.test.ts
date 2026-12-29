// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  DEFAULT_ESTIMATOR_CONFIG,
  xpForLevel,
  type CapeRoute,
  type CapeStep,
  type CapeTarget,
  type CompletionEstimatePlan,
  type CompletionSnapshot,
  type GpComparison,
  type GpPick,
  type SearchTimings,
  type SkillcapeAdvice,
  type SkillcapeSkillAdvice,
  type SkillMasteryPlan,
} from "@melvor-idle-mods/estimator-core";
import { BASE_SKILLS } from "../../estimator-core/src/base-skills.ts";
import { buildCurrentMethods } from "../../estimator-core/src/current-methods.ts";
import { createSkillcapeAdviceSession } from "../../estimator-core/src/skillcape-routes.ts";
import type {
  BaseItemSnapshot,
  MasteryActionSnapshot,
  SkillSnapshot,
} from "../../estimator-core/src/types.ts";
import type { BankSlotRecommendation } from "./advice/bank-slot.ts";
import type { RunEstimateRequest, SkillRoutesMessage, WorkerRequest, WorkerResponse } from "./worker/protocol.ts";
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
    rngRange: { expectedHours: 420.5, p50Hours: 410, p90Hours: 470 },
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
    nextShopSlot: { available: false, costGp: 0, atHardcoreCap: true },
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
function startMockRun(
  root: HTMLElement,
  rawSave: string,
  dailyUptimeHours = 24,
  searchBudgetMs?: number
): MockWorkerEntry {
  const workers = mountWithMockWorker(root);
  root.querySelector<HTMLInputElement>("#uptime")!.value = String(dailyUptimeHours);
  if (searchBudgetMs !== undefined) {
    root.querySelector<HTMLSelectElement>("#search-budget")!.value = String(searchBudgetMs);
  }
  root.querySelector<HTMLTextAreaElement>("#save-text")!.value = rawSave;
  root.querySelector<HTMLButtonElement>("#run")!.click();
  return workers[0]!;
}

/** Emits a pinned plan for the run's request, including standard display names for skill steps. */
function emitMockPlan(
  entry: MockWorkerEntry,
  plan: CompletionEstimatePlan,
  type: "baseline" | "complete" = "complete"
): void {
  entry.emit({
    type,
    id: entry.posted[0]!.id,
    plan,
    snapshot: {
      characterName: "Cape Test",
      gp: 1_000,
      slayerCoins: 0,
      gamemodeId: "melvorD:Standard",
      gamemodeName: "Standard Mode",
      isHardcore: false,
      hasExpansionsActive: false,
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
      items: {},
      slayerAreas: {},
    },
  });
}

/** Emits one deep-search result for the run's request. */
function emitMockSkillRoutes(
  entry: MockWorkerEntry,
  skill: SkillcapeSkillAdvice,
  status: "paused" | "complete",
  slice: number,
  pausedBy?: SkillRoutesMessage["pausedBy"]
): void {
  entry.emit({ type: "skillRoutes", id: entry.posted[0]!.id, skill, status, slice, pausedBy });
}

/** Four advice phases that finished their work; tests flag the ones a budget cut. */
const SEARCH_TIMINGS_COMPLETE: SearchTimings = {
  gp: { ms: 0, stopped: false },
  pets: { ms: 0, stopped: false },
  routes: { ms: 0, stopped: false },
  max: { ms: 0, stopped: false },
};

/** Builds one Skillcape step with stable defaults so tests only vary the field under test. */
function makeCapeStep(overrides: Partial<CapeStep> = {}): CapeStep {
  return {
    action: "Train Mining",
    skillId: "melvorD:Mining",
    fromLevel: 90,
    toLevel: 95,
    xpPerHour: 50_000,
    hours: 4,
    startsAtHour: 0,
    kind: "train",
    supplies: ["Mining Gloves"],
    reason: "Fastest modeled training.",
    ...overrides,
  };
}

/** Builds a Skillcape route with consistent default totals for display tests. */
function makeCapeRoute(overrides: Partial<CapeRoute> = {}): CapeRoute {
  return {
    steps: overrides.steps ?? [makeCapeStep()],
    trainingHours: 4,
    prepHours: 0.5,
    elapsedHours: 4.5,
    ...overrides,
  };
}

const REAL_ADVICE_COMBAT_SKILLS: Record<string, true> = {
  "melvorD:Attack": true,
  "melvorD:Strength": true,
  "melvorD:Defence": true,
  "melvorD:Hitpoints": true,
  "melvorD:Ranged": true,
  "melvorD:Prayer": true,
  "melvorD:Slayer": true,
  "melvorD:Magic": true,
};

/** Builds one skill snapshot for running the real Max Skillcape advice job. */
function makeRealAdviceSkill(
  id: string,
  name: string,
  overrides: Partial<SkillSnapshot> = {},
): SkillSnapshot {
  return {
    id,
    name,
    level: 99,
    virtualLevel: 120,
    xp: xpForLevel(120),
    unlocked: true,
    isCombat: REAL_ADVICE_COMBAT_SKILLS[id] === true,
    hasMastery: REAL_ADVICE_COMBAT_SKILLS[id] !== true,
    masteryPoolXp: 12_500_000,
    baseMasteryPoolCap: 12_500_000,
    effectiveMasteryPoolCap: 12_500_000,
    masteryActions: [],
    xpModPct: 0,
    masteryXpModPct: 0,
    intervalModPct: 0,
    flatIntervalModMs: 0,
    preservationPct: 0,
    preservationCapPct: 80,
    doublingPct: 0,
    flatPrimaryQty: 0,
    primaryQtyPct: 0,
    petLocationChancePct: 0,
    realmTotalMasteryActions: 0,
    realmUnlockedMasteryActions: 0,
    realmCurrentMasteryLevels: 0,
    masteryTokenChancePct: 0,
    ...overrides,
  };
}

/** Builds the stocked near-99 training action used by the real advice fixture. */
function makeRealAdviceAction(
  overrides: Partial<MasteryActionSnapshot> = {},
): MasteryActionSnapshot {
  return {
    id: "melvorD:Yew_Logs",
    name: "Yew Logs",
    levelReq: 60,
    masteryLevel: 99,
    masteryXp: 999_999_999,
    baseIntervalMs: 6_000,
    baseXp: 10_000_000,
    productId: "melvorD:Ash",
    productQty: 1,
    inputs: [{ itemId: "melvorD:Yew_Logs", quantity: 1 }],
    ...overrides,
  };
}

/** Builds one item snapshot for the real advice fixture. */
function makeRealAdviceItem(
  id: string,
  overrides: Partial<BaseItemSnapshot> = {},
): BaseItemSnapshot {
  return {
    id,
    name: id,
    discovered: true,
    bankQty: 0,
    equipped: false,
    sellsForGp: 0,
    type: "Misc",
    category: "Misc",
    sources: [],
    ...overrides,
  };
}

/** Builds a compact snapshot that leaves one stocked Firemaking level before Max Skillcape. */
function makeRealAdviceSnapshot(gp: number): CompletionSnapshot {
  const skills: Record<string, SkillSnapshot> = {};
  for (const [id, name] of BASE_SKILLS) {
    skills[id] = id === "melvorD:Firemaking"
      ? makeRealAdviceSkill(id, name, {
          level: 98,
          virtualLevel: 98,
          xp: xpForLevel(99) - 500_000,
          masteryActions: [makeRealAdviceAction()],
          realmTotalMasteryActions: 1,
          realmUnlockedMasteryActions: 1,
          realmCurrentMasteryLevels: 99,
        })
      : makeRealAdviceSkill(id, name);
  }
  return {
    gamemodeId: "melvorD:Standard",
    gamemodeName: "Standard",
    isHardcore: false,
    isSupportedMode: true,
    hasExpansionsActive: false,
    gp,
    slayerCoins: 20_000,
    combat: {
      maxHitpoints: 990,
      autoEatThresholdPct: 40,
      autoEatEfficiencyPct: 100,
      damageReductionPct: 42,
      attackIntervalMs: 2400,
      attackType: "melee",
      accuracy: 18_000,
      minHit: 80,
      maxHit: 420,
      evasionMelee: 12_000,
      evasionRanged: 12_000,
      evasionMagic: 12_000,
      monsterRespawnMs: 3000,
      hasSlayerBypass: false,
      slayerAreaNegation: 0,
    },
    skills,
    items: {
      "melvorD:Yew_Logs": makeRealAdviceItem("melvorD:Yew_Logs", { bankQty: 100 }),
      "melvorD:Ash": makeRealAdviceItem("melvorD:Ash"),
    },
    monsters: {},
    dungeons: {},
    pets: {},
    shopPurchasedIds: [],
    agilityBuiltObstacleIds: [],
    astrologyPurchasedLevels: {},
    summoningMarkCounts: {},
    townshipTasksCompleted: 0,
    townshipBuildingCount: 0,
    farmingPlotCount: 0,
    globalModifiers: {
      halveSkillInterval: false,
      halveSkillXp: false,
      halveMasteryXp: false,
      globalDoublingPct: 0,
      offItemChancePct: 0,
      combatLootDoublingPct: 0,
      currencyGainPct: 0,
      allowSignetDrops: false,
      woodcuttingTreeLimit: 1,
      cannotFishJunk: false,
      fishingSpecialShiftPct: 0,
      fishingExtraSpecialPct: 0,
      thievingStealth: 0,
      thievingStunIntervalPct: 0,
      thievingAreaUniquePct: 0,
      flatMiningNodeHp: 0,
      noMiningNodeDamagePct: 0,
    },
    currentProgress: {
      skillLevelsCurrent: 2375,
      skillLevelsMax: 2376,
      masteryCurrent: 55_044,
      masteryMax: 55_044,
      itemsCurrent: 1281,
      itemsMax: 1281,
      monstersCurrent: 161,
      monstersMax: 161,
      petsCurrent: 56,
      petsMax: 56,
      totalPercent: 99.5,
    },
  };
}

interface RealMaxAdviceOptions {
  gp?: number;
  budgetMs?: number;
  advanceMs?: number;
  allowManual?: boolean;
}

/** Runs the actual Max Skillcape search, optionally with a deterministic clock for cutoffs. */
function computeRealMaxAdvice(options: RealMaxAdviceOptions = {}): {
  max: SkillcapeAdvice["max"];
  clockMs: number;
} {
  const snapshot = makeRealAdviceSnapshot(options.gp ?? 25_000_000);
  const config = {
    ...DEFAULT_ESTIMATOR_CONFIG,
    simulationFidelity: "fast" as const,
    allowManualBossClears: options.allowManual ?? true,
    ...(options.budgetMs !== undefined
      ? { searchBudgetMs: options.budgetMs }
      : {}),
  };
  const methods = buildCurrentMethods(snapshot, config);
  let clockMs = 0;
  const advanceMs = options.advanceMs;
  const session = createSkillcapeAdviceSession(
    snapshot,
    methods,
    config,
    { comparison: { rows: [] } },
    {
      unlocks: [],
      ...(advanceMs !== undefined ? { now: () => (clockMs += advanceMs) } : {}),
    },
  );
  const { max } = session.searchMax().finalize();
  return { max, clockMs };
}

/** Builds a minimal mastery plan so the legacy mastery table remains exercised alongside capes. */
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

describe("Web App UI (mountApp)", () => {
  beforeEach(() => {
    document.body.innerHTML = `<div id="root"></div>`;
    clearCatalogCacheForTests();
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
            status: "save",
            builtHalls: 0,
            maxHalls: 8,
            hallCostGp: 100_000_000,
            gpPerHourPerHall: 60_000,
            paybackHours: 1666.7,
            earningHours: 330,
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
    const advice = root.querySelector("#panel-items .tab-content")!.firstElementChild!;
    expect(advice.className).toBe("rec-grid");
    expect(advice.textContent).toContain("Best GP method now");
    expect(advice.textContent).toContain("Setup: Equip Gem Gloves (500,000 GP per 2,000 charges)");
    expect(advice.textContent).toContain("Save your GP");
    expect(advice.textContent).toContain("Town Hall 1 of 8 is not expected to repay its cost");
    expect(advice.textContent).not.toContain("more GP first");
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

  it("disconnects ResizeObservers when filterable tables re-render and when dashboards are replaced", () => {
    const originalRO = globalThis.ResizeObserver;
    const instances: Array<{ disconnected: boolean }> = [];
    globalThis.ResizeObserver = class MockResizeObserver {
      private record = { disconnected: false };
      constructor(_cb: ResizeObserverCallback) {
        instances.push(this.record);
      }
      observe(): void {}
      unobserve(): void {}
      disconnect(): void {
        this.record.disconnected = true;
      }
    } as unknown as typeof ResizeObserver;

    try {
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
      workers[0]!.emit({
        type: "complete",
        id: workers[0]!.posted[0]!.id,
        plan: makeMockPlan(),
        snapshot: {
          characterName: "Observer Test",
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

      // Open Items tab and trigger a filter re-render; the previous table observer must disconnect.
      root.querySelector<HTMLButtonElement>("#tab-items")!.click();
      const countBeforeFilter = instances.length;
      const filterInput = root.querySelector<HTMLInputElement>("#panel-items .table-filter")!;
      filterInput.value = "Dragon Shield";
      filterInput.dispatchEvent(new Event("input"));
      expect(instances.length).toBe(countBeforeFilter + 1);
      expect(instances[countBeforeFilter - 1]!.disconnected).toBe(true);

      // Switch to Monsters tab (leaving Items detached inside builtPanels), then trigger error replacement.
      root.querySelector<HTMLButtonElement>("#tab-monsters")!.click();
      root.querySelector<HTMLButtonElement>("#run")!.click();
      expect(instances.length).toBeGreaterThan(0);
      expect(instances.every((i) => i.disconnected)).toBe(true);
    } finally {
      globalThis.ResizeObserver = originalRO;
    }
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
        p50Hours: 0,
        p90Hours: 2,
      },
      {
        petId: "township-dog",
        petName: "Township Dog",
        sourceKind: "townshipTick",
        expectedHours: 0,
        p50Hours: 0,
        p90Hours: 0,
        wallHours: 120,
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
    emitMockPlan(entry, makeMockPlan({ advicePending: true, petRows, petFarms }), "baseline");
    root.querySelector<HTMLButtonElement>("#tab-pets")!.click();

    let panel = root.querySelector<HTMLElement>("#panel-pets")!;
    expect(panel.querySelector('[role="status"]')?.textContent).toBe("Calculating current-save recommendations…");
    expect(panel.textContent).not.toContain("Clear Spider Forest");
    expect(panel.querySelector("h3")?.textContent).toBe("Remaining pet time in the completion plan");
    expect(panel.textContent).toContain("credits rolls from scheduled training and item grinds");
    expect([...panel.querySelectorAll("tbody tr")].map((row) =>
      [...row.querySelectorAll("td")].map((cell) => cell.textContent)
    )).toEqual([
      ["Dungeon Cat", "dungeon", "0", "0", "2", "—"],
      ["Township Dog", "townshipTick", "—", "—", "—", "120"],
    ]);

    emitMockPlan(entry, makeMockPlan({ advicePending: false, petRows, petFarms }));
    panel = root.querySelector<HTMLElement>("#panel-pets")!;
    const [active, passive, manual] = [...panel.querySelectorAll(".rec-grid .rec-card")];
    expect(active?.querySelector(".label")?.textContent).toBe("Quickest active pet farm now");
    expect(active?.textContent).toContain("Dungeon Cat");
    expect(active?.textContent).toContain("Clear Spider Forest");
    expect(active?.textContent).toContain("6.25 h expected elapsed hours (modeled, not a guarantee)");
    expect(active?.textContent).toContain("Setup: Equip your ranged kit");
    expect(passive?.querySelector(".label")?.textContent).toBe("Quickest passive pet now");
    expect(passive?.textContent).toContain("Township Dog");
    expect(passive?.textContent).toContain("Wait for Township ticks");
    expect(passive?.textContent).toContain("120 h expected elapsed hours");
    expect(manual?.querySelector(".label")?.textContent).toBe("Manual play required — not idle-safe");
    expect(manual?.textContent).toContain("Manual Bat");
    expect(manual?.textContent).toContain("Setup: Bring cooked fish");
  });

  it("distinguishes unavailable Pets farming recommendations from unlocking every base-game pet", () => {
    const root = document.getElementById("root")!;
    const entry = startMockRun(root, "FAKE_SAVE_STRING");
    const plan = makeMockPlan({ petFarms: {} });
    emitMockPlan(entry, plan, "baseline");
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

  it("sorts the filtered Pets rows by raw hours, keeping missing values last and header focus", () => {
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
      p50Hours: activeHours ?? 0,
      p90Hours: activeHours ?? 0,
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

    expect(panel.querySelectorAll("thead th button")).toHaveLength(6);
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
    expect(names()).toEqual(["Short Cat", "Round Bat", "Round Beetle", "Tied Gnat", "Slow Gecko", "Passive Gecko"]);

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
      p50Hours: hours,
      p90Hours: hours,
    }));
    save.value = "FIRST_FAKE_SAVE";
    run.click();
    emitMockPlan(workers[0]!, makeMockPlan({ advicePending: true, petRows }), "baseline");
    expect(root.querySelector("#status")?.textContent).toBe(
      "Baseline ready; evaluating unlock roadmap and current-save advice…"
    );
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

    workers[0]!.emit({ type: "baseline", ...payload });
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
    expect([...content.children].map((child) => child.className)).toEqual([
      "rec-grid",
      "gp-skill-comparison",
      "filterable-table",
    ]);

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
    expect(panel.textContent).not.toContain("Next passive GP step");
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

  it("keeps Town Hall investment separate and replaces pending GP advice on completion", () => {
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
      passiveGpPerHour: 5_000,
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
        status: "build",
        builtHalls: 0,
        maxHalls: 8,
        hallCostGp: 100_000_000,
        gpPerHourPerHall: 60_000,
        paybackHours: 120,
        earningHours: 300,
      },
    };

    workers[0]!.emit({
      type: "baseline",
      id: reqId,
      plan: makeMockPlan({ advicePending: true, economySummary: pendingEco }),
      snapshot,
      bankAdvice: makeMockBankAdvice(),
      names: { skills: {}, dungeons: {}, monsters: {}, items: {}, slayerAreas: {} },
    });
    root.querySelector<HTMLButtonElement>("#tab-items")!.click();
    let panel = root.querySelector<HTMLElement>("#panel-items")!;
    expect(panel.textContent).toContain("Calculating current-save recommendations…");
    expect(panel.textContent).not.toContain("Best GP method now");
    expect(panel.textContent).not.toContain("No modeled method available");
    expect(panel.textContent).not.toContain("Stale current method");
    expect(panel.textContent).not.toContain("Stale setup");
    expect(panel.textContent).not.toContain("GP by skill now");
    expect(panel.textContent).toContain("Next passive GP step");
    expect(panel.textContent).toContain("Projected baseline winner");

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
      currentGpMethod: { name: "Legacy should not win", gpPerHour: 1, setup: [] },
    };

    workers[0]!.emit({
      type: "complete",
      id: reqId,
      plan: makeMockPlan({ gpComparison: finalComparison, economySummary: finalEco }),
      snapshot,
      bankAdvice: makeMockBankAdvice(),
      names: { skills: {}, dungeons: {}, monsters: {}, items: {}, slayerAreas: {} },
    });

    panel = root.querySelector<HTMLElement>("#panel-items")!;
    expect(root.querySelector<HTMLButtonElement>("#tab-items")!.getAttribute("aria-selected")).toBe("true");
    expect(panel.textContent).not.toContain("Calculating current-save recommendations…");
    expect(panel.textContent).toContain("GP by skill now");
    expect(panel.textContent).not.toContain("Stale current method");
    expect(panel.textContent).not.toContain("Legacy should not win");

    const content = panel.querySelector<HTMLElement>(".tab-content")!;
    expect([...content.children].map((child) => child.className)).toEqual([
      "rec-grid",
      "gp-skill-comparison",
      "grid",
      "filterable-table",
    ]);
    const cards = [...panel.querySelectorAll<HTMLElement>(".rec-grid > .card")];
    expect(cards).toHaveLength(3);
    const activeCard = cards.find((card) => card.textContent?.includes("Best GP method now"))!;
    const passiveCard = cards.find((card) => card.textContent?.includes("Best passive GP method now"))!;
    const hallCard = cards.find((card) => card.textContent?.includes("Next passive GP step"))!;
    expect(new Set([activeCard, passiveCard, hallCard]).size).toBe(3);
    expect(activeCard.textContent).toContain(finalActive.name);
    expect(activeCard.textContent).toContain("Setup: Equip final gear");
    expect(passiveCard.textContent).toContain(finalPassive.name);
    expect(passiveCard.textContent).not.toContain("Build Town Hall 1 of 8");
    expect(hallCard.textContent).toContain("Build Town Hall 1 of 8");
    expect(hallCard.textContent).toContain("You need 98,000,000 more GP first.");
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
    expect(panel.textContent).not.toContain("Next passive GP step");
    expect(panel.textContent).not.toContain("Current GP");
  });

  it("keeps Max Skillcape advice pending separate from retained mastery and replaces it on completion", () => {
    const root = document.getElementById("root")!;
    const entry = startMockRun(root, "PINNED_PENDING_CAPE_SAVE");
    const staleCape: SkillcapeAdvice = {
      max: { owned: true, purchaseGp: 23_000_000, route: makeCapeRoute({ steps: [] }) },
      skills: [],
    };
    emitMockPlan(
      entry,
      makeMockPlan({
        advicePending: true,
        skillcapes: staleCape,
        skillMasteryPlans: [makeMockMasteryPlan()],
      }),
      "baseline"
    );

    root.querySelector<HTMLButtonElement>("#tab-skills")!.click();
    let panel = root.querySelector<HTMLElement>("#panel-skills")!;
    expect(panel.querySelector("[role=status]")?.textContent).toBe(
      "Calculating current-save recommendations…"
    );
    expect(panel.textContent).not.toContain("Max Skillcape owned");
    expect(panel.textContent).not.toContain("What next");
    expect(panel.textContent).toContain("Mastery overview");
    expect(panel.querySelector(".filterable-table")).not.toBeNull();
    expect(panel.querySelector("details.skill-details summary")?.textContent).toContain("Woodcutting");

    const readyCape: SkillcapeAdvice = {
      max: { owned: false, purchaseGp: 23_000_000, route: makeCapeRoute() },
      skills: [],
    };
    emitMockPlan(
      entry,
      makeMockPlan({
        advicePending: false,
        skillcapes: readyCape,
        skillMasteryPlans: [makeMockMasteryPlan()],
      }),
      "complete"
    );

    panel = root.querySelector<HTMLElement>("#panel-skills")!;
    expect(root.querySelector<HTMLButtonElement>("#tab-skills")!.getAttribute("aria-selected")).toBe("true");
    expect(panel.querySelector("[role=status]")).toBeNull();
    expect(panel.textContent).not.toContain("Calculating current-save recommendations…");
    expect(panel.textContent).toContain("What next");
    expect(panel.textContent).toContain("Train Mining");
    expect(panel.querySelector(".filterable-table")).not.toBeNull();
  });

  it("shows owned Max Skillcape and reached targets while confining the empty mastery case", () => {
    const root = document.getElementById("root")!;
    const entry = startMockRun(root, "PINNED_OWNED_CAPE_SAVE");
    const skillcapes: SkillcapeAdvice = {
      max: {
        owned: true,
        purchaseGp: 23_000_000,
        route: makeCapeRoute({ steps: [], trainingHours: 0, prepHours: 0, elapsedHours: 0 }),
      },
      skills: [
        {
          skillId: "melvorD:Mining",
          skillName: "Mining",
          targets: [{ level: 99, reached: true }],
        },
        {
          skillId: "melvorD:Firemaking",
          skillName: "Firemaking",
          deepSearch: "complete",
          targets: [
            { level: 99, reached: true },
            {
              level: 120,
              reached: false,
              fastest: makeCapeRoute({
                steps: [
                  makeCapeStep({
                    action: "Light Yew Logs",
                    skillId: "melvorD:Firemaking",
                    fromLevel: 99,
                    toLevel: 120,
                    xpPerHour: 300_000,
                    hours: 10,
                    supplies: ["Yew Logs"],
                  }),
                ],
                trainingHours: 10,
                prepHours: 0,
                elapsedHours: 10,
              }),
            },
          ],
        },
      ],
    };
    emitMockPlan(entry, makeMockPlan({ skillcapes, skillMasteryPlans: [] }));

    root.querySelector<HTMLButtonElement>("#tab-skills")!.click();
    const panel = root.querySelector<HTMLElement>("#panel-skills")!;
    expect(panel.textContent).toContain("Max Skillcape owned.");
    expect(panel.textContent).not.toContain("What next");
    expect(panel.textContent).not.toContain("Purchase price");
    expect(panel.textContent).toContain("Mastery overview");
    expect(panel.textContent).toContain("No remaining mastery work.");
    expect(panel.textContent).not.toContain("No remaining skill or mastery work.");
    expect(panel.querySelector(".filterable-table")).toBeNull();

    const capeDetails = [...panel.querySelectorAll<HTMLElement>("details.skill-details")];
    expect(capeDetails).toHaveLength(2);
    expect(capeDetails[0]!.querySelector("summary")?.textContent).toBe("Mining — 99: Reached");
    expect(capeDetails[0]!.textContent).toContain("Reached.");
    expect(capeDetails[1]!.querySelector("summary")?.textContent).toBe(
      "Firemaking — 99: Reached · 120: 10 h elapsed"
    );
    expect(capeDetails[1]!.textContent).toContain("120 projection · base-game methods only");
    expect(capeDetails[1]!.textContent).toContain("Level 99 → 120");
  });

  it("shows blocked routes and their useful steps without claiming a purchase ETA", () => {
    const root = document.getElementById("root")!;
    const entry = startMockRun(root, "PINNED_BLOCKED_CAPE_SAVE");
    const skillcapes: SkillcapeAdvice = {
      max: {
        owned: false,
        purchaseGp: 23_000_000,
        route: makeCapeRoute({
          steps: [makeCapeStep({ action: "Train Mining", hours: 2, startsAtHour: 0 })],
          trainingHours: 2,
          prepHours: 0,
          elapsedHours: 2,
          blockedBy: "Rare drop data is missing for Dragonfire Shield.",
        }),
      },
      skills: [
        {
          skillId: "melvorD:Woodcutting",
          skillName: "Woodcutting",
          deepSearch: "complete",
          targets: [
            {
              level: 99,
              reached: false,
              fastest: makeCapeRoute({
                steps: [
                  makeCapeStep({
                    action: "Chop Magic Logs",
                    skillId: "melvorD:Woodcutting",
                    fromLevel: 95,
                    toLevel: 99,
                    xpPerHour: 70_000,
                    hours: 3,
                    supplies: ["Rune Axe"],
                  }),
                ],
                trainingHours: 3,
                prepHours: 0,
                elapsedHours: 3,
                blockedBy: "No stock-limited pathway to level 99.",
              }),
            },
          ],
        },
      ],
    };
    emitMockPlan(entry, makeMockPlan({ skillcapes, skillMasteryPlans: [] }));

    root.querySelector<HTMLButtonElement>("#tab-skills")!.click();
    const panel = root.querySelector<HTMLElement>("#panel-skills")!;
    expect(panel.textContent).toContain("Blocked: Rare drop data is missing for Dragonfire Shield.");
    expect(panel.textContent).not.toContain("elapsed to purchase (modeled)");
    expect(panel.textContent).toContain("What next");
    expect(panel.textContent).toContain("Train Mining");

    const maxSection = panel.querySelector<HTMLElement>(".tab-content > section")!;
    const maxRows = [...maxSection.querySelectorAll<HTMLTableRowElement>("tbody tr")];
    expect(maxRows).toHaveLength(1);
    expect(maxRows[0]!.textContent).toContain("Train Mining");

    const details = panel.querySelector<HTMLElement>("details.skill-details")!;
    expect(details.querySelector("summary")?.textContent).toBe("Woodcutting — 99: Blocked");
    expect(details.textContent).toContain("Stops here: No stock-limited pathway to level 99.");
    expect(details.textContent).toContain("3 h elapsed before stopping");
  });

  it.each([
    { seconds: 15, advanceMs: 2_400, committed: true },
    { seconds: 30, advanceMs: 7_000, committed: false },
  ])(
    "shows only committed Max Skillcape steps when the real safe search reaches the $seconds-second budget",
    ({ seconds, advanceMs, committed }) => {
      const root = document.getElementById("root")!;
      const workers = mountWithMockWorker(root);
      const budgetSelect = root.querySelector<HTMLSelectElement>("#search-budget")!;

      root.querySelector<HTMLSelectElement>("#fidelity")!.value = "fast";
      budgetSelect.value = String(seconds * 1000);
      expect(budgetSelect.value).toBe(String(seconds * 1000));
      root.querySelector<HTMLTextAreaElement>("#save-text")!.value = "PINNED_MAX_SEARCH_PREFIX_SAVE";
      root.querySelector<HTMLButtonElement>("#run")!.click();
      const entry = workers[0]!;
      expect((entry.posted[0] as RunEstimateRequest).config).toMatchObject({
        searchBudgetMs: seconds * 1000,
        simulationFidelity: "fast",
      });

      emitMockPlan(entry, makeMockPlan({ advicePending: true }), "baseline");
      root.querySelector<HTMLButtonElement>("#tab-skills")!.click();
      budgetSelect.value = "";

      const { max } = computeRealMaxAdvice({
        budgetMs: seconds * 1000,
        advanceMs,
      });
      expect(max.searchStopped).toBe("safe");
      expect(max.route.steps.map((step) => step.action)).toEqual(
        committed ? ["Firemaking: Yew Logs"] : []
      );
      expect(max.route.steps.some((step) => step.kind === "purchase")).toBe(false);
      emitMockPlan(entry, makeMockPlan({
        skillcapes: { max, skills: [] },
        searchTimings: { ...SEARCH_TIMINGS_COMPLETE, max: { ms: seconds * 1000, stopped: true } },
      }));

      const maxSection = root.querySelector<HTMLElement>("#panel-skills .tab-content > section")!;
      expect(root.querySelector("#status")?.textContent).toBe(
        "Plan ready; search budget reached for Max Skillcape."
      );
      expect(maxSection.textContent).toContain(
        `Max Skillcape search stopped at the selected budget (${seconds} seconds). No verified finish.`
      );
      expect(maxSection.textContent).not.toMatch(/elapsed to purchase|Blocked:|Calculating/);
      if (committed) {
        expect(maxSection.querySelector(".card")?.textContent).toContain("Firemaking: Yew Logs");
        expect([...maxSection.querySelectorAll("tbody tr td:nth-child(2)")].map((cell) => cell.textContent))
          .toEqual(["Firemaking: Yew Logs"]);
      } else {
        expect(maxSection.querySelector(".card")).toBeNull();
        expect(maxSection.querySelector("table")).toBeNull();
      }
    }
  );

  it.each([
    { outcome: "completed", gp: 25_000_000 },
    { outcome: "actually blocked", gp: 5_000_000 },
  ])(
    "preserves the real $outcome safe Max Skillcape result when the manual comparison stops",
    ({ gp }) => {
      const root = document.getElementById("root")!;
      const workers = mountWithMockWorker(root);
      root.querySelector<HTMLSelectElement>("#search-budget")!.value = "15000";
      root.querySelector<HTMLTextAreaElement>("#save-text")!.value = "PINNED_MAX_MANUAL_SEARCH_SAVE";
      root.querySelector<HTMLButtonElement>("#run")!.click();
      const entry = workers[0]!;
      expect((entry.posted[0] as RunEstimateRequest).config.searchBudgetMs).toBe(15_000);

      const safeProbe = computeRealMaxAdvice({ gp, allowManual: false, advanceMs: 1 });
      expect(safeProbe.max.searchStopped).toBeUndefined();
      const safeSearchMs = safeProbe.clockMs / 2;
      const { max } = computeRealMaxAdvice({
        gp,
        budgetMs: safeSearchMs,
        advanceMs: 1,
      });
      expect(max.searchStopped).toBe("manual");
      expect(max.route.steps.map((step) => step.kind)).toEqual(
        gp < 23_000_000 ? ["train"] : ["train", "purchase"]
      );
      if (gp < 23_000_000) {
        expect(max.route.blockedBy).toContain("Need");
        expect(max.route.blockedBy).toContain("GP for Max Skillcape");
      } else {
        expect(max.route.blockedBy).toBeUndefined();
      }
      emitMockPlan(entry, makeMockPlan({ skillcapes: { max, skills: [] } }));

      root.querySelector<HTMLButtonElement>("#tab-skills")!.click();
      const maxSection = root.querySelector<HTMLElement>("#panel-skills .tab-content > section")!;
      expect(maxSection.textContent).toContain(
        "The manual comparison did not finish within the selected budget (15 seconds)."
      );
      expect(maxSection.textContent).not.toContain("No verified finish.");
      if (max.route.blockedBy) {
        expect(maxSection.textContent).toContain(`Blocked: ${max.route.blockedBy}`);
        expect(maxSection.textContent).not.toContain("elapsed to purchase");
      } else {
        expect(maxSection.textContent).toContain("elapsed to purchase (modeled)");
        expect(maxSection.textContent).not.toContain("Blocked:");
      }
      expect(maxSection.textContent).toContain("Purchase price: 23,000,000 GP");
      expect([...maxSection.querySelectorAll("tbody tr td:nth-child(2)")].map((cell) => cell.textContent))
        .toEqual(max.route.steps.map((step) => step.action));
    }
  );

  it("matches What next and Run alongside to the ordered Max Skillcape route at the submitted uptime", () => {
    const root = document.getElementById("root")!;
    const entry = startMockRun(root, "PINNED_MAX_ROUTE_SAVE", 12);
    expect((entry.posted[0] as RunEstimateRequest).config.dailyUptimeHours).toBe(12);
    expect((entry.posted[0] as RunEstimateRequest).config.searchBudgetMs).toBe(60_000);
    emitMockPlan(entry, makeMockPlan({ advicePending: true }), "baseline");
    root.querySelector<HTMLInputElement>("#uptime")!.value = "24";
    const route = makeCapeRoute({
      steps: [
        makeCapeStep({
          action: "Grow Herbs",
          skillId: "melvorD:Farming",
          fromLevel: 80,
          toLevel: 80,
          xpPerHour: 0,
          hours: 6,
          startsAtHour: 0,
          kind: "passive",
          supplies: ["Herb Seeds"],
          reason: "Runs alongside active training.",
        }),
        makeCapeStep({
          action: "Train Mining",
          fromLevel: 90,
          toLevel: 92,
          hours: 2,
          startsAtHour: 0,
          reason: "Reach level 99.",
        }),
        makeCapeStep({
          action: "Train Mining",
          fromLevel: 92,
          toLevel: 95,
          hours: 3,
          startsAtHour: 4,
          reason: "Reach level 99.",
        }),
        makeCapeStep({
          action: "Plant Trees",
          skillId: "melvorD:Farming",
          fromLevel: 80,
          toLevel: 81,
          xpPerHour: 0,
          hours: 4,
          startsAtHour: 6,
          kind: "passive",
          supplies: ["Tree Seeds"],
          reason: "Starts during the elapsed training window.",
        }),
        makeCapeStep({
          action: "Unlock Guild",
          skillId: undefined,
          fromLevel: undefined,
          toLevel: undefined,
          xpPerHour: undefined,
          kind: "unlock",
          hours: 0.5,
          startsAtHour: 10,
          supplies: ["10,000 GP"],
          reason: "Required before the next training step.",
        }),
        makeCapeStep({
          action: "Check Crops",
          skillId: "melvorD:Farming",
          fromLevel: 80,
          toLevel: 80,
          xpPerHour: 0,
          hours: 4,
          startsAtHour: 10,
          kind: "passive",
          supplies: [],
          reason: "Starts when the active step finishes.",
        }),
      ],
      trainingHours: 5,
      prepHours: 0.5,
      elapsedHours: 14,
    });
    const skillcapes: SkillcapeAdvice = {
      max: { owned: false, purchaseGp: 23_000_000, route },
      skills: [],
    };
    emitMockPlan(entry, makeMockPlan({ skillcapes, skillMasteryPlans: [] }));

    root.querySelector<HTMLButtonElement>("#tab-skills")!.click();
    const panel = root.querySelector<HTMLElement>("#panel-skills")!;
    const grid = panel.querySelector<HTMLElement>(".rec-grid")!;
    const cards = [...grid.querySelectorAll<HTMLElement>(".card")];
    expect(cards).toHaveLength(2);
    expect(cards[0]!.querySelector(".label")?.textContent).toBe("What next");
    expect(cards[0]!.textContent).toContain("Train Mining");
    expect(cards[0]!.textContent).toContain("Mining · Level 90 → 95 · 5 h work");
    expect(cards[0]!.textContent).toContain("Setup: Mining Gloves");
    expect(cards[0]!.textContent).toContain("Reach level 99.");
    expect(cards[1]!.querySelector(".label")?.textContent).toBe("Run alongside");
    expect(cards[1]!.textContent).toContain("Grow Herbs");
    expect(cards[1]!.textContent).toContain("Farming · Level 80 · 6 h elapsed");
    expect(cards[1]!.textContent).toContain("Setup: Herb Seeds");
    expect(cards[1]!.textContent).toContain("Plant Trees");
    expect(cards[1]!.textContent).not.toContain("Check Crops");

    const maxSection = panel.querySelector<HTMLElement>(".tab-content > section")!;
    expect(maxSection.textContent).toContain(
      "14 h elapsed to purchase (modeled) · 5 h training + 0.5 h preparation"
    );
    expect(maxSection.textContent).toContain("Purchase price: 23,000,000 GP");
    expect([...maxSection.querySelectorAll("thead th")].map((th) => th.textContent)).toEqual([
      "Step",
      "Activity",
      "Target",
      "Supplies",
      "Time",
      "Why",
    ]);
    const rows = [...maxSection.querySelectorAll<HTMLTableRowElement>("tbody tr")].map((tr) =>
      [...tr.querySelectorAll("td")].map((td) => td.textContent)
    );
    expect(rows).toEqual([
      [
        "1",
        "Train Mining",
        "Mining · Level 90 → 95",
        "Mining Gloves",
        "At 0 h · 5 h work",
        "Reach level 99.",
      ],
      [
        "2",
        "Grow Herbs",
        "Farming · Level 80",
        "Herb Seeds",
        "At 0 h · 6 h elapsed",
        "Runs alongside active training.",
      ],
      [
        "3",
        "Plant Trees",
        "Farming · Level 80 → 81",
        "Tree Seeds",
        "At 6 h · 4 h elapsed",
        "Starts during the elapsed training window.",
      ],
      [
        "4",
        "Unlock Guild",
        "—",
        "10,000 GP",
        "At 10 h · 0.5 h work",
        "Required before the next training step.",
      ],
      [
        "5",
        "Check Crops",
        "Farming · Level 80",
        "—",
        "At 10 h · 4 h elapsed",
        "Starts when the active step finishes.",
      ],
    ]);
  });

  it("keeps a genuinely earlier passive step first without stretching its elapsed duration", () => {
    const root = document.getElementById("root")!;
    const entry = startMockRun(root, "PINNED_PASSIVE_FIRST_SAVE", 12);
    const route = makeCapeRoute({
      steps: [
        makeCapeStep({
          action: "Grow Herbs",
          skillId: "melvorD:Farming",
          fromLevel: 80,
          toLevel: 80,
          xpPerHour: 0,
          kind: "passive",
          hours: 2,
          startsAtHour: 0,
          supplies: ["Herb Seeds"],
          reason: "Runs alongside active training.",
        }),
        makeCapeStep({ action: "Train Mining", startsAtHour: 1 }),
        makeCapeStep({
          action: "Plant Trees",
          skillId: "melvorD:Farming",
          fromLevel: 80,
          toLevel: 81,
          xpPerHour: 0,
          kind: "passive",
          hours: 4,
          startsAtHour: 3,
          supplies: ["Tree Seeds"],
          reason: "Starts during the elapsed training window.",
        }),
      ],
      elapsedHours: 9,
    });
    const skillcapes: SkillcapeAdvice = {
      max: { owned: false, purchaseGp: 23_000_000, route },
      skills: [],
    };
    emitMockPlan(entry, makeMockPlan({ skillcapes, skillMasteryPlans: [] }));

    root.querySelector<HTMLButtonElement>("#tab-skills")!.click();
    const panel = root.querySelector<HTMLElement>("#panel-skills")!;
    const maxSection = panel.querySelector<HTMLElement>(".tab-content > section")!;
    const cards = [...maxSection.querySelectorAll<HTMLElement>(".rec-grid .card")];
    expect(cards.map((card) => card.querySelector(".label")?.textContent)).toEqual(["What next"]);
    expect(cards[0]!.querySelector(".value")?.textContent).toBe("Grow Herbs");
    expect(cards[0]!.textContent).toContain("Farming · Level 80 · 2 h elapsed");
    const rows = [...maxSection.querySelectorAll<HTMLTableRowElement>("tbody tr")].map((tr) =>
      [...tr.querySelectorAll("td")].map((td) => td.textContent)
    );
    expect(rows).toEqual([
      [
        "1",
        "Grow Herbs",
        "Farming · Level 80",
        "Herb Seeds",
        "At 0 h · 2 h elapsed",
        "Runs alongside active training.",
      ],
      [
        "2",
        "Train Mining",
        "Mining · Level 90 → 95",
        "Mining Gloves",
        "At 1 h · 4 h work",
        "Fastest modeled training.",
      ],
      [
        "3",
        "Plant Trees",
        "Farming · Level 80 → 81",
        "Tree Seeds",
        "At 3 h · 4 h elapsed",
        "Starts during the elapsed training window.",
      ],
    ]);
  });

  it("renders per-skill 99 and virtual 120 routes without duplicating similar routes", () => {
    const root = document.getElementById("root")!;
    const entry = startMockRun(root, "PINNED_SKILL_ROUTES_SAVE");
    const fastest = makeCapeRoute({
      steps: [
        makeCapeStep({
          action: "Light Yew Logs",
          skillId: "melvorD:Firemaking",
          fromLevel: 99,
          toLevel: 110,
          xpPerHour: 280_000,
          hours: 2,
          supplies: ["Yew Logs"],
          reason: "Fastest modeled XP.",
        }),
        makeCapeStep({
          action: "Light Yew Logs",
          skillId: "melvorD:Firemaking",
          fromLevel: 110,
          toLevel: 120,
          xpPerHour: 280_000,
          hours: 3,
          startsAtHour: 2,
          supplies: ["Yew Logs"],
          reason: "Fastest modeled XP.",
        }),
      ],
      trainingHours: 5,
      prepHours: 1,
      elapsedHours: 6,
    });
    const currentStock = makeCapeRoute({
      steps: [
        makeCapeStep({
          action: "Light Yew Logs",
          skillId: "melvorD:Firemaking",
          fromLevel: 99,
          toLevel: 105,
          xpPerHour: 280_000,
          hours: 1.2,
          supplies: ["Yew Logs"],
          reason: "Use the logs already in your bank.",
        }),
        makeCapeStep({
          action: "Light Yew Logs",
          skillId: "melvorD:Firemaking",
          fromLevel: 105,
          toLevel: 120,
          xpPerHour: 280_000,
          hours: 3.8,
          startsAtHour: 1.2,
          supplies: ["Yew Logs"],
          reason: "Use the logs already in your bank.",
        }),
      ],
      trainingHours: 5,
      prepHours: 1,
      elapsedHours: 6,
    });
    const highestXp = makeCapeRoute({
      steps: [
        makeCapeStep({
          action: "Burn Magic Logs",
          skillId: "melvorD:Firemaking",
          fromLevel: 99,
          toLevel: 120,
          xpPerHour: 420_000,
          hours: 4,
          supplies: ["Magic Logs"],
          reason: "Highest XP/h, assumes log supply.",
        }),
      ],
      trainingHours: 4,
      prepHours: 0,
      elapsedHours: 4,
    });
    const manual = makeCapeRoute({
      steps: [
        makeCapeStep({
          action: "Light Yew Logs",
          skillId: "melvorD:Firemaking",
          fromLevel: 99,
          toLevel: 120,
          xpPerHour: 280_000,
          hours: 3.5,
          supplies: ["Yew Logs"],
          reason: "Manual ticks save setup time.",
          manual: true,
        }),
      ],
      trainingHours: 3.5,
      prepHours: 0,
      elapsedHours: 3.5,
    });
    const target120: CapeTarget = {
      level: 120,
      reached: false,
      currentStock,
      fastest,
      highestXp,
      manual,
    };
    const skillcapes: SkillcapeAdvice = {
      max: {
        owned: true,
        purchaseGp: 23_000_000,
        route: makeCapeRoute({ steps: [], trainingHours: 0, prepHours: 0, elapsedHours: 0 }),
      },
      skills: [
        {
          skillId: "melvorD:Firemaking",
          skillName: "Firemaking",
          deepSearch: "complete",
          targets: [{ level: 99, reached: true }, target120],
        },
      ],
    };
    emitMockPlan(
      entry,
      makeMockPlan({ skillcapes, skillMasteryPlans: [makeMockMasteryPlan()] })
    );

    root.querySelector<HTMLButtonElement>("#tab-skills")!.click();
    const panel = root.querySelector<HTMLElement>("#panel-skills")!;
    const details = panel.querySelector<HTMLElement>("details.skill-details")!;
    expect(details.querySelector("summary")?.textContent).toBe(
      "Firemaking — 99: Reached · 120: 6 h elapsed"
    );
    expect([...details.querySelectorAll("h4")].map((h) => h.textContent)).toEqual([
      "Level 99 Skillcape",
      "120 projection · base-game methods only",
    ]);
    expect([...details.querySelectorAll("h5")].map((h) => h.textContent)).toEqual([
      "Fastest modeled route",
      "Highest training XP/h",
      "Manual play required — not idle-safe",
    ]);
    expect(details.textContent).not.toContain("With your current supplies");
    expect(details.textContent).toContain("Your current supplies suffice for this route.");
    expect(details.textContent).toContain("Level 99 → 120");
    expect(details.textContent).toContain("Light Yew Logs (manual)");
    expect(details.querySelectorAll("table")).toHaveLength(3);

    const fastestTable = details.querySelectorAll<HTMLElement>("table")[0]!;
    const fastestRow = fastestTable.querySelector<HTMLTableRowElement>("tbody tr")!;
    expect([...fastestRow.querySelectorAll("td")].map((td) => td.textContent)).toEqual([
      "1",
      "Light Yew Logs",
      "Firemaking · Level 99 → 120",
      "280,000",
      "Yew Logs",
      "At 0 h · 5 h work",
      "Fastest modeled XP.",
    ]);

    expect([...panel.querySelectorAll("h3")].map((h) => h.textContent)).toEqual([
      "Max Skillcape roadmap",
      "Per-skill Skillcape breakdowns",
      "Mastery overview",
      "Per-skill mastery breakdowns",
    ]);
    expect(panel.querySelector(".filterable-table")).not.toBeNull();
    expect(panel.textContent).toContain("Cut Normal Tree");
    expect(panel.querySelectorAll("details.skill-details")).toHaveLength(2);
  });

  it("sends a 60 second default search budget and omits it for No limit", () => {
    const root = document.getElementById("root")!;
    const workers = mountWithMockWorker(root);
    const budgetSelect = root.querySelector<HTMLSelectElement>("#search-budget")!;
    expect([...budgetSelect.options].map((option) => [option.value, option.textContent])).toEqual([
      ["60000", "60 seconds"],
      ["30000", "30 seconds"],
      ["15000", "15 seconds"],
      ["", "No limit"],
    ]);
    expect(budgetSelect.value).toBe("60000");
    expect(root.querySelector("label[for='search-budget']")?.firstChild?.textContent)
      .toBe("Search budget per phase");
    expect(document.getElementById(budgetSelect.getAttribute("aria-describedby")!)?.textContent).toBe(
      "Each search phase (GP comparison, pets, Skillcape routes, Max Skillcape) and each press of a skill's button runs up to this much working time. Simulation detail is set separately."
    );

    root.querySelector<HTMLTextAreaElement>("#save-text")!.value = "PINNED_BUDGET_SAVE";
    root.querySelector<HTMLButtonElement>("#run")!.click();
    expect((workers[0]!.posted[0] as RunEstimateRequest).config.searchBudgetMs).toBe(60_000);

    emitMockPlan(workers[0]!, makeMockPlan());
    budgetSelect.value = "";
    root.querySelector<HTMLButtonElement>("#run")!.click();
    expect(workers[1]!.posted[0]).not.toHaveProperty("config.searchBudgetMs");
  });

  it("includes unlock detours by default and lets the next estimate turn them off", () => {
    const root = document.getElementById("root")!;
    const workers = mountWithMockWorker(root);
    const routeDetours = root.querySelector<HTMLInputElement>("#route-detours")!;
    expect(routeDetours.checked).toBe(true);
    expect(root.querySelector("label[for='route-detours']")?.textContent)
      .toBe("Include unlock detours in Skillcape routes");

    root.querySelector<HTMLTextAreaElement>("#save-text")!.value = "PINNED_DETOUR_SAVE";
    const estimate = root.querySelector<HTMLButtonElement>("#run")!;
    estimate.click();
    expect((workers[0]!.posted[0] as RunEstimateRequest).config.routeDetours).toBe(true);

    emitMockPlan(workers[0]!, makeMockPlan());
    routeDetours.click();
    estimate.click();
    expect((workers[1]!.posted[0] as RunEstimateRequest).config.routeDetours).toBe(false);
  });

  /** A completed plan whose Firemaking and Woodcutting rows only carry current-supplies routes. */
  function mountSummaryPlan(root: HTMLElement, save: string, skillMasteryPlans: SkillMasteryPlan[] = []): MockWorkerEntry {
    const entry = startMockRun(root, save, 24, 60_000);
    const ownedMax: SkillcapeAdvice["max"] = {
      owned: true,
      purchaseGp: 23_000_000,
      route: makeCapeRoute({ steps: [], trainingHours: 0, prepHours: 0, elapsedHours: 0 }),
    };
    const supplies = (action: string, skillId: string) =>
      makeCapeRoute({
        steps: [makeCapeStep({ action, skillId, reason: "Use the supplies already in your bank." })],
        trainingHours: 4,
        prepHours: 0,
        elapsedHours: 4,
      });
    emitMockPlan(entry, makeMockPlan({
      skillMasteryPlans,
      skillcapes: {
        max: ownedMax,
        skills: [
          {
            skillId: "melvorD:Firemaking",
            skillName: "Firemaking",
            targets: [{ level: 99, reached: true }, { level: 120, reached: false, currentStock: supplies("Light Yew Logs", "melvorD:Firemaking") }],
          },
          {
            skillId: "melvorD:Woodcutting",
            skillName: "Woodcutting",
            targets: [{ level: 99, reached: false, currentStock: supplies("Chop Yew Logs", "melvorD:Woodcutting") }],
          },
          { skillId: "melvorD:Mining", skillName: "Mining", targets: [], summaryStopped: true },
          {
            skillId: "melvorD:Fishing",
            skillName: "Fishing",
            locked: true,
            targets: [{ level: 99, reached: false, fastest: makeCapeRoute({ blockedBy: "Fishing is locked in this save." }) }],
          },
          { skillId: "melvorD:Cooking", skillName: "Cooking", targets: [], summaryStopped: true, reached: true },
        ],
      },
    }));
    root.querySelector<HTMLButtonElement>("#tab-skills")!.click();
    return entry;
  }

  it("offers Calculate grinding time per skill, sends skillRoutes and shows concluded routes", () => {
    const root = document.getElementById("root")!;
    const entry = mountSummaryPlan(root, "PINNED_DEEP_SEARCH_SAVE");
    const [, , mining, fishing, cooking] = [...root.querySelectorAll<HTMLElement>("details.skill-details")];
    const firemaking = root.querySelector<HTMLElement>("details.skill-details")!;
    expect(firemaking.querySelector("summary")?.textContent).toBe("Firemaking — 99: Reached · 120: 4 h on current supplies");
    expect(firemaking.textContent).toContain("With your current supplies");
    expect(firemaking.textContent).not.toContain("Fastest modeled route");
    expect(mining!.querySelector("summary")?.textContent).toBe("Mining — supplies route not searched");
    expect(mining!.textContent).toContain("Search budget reached before this skill's supplies route was searched.");
    expect(fishing!.querySelector("button")).toBeNull();
    expect(cooking!.querySelector("summary")?.textContent).toBe("Cooking — Reached");
    expect(cooking!.querySelector("button[data-deep-search]")).toBeNull();
    expect(root.querySelectorAll("button[data-deep-search]")).toHaveLength(3);

    const searchButton = firemaking.querySelector<HTMLButtonElement>("button[data-deep-search]")!;
    expect(searchButton.textContent).toBe("Calculate grinding time");
    expect(firemaking.textContent).toContain("Runs up to 60 seconds per press.");
    searchButton.click();
    expect(entry.posted[1]).toEqual({ type: "skillRoutes", id: entry.posted[0]!.id, skillId: "melvorD:Firemaking" });
    expect(root.querySelector("#status")?.textContent).toBe("Searching routes for Firemaking…");
    expect(root.querySelector<HTMLButtonElement>("#run")!.disabled).toBe(true);
    expect(root.querySelector<HTMLButtonElement>("#cancel")!.hidden).toBe(false);
    expect([...root.querySelectorAll<HTMLButtonElement>("button[data-deep-search]")].every((button) => button.disabled)).toBe(true);

    const fastest = makeCapeRoute({
      steps: [makeCapeStep({ action: "Burn Magic Logs", skillId: "melvorD:Firemaking", fromLevel: 99, toLevel: 120, reason: "Fastest modeled XP." })],
      trainingHours: 4,
      prepHours: 0.5,
      elapsedHours: 4.5,
    });
    emitMockSkillRoutes(entry, {
      skillId: "melvorD:Firemaking",
      skillName: "Firemaking",
      deepSearch: "complete",
      targets: [{ level: 99, reached: true }, { level: 120, reached: false, currentStock: makeCapeRoute(), fastest }],
    }, "complete", 3);
    expect(root.querySelector("#status")?.textContent).toBe("Firemaking routes ready.");
    expect(root.querySelector<HTMLButtonElement>("#run")!.disabled).toBe(false);
    const concluded = root.querySelector<HTMLElement>("details.skill-details")!;
    expect(concluded.querySelector("summary")?.textContent).toBe("Firemaking — 99: Reached · 120: 4.5 h elapsed");
    expect([...concluded.querySelectorAll("h5")].map((h) => h.textContent)).toEqual(["With your current supplies", "Fastest modeled route"]);
    expect(concluded.querySelector("button")).toBeNull();
    expect(root.querySelectorAll("button[data-deep-search]")).toHaveLength(2);
  });

  it("shows Keep searching when a slice ends and sends resumeSkillRoutes", () => {
    const root = document.getElementById("root")!;
    const entry = mountSummaryPlan(root, "PINNED_DEEP_PAUSE_SAVE");
    root.querySelector<HTMLElement>("details.skill-details button[data-deep-search]")!.click();
    emitMockSkillRoutes(entry, {
      skillId: "melvorD:Firemaking",
      skillName: "Firemaking",
      deepSearch: "paused",
      targets: [{ level: 99, reached: true }, { level: 120, reached: false }],
    }, "paused", 1);
    expect(root.querySelector("#status")?.textContent).toBe("Firemaking search paused at the time limit. Keep searching to continue.");
    const paused = root.querySelector<HTMLElement>("details.skill-details")!;
    expect(paused.querySelector("summary")?.textContent).toBe("Firemaking — 99: Reached · 120: Supplies route not searched");
    expect(paused.textContent).toContain("Search paused at the time limit.");
    expect(paused.querySelector("button[data-deep-search]")).toBeNull();
    expect(root.querySelectorAll("button[data-deep-resume]")).toHaveLength(1);

    root.querySelector<HTMLButtonElement>("button[data-deep-resume]")!.click();
    expect(entry.posted[2]).toEqual({ type: "resumeSkillRoutes", id: entry.posted[0]!.id });
    expect(root.querySelector("#status")?.textContent).toBe("Searching routes for Firemaking…");
    // Cancel during a search pauses it in the worker instead of terminating the worker.
    root.querySelector<HTMLButtonElement>("#cancel")!.click();
    expect(entry.posted[3]).toEqual({ type: "pauseSkillRoutes", id: entry.posted[0]!.id });
    expect(entry.terminated).toBe(false);
    expect(root.querySelector("#cancel")!.closest("details")).toBeNull();

    emitMockSkillRoutes(entry, {
      skillId: "melvorD:Firemaking",
      skillName: "Firemaking",
      deepSearch: "paused",
      targets: [{ level: 99, reached: true }, { level: 120, reached: false }],
    }, "paused", 2, "cancel");
    expect(root.querySelector("#status")?.textContent).toBe("Firemaking search paused. Keep searching to continue.");
    const cancelled = root.querySelector<HTMLElement>("details.skill-details")!;
    expect(cancelled.textContent).toContain("Search paused.");
    expect(cancelled.textContent).not.toContain("at the time limit");
    expect(root.querySelectorAll("button[data-deep-resume]")).toHaveLength(1);
    expect(root.querySelector<HTMLButtonElement>("#cancel")!.hidden).toBe(true);

    // A new Estimate discards the paused search: its plan offers fresh searches only.
    root.querySelector<HTMLButtonElement>("#run")!.click();
    expect(entry.terminated).toBe(true);
    expect(root.querySelector("button[data-deep-resume]")).toBeNull();
  });

  it("offers only the latest paused skill's continuation", () => {
    const root = document.getElementById("root")!;
    const entry = mountSummaryPlan(root, "PINNED_REPLACE_PAUSED_SEARCH");
    const paused = (skillId: string, skillName: string): void => {
      emitMockSkillRoutes(entry, {
        skillId, skillName, deepSearch: "paused", targets: [{ level: 99, reached: false }],
      }, "paused", 1);
    };
    root.querySelector<HTMLButtonElement>("button[data-deep-search]")!.click();
    paused("melvorD:Firemaking", "Firemaking");
    root.querySelector<HTMLButtonElement>("button[data-deep-search]")!.click();
    expect(entry.posted.at(-1)).toMatchObject({ type: "skillRoutes", skillId: "melvorD:Woodcutting" });
    paused("melvorD:Woodcutting", "Woodcutting");

    const [firemaking, woodcutting] = root.querySelectorAll("details.skill-details");
    expect(firemaking!.textContent).toContain("With your current supplies");
    expect(firemaking!.querySelector("button[data-deep-search]")).not.toBeNull();
    expect(woodcutting!.querySelector("button[data-deep-resume]")).not.toBeNull();
    expect(root.querySelectorAll("button[data-deep-resume]")).toHaveLength(1);
  });

  it.each(["skills", "pets"])("restores distinct skill disclosures and scroll after a search result on the %s tab", (tab) => {
    const root = document.getElementById("root")!;
    const entry = mountSummaryPlan(root, "PINNED_DEEP_SCROLL_SAVE", [
      makeMockMasteryPlan(),
      makeMockMasteryPlan({ skillId: "melvorD:Firemaking", skillName: "Firemaking" }),
    ]);
    const firemakingCape = 'details[data-skill-disclosure="skillcape:melvorD:Firemaking"]';
    const woodcuttingCape = 'details[data-skill-disclosure="skillcape:melvorD:Woodcutting"]';
    const firemakingMastery = 'details[data-skill-disclosure="mastery:melvorD:Firemaking"]';
    const woodcuttingMastery = 'details[data-skill-disclosure="mastery:melvorD:Woodcutting"]';
    root.querySelector<HTMLDetailsElement>(woodcuttingCape)!.open = true;
    root.querySelector<HTMLDetailsElement>(firemakingMastery)!.open = true;

    root.querySelector<HTMLElement>(`${firemakingCape} button[data-deep-search]`)!.click();
    if (tab !== "skills") root.querySelector<HTMLButtonElement>(`#tab-${tab}`)!.click();
    using scrollTo = vi.spyOn(window, "scrollTo");
    using scrollY = vi.spyOn(window, "scrollY", "get").mockReturnValue(640);
    emitMockSkillRoutes(entry, {
      skillId: "melvorD:Firemaking",
      skillName: "Firemaking",
      deepSearch: "complete",
      targets: [{ level: 99, reached: true }, { level: 120, reached: false }],
    }, "complete", 1);
    expect(scrollTo).toHaveBeenLastCalledWith({ top: 640 });
    expect(root.querySelector(`[role="tabpanel"]`)?.id).toBe(`panel-${tab}`);
    if (tab !== "skills") root.querySelector<HTMLButtonElement>("#tab-skills")!.click();
    expect(root.querySelector<HTMLDetailsElement>(woodcuttingCape)!.open).toBe(true);
    expect(root.querySelector<HTMLDetailsElement>(firemakingMastery)!.open).toBe(true);
    expect(root.querySelector<HTMLDetailsElement>(firemakingCape)!.open).toBe(false);
    expect(root.querySelector<HTMLDetailsElement>(woodcuttingMastery)!.open).toBe(false);
  });

  it.each([true, false])("qualifies budget-cut GP and pet results (active GP pick: %s)", (hasActivePick) => {
    const root = document.getElementById("root")!;
    const entry = startMockRun(root, "PINNED_CUT_SEARCH_SAVE", 24, 15_000);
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
      searchTimings: {
        ...SEARCH_TIMINGS_COMPLETE,
        gp: { ms: 15_000, stopped: true },
        pets: { ms: 15_000, stopped: true },
      },
    }));
    expect(root.querySelector("#status")?.textContent).toBe("Plan ready; search budget reached for GP comparison, pet farms.");

    root.querySelector<HTMLButtonElement>("#tab-items")!.click();
    const items = root.querySelector<HTMLElement>("#panel-items")!;
    expect(items.textContent).toContain("Best GP method found so far");
    expect(items.textContent).toContain("Best passive GP method found so far");
    expect(items.textContent).toContain("Searched 3 of 40 methods before the budget ran out; rates are the best found so far.");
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
