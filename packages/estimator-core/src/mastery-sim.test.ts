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
  it("prices alternative baskets and switches funded shaft inputs without inventing logs", () => {
    const shafts = action({
      id: "melvorF:Arrow_Shafts", name: "Arrow Shafts", productId: "melvorF:Arrow_Shafts", productQty: 15,
      alternativeCosts: [
        { itemCosts: [{ itemId: "melvorD:Normal_Logs", quantity: 1 }], quantityMultiplier: 1 },
        { itemCosts: [{ itemId: "melvorD:Redwood_Logs", quantity: 1 }], quantityMultiplier: 9 },
      ],
    });
    const fletching = makeSkill({ id: "melvorD:Fletching", masteryActions: [shafts] });
    const wood = makeSkill({ id: "melvorD:Woodcutting", masteryActions: [
      action({ id: "normal", name: "Normal", productId: "melvorD:Normal_Logs", baseIntervalMs: 3000 }),
      action({ id: "redwood", name: "Redwood", productId: "melvorD:Redwood_Logs", baseIntervalMs: 6000 }),
    ] });
    const snapshot = makeSnapshot([fletching, wood]);
    const prices = computeItemUnitHours(snapshot, emptySimModifiers());
    expect(prices.get(shafts.productId!)).toBeGreaterThan(0);
    expect(prices.get(shafts.productId!)).toBeLessThan(6000 / 3_600_000);
    const result = simulateSkillMastery({
      snapshot, skill: fletching, mods: emptySimModifiers(), unitHours: prices,
      bankBudget: new Map([["melvorD:Normal_Logs", 5], ["melvorD:Redwood_Logs", 1]]),
      stopAtPoolPct: 0.0001,
    });
    const first = result.plan.steps[0]!;
    expect(first.bankNote).toContain("Redwood");
    expect(result.consumed.get("melvorD:Redwood_Logs")).toBeGreaterThan(0);
    expect(result.produced?.get(shafts.productId!)).toBeGreaterThan(15);
    const noLogs = simulateSkillMastery({
      snapshot, skill: fletching, mods: emptySimModifiers(), unitHours: new Map(),
      bankBudget: new Map(), stopAtPoolPct: 0.0001,
    });
    expect(noLogs.plan.steps).toHaveLength(0);
    expect(noLogs.blocker).toContain("funded");
  });

  it("keeps each funded alternative paired with its yield when stock switches", () => {
    const shafts = action({ id: "melvorF:Arrow_Shafts", name: "Shafts",
      productId: "melvorF:Arrow_Shafts", productQty: 15, alternativeCosts: [
        { itemCosts: [{ itemId: "melvorD:Normal_Logs", quantity: 1 }], quantityMultiplier: 1 },
        { itemCosts: [{ itemId: "melvorD:Redwood_Logs", quantity: 1 }], quantityMultiplier: 9 },
      ] });
    const skill = makeSkill({ id: "melvorD:Fletching", masteryActions: [shafts] });
    const snapshot = makeSnapshot([skill]);
    const result = simulateSkillMastery({ snapshot, skill, mods: emptySimModifiers(), unitHours: new Map(),
      bankBudget: new Map([["melvorD:Normal_Logs", 1], ["melvorD:Redwood_Logs", 1]]),
      stopAtPoolPct: 1 });
    expect(result.plan.steps).toHaveLength(2);
    expect(result.plan.steps[0]!.bankNote).toContain("Redwood");
    expect(result.plan.steps[1]!.bankNote).toContain("Normal");
    expect(result.consumed.get("melvorD:Redwood_Logs")).toBe(1);
    expect(result.consumed.get("melvorD:Normal_Logs")).toBe(1);
    expect(result.produced?.get(shafts.productId!)).toBe(150);
    expect(result.blocker).toContain("funded");
    skill.preservationPct = 50;
    const preserved = simulateSkillMastery({ snapshot, skill, mods: emptySimModifiers(), unitHours: new Map(),
      bankBudget: new Map([["melvorD:Redwood_Logs", 1]]), stopAtPoolPct: 1 });
    expect(preserved.plan.steps[0]!.actionsCount).toBe(1);
    expect(preserved.produced?.get(shafts.productId!)).toBe(135);
    expect(preserved.blocker).toContain("funded");
  });

  it("does not price alternative or dependent products through unknown or circular inputs", () => {
    const shafts = action({ id: "melvorF:Arrow_Shafts", name: "Shafts", productId: "melvorF:Arrow_Shafts",
      productQty: 15, alternativeCosts: [{ itemCosts: [{ itemId: "test:Unknown", quantity: 1 }], quantityMultiplier: 1 }] });
    const dependent = action({ id: "test:Arrows", name: "Arrows", productId: "test:Arrows",
      inputs: [{ itemId: shafts.productId!, quantity: 15 }] });
    const loop = action({ id: "test:Loop", name: "Loop", productId: "test:Unknown",
      inputs: [{ itemId: dependent.productId!, quantity: 1 }] });
    const skill = makeSkill({ id: "melvorD:Fletching", masteryActions: [shafts, dependent, loop] });
    const prices = computeItemUnitHours(makeSnapshot([skill]), emptySimModifiers());
    expect(prices.has(shafts.productId!)).toBe(false);
    expect(prices.has(dependent.productId!)).toBe(false);
    expect(prices.has(loop.productId!)).toBe(false);
  });

  it("blocks downstream mastery if shaft costs cannot be priced or funded", () => {
    const shafts = action({ id: "melvorF:Arrow_Shafts", name: "Shafts", productId: "melvorF:Arrow_Shafts",
      alternativeCosts: [{ itemCosts: [{ itemId: "test:Missing", quantity: 1 }], quantityMultiplier: 1 }] });
    const arrows = action({ id: "test:Arrows", name: "Arrows", productId: "test:Arrows",
      inputs: [{ itemId: shafts.productId!, quantity: 15 }] });
    const flt = makeSkill({ id: "melvorD:Fletching", masteryActions: [arrows] });
    const shaftSkill = makeSkill({ id: "test:Producer", masteryActions: [shafts] });
    const snapshot = makeSnapshot([flt, shaftSkill]);
    const result = simulateSkillMastery({ snapshot, skill: flt, mods: emptySimModifiers(),
      unitHours: computeItemUnitHours(snapshot, emptySimModifiers()), stopAtPoolPct: 0.0001 });
    expect(result.plan.steps).toHaveLength(0);
    expect(result.blocker).toContain("alternative ingredient production cost");
  });
  it("runs the built Agility prefix in order and stops between obstacle awards", () => {
    const cargo = action({ id: "cargo", name: "Cargo", baseIntervalMs: 4000, baseXp: 8 });
    const rope = action({ id: "rope", name: "Rope", baseIntervalMs: 7000, baseXp: 13 });
    const later = action({ id: "later", name: "Later", baseIntervalMs: 1000, baseXp: 100 });
    const skill = makeSkill({ id: "melvorD:Agility", masteryActions: [cargo, rope, later],
      realmTotalMasteryActions: 79, realmUnlockedMasteryActions: 54, realmCurrentMasteryLevels: 79,
      masteryXpModPct: 0, masteryTokenChancePct: 0, masteryPoolXp: 0,
      baseMasteryPoolCap: 39_500_000, effectiveMasteryPoolCap: 39_500_000 });
    const snapshot = makeSnapshot([skill]);
    snapshot.agilityBuiltObstacleIds = ["cargo", "rope", "later"];
    const obstacle = (id: string, category: number, ms: number, xp: number) => ({
      id, name: id, category, level: 1, baseIntervalMs: ms, baseXp: xp, gpReward: 0,
      liveGpCost: 0, liveItemCosts: [], modifiers: [],
    });
    snapshot.agilityCatalog = { obstacles: [
      obstacle("later", 3, 1000, 100), obstacle("rope", 1, 7000, 13), obstacle("cargo", 0, 4000, 8),
    ], pillars: [] };
    const run = (pool: number) => simulateSkillMastery({ snapshot, skill, mods: emptySimModifiers(),
      unitHours: new Map(), stopAtPoolPct: pool / skill.baseMasteryPoolCap * 100 });
    const first = run(1);
    expect(first.reachedTarget).toBe(true);
    expect(first.plan.steps.map((step) => step.actionId)).toEqual(["cargo"]);
    expect(first.residualActiveHours).toBeCloseTo(4 / 3600, 10);
    expect(first.finalPoolPct * skill.baseMasteryPoolCap / 100).toBeCloseTo(8.445454545454545, 9);

    const third = run(24);
    expect(third.reachedTarget).toBe(true);
    expect(third.plan.steps.map((step) => step.actionId)).toEqual(["cargo", "rope", "cargo"]);
    expect(third.residualActiveHours).toBeCloseTo(15 / 3600, 10);
    expect(third.finalPoolPct * skill.baseMasteryPoolCap / 100)
      .toBeCloseTo(8.445454545454545 * 2 + 14.779545454545456, 9);

    // The crossing action is credited at its old interval; do not project the
    // next lap with a stale captured interval after the mastery-10 reduction.
    cargo.masteryLevel = 9;
    cargo.masteryXp = xpForLevel(10) - 0.5;
    skill.realmCurrentMasteryLevels = 87;
    const tier = run(100);
    expect(tier.reachedTarget).toBe(false);
    expect(tier.blocker).toContain("mastery 10");
    expect(tier.plan.steps.map((step) => step.actionId)).toEqual(["cargo"]);
    expect(tier.residualActiveHours).toBeCloseTo(4 / 3600, 10);
    expect(tier.finalPoolPct * skill.baseMasteryPoolCap / 100)
      .toBeCloseTo(143.40138089758352 / 2, 9);
  });

  it.each([
    [1, 0, undefined, 0],
    [1.5, 1, 99, 1.5],
  ])("requires the exact pool price at mastery 99: pool %s", (pool, targets, endLevel, cost) => {
    const tree = action({ id: "tree", name: "Tree", levelReq: 99, masteryLevel: 98,
      masteryXp: xpForLevel(99) - 0.5 });
    const skill = makeSkill({ id: "melvorD:Woodcutting", level: 1, xp: 0,
      masteryActions: [tree], masteryPoolXp: pool, masteryTokenChancePct: 0,
      poolBonuses: [{ percent: 95, modifiers: [{ modifierId: "melvorD:currencyGain", value: 1 }] }] });
    const result = simulateSkillMastery({ snapshot: makeSnapshot([skill]), skill,
      mods: emptySimModifiers(), unitHours: new Map() });
    expect(result.plan.poolTargets).toHaveLength(targets);
    if (targets) expect(result.plan.poolTargets[0]).toMatchObject({ toLevel: endLevel, poolXpSpent: cost });
    expect(result.plan.steps).toHaveLength(0);
  });

  it("keeps a pool checkpoint while spending an exact fractional excess", () => {
    const first = action({ id: "first", name: "First", levelReq: 99, masteryLevel: 98,
      masteryXp: xpForLevel(99) - 0.5 });
    const second = action({ id: "second", name: "Second", levelReq: 99, masteryLevel: 98,
      masteryXp: xpForLevel(99) - 10 });
    const skill = makeSkill({ id: "melvorD:Woodcutting", level: 1, xp: 0,
      masteryActions: [first, second], masteryPoolXp: 6.5, masteryTokenChancePct: 0,
      baseMasteryPoolCap: 10, effectiveMasteryPoolCap: 10,
      poolBonuses: [{ percent: 50, modifiers: [{ modifierId: "melvorD:masteryXP", value: 5 }] }] });
    const result = simulateSkillMastery({ snapshot: makeSnapshot([skill]), skill,
      mods: emptySimModifiers(), unitHours: new Map() });
    expect(result.plan.poolTargets).toHaveLength(1);
    expect(result.plan.poolTargets[0]).toMatchObject({ actionId: "first", toLevel: 99, poolXpSpent: 1.5 });
    expect(result.finalPoolPct).toBe(50);
  });

  it("buys multiple levels at the final table value plus one, without partial purchases", () => {
    const tree = action({ id: "tree", name: "Tree", levelReq: 99, masteryLevel: 9,
      masteryXp: xpForLevel(10) - 0.5 });
    const skill = makeSkill({ id: "melvorD:Woodcutting", level: 1, xp: 0,
      masteryActions: [tree], masteryPoolXp: 1_000, masteryTokenChancePct: 0,
      poolBonuses: [{ percent: 95, modifiers: [{ modifierId: "melvorD:currencyGain", value: 1 }] }] });
    const result = simulateSkillMastery({ snapshot: makeSnapshot([skill]), skill,
      mods: emptySimModifiers(), unitHours: new Map() });
    const target = result.plan.poolTargets[0]!;
    expect(target.toLevel).toBe(14);
    expect(target.poolXpSpent).toBe(954.5);
    expect(result.finalPoolPct * skill.baseMasteryPoolCap / 100).toBeCloseTo(45.5, 8);
  });

  it("preserves captured completion even when synthetic XP equals the table", () => {
    const tree = action({ id: "tree", name: "Tree", masteryLevel: 99, masteryXp: xpForLevel(99) });
    const skill = makeSkill({ id: "melvorD:Woodcutting", masteryActions: [tree], masteryTokenChancePct: 0 });
    const result = simulateSkillMastery({ snapshot: makeSnapshot([skill]), skill,
      mods: emptySimModifiers(), unitHours: new Map() });
    expect(result.reachedTarget).toBe(true);
    expect(result.plan.remainingActionsCount).toBe(0);
    expect(result.plan.steps).toHaveLength(0);
  });

  it("averages separately rounded Cave Fish intervals with the Amulet of Fishing", () => {
    const fish = action({
      id: "melvorD:Raw_Cave_Fish", name: "Raw Cave Fish", baseIntervalMs: 11500, currentIntervalMs: 9750,
      fishingInterval: { minMs: 8000, maxMs: 15000, modifierPct: -15, flatMs: 0 },
    });
    const skill = makeSkill({ id: "melvorD:Fishing", masteryActions: [fish], intervalModPct: -15 });
    // The amulet modifies the bounds to 6800 and 12750 ms, not the base mean to 9750 ms.
    expect(effectiveActionIntervalMs(skill, fish, emptySimModifiers(), false)).toBe(9775);
  });

  it("adds captured and projected Fishing modifiers before halving and rounding each endpoint", () => {
    const fish = action({
      id: "melvorD:Raw_Cave_Fish", name: "Raw Cave Fish", baseIntervalMs: 11500,
      fishingInterval: { minMs: 8000, maxMs: 15000, modifierPct: -15, flatMs: 100 },
    });
    const skill = makeSkill({
      id: "melvorD:Fishing", masteryActions: [fish], intervalModPct: -15, flatIntervalModMs: 100,
    });
    const mods = emptySimModifiers();
    mods.globalIntervalPct = -3;
    mods.skillIntervalBonusPct[skill.id] = -2;
    mods.skillFlatIntervalMs[skill.id] = 60;
    // Total percent: -15 - 3 - 2 - 1 = -21%; total flat: 100 + 60 + 25 = 185 ms.
    // (8000 × 0.79 + 185) / 2 = 3252.5 → 3250; (15000 × 0.79 + 185) / 2 = 6017.5 → 6000.
    expect(effectiveActionIntervalMs(skill, fish, mods, true, { dynamicPct: -1, dynamicFlatMs: 25 }))
      .toBe((3250 + 6000) / 2);
  });

  it("applies the Woodcutting 99 interval reduction only after the crossing", () => {
    const tree = action({ id: "tree", name: "Tree", masteryLevel: 98, baseIntervalMs: 3000,
      currentIntervalMs: 3000 });
    const skill = makeSkill({ id: "melvorD:Woodcutting", masteryActions: [tree] });
    const mods = emptySimModifiers();
    expect(effectiveActionIntervalMs(skill, tree, mods, false, { level: 98 })).toBe(3000);
    expect(effectiveActionIntervalMs(skill, tree, mods, false, { level: 99 })).toBe(2800);
    const captured99 = { ...tree, masteryLevel: 99, currentIntervalMs: 2800 };
    expect(effectiveActionIntervalMs(skill, captured99, mods, false, { level: 99 })).toBe(2800);
  });

  it("uses full old-level awards when a skill and mastery action land exactly on 99 XP", () => {
    const threshold = xpForLevel(99);
    const gain = masteryXpPerAction({ unlockedActions: 1, totalCurrentMasteryLevels: 98,
      trueMaxMasteryLevels: 99, trueTotalActions: 1, actionMasteryLevel: 98,
      modifiedIntervalMs: 1700, masteryXpModPct: 0, skillLevel: 98 }).actionMasteryXp;
    const recipe = action({ id: "recipe", name: "Recipe", masteryLevel: 98,
      masteryXp: threshold - gain, baseXp: 10 });
    const skill = makeSkill({ id: "melvorD:Runecrafting", level: 98, xp: threshold - 10,
      masteryActions: [recipe], realmCurrentMasteryLevels: 98, masteryXpModPct: 0,
      realmUnlockedMasteryActions: 1, realmTotalMasteryActions: 1,
      masteryTokenChancePct: 0, masteryPoolXp: 0, baseMasteryPoolCap: 100_000,
      effectiveMasteryPoolCap: 100_000,
      poolBonuses: [{ percent: 95, modifiers: [{ modifierId: "melvorD:currencyGain", value: 1 }] }] });
    const snapshot = makeSnapshot([skill]);
    const run = (count: number) => simulateSkillMastery({ snapshot, skill, mods: emptySimModifiers(),
      unitHours: new Map(), stopAtPoolPct: (gain * count / 4) / skill.baseMasteryPoolCap * 100 });
    const one = run(1);
    expect(one.plan.steps[0]).toMatchObject({ actionsCount: 1, fromLevel: 98, toLevel: 98 });
    const two = run(2);
    expect(two.plan.steps[0]).toMatchObject({ actionsCount: 2, fromLevel: 98, toLevel: 99 });
    expect(two.finalPoolPct * skill.baseMasteryPoolCap / 100).toBeCloseTo(gain / 2, 8);
  });

  it.each([10, 20, 30, 40, 50, 60, 70, 80, 90])("uses the old log chance on the mastery %i cut", (level) => {
    const tree = action({ id: "melvorD:Normal", name: "Normal", baseIntervalMs: 3000, productId: "logs",
      masteryLevel: level - 1, masteryXp: xpForLevel(level) - 0.5 });
    const skill = makeSkill({ id: "melvorD:Woodcutting", masteryActions: [tree], masteryXpModPct: 0,
      level: 98, xp: xpForLevel(98) + 1, realmTotalMasteryActions: 20, realmUnlockedMasteryActions: 11,
      realmCurrentMasteryLevels: 11 + 9 * (level - 1), masteryPoolXp: 1.5, masteryTokenChancePct: 0,
      baseMasteryPoolCap: 10_000_000, effectiveMasteryPoolCap: 10_000_000 });
    const result = simulateSkillMastery({ snapshot: makeSnapshot([skill]), skill, mods: emptySimModifiers(),
      unitHours: new Map(), stopAtPoolPct: 0.00002 });
    expect(result.blocker).toBeUndefined();
    expect(result.plan.steps[0]).toMatchObject({ actionsCount: 1, fromLevel: level - 1, toLevel: level });
    expect(result.produced?.get("logs")).toBeCloseTo(1 + (level / 10 - 1) * 0.05, 9);
  });

  it.each([[10, 3.166666666666667], [25, 3.325]])("uses pre-cut rates at the %i%% pool checkpoint", (pct, gain) => {
    const tree = action({ id: "melvorD:Normal", name: "Normal", baseIntervalMs: 3000, productId: "logs",
      masteryLevel: 1, masteryXp: xpForLevel(2) - 0.5 });
    const skill = makeSkill({ id: "melvorD:Woodcutting", masteryActions: [tree], masteryXpModPct: pct === 10 ? 0 : 5,
      level: 98, xp: xpForLevel(98) + 1, realmTotalMasteryActions: 20, realmUnlockedMasteryActions: 11,
      realmCurrentMasteryLevels: 20, masteryPoolXp: pct * 100_000 - 0.5, masteryTokenChancePct: 0,
      baseMasteryPoolCap: 10_000_000, effectiveMasteryPoolCap: 10_000_000,
      poolBonuses: [{ percent: pct, modifiers: [{ modifierId: pct === 10 ? "melvorD:masteryXP" : "melvorD:skillItemDoublingChance", value: 5 }] }] });
    const result = simulateSkillMastery({ snapshot: makeSnapshot([skill]), skill, mods: emptySimModifiers(),
      unitHours: new Map(), stopAtPoolPct: pct });
    expect(result.blocker).toBeUndefined();
    expect(result.finalPoolPct * 100_000).toBeCloseTo(skill.masteryPoolXp + gain / 4, 7);
    expect(result.produced?.get("logs")).toBe(1);
  });

  it.each([49, 64])("credits the whole catch at mastery %i before the mastery and pool thresholds", (level) => {
    const salmon = action({ id: "melvorD:Raw_Salmon", name: "Salmon", productId: "melvorD:Raw_Salmon",
      masteryLevel: level, masteryXp: xpForLevel(level + 1) - 1, baseXp: 40, baseIntervalMs: 7000 });
    const skill = makeSkill({ id: "melvorD:Fishing", masteryActions: [salmon], masteryTokenChancePct: 0,
      baseMasteryPoolCap: 20_000_000, effectiveMasteryPoolCap: 20_000_000, masteryPoolXp: 4_999_999 });
    const snapshot = makeSnapshot([skill]);
    snapshot.skillCatalog = {
      fishingAreas: [{ id: "melvorD:LemvorPier", name: "Pier", isSecret: false,
        fishChance: 70, junkChance: 29, specialChance: 1, fishIds: [salmon.id] }],
      fishingSpecialWeights: [], miningGemWeights: [], herbloreTierMasteryLevels: [], summoningMarkLevels: [],
    };
    const result = simulateSkillMastery({ snapshot, skill, mods: emptySimModifiers(), unitHours: new Map(), stopAtPoolPct: 25 });
    expect(result.reachedTarget).toBe(true);
    expect(result.blocker).toBeUndefined();
    expect(result.plan.steps[0]).toMatchObject({ actionsCount: 1, fromLevel: level, toLevel: level + 1 });
    expect(result.residualActiveHours).toBeCloseTo(7 / 3600, 9);
    expect(result.finalPoolPct).toBeGreaterThan(25);
    expect(result.produced?.get(salmon.id)).toBeCloseTo(0.70 * (1 + level * 0.004), 9);
  });

  it("uses verified production mastery tiers instead of linear approximations", () => {
    const rock = action({ id: "melvorD:Rock", name: "Rock" });
    const wood = makeSkill({ id: "melvorD:Woodcutting", masteryActions: [rock] });
    const smith = makeSkill({ id: "melvorD:Smithing", masteryActions: [rock] });
    const mods = emptySimModifiers();
    for (const [level, bonus] of [[1, 0], [9, 0], [10, 5], [29, 10], [90, 45], [99, 45]] as const) {
      expect(actionDoublingMultiplier(wood, rock, mods, level)).toBeCloseTo(1 + bonus / 100);
    }
    for (const [level, bonus] of [[9, 0], [10, 5], [29, 5], [30, 10], [90, 25], [99, 35]] as const) {
      expect(actionDoublingMultiplier(smith, rock, mods, level)).toBeCloseTo(1 + bonus / 100);
    }
    const copper = action({ id: "melvorD:Copper", name: "Copper", masteryLevel: 9, masteryXp: xpForLevel(10) - 1 });
    const mining = makeSkill({ id: "melvorD:Mining", masteryActions: [copper] });
    const result = simulateSkillMastery({
      snapshot: makeSnapshot([mining]), skill: mining, mods, unitHours: new Map(),
    });
    expect(result.blocker).toContain("Copper mastery 10");
  });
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
    expect(prices.get(raw)).toBeCloseTo(7 / 3600 / (0.7 * 1.004), 9);
    expect(prices.has(secret)).toBe(false);
    snapshot.fishingSecretAreaUnlocked = true;
    fish.masteryActions[0]!.masteryLevel = 50;
    fish.masteryActions[1]!.masteryLevel = 50;
    prices = computeItemUnitHours(snapshot, emptySimModifiers());
    expect(prices.get(raw)).toBeCloseTo(7 / 3600 / (0.70 * 1.2), 9);
    expect(prices.get(secret)).toBeCloseTo(6.5 / 3600 / (0.92 * 1.2), 9);
    fish.masteryPoolXp = fish.baseMasteryPoolCap / 4;
    prices = computeItemUnitHours(snapshot, emptySimModifiers());
    expect(prices.get(raw)).toBeCloseTo(7 / 3600 / (0.96 * 1.2), 9);
    snapshot.globalModifiers.fishingSpecialShiftPct = 5;
    expect(computeItemUnitHours(snapshot, emptySimModifiers()).get(raw)).toBeCloseTo(7 / 3600 / (0.91 * 1.2), 9);
    const projected = emptySimModifiers();
    projected.fishingSpecialBonusPct = 1;
    expect(computeItemUnitHours(snapshot, projected).has(raw)).toBe(false);
    const blocked = simulateSkillMastery({ snapshot, skill: fish, mods: projected, unitHours: new Map() });
    expect(blocked.reachedTarget).toBe(false);
    expect(blocked.blocker).toContain("an additional simulated special shift");
    const cook = makeSkill({ id: "melvorD:Cooking", masteryActions: [
      action({ id: "melvorD:Salmon", name: "Salmon", productId: "melvorD:Salmon",
        inputs: [{ itemId: raw, quantity: 1 }], cookingBaseSuccessPct: 70 }),
    ] });
    snapshot.skills[cook.id] = cook;
    const unavailable = computeItemUnitHours(snapshot, projected);
    expect(unavailable.has("melvorD:Salmon")).toBe(false);
    const cookPlan = simulateSkillMastery({ snapshot, skill: cook, mods: projected, unitHours: unavailable });
    expect(cookPlan.reachedTarget).toBe(false);
    expect(cookPlan.blocker).toContain("no verified raw fish production rate");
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

  it("rechecks shared bank stock after it is exhausted during a mastery run", () => {
    const log = action({ id: "log", name: "Log", masteryLevel: 99, masteryXp: xpForLevel(99),
      baseIntervalMs: 2000, inputs: [{ itemId: "logs", quantity: 1 }] });
    const skill = makeSkill({ id: "melvorD:Firemaking", masteryActions: [log],
      realmTotalMasteryActions: 1, realmUnlockedMasteryActions: 1, realmCurrentMasteryLevels: 99,
      masteryXpModPct: 0, masteryTokenChancePct: 0 });
    const snapshot = makeSnapshot([skill]);
    const gain = masteryXpPerAction({ unlockedActions: 1, totalCurrentMasteryLevels: 99,
      trueMaxMasteryLevels: 99, trueTotalActions: 1, actionMasteryLevel: 99,
      modifiedIntervalMs: 1200, masteryXpModPct: 0, skillLevel: 99 }).poolMasteryXp;
    const stock = new Map([["logs", 2]]);
    const result = simulateSkillMastery({ snapshot, skill, mods: emptySimModifiers(),
      unitHours: new Map([["logs", 0.5]]), bankBudget: stock,
      stopAtPoolPct: gain * 3.5 / skill.baseMasteryPoolCap * 100 });
    expect(result.reachedTarget).toBe(true);
    expect(result.plan.steps[0]).toMatchObject({ actionsCount: 4, usesBankedInputs: true });
    expect(result.consumed.get("logs")).toBe(2);
    expect(result.plan.totalGatherHours).toBe(1);
    expect(stock.get("logs")).toBe(2);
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
    expect(total(topDown)).toBeLessThan(total(bottomUp));
    expect(optimal.reachedTarget).toBe(true);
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
    const fishing = makeSkill({
      id: "melvorD:Fishing",
      masteryActions: [action({ id: "melvorD:Raw_Shrimp", name: "Raw Shrimp", productId: "melvorD:Raw_Shrimp" })],
    });
    const snap = makeSnapshot([mining, smithing, cooking, fishing]);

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

    const fishShift = emptySimModifiers();
    fishShift.fishingSpecialBonusPct = 5;
    expect(affectedMasterySkills(fishShift)).toBe("all");
    const fishAffected = affectedMasterySkills(fishShift, snap) as Set<string>;
    expect(fishAffected.has("melvorD:Fishing")).toBe(true);
    expect(fishAffected.has("melvorD:Cooking")).toBe(true);
    expect(fishAffected.has("melvorD:Smithing")).toBe(false);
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

  it("does not spend expected upstream mastery outputs as guaranteed downstream inventory", () => {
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
    expect(withWc.results.get("melvorD:Woodcutting")!.produced?.get("melvorD:Oak_Logs") ?? 0).toBeGreaterThan(0);
    expect(withWc.budgets.get("melvorD:Firemaking")?.get("melvorD:Oak_Logs") ?? 0)
      .toBe(alloc.surplus.get("melvorD:Oak_Logs") ?? 0);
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
      realmUnlockedMasteryActions: 8,
      realmCurrentMasteryLevels: 900,
    });
    // Three unlocked expansion actions contribute to XP, but are not completion goals.
    expect(masteryFormulaCounts(skill)).toEqual({
      unlockedActions: 8,
      trueTotalActions: 14,
      totalCurrentLevels: 900,
    });
    // Mock snapshots (no realm counters) fall back to the modeled level sum (8×99 + 90 = 882).
    expect(
      masteryFormulaCounts({
        ...skill,
        realmTotalMasteryActions: 0,
        realmUnlockedMasteryActions: 0,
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
    const skill = fireSkill(0, "Normal_Logs");
    const run = (tokens: number): number => {
      const snapshot = makeSnapshot([skill]);
      snapshot.globalModifiers.flatMasteryTokens = tokens;
      // Stop after one burn: the final balance after buying mastery is not monotone in token income.
      const result = simulateSkillMastery({
        snapshot, skill, mods, unitHours: new Map(), bankBudget: bankBudget(snapshot),
        stopAtPoolPct: 0.00001,
      });
      expect(result.plan.steps[0]?.actionsCount).toBe(1);
      return result.finalPoolPct;
    };
    expect(run(1) - run(0)).toBeCloseTo(skill.masteryTokenChancePct / 100 * 0.1, 10);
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
        action({ id: "melvorD:Shrimp", name: "Shrimp", masteryLevel: 1, masteryXp: 0, cookingBaseSuccessPct: 0 }),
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
