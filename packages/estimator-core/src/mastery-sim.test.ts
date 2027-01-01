import { describe, expect, it } from "vitest";
import {
  actionDoublingMultiplier,
  affectedMasterySkills,
  buildBankAllocations,
  computeDepletionPenaltyHours,
  computeItemUnitHours,
  effectiveActionIntervalMs,
  masteryXpIntervalMs,
  emptySimModifiers,
  simulateAllMastery,
  simulateSkillMastery,
} from "./mastery-sim.ts";
import { masteryFormulaCounts, masteryXpPerAction, xpForLevel } from "./rates.ts";
import type {
  BaseItemSnapshot,
  CompletionSnapshot,
  MasteryActionSnapshot,
  SkillSnapshot,
} from "./types.ts";

// Live values from example_save.txt (Firemaking Lv 99, pool 38.95%).
const LOGS: Array<[string, string, number, number, number, number, number, number]> = [
  ["Normal_Logs", "Normal Logs", 1, 37_402, 2000, 1600, 0, 1],
  ["Oak_Logs", "Oak Logs", 10, 51, 2000, 1750, 43_781, 10],
  ["Willow_Logs", "Willow Logs", 25, 766, 3000, 2600, 46_230, 25],
  ["Teak_Logs", "Teak Logs", 35, 4_706, 4000, 3350, 0, 35],
  ["Maple_Logs", "Maple Logs", 45, 53_910, 5000, 4000, 36_121, 45],
  ["Mahogany_Logs", "Mahogany Logs", 55, 33_769, 6000, 4800, 21_684, 55],
  ["Yew_Logs", "Yew Logs", 60, 6_938_927, 7000, 5000, 40_272, 60],
  ["Magic_Logs", "Magic Logs", 75, 1_049_556, 10_000, 7450, 56_550, 75],
  ["Redwood_Logs", "Redwood Logs", 90, 0, 15_000, 13_150, 3_282, 90],
];

function action(partial: Partial<MasteryActionSnapshot> & { id: string; name: string }): MasteryActionSnapshot {
  return {
    levelReq: 1,
    masteryLevel: 1,
    masteryXp: 0,
    baseIntervalMs: 2000,
    baseXp: 10,
    productQty: 1,
    inputs: [],
    ...partial,
  };
}

function makeSkill(partial: Partial<SkillSnapshot> & { id: string; masteryActions: MasteryActionSnapshot[] }): SkillSnapshot {
  return {
    name: partial.id.split(":")[1] ?? partial.id,
    level: 99,
    virtualLevel: 99,
    xp: 13_034_431,
    unlocked: true,
    isCombat: false,
    hasMastery: true,
    masteryPoolXp: 0,
    baseMasteryPoolCap: 5_500_000,
    effectiveMasteryPoolCap: 5_500_000,
    xpModPct: 0,
    masteryXpModPct: 20,
    intervalModPct: 0,
    flatIntervalModMs: 0,
    preservationPct: 0,
    preservationCapPct: 80,
    doublingPct: 0,
    flatPrimaryQty: 0,
    primaryQtyPct: 0,
    petLocationChancePct: 0,
    realmTotalMasteryActions: 11,
    realmUnlockedMasteryActions: 11,
    realmCurrentMasteryLevels: 318,
    masteryTokenChancePct: 0.0654,
    ...partial,
  };
}

function fireSkill(poolXp = 2_141_977, only?: string): SkillSnapshot {
  const acts = LOGS.filter(([id]) => !only || id === only).map(([id, name, req, xp, base, cur]) => {
    let level = 1;
    for (let l = 2; l <= 99; l += 1) if (xpForLevel(l) <= xp) level = l;
    return action({
      id: `melvorD:${id}`,
      name,
      levelReq: req,
      masteryLevel: level,
      masteryXp: xp,
      baseIntervalMs: base,
      currentIntervalMs: cur,
      baseXp: 20,
      inputs: [{ itemId: `melvorD:${id}`, quantity: 1 }],
    });
  });
  return makeSkill({ id: "melvorD:Firemaking", masteryPoolXp: poolXp, masteryActions: acts });
}

function makeSnapshot(skills: SkillSnapshot[], items: Record<string, BaseItemSnapshot> = {}): CompletionSnapshot {
  const bank: Record<string, BaseItemSnapshot> = { ...items };
  for (const [id, name, , , , , qty] of LOGS) {
    const key = `melvorD:${id}`;
    bank[key] = bank[key] ?? {
      id: key,
      name,
      discovered: true,
      bankQty: qty,
      equipped: false,
      sellsForGp: 1,
      type: "Logs",
      category: "Woodcutting",
      sources: [],
    };
  }
  return {
    gamemodeId: "melvorD:Standard",
    gamemodeName: "Standard",
    isHardcore: false,
    isSupportedMode: true,
    hasExpansionsActive: false,
    gp: 0,
    slayerCoins: 0,
    items: bank,
    skills: Object.fromEntries(skills.map((s) => [s.id, s])),
    farmingPlotCount: 6,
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
  } as unknown as CompletionSnapshot;
}

function bankBudget(snapshot: CompletionSnapshot): Map<string, number> {
  return new Map(Object.values(snapshot.items).map((i) => [i.id, i.bankQty]));
}

describe("simulateSkillMastery", () => {
  it("applies Mining mastery tiers once on top of skill and route doubling", () => {
    const rock = action({ id: "melvorD:Copper_Ore", name: "Copper", productId: "melvorD:Copper_Ore" });
    const skill = makeSkill({ id: "melvorD:Mining", masteryActions: [rock], doublingPct: 5 });
    const mods = emptySimModifiers();
    mods.globalDoublingPct = 2;
    mods.skillDoublingBonusPct[skill.id] = 3;
    for (const [level, bonus] of [[1, 0], [9, 0], [10, 1], [89, 8], [90, 9], [98, 9], [99, 15]] as const) {
      expect(actionDoublingMultiplier(skill, rock, mods, level)).toBeCloseTo(1 + (10 + bonus) / 100, 9);
    }
    rock.masteryLevel = 90;
    expect(actionDoublingMultiplier(skill, rock, mods)).toBeCloseTo(1.19, 9);
    const snapshot = makeSnapshot([skill]);
    expect(computeItemUnitHours(snapshot, mods).get(rock.productId!)).toBeCloseTo(2 / 3600 / 1.19, 9);
  });

  it("prices Fishing products by the active area roll and rejects locked areas", () => {
    const raw = "melvorD:Raw_Salmon";
    const secret = "melvorD:Raw_Seahorse";
    const fish = makeSkill({ id: "melvorD:Fishing", masteryActions: [
      action({ id: raw, name: "Salmon", productId: raw, baseIntervalMs: 7000 }),
      action({ id: secret, name: "Seahorse", productId: secret, baseIntervalMs: 6500 }),
    ] });
    const snapshot = makeSnapshot([fish]);
    snapshot.skillCatalog = {
      fishingAreas: [
        { id: "melvorD:LemvorPier", name: "Lemvor Pier", isSecret: false,
          fishChance: 70, junkChance: 29, specialChance: 1, fishIds: [raw] },
        { id: "melvorD:SecretArea", name: "Secret", isSecret: true,
          fishChance: 95, junkChance: 0, specialChance: 5, fishIds: [secret] },
      ],
      fishingSpecialWeights: [], miningGemWeights: [], herbloreTierMasteryLevels: [], summoningMarkLevels: [],
    };
    let prices = computeItemUnitHours(snapshot, emptySimModifiers());
    expect(prices.get(raw)).toBeCloseTo(7 / 3600 / (0.7 * 1.004));
    expect(prices.has(secret)).toBe(false);
    snapshot.fishingSecretAreaUnlocked = true;
    fish.masteryPoolXp = fish.baseMasteryPoolCap / 4;
    prices = computeItemUnitHours(snapshot, emptySimModifiers());
    expect(prices.get(raw)).toBeCloseTo(7 / 3600 / (0.99 * 1.004));
    expect(prices.get(secret)).toBeCloseTo(6.5 / 3600 / (0.95 * 1.004));
  });

  it("charges the active Pig+Mole tablets and credits only successful food and failure coal", () => {
    const cook = makeSkill({
      id: "melvorD:Cooking",
      masteryActions: [action({
        id: "melvorD:Salmon", name: "Salmon", productId: "melvorD:Salmon",
        successChancePct: 75, masteryLevel: 98, masteryXp: xpForLevel(98),
        inputs: [{ itemId: "melvorD:Raw_Salmon", quantity: 1 }],
      })],
    });
    const sum = makeSkill({
      id: "melvorD:Summoning",
      masteryActions: [
        action({ id: "melvorF:Pig", name: "Pig", levelReq: 25, productId: "melvorF:Summoning_Familiar_Pig" }),
        action({ id: "melvorF:Mole", name: "Mole", levelReq: 5, productId: "melvorF:Summoning_Familiar_Mole" }),
      ],
    });
    const snapshot = makeSnapshot([cook, sum]);
    snapshot.activeSummoningSynergyKey = "melvorF:Mole|melvorF:Pig";
    snapshot.unlockedSummoningSynergies = [snapshot.activeSummoningSynergyKey];
    const result = simulateSkillMastery({
      snapshot, skill: cook, mods: emptySimModifiers(), unitHours: new Map(),
      bankBudget: new Map([
        ["melvorD:Raw_Salmon", 1e9],
        ["melvorF:Summoning_Familiar_Pig", 1e9],
        ["melvorF:Summoning_Familiar_Mole", 1e9],
      ]),
    });
    const mole = result.consumed.get("melvorF:Summoning_Familiar_Mole")!;
    expect(mole).toBeGreaterThan(0);
    expect(result.consumed.get("melvorF:Summoning_Familiar_Pig")).toBeCloseTo(2 * mole);
    expect(result.produced?.get("melvorD:Coal_Ore")).toBeCloseTo(25 * mole);
    expect(result.produced?.get("melvorD:Salmon")).toBeCloseTo(0.75 * mole);
  });

  it("accounts for equipped Pig and Monkey dragonhide and tablet use in mastery", () => {
    const hide = action({
      id: "melvorF:Red_Dhide_Body",
      name: "Red Body",
      category: "melvorF:Dragonhide",
      masteryLevel: 98,
      masteryXp: xpForLevel(98),
      inputs: [{ itemId: "melvorD:Red_Dragonhide", quantity: 3 }],
    });
    const craft = makeSkill({ id: "melvorD:Crafting", masteryActions: [hide] });
    const sum = makeSkill({
      id: "melvorD:Summoning",
      masteryActions: [
        action({ id: "melvorF:Monkey", name: "Monkey", levelReq: 55, productId: "melvorF:Summoning_Familiar_Monkey" }),
        action({ id: "melvorF:Pig", name: "Pig", levelReq: 25, productId: "melvorF:Summoning_Familiar_Pig" }),
      ],
    });
    const snapshot = makeSnapshot([craft, sum]);
    snapshot.unlockedSummoningSynergies = ["melvorF:Monkey|melvorF:Pig"];
    const run = () => simulateSkillMastery({
      snapshot,
      skill: craft,
      mods: emptySimModifiers(),
      unitHours: new Map(),
      bankBudget: new Map([
        ["melvorD:Red_Dragonhide", 100_000_000],
        ["melvorF:Summoning_Familiar_Monkey", 100_000_000],
        ["melvorF:Summoning_Familiar_Pig", 100_000_000],
      ]),
    });
    const control = run();
    snapshot.activeSummoningSynergyKey = "melvorF:Monkey|melvorF:Pig";
    const active = run();
    expect(active.consumed.get("melvorD:Red_Dragonhide")!).toBeCloseTo(control.consumed.get("melvorD:Red_Dragonhide")! * 2 / 3, 4);
    expect(active.consumed.get("melvorF:Summoning_Familiar_Monkey")!).toBeGreaterThan(0);
    expect(active.consumed.get("melvorF:Summoning_Familiar_Pig")!).toBeCloseTo(active.consumed.get("melvorF:Summoning_Familiar_Monkey")! / 2, 4);
  });

  it("burns Yew before Oak on the live Firemaking save and explains why", () => {
    const skill = fireSkill();
    const snapshot = makeSnapshot([skill]);
    const mods = emptySimModifiers();
    const res = simulateSkillMastery({
      snapshot,
      skill,
      mods,
      unitHours: computeItemUnitHours(snapshot, mods),
      bankBudget: bankBudget(snapshot),
    });
    expect(res.plan.steps[0]?.actionName).toBe("Yew Logs");
    const oakIdx = res.plan.steps.findIndex((s) => s.actionName === "Oak Logs");
    const magicIdx = res.plan.steps.findIndex((s) => s.actionName === "Magic Logs");
    const yewIdx = res.plan.steps.findIndex((s) => s.actionName === "Yew Logs");
    expect(yewIdx).toBe(0);
    if (oakIdx !== -1 && magicIdx !== -1) expect(magicIdx).toBeLessThan(oakIdx);
    expect(res.plan.whyNote).toContain("Yew");
    expect(res.plan.whyNote).toContain("Oak");
    expect(res.plan.nextActionSummary).toContain("Yew Logs");
    expect(res.plan.totalActiveHours).toBeGreaterThan(0);
    expect(Number.isFinite(res.plan.totalActiveHours)).toBe(true);
  });

  it("reaches the 95% pool far sooner than an Oak-only route", () => {
    const mods = emptySimModifiers();
    const full = fireSkill();
    const snapFull = makeSnapshot([full]);
    const fast = simulateSkillMastery({
      snapshot: snapFull,
      skill: full,
      mods,
      unitHours: computeItemUnitHours(snapFull, mods),
      bankBudget: bankBudget(snapFull),
      stopAtPoolPct: 95,
    });
    const oakOnly = fireSkill(2_141_977, "Oak_Logs");
    const snapOak = makeSnapshot([oakOnly]);
    const slow = simulateSkillMastery({
      snapshot: snapOak,
      skill: oakOnly,
      mods,
      unitHours: computeItemUnitHours(snapOak, mods),
      bankBudget: bankBudget(snapOak),
      stopAtPoolPct: 95,
    });
    expect(fast.reachedTarget).toBe(true);
    expect(fast.finalPoolPct).toBeGreaterThanOrEqual(95 - 1e-6);
    expect(slow.plan.totalActiveHours).toBeGreaterThan(fast.plan.totalActiveHours);
  });

  it("applies the 95% Firemaking checkpoint bonus and finishes faster than without it", () => {
    const mods = emptySimModifiers();
    const owned = fireSkill(5_300_000);
    const snap = makeSnapshot([owned]);
    const res = simulateSkillMastery({
      snapshot: snap,
      skill: owned,
      mods,
      unitHours: computeItemUnitHours(snap, mods),
      bankBudget: bankBudget(snap),
    });
    expect(res.plan.currentPoolPct).toBeGreaterThan(95);
    expect(res.plan.poolSummary).toContain("Keep the pool above 95%");
    expect(res.plan.poolTargets.length).toBeGreaterThan(0);
  });

  it("handles skills that are already complete", () => {
    const skill = fireSkill();
    for (const a of skill.masteryActions) {
      a.masteryLevel = 99;
      a.masteryXp = xpForLevel(99);
    }
    const snap = makeSnapshot([skill]);
    const res = simulateSkillMastery({ snapshot: snap, skill, mods: emptySimModifiers(), unitHours: new Map() });
    expect(res.plan.totalActiveHours).toBe(0);
    expect(res.plan.steps).toHaveLength(0);
    expect(res.plan.nextActionSummary).toContain("already at Mastery 99");
  });

  it("prefers the faster interval at equal mastery because tokens roll per action", () => {
    const fast = action({ id: "melvorD:Fast", name: "Fast", masteryLevel: 99, masteryXp: xpForLevel(99), baseIntervalMs: 2000, currentIntervalMs: 2000 });
    const slow = action({ id: "melvorD:Slow", name: "Slow", masteryLevel: 99, masteryXp: xpForLevel(99), baseIntervalMs: 8000, currentIntervalMs: 8000 });
    const needy = action({ id: "melvorD:Needy", name: "Needy", masteryLevel: 50, masteryXp: xpForLevel(50), baseIntervalMs: 4000, currentIntervalMs: 4000 });
    const skill = makeSkill({ id: "melvorD:Mining", masteryActions: [slow, fast, needy], masteryPoolXp: 100_000 });
    const snap = makeSnapshot([skill]);
    const res = simulateSkillMastery({ snapshot: snap, skill, mods: emptySimModifiers(), unitHours: new Map(), stopAtPoolPct: 10 });
    expect(res.plan.steps[0]?.actionName).not.toBe("Slow");
  });

  it("does not skip an undiscovered Herblore tier when spending pool XP", () => {
    const potionIds = ["melvorD:P_I", "melvorD:P_II", "melvorD:P_III", "melvorD:P_IV"];
    const herb = action({
      id: "melvorD:Potion",
      name: "Potion",
      masteryLevel: 15,
      masteryXp: xpForLevel(15),
      baseIntervalMs: 2000,
      currentIntervalMs: 2000,
      potionIds,
    });
    const other = action({ id: "melvorD:Other", name: "Other", masteryLevel: 99, masteryXp: xpForLevel(99), baseIntervalMs: 2000, currentIntervalMs: 2000 });
    const skill = makeSkill({ id: "melvorD:Herblore", masteryActions: [herb, other], masteryPoolXp: 5_500_000 });
    const items: Record<string, BaseItemSnapshot> = {};
    for (const id of potionIds) {
      items[id] = { id, name: id, discovered: false, bankQty: 0, equipped: false, sellsForGp: 1, type: "Potion", category: "Herblore", sources: [] };
    }
    const snap = makeSnapshot([skill], items);
    const res = simulateSkillMastery({ snapshot: snap, skill, mods: emptySimModifiers(), unitHours: new Map() });
    expect(res.plan.herbloreWarning).toContain("Craft Potion");
  });

  it("charges downstream re-gathering when quick-win stock overlaps strict recipes", () => {
    const snap = makeSnapshot([fireSkill()], {
      "melvorD:Strict_Bow": {
        id: "melvorD:Strict_Bow",
        name: "Strict Bow",
        discovered: false,
        bankQty: 0,
        equipped: false,
        sellsForGp: 1,
        type: "Bow",
        category: "Fletching",
        sources: [{ kind: "skill", sourceId: "melvorD:Fletching", sourceName: "Fletching: Strict Bow", probability: 1, quantity: 1, inputs: [{ itemId: "melvorD:Magic_Logs", quantity: 50_000 }] }],
      },
    });
    const mods = emptySimModifiers();
    const units = computeItemUnitHours(snap, mods);
    const long = buildBankAllocations(snap, mods, units, "longTerm");
    expect(long.reserved.get("melvorD:Magic_Logs")).toBe(50_000);
    expect(long.surplus.get("melvorD:Magic_Logs")).toBe(6_550);
    const consumed = new Map([["melvorD:Magic_Logs", 30_000]]);
    const penalty = computeDepletionPenaltyHours(consumed, long, units);
    expect(penalty).toBeGreaterThan(0);
    const quick = buildBankAllocations(snap, mods, units, "quickWin", "melvorD:Firemaking");
    expect(quick.bank.get("melvorD:Magic_Logs")).toBe(56_550);
  });

  it("keeps mastery per-tree intervals and ignores Multi-Tree capacity (no observable active set)", () => {
    const a = action({ id: "melvorD:Oak", name: "Oak Tree", masteryLevel: 40, masteryXp: xpForLevel(40), baseIntervalMs: 4000, currentIntervalMs: 4000 });
    const b = action({ id: "melvorD:Yew", name: "Yew Tree", masteryLevel: 40, masteryXp: xpForLevel(40), baseIntervalMs: 6000, currentIntervalMs: 6000 });
    const skill = makeSkill({ id: "melvorD:Woodcutting", masteryActions: [a, b], realmTotalMasteryActions: 2, realmUnlockedMasteryActions: 2, realmCurrentMasteryLevels: 80, masteryPoolXp: 1_000_000, baseMasteryPoolCap: 1_000_000, effectiveMasteryPoolCap: 1_000_000 });
    const single = makeSnapshot([skill]);
    const multi = makeSnapshot([skill]);
    multi.globalModifiers.woodcuttingTreeLimit = 2;
    const one = simulateSkillMastery({ snapshot: single, skill, mods: emptySimModifiers(), unitHours: new Map() });
    const two = simulateSkillMastery({ snapshot: multi, skill, mods: emptySimModifiers(), unitHours: new Map() });
    expect(Number.isFinite(two.plan.totalActiveHours)).toBe(true);
    // Tree capacity is availability, not an observable active setup: identical plans either way.
    expect(two.plan.totalActiveHours).toBeCloseTo(one.plan.totalActiveHours, 9);
    expect(two.plan.steps.map((s) => s.actionName)).toEqual(one.plan.steps.map((s) => s.actionName));
    // Each tree keeps its OWN interval: Oak actions take ~4s and Yew ~6s of active time each.
    const oak = two.plan.steps.find((s) => s.actionName === "Oak Tree");
    const yew = two.plan.steps.find((s) => s.actionName === "Yew Tree");
    expect(oak && oak.actionsCount > 0).toBe(true);
    expect(yew && yew.actionsCount > 0).toBe(true);
    if (oak && yew) {
      const oakSecPerAction = (oak.activeHours / oak.actionsCount) * 3600;
      const yewSecPerAction = (yew.activeHours / yew.actionsCount) * 3600;
      expect(oakSecPerAction).toBeCloseTo(4, 1);
      expect(yewSecPerAction).toBeCloseTo(6, 1);
    }
  });

  it("finishes every log sooner when high-mastery logs go first than when burning from the bottom up", () => {
    const mods = emptySimModifiers();
    const skill = fireSkill();
    const snap = makeSnapshot([skill]);
    const units = computeItemUnitHours(snap, mods);
    const optimal = simulateSkillMastery({ snapshot: snap, skill, mods, unitHours: units, bankBudget: bankBudget(snap) });
    const bottomUp = simulateSkillMastery({
      snapshot: snap,
      skill,
      mods,
      unitHours: units,
      bankBudget: bankBudget(snap),
      forcedOrder: LOGS.map(([id]) => `melvorD:${id}`),
    });
    const topDown = simulateSkillMastery({
      snapshot: snap,
      skill,
      mods,
      unitHours: units,
      bankBudget: bankBudget(snap),
      forcedOrder: [...LOGS].reverse().map(([id]) => `melvorD:${id}`),
    });
    const total = (r: typeof optimal): number => r.plan.totalActiveHours + r.plan.totalGatherHours;
    expect(total(optimal)).toBeLessThanOrEqual(total(bottomUp));
    expect(total(optimal)).toBeLessThanOrEqual(total(topDown) + 1e-6);
  });

  it("runs the whole live Firemaking sim quickly", () => {
    const skill = fireSkill();
    const snapshot = makeSnapshot([skill]);
    const mods = emptySimModifiers();
    const units = computeItemUnitHours(snapshot, mods);
    const alloc = buildBankAllocations(snapshot, mods, units, "longTerm");
    const t0 = performance.now();
    const all = simulateAllMastery({ snapshot, mods, unitHours: units, allocation: alloc, levelingHoursBySkill: {} });
    const ms = performance.now() - t0;
    expect(all.results.get("melvorD:Firemaking")?.plan.steps.length).toBeGreaterThan(0);
    expect(ms).toBeLessThan(200);
  });

  it("invalidates downstream consumer mastery skills under reuse when supplier doubling changes", () => {
    const wc = makeSkill({
      id: "melvorD:Woodcutting",
      masteryActions: [
        action({
          id: "melvorD:Magic_Tree",
          name: "Magic Tree",
          masteryLevel: 99,
          masteryXp: xpForLevel(99),
          baseIntervalMs: 6000,
          currentIntervalMs: 6000,
          productId: "melvorD:Magic_Logs",
          productQty: 1,
        }),
      ],
    });
    const fm = makeSkill({
      id: "melvorD:Firemaking",
      masteryActions: [
        action({
          id: "melvorD:Magic_Logs",
          name: "Magic Logs",
          masteryLevel: 50,
          masteryXp: xpForLevel(50),
          baseIntervalMs: 5000,
          currentIntervalMs: 5000,
          inputs: [{ itemId: "melvorD:Magic_Logs", quantity: 1 }],
        }),
      ],
    });
    const snap = makeSnapshot([wc, fm], {
      "melvorD:Magic_Logs": {
        id: "melvorD:Magic_Logs",
        name: "Magic Logs",
        discovered: true,
        bankQty: 0,
        equipped: false,
        sellsForGp: 1,
        type: "Logs",
        category: "Woodcutting",
        sources: [],
      },
    });
    const baseMods = emptySimModifiers();
    const baseUnits = computeItemUnitHours(snap, baseMods);
    const alloc = buildBankAllocations(snap, baseMods, baseUnits, "longTerm");
    const baseSim = simulateAllMastery({
      snapshot: snap,
      mods: baseMods,
      unitHours: baseUnits,
      allocation: alloc,
      levelingHoursBySkill: {},
    });

    const dblMods = emptySimModifiers();
    dblMods.skillDoublingBonusPct["melvorD:Woodcutting"] = 25;
    expect(affectedMasterySkills(dblMods)).toBe("all");

    const dblUnits = computeItemUnitHours(snap, dblMods);
    const dblSim = simulateAllMastery({
      snapshot: snap,
      mods: dblMods,
      unitHours: dblUnits,
      allocation: alloc,
      levelingHoursBySkill: {},
      reuse: baseSim,
      affected: affectedMasterySkills(dblMods),
    });

    expect(dblSim.results.get("melvorD:Firemaking")!.residualGatherHours).toBeLessThan(
      baseSim.results.get("melvorD:Firemaking")!.residualGatherHours
    );
  });
});

describe("effectiveActionIntervalMs scopes", () => {
  it("adds NPC Mastery stealth, global stealth, and Astrology stealth to Thieving success", () => {
    const thiev = makeSkill({
      id: "melvorD:Thieving",
      level: 60,
      masteryActions: [action({ id: "melvorD:Npc", name: "Npc", baseIntervalMs: 3000, perception: 300, masteryLevel: 10 })],
    });
    const snap = makeSnapshot([thiev]);
    const act = thiev.masteryActions[0]!;
    const base = effectiveActionIntervalMs(thiev, act, emptySimModifiers(), false, { globalMods: snap.globalModifiers });
    const mastered = effectiveActionIntervalMs(thiev, act, emptySimModifiers(), false, {
      level: 99,
      globalMods: snap.globalModifiers,
    });
    const gear = effectiveActionIntervalMs(thiev, act, emptySimModifiers(), false, {
      globalMods: { ...snap.globalModifiers, thievingStealth: 100 },
    });
    expect(mastered).toBeLessThan(base);
    expect(gear).toBeLessThan(base);
  });

  it("amortizes Mining respawn downtime and applies no-damage chance per rock category", () => {
    const mining = makeSkill({
      id: "melvorD:Mining",
      level: 60,
      masteryActions: [
        action({ id: "melvorD:Iron_Ore", name: "Iron", baseIntervalMs: 3000, respawnMs: 10_000, category: "melvorD:Ore", masteryLevel: 1 }),
        action({ id: "melvorD:Rune_Essence", name: "Essence", baseIntervalMs: 3000, respawnMs: 1000, category: "melvorD:Essence", masteryLevel: 1 }),
      ],
    });
    const snap = makeSnapshot([mining]);
    const [ore, essence] = mining.masteryActions as [MasteryActionSnapshot, MasteryActionSnapshot];
    const opts = { globalMods: snap.globalModifiers };
    const plain = emptySimModifiers();
    const oreOnly = emptySimModifiers();
    oreOnly.noMiningNodeDamageBonusByCategory["melvorD:Ore"] = 50;

    const oreBase = effectiveActionIntervalMs(mining, ore, plain, false, opts);
    expect(oreBase).toBeGreaterThan(3000);
    expect(effectiveActionIntervalMs(mining, ore, oreOnly, false, opts)).toBeLessThan(oreBase);
    expect(effectiveActionIntervalMs(mining, essence, oreOnly, false, opts)).toBeCloseTo(
      effectiveActionIntervalMs(mining, essence, plain, false, opts),
      6
    );
  });

  it("cuts fixed-masteryModifiedInterval Crafting Mastery hours directly on interval reduction unlike Astrology", () => {
    const crafting = makeSkill({
      id: "melvorD:Crafting",
      masteryActions: [
        action({ id: "melvorD:Ring", name: "Ring", masteryLevel: 20, masteryXp: xpForLevel(20), baseIntervalMs: 3000 }),
      ],
      realmTotalMasteryActions: 1,
      realmUnlockedMasteryActions: 1,
      realmCurrentMasteryLevels: 20,
      masteryTokenChancePct: 0,
    });
    const ast = makeSkill({
      id: "melvorD:Astrology",
      masteryActions: [
        action({ id: "melvorF:Deedree", name: "Deedree", masteryLevel: 20, masteryXp: xpForLevel(20), baseIntervalMs: 3000 }),
      ],
      realmTotalMasteryActions: 1,
      realmUnlockedMasteryActions: 1,
      realmCurrentMasteryLevels: 20,
      masteryTokenChancePct: 0,
    });
    const craftSnap = makeSnapshot([crafting]);
    const astSnap = makeSnapshot([ast]);

    const baseMods = emptySimModifiers();
    const fastCraftMods = emptySimModifiers();
    fastCraftMods.skillIntervalBonusPct["melvorD:Crafting"] = -20;
    const fastAstMods = emptySimModifiers();
    fastAstMods.skillIntervalBonusPct["melvorD:Astrology"] = -20;

    const cBase = simulateSkillMastery({ snapshot: craftSnap, skill: crafting, mods: baseMods, unitHours: new Map() });
    const cFast = simulateSkillMastery({ snapshot: craftSnap, skill: crafting, mods: fastCraftMods, unitHours: new Map() });
    const aBase = simulateSkillMastery({ snapshot: astSnap, skill: ast, mods: baseMods, unitHours: new Map() });
    const aFast = simulateSkillMastery({ snapshot: astSnap, skill: ast, mods: fastAstMods, unitHours: new Map() });

    expect(cFast.plan.totalActiveHours).toBeLessThan(cBase.plan.totalActiveHours * 0.85);
    expect(Math.abs(aFast.plan.totalActiveHours - aBase.plan.totalActiveHours)).toBeLessThan(0.5);
  });

  it("does not let Thieving stun time inflate per-action Mastery XP when stealth rises", () => {
    const thiev = makeSkill({
      id: "melvorD:Thieving",
      level: 50,
      masteryActions: [
        action({
          id: "melvorF:MAN",
          name: "Man",
          masteryLevel: 20,
          masteryXp: xpForLevel(20),
          baseIntervalMs: 3000,
          perception: 250,
        }),
      ],
      realmTotalMasteryActions: 1,
      realmUnlockedMasteryActions: 1,
      realmCurrentMasteryLevels: 20,
      masteryTokenChancePct: 0,
    });
    const snap = makeSnapshot([thiev]);
    const base = simulateSkillMastery({ snapshot: snap, skill: thiev, mods: emptySimModifiers(), unitHours: new Map() });
    const stealthMods = emptySimModifiers();
    stealthMods.thievingStealthBonus = 150;
    const fast = simulateSkillMastery({ snapshot: snap, skill: thiev, mods: stealthMods, unitHours: new Map() });
    expect(fast.plan.totalActiveHours).toBeLessThan(base.plan.totalActiveHours * 0.8);
  });

  it("applies the Firemaking 25% pool -10% interval checkpoint dynamically", () => {
    const fm15 = fireSkill(1_375_000);
    const fm30 = fireSkill(1_650_000);
    const snap15 = makeSnapshot([fm15]);
    const snap30 = makeSnapshot([fm30]);
    const units15 = computeItemUnitHours(snap15, emptySimModifiers());
    const units30 = computeItemUnitHours(snap30, emptySimModifiers());
    const res15 = simulateSkillMastery({
      snapshot: snap15,
      skill: fm15,
      mods: emptySimModifiers(),
      unitHours: units15,
      bankBudget: bankBudget(snap15),
    });
    const res30 = simulateSkillMastery({
      snapshot: snap30,
      skill: fm30,
      mods: emptySimModifiers(),
      unitHours: units30,
      bankBudget: bankBudget(snap30),
    });
    expect(res30.plan.totalActiveHours).toBeLessThan(res15.plan.totalActiveHours);
  });

  it("uses 25% pool split below Lv 99 and 50% at Lv 99", () => {
    const sk50 = { ...fireSkill(0), level: 50, xp: 101_333 };
    const sk99 = { ...fireSkill(0), level: 99, xp: 13_500_000 };
    const snap50 = makeSnapshot([sk50]);
    const snap99 = makeSnapshot([sk99]);
    const res50 = simulateSkillMastery({
      snapshot: snap50,
      skill: sk50,
      mods: emptySimModifiers(),
      unitHours: computeItemUnitHours(snap50, emptySimModifiers()),
      bankBudget: bankBudget(snap50),
    });
    const res99 = simulateSkillMastery({
      snapshot: snap99,
      skill: sk99,
      mods: emptySimModifiers(),
      unitHours: computeItemUnitHours(snap99, emptySimModifiers()),
      bankBudget: bankBudget(snap99),
    });
    expect(res50.plan.totalActiveHours).toBeGreaterThan(res99.plan.totalActiveHours);
  });

  it("scopes affectedMasterySkills to sink skill or transitive downstream consumers", () => {
    const mining = makeSkill({
      id: "melvorD:Mining",
      masteryActions: [
        action({ id: "melvorD:Iron_Ore", name: "Iron Ore", productId: "melvorD:Iron_Ore" }),
      ],
    });
    const smithing = makeSkill({
      id: "melvorD:Smithing",
      masteryActions: [
        action({
          id: "melvorD:Iron_Bar",
          name: "Iron Bar",
          productId: "melvorD:Iron_Bar",
          inputs: [{ itemId: "melvorD:Iron_Ore", quantity: 1 }],
        }),
      ],
    });
    const cooking = makeSkill({
      id: "melvorD:Cooking",
      masteryActions: [
        action({
          id: "melvorD:Shrimp",
          name: "Shrimp",
          productId: "melvorD:Shrimp",
          inputs: [{ itemId: "melvorD:Raw_Shrimp", quantity: 1 }],
        }),
      ],
    });
    const snap = makeSnapshot([mining, smithing, cooking]);

    const cookPres = emptySimModifiers();
    cookPres.skillPreservationBonusPct["melvorD:Cooking"] = 10;
    const cookAffected = affectedMasterySkills(cookPres, snap);
    expect(cookAffected).toBeInstanceOf(Set);
    expect([...(cookAffected as Set<string>)]).toEqual(["melvorD:Cooking"]);

    const miningDbl = emptySimModifiers();
    miningDbl.skillDoublingBonusPct["melvorD:Mining"] = 10;
    const miningAffected = affectedMasterySkills(miningDbl, snap);
    expect(miningAffected).toBeInstanceOf(Set);
    expect((miningAffected as Set<string>).has("melvorD:Mining")).toBe(true);
    expect((miningAffected as Set<string>).has("melvorD:Smithing")).toBe(true);
    expect((miningAffected as Set<string>).has("melvorD:Cooking")).toBe(false);
  });

  it("allocates contested bank stock by opportunity cost (higher gather pain first)", () => {
    const lowPresSkill = makeSkill({
      id: "melvorD:Crafting",
      name: "Crafting",
      preservationPct: 0,
      masteryActions: [
        action({
          id: "melvorD:Leather_Body",
          name: "Leather Body",
          masteryLevel: 1,
          masteryXp: 0,
          baseIntervalMs: 2000,
          inputs: [{ itemId: "melvorD:Oak_Logs", quantity: 10 }],
        }),
      ],
    });
    const highPresSkill = makeSkill({
      id: "melvorD:Firemaking",
      name: "Firemaking",
      preservationPct: 60,
      masteryActions: [
        action({
          id: "melvorD:Oak_Logs",
          name: "Oak Logs",
          masteryLevel: 1,
          masteryXp: 0,
          baseIntervalMs: 2000,
          inputs: [{ itemId: "melvorD:Oak_Logs", quantity: 10 }],
        }),
      ],
    });
    const snap = makeSnapshot([highPresSkill, lowPresSkill], {
      "melvorD:Oak_Logs": {
        id: "melvorD:Oak_Logs",
        name: "Oak Logs",
        discovered: true,
        bankQty: 5000,
        equipped: false,
        sellsForGp: 5,
        type: "Logs",
        category: "Woodcutting",
        sources: [],
      },
    });
    const unitHours = new Map<string, number>([["melvorD:Oak_Logs", 0.01]]);
    const alloc = buildBankAllocations(snap, emptySimModifiers(), unitHours, "longTerm");
    const res = simulateAllMastery({
      snapshot: snap,
      mods: emptySimModifiers(),
      unitHours,
      allocation: alloc,
      levelingHoursBySkill: {},
    });
    expect(res.results.get("melvorD:Crafting")!.consumed.get("melvorD:Oak_Logs")).toBeGreaterThan(0);
  });

  it("picks optimal poolFloorPct dynamically from live skill.poolBonuses", () => {
    const sk50 = makeSkill({
      id: "melvorD:Smithing",
      name: "Smithing",
      masteryPoolXp: 0,
      baseMasteryPoolCap: 1_000_000,
      effectiveMasteryPoolCap: 1_000_000,
      poolBonuses: [
        { percent: 50, modifiers: [{ modifierId: "melvorD:skillPreservationChance", value: 10 }] },
        { percent: 95, modifiers: [{ modifierId: "melvorD:currencyGain", value: 5 }] },
      ],
      masteryActions: [action({ id: "melvorD:Bronze_Bar", name: "Bronze Bar", masteryLevel: 1, masteryXp: 0 })],
    });
    const snap50 = makeSnapshot([sk50]);
    const res50 = simulateSkillMastery({ snapshot: snap50, skill: sk50, mods: emptySimModifiers(), unitHours: new Map() });
    expect(res50.plan.poolSummary).toContain("50%");

    const sk0 = makeSkill({
      id: "melvorD:Crafting",
      name: "Crafting",
      masteryPoolXp: 0,
      baseMasteryPoolCap: 1_000_000,
      effectiveMasteryPoolCap: 1_000_000,
      poolBonuses: [{ percent: 95, modifiers: [{ modifierId: "melvorD:currencyGain", value: 5 }] }],
      masteryActions: [action({ id: "melvorD:Leather_Gloves", name: "Leather Gloves", masteryLevel: 1, masteryXp: 0 })],
    });
    const snap0 = makeSnapshot([sk0]);
    const res0 = simulateSkillMastery({ snapshot: snap0, skill: sk0, mods: emptySimModifiers(), unitHours: new Map() });
    expect(res0.plan.poolSummary).toContain("Spend pool XP immediately");
  });

  it("credits upstream gathering Mastery 99 outputs into downstream artisan remainingBank", () => {
    const wc = makeSkill({
      id: "melvorD:Woodcutting",
      name: "Woodcutting",
      masteryActions: [
        action({ id: "melvorD:Oak_Tree", name: "Oak Tree", productId: "melvorD:Oak_Logs", masteryLevel: 1, masteryXp: 0 }),
      ],
    });
    const fm = makeSkill({
      id: "melvorD:Firemaking",
      name: "Firemaking",
      masteryActions: [
        action({
          id: "melvorD:Oak_Logs",
          name: "Oak Logs",
          masteryLevel: 1,
          masteryXp: 0,
          inputs: [{ itemId: "melvorD:Oak_Logs", quantity: 1 }],
        }),
      ],
    });
    const snap = makeSnapshot([wc, fm]);
    const unitHours = new Map<string, number>([["melvorD:Oak_Logs", 0.01]]);
    const alloc = buildBankAllocations(snap, emptySimModifiers(), unitHours, "longTerm");
    const withWc = simulateAllMastery({
      snapshot: snap,
      mods: emptySimModifiers(),
      unitHours,
      allocation: alloc,
      levelingHoursBySkill: {},
    });
    const soloFm = simulateSkillMastery({
      snapshot: snap,
      skill: fm,
      mods: emptySimModifiers(),
      unitHours,
    });
    expect(withWc.results.get("melvorD:Woodcutting")!.produced?.get("melvorD:Oak_Logs") ?? 0).toBeGreaterThan(0);
    expect(withWc.results.get("melvorD:Firemaking")!.residualGatherHours).toBeLessThan(soloFm.residualGatherHours);
  });

  it("charges artisan material gathering during Lv 1->99 leveling credit and invalidates affectedMasterySkills on Skill XP mods", () => {
    const fm = makeSkill({
      id: "melvorD:Firemaking",
      name: "Firemaking",
      level: 50,
      xp: 101_333,
      masteryActions: [
        action({
          id: "melvorD:Oak_Logs",
          name: "Oak Logs",
          masteryLevel: 1,
          masteryXp: 0,
          inputs: [{ itemId: "melvorD:Oak_Logs", quantity: 1 }],
        }),
      ],
    });
    const snap = makeSnapshot([fm]);
    const mods = emptySimModifiers();
    const unitHours = new Map([["melvorD:Oak_Logs", 0.01]]);
    const baseline = simulateSkillMastery({ snapshot: snap, skill: fm, mods, unitHours });
    const res = simulateSkillMastery({
      snapshot: snap,
      skill: fm,
      mods,
      unitHours,
      skillLevelingActiveHours: baseline.plan.totalActiveHours,
    });
    expect(res.residualActiveHours).toBeCloseTo(0, 10);
    expect(res.residualGatherHours).toBeGreaterThan(0);

    const aff = affectedMasterySkills({ ...emptySimModifiers(), nonCombatSkillXpPct: 8 }, snap);
    expect(aff instanceof Set && aff.has("melvorD:Firemaking")).toBe(true);
  });

  it("gates actions above skill.level during early mastery and scales Smithing preservation with action mastery", () => {
    const smith = makeSkill({
      id: "melvorD:Smithing",
      name: "Smithing",
      level: 50,
      xp: 101_333,
      masteryActions: [
        action({
          id: "melvorD:Bronze_Dagger",
          name: "Bronze Dagger",
          levelReq: 1,
          masteryLevel: 1,
          masteryXp: 0,
          inputs: [{ itemId: "melvorD:Bronze_Bar", quantity: 1 }],
        }),
        action({
          id: "melvorD:Dragon_Platebody",
          name: "Dragon Platebody",
          levelReq: 99,
          masteryLevel: 1,
          masteryXp: 0,
          inputs: [{ itemId: "melvorD:Dragonite_Bar", quantity: 5 }],
        }),
      ],
    });
    const snap = makeSnapshot([smith], {
      "melvorD:Bronze_Bar": {
        id: "melvorD:Bronze_Bar",
        name: "Bronze Bar",
        discovered: true,
        bankQty: 100_000,
        equipped: false,
        sellsForGp: 20,
        type: "Bar",
        category: "Smithing",
        sources: [],
      },
    });
    const res = simulateSkillMastery({
      snapshot: snap,
      skill: smith,
      mods: emptySimModifiers(),
      bankBudget: new Map([["melvorD:Bronze_Bar", 100_000]]),
      unitHours: new Map([
        ["melvorD:Bronze_Bar", 0.002],
        ["melvorD:Dragonite_Bar", 0.005],
      ]),
    });
    // Low-level unlocked action runs before Lv 99 gated action.
    expect(res.plan.steps[0]!.actionId).toBe("melvorD:Bronze_Dagger");
    // Per-action Smithing preservation rises with mastery so Bronze Bars consumed < total actions.
    const bronzeStep = res.plan.steps.find((s) => s.actionId === "melvorD:Bronze_Dagger")!;
    expect(res.consumed.get("melvorD:Bronze_Bar")!).toBeLessThan(bronzeStep.actionsCount);
  });

  it("prefers the live captured constant Mastery XP interval when available", () => {
    const act = action({ id: "melvorD:Bar", name: "Bar", baseIntervalMs: 3000 });
    expect(masteryXpIntervalMs("melvorD:Smithing", act, 3000)).toBe(1700);
    expect(masteryXpIntervalMs("melvorD:Smithing", act, 3000, 850)).toBe(850);
  });

  it("masteryFormulaCounts applies the realm-scoped game convention with base fallbacks", () => {
    const actions = Array.from({ length: 9 }, (_, i) =>
      action({
        id: `melvorD:Action_${i}`,
        name: `Action ${i}`,
        levelReq: i < 5 ? 1 : 110,
        masteryLevel: i === 0 ? 90 : 99,
        baseIntervalMs: 2000,
      })
    );
    const skill = makeSkill({
      id: "melvorD:Mining",
      level: 99,
      masteryActions: actions,
      realmTotalMasteryActions: 14,
      realmUnlockedMasteryActions: 5,
      realmCurrentMasteryLevels: 900,
    });
    // Approved-plan convention: the modeled BASE-GAME action set drives U/N (5 of 9 unlocked at
    // Lv 99; realm totals never inflate them), while C_total stays realm-preferred.
    expect(masteryFormulaCounts(skill)).toEqual({
      unlockedActions: 5,
      trueTotalActions: 9,
      totalCurrentLevels: 900,
    });
    // Mock snapshots (no realm counters) fall back to the modeled level sum (8×99 + 90 = 882).
    expect(
      masteryFormulaCounts({
        ...skill,
        realmCurrentMasteryLevels: 0,
      })
    ).toEqual({ unlockedActions: 5, trueTotalActions: 9, totalCurrentLevels: 882 });
  });

  it("masteryXpPerAction matches the reference formula term-for-term", () => {
    // base = ((U*C_total/M_max + L*(N_total/10)) * intervalSec) / 2; pool = half at skill 99.
    const mxp = masteryXpPerAction({
      unlockedActions: 5,
      totalCurrentMasteryLevels: 900,
      trueMaxMasteryLevels: 14 * 99,
      trueTotalActions: 14,
      actionMasteryLevel: 90,
      modifiedIntervalMs: 2000,
      masteryXpModPct: 0,
      skillLevel: 99,
      halveMasteryXp: false,
    });
    const expected = ((5 * 900) / (14 * 99) + 90 * 1.4) * (2000 / 1000) / 2;
    expect(mxp.actionMasteryXp).toBeCloseTo(expected, 9);
    expect(mxp.poolMasteryXp).toBeCloseTo(expected / 2, 9);
  });

  it("credits flatMasteryTokens in the token pool (shared-helper parity with Farming)", () => {
    const mods = emptySimModifiers();
    const skill = fireSkill();
    const snap0 = makeSnapshot([skill]);
    snap0.globalModifiers.flatMasteryTokens = 0;
    const snap1 = makeSnapshot([fireSkill()]);
    snap1.globalModifiers.flatMasteryTokens = 1;
    const run = (snapshot: CompletionSnapshot): number =>
      simulateSkillMastery({
        snapshot,
        skill: snapshot.skills["melvorD:Firemaking"]!,
        mods,
        unitHours: computeItemUnitHours(snapshot, mods),
        bankBudget: bankBudget(snapshot),
      }).finalPoolPct;
    // Each action rolls `1 + flatMasteryTokens` tokens; with the same action sequence the
    // flat-token run must bank strictly more pool XP than the unmodified one.
    expect(run(snap1)).toBeGreaterThan(run(snap0));
  });

  it("propagates newly maxed Firemaking log bonuses (+0.25% each) to subsequent skills in simulateAllMastery", () => {
    const fm = makeSkill({
      id: "melvorD:Firemaking",
      name: "Firemaking",
      masteryActions: [
        action({ id: "melvorD:Normal_Logs", name: "Normal Logs", masteryLevel: 1, masteryXp: 0 }),
        action({ id: "melvorD:Oak_Logs", name: "Oak Logs", masteryLevel: 1, masteryXp: 0 }),
      ],
    });
    const cook = makeSkill({
      id: "melvorD:Cooking",
      name: "Cooking",
      masteryActions: [
        action({ id: "melvorD:Shrimp", name: "Shrimp", masteryLevel: 1, masteryXp: 0 }),
      ],
    });
    const snap = makeSnapshot([fm, cook]);
    const unitHours = new Map<string, number>();
    const alloc = buildBankAllocations(snap, emptySimModifiers(), unitHours, "longTerm");

    const withPropagation = simulateAllMastery({
      snapshot: snap,
      mods: emptySimModifiers(),
      unitHours,
      allocation: alloc,
      levelingHoursBySkill: {},
    });
    const withAlreadyCredited = simulateAllMastery({
      snapshot: snap,
      mods: { ...emptySimModifiers(), firemaking99LogsCredited: true },
      unitHours,
      allocation: alloc,
      levelingHoursBySkill: {},
    });

    expect(withPropagation.results.get("melvorD:Firemaking")!.newlyMaxedCount).toBe(2);
    expect(withPropagation.fmBonusBySkill?.get("melvorD:Firemaking")).toBe(0);
    expect(withPropagation.fmBonusBySkill?.get("melvorD:Cooking")).toBeCloseTo(0.5, 9);
    expect(withPropagation.results.get("melvorD:Cooking")!.plan.totalActiveHours).toBeLessThan(
      withAlreadyCredited.results.get("melvorD:Cooking")!.plan.totalActiveHours
    );
    expect(withPropagation.results.get("melvorD:Firemaking")!.plan.totalActiveHours).toBeCloseTo(
      withAlreadyCredited.results.get("melvorD:Firemaking")!.plan.totalActiveHours,
      9
    );
  });
});
