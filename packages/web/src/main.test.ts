// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { CompletionEstimatePlan } from "@melvor-idle-mods/estimator-core";
import type { BankSlotRecommendation } from "./advice/bank-slot.ts";
import type { RunEstimateRequest, WorkerResponse } from "./worker/protocol.ts";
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
      posted: RunEstimateRequest[];
    }> = [];

    const root = document.getElementById("root")!;
    mountApp(root, {
      catalogUrl: "./assets/catalog-test.json",
      createWorker: () => {
        const entry = {
          terminated: false,
          posted: [] as RunEstimateRequest[],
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
        posted: RunEstimateRequest[];
      }> = [];
      const root = document.getElementById("root")!;
      mountApp(root, {
        catalogUrl: "./assets/catalog-test.json",
        createWorker: () => {
          const entry = {
            posted: [] as RunEstimateRequest[],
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

  it("persists keyboard tab selection across baseline and complete renders", () => {
    const workers: Array<{
      worker: WorkerLike;
      emit: (msg: WorkerResponse) => void;
      posted: RunEstimateRequest[];
    }> = [];
    const root = document.getElementById("root")!;
    mountApp(root, {
      catalogUrl: "./assets/catalog-test.json",
      createWorker: () => {
        const entry = {
          posted: [] as RunEstimateRequest[],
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
});
