import { describe, expect, it, vi } from "vitest";
import { createCurrentMethodsJob, finishSupplySearch, indexCurrentMethods, type CurrentMethods } from "./current-methods.ts";
import { createSupplyFrontierStats, type CurrentMethod, type CurrentSupplyOptions } from "./current-method-model.ts";
import { DEFAULT_ESTIMATOR_CONFIG, type CompletionSnapshot } from "./types.ts";

function snapshot(): CompletionSnapshot {
  return {
    gamemodeId: "melvorD:Standard", skills: { "melvorD:Test": { id: "melvorD:Test", unlocked: true, level: 5 } },
    items: {
      "melvorD:A": { id: "melvorD:A", bankQty: 0, sellsForGp: 3, sources: [
        { kind: "shop", sourceId: "melvorD:Shop", sourceName: "Shop", probability: 1, quantity: 2, gpCost: 10, requiresSkillId: "melvorD:Test", requiresLevel: 5 },
        { kind: "chest", sourceId: "melvorD:Chest", sourceName: "Chest", probability: 0.5, quantity: 2 },
      ] },
      "melvorD:B": { id: "melvorD:B", bankQty: 0, sellsForGp: 4, sources: [
        { kind: "chest", sourceId: "melvorD:Chest", sourceName: "Chest", probability: 1, quantity: 1, requiresDungeonId: "melvorD:Dungeon" },
      ] },
    },
    shopCatalog: [], dungeons: {}, townshipTasksCompleted: 0, townshipBuildingCount: 0, slayerCoins: 0,
  } as unknown as CompletionSnapshot;
}

function refresh(s: CompletionSnapshot, previous = indexCurrentMethods(s, [], { includeTransformations: false }), immutableCatalog = true) {
  const job = createCurrentMethodsJob(s, DEFAULT_ESTIMATOR_CONFIG, {
    previous, skills: new Set(), combat: false, ...(immutableCatalog ? { immutableCatalog: true as const } : {}),
  });
  job.stepBatch(Infinity);
  return job.methods;
}

describe("ordered stock joins", () => {
 const method = (id: string, overrides: Partial<CurrentMethod>): CurrentMethod => ({
   id, name: id, setup: [], leadSkillIds: [], hours: 1, lane: "active",
   xp: {}, inputs: {}, outputs: {}, gp: 0, gpCost: 0, idleSafe: true, ...overrides,
 });

 it("breaks scaled ties after the prefix masks safety and startup cost, but still honors XP goals and shop bills", () => {
    const sources = [
      method("prefix", { outputs: { A: 1 }, idleSafe: false, gpCost: 10, gp: 10, xp: { Smithing: 2 } }),
      method("z", { outputs: { B: 1 }, idleSafe: false, xp: { Smithing: 4 } }),
      method("a", { outputs: { B: 1 }, gpCost: 2, gp: 2, xp: { Smithing: 3 } }),
      method("shop", { outputs: { B: 1 }, sourceKind: "shop", hours: 0, gpCost: 7 }),
    ];
    const root = method("root", { inputs: { A: 1.25, B: 2.5 }, xp: { Smithing: 1 } });
    const methods = indexCurrentMethods(snapshot(), sources, { includeTransformations: false });
    const run = (options: CurrentSupplyOptions) => finishSupplySearch(methods.solve(root, { manual: true, ...options }));
    const plans = run({ economy: true });
    expect(plans).toEqual(run({ economy: true, frontierStats: createSupplyFrontierStats() }));
    expect(plans.map((p) => p.steps.map((s) => [s.method.id, s.batches]))).toEqual([
      [["prefix", 1.25], ["a", 2.5], ["root", 1]],
      [["prefix", 1.25], ["shop", 2.5], ["root", 1]],
    ]);
    expect(plans.map((p) => [p.xp.Smithing, p.startingGp, p.idleSafe])).toEqual([[11, 10, false], [3.5, 17.5, false]]);
    const goal = run({ goals: new Set(["Smithing"]) });
    expect(goal.map((p) => [p.steps[1]!.method.id, p.xp.Smithing])).toEqual([["z", 13.5], ["shop", 3.5]]);
    expect(run({ economy: true, goals: new Set(["Smithing"]) })).toEqual(
      run({ economy: true, goals: new Set(["Smithing"]), frontierStats: createSupplyFrontierStats() }),
    );
  });

  it.each(["first", "last"])("keeps complete loot and reserved flux when the losing supplier comes %s", (position) => {
    const s = snapshot();
    const gems = Array.from({ length: 32 }, (_, i) => `Gem${i}`);
    const loot = (quantity: number) => Object.fromEntries(gems.map((id) => [id, quantity] as const));
    const prices: Record<string, number> = { ...loot(8), Scrap: 2, Flux: 100 };
    s.items = Object.fromEntries(Object.entries(prices).map(([id, sellsForGp]) => [
      id, { ...s.items["melvorD:A"]!, id, sellsForGp, sources: [] },
    ]));

    const prefix = method("prefix", {
      outputs: { A: 1, ...loot(0.5) }, idleSafe: false, gpCost: 10, gp: 10,
    });
    // Scrap and a quarter of Gem0 sell for the same amount. Only after the
    // prefix masks safety and startup cost does the method ID break the tie.
    const loser = method("z", { outputs: { B: 1, Flux: 1, ...loot(0.25), Scrap: 1 }, idleSafe: false });
    const choices = Array.from({ length: 40 }, (_, i) => method(`a${String(i).padStart(2, "0")}`, {
      hours: 1 + i / 16, outputs: { B: 1, Flux: 1, ...loot(0.25), Gem0: 0.5 + i / 16 },
      gpCost: 2, gp: 2,
    }));
    const suppliers = position === "first" ? [loser, ...choices] : [...choices, loser];
    const alloy = method("alloy", { inputs: { A: 1.25, B: 1.5 }, outputs: { Alloy: 1 } });
    const root = method("finish", { inputs: { Alloy: 1, Flux: 1.5 }, outputs: { Product: 1 } });
    const run = (options: CurrentSupplyOptions) => finishSupplySearch(
      indexCurrentMethods(s, [prefix, ...suppliers, alloy], { includeTransformations: false })
        .solve(root, { manual: true, economy: true, ...options }),
    );
    const plans = run({});
    expect(plans).toEqual(run({ frontierStats: createSupplyFrontierStats() }));
    expect(plans.map(({ steps, startingGp, stock }) => ({
      steps: steps.map(({ method, batches }) => [method.id, batches]), startingGp, stock,
    }))).toEqual(choices.map((choice) => {
      const i = Number(choice.id.slice(1));
      return {
        steps: [["prefix", 1.25], [choice.id, 1.5], ["alloy", 1], ["finish", 1]],
        startingGp: 10, stock: { ...loot(1), Gem0: 1.375 + i * 0.09375, Product: 1 },
      };
    }));
  });

  it.each(["first", "last"])("keeps the faster supplier %s at a secondary reserve rounding boundary", (position) => {
    const source = (id: string, hours: number, quantity: number) =>
      method(id, { hours, outputs: { A: 1, B: 1, C: quantity } });
    const alternatives = Array.from({ length: 34 }, (_, i) => source(`option:${i}`, i + 1, (i + 1) / 64));
    // Subtracting 1 from 1 + 1e-9 rounds above epsilon, but adding epsilon to
    // the faster supplier's stock still covers the slower supplier's reserve.
    const fast = source("fast", 35, 1);
    const slow = source("slow", 36, 1 + 1e-9);
    const sources = [...alternatives, ...(position === "first" ? [fast, slow] : [slow, fast])];
    const methods = indexCurrentMethods(snapshot(), sources, { includeTransformations: false });
    const root = method("root", { inputs: { A: 1 } });
    const plans = finishSupplySearch(methods.solve(root, { economy: true, reserve: new Set(["B", "C"]) }));
    expect(plans.map((plan) => plan.steps[0]!.method.id)).toEqual([...alternatives.map((m) => m.id), "fast"]);
  });

  it("matches the ordinary merge with overlapping loot, fractional quantities and numeric item IDs", () => {
    const s = snapshot();
    s.items = {
      ...s.items,
      A: { ...s.items["melvorD:A"]!, id: "A", sellsForGp: 5, sources: [] },
      B: { ...s.items["melvorD:A"]!, id: "B", sellsForGp: 7, sources: [] },
      C: { ...s.items["melvorD:A"]!, id: "C", sellsForGp: 11, sources: [] },
      "2": { ...s.items["melvorD:A"]!, id: "2", sellsForGp: 13, sources: [] },
    };
    for (const numeric of [false, true]) {
      const extra: Record<string, number> = numeric ? { "2": 0.5 } : { D: 0.5 };
      const sources = [
        method("first", { outputs: { A: 1, C: 1.25, ...extra } }),
        method("second-fast", { outputs: { B: 1, C: 0.125, ...extra } }),
        method("second-rich", { hours: 2, outputs: { B: 1, C: 4.75, ...extra } }),
      ];
      const root = method("root", { inputs: { A: 1, B: 1.5 }, outputs: { product: 1 } });
      const run = (instrumented: boolean) => finishSupplySearch(
        indexCurrentMethods(s, sources, { includeTransformations: false }).solve(root, {
          economy: true, manual: true, ...(instrumented ? { frontierStats: createSupplyFrontierStats() } : {}),
        }),
      );
      const ordinary = run(true);
      expect(ordinary.length).toBeGreaterThan(1);
      expect(run(false)).toEqual(ordinary);
    }
  });
});

describe("economy supply frontiers", () => {
  it("reuses stock-free shared inputs without crossing stock, reserve, manual or cycle contexts", () => {
    const make = (id: string, overrides: Partial<CurrentMethod> = {}): CurrentMethod => ({
      id, name: id, setup: [], leadSkillIds: [], hours: 1, lane: "active",
      xp: {}, inputs: {}, outputs: {}, gp: 0, gpCost: 0, idleSafe: true, ...overrides,
    });
    const sources = [
      make("shop", { hours: 0, sourceKind: "shop", gpCost: 8, outputs: { Ore: 2 } }),
      make("ore-manual", { idleSafe: false, outputs: { Ore: 1, Gem: 2 } }),
      make("bar", { inputs: { Ore: 1 }, outputs: { Bar: 1, Gem: 1 } }),
      make("recycle", { inputs: { Bar: 2 }, outputs: { Ore: 1 } }),
      make("other", { outputs: { Other: 1 } }),
    ];
    const first = make("first", { inputs: { Bar: 1, Other: 1 }, outputs: { First: 1 } });
    const second = make("second", { inputs: { Bar: 1 }, outputs: { Second: 1 }, gpCost: 3 });
    const indexed = [...sources, first, second];
    const create = () => indexCurrentMethods(snapshot(), indexed, { includeTransformations: false });
    const warm = create();
    const execute = (methods: CurrentMethods, root: CurrentMethod, options: CurrentSupplyOptions) => {
      const search = methods.solve(root, options);
      let yields = 0;
      for (;;) {
        const next = search.next();
        if (next.done) return { plans: next.value, yields };
        yields++;
      }
    };
    const economy = { economy: true, manual: true };
    execute(warm, first, economy);
    const reused = execute(warm, second, economy);
    const fresh = execute(create(), second, economy);
    expect(reused.plans).toEqual(fresh.plans);
    expect(reused.yields).toBeLessThan(fresh.yields);
    expect(reused.plans.some((plan) => plan.steps.some((step) => step.method.id === "shop"))).toBe(true);
    expect(reused.plans.some((plan) => !plan.idleSafe)).toBe(true);

    const variants: CurrentSupplyOptions[] = [
      { economy: true, manual: false },
      { economy: true, manual: true, reserve: new Set(["Gem"]) },
      { economy: true, manual: true, stock: { Ore: 0.3, Gem: 4 } },
      { economy: true, manual: true, stock: { Ore: 1.5 }, discrete: true },
      { economy: true, manual: true, batches: 0.123456789012345 },
      { economy: true, manual: true, goals: new Set(["melvorD:Test"]) },
    ];
    for (const options of variants) {
      expect(execute(warm, second, options).plans).toEqual(execute(create(), second, options).plans);
    }
    // The warm direct Bar result cannot be reused while Bar is an active
    // ancestor of the Ore -> Bar -> Ore cycle.
    const cycle = make("cycle-root", { inputs: { Ore: 2 }, outputs: { Product: 1 } });
    expect(execute(warm, cycle, economy).plans).toEqual(execute(create(), cycle, economy).plans);
  });

  it("retains a shared direct frontier through unrelated unit-cache churn", () => {
    const make = (id: string, inputs: Record<string, number>, outputs: Record<string, number>): CurrentMethod => ({
      id, name: id, setup: [], leadSkillIds: [], hours: 1, lane: "active",
      xp: {}, inputs, outputs, gp: 0, gpCost: 0, idleSafe: true,
    });
    const first = make("first", { Bar: 1, Other: 1 }, { First: 1 });
    const second = make("second", { Bar: 1 }, { Second: 1 });
    const extras = Object.fromEntries(Array.from({ length: 1_200 }, (_, i) => [`extra${i}`, 1]));
    const noise = Array.from({ length: 30 }, (_, i) => make(`noise${i}`, {}, { [`Input${i}`]: 1, ...extras }));
    const sources = [
      make("ore", {}, { Ore: 1 }), make("bar", { Ore: 1 }, { Bar: 1 }),
      make("other", {}, { Other: 1 }), first, second, ...noise,
    ];
    const create = () => indexCurrentMethods(snapshot(), sources, { includeTransformations: false });
    const run = (methods: CurrentMethods, root: CurrentMethod) => {
      const search = methods.solve(root, { economy: true, manual: true });
      let yields = 0;
      for (;;) {
        const step = search.next();
        if (step.done) return { plans: step.value, yields };
        yields++;
      }
    };
    const warm = create();
    run(warm, first);
    for (let i = 0; i < noise.length; i++) {
      run(warm, make(`churn${i}`, { [`Input${i}`]: 1 }, { Product: 1 }));
    }
    const reused = run(warm, second);
    const cold = run(create(), second);
    expect(reused.plans).toEqual(cold.plans);
    expect(reused.yields).toBeLessThan(cold.yields);
  });

  it("does not cache an interrupted shared supply frontier", () => {
    const make = (id: string, inputs: Record<string, number>, outputs: Record<string, number>): CurrentMethod => ({
      id, name: id, setup: [], leadSkillIds: [], hours: 1, lane: "active",
      xp: {}, inputs, outputs, gp: 0, gpCost: 0, idleSafe: true,
    });
    const sources = [
      make("raw-a", {}, { Raw: 1 }),
      make("raw-b", {}, { Raw: 1, Spare: 1 }),
      make("bar", { Raw: 1 }, { Bar: 1 }),
      make("first", { Bar: 1 }, { First: 1 }),
      make("second", { Bar: 1 }, { Second: 1 }),
    ];
    const create = () => indexCurrentMethods(snapshot(), sources, { includeTransformations: false });
    const warm = create();
    const interrupted = warm.solve(sources[3]!, { economy: true, manual: true });
    expect(interrupted.next().done).toBe(false);
    expect(interrupted.next().done).toBe(false);
    const concurrent = warm.solve(sources[4]!, { economy: true, manual: true });
    expect(concurrent.next().done).toBe(false);
    expect(concurrent.next().done).toBe(false);
    const expected = finishSupplySearch(create().solve(sources[4]!, { economy: true, manual: true }));
    expect(finishSupplySearch(warm.solve(sources[4]!, { economy: true, manual: true }))).toEqual(expected);
    expect(finishSupplySearch(interrupted)).toEqual(
      finishSupplySearch(create().solve(sources[3]!, { economy: true, manual: true })),
    );
    expect(finishSupplySearch(concurrent)).toEqual(expected);
  });

  it("reuses an ingredient basket without sharing the products, quantities or manual funding rules", () => {
    const make = (id: string, overrides: Partial<CurrentMethod>): CurrentMethod => ({
      id, name: id, setup: [], leadSkillIds: [], hours: 1, lane: "active",
      xp: {}, inputs: {}, outputs: {}, gp: 0, gpCost: 0, idleSafe: true, ...overrides,
    });
    const safe = make("safe", { hours: 2, outputs: { Bar: 1 } });
    const manual = make("manual", { idleSafe: false, outputs: { Bar: 2 } });
    const methods = indexCurrentMethods(snapshot(), [safe, manual], { includeTransformations: false });
    const build = (name: string, bars: number, allowManual: boolean) => {
      const root = make(name, { inputs: { Bar: bars }, outputs: { [name]: 1 }, xp: { Smithing: bars * 5 }, gpCost: bars });
      return finishSupplySearch(methods.solve(root, { economy: true, manual: allowManual }));
    };
    const dagger = build("Dagger", 1, true);
    const shield = build("Shield", 1, true);
    expect(shield.map(p => p.steps.map(s => s.method.id))).toEqual([["safe", "Shield"], ["manual", "Shield"]]);
    expect(dagger[0]).toMatchObject({ stock: { Dagger: 1 }, xp: { Smithing: 5 }, batchHours: 3 });
    expect(shield[0]!.stock).toEqual({ Shield: 1 });
    expect(build("Sword", 1, false).map(p => p.steps[0]!.method.id)).toEqual(["safe"]);
    expect(build("Plate", 3, false)[0]).toMatchObject({ batchHours: 7, startingGp: 3, xp: { Smithing: 15 } });
  });

  it("preserves interleaved shop bills, reserved stock, and hull survivors on a wide frontier", () => {
    const s = snapshot();
    const method = (id: string, overrides: Partial<CurrentMethod> = {}): CurrentMethod => ({
      id, name: id, setup: [], leadSkillIds: [], hours: 1, lane: "active",
      xp: {}, inputs: {}, outputs: {}, gp: 0, gpCost: 0, idleSafe: true, ...overrides,
    });
    const shops = [0, 1].map((i) => method(`shop:${i}`, {
      hours: 0, sourceKind: "shop", outputs: { [`C${i}`]: 1 }, gpCost: 1,
    }));
    // Both bills span multiple time blocks; insertion order differs from time order.
    const order = Array.from({ length: 200 }, (_, i) => (i * 73) % 200);
    const sources = order.map((i) => method(`source:${i}`, {
      hours: i + 1, inputs: { [`C${i % 2}`]: 1 }, outputs: { A: 1, B: i },
      gp: i === 24 ? 10 : 0,
    }));
    sources.push(...[0, 1, 4].map((gp, i) => method(`hull:${i}`, {
      hours: 210 + i, inputs: { C0: 1 }, outputs: { A: 1, B: 300 }, gp,
    })));
    const root = method("root", { inputs: { A: 1 } });
    const methods = indexCurrentMethods(s, [...shops, ...sources], { includeTransformations: false });
    const stats = createSupplyFrontierStats();
    const result = finishSupplySearch(methods.solve(root, { economy: true, reserve: new Set(["B"]), frontierStats: stats }));
    expect(stats.sizeMax).toBeGreaterThan(32);
    const ranked = finishSupplySearch(indexCurrentMethods(s, [...shops, ...sources], { includeTransformations: false })
      .solve(root, { economy: true, reserve: new Set(["B"]) }));
    expect(ranked).toEqual(result);
    const actual = result.map((path) => [
      ...path.steps.map((step) => step.method.id), path.stock.B ?? 0, path.batchHours, path.gp, path.startingGp,
    ]);
    const expected = order.map((i) => [
      `shop:${i % 2}`, `source:${i}`, "root", i, i + 2, i === 24 ? 10 : 0, 1,
    ]);
    expected.push(["shop:0", "hull:0", "root", 300, 211, 0, 1]);
    expected.push(["shop:0", "hull:2", "root", 300, 213, 4, 1]);
    expect(actual).toEqual(expected);
  });
});

describe("current method refresh", () => {
  it("reuses ordered transformations for mastery changes but isolates sale state", () => {
    const s = snapshot();
    const first = refresh(s);
    const next = refresh({ ...s, skills: { ...s.skills, "melvorD:Test": { ...s.skills["melvorD:Test"]!, masteryPoolXp: 123 } } }, first);
    expect(next.producing("melvorD:A")).toEqual(indexCurrentMethods(s, []).producing("melvorD:A"));
    expect(next.producing("melvorD:A").map((method) => method.id)).toEqual(["shop:melvorD:Shop", "chest:melvorD:Chest"]);
    expect(next.producing("melvorD:A")[0]).toBe(first.producing("melvorD:A")[0]);
    expect(next.saleValue({ "melvorD:Chest": 1 })).toBe(3);
    const pricesChanged = { ...s, items: { ...s.items, "melvorD:A": { ...s.items["melvorD:A"]!, sellsForGp: 7 } } };
    expect(refresh(pricesChanged, next).saleValue({ "melvorD:Chest": 1 })).toBe(7);
    expect(next.saleValue({ "melvorD:Chest": 1 })).toBe(3);
  });

  it("rebuilds when gates, catalog identity, or the opt-in change", () => {
    const s = snapshot();
    const first = refresh(s);
    const compare = (changed: CompletionSnapshot, optIn = true) => {
      const result = refresh(changed, first, optIn);
      const fresh = indexCurrentMethods(changed, []);
      for (const id of ["melvorD:A", "melvorD:B"]) expect(result.producing(id)).toEqual(fresh.producing(id));
      return result;
    };
    const locked = { ...s, skills: { ...s.skills, "melvorD:Test": { ...s.skills["melvorD:Test"]!, level: 4 } } };
    expect(compare(locked).producing("melvorD:A").map((method) => method.id)).toEqual(["chest:melvorD:Chest"]);
    const dungeon = { ...s, dungeons: { "melvorD:Dungeon": { completions: 1 } } } as unknown as CompletionSnapshot;
    expect(compare(dungeon).producing("melvorD:B")).toHaveLength(1);
    const gatedSource = { ...s.items["melvorD:A"]!.sources[0]!, requiresTownshipTasks: 2 };
    const gated = { ...s, items: { ...s.items, "melvorD:A": { ...s.items["melvorD:A"]!, sources: [gatedSource] } } };
    const gatedFirst = refresh(gated);
    expect(gatedFirst.producing("melvorD:A")).toEqual([]);
    const completed = { ...gated, townshipTasksCompleted: 2 };
    expect(refresh(completed, gatedFirst).producing("melvorD:A")).toEqual(indexCurrentMethods(completed, []).producing("melvorD:A"));
    expect(refresh(completed, gatedFirst).producing("melvorD:A")).toHaveLength(1);
    const nextItems = { ...s.items, "melvorD:A": { ...s.items["melvorD:A"]!, sources: [] } };
    expect(compare({ ...s, items: nextItems }).producing("melvorD:A")).toEqual([]);
    expect(compare(s, false).producing("melvorD:A")[0]).not.toBe(first.producing("melvorD:A")[0]);
    s.items["melvorD:A"]!.sources[0]!.gpCost = 20;
    expect(compare(s, false).producing("melvorD:A")[0]?.gpCost).toBe(20);
  });

  it("omits combat methods only when explicitly requested", () => {
    const s = snapshot();
    const combat = { id: "combat:test", name: "Combat", setup: [], leadSkillIds: [], hours: 1,
      lane: "active" as const, xp: {}, inputs: {}, outputs: {}, gp: 0, gpCost: 0, idleSafe: true };
    const previous = indexCurrentMethods(s, [combat], { includeTransformations: false });
    const run = (mode: false | "omit") => {
      const job = createCurrentMethodsJob(s, DEFAULT_ESTIMATOR_CONFIG, { previous, skills: new Set(), combat: mode });
      job.stepBatch(Infinity);
      return job.methods.candidates;
    };
    expect(run(false)).toEqual([combat]);
    expect(run("omit")).toEqual([]);
  });

  it("takes one source per zero-budget batch without reading the clock", () => {
    const s = snapshot();
    const previous = indexCurrentMethods(s, [], { includeTransformations: false });
    const job = createCurrentMethodsJob(s, DEFAULT_ESTIMATOR_CONFIG, { previous, skills: new Set(), combat: false });
    const now = vi.spyOn(performance, "now");
    try {
      expect(job.stepBatch(0)).toBe(false);
      expect(job.methods.producing("melvorD:A").map((method) => method.id)).toEqual(["shop:melvorD:Shop"]);
      expect(now).not.toHaveBeenCalled();
      expect(job.stepBatch(0)).toBe(false);
      expect(job.methods.producing("melvorD:A")).toHaveLength(2);
      expect(job.stepBatch(0)).toBe(true);
    } finally {
      now.mockRestore();
    }
  });
});
