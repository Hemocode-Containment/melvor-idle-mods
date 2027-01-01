import { describe, expect, it } from "vitest";
import { acceptsAgilityPair } from "./agility.ts";
import { BASE_SKILLS } from "./base-skills.ts";
import type { CurrentGpResult, CurrentGpRoute } from "./current-gp-comparison.ts";
import { buildCurrentMethods, finishSupplySearch, indexCurrentMethods, type CurrentMethods } from "./current-methods.ts";
import { createSupplyFrontierStats, type CurrentMethod } from "./current-method-model.ts";
import { xpForLevel } from "./rates.ts";
import {
  createSkillcapeAdviceSession,
  createSkillcapeAdviceJob,
  overviewSkillRows,
  type SkillcapeAdviceOptions,
  type SkillcapeAdviceSession,
} from "./skillcape-routes.ts";
import {
  affordableBatches,
  advanceClock,
  BoundedWorkingSet,
  copyLedger,
  createCapeLedger,
  routeResult,
  runActive,
  setTownshipClock,
  startHarvest,
} from "./skillcape-ledger.ts";
import {
  DEFAULT_ESTIMATOR_CONFIG,
  type AnalysisResult,
  type BaseItemSnapshot,
  type CapeTarget,
  type CompletionSnapshot,
  type MasteryActionSnapshot,
  type SkillSnapshot,
} from "./types.ts";
import type { RoutedUnlock, RoutedUnlockRequirement } from "./unlocks.ts";

const CRAFTING = "melvorD:Crafting";
const COOKING = "melvorD:Cooking";
const SMITHING = "melvorD:Smithing";
const FISHING = "melvorD:Fishing";
const TOWNSHIP = "melvorD:Township";
const THIEVING = "melvorD:Thieving";
const FARMING = "melvorD:Farming";
const MAX_CAPE = "melvorF:Max_Skillcape";

const NO_GP: CurrentGpResult = { comparison: { rows: [] } };

/** Minimal unlocked skill fixture with all neutral defaults populated. */
function makeSkill(
  id: string,
  name: string,
  overrides: Partial<SkillSnapshot> = {}
): SkillSnapshot {
  return {
    id,
    name,
    level: 1,
    virtualLevel: 1,
    xp: 0,
    unlocked: true,
    isCombat: false,
    hasMastery: true,
    masteryPoolXp: 0,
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

function makeAction(
  id: string,
  name: string,
  overrides: Partial<MasteryActionSnapshot> = {}
): MasteryActionSnapshot {
  return {
    id,
    name,
    levelReq: 1,
    masteryLevel: 1,
    masteryXp: 0,
    baseIntervalMs: 3_600_000,
    baseXp: 100,
    productQty: 1,
    inputs: [],
    ...overrides,
  };
}

function makeItem(
  id: string,
  options: { name?: string; sellsForGp?: number; bankQty?: number; gpCost?: number } = {}
): BaseItemSnapshot {
  return {
    id,
    name: options.name ?? id.replace(/^.*:/, "").replaceAll("_", " "),
    discovered: true,
    bankQty: options.bankQty ?? 0,
    equipped: false,
    sellsForGp: options.sellsForGp ?? 0,
    type: "Misc",
    category: "Misc",
    sources:
      options.gpCost === undefined
        ? []
        : [
            {
              kind: "shop",
              sourceId: "melvorD:Shop",
              sourceName: "Test Shop",
              probability: 1,
              quantity: 1,
              gpCost: options.gpCost,
            },
          ],
  };
}

function makeAllSkills(overrides: Record<string, Partial<SkillSnapshot>> = {}): Record<string, SkillSnapshot> {
  const skills: Record<string, SkillSnapshot> = {};
  for (const [id, name] of BASE_SKILLS) {
    skills[id] = makeSkill(id, name, {
      level: 99,
      virtualLevel: 99,
      xp: xpForLevel(99) + 1,
      isCombat:
        id === "melvorD:Attack" || id === "melvorD:Strength" || id === "melvorD:Defence" ||
        id === "melvorD:Hitpoints" || id === "melvorD:Ranged" || id === "melvorD:Magic" ||
        id === "melvorD:Prayer" || id === "melvorD:Slayer",
    });
  }
  for (const [id, patch] of Object.entries(overrides)) {
    const base = skills[id] ?? makeSkill(id, id.replace(/^.*:/, "").replaceAll("_", " "));
    skills[id] = { ...base, ...patch };
  }
  return skills;
}

function makeSnapshot(
  skills: Record<string, SkillSnapshot>,
  items: Record<string, BaseItemSnapshot> = {},
  overrides: Partial<CompletionSnapshot> = {}
): CompletionSnapshot {
  return {
    gamemodeId: "melvorD:Standard",
    gamemodeName: "Standard",
    isHardcore: false,
    isSupportedMode: true,
    hasExpansionsActive: false,
    gp: 0,
    slayerCoins: 0,
    skills,
    items,
    monsters: {},
    dungeons: {},
    pets: {},
    shopPurchasedIds: [],
    agilityBuiltObstacleIds: [],
    astrologyPurchasedLevels: {},
    summoningMarkCounts: {},
    unlockedSummoningSynergies: [],
    townshipTasksCompleted: 0,
    townshipBuildingCount: 0,
    farmingPlotCount: 0,
    currentProgress: {
      skillLevelsCurrent: 0,
      skillLevelsMax: 2376,
      masteryCurrent: 54945,
      masteryMax: 54945,
      itemsCurrent: 0,
      itemsMax: 1281,
      monstersCurrent: 0,
      monstersMax: 161,
      petsCurrent: 0,
      petsMax: 56,
      totalPercent: 0,
    },
    combat: {
      maxHitpoints: 1000,
      autoEatThresholdPct: 40,
      autoEatEfficiencyPct: 100,
      damageReductionPct: 0,
      attackIntervalMs: 1500,
      attackType: "melee",
      accuracy: 1000,
      minHit: 0,
      maxHit: 100,
      evasionMelee: 0,
      evasionRanged: 0,
      evasionMagic: 0,
      monsterRespawnMs: 3000,
      hasSlayerBypass: false,
      slayerAreaNegation: 0,
    },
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
      thievingStunAvoidancePct: 0,
      thievingAreaUniquePct: 0,
      flatMiningNodeHp: 0,
      noMiningNodeDamagePct: 0,
      noMiningNodeDamageOrePct: 0,
      noMiningNodeDamageEssencePct: 0,
      miningNodeRespawnIntervalPct: 0,
      summoningChargePreservationPct: 0,
    },
    ...overrides,
  } as unknown as CompletionSnapshot;
}

function fishingCatalog(...fishIds: string[]): NonNullable<CompletionSnapshot["skillCatalog"]> {
  return {
    fishingAreas: [{ id: "test:area", name: "Test area", isSecret: false,
      fishChance: 100, junkChance: 0, specialChance: 0, fishIds }],
    fishingSpecialWeights: [], miningGemWeights: [],
    herbloreTierMasteryLevels: [], summoningMarkLevels: [],
  };
}

function makeMethod(id: string, overrides: Partial<CurrentMethod> = {}): CurrentMethod {
  return {
    id,
    name: id,
    setup: [],
    leadSkillIds: [],
    hours: 1,
    lane: "active",
    xp: {},
    outputs: {},
    inputs: {},
    gp: 0,
    gpCost: 0,
    idleSafe: true,
    ...overrides,
  };
}

function gpResultFor(method: CurrentMethod, gpPerHour: number): CurrentGpResult {
  const supply = {
    steps: [{ method, batches: 1 }],
    activeHours: method.hours,
    passiveHours: 0,
    batchHours: method.hours,
    gp: method.gp,
    gpCost: method.gpCost,
    startingGp: 0,
    stock: {},
    xp: method.xp,
    idleSafe: method.idleSafe,
  };
  const route: CurrentGpRoute = {
    method,
    supply,
    pick: {
      name: method.name,
      gpPerHour,
      setup: [],
      leadSkillIds: method.leadSkillIds,
      skillIds: method.leadSkillIds,
    },
  };
  return {
    comparison: {
      active: route.pick,
      rows: [],
    },
    active: route,
  };
}

/** Full advice: the summary, then every unlocked skill's deep routes searched without a budget. */
function computeAdvice(
  snapshot: CompletionSnapshot,
  methods: CurrentMethods,
  config = DEFAULT_ESTIMATOR_CONFIG,
  gpResult: CurrentGpResult = NO_GP,
  options: SkillcapeAdviceOptions = { unlocks: [] }
) {
  const session = createSkillcapeAdviceSession(snapshot, methods, config, gpResult, options);
  const job = session.summary(options);
  job.stepBatch(Infinity);
  const advice = job.finalize();
  return {
    ...advice,
    skills: advice.skills.map((row) => {
      if (row.locked) return row;
      const deep = session.deepSearch(row.skillId, { now: () => 0 });
      for (;;) {
        while (deep.stepBatch(Infinity) === "running");
        const result = deep.finalize();
        if (result.deepSearch === "complete") return result;
        deep.resume();
      }
    }),
  };
}

/** Two unfinished Max skills with no supplies or unlocks, for deterministic route prefixes. */
function twoSkillMaxFixture() {
  const skills = makeAllSkills({
    [CRAFTING]: { level: 1, virtualLevel: 1, xp: 0 },
    [SMITHING]: { level: 1, virtualLevel: 1, xp: 0 },
  });
  const snapshot = makeSnapshot(skills, {}, { gp: 23_000_000 });
  const craft = makeMethod("custom:craft", {
    name: "Craft Widgets",
    leadSkillIds: [CRAFTING],
    hours: 1,
    xp: { [CRAFTING]: 2_000_000, [SMITHING]: 500_000 },
  });
  const smith = makeMethod("custom:smith", {
    name: "Smelt Bars",
    leadSkillIds: [SMITHING],
    hours: 1,
    xp: { [SMITHING]: 1_000_000 },
  });
  return { snapshot, methods: indexCurrentMethods(snapshot, [craft, smith]) };
}

function skillAdvice(advice: ReturnType<typeof computeAdvice>, skillId: string) {
  const row = advice.skills.find((entry) => entry.skillId === skillId);
  if (!row) throw new Error(`missing skill advice row ${skillId}`);
  return row;
}

function target(advice: ReturnType<typeof computeAdvice>, skillId: string, level: 99 | 120) {
  const row = skillAdvice(advice, skillId);
  const found = row.targets.find((entry) => entry.level === level);
  if (!found) throw new Error(`missing target ${skillId} ${level}`);
  return found;
}

/** Crafting fixture: A is slow at level 1, B unlocks at 40 and is four times faster per hour. */
function craftingFixture(options: { bankBars?: number; gp?: number; xp?: number; level?: number } = {}) {
  const level = options.level ?? 39;
  const xp = options.xp ?? (level === 1 ? 0 : xpForLevel(level) + 1);
  const slow = makeAction("melvorD:Test_Widget", "Test Widget", {
    levelReq: 1,
    baseIntervalMs: 3_600_000,
    baseXp: 1_000_000,
    productId: "melvorD:Widget",
    productQty: 1,
    inputs: [{ itemId: "melvorD:Bar", quantity: 1 }],
  });
  const fast = makeAction("melvorD:Fast_Widget", "Fast Widget", {
    levelReq: 40,
    baseIntervalMs: 1_800_000,
    baseXp: 2_000_000,
    productId: "melvorD:Widget",
    productQty: 1,
    inputs: [{ itemId: "melvorD:Bar", quantity: 1 }],
  });
  const skills = makeAllSkills({
    [CRAFTING]: { level, virtualLevel: level, xp, masteryActions: [slow, fast] },
  });
  const items = {
    "melvorD:Bar": makeItem("melvorD:Bar", { name: "Bar", bankQty: options.bankBars ?? 2, gpCost: 100, sellsForGp: 100 }),
    "melvorD:Widget": makeItem("melvorD:Widget", { name: "Widget", sellsForGp: 50 }),
  };
  return makeSnapshot(skills, items, { gp: options.gp ?? 100_000 });
}

describe("bounded stock overview", () => {
  it("shows actual reached and locked targets before any preview", () => {
    const snapshot = makeSnapshot(makeAllSkills({
      [COOKING]: { xp: xpForLevel(120) + 0.25, virtualLevel: 99 },
      [FISHING]: { unlocked: false, xp: xpForLevel(99) + 0.25, virtualLevel: 120 },
      [CRAFTING]: { level: 1, virtualLevel: 120, xp: 0 },
    }));
    const rows = overviewSkillRows(snapshot);

    expect(rows.map((row) => row.skillId)).toEqual(BASE_SKILLS.map(([id]) => id));
    expect(rows.find((row) => row.skillId === COOKING)).toMatchObject({
      reached: true, targets: [{ level: 99, reached: true }, { level: 120, reached: true }],
    });
    const fishing = rows.find((row) => row.skillId === FISHING)!;
    expect(fishing.summaryStopped).toBeUndefined();
    expect(fishing).toMatchObject({
      locked: true,
      targets: [
        { level: 99, reached: true },
        { level: 120, reached: false, fastest: { blockedBy: "Fishing is locked in this save." } },
      ],
    });
    expect(rows.find((row) => row.skillId === CRAFTING)).toMatchObject({ summaryStopped: true, targets: [] });
  });

  it("publishes later level 99s while the first combat skill and level 120s are still running", () => {
    const attackId = "melvorD:Attack";
    const snapshot = craftingFixture({ bankBars: 1, level: 98, xp: xpForLevel(99) - 1 });
    for (const [id] of BASE_SKILLS) {
      if (id !== CRAFTING) snapshot.skills[id]!.xp = xpForLevel(120) + 1;
    }
    Object.assign(snapshot.skills[attackId]!, { level: 1, virtualLevel: 1, xp: 0 });
    Object.assign(snapshot.skills[SMITHING]!, { level: 1, virtualLevel: 1, xp: 0 });
    const attack = makeMethod("custom:slow-attack", { leadSkillIds: [attackId], xp: { [attackId]: 10 } });
    const config = { ...DEFAULT_ESTIMATOR_CONFIG, routeDetours: false };
    const methods = indexCurrentMethods(snapshot, [...buildCurrentMethods(snapshot, config).candidates, attack]);
    const session = createSkillcapeAdviceSession(snapshot, methods, config, NO_GP);
    const work = session.overviewRoutes();
    const skill = (id: string) => session.overviewSkills().find((row) => row.skillId === id)!;

    for (let i = 0; i < 12 && skill(CRAFTING).targets.length === 0; i++) work.next();
    const first = skill(CRAFTING);
    expect(first.summaryStopped).toBe(true);
    expect(first.targets.map((target) => target.level)).toEqual([99]);
    expect(first.targets[0]?.currentStock).toMatchObject({ trainingHours: 0.5, prepHours: 0 });
    expect(first.targets[0]?.currentStock?.blockedBy).toBeUndefined();
    expect(skill(attackId).targets).toEqual([]);
    expect(skill(SMITHING).targets.map((target) => target.level)).toEqual([99]);
    expect(skill(SMITHING).targets[0]?.currentStock?.blockedBy).toMatch(/No .*method/);

    for (let i = 0; i < 256 && skill(CRAFTING).summaryStopped; i++) work.next();
    const finished = skill(CRAFTING);
    expect(finished.summaryStopped).toBeUndefined();
    expect(finished.targets.map((target) => target.level)).toEqual([99, 120]);
    expect(finished.targets[0]).toBe(first.targets[0]);
    expect(first.targets.map((target) => target.level)).toEqual([99]);
    expect(finished.targets[1]?.currentStock).toMatchObject({
      blockedBy: expect.stringMatching(/Restock Bar/),
      trainingHours: 0.5,
      elapsedHours: 0.5,
      prepHours: 0,
      steps: [expect.objectContaining({ kind: "train" })],
    });
  });
});

describe("skill training analysis", () => {
  function analyze(session: SkillcapeAdviceSession, skillId = CRAFTING) {
    const work = session.analysis({ kind: "skill", skillId });
    const snapshots = [];
    for (;;) {
      const step = work.next();
      if (step.done) return { snapshots, result: step.value };
      if (step.value) snapshots.push(step.value);
    }
  }

  it("shows one encounter rate without treating its expected XP as level progress", () => {
    const attack = "melvorD:Attack";
    const snapshot = makeSnapshot(makeAllSkills({ [attack]: { level: 98, virtualLevel: 98, xp: xpForLevel(99) - 100 } }), {});
    const fight = makeMethod("test:fight", {
      leadSkillIds: [attack], xp: { [attack]: 8 }, sourceKind: "monster",
      xpTransitionBlocker: "Per-hit awards unresolved.",
    });
    const methods = indexCurrentMethods(snapshot, [fight]);
    const session = createSkillcapeAdviceSession(snapshot, methods, DEFAULT_ESTIMATOR_CONFIG, NO_GP);
    const { result } = analyze(session, attack);
    if (result.kind !== "skill") throw new Error("Expected skill analysis");
    const target = result.targets[0]!;
    expect(target.stock.currentStock).toMatchObject({ blockedBy: fight.xpTransitionBlocker, steps: [], trainingHours: 0 });
    expect(target.stretches).toMatchObject([{ batches: 1, xpPerHour: 8 }]);
    expect(finishSupplySearch(methods.solve(fight, { batches: 20 }))[0]?.xp).toEqual({});
  });

  it("finishes an interrupted stock preview and publishes cumulative post-training comparisons without sourcing", () => {
    const snapshot = craftingFixture();
    const config = { ...DEFAULT_ESTIMATOR_CONFIG, routeDetours: false };
    const session = createSkillcapeAdviceSession(snapshot, buildCurrentMethods(snapshot, config), config, NO_GP);
    const overview = session.overviewRoutes();
    overview.next();
    const { snapshots, result } = analyze(session);
    expect(snapshots.map((value) => value.kind === "skill" && value.targets.map((entry) => entry.level)))
      .toEqual([[99], [99, 120]]);
    if (result.kind !== "skill" || snapshots[0]?.kind !== "skill") throw new Error("Expected skill analysis");
    expect(snapshots[0].targets).toHaveLength(1);
    const first = result.targets[0]!;
    expect(first.stock.currentStock).toMatchObject({ trainingHours: 1.5, prepHours: 0 });
    expect(first.stretches).toHaveLength(1);
    expect(first.stretches[0]).toMatchObject({
      name: expect.stringContaining("Fast Widget"),
      missing: [expect.objectContaining({ itemId: "melvorD:Bar" })],
      missingGp: 0,
      manual: false,
    });
    expect(first.stock.currentStock!.steps.every((step) => step.kind === "train")).toBe(true);
    expect(analyze(session).result).toEqual(result);
  });

  it("uses full starter and first-only requirements and peak GP for five batches", () => {
    const targetXp = xpForLevel(99) + 1;
    const snapshot = makeSnapshot(makeAllSkills({ [CRAFTING]: { level: 1, virtualLevel: 1, xp: 0 } }), {
      "test:starter": makeItem("test:starter", { bankQty: 1 }),
    });
    const method = makeMethod("test:consume", {
      leadSkillIds: [CRAFTING], xp: { [CRAFTING]: targetXp / 5 },
      inputs: { "test:starter": 0.5 },
      firstBatchInputs: { "test:starter": 1, "test:first-only": 3 },
      gpCost: 4, gp: 1,
    });
    const config = { ...DEFAULT_ESTIMATOR_CONFIG, routeDetours: false };
    const session = createSkillcapeAdviceSession(snapshot, indexCurrentMethods(snapshot, [method]), config, NO_GP);
    const { result } = analyze(session);
    if (result.kind !== "skill") throw new Error("Expected skill analysis");
    expect(result.targets[0]!.stretches).toEqual([expect.objectContaining({
      batches: 5, trainingHours: 5,
      missing: [{ itemId: "test:starter", quantity: 2 }, { itemId: "test:first-only", quantity: 3 }],
      missingGp: 16,
    })]);
  });

  it("reports GP-only deficits and no eligible methods, and skips reached targets", () => {
    const targetXp = xpForLevel(99) + 1;
    const snapshot = makeSnapshot(makeAllSkills({
      [CRAFTING]: { level: 1, virtualLevel: 1, xp: 0 },
      [COOKING]: { level: 1, virtualLevel: 1, xp: 0 },
      [FISHING]: { xp: xpForLevel(120) + 1, level: 99, virtualLevel: 120 },
    }), {}, { gp: 2 });
    const method = makeMethod("test:cash", {
      leadSkillIds: [CRAFTING], xp: { [CRAFTING]: targetXp }, gpCost: 5,
    });
    const config = { ...DEFAULT_ESTIMATOR_CONFIG, routeDetours: false };
    const session = createSkillcapeAdviceSession(snapshot, indexCurrentMethods(snapshot, [method]), config, NO_GP);
    const cash = analyze(session).result;
    const none = analyze(session, COOKING).result;
    const reached = analyze(session, FISHING).result;
    if (cash.kind !== "skill" || none.kind !== "skill" || reached.kind !== "skill") throw new Error("Expected skill analysis");
    expect(cash.targets[0]!.stretches[0]).toMatchObject({ missing: [], missingGp: 3, batches: 1 });
    expect(none.targets[0]).toMatchObject({ stretches: [], reason: expect.stringMatching(/No modeled/) });
    expect(reached.targets.map((target) => target.stock.reached)).toEqual([true, true]);
    expect(reached.targets.every((target) => target.stretches.length === 0)).toBe(true);
  });

  it("deduplicates safe winners and includes only a genuinely superior enabled manual method", () => {
    const snapshot = makeSnapshot(makeAllSkills({ [CRAFTING]: { level: 1, virtualLevel: 1, xp: 0 } }));
    const base = { leadSkillIds: [CRAFTING], inputs: { "test:missing": 1 } };
    const active = makeMethod("test:active", { ...base, xp: { [CRAFTING]: 20 } });
    const passive = makeMethod("test:passive", { ...base, lane: "passive", xp: { [CRAFTING]: 15 } });
    const manual = makeMethod("test:manual", { ...base, xp: { [CRAFTING]: 21 }, idleSafe: false });
    const config = { ...DEFAULT_ESTIMATOR_CONFIG, routeDetours: false, dailyUptimeHours: 12 };
    const run = (methods: CurrentMethod[], allowManualBossClears = true) => {
      const session = createSkillcapeAdviceSession(
        snapshot, indexCurrentMethods(snapshot, methods), { ...config, allowManualBossClears }, NO_GP
      );
      const result = analyze(session).result;
      if (result.kind !== "skill") throw new Error("Expected skill analysis");
      return result.targets[0]!.stretches.map((stretch) => stretch.methodId);
    };
    expect(run([active, passive, manual])).toEqual(["test:passive", "test:active", "test:manual"]);
    expect(run([active, manual], false)).toEqual(["test:active"]);
    expect(run([active, { ...manual, xp: { [CRAFTING]: 19 } }])).toEqual(["test:active"]);
    expect(run([manual])).toEqual(["test:manual"]);
  });
});

describe("training stretch supplies", () => {
  const bar = "melvorD:Test_Bar";
  const ore = "melvorD:Test_Ore";
  const token = "test:practice-token";
  const consume = "test:stretch";
  const config = { ...DEFAULT_ESTIMATOR_CONFIG, routeDetours: false };
  const goal = { kind: "supplies", skillId: CRAFTING, level: 99, methodId: consume } as const;

  function finish(work: Generator<AnalysisResult | undefined, AnalysisResult>) {
    for (;;) {
      const next = work.next();
      if (next.done) return next.value;
    }
  }

  function stockGap(session: SkillcapeAdviceSession) {
    const result = finish(session.analysis({ kind: "skill", skillId: CRAFTING }));
    if (result.kind !== "skill") throw new Error("Expected skill analysis");
    const handoff = result.targets.find((target) => target.level === goal.level)!;
    expect(handoff.stretches).toMatchObject([{ methodId: consume, batches: 1 }]);
    return handoff;
  }

  function supplies(session: SkillcapeAdviceSession) {
    const result = finish(session.analysis(goal));
    if (result.kind !== "supplies") throw new Error("Expected supply analysis");
    return result;
  }

  function fixture({
    inputs = { [bar]: 2 },
    items = {},
    suppliers = [],
    skillOverrides = {},
    gp = 0,
    gpCost = 0,
    gpResult = NO_GP,
    practice = false,
  }: {
    inputs?: Record<string, number>;
    items?: Record<string, BaseItemSnapshot>;
    suppliers?: CurrentMethod[];
    skillOverrides?: Record<string, Partial<SkillSnapshot>>;
    gp?: number;
    gpCost?: number;
    gpResult?: CurrentGpResult;
    practice?: boolean;
  } = {}) {
    const snapshot = makeSnapshot(makeAllSkills({
      [CRAFTING]: { level: 98, virtualLevel: 98, xp: xpForLevel(99) + 1 - (practice ? 200 : 100) },
      ...skillOverrides,
    }), { ...(practice ? { [token]: makeItem(token, { bankQty: 1 }) } : {}), ...items }, { gp });
    const consumer = makeMethod(consume, {
      name: "Consume stretch", leadSkillIds: [CRAFTING], xp: { [CRAFTING]: 100 }, inputs, gpCost,
    });
    const methods = [
      ...suppliers,
      ...buildCurrentMethods(snapshot, config).candidates,
      consumer,
    ];
    if (practice) methods.push(makeMethod("test:practice", {
      name: "Prior training", leadSkillIds: [CRAFTING], hours: 3,
      xp: { [CRAFTING]: 100 }, inputs: { [token]: 1 },
    }));
    return {
      snapshot,
      open: () => createSkillcapeAdviceSession(snapshot, indexCurrentMethods(snapshot, methods), config, gpResult),
    };
  }

  function barsFixture(shop = false) {
    return fixture({
      items: {
        [bar]: makeItem(bar, { name: "Bar", bankQty: 1, ...(shop ? { gpCost: 10 } : {}) }),
        [ore]: makeItem(ore, { name: "Ore", bankQty: 1 }),
      },
      gp: 100,
      practice: true,
      suppliers: [
        makeMethod("test:mine", { name: "Mine", outputs: { [ore]: 1 } }),
        makeMethod("test:smelt", { name: "Smelt", inputs: { [ore]: 2 }, outputs: { [bar]: 1 } }),
      ],
    });
  }

  it("prepares the exact two-bar stretch from its handoff, without replaying training", () => {
    const session = barsFixture().open();
    const handoff = stockGap(session);
    expect(handoff.stock.currentStock).toMatchObject({ elapsedHours: 3, trainingHours: 3, prepHours: 0 });
    expect(handoff.stretches[0]).toMatchObject({ missing: [{ itemId: bar, quantity: 1 }], trainingHours: 1 });
    expect(supplies(session).options).toMatchObject([{
      elapsedHours: 2, prepHours: 2, trainingHours: 0,
      steps: [
        { action: "Mine", hours: 1, startsAtHour: 0, kind: "supply" },
        { action: "Smelt", hours: 1, startsAtHour: 1, kind: "supply", supplies: ["2 × Ore"] },
      ],
    }]);
  });

  it("yields each validated option and resumes to the same ranked, independent preparations", () => {
    const { open, snapshot } = barsFixture(true);
    const session = open();
    const handoff = stockGap(session);
    const work = session.analysis(goal);
    let first = work.next();
    while (!first.done && first.value === undefined) first = work.next();
    if (first.done || first.value?.kind !== "supplies") throw new Error("Expected an intermediate supply option");
    const checkpoint = first.value;
    expect(checkpoint.options).toHaveLength(1);
    expect(checkpoint.options[0]!.steps.length).toBeGreaterThan(0);

    const resumed = finish(work);
    expect(resumed).toMatchObject({ kind: "supplies", options: [
      {
        elapsedHours: 0, trainingHours: 0,
        steps: [{ action: "Test Shop", startsAtHour: 0, kind: "supply", supplies: ["10 GP"] }],
      },
      {
        elapsedHours: 2, trainingHours: 0,
        steps: [
          { action: "Mine", startsAtHour: 0, hours: 1 },
          { action: "Smelt", startsAtHour: 1, hours: 1, supplies: ["2 × Ore"] },
        ],
      },
    ] });
    expect(checkpoint.options).toHaveLength(1);
    if (resumed.kind !== "supplies") throw new Error("Expected supply analysis");
    expect(resumed.options).toContainEqual(checkpoint.options[0]);
    const uninterrupted = open();
    stockGap(uninterrupted);
    expect(resumed).toEqual(supplies(uninterrupted));
    expect(stockGap(session)).toEqual(handoff);
    expect(supplies(session)).toEqual(resumed);
    expect([snapshot.items[bar]!.bankQty, snapshot.items[ore]!.bankQty, snapshot.items[token]!.bankQty, snapshot.gp])
      .toEqual([1, 1, 1, 100]);
  });

  it("credits both outputs of one shared preparation batch", () => {
    const flux = "test:flux";
    const session = fixture({
      items: { [ore]: makeItem(ore, { bankQty: 1 }), [flux]: makeItem(flux) },
      inputs: { [bar]: 1, [flux]: 1 },
      suppliers: [makeMethod("test:refine", {
        name: "Refine once", inputs: { [ore]: 1 }, outputs: { [bar]: 1, [flux]: 1 },
      })],
    }).open();
    expect(stockGap(session).stretches[0]!.missing).toEqual([
      { itemId: bar, quantity: 1 }, { itemId: flux, quantity: 1 },
    ]);
    expect(supplies(session).options).toMatchObject([{
      elapsedHours: 1, trainingHours: 0,
      steps: [{ action: "Refine once", kind: "supply", supplies: ["1 × Test Ore"] }],
    }]);
  });

  it("does not offer an input cycle that has no starter", () => {
    const session = fixture({
      inputs: { [bar]: 1 },
      suppliers: [
        makeMethod("test:recycle", { inputs: { [bar]: 1 }, outputs: { [ore]: 2 } }),
        makeMethod("test:smelt", { inputs: { [ore]: 1 }, outputs: { [bar]: 2 } }),
      ],
    }).open();
    stockGap(session);
    expect(supplies(session)).toEqual({
      kind: "supplies", options: [], reason: "No modeled source with this setup.",
    });
  });

  it("funds a GP-only stretch for just the shortfall and rejects it without a GP source", () => {
    const earn = makeMethod("test:earn", { name: "Earn GP", hours: 0.5, gp: 2 });
    const funded = fixture({
      inputs: {}, gp: 2, gpCost: 5, suppliers: [earn], gpResult: gpResultFor(earn, 4),
    }).open();
    expect(stockGap(funded).stretches[0]).toMatchObject({ missing: [], missingGp: 3 });
    expect(supplies(funded).options).toMatchObject([{
      elapsedHours: 1, trainingHours: 0, prepHours: 1,
      steps: [{ action: "Earn GP", startsAtHour: 0, hours: 1, kind: "supply" }],
    }]);
    const unfunded = fixture({ inputs: {}, gp: 2, gpCost: 5 }).open();
    stockGap(unfunded);
    expect(supplies(unfunded)).toMatchObject({ options: [], reason: "No modeled source with this setup." });
  });

  it("waits for a real passive harvest and uses its stock in the remaining preparation", () => {
    const seed = "test:seed";
    const crop = "test:crop";
    const session = fixture({
      inputs: { [bar]: 1 },
      items: { [seed]: makeItem(seed, { bankQty: 1 }) },
      practice: true,
      suppliers: [
        makeMethod("test:harvest", {
          name: "Harvest crop", leadSkillIds: [FARMING], hours: 2, activityHours: 0.25,
          lane: "passive", inputs: { [seed]: 1 }, outputs: { [crop]: 1 },
        }),
        makeMethod("test:extract", { name: "Extract bar", hours: 0.5, inputs: { [crop]: 1 }, outputs: { [bar]: 1 } }),
      ],
    }).open();
    expect(stockGap(session).stock.currentStock?.elapsedHours).toBe(3);
    expect(supplies(session).options).toMatchObject([{
      elapsedHours: 2.5, trainingHours: 0, prepHours: 0.75,
      steps: [
        { action: "Harvest crop", kind: "passive", hours: 2, startsAtHour: 0, supplies: ["1 × seed"] },
        { action: "Extract bar", kind: "supply", hours: 0.5, startsAtHour: 2, supplies: ["1 × test:crop"] },
      ],
    }]);
  });

  it("re-solves the remaining basket with the supplier unlocked at a rate boundary", () => {
    const session = fixture({
      inputs: { [bar]: 3 },
      skillOverrides: {
        [SMITHING]: {
          level: 1, virtualLevel: 1, xp: 0, hasMastery: false,
          masteryActions: [
            makeAction("melvorD:Slow_Test_Bar", "Slow bar", { productId: bar, baseXp: xpForLevel(2) + 0.25 }),
            makeAction("melvorD:Fast_Test_Bar", "Fast bar", { productId: bar, levelReq: 2, baseIntervalMs: 900_000 }),
          ],
        },
      },
    }).open();
    stockGap(session);
    expect(supplies(session).options[0]).toMatchObject({
      elapsedHours: 1.5, trainingHours: 0,
      steps: [
        { action: "Smithing: Slow bar", startsAtHour: 0, hours: 1 },
        { action: "Smithing: Fast bar", startsAtHour: 1, hours: 0.5 },
      ],
    });
  });
});

describe("skillcape routes", () => {
  it.each(["melvorD:Attack", "melvorD:Summoning", undefined])(
    "keeps encounter blockers for unfinished XP targets and full routes after a dungeon gate opens (%s)",
    (remaining) => {
      const gate = "melvorD:Gate";
      const target = "melvorD:Target";
      const attack = "melvorD:Attack";
      const skills = makeAllSkills(remaining ? {
        [remaining]: { level: 98, virtualLevel: 98, xp: xpForLevel(99) },
      } : {});
      const snapshot = makeSnapshot(skills, {}, {
        dungeons: { [gate]: { id: gate, name: "Gate", completions: 0, monsterIds: [], isGatekeeper: true } },
        monsters: { [target]: {
          id: target, name: "Target", combatLevel: 1, killCount: 0, isBoss: false, maxHitpoints: 20,
          attackType: "melee", maxHit: 0, attackIntervalMs: 3000, evasionMelee: 0, evasionRanged: 0,
          evasionMagic: 0, accuracy: 1, damageReductionPct: 0, slayerLevelReq: 1, inSlayerArea: true,
          slayerAreaRequiresDungeonId: gate, dropItems: [],
        } },
      });
      const config = DEFAULT_ESTIMATOR_CONFIG;
      const factory = createCapeLedger(snapshot, buildCurrentMethods(snapshot, config), config);
      const encounter = (projection: boolean) => {
        const state = factory.initial({ progression: projection, skipCompletedCombat: projection });
        state.clears[gate] = 1;
        for (const _ of factory.refresh(state)) { /* drain */ }
        expect(state.rate.snapshot.dungeons[gate]?.completions).toBe(1);
        return state.rate.methods.forSkill(attack).find((method) => method.sourceId === target);
      };
      const projected = encounter(true);
      const full = encounter(false);
      expect(full?.xpTransitionBlocker).toMatch(/level crossing/);
      if (remaining) expect(projected?.xpTransitionBlocker).toBe(full?.xpTransitionBlocker);
      else expect(projected).toBeUndefined();
    }
  );

  it("stops the with-stock preview at restock and does not include preparation", () => {
    const snapshot = craftingFixture();
    const methods = buildCurrentMethods(snapshot, DEFAULT_ESTIMATOR_CONFIG);
    const advice = computeAdvice(snapshot, methods);
    const target99 = target(advice, CRAFTING, 99);
    const preview = target99.currentStock!;
    expect(preview.blockedBy).toMatch(/Restock Bar/);
    expect(preview.steps.every((step) => step.kind === "train")).toBe(true);
    expect(preview.trainingHours).toBeCloseTo(1.5, 6);
    expect(preview.elapsedHours).toBeCloseTo(1.5, 6);
    expect(preview.steps.map((step) => step.action).join(" ")).toContain("Fast Widget");
  });

  it("includes preparation in the fastest route and reranks a faster recipe unlocked mid-route", () => {
    const snapshot = craftingFixture();
    const methods = buildCurrentMethods(snapshot, DEFAULT_ESTIMATOR_CONFIG);
    const advice = computeAdvice(snapshot, methods);
    const target99 = target(advice, CRAFTING, 99);
    const fastest = target99.fastest!;
    expect(fastest.blockedBy).toBeUndefined();
    const training = fastest.steps.filter((step) => step.kind === "train");
    expect(training.length).toBeGreaterThanOrEqual(2);
    expect(training[0]!.action).toContain("Test Widget");
    expect(training.slice(1).every((step) => step.action.includes("Fast Widget"))).toBe(true);
    expect(fastest.trainingHours).toBeCloseTo(4.5, 6);
    expect(fastest.elapsedHours).toBeCloseTo(4.5, 6);
    expect(fastest.steps.some((step) => step.kind === "supply" && step.action.includes("Shop"))).toBe(true);
    expect(fastest.steps.some((step) => step.supplies.some((entry) => entry.includes("Bar")))).toBe(true);
  });

  it("keeps 99 reached and projects the remaining 120 route from XP beyond 99", () => {
    const snapshot = craftingFixture({ level: 99, xp: xpForLevel(99) + 1 });
    const methods = buildCurrentMethods(snapshot, DEFAULT_ESTIMATOR_CONFIG);
    const advice = computeAdvice(snapshot, methods);
    const target99 = target(advice, CRAFTING, 99);
    expect(target99.reached).toBe(true);
    expect(target99.fastest).toBeUndefined();
    const target120 = target(advice, CRAFTING, 120);
    expect(target120.reached).toBe(false);
    expect(target120.fastest?.blockedBy).toBeUndefined();
    expect(target120.fastest!.elapsedHours).toBeGreaterThan(0);
    const training = target120.fastest!.steps.filter((step) => step.kind === "train");
    expect(training[0]!.fromLevel).toBe(99);
    expect(training.at(-1)!.toLevel).toBe(120);
  });

  it("Max shares one ledger, credits incidental XP, overlaps passive Township ticks, and purchases the cape", () => {
    const skills = makeAllSkills({
      [CRAFTING]: { level: 1, virtualLevel: 1, xp: 0 },
      [SMITHING]: { level: 1, virtualLevel: 1, xp: 0 },
    });
    const snapshot = makeSnapshot(skills, {}, { gp: 23_000_000 });
    const craftFast = makeMethod("custom:craft", {
      name: "Craft Widgets",
      leadSkillIds: [CRAFTING],
      hours: 1,
      xp: { [CRAFTING]: 2_000_000, [SMITHING]: 500_000 },
    });
    const smithTrain = makeMethod("custom:smith", {
      name: "Smelt Bars",
      leadSkillIds: [SMITHING],
      hours: 1,
      xp: { [SMITHING]: 1_000_000 },
    });
    const methods = indexCurrentMethods(snapshot, [craftFast, smithTrain]);
    const advice = computeAdvice(snapshot, methods);
    expect(advice.max.owned).toBe(false);
    expect(advice.max.purchaseGp).toBe(23_000_000);
    const route = advice.max.route;
    expect(route.blockedBy).toBeUndefined();
    expect(route.elapsedHours).toBeCloseTo(17, 6);
    expect(route.trainingHours).toBeCloseTo(17, 6);
    const craftStep = route.steps.find((step) => step.kind === "train" && step.action === "Craft Widgets");
    expect(craftStep?.hours).toBeCloseTo(7, 6);
    const smithStep = route.steps.find((step) => step.kind === "train" && step.action === "Smelt Bars");
    expect(smithStep?.hours).toBeCloseTo(10, 6);
    expect(route.steps.map((step) => step.action)).toEqual(["Craft Widgets", "Smelt Bars", "Buy Max Skillcape"]);
    expect(route.steps.at(-1)?.kind).toBe("purchase");
  });

  it("defers a concrete-blocked Max goal in waves until another goal reaches 99", () => {
    const blockedAction = makeAction("melvorD:Blocked_Widget", "Blocked Widget", {
      levelReq: 1,
      baseIntervalMs: 3_600_000,
      baseXp: 1_000_000,
      productId: "melvorD:Blocked_Widget",
      inputs: [{ itemId: "melvorD:Wave_Item", quantity: 1 }],
    });
    const trainBars = makeAction("melvorD:Train_Bars", "Train Bars", {
      levelReq: 1,
      baseIntervalMs: 3_600_000,
      baseXp: 500_000,
      productId: "melvorD:Train_Bars",
    });
    const dummySmithing = Array.from({ length: 49 }, (_, index) => (index + 1) * 2).map((level) =>
      makeAction(`melvorD:Bar_Gate_${level}`, `Bar Gate ${level}`, {
        levelReq: level,
        baseIntervalMs: 3_600_000,
        baseXp: 0,
        productId: "melvorD:Train_Bars",
      })
    );
    const waveSource = makeAction("melvorD:Wave_Source", "Wave Source", {
      levelReq: 99,
      baseIntervalMs: 3_600_000,
      baseXp: 1_000,
      productId: "melvorD:Wave_Item",
    });
    const catchFish = makeAction("melvorD:Catch_Fish", "Catch Fish", {
      levelReq: 1,
      baseIntervalMs: 3_600_000,
      baseXp: 1_000_000,
      productId: "melvorD:Fish_Product",
    });
    const skills = makeAllSkills({
      [CRAFTING]: { level: 1, virtualLevel: 1, xp: 0, masteryActions: [blockedAction] },
      [SMITHING]: {
        level: 1,
        virtualLevel: 1,
        xp: 0,
        masteryActions: [trainBars, ...dummySmithing, waveSource],
      },
      [FISHING]: { level: 1, virtualLevel: 1, xp: 0, masteryActions: [catchFish] },
    });
    const snapshot = makeSnapshot(skills, {
      "melvorD:Wave_Item": makeItem("melvorD:Wave_Item", { name: "Wave Item" }),
      "melvorD:Blocked_Widget": makeItem("melvorD:Blocked_Widget", { name: "Blocked Widget" }),
      "melvorD:Train_Bars": makeItem("melvorD:Train_Bars", { name: "Train Bars" }),
      "melvorD:Fish_Product": makeItem("melvorD:Fish_Product", { name: "Fish Product" }),
    }, { gp: 23_000_000, skillCatalog: fishingCatalog("melvorD:Catch_Fish") });
    const methods = buildCurrentMethods(snapshot, DEFAULT_ESTIMATOR_CONFIG);
    const advice = computeAdvice(snapshot, methods, DEFAULT_ESTIMATOR_CONFIG, NO_GP, { unlocks: [] });
    const route = advice.max.route;
    expect(route.blockedBy).toBeUndefined();
    expect(route.steps.map((step) => step.action)).toEqual([
      "Fishing: Catch Fish",
      ...Array.from({ length: 14 }, () => "Smithing: Train Bars"),
      "Smithing: Wave Source",
      "Crafting: Blocked Widget",
      "Buy Max Skillcape",
    ]);
  });

  it("raises only the GP shortfall for the Max Skillcape purchase", () => {
    const skills = makeAllSkills();
    const snapshot = makeSnapshot(skills, {}, { gp: 22_000_000, townshipPopulation: undefined });
    const gpMethod = makeMethod("custom:gp", {
      name: "Pickpocket",
      leadSkillIds: [THIEVING],
      hours: 1,
      gp: 1_000_000,
    });
    const methods = indexCurrentMethods(snapshot, [gpMethod]);
    const gpResult = gpResultFor(gpMethod, 1_000_000);
    const advice = computeAdvice(snapshot, methods, DEFAULT_ESTIMATOR_CONFIG, gpResult);
    const route = advice.max.route;
    expect(route.blockedBy).toBeUndefined();
    expect(route.elapsedHours).toBeCloseTo(1, 6);
    expect(route.prepHours).toBeCloseTo(1, 6);
    expect(route.steps.some((step) => step.kind === "supply" && step.action.includes("Pickpocket"))).toBe(true);
    expect(route.steps.at(-1)?.kind).toBe("purchase");
    expect(route.steps.at(-1)?.startsAtHour).toBeCloseTo(1, 6);
  });

  it("reports an equipped Max Skillcape as owned with no route", () => {
    const skills = makeAllSkills();
    const snap = makeSnapshot(skills, {
      [MAX_CAPE]: { ...makeItem(MAX_CAPE, { bankQty: 1 }), equipped: true },
    });
    const methods = indexCurrentMethods(snap, []);
    const advice = computeAdvice(snap, methods);
    expect(advice.max.owned).toBe(true);
    expect(advice.max.route.steps).toEqual([]);
    expect(advice.max.route.elapsedHours).toBe(0);
  });

  it("does not credit Township ticks without the saved clock and repair transitions", () => {
    const skills = makeAllSkills({
      [CRAFTING]: { level: 1, virtualLevel: 1, xp: 0 },
      [TOWNSHIP]: { level: 80, virtualLevel: 80, xp: xpForLevel(80) },
    });
    const action = makeAction("melvorD:Widget", "Widget", {
      levelReq: 1,
      baseIntervalMs: 3_600_000,
      baseXp: 2_000_000,
      productId: "melvorD:Widget",
      productQty: 1,
    });
    skills[CRAFTING]!.masteryActions = [action];
    const snapshot = makeSnapshot(skills, { "melvorD:Widget": makeItem("melvorD:Widget") }, {
      gp: 0,
      townshipPopulation: 400,
      townshipGpPerHour: 1200,
    });
    const methods = buildCurrentMethods(snapshot, DEFAULT_ESTIMATOR_CONFIG);
    const advice = computeAdvice(snapshot, methods);
    const fastest = target(advice, CRAFTING, 99).fastest!;
    expect(fastest.blockedBy).toBeUndefined();
    expect(fastest.elapsedHours).toBeCloseTo(7, 6);
    const town = fastest.steps.find((step) => step.skillId === TOWNSHIP);
    expect(town).toBeUndefined();
    expect(fastest.trainingHours).toBeCloseTo(7, 6);
  });

  it("reports missing Township population instead of fabricating Township XP", () => {
    const skills = makeAllSkills({
      [TOWNSHIP]: { level: 50, virtualLevel: 50, xp: xpForLevel(50) },
    });
    const snapshot = makeSnapshot(skills, {}, { gp: 0 });
    const methods = buildCurrentMethods(snapshot, DEFAULT_ESTIMATOR_CONFIG);
    const advice = computeAdvice(snapshot, methods);
    const townshipTarget = target(advice, TOWNSHIP, 99);
    expect(townshipTarget.fastest?.blockedBy).toContain("townshipPopulation");
    expect(townshipTarget.fastest?.elapsedHours).toBe(0);
  });

  it("ranks the highest training XP/h separately from the prep-inclusive fastest route", () => {
    const skills = makeAllSkills({
      [CRAFTING]: { level: 1, virtualLevel: 1, xp: 0 },
    });
    const snapshot = makeSnapshot(skills, {
      "melvorD:Bar": makeItem("melvorD:Bar", { name: "Bar" }),
    });
    const slow = makeMethod("custom:slow", {
      name: "Slow Craft",
      leadSkillIds: [CRAFTING],
      hours: 1,
      xp: { [CRAFTING]: 1_000_000 },
    });
    const fast = makeMethod("custom:fast", {
      name: "Fast Craft",
      leadSkillIds: [CRAFTING],
      hours: 0.5,
      xp: { [CRAFTING]: 1_200_000 },
      inputs: { "melvorD:Bar": 1 },
    });
    const barSource = makeMethod("custom:bar", {
      name: "Slow Bar Source",
      leadSkillIds: ["melvorD:Mining"],
      hours: 2,
      outputs: { "melvorD:Bar": 1 },
    });
    const methods = indexCurrentMethods(snapshot, [slow, fast, barSource]);
    const advice = computeAdvice(snapshot, methods);
    const target99 = target(advice, CRAFTING, 99);
    const fastest = target99.fastest!;
    const highestXp = target99.highestXp!;
    expect(fastest.blockedBy).toBeUndefined();
    expect(highestXp.blockedBy).toBeUndefined();
    expect(fastest.elapsedHours).toBeLessThan(highestXp.elapsedHours);
    expect(fastest.steps.some((step) => step.kind === "supply")).toBe(false);
    expect(highestXp.steps.some((step) => step.kind === "supply" && step.action === "Slow Bar Source")).toBe(true);
    expect(highestXp.trainingHours).toBeLessThan(fastest.trainingHours);
    expect(highestXp.prepHours).toBeGreaterThan(0);
  });

  it("offers a manual route only when it is strictly faster or no safe route exists", () => {
    const skills = makeAllSkills({
      [CRAFTING]: { level: 1, virtualLevel: 1, xp: 0 },
    });
    const snapshot = makeSnapshot(skills);
    const unsafe = makeMethod("custom:unsafe", {
      name: "Risky Craft",
      leadSkillIds: [CRAFTING],
      hours: 1,
      xp: { [CRAFTING]: 2_000_000 },
      idleSafe: false,
      manualReason: "Manual eating required",
    });
    const safe = makeMethod("custom:safe", {
      name: "Safe Craft",
      leadSkillIds: [CRAFTING],
      hours: 1,
      xp: { [CRAFTING]: 1_000_000 },
    });
    const manualAdvice = computeAdvice(snapshot, indexCurrentMethods(snapshot, [safe, unsafe]));
    const manualTarget = target(manualAdvice, CRAFTING, 99);
    expect(manualTarget.manual).toBeDefined();
    expect(manualTarget.manual!.elapsedHours).toBeLessThan(manualTarget.fastest!.elapsedHours);
    expect(manualTarget.manual!.steps.some((step) => step.manual)).toBe(true);

    const disabled = computeAdvice(
      snapshot,
      indexCurrentMethods(snapshot, [safe, unsafe]),
      { ...DEFAULT_ESTIMATOR_CONFIG, allowManualBossClears: false }
    );
    expect(target(disabled, CRAFTING, 99).manual).toBeUndefined();

    const tied = makeMethod("custom:tied", {
      name: "Tied Risky Craft",
      leadSkillIds: [CRAFTING],
      hours: 1,
      xp: { [CRAFTING]: 1_000_000 },
      idleSafe: false,
    });
    const tiedAdvice = computeAdvice(snapshot, indexCurrentMethods(snapshot, [safe, tied]));
    expect(target(tiedAdvice, CRAFTING, 99).manual).toBeUndefined();

    const onlyUnsafe = computeAdvice(snapshot, indexCurrentMethods(snapshot, [unsafe]));
    const onlyTarget = target(onlyUnsafe, CRAFTING, 99);
    expect(onlyTarget.fastest?.blockedBy).toContain("manual");
    expect(onlyTarget.manual).toBeDefined();
    expect(onlyTarget.manual?.blockedBy).toBeUndefined();
  });

  /** Crafting can trade two hours of Smithing for a persistent XP bonus. */
  function craftingDetourFixture(usesShopSupplies = false) {
    const skills = makeAllSkills({
      [CRAFTING]: { level: 1, virtualLevel: 1, xp: 0 },
      [SMITHING]: { level: 1, virtualLevel: 1, xp: 0 },
    });
    const parts = "melvorD:Parts";
    const inputs = usesShopSupplies ? [{ itemId: parts, quantity: 1 }] : [];
    const craftAction = makeAction("melvorD:Widget", "Widget", {
      levelReq: 1,
      baseIntervalMs: 3_600_000,
      baseXp: 1_300_000,
      productId: "melvorD:Widget",
      productQty: 1,
      inputs,
    });
    const smithAction = makeAction("melvorD:Bar", "Bar", {
      levelReq: 1,
      baseIntervalMs: 3_600_000,
      baseXp: 42,
      productId: "melvorD:Bar",
      productQty: 1,
      inputs,
    });
    skills[CRAFTING]!.masteryActions = [craftAction];
    skills[SMITHING]!.masteryActions = [smithAction];
    const items: Record<string, BaseItemSnapshot> = usesShopSupplies ? { [parts]: makeItem(parts, { gpCost: 1 }) } : {};
    const snapshot = makeSnapshot(skills, items, { gp: usesShopSupplies ? 24_000_000 : 23_000_000 });
    const methods = buildCurrentMethods(snapshot, DEFAULT_ESTIMATOR_CONFIG);
    const detour = (bonusPct: number): RoutedUnlock => ({
      id: `test-detour-${bonusPct}`,
      name: `Crafting Insight ${bonusPct}%`,
      setup: ["Smithing Level 2"],
      conflictGroup: "test-detour",
      skillIds: [CRAFTING],
      prerequisites: [{ kind: "level", skillId: SMITHING, level: 2 }],
      applyModifiers: (mods) => {
        mods.skillXpBonusPct[CRAFTING] = (mods.skillXpBonusPct[CRAFTING] ?? 0) + bonusPct;
      },
    });
    return { snapshot, methods, detour };
  }

  it("uses a two-hour detour that saves three hours and rejects a two-hour tie", () => {
    const { snapshot, methods, detour } = craftingDetourFixture();
    const baseline = computeAdvice(snapshot, methods);
    const baseFastest = target(baseline, CRAFTING, 99).fastest!;
    expect(baseFastest.elapsedHours).toBeCloseTo(11, 6);

    const options = { unlocks: [detour(100)], now: () => 0 };
    const accepted = computeAdvice(snapshot, methods, DEFAULT_ESTIMATOR_CONFIG, NO_GP, options);
    const acceptedFastest = target(accepted, CRAFTING, 99).fastest!;
    expect(acceptedFastest.blockedBy).toBeUndefined();
    expect(acceptedFastest.elapsedHours).toBeCloseTo(8, 6);
    expect(acceptedFastest.trainingHours).toBeCloseTo(6, 6);
    expect(acceptedFastest.prepHours).toBeCloseTo(2, 6);
    expect(acceptedFastest.steps.some((step) => step.kind === "unlock")).toBe(true);

    const rejected = computeAdvice(snapshot, methods, DEFAULT_ESTIMATOR_CONFIG, NO_GP, { unlocks: [detour(25)] });
    const rejectedFastest = target(rejected, CRAFTING, 99).fastest!;
    expect(rejectedFastest.elapsedHours).toBeCloseTo(baseFastest.elapsedHours, 6);
    expect(rejectedFastest.steps.some((step) => step.kind === "unlock")).toBe(false);

    expect(accepted.max.route.blockedBy).toBeUndefined();
    expect(accepted.max.searchStopped).toBeUndefined();
    expect(accepted.max.route.steps.some((step) => step.kind === "unlock" && step.action === detour(100).name)).toBe(true);
  });

  it("reports properly nested Max timing without changing the route", () => {
    const { snapshot, methods, detour } = craftingDetourFixture();
    const options = { unlocks: [detour(100)], now: () => 0 };
    const expected = createSkillcapeAdviceSession(snapshot, methods, DEFAULT_ESTIMATOR_CONFIG, NO_GP, options)
      .searchMax().finalize();
    const open: string[] = [];
    const regions = new Set<string>();
    const nested = new Set<string>();
    const observed = createSkillcapeAdviceSession(snapshot, methods, DEFAULT_ESTIMATOR_CONFIG, NO_GP, {
      ...options,
      onStage(stage, detail) {
        if (stage !== "max-timing-start" && stage !== "max-timing-end") return;
        expect(typeof detail).toBe("string");
        if (stage === "max-timing-end") {
          expect(open.pop()).toBe(detail);
        } else {
          if (open.length) nested.add(`${open.at(-1)}:${detail}`);
          regions.add(detail as string);
          open.push(detail as string);
        }
      },
    }).searchMax().finalize();
    expect(observed).toEqual(expected);
    expect(regions).toEqual(new Set(["acquisition", "refresh", "forecast"]));
    expect(nested).toEqual(new Set(["acquisition:refresh", "forecast:refresh"]));
    expect(open).toEqual([]);
  });

  it("collects supply frontier work only inside dedicated Max forecasts", () => {
    const { snapshot, methods, detour } = craftingDetourFixture(true);
    const options = { unlocks: [detour(100)], now: () => 0 };
    const stats = createSupplyFrontierStats();
    const other = createSkillcapeAdviceSession(snapshot, methods, DEFAULT_ESTIMATOR_CONFIG, NO_GP, {
      ...options, maxForecastFrontierStats: stats,
    });
    other.summary().finalize();
    const deep = other.deepSearch(CRAFTING);
    expect(deep.stepBatch(Infinity)).toBe("done");
    expect(stats).toEqual(createSupplyFrontierStats());

    let started = 0;
    let candidates = 0;
    const observed = createSkillcapeAdviceSession(snapshot, methods, DEFAULT_ESTIMATOR_CONFIG, NO_GP, {
      ...options,
      maxForecastFrontierStats: stats,
      onStage(stage, detail) {
        if (detail !== "forecast") return;
        if (stage === "max-timing-start") started = stats.candidateCount;
        if (stage === "max-timing-end") candidates += stats.candidateCount - started;
      },
    }).searchMax().finalize();
    expect(candidates).toBeGreaterThan(0);
    expect(stats.candidateCount).toBe(candidates);
    const unobserved = createSkillcapeAdviceSession(snapshot, methods, DEFAULT_ESTIMATOR_CONFIG, NO_GP, options)
      .searchMax().finalize();
    expect(observed).toEqual(unobserved);
  });

  it("preserves the committed Max prefix when a no-effect detour hits a budget cut", () => {
    const { snapshot, methods, detour } = craftingDetourFixture();
    let clock = 0;
    let continuations = 0;
    const cut = createSkillcapeAdviceSession(
      snapshot,
      methods,
      { ...DEFAULT_ESTIMATOR_CONFIG, searchBudgetMs: 100 },
      NO_GP,
      {
        unlocks: [detour(0)],
        now: () => clock,
        onStage: (stage) => {
          if (stage === "max-continuation" && ++continuations === 2) clock += 1_000;
        },
      }
    ).searchMax().finalize();
    expect(cut.max.searchStopped).toBe("safe");
    expect(cut.max.route.blockedBy).toBeUndefined();
    expect(cut.max.route.steps).toEqual([]);
    expect(cut.max.route.elapsedHours).toBe(0);
    expect(continuations).toBe(2);
  });

  it("keeps the same Crafting routes with competing detours and after warming the session with Max", () => {
    const { snapshot, methods, detour } = craftingDetourFixture();
    const sessionFor = (unlocks: RoutedUnlock[]) =>
      createSkillcapeAdviceSession(snapshot, methods, DEFAULT_ESTIMATOR_CONFIG, NO_GP, { unlocks, now: () => 0 });
    const searchCrafting = (session: SkillcapeAdviceSession) => {
      const deep = session.deepSearch(CRAFTING);
      expect(deep.stepBatch(Infinity)).toBe("done");
      return deep.finalize().targets;
    };

    const single = searchCrafting(sessionFor([detour(100)]));
    const session = sessionFor([detour(0), detour(25), detour(100)]);
    const cold = searchCrafting(session);
    expect(cold.map(({ level }) => level)).toEqual([99, 120]);
    expect(single[0]!.fastest?.elapsedHours).toBeCloseTo(8, 6);
    expect(cold[0]!.fastest).toEqual(single[0]!.fastest);

    const { max } = session.searchMax().finalize();
    expect(max.searchStopped).toBeUndefined();
    expect(max.route.blockedBy).toBeUndefined();
    expect(searchCrafting(session)).toEqual(cold);
  });

  it("disables an otherwise worthwhile explicit detour without changing the supplies route", () => {
    const { snapshot, methods, detour } = craftingDetourFixture();
    const unlocks = [detour(100)];
    const baseline = target(computeAdvice(snapshot, methods), CRAFTING, 99);
    const enabled = target(
      computeAdvice(snapshot, methods, DEFAULT_ESTIMATOR_CONFIG, NO_GP, { unlocks }),
      CRAFTING,
      99
    );
    const disabled = target(
      computeAdvice(snapshot, methods, { ...DEFAULT_ESTIMATOR_CONFIG, routeDetours: false }, NO_GP, { unlocks }),
      CRAFTING,
      99
    );

    expect(enabled.fastest!.elapsedHours).toBeLessThan(baseline.fastest!.elapsedHours);
    expect(disabled.fastest).toEqual(baseline.fastest);
    expect(baseline.currentStock).toBeDefined();
    expect(disabled.currentStock).toEqual(baseline.currentStock);
  });

  it("accepts two successive compatible detours and records why their setup was kept", () => {
    const skills = makeAllSkills({
      [CRAFTING]: { level: 1, virtualLevel: 1, xp: 0 },
      [SMITHING]: { level: 1, virtualLevel: 1, xp: 0 },
    });
    skills[CRAFTING]!.masteryActions = [makeAction("melvorD:Widget", "Widget", {
      levelReq: 1,
      baseIntervalMs: 3_600_000,
      baseXp: 1_300_000,
      productId: "melvorD:Widget",
      productQty: 1,
    })];
    skills[SMITHING]!.masteryActions = [makeAction("melvorD:Bar", "Bar", {
      levelReq: 1,
      baseIntervalMs: 3_600_000,
      baseXp: 42,
      productId: "melvorD:Bar",
      productQty: 1,
    })];
    const snapshot = makeSnapshot(skills);
    const methods = buildCurrentMethods(snapshot, DEFAULT_ESTIMATOR_CONFIG);
    const detour = (id: string, name: string, bonusPct: number): RoutedUnlock => {
      const unlock: RoutedUnlock = {
        id,
        name,
        setup: ["Smithing Level 2"],
        conflictGroup: id,
        skillIds: [CRAFTING],
        prerequisites: [{ kind: "level", skillId: SMITHING, level: 2 }],
        applyModifiers: (mods) => {
          mods.skillXpBonusPct[CRAFTING] = (mods.skillXpBonusPct[CRAFTING] ?? 0) + bonusPct;
        },
      };
      return unlock;
    };
    const first = detour("detour-one", "Crafting Insight One", 100);
    const second = detour("detour-two", "Crafting Insight Two", 50);
    const single = target(
      computeAdvice(snapshot, methods, DEFAULT_ESTIMATOR_CONFIG, NO_GP, { unlocks: [first] }),
      CRAFTING,
      99
    ).fastest!;
    const accepted = target(
      computeAdvice(snapshot, methods, DEFAULT_ESTIMATOR_CONFIG, NO_GP, { unlocks: [first, second] }),
      CRAFTING,
      99
    ).fastest!;
    expect(accepted.blockedBy).toBeUndefined();
    expect(accepted.elapsedHours).toBeLessThan(single.elapsedHours - 1e-6);
    const unlocks = accepted.steps.filter((step) => step.kind === "unlock");
    expect(unlocks).toHaveLength(2);
    expect(new Set(unlocks.map((step) => step.action))).toEqual(new Set([first.name, second.name]));
    expect(unlocks.every((step) => /detour preparation/.test(step.reason) && /saves|makes/.test(step.reason))).toBe(true);
    expect(accepted.steps.some((step) => /Prepare prerequisites for a training detour/.test(step.reason))).toBe(true);
  });

  it("rescues a blocked baseline with a shop-purchased detour instead of reporting its blocker", () => {
    const cookAction = makeAction("melvorD:Test_Stew", "Test Stew", {
      levelReq: 1,
      baseIntervalMs: 3_600_000,
      baseXp: 20_000_000,
      productId: "melvorD:Test_Stew",
      productQty: 1,
      category: "melvorD:TestKitchen",
      successChancePct: 70.6,
      cookingBaseSuccessPct: 70,
    });
    const smithAction = makeAction("melvorD:Bar", "Bar", {
      levelReq: 1,
      baseIntervalMs: 3_600_000,
      baseXp: 42,
      productId: "melvorD:Bar",
      productQty: 1,
    });
    const skills = makeAllSkills({
      [COOKING]: { level: 1, virtualLevel: 1, xp: 0, masteryActions: [cookAction] },
      [SMITHING]: { level: 1, virtualLevel: 1, xp: 0, masteryActions: [smithAction] },
    });
    const snapshot = makeSnapshot(skills, {
      "melvorD:Test_Stew": makeItem("melvorD:Test_Stew"),
      "melvorD:Bar": makeItem("melvorD:Bar"),
    }, {
      skillCatalog: {
        fishingAreas: [],
        fishingSpecialWeights: [],
        miningGemWeights: [],
        herbloreTierMasteryLevels: [],
        summoningMarkLevels: [],
      },
      shopCatalog: [{
        id: "shop:test-kitchen",
        name: "Test Kitchen",
        gpCost: 0,
        scCost: 0,
        itemCosts: [],
        containsItemIds: [],
        modifiers: [{ modifierId: "melvorD:perfectCookChance", value: 1, categoryId: "melvorD:TestKitchen" }],
      }],
    });
    const methods = buildCurrentMethods(snapshot, DEFAULT_ESTIMATOR_CONFIG);
    const baseline = target(computeAdvice(snapshot, methods), COOKING, 99).fastest!;
    expect(baseline.blockedBy).toBeDefined();

    const rescue: RoutedUnlock = {
      id: "unlock-test-kitchen",
      name: "Unlock Test Kitchen",
      setup: ["Smithing Level 2", "Buy Test Kitchen"],
      conflictGroup: "unlock-test-kitchen",
      skillIds: [COOKING],
      prerequisites: [{ kind: "level", skillId: SMITHING, level: 2 }],
      effects: [{ kind: "shopPurchase", purchaseId: "shop:test-kitchen" }],
      applyModifiers: (mods) => {
        mods.skillXpBonusPct[COOKING] = (mods.skillXpBonusPct[COOKING] ?? 0) + 100;
      },
    };
    const accepted = target(
      computeAdvice(snapshot, methods, DEFAULT_ESTIMATOR_CONFIG, NO_GP, { unlocks: [rescue] }),
      COOKING,
      99
    ).fastest!;
    expect(accepted.blockedBy).toBeUndefined();
    expect(accepted.elapsedHours).toBeGreaterThan(0);
    const unlock = accepted.steps.find((step) => step.kind === "unlock");
    expect(unlock).toMatchObject({ action: rescue.name, supplies: rescue.setup });
    expect(unlock?.reason).toMatch(/previously blocked route .* possible/);
    expect(accepted.steps.some((step) => step.kind === "supply" && /Prepare prerequisites for a training detour/.test(step.reason))).toBe(true);
  });

  it("pays GP prerequisites once before funding detour supplies, whether banked or newly earned", () => {
    const build = (gp: number) => {
      const craftAction = makeAction("melvorD:Costly_Widget", "Expensive Craft", {
        levelReq: 1,
        baseIntervalMs: 3_600_000,
        baseXp: 7_000_000,
        productId: "melvorD:Widget",
        productQty: 1,
        inputs: [{ itemId: "melvorD:Costly_Input", quantity: 1 }],
      });
      const skills = makeAllSkills({
        [CRAFTING]: { level: 1, virtualLevel: 1, xp: 0, masteryActions: [craftAction] },
      });
      const snapshot = makeSnapshot(skills, {
        "melvorD:Costly_Input": makeItem("melvorD:Costly_Input", { name: "Costly Input", gpCost: 5_000_000 }),
        "melvorD:Widget": makeItem("melvorD:Widget", { name: "Widget" }),
      }, { gp });
      const gpMethod = makeMethod("custom:gp", {
        name: "Pickpocket",
        leadSkillIds: [THIEVING],
        hours: 1,
        gp: 1_000_000,
      });
      const skillMethods = buildCurrentMethods(snapshot, DEFAULT_ESTIMATOR_CONFIG);
      const methods = indexCurrentMethods(snapshot, [...skillMethods.candidates, gpMethod]);
      const detour: RoutedUnlock = {
        id: "costly-detour",
        name: "Costly Crafting Insight",
        setup: ["2,000,000 GP"],
        conflictGroup: "costly-detour",
        skillIds: [CRAFTING],
        prerequisites: [{ kind: "gp", quantity: 2_000_000 }],
        applyModifiers: (mods) => {
          mods.skillXpBonusPct[CRAFTING] = (mods.skillXpBonusPct[CRAFTING] ?? 0) + 100;
        },
      };
      const gpResult = gpResultFor(gpMethod, 1_000_000);
      const baseline = target(computeAdvice(snapshot, methods, DEFAULT_ESTIMATOR_CONFIG, gpResult), CRAFTING, 99).fastest!;
      const accepted = target(
        computeAdvice(snapshot, methods, DEFAULT_ESTIMATOR_CONFIG, gpResult, { unlocks: [detour] }),
        CRAFTING,
        99
      ).fastest!;
      let baselineGpHours = 0;
      let acceptedGpHours = 0;
      for (const step of baseline.steps) {
        if (step.kind === "supply" && step.action.includes("Pickpocket")) baselineGpHours += step.hours;
      }
      for (const step of accepted.steps) {
        if (step.kind === "supply" && step.action.includes("Pickpocket")) acceptedGpHours += step.hours;
      }
      return { baseline, accepted, detour, baselineGpHours, acceptedGpHours };
    };

    const banked = build(6_000_000);
    expect(banked.baseline.blockedBy).toBeUndefined();
    expect(banked.accepted.blockedBy).toBeUndefined();
    expect(banked.accepted.steps.some((step) => step.kind === "unlock" && step.action === banked.detour.name)).toBe(true);
    expect(banked.baselineGpHours).toBeCloseTo(4, 6);
    expect(banked.acceptedGpHours).toBeCloseTo(1, 6);
    expect(banked.accepted.elapsedHours).toBeCloseTo(2, 6);

    const earned = build(0);
    expect(earned.accepted.blockedBy).toBeUndefined();
    expect(earned.accepted.steps.some((step) => step.kind === "unlock" && step.action === earned.detour.name)).toBe(true);
    expect(earned.baselineGpHours).toBeCloseTo(10, 6);
    expect(earned.acceptedGpHours).toBeCloseTo(7, 6);
    expect(earned.accepted.elapsedHours).toBeCloseTo(8, 6);
  });

  it("keeps cached prerequisite prefixes isolated between competing detour branches", () => {
    const skills = makeAllSkills({
      [CRAFTING]: { level: 1, virtualLevel: 1, xp: 0 },
      [SMITHING]: { level: 1, virtualLevel: 1, xp: 0 },
      [FISHING]: { level: 1, virtualLevel: 1, xp: 0 },
    });
    skills[CRAFTING]!.masteryActions = [makeAction("melvorD:Widget", "Widget", {
      levelReq: 1,
      baseIntervalMs: 3_600_000,
      baseXp: 1_300_000,
      productId: "melvorD:Widget",
      productQty: 1,
    })];
    skills[SMITHING]!.masteryActions = [makeAction("melvorD:Bar", "Bar", {
      levelReq: 1,
      baseIntervalMs: 3_600_000,
      baseXp: 42,
      productId: "melvorD:Bar",
      productQty: 1,
    })];
    skills[FISHING]!.masteryActions = [makeAction("melvorD:Test_Fish", "Test Fish", {
      levelReq: 1,
      baseIntervalMs: 3_600_000,
      baseXp: 100,
      productId: "melvorD:Fish",
      productQty: 1,
    })];
    const snapshot = makeSnapshot(skills, {
      "melvorD:Widget": makeItem("melvorD:Widget"),
      "melvorD:Bar": makeItem("melvorD:Bar"),
      "melvorD:Fish": makeItem("melvorD:Fish"),
    }, { skillCatalog: fishingCatalog("melvorD:Test_Fish") });
    const methods = buildCurrentMethods(snapshot, DEFAULT_ESTIMATOR_CONFIG);
    const branch = (id: string, name: string, level: number, bonusPct: number): RoutedUnlock => {
      const unlock: RoutedUnlock = {
        id,
        name,
        setup: ["Fishing Level 2", `Smithing Level ${level}`],
        conflictGroup: id,
        skillIds: [CRAFTING],
        prerequisites: [
          { kind: "level", skillId: FISHING, level: 2 },
          { kind: "level", skillId: SMITHING, level },
        ],
        applyModifiers: (mods) => {
          mods.skillXpBonusPct[CRAFTING] = (mods.skillXpBonusPct[CRAFTING] ?? 0) + bonusPct;
        },
      };
      return unlock;
    };
    const shallow = branch("branch-one", "Shallow Crafting Insight", 2, 100);
    const deeper = branch("branch-two", "Deep Crafting Insight", 3, 1_000);
    const onlyDeeper = target(
      computeAdvice(snapshot, methods, DEFAULT_ESTIMATOR_CONFIG, NO_GP, { unlocks: [deeper] }),
      CRAFTING,
      99
    ).fastest!;
    const competing = target(
      computeAdvice(snapshot, methods, DEFAULT_ESTIMATOR_CONFIG, NO_GP, { unlocks: [shallow, deeper] }),
      CRAFTING,
      99
    ).fastest!;
    expect(onlyDeeper.blockedBy).toBeUndefined();
    expect(competing.blockedBy).toBeUndefined();
    expect(competing.elapsedHours).toBeCloseTo(onlyDeeper.elapsedHours, 6);
    expect(competing.prepHours).toBeCloseTo(onlyDeeper.prepHours, 6);
    expect(competing.steps.filter((step) => step.kind === "unlock").map((step) => step.action)).toEqual([deeper.name]);
  });

  it("uses transitive bank inputs for preparation without letting unrelated stock change the route", () => {
    const skills = makeAllSkills({
      [CRAFTING]: { level: 1, virtualLevel: 1, xp: 0 },
      [SMITHING]: { level: 1, virtualLevel: 1, xp: 0 },
    });
    const snapshot = makeSnapshot(skills, {
      "melvorD:Ore": makeItem("melvorD:Ore", { name: "Ore", bankQty: 1 }),
      "melvorD:Bar": makeItem("melvorD:Bar", { name: "Bar" }),
      "melvorD:Logs": makeItem("melvorD:Logs", { name: "Logs", bankQty: 500 }),
    });
    const craft = makeMethod("custom:craft", {
      name: "Widget Craft",
      leadSkillIds: [CRAFTING],
      hours: 1,
      xp: { [CRAFTING]: 7_000_000 },
      inputs: { "melvorD:Bar": 1 },
    });
    const smelt = makeMethod("custom:smelt", {
      name: "Bar Smelt",
      leadSkillIds: [SMITHING],
      hours: 2,
      inputs: { "melvorD:Ore": 1 },
      outputs: { "melvorD:Bar": 1 },
    });
    const mine = makeMethod("custom:mine", {
      name: "Ore Mine",
      leadSkillIds: [SMITHING],
      hours: 1,
      outputs: { "melvorD:Ore": 1 },
    });
    const methods = indexCurrentMethods(snapshot, [craft, smelt, mine]);
    const advice = computeAdvice(snapshot, methods);
    const fastest = target(advice, CRAFTING, 99).fastest!;
    expect(fastest.blockedBy).toBeUndefined();
    expect(fastest.trainingHours).toBeCloseTo(2, 6);
    expect(fastest.prepHours).toBeCloseTo(5, 6);
    expect(fastest.elapsedHours).toBeCloseTo(7, 6);
    expect(fastest.steps.some((step) => step.kind === "supply" && step.action.includes("Ore Mine"))).toBe(true);
  });

  it("honors exact first-batch inputs and does not claim a finished route from partial stock", () => {
    const xpTarget = xpForLevel(99);
    const action = makeAction("melvorD:Preserved_Widget", "Preserved Widget", {
      levelReq: 1,
      baseIntervalMs: 3_600_000,
      baseXp: xpTarget / 2 + 1,
      productId: "melvorD:Widget",
      productQty: 1,
      inputs: [{ itemId: "melvorD:Bar", quantity: 1 }],
    });
    const skills = makeAllSkills({
      [CRAFTING]: {
        level: 1,
        virtualLevel: 1,
        xp: 0,
        preservationPct: 50,
        masteryActions: [action],
      },
    });
    const items = {
      "melvorD:Bar": makeItem("melvorD:Bar", { name: "Bar", bankQty: 1, gpCost: 100 }),
      "melvorD:Widget": makeItem("melvorD:Widget", { name: "Widget" }),
    };
    const snapshot = makeSnapshot(skills, items, { gp: 1000 });
    const methods = buildCurrentMethods(snapshot, DEFAULT_ESTIMATOR_CONFIG);
    const advice = computeAdvice(snapshot, methods);
    const target99 = target(advice, CRAFTING, 99);
    const preview = target99.currentStock!;
    expect(preview.blockedBy).toMatch(/Restock Bar/);
    expect(preview.steps.length).toBe(1);
    expect(preview.trainingHours).toBeCloseTo(1, 6);
    expect(target99.fastest?.blockedBy).toBeUndefined();
    expect(target99.fastest!.trainingHours).toBeCloseTo(2, 6);
  });

  it("earns only the upfront GP shortfall before spending it on supplies", () => {
    const skills = makeAllSkills({
      [CRAFTING]: { level: 1, virtualLevel: 1, xp: 0 },
    });
    const snapshot = makeSnapshot(skills, {
      "melvorD:Costly_Input": makeItem("melvorD:Costly_Input", { name: "Costly Input", gpCost: 5_000_000 }),
    }, { gp: 2_000_000 });
    const craft = makeMethod("custom:craft", {
      name: "Expensive Craft",
      leadSkillIds: [CRAFTING],
      hours: 1,
      xp: { [CRAFTING]: 20_000_000 },
      inputs: { "melvorD:Costly_Input": 1 },
    });
    const gpMethod = makeMethod("custom:gp", {
      name: "Pickpocket",
      leadSkillIds: [THIEVING],
      hours: 1,
      gp: 1_000_000,
    });
    const methods = indexCurrentMethods(snapshot, [craft, gpMethod]);
    const advice = computeAdvice(snapshot, methods, DEFAULT_ESTIMATOR_CONFIG, gpResultFor(gpMethod, 1_000_000));
    const fastest = target(advice, CRAFTING, 99).fastest!;
    expect(fastest.blockedBy).toBeUndefined();
    expect(fastest.elapsedHours).toBeCloseTo(4, 6);
    expect(fastest.prepHours).toBeCloseTo(3, 6);
    expect(fastest.trainingHours).toBeCloseTo(1, 6);
    const gpStep = fastest.steps.find((step) => step.kind === "supply" && step.action.includes("Pickpocket"));
    expect(gpStep?.hours).toBeCloseTo(3, 6);
  });

  it("blocks uncertain Township ticks in Max and reports a blocked source instead of fabricating", () => {
    const skills = makeAllSkills({
      [CRAFTING]: { level: 1, virtualLevel: 1, xp: 0 },
      [TOWNSHIP]: { level: 98, virtualLevel: 98, xp: xpForLevel(99) - 2800 },
    });
    const action = makeAction("melvorD:Widget", "Widget", {
      levelReq: 1,
      baseIntervalMs: 3_600_000,
      baseXp: 2_000_000,
      productId: "melvorD:Widget",
      productQty: 1,
    });
    skills[CRAFTING]!.masteryActions = [action];
    const snapshot = makeSnapshot(skills, { "melvorD:Widget": makeItem("melvorD:Widget") }, {
      gp: 23_000_000,
      townshipPopulation: 400,
      townshipGpPerHour: 0,
    });
    const methods = buildCurrentMethods(snapshot, DEFAULT_ESTIMATOR_CONFIG);
    const advice = computeAdvice(snapshot, methods);
    const route = advice.max.route;
    expect(route.blockedBy).toContain("valid active timer");
    const townshipStep = route.steps.find((step) => step.skillId === TOWNSHIP && step.kind === "passive");
    expect(townshipStep).toBeUndefined();
    expect(route.steps.some((step) => step.action === "Buy Max Skillcape")).toBe(false);

    const blockedSnapshot = makeSnapshot(makeAllSkills({
      [CRAFTING]: { level: 1, virtualLevel: 1, xp: 0 },
    }), {
      "melvorD:Bar": makeItem("melvorD:Bar", { name: "Bar" }),
    });
    blockedSnapshot.skills[CRAFTING]!.masteryActions = [
      makeAction("melvorD:Needs_Bar", "Needs Bar", {
        baseIntervalMs: 3_600_000,
        baseXp: 1_000_000,
        inputs: [{ itemId: "melvorD:Bar", quantity: 1 }],
      }),
    ];
    const blockedMethods = buildCurrentMethods(blockedSnapshot, DEFAULT_ESTIMATOR_CONFIG);
    const blocked = computeAdvice(blockedSnapshot, blockedMethods);
    const blockedTarget = target(blocked, CRAFTING, 99).fastest!;
    expect(blockedTarget.blockedBy).toContain("melvorD:Bar");
    expect(blockedTarget.elapsedHours).toBe(0);
  });

  it("consumes the default routed unlock job without changing route invariants", () => {
    const snapshot = craftingFixture();
    const methods = buildCurrentMethods(snapshot, DEFAULT_ESTIMATOR_CONFIG);
    const advice = computeAdvice(snapshot, methods, DEFAULT_ESTIMATOR_CONFIG, NO_GP, {});
    const fastest = target(advice, CRAFTING, 99).fastest!;
    expect(fastest.blockedBy).toBeUndefined();
    expect(fastest.trainingHours).toBeCloseTo(4.5, 6);
  });

  it("replays a beneficial detour on the shared Max ledger and skips unsupported gates", () => {
    const skills = makeAllSkills({
      [CRAFTING]: { level: 1, virtualLevel: 1, xp: 0 },
    });
    const action = makeAction("melvorD:Widget", "Widget", {
      levelReq: 1,
      baseIntervalMs: 3_600_000,
      baseXp: 1_300_000,
      productId: "melvorD:Widget",
      productQty: 1,
    });
    skills[CRAFTING]!.masteryActions = [action];
    const snapshot = makeSnapshot(skills, { "melvorD:Widget": makeItem("melvorD:Widget") }, { gp: 23_000_000 });
    const methods = buildCurrentMethods(snapshot, DEFAULT_ESTIMATOR_CONFIG);
    const beneficial: RoutedUnlock = {
      id: "max-detour",
      name: "Shared Crafting Insight",
      setup: ["Smithing Level 2"],
      conflictGroup: "max-detour",
      skillIds: [CRAFTING],
      prerequisites: [{ kind: "level", skillId: SMITHING, level: 2 }],
      applyModifiers: (mods) => {
        mods.skillXpBonusPct[CRAFTING] = (mods.skillXpBonusPct[CRAFTING] ?? 0) + 100;
      },
    };
    const acceptedAdvice = computeAdvice(snapshot, methods, DEFAULT_ESTIMATOR_CONFIG, NO_GP, { unlocks: [beneficial] });
    expect(acceptedAdvice.max.route.blockedBy).toBeUndefined();
    expect(acceptedAdvice.max.route.elapsedHours).toBeCloseTo(6, 6);
    expect(acceptedAdvice.max.route.steps.some((step) => step.kind === "unlock")).toBe(true);

    const unsupported: RoutedUnlock = {
      ...beneficial,
      id: "max-unsupported",
      name: "Unsupported Mark Gate",
      prerequisites: [{ kind: "mark", familiarId: "melvorF:Leprechaun", count: 1 }],
    };
    const skippedAdvice = computeAdvice(snapshot, methods, DEFAULT_ESTIMATOR_CONFIG, NO_GP, { unlocks: [unsupported] });
    expect(skippedAdvice.max.route.blockedBy).toBeUndefined();
    expect(skippedAdvice.max.route.elapsedHours).toBeCloseTo(11, 6);
    expect(skippedAdvice.max.route.steps.some((step) => step.kind === "unlock")).toBe(false);

    const noDetours = computeAdvice(
      snapshot, methods, { ...DEFAULT_ESTIMATOR_CONFIG, routeDetours: false }, NO_GP,
      { unlocks: [beneficial] }
    );
    expect(noDetours.max.route).toEqual(skippedAdvice.max.route);
  });

  it("reports the exact Max Skillcape GP shortfall when no GP route exists", () => {
    const skills = makeAllSkills();
    const snapshot = makeSnapshot(skills, {}, { gp: 22_000_000 });
    const methods = indexCurrentMethods(snapshot, []);
    const advice = computeAdvice(snapshot, methods);
    expect(advice.max.route.blockedBy).toContain("1,000,000 GP");
    expect(advice.max.route.blockedBy).toContain("Max Skillcape");
    expect(advice.max.route.steps.some((step) => step.kind === "purchase")).toBe(false);
  });

  it("stops Max at a work-time budget with only the committed prefix, separate from blocked and unlimited routes", () => {
    const { snapshot, methods } = twoSkillMaxFixture();
    const baseline = computeAdvice(snapshot, methods);
    expect(baseline.max.route.blockedBy).toBeUndefined();
    expect(baseline.max.searchStopped).toBeUndefined();
    expect(baseline.max.route.steps.some((step) => step.kind === "purchase")).toBe(true);

    let clock = 0;
    let commits = 0;
    const partial = computeAdvice(
      snapshot,
      methods,
      { ...DEFAULT_ESTIMATOR_CONFIG, searchBudgetMs: 100 },
      NO_GP,
      {
        unlocks: [],
        now: () => clock,
        onStage: (stage) => {
          if (stage === "max-commit" && ++commits === 2) clock += 1_000;
        },
      }
    );
    expect(partial.max.searchStopped).toBe("safe");
    expect(partial.max.route.blockedBy).toBeUndefined();
    expect(partial.max.route.steps.length).toBeGreaterThan(0);
    expect(partial.max.route.steps.length).toBeLessThan(baseline.max.route.steps.length);
    expect(partial.max.route.steps).toEqual(baseline.max.route.steps.slice(0, partial.max.route.steps.length));
    expect(partial.max.route.steps.some((step) => step.kind === "purchase")).toBe(false);
    expect(partial.max.route.elapsedHours).toBeLessThan(baseline.max.route.elapsedHours);
    expect(partial.max.manual).toBeUndefined();

    let unlimitedClock = 0;
    let unlimitedCommits = 0;
    const unlimited = computeAdvice(
      snapshot,
      methods,
      { ...DEFAULT_ESTIMATOR_CONFIG, searchBudgetMs: Infinity },
      NO_GP,
      {
        unlocks: [],
        now: () => unlimitedClock,
        onStage: (stage) => {
          if (stage === "max-commit" && ++unlimitedCommits === 2) unlimitedClock += 1_000;
        },
      }
    );
    expect(unlimited.max).toEqual(baseline.max);
    expect(unlimited.max.searchStopped).toBeUndefined();

    const blockedSnapshot = makeSnapshot(makeAllSkills(), {}, { gp: 22_000_000 });
    const blocked = computeAdvice(
      blockedSnapshot,
      indexCurrentMethods(blockedSnapshot, []),
      { ...DEFAULT_ESTIMATOR_CONFIG, searchBudgetMs: 100 },
      NO_GP,
      { unlocks: [], now: () => 0 }
    );
    expect(blocked.max.searchStopped).toBeUndefined();
    expect(blocked.max.route.blockedBy).toContain("1,000,000 GP");
  });

  it("surfaces only committed detour progress when Max search runs out of budget", () => {
    const skills = makeAllSkills({
      [CRAFTING]: { level: 1, virtualLevel: 1, xp: 0 },
      [SMITHING]: { level: 1, virtualLevel: 1, xp: 0 },
    });
    skills[CRAFTING]!.masteryActions = [
      makeAction("melvorD:Widget", "Widget", {
        baseIntervalMs: 3_600_000,
        baseXp: 1_300_000,
        productId: "melvorD:Widget",
      }),
    ];
    skills[SMITHING]!.masteryActions = [
      makeAction("melvorD:Smith_Bar", "Smith Bar", {
        baseIntervalMs: 3_600_000,
        baseXp: 1_000_000,
        productId: "melvorD:Bar",
      }),
    ];
    const snapshot = makeSnapshot(skills, {
      "melvorD:Widget": makeItem("melvorD:Widget"),
      "melvorD:Bar": makeItem("melvorD:Bar"),
    }, { gp: 23_000_000 });
    const methods = buildCurrentMethods(snapshot, DEFAULT_ESTIMATOR_CONFIG);
    const beneficial: RoutedUnlock = {
      id: "max-budget-detour",
      name: "Shared Crafting Insight",
      setup: ["Smithing Level 2"],
      conflictGroup: "max-budget-detour",
      skillIds: [CRAFTING],
      prerequisites: [{ kind: "level", skillId: SMITHING, level: 2 }],
      applyModifiers: (mods) => {
        mods.skillXpBonusPct[CRAFTING] = (mods.skillXpBonusPct[CRAFTING] ?? 0) + 100;
      },
    };
    const full = computeAdvice(snapshot, methods, DEFAULT_ESTIMATOR_CONFIG, NO_GP, { unlocks: [beneficial] });
    expect(full.max.route.blockedBy).toBeUndefined();
    expect(full.max.route.steps.some((step) => step.kind === "unlock" && step.action === beneficial.name)).toBe(true);

    let uncommittedClock = 0;
    let continuations = 0;
    const uncommitted = createSkillcapeAdviceSession(
      snapshot,
      methods,
      { ...DEFAULT_ESTIMATOR_CONFIG, searchBudgetMs: 100 },
      NO_GP,
      {
        unlocks: [beneficial],
        now: () => uncommittedClock,
        onStage: (stage) => {
          if (stage === "max-continuation" && ++continuations === 2) {
            uncommittedClock += 1_000;
          }
        },
      }
    ).searchMax().finalize();
    expect(uncommitted.max.searchStopped).toBe("safe");
    expect(uncommitted.max.route.blockedBy).toBeUndefined();
    expect(uncommitted.max.route.steps).toEqual([]);
    expect(uncommitted.max.route.elapsedHours).toBe(0);
    const searchCommitted = () => {
      let committedClock = 0;
      return createSkillcapeAdviceSession(
        snapshot,
        methods,
        { ...DEFAULT_ESTIMATOR_CONFIG, searchBudgetMs: 100 },
        NO_GP,
        {
          unlocks: [beneficial],
          now: () => committedClock,
          onStage: (stage) => {
            if (stage === "max-commit") committedClock += 1_000;
          },
        }
      ).searchMax().finalize();
    };
    const committed = searchCommitted();
    expect(committed.max.searchStopped).toBe("safe");
    expect(committed.max.route.blockedBy).toBeUndefined();
    expect(committed.max.route.steps.some((step) => step.kind === "unlock" && step.action === beneficial.name)).toBe(true);
    expect(committed.max.route.steps.some((step) => step.kind === "train" && step.skillId === SMITHING)).toBe(true);
    expect(committed.max.route.steps.some((step) => step.kind === "purchase")).toBe(false);
  });

  it("keeps owned and purchase-only Max routes out of the search budget", () => {
    const skills = makeAllSkills();
    const ownedSnapshot = makeSnapshot(skills, {
      [MAX_CAPE]: { ...makeItem(MAX_CAPE, { bankQty: 1 }), equipped: true },
    });
    let ownedClockReads = 0;
    let ownedInMax = false;
    const owned = computeAdvice(
      ownedSnapshot,
      indexCurrentMethods(ownedSnapshot, []),
      { ...DEFAULT_ESTIMATOR_CONFIG, searchBudgetMs: 0 },
      NO_GP,
      {
        unlocks: [],
        onStage: (stage) => { if (stage === "max-safe-start") ownedInMax = true; },
        now: () => { if (ownedInMax) ownedClockReads += 1; return 0; },
      }
    );
    expect(owned.max.owned).toBe(true);
    expect(owned.max.searchStopped).toBeUndefined();
    expect(ownedClockReads).toBe(0);

    const purchaseSnapshot = makeSnapshot(skills, {}, { gp: 23_000_000 });
    let purchaseClockReads = 0;
    let purchaseInMax = false;
    const purchase = computeAdvice(
      purchaseSnapshot,
      indexCurrentMethods(purchaseSnapshot, []),
      { ...DEFAULT_ESTIMATOR_CONFIG, searchBudgetMs: 0 },
      NO_GP,
      {
        unlocks: [],
        onStage: (stage) => { if (stage === "max-safe-start") purchaseInMax = true; },
        now: () => { if (purchaseInMax) purchaseClockReads += 1; return 0; },
      }
    );
    expect(purchase.max.searchStopped).toBeUndefined();
    expect(purchase.max.route.blockedBy).toBeUndefined();
    expect(purchase.max.route.steps).toHaveLength(1);
    expect(purchase.max.route.steps[0]).toMatchObject({ kind: "purchase", action: "Buy Max Skillcape" });
    expect(purchase.max.route.elapsedHours).toBe(0);
    expect(purchaseClockReads).toBe(0);
  });

  it("retains the completed safe Max route when optional manual work runs out of budget", () => {
    const skills = makeAllSkills({
      [CRAFTING]: { level: 1, virtualLevel: 1, xp: 0 },
    });
    const snapshot = makeSnapshot(skills, {}, { gp: 23_000_000 });
    const safe = makeMethod("custom:safe", {
      name: "Safe Craft",
      leadSkillIds: [CRAFTING],
      hours: 1,
      xp: { [CRAFTING]: 1_000_000 },
    });
    const unsafe = makeMethod("custom:unsafe", {
      name: "Risky Craft",
      leadSkillIds: [CRAFTING],
      hours: 1,
      xp: { [CRAFTING]: 2_000_000 },
      idleSafe: false,
      manualReason: "Manual eating required",
    });
    const methods = indexCurrentMethods(snapshot, [safe, unsafe]);
    const full = computeAdvice(snapshot, methods);
    expect(full.max.route.blockedBy).toBeUndefined();
    expect(full.max.route.steps.at(-1)?.kind).toBe("purchase");
    expect(full.max.manual).toBeDefined();
    expect(full.max.searchStopped).toBeUndefined();

    let clock = 0;
    let inManual = false;
    const partial = computeAdvice(
      snapshot,
      methods,
      { ...DEFAULT_ESTIMATOR_CONFIG, searchBudgetMs: 100 },
      NO_GP,
      {
        unlocks: [],
        now: () => inManual ? (clock += 1_000) : clock,
        onStage: (stage) => {
          if (stage === "max-manual-start") inManual = true;
        },
      }
    );
    expect(partial.max.searchStopped).toBe("manual");
    expect(partial.max.route).toEqual(full.max.route);
    expect(partial.max.manual).toBeUndefined();
  });

  it("does not charge idle time between stepBatch slices against the Max search budget", () => {
    const { snapshot, methods } = twoSkillMaxFixture();
    const baseline = computeAdvice(snapshot, methods);
    let clock = 0;
    let inMax = false;
    const config = { ...DEFAULT_ESTIMATOR_CONFIG, searchBudgetMs: 1_000_000 };
    const job = createSkillcapeAdviceJob(snapshot, methods, config, NO_GP, {
      unlocks: [],
      now: () => clock,
      onStage: (stage) => {
        if (stage === "max-safe-start" || stage === "max-manual-start") inMax = true;
        if (inMax) clock += 1;
      },
    });
    let slices = 0;
    while (!job.stepBatch(0)) {
      clock += 1_000_000_000;
      slices += 1;
      if (slices > 200_000) throw new Error("stepBatch did not finish");
    }
    const stepped = job.finalize();
    expect(stepped.max).toEqual(baseline.max);
    expect(stepped.max.searchStopped).toBeUndefined();
    expect(slices).toBeGreaterThan(0);
  });

  it("profiles current-supplies and Max independently and shares the resulting previews", () => {
    const snapshot = craftingFixture();
    const methods = buildCurrentMethods(snapshot, DEFAULT_ESTIMATOR_CONFIG);
    const stages: string[] = [];
    const session = createSkillcapeAdviceSession(snapshot, methods, DEFAULT_ESTIMATOR_CONFIG, NO_GP, {
      unlocks: [], now: () => 0, onStage: (stage) => { stages.push(stage); },
    });
    expect(session.searchMax(0).finalize().timing.stopped).toBe(true);
    expect(stages).toContain("max-safe-start");
    expect(stages).not.toContain("current-stock");
    stages.length = 0;
    const routes = session.searchRoutes().finalize();
    expect(routes.timing.stopped).toBe(false);
    expect(stages).toContain("current-stock");
    expect(stages).not.toContain("max-safe-start");
    const deep = session.deepSearch(CRAFTING);
    expect(deep.stepBatch(Infinity)).toBe("done");
    expect(deep.finalize().targets[0]!.currentStock).toBe(
      routes.skills.find((row) => row.skillId === CRAFTING)!.targets[0]!.currentStock
    );
  });

  it("returns only current-supplies routes from the summary, with deep routes on demand", () => {
    const snapshot = craftingFixture();
    const methods = buildCurrentMethods(snapshot, DEFAULT_ESTIMATOR_CONFIG);
    const session = createSkillcapeAdviceSession(snapshot, methods, DEFAULT_ESTIMATOR_CONFIG, NO_GP, { unlocks: [] });
    const job = session.summary();
    job.stepBatch(Infinity);
    const advice = job.finalize();
    const crafting = skillAdvice(advice, CRAFTING);
    expect(crafting.deepSearch).toBeUndefined();
    for (const entry of crafting.targets) {
      expect(entry.currentStock).toBeDefined();
      expect(entry.fastest).toBeUndefined();
      expect(entry.highestXp).toBeUndefined();
      expect(entry.manual).toBeUndefined();
    }
    expect(advice.timings).toMatchObject({ routes: { stopped: false }, max: { stopped: false } });

    const deep = session.deepSearch(CRAFTING);
    expect(deep.stepBatch(Infinity)).toBe("done");
    const searched = deep.finalize();
    expect(searched.deepSearch).toBe("complete");
    expect(searched.targets.map(({ level }) => level)).toEqual([99, 120]);
    // The deep search reuses the summary's current-supplies route instead of computing it again.
    expect(searched.targets[0]!.currentStock).toBe(crafting.targets[0]!.currentStock);
    expect(searched.targets.map(({ fastest }) => fastest)).toEqual(
      skillAdvice(computeAdvice(snapshot, methods), CRAFTING).targets.map(({ fastest }) => fastest)
    );
  });

  it("pauses a deep search at its budget and resumes the same search without repeating concluded targets", () => {
    const snapshot = craftingFixture();
    const methods = buildCurrentMethods(snapshot, DEFAULT_ESTIMATOR_CONFIG);
    const full = skillAdvice(computeAdvice(snapshot, methods), CRAFTING).targets;
    const config = { ...DEFAULT_ESTIMATOR_CONFIG, searchBudgetMs: 3000 };
    const session = createSkillcapeAdviceSession(snapshot, methods, config, NO_GP, { unlocks: [] });
    let clock = 0;
    const deep = session.deepSearch(CRAFTING, { now: () => (clock += 1000) });
    const concluded = (targets: CapeTarget[]) => targets.filter((entry) => entry.reached || entry.fastest);
    let previous = deep.finalize();
    let sawPartlyConcluded = false;
    let presses = 0;
    for (;; presses++) {
      const status = deep.stepBatch(Infinity);
      if (presses === 0) {
        expect(status).toBe("paused");
      }
      const result = deep.finalize();
      expect(result.deepSearch).toBe(status === "done" ? "complete" : "paused");
      for (const entry of concluded(result.targets)) {
        const before = concluded(previous.targets).find(({ level }) => level === entry.level);
        if (before) expect(entry).toBe(before);
      }
      if (status === "done") break;
      expect(status).toBe("paused");
      if (concluded(result.targets).length === 1) sawPartlyConcluded = true;
      previous = result;
      if (presses > 1_000) throw new Error("deep search did not finish");
      deep.resume();
    }
    expect(presses).toBeGreaterThan(0);
    expect(sawPartlyConcluded).toBe(true);
    expect(deep.finalize().targets).toEqual(full);
    expect(() => session.deepSearch("melvorD:Nope")).toThrow("locked in this save");
  });

  it("explicitly pauses a deep search and resumes with a fresh budget without restarting its generator", () => {
    const snapshot = craftingFixture();
    const methods = buildCurrentMethods(snapshot, DEFAULT_ESTIMATOR_CONFIG);
    const config = { ...DEFAULT_ESTIMATOR_CONFIG, searchBudgetMs: 3000 };
    const session = createSkillcapeAdviceSession(snapshot, methods, config, NO_GP, { unlocks: [] });
    let clock = 0;
    const stages: string[] = [];
    const deep = session.deepSearch(CRAFTING, {
      now: () => (clock += 1000),
      onStage: (stage, detail) => stages.push(`${stage}:${detail}`),
    });
    expect(deep.stepBatch(0)).toBe("running");
    expect(deep.chargedMs).toBe(1_000);
    const beforePause = [...stages];
    deep.pause();
    expect(deep.finalize().deepSearch).toBe("paused");
    expect(deep.stepBatch(Infinity)).toBe("paused");
    expect(deep.chargedMs).toBe(1_000);
    deep.resume();
    expect(deep.stepBatch(Infinity)).toBe("paused");
    expect(deep.chargedMs).toBe(4_000);
    expect(stages.slice(0, beforePause.length)).toEqual(beforePause);
    expect(stages.filter((entry) => entry === `target:${CRAFTING}:99`)).toHaveLength(1);
  });

  it("marks summary-stopped rows reached only when every requested target level is met", () => {
    const skills = makeAllSkills({
      [CRAFTING]: { level: 120, virtualLevel: 120, xp: xpForLevel(120) + 0.25 },
      [SMITHING]: { level: 99, virtualLevel: 99, xp: xpForLevel(99) + 0.25 },
      [FISHING]: { level: 98, virtualLevel: 98, xp: xpForLevel(98) + 0.25 },
    });
    const snapshot = makeSnapshot(skills, {}, { gp: 23_000_000 });
    const methods = buildCurrentMethods(snapshot, DEFAULT_ESTIMATOR_CONFIG);
    const stoppedConfig = { ...DEFAULT_ESTIMATOR_CONFIG, searchBudgetMs: 0 };
    const job = createSkillcapeAdviceSession(snapshot, methods, stoppedConfig, NO_GP, { unlocks: [] }).summary();
    const capped = job.finalize();
    expect(capped.skills.every((skill) => skill.summaryStopped && skill.targets.length === 0)).toBe(true);
    expect(skillAdvice(capped, CRAFTING)).toMatchObject({ summaryStopped: true, reached: true });
    expect(skillAdvice(capped, SMITHING)).toMatchObject({ summaryStopped: true });
    expect(skillAdvice(capped, SMITHING).reached).toBeUndefined();
    expect(skillAdvice(capped, FISHING).reached).toBeUndefined();
  });

  it("matches concrete ledger transitions while forecast copies omit route history", () => {
    const skills = makeAllSkills({
      [CRAFTING]: { level: 1, virtualLevel: 1, xp: 0 },
      [FISHING]: { level: 1, virtualLevel: 1, xp: 0 },
      [TOWNSHIP]: { level: 1, virtualLevel: 1, xp: 0 },
    });
    const snapshot = makeSnapshot(skills, {
      "melvorD:Bar": makeItem("melvorD:Bar", { name: "Bar", bankQty: 10 }),
      "melvorD:Widget": makeItem("melvorD:Widget", { name: "Widget" }),
      "melvorD:Fish": makeItem("melvorD:Fish", { name: "Fish" }),
    }, { gp: 1_000 });
    const active = makeMethod("custom:active", {
      name: "Active Test",
      leadSkillIds: [CRAFTING],
      hours: 1,
      lane: "active",
      xp: { [CRAFTING]: 1_000 },
      inputs: { "melvorD:Bar": 2 },
      outputs: { "melvorD:Widget": 3 },
      gp: 50,
      gpCost: 100,
    });
    const passive = makeMethod("custom:passive", {
      name: "Passive Test",
      leadSkillIds: [FISHING],
      hours: 0.5,
      lane: "passive",
      xp: { [FISHING]: 500 },
      outputs: { "melvorD:Fish": 1 },
      activityHours: 0.25,
    });
    const tick = makeMethod("skill:melvorD:Township:tick", {
      name: "Township tick",
      leadSkillIds: [TOWNSHIP],
      hours: 1,
      lane: "passive",
      xp: { [TOWNSHIP]: 123 },
      gp: 10,
      activityHours: 0.5,
    });
    const methods = indexCurrentMethods(snapshot, [active, passive, tick]);
    const factory = createCapeLedger(snapshot, methods, DEFAULT_ESTIMATOR_CONFIG);
    const base = factory.initial();
    const activeMethod = base.rate.methods.candidates.find((entry) => entry.id === "custom:active")!;
    const passiveMethod = base.rate.methods.candidates.find((entry) => entry.id === "custom:passive")!;
    const tickMethod = base.rate.methods.candidates.find((entry) => entry.id === "skill:melvorD:Township:tick")!;
    setTownshipClock(base, tickMethod, true);
    const concrete = copyLedger(base);
    const forecast = copyLedger(base, "forecast");
    expect(forecast.trail).toBeUndefined();
    expect(copyLedger(forecast).forecastOnly).toBe(true);
    for (const ledger of [concrete, forecast]) {
      expect(startHarvest(ledger, passiveMethod, 1, FISHING, true, "Passive test", 1)).toBe(true);
      expect(runActive(ledger, activeMethod, 1, "train", CRAFTING, "Active test", 1)).toBe(true);
      expect(runActive(ledger, activeMethod, 99, "train", CRAFTING, "Blocked", 1)).toBe(false);
    }
    const semantic = (state: typeof concrete) => ({
      rateKey: state.rate.key,
      elapsed: state.elapsed,
      gp: state.gp,
      xp: state.xp,
      stock: state.stock,
      stockVersion: state.stockVersion,
      earned: state.earned,
      kills: state.kills,
      clears: state.clears,
      mastery: state.mastery,
      upgradedMastery: [...state.upgradedMastery].sort(),
      upgrades: state.upgrades.map((upgrade) => upgrade.id),
      harvests: [...state.harvests.entries()].map(([group, harvest]) => [
        group,
        harvest.method.id,
        harvest.batches,
        harvest.starts,
        harvest.ends,
        harvest.skillId,
        harvest.training,
        harvest.reason,
      ]),
      township: state.township
        ? [state.township.method.id, state.township.next, state.township.asTraining]
        : null,
      trainingHours: state.trainingHours,
      prepHours: state.prepHours,
      manual: state.manual,
      purchased: state.purchased,
      townStart: state.townStart,
      townElapsed: state.townElapsed,
      townXp: state.townXp,
      townGp: state.townGp,
    });
    expect(concrete.forecastOnly).toBe(false);
    expect(forecast.forecastOnly).toBe(true);
    expect(forecast.trail).toBeUndefined();
    expect(semantic(forecast)).toEqual(semantic(concrete));
    expect(forecast.xp[CRAFTING]).toBeCloseTo(1_000, 6);
    expect(forecast.xp[FISHING]).toBeCloseTo(500, 6);
    expect(forecast.xp[TOWNSHIP]).toBeCloseTo(123, 6);
    expect(forecast.stock["melvorD:Widget"]).toBeCloseTo(3, 6);
    expect(forecast.stock["melvorD:Fish"]).toBeCloseTo(1, 6);
    expect(forecast.earned["melvorD:Widget"]).toBeCloseTo(3, 6);
    expect(forecast.gp).toBeCloseTo(960, 6);
    expect(routeResult(concrete).steps.length).toBeGreaterThanOrEqual(3);
    expect(() => routeResult(forecast)).toThrow(/forecast/);
  });

  it("rejects a routed upgrade that raises Fishing extra-resource chance above 100%", () => {
    const snapshot = makeSnapshot(makeAllSkills({
      [FISHING]: { level: 99, virtualLevel: 120, xp: xpForLevel(120) + 1, fishingAdditionalPrimaryPct: 100 },
    }));
    const session = createSkillcapeAdviceSession(snapshot, indexCurrentMethods(snapshot, []), DEFAULT_ESTIMATOR_CONFIG, NO_GP);
    const upgrade: RoutedUnlock = {
      id: "test:extra-fishing", name: "Extra Fishing", conflictGroup: "test",
      setup: [], prerequisites: [],
      applyModifiers: (mods) => { mods.skillAdditionalProductPct[FISHING] = 3; },
    };
    const work = session.capeProgress(upgrade);
    let step = work.next();
    while (!step.done) step = work.next();
    expect(step.value.blocker).toMatch(/conflicting upgrade effects/);
  });

  it("retains earned post-99 Fishing XP during a mastery-only rate refresh", () => {
    const salmon = makeAction("melvorD:Raw_Salmon", "Salmon");
    const fishingXp = xpForLevel(120) + 1;
    const snapshot = makeSnapshot(makeAllSkills({
      [FISHING]: { level: 99, virtualLevel: 120, xp: fishingXp, masteryActions: [salmon] },
    }));
    const factory = createCapeLedger(snapshot, indexCurrentMethods(snapshot, []), DEFAULT_ESTIMATOR_CONFIG);
    const state = factory.initial();
    state.mastery[salmon.id] = xpForLevel(2) + 0.25;
    state.upgradedMastery.add(salmon.id);
    for (const _ of factory.refresh(state)) { /* exhaust the synchronous refresh */ }
    const refreshed = state.rate.snapshot.skills[FISHING]!;
    expect(refreshed.level).toBe(99);
    expect(refreshed.virtualLevel).toBe(120);
    expect(refreshed.xp).toBe(fishingXp);
    expect(refreshed.masteryActions[0]!.masteryLevel).toBe(2);
  });

  it("settles same-item batch inputs and outputs on a net basis without clipping", () => {
    const skills = makeAllSkills({
      [CRAFTING]: { level: 1, virtualLevel: 1, xp: 0 },
    });
    const snapshot = makeSnapshot(skills, {}, { gp: 0, slayerCoins: 10 });
    const scEcho = makeMethod("custom:sc-echo", {
      name: "SC Echo",
      leadSkillIds: [CRAFTING],
      hours: 1,
      xp: { [CRAFTING]: 1 },
      inputs: { "melvorD:SlayerCoins": 10 },
      outputs: { "melvorD:SlayerCoins": 20 },
    });
    const methods = indexCurrentMethods(snapshot, [scEcho]);
    const factory = createCapeLedger(snapshot, methods, DEFAULT_ESTIMATOR_CONFIG);
    const state = factory.initial();
    const method = state.rate.methods.candidates.find((entry) => entry.id === "custom:sc-echo")!;
    expect(method).toBeDefined();
    expect(affordableBatches(state, method, 2)).toBeGreaterThanOrEqual(2);
    expect(runActive(state, method, 2, "train", CRAFTING, "Test echo", 1)).toBe(true);
    expect(state.stock["melvorD:SlayerCoins"]).toBeCloseTo(30, 6);
    expect(state.earned["melvorD:SlayerCoins"]).toBeCloseTo(30, 6);

    const short = factory.initial();
    short.stock["melvorD:SlayerCoins"] = 9;
    expect(affordableBatches(short, method, 1)).toBe(0);
  });

  it("completes more than 64 genuinely progressing passive segments without a count cap", () => {
    const targetXp = xpForLevel(120) + 1;
    const perHarvest = 100_000;
    const harvests = 67;
    const skills = makeAllSkills({
      [CRAFTING]: {
        level: 99,
        virtualLevel: 120,
        xp: targetXp - harvests * perHarvest,
      },
    });
    const snapshot = makeSnapshot(skills, {});
    const passive = makeMethod("custom:passive-craft", {
      name: "Passive Widget",
      leadSkillIds: [CRAFTING],
      hours: 0.1,
      lane: "passive",
      xp: { [CRAFTING]: perHarvest },
      activityHours: 0.01,
    });
    const methods = indexCurrentMethods(snapshot, [passive]);
    const advice = computeAdvice(snapshot, methods);
    const fastest = target(advice, CRAFTING, 120).fastest!;
    expect(fastest.blockedBy).toBeUndefined();
    expect(fastest.elapsedHours).toBeCloseTo(harvests * 0.1, 6);
    expect(fastest.trainingHours).toBeCloseTo(harvests * 0.01, 6);
  });

  it("bounds working-set memos by entry and weight budgets", () => {
    const bounded = new BoundedWorkingSet<string, number>(2, 4);
    bounded.set("a", 1, 2);
    bounded.set("b", 2, 2);
    expect(bounded.size).toBe(2);
    bounded.set("c", 3, 1);
    expect(bounded.size).toBe(2);
    expect(bounded.has("a")).toBe(false);
    expect(bounded.get("b")).toBe(2);
    bounded.set("d", 4, 10);
    expect(bounded.size).toBe(1);
    expect(bounded.get("d")).toBe(4);
  });

  it("keeps economy supply alternatives with different whole-pack shop purchases", () => {
    const ingredient = "melvorD:Pack_Input";
    const snapshot = makeSnapshot(makeAllSkills(), { [ingredient]: makeItem(ingredient) });
    const bulk = makeMethod("shop:bulk", {
      sourceKind: "shop", hours: 0, gpCost: 100, outputs: { [ingredient]: 10 },
    });
    const single = makeMethod("shop:single", {
      sourceKind: "shop", hours: 0, gpCost: 11, outputs: { [ingredient]: 1 },
    });
    const consumer = makeMethod("custom:uses-pack", {
      leadSkillIds: [CRAFTING], inputs: { [ingredient]: 1 }, gp: 20,
    });
    const methods = indexCurrentMethods(snapshot, [bulk, single, consumer]);
    const plans = finishSupplySearch(methods.solve(consumer, { economy: true }));
    expect(plans.some((plan) => plan.steps.some((step) => step.method.id === bulk.id))).toBe(true);
    expect(plans.some((plan) => plan.steps.some((step) => step.method.id === single.id))).toBe(true);
  });

  function project(snapshot: CompletionSnapshot, methods: CurrentMethod[]) {
    const session = createSkillcapeAdviceSession(snapshot, indexCurrentMethods(snapshot, methods),
      DEFAULT_ESTIMATOR_CONFIG, NO_GP, { unlocks: [] });
    const work = session.capeProgress();
    let result = work.next();
    while (!result.done) result = work.next();
    return result.value;
  }

  it("requires a further award at equality and reports peak GP and inputs for the whole stretch", () => {
    const item = "melvorD:Ore";
    const snapshot = makeSnapshot(makeAllSkills({
      [SMITHING]: { level: 98, virtualLevel: 98, xp: xpForLevel(99) - 0.5 },
    }), { [item]: makeItem(item, { bankQty: 3 }) }, { gp: 8 });
    const method = makeMethod("smelt", {
      leadSkillIds: [SMITHING], xp: { [SMITHING]: 0.25 }, inputs: { [item]: 1 }, gpCost: 4, guaranteedGp: 2,
    });
    expect(project(snapshot, [method])).toMatchObject({
      skillsHours: 3, remainingGp: 2, next: { quantity: 3, upfrontGp: 8, inputs: ["3 × Ore"] },
    });
    snapshot.lockedItemIds = [item];
    const locked = project(snapshot, [method]);
    expect(locked.skillsHours).toBeUndefined();
    expect(locked.next).toBeUndefined();
  });

  it("spends the final fractional mastery cost only once and cannot double-spend a pool", () => {
    const skill = makeSkill(CRAFTING, "Crafting", {
      level: 99, virtualLevel: 99, xp: xpForLevel(99) + 1, masteryPoolXp: 1.5,
      masteryActions: [makeAction("melvorD:Ring", "Ring", { masteryLevel: 98, masteryXp: xpForLevel(99) - 0.5 })],
    });
    const snapshot = makeSnapshot(makeAllSkills({ [CRAFTING]: skill }));
    snapshot.currentProgress.masteryCurrent--;
    expect(project(snapshot, [])).toMatchObject({ masteryHours: 0, next: { inputs: ["1.5 pool XP"] } });
    skill.masteryActions.push(makeAction("melvorD:Tiara", "Tiara", { masteryLevel: 98, masteryXp: xpForLevel(99) - 0.5 }));
    snapshot.currentProgress.masteryCurrent--;
    expect(project(snapshot, []).masteryHours).toBeUndefined();
    snapshot.skills[CRAFTING]!.masteryPoolXp = 3;
    expect(project(snapshot, []).masteryHours).toBe(0);
  });

  it("stops Agility mid-lap and wraps without repeating the first slot or charging a whole lap", () => {
    const id = "melvorD:Agility";
    const snapshot = makeSnapshot(makeAllSkills({
      [id]: { level: 98, virtualLevel: 98, xp: xpForLevel(99) - 21 },
    }));
    const obstacle = (name: string, seconds: number, xp: number, gp: number) =>
      makeMethod(name, { sourceKind: "skill", sourceId: id, leadSkillIds: [id], hours: seconds / 3600,
        xp: { [id]: xp }, gp, guaranteedGp: gp });
    const course = obstacle("course", 11, 21, 47);
    course.agilityObstacles = [obstacle("Cargo Net", 4, 8, 6), obstacle("Rope Jump", 7, 13, 41)];
    const result = project(snapshot, [course]);
    expect(result.next).toMatchObject({ action: "Cargo Net", quantity: 1 });
    expect(result.skillsHours).toBeCloseTo(15 / 3600, 10);
    expect(result.remainingGp).toBe(53);
    snapshot.skills[id]!.xp = xpForLevel(99) - 7;
    expect(project(snapshot, [course])).toMatchObject({ skillsHours: 4 / 3600, remainingGp: 6 });
  });
  it("checks familiar eligibility on each obstacle without skipping an unverified slot", () => {
    const id = "melvorD:Agility";
    const cargo = makeAction("melvorF:CargoNet", "Cargo Net");
    const swing = makeAction("melvorF:RopeSwing", "Rope Swing");
    const snapshot = makeSnapshot(makeAllSkills({
      [id]: { level: 98, virtualLevel: 98, xp: xpForLevel(99) - 10, masteryActions: [cargo, swing] },
    }), {}, { activeSummoningSynergyKey: "melvorF:Crow|melvorF:Monkey" });
    const obstacle = (action: MasteryActionSnapshot) => makeMethod(action.name, {
      sourceKind: "skill", sourceId: id, leadSkillIds: [id], xp: { [id]: 8 }, masteryByAction: { [action.id]: 1 },
    });
    const course = { ...obstacle(cargo), id: "course", agilityObstacles: [obstacle(cargo), obstacle(swing)] };
    const stopped = project(snapshot, [course]);
    expect(stopped.next).toMatchObject({ action: "Cargo Net", quantity: 1, inputs: [] });
    expect(stopped.blocker).toMatch(/Rope Swing: equipped Summoning/);
    expect(stopped.skillsHours).toBeUndefined();

    snapshot.activePotions = { [id]: { itemId: "melvorF:Performance_Enhancing_Potion_I", charges: 1 } };
    const boosted = project(snapshot, [course]);
    expect(boosted.next).toBeUndefined();
    expect(boosted.blocker).toMatch(/active potion/);
    delete snapshot.activePotions;
    snapshot.activeSummoningSynergyKey = "melvorF:Monkey|melvorF:Pig";
    const otherPair = project(snapshot, [course]);
    expect(otherPair.next).toBeUndefined();
    expect(otherPair.blocker).toMatch(/Cargo Net: equipped Summoning/);
  });

  it("limits familiar evidence to the controlled modes and obstacle events", () => {
    const snapshot = makeSnapshot(makeAllSkills(), {}, { activeSummoningSynergyKey: "melvorF:Crow|melvorF:Monkey" });
    expect(acceptsAgilityPair(snapshot, "melvorF:CargoNet")).toBe(true);
    expect(acceptsAgilityPair(snapshot, "melvorF:RopeJump")).toBe(true);
    expect(acceptsAgilityPair(snapshot, "melvorF:PitJump")).toBe(false);
    snapshot.gamemodeId = "melvorF:Hardcore";
    expect(acceptsAgilityPair(snapshot, "melvorF:CargoNet")).toBe(true);
    expect(acceptsAgilityPair(snapshot, "melvorF:PitJump")).toBe(true);
    expect(acceptsAgilityPair(snapshot, "melvorF:RopeJump")).toBe(false);
    snapshot.gamemodeId = "test:Other";
    expect(acceptsAgilityPair(snapshot, "melvorF:CargoNet")).toBe(false);
    snapshot.activeSummoningSynergyKey = undefined;
    expect(acceptsAgilityPair(snapshot, "melvorF:CargoNet")).toBe(true);
  });

  it("does not use the familiar exception to cross an unverified mastery boundary", () => {
    const id = "melvorD:Agility";
    const cargo = makeAction("melvorF:CargoNet", "Cargo Net", { masteryXp: xpForLevel(2) - 0.5 });
    const snapshot = makeSnapshot(makeAllSkills({
      [id]: { level: 98, virtualLevel: 98, xp: xpForLevel(99) - 1, masteryActions: [cargo] },
    }), {}, { activeSummoningSynergyKey: "melvorF:Crow|melvorF:Monkey" });
    const event = makeMethod("Cargo Net", {
      sourceKind: "skill", sourceId: id, leadSkillIds: [id], xp: { [id]: 8 }, masteryByAction: { [cargo.id]: 1 },
    });
    const course = { ...event, id: "course", agilityObstacles: [event] };
    const blocked = project(snapshot, [course]);
    expect(blocked.next).toBeUndefined();
    expect(blocked.blocker).toMatch(/mastery or pool checkpoint crossing/);
  });

  it("keeps charge consumption blocked for Crow and Monkey in Crafting", () => {
    const snapshot = makeSnapshot(makeAllSkills({
      [CRAFTING]: { level: 98, virtualLevel: 98, xp: xpForLevel(99) - 1 },
    }), {}, { activeSummoningSynergyKey: "melvorF:Crow|melvorF:Monkey" });
    const gloves = makeMethod("Leather Gloves", {
      sourceKind: "skill", sourceId: CRAFTING, leadSkillIds: [CRAFTING], xp: { [CRAFTING]: 10 },
    });
    const blocked = project(snapshot, [gloves]);
    expect(blocked.next).toBeUndefined();
    expect(blocked.blocker).toMatch(/Leather Gloves: equipped Summoning/);
  });

  it("overlaps one imported Township tick with training without spending taxes or repeating the tick", () => {
    const snapshot = makeSnapshot(makeAllSkills({
      [TOWNSHIP]: { level: 98, virtualLevel: 98, xp: xpForLevel(99) - 126034 },
      [SMITHING]: { level: 98, virtualLevel: 98, xp: xpForLevel(99) },
    }), {}, {
      townshipSavedClock: { active: true, created: true, ticksLeft: 2, maxTicks: 72000, populationKnown: true,
        seasonTicksRemaining: 1, season: "melvorF:Spring", worship: "melvorD:None" },
      townshipPopulation: 126035,
    });
    const method = makeMethod("smith", { leadSkillIds: [SMITHING], xp: { [SMITHING]: 1 } });
    expect(project(snapshot, [method])).toMatchObject({
      skillsHours: 1, skillsWallHours: 1, concurrentHours: 2 / 72000, remainingGp: 0,
      next: { action: "smith", quantity: 1 },
    });
    snapshot.skills[TOWNSHIP]!.xp--;
    const short = project(snapshot, [method]);
    expect(short.skillsHours).toBeUndefined();
    expect(short.blocker).toMatch(/Township/);
    expect(short.next?.action).toBe("smith");
  });

  it("uses guaranteed Fishing XP but never credits average mastery or conditional Strength XP", () => {
    const action = makeAction("melvorD:Raw_Salmon", "Salmon", { masteryLevel: 49, masteryXp: xpForLevel(50) - 3 });
    const snapshot = makeSnapshot(makeAllSkills({
      [FISHING]: { level: 98, virtualLevel: 98, xp: xpForLevel(99) - 80, masteryActions: [action] },
    }));
    const method = makeMethod("fish", {
      sourceId: FISHING, sourceKind: "skill", leadSkillIds: [FISHING], xp: { [FISHING]: 40, "melvorD:Strength": 5 },
      guaranteedXp: { [FISHING]: 40 }, masteryByAction: { [action.id]: 3 },
      masteryPerActionRange: { min: 1, max: 5 }, verifiedCrossing: { masteryLevels: [50], poolPcts: [] },
    });
    const result = project(snapshot, [method]);
    expect(result.next).toMatchObject({ action: "fish", quantity: 1 });
    expect(result.skillsHours).toBeUndefined();
    snapshot.skills[FISHING]!.xp = xpForLevel(99) - 39;
    expect(project(snapshot, [method]).skillsHours).toBe(1);
    snapshot.skills["melvorD:Strength"]!.xp = xpForLevel(99);
    snapshot.skills["melvorD:Strength"]!.level = 98;
    expect(project(snapshot, [method]).skillsHours).toBeUndefined();
  });

  it("carries incidental XP and guaranteed stock through a completed Cape skill route", () => {
    const targetXp = xpForLevel(99) + 1;
    const skills = makeAllSkills({
      [CRAFTING]: { level: 98, virtualLevel: 98, xp: targetXp - 2 },
      [SMITHING]: { level: 98, virtualLevel: 98, xp: targetXp - 2 },
    });
    const ore = "melvorD:Test_Ore";
    const snapshot = makeSnapshot(skills, { [ore]: makeItem(ore, { bankQty: 1 }) }, { gp: 100 });
    const craft = makeMethod("custom:carried-craft", {
      name: "Carried craft", leadSkillIds: [CRAFTING], xp: { [CRAFTING]: 2, [SMITHING]: 1 },
      inputs: { [ore]: 1 }, outputs: { [ore]: 2.5 }, guaranteedOutputs: { [ore]: 1 }, gpCost: 10,
    });
    const smith = makeMethod("custom:carried-smith", {
      name: "Carried smith", leadSkillIds: [SMITHING], xp: { [SMITHING]: 1 },
      inputs: { [ore]: 1 }, gpCost: 10,
    });
    const session = createSkillcapeAdviceSession(snapshot, indexCurrentMethods(snapshot, [craft, smith]),
      DEFAULT_ESTIMATOR_CONFIG, NO_GP, { unlocks: [] });
    const work = session.capeProgress();
    let result = work.next();
    while (!result.done) result = work.next();
    expect(result.value).toMatchObject({
      skillsHours: 2, skillsWallHours: 2, concurrentHours: 0, remainingGp: 80, masteryHours: 0,
      next: { action: "Carried craft", quantity: 1, upfrontGp: 10 },
    });
    expect(result.value.remainingStock?.[ore] ?? 0).toBe(0);
    expect(result.value.discovered?.has(ore)).toBe(true);
  });

  it("switches from banked training to guaranteed cross-skill supplies after depletion", () => {
    const ore = "melvorD:Test_Ore";
    const skills = makeAllSkills({
      [CRAFTING]: { level: 98, virtualLevel: 98, xp: xpForLevel(99) - 2 },
    });
    const snapshot = makeSnapshot(skills, { [ore]: makeItem(ore, { bankQty: 1 }) }, { gp: 14 });
    const craft = makeMethod("Craft", {
      leadSkillIds: [CRAFTING], xp: { [CRAFTING]: 1 }, inputs: { [ore]: 1 }, gpCost: 2,
    });
    const uncertain = makeMethod("Chance of ore", {
      leadSkillIds: [SMITHING], outputs: { [ore]: 0.5 }, hours: 0.1,
    });
    const assured = makeMethod("Guaranteed ore", {
      leadSkillIds: [SMITHING], outputs: { [ore]: 1 }, guaranteedOutputs: { [ore]: 1 }, gpCost: 4,
    });
    const methods = indexCurrentMethods(snapshot, [craft, uncertain, assured]);
    const work = createSkillcapeAdviceSession(snapshot, methods, DEFAULT_ESTIMATOR_CONFIG, NO_GP, { unlocks: [] }).capeProgress();
    let result = work.next();
    while (!result.done) result = work.next();
    expect(result.value).toMatchObject({
      next: { action: "Craft", quantity: 1, upfrontGp: 2 },
      skillsHours: 5, remainingGp: 0,
    });
    expect(result.value.remainingStock?.[ore] ?? 0).toBe(0);
  });

  it("returns a funded next action but never spends fractional expected loot", () => {
    const targetXp = xpForLevel(99) + 1;
    const skills = makeAllSkills({
      [CRAFTING]: { level: 98, virtualLevel: 98, xp: targetXp - 1 },
      [SMITHING]: { level: 98, virtualLevel: 98, xp: targetXp - 1 },
    });
    const ore = "melvorD:Rare_Ore";
    const snapshot = makeSnapshot(skills, { [ore]: makeItem(ore) });
    const craft = makeMethod("custom:random-loot", {
      name: "Train and find ore", leadSkillIds: [CRAFTING], xp: { [CRAFTING]: 1 },
      outputs: { [ore]: 0.5 }, guaranteedOutputs: { [ore]: 0.5 },
    });
    const smith = makeMethod("custom:needs-ore", {
      name: "Needs rare ore", leadSkillIds: [SMITHING], xp: { [SMITHING]: 1 }, inputs: { [ore]: 1 },
    });
    const session = createSkillcapeAdviceSession(snapshot, indexCurrentMethods(snapshot, [craft, smith]),
      DEFAULT_ESTIMATOR_CONFIG, NO_GP, { unlocks: [] });
    const work = session.capeProgress();
    let result = work.next();
    while (!result.done) result = work.next();
    expect(result.value.next).toMatchObject({ action: "Train and find ore", quantity: 1 });
    expect(result.value.blocker).toMatch(/Rare Ore|Rare_Ore/);
    expect(result.value.skillsHours).toBeUndefined();
  });

  it("keeps a safe first action when a later mastery crossing has unknown ordering", () => {
    const targetXp = xpForLevel(99) + 1;
    const action = makeAction("melvorD:Threshold_Widget", "Threshold Widget", {
      masteryXp: xpForLevel(2) - 0.5,
    });
    const skills = makeAllSkills({
      [SMITHING]: { level: 98, virtualLevel: 98, xp: targetXp - 1 },
      [CRAFTING]: { level: 98, virtualLevel: 98, xp: targetXp - 1, masteryActions: [action] },
    });
    const snapshot = makeSnapshot(skills);
    const smith = makeMethod("custom:safe-smith", {
      name: "Safe smith", leadSkillIds: [SMITHING], xp: { [SMITHING]: 1 },
    });
    const craft = makeMethod("custom:threshold-craft", {
      name: "Threshold craft", leadSkillIds: [CRAFTING], xp: { [CRAFTING]: 1 },
      masteryByAction: { [action.id]: 1 },
    });
    const session = createSkillcapeAdviceSession(snapshot, indexCurrentMethods(snapshot, [smith, craft]),
      DEFAULT_ESTIMATOR_CONFIG, NO_GP, { unlocks: [] });
    const work = session.capeProgress();
    let result = work.next();
    while (!result.done) result = work.next();
    expect(result.value.next?.action).toBe("Safe smith");
    expect(result.value.blocker).toMatch(/mastery.*crossing-action ordering/i);
    expect(result.value.skillsHours).toBeUndefined();
  });

  it("credits planting XP once before the remaining harvest XP", () => {
    const snapshot = makeSnapshot(makeAllSkills({ [FARMING]: { level: 1, virtualLevel: 1, xp: 0 } }));
    const crop = makeMethod("custom:crop", {
      leadSkillIds: [FARMING], lane: "passive", hours: 2,
      xp: { [FARMING]: 10 }, plantingXp: { [FARMING]: 3 },
    });
    const factory = createCapeLedger(snapshot, indexCurrentMethods(snapshot, [crop]), DEFAULT_ESTIMATOR_CONFIG);
    const state = factory.initial({ progression: true });
    expect(startHarvest(state, crop, 2, FARMING, true, "Crop", 1)).toBe(false);
    expect(startHarvest(state, crop, 1, FARMING, true, "Crop", 1)).toBe(true);
    expect(state.xp[FARMING]).toBe(3);
    advanceClock(state, 1);
    expect(state.concurrentHours).toBe(1);
    advanceClock(state, 2);
    expect(state.concurrentHours).toBe(2);
    expect(state.xp[FARMING]).toBe(10);
  });

  it("pays a funded optional upgrade once on the carried starting ledger", () => {
    const token = "melvorD:Upgrade_Token";
    const snapshot = makeSnapshot(makeAllSkills(), { [token]: makeItem(token, { bankQty: 3 }) }, { gp: 100 });
    const session = createSkillcapeAdviceSession(snapshot, indexCurrentMethods(snapshot, []),
      DEFAULT_ESTIMATOR_CONFIG, NO_GP, { unlocks: [] });
    const work = session.capeProgress({
      id: "test:upgrade", name: "Test upgrade", conflictGroup: "test",
      setup: [], prerequisites: [
        { kind: "gp", quantity: 50 },
        { kind: "item", itemId: token, quantity: 2 },
      ], applyModifiers: () => {},
    });
    let result = work.next();
    while (!result.done) result = work.next();
    expect(result.value).toMatchObject({ skillsHours: 0, skillsWallHours: 0, remainingGp: 50 });
    expect(result.value.remainingStock?.[token]).toBe(1);
  });

  it("returns promptly with an executable action when Township clock evidence is missing", () => {
    const targetXp = xpForLevel(99) + 1;
    const snapshot = makeSnapshot(makeAllSkills({
      [SMITHING]: { level: 98, virtualLevel: 98, xp: targetXp - 1 },
      [TOWNSHIP]: { level: 98, virtualLevel: 98, xp: targetXp - 1 },
    }), {}, { townshipPopulation: 400 });
    const method = makeMethod("custom:fast-smith", {
      name: "Safe smith", leadSkillIds: [SMITHING], xp: { [SMITHING]: 1 },
    });
    const session = createSkillcapeAdviceSession(snapshot, indexCurrentMethods(snapshot, [method]),
      DEFAULT_ESTIMATOR_CONFIG, NO_GP, { unlocks: [] });
    const work = session.capeProgress();
    let result = work.next();
    let iterations = 0;
    while (!result.done) {
      expect(++iterations).toBeLessThan(100);
      result = work.next();
    }
    expect(result.value.next).toMatchObject({ action: "Safe smith", quantity: 1 });
    expect(result.value.blocker).toContain("valid active timer");
    expect(result.value.skillsHours).toBeUndefined();
  });

  it("rejects an unfunded optional upgrade before training", () => {
    const snapshot = makeSnapshot(makeAllSkills(), {}, { gp: 49 });
    const session = createSkillcapeAdviceSession(snapshot, indexCurrentMethods(snapshot, []),
      DEFAULT_ESTIMATOR_CONFIG, NO_GP, { unlocks: [] });
    const work = session.capeProgress({
      id: "test:upgrade", name: "Test upgrade", conflictGroup: "test",
      setup: [], prerequisites: [{ kind: "gp", quantity: 50 }], applyModifiers: () => {},
    });
    let result = work.next();
    while (!result.done) result = work.next();
    expect(result.value.blocker).toContain("Test upgrade");
    expect(result.value.remainingGp).toBeUndefined();
  });

  it("produces identical advice when stepped with a zero budget", () => {
    const snapshot = craftingFixture();
    const methods = buildCurrentMethods(snapshot, DEFAULT_ESTIMATOR_CONFIG);
    const options = { unlocks: [] };
    const direct = createSkillcapeAdviceJob(snapshot, methods, DEFAULT_ESTIMATOR_CONFIG, NO_GP, options).finalize();
    const job = createSkillcapeAdviceJob(snapshot, methods, DEFAULT_ESTIMATOR_CONFIG, NO_GP, options);
    let guard = 0;
    while (!job.stepBatch(0)) {
      if (++guard > 200_000) throw new Error("stepBatch did not finish");
    }
    const stepped = job.finalize();
    expect(stepped.timings).toMatchObject({ routes: { stopped: false }, max: { stopped: false } });
    // Charged milliseconds differ per run; the budget outcome above is the comparable part.
    delete stepped.timings;
    delete direct.timings;
    expect(stepped).toEqual(direct);
  });
});
