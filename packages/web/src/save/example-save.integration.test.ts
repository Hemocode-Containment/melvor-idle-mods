import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { gunzipSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import {
  buildCompletionEstimatePlan,
  createCompletionPlanJob,
  createOverviewJob,
  type CompletionEstimatePlan,
  type CompletionSnapshot,
  type EstimatorConfig,
  type GpPick,
  xpForLevel,
} from "@melvor-idle-mods/estimator-core";
import { BASE_SKILLS } from "../../../estimator-core/src/base-skills.ts";
import { computeBankSlotAdvice } from "../advice/bank-slot.ts";
import type { CapeCatalogV2 } from "./catalog-capture.ts";
import { readCheckpoint } from "./checkpoints/read.ts";
import { decodeSave } from "./decode.ts";
import { buildSnapshotFromSave } from "./game-adapter.ts";

// Requires an untracked local example_save.txt at the repo root; run via `npm run test:integration`.
const EXAMPLE_SAVE_PATH = resolve(process.cwd(), "example_save.txt");
const CATALOG_PATH = resolve(process.cwd(), "packages/web/static/catalog.json.gz.b64");
const catalogRaw = gunzipSync(
  Buffer.from(readFileSync(CATALOG_PATH, "utf8").replace(/\s+/g, ""), "base64")
).toString("utf8");
const catalog = JSON.parse(catalogRaw) as CapeCatalogV2;
const baseSkillIds = new Set(catalog.skillTemplates.map(({ id }) => id));
const ATTACK = "melvorD:Attack";
const SUMMONING = "melvorD:Summoning";
const THIEVING = "melvorD:Thieving";
const TOWNSHIP = "melvorD:Township";
const EXAMPLE_CONFIG: EstimatorConfig = {
  enabled: true,
  allowManualBossClears: true,
  dailyUptimeHours: 24,
  defaultHintMetric: "netTimeSaved",
  roadmapOrder: "netTimeSaved",
  simulationFidelity: "fast",
  searchBudgetMs: 15_000,
};

function assertCurrentGpAdvice(snapshot: CompletionSnapshot, plan: CompletionEstimatePlan): void {
  expect(plan.gpComparison).toBeDefined();
  const { active, passive, rows, searchStopped } = plan.gpComparison!;
  expect(new Set(rows.map(({ skillId }) => skillId))).toEqual(baseSkillIds);
  expect(new Set(rows.map(({ lane, skillId }) => `${lane}:${skillId}`)).size).toBe(rows.length);

  if (searchStopped) {
    expect(searchStopped.evaluatedMethods).toBeGreaterThanOrEqual(0);
    expect(searchStopped.evaluatedMethods).toBeLessThan(searchStopped.totalMethods);
  } else {
    expect(active).toBeDefined();
  }
  if (active) {
    const { name, gpPerHour, setup } = active;
    expect(plan.economySummary?.currentGpMethod).toEqual({ name, gpPerHour, setup });
  }

  for (const [lane, winner] of [["active", active], ["passive", passive]] as const) {
    for (const row of rows) {
      if (row.lane !== lane || !row.best) continue;
      expect(winner).toBeDefined();
      expect(row.best.gpPerHour).toBeLessThanOrEqual(winner!.gpPerHour);
      // Every participant in the lane winner gets the same whole-method rate and setup.
      if (winner!.skillIds.includes(row.skillId)) expect(row.best).toEqual(winner);
    }
    for (const skillId of winner?.skillIds ?? []) {
      expect(rows.find((row) => row.lane === lane && row.skillId === skillId)?.best).toEqual(winner);
    }
  }

  const township = snapshot.townshipGpPerHour ?? 0;
  if (!searchStopped && township > 0 && snapshot.skills[TOWNSHIP]?.unlocked) {
    const taxRow = rows.find(({ skillId, lane }) => skillId === TOWNSHIP && lane === "passive");
    expect(taxRow?.direct?.gpPerHour).toBeCloseTo(township);
    expect(passive?.gpPerHour).toBeGreaterThanOrEqual(township);
  }

  const summoning = snapshot.skills[SUMMONING]!;
  const leprechaun = summoning.masteryActions.find(({ id }) => id === "melvorF:Leprechaun");
  const monkey = summoning.masteryActions.find(({ id }) => id === "melvorF:Monkey");
  const capturedMonkey = catalog.skillTemplates
    .find(({ id }) => id === SUMMONING)?.actions.find(({ id }) => id === "melvorF:Monkey");
  expect(leprechaun?.nonShardOptions).toEqual([]);
  expect(leprechaun?.currencyCosts).toEqual([{ currencyId: "melvorD:GP", quantity: 1000 }]);
  expect(monkey?.nonShardOptions).toHaveLength(20);
  expect(monkey?.nonShardOptions).toContainEqual({ itemId: "melvorF:Silver_Topaz_Ring", quantity: 6 });
  expect(monkey?.nonShardOptions).toEqual(capturedMonkey?.nonShardOptions);
  const monkeyOptions = new Set(monkey!.nonShardOptions!.map(({ itemId }) => itemId));
  expect(monkey!.inputs.some(({ itemId }) => monkeyOptions.has(itemId))).toBe(false);

  const picks = new Set<GpPick>();
  for (const { skillId, best, direct, manual } of rows) {
    if (direct) expect(direct.leadSkillIds).toContain(skillId);
    for (const pick of [best, direct, manual]) {
      if (!pick) continue;
      expect(pick.skillIds).toContain(skillId);
      picks.add(pick);
    }
  }
  const skillIdByName = new Map(Object.values(snapshot.skills).map(({ id, name }) => [name, id]));
  const monkeyStepPrefix = `Resupply: ${summoning.name}: ${monkey!.name}`;
  const monkeyIngredients = new Map([...monkeyOptions].map((id) => {
    const ingredient = snapshot.items[id]?.name ?? id;
    return [`${monkeyStepPrefix} (${ingredient})`, ingredient];
  }));
  for (const pick of picks) {
    expect(Number.isFinite(pick.gpPerHour) && pick.gpPerHour > 0).toBe(true);
    expect(pick.leadSkillIds.length).toBeGreaterThan(0);
    expect(pick.leadSkillIds.every((id) => pick.skillIds.includes(id))).toBe(true);
    expect(pick.skillIds.every((id) => baseSkillIds.has(id))).toBe(true);
    for (const step of pick.setup) {
      const skillName = /^Resupply: ([^:]+): /.exec(step)?.[1];
      const supplier = skillName === undefined ? undefined : skillIdByName.get(skillName);
      if (supplier) expect(pick.skillIds).toContain(supplier);
    }

    // A different method can win; support participation is recorded in skillIds, not leadSkillIds.
    if (!pick.setup.includes("Craft and equip Leprechaun and Monkey tablets")) continue;
    expect(pick.skillIds).toContain(THIEVING);
    expect(pick.skillIds).toContain(SUMMONING);
    expect(pick.setup).toContain(`Resupply: ${summoning.name}: ${leprechaun!.name}`);
    const monkeySteps = pick.setup.filter((step) => step.startsWith(monkeyStepPrefix));
    expect(monkeySteps.length).toBeGreaterThan(0);
    for (const step of monkeySteps) {
      const ingredient = monkeyIngredients.get(step);
      expect(ingredient).toBeDefined();
      expect(pick.setup).toContain(`Non-shard ingredient: ${ingredient}`);
    }
  }
}

function assertCurrentPetAdvice(snapshot: CompletionSnapshot, plan: CompletionEstimatePlan): void {
  expect(plan.petFarms).toBeDefined();
  const { active, passive, manual, searchStopped } = plan.petFarms!;
  for (const pick of [active, passive, manual]) {
    if (!pick) continue;
    const pet = snapshot.pets[pick.petId];
    expect(pet?.unlocked).toBe(false);
    expect(pet?.sourceKind).not.toBe("townshipShop");
    expect(pick.petName).toBe(pet?.name);
    expect(pick.method.length).toBeGreaterThan(0);
    expect(Number.isFinite(pick.expectedHours) && pick.expectedHours > 0).toBe(true);
  }
  if (active) expect(snapshot.pets[active.petId]?.sourceKind).not.toBe("townshipTick");

  const tickChance = snapshot.townshipPetChancePerTick ?? 1 / 120;
  const canRollTownshipPet = snapshot.skills[TOWNSHIP]?.unlocked &&
    Object.values(snapshot.pets).some(({ unlocked, sourceKind }) => !unlocked && sourceKind === "townshipTick");
  if (!searchStopped && canRollTownshipPet && Number.isFinite(tickChance) && tickChance > 0) {
    expect(passive?.expectedHours).toBeLessThanOrEqual(1 / tickChance);
  }
}

describe("example_save.txt integration", () => {
  it("decodes the local example save string into a parsed save", () => {
    const raw = readFileSync(EXAMPLE_SAVE_PATH, "utf8");
    const parsed = decodeSave(raw);

    expect(parsed.header.saveVersion).toBe(131);
    expect(parsed.characterName.length).toBeGreaterThan(0);
    expect(Object.keys(parsed.skills).length).toBeGreaterThan(0);
    expect(Object.keys(parsed.bank.tabs[0] ?? {}).length).toBeGreaterThanOrEqual(0);
    expect(parsed.gameMode.length).toBeGreaterThan(0);
  });

  it("feeds the planner end-to-end with detail fields, current-save recommendations and bank-slot advice", () => {
    const parsed = decodeSave(readFileSync(EXAMPLE_SAVE_PATH, "utf8"));
    const snapshot = buildSnapshotFromSave(parsed, catalog);
    const plan = buildCompletionEstimatePlan(snapshot, EXAMPLE_CONFIG);

    expect(plan.progressPercent).toBeGreaterThan(0);
    expect(plan.totalExpectedHours).toBeGreaterThan(0);
    expect(plan.skillMasteryPlans.length).toBeGreaterThan(0);
    expect(plan.combatXpDetail?.xpSegments).toBeInstanceOf(Array);
    expect(plan.grindCreditDetail?.grindCredit).toBeDefined();
    expect(plan.petRows?.length).toBeGreaterThan(0);
    expect(plan.itemDemandRows?.length).toBeGreaterThan(0);
    expect(plan.monsterRows?.length).toBeGreaterThan(0);

    expect(plan.advicePending).toBe(false);
    expect(baseSkillIds.size).toBe(24);
    expect(plan.skillcapes?.skills).toHaveLength(24);
    expect(new Set(plan.skillcapes?.skills.map(({ skillId }) => skillId))).toEqual(baseSkillIds);
    for (const { targets, summaryStopped } of plan.skillcapes!.skills) {
      if (summaryStopped) {
        expect(targets).toEqual([]);
      } else {
        expect(targets.map(({ level }) => level).sort((a, b) => a - b)).toEqual([99, 120]);
      }
    }

    expect(plan.searchTimings).toBeDefined();
    for (const phase of ["gp", "pets", "routes", "max"] as const) {
      const timing = plan.searchTimings![phase];
      expect(timing).toBeDefined();
      expect(Number.isFinite(timing.ms)).toBe(true);
      expect(typeof timing.stopped).toBe("boolean");
    }

    const { max } = plan.skillcapes!;
    if (max.searchStopped === "safe") {
      expect(max.route.steps.some(({ kind }) => kind === "purchase")).toBe(false);
    } else if (max.searchStopped === "manual") {
      expect(max.manual).toBeUndefined();
      expect(max.route.blockedBy).toBeUndefined();
      expect(max.route.steps.at(-1)?.kind).toBe("purchase");
    }

    assertCurrentGpAdvice(snapshot, plan);
    assertCurrentPetAdvice(snapshot, plan);

    const bankSlot = computeBankSlotAdvice(parsed, {
      activeGpPerHour: plan.economySummary?.activeGpPerHour,
      passiveGpPerHour: plan.economySummary?.passiveGpPerHour,
    });
    expect(bankSlot.recommended.id).toBeTruthy();
    expect(bankSlot.completedSources.length + bankSlot.tokenSources.length).toBeGreaterThan(0);
  });

  it("retains real save advice and evaluated skill targets through the bounded overview cutoff", () => {
    const parsed = decodeSave(existsSync(EXAMPLE_SAVE_PATH)
      ? readFileSync(EXAMPLE_SAVE_PATH, "utf8")
      : readCheckpoint("fresh"));
    const snapshot = buildSnapshotFromSave(parsed, catalog);
    const deadline = 120;
    let clock = 0;
    const job = createOverviewJob(snapshot, EXAMPLE_CONFIG, deadline, () => clock);
    const baseline = job.snapshot();

    expect(baseline.plan.progressPercent).toBeGreaterThan(0);
    expect(baseline.plan.totalExpectedHours).toBeGreaterThan(0);
    expect(baseline.plan.skillMasteryPlans.length).toBeGreaterThan(0);
    expect(baseline.phases).toEqual({
      roadmap: "running", methods: "pending", gp: "pending", pets: "pending", routes: "pending",
    });
    const bank = computeBankSlotAdvice(parsed, {
      activeGpPerHour: baseline.plan.economySummary?.activeGpPerHour,
      passiveGpPerHour: baseline.plan.economySummary?.passiveGpPerHour,
    });
    expect(bank.current.usedSlots).toBe(parsed.bank.tabs.reduce((count, tab) => count + Object.keys(tab).length, 0));
    expect(bank.current.estimatedMaxSlots).toBeGreaterThan(0);
    expect(bank.recommended.slotsGranted).toBeGreaterThan(0);

    // Keep elapsed time fixed within each real slice, then move to the absolute
    // boundary to settle any ranking that did not finish in that slice.
    function stepRanking(phase: "roadmap" | "gp" | "pets", boundary: number): void {
      expect(job.activePhase).toBe(phase);
      expect(job.stepBatch(6)).toBe(false);
      if (job.activePhase === phase) {
        clock = boundary;
        expect(job.stepBatch(6)).toBe(false);
      }
    }

    stepRanking("roadmap", deadline * 0.10);
    for (let slice = 0; slice < 100 && job.activePhase === "methods"; slice++) {
      expect(job.stepBatch(6)).toBe(false);
    }
    stepRanking("gp", deadline * 0.45);
    stepRanking("pets", deadline * 0.65);
    expect(job.activePhase).toBe("routes");

    let checkpoint = job.snapshot();
    for (let slice = 0; slice < 16; slice++) {
      expect(job.stepBatch(6)).toBe(false);
      checkpoint = job.snapshot();
      if (checkpoint.skills.some(({ targets }) => targets.some(({ currentStock }) =>
        currentStock?.steps.some(({ kind }) => kind === "train")))) break;
    }
    expect(checkpoint.phases).toMatchObject({ methods: "complete", routes: "running" });
    expect(["complete", "partial"]).toContain(checkpoint.phases.roadmap);
    expect(["complete", "partial"]).toContain(checkpoint.phases.gp);
    expect(["complete", "partial"]).toContain(checkpoint.phases.pets);
    expect(checkpoint.plan.gpComparison?.rows.length).toBeGreaterThan(0);
    expect(checkpoint.plan.petFarms).toBeDefined();
    expect(checkpoint.skills.some(({ targets }) => targets.some(({ currentStock }) =>
      currentStock?.steps.some(({ kind }) => kind === "train")))).toBe(true);

    clock = deadline;
    expect(job.stepBatch(6)).toBe(true);
    const result = job.snapshot();
    expect(result.phases).toEqual({ ...checkpoint.phases, routes: "partial" });
    expect(result.skills).toEqual(checkpoint.skills);
    expect(result.skills).toHaveLength(24);
    expect(result.skills.map(({ skillId }) => skillId)).toEqual(BASE_SKILLS.map(([id]) => id));
    expect(result.plan).toMatchObject({
      progressPercent: baseline.plan.progressPercent,
      advicePending: false,
      unlocksPending: false,
      unlockRoadmap: checkpoint.plan.unlockRoadmap,
      gpComparison: checkpoint.plan.gpComparison,
      petFarms: checkpoint.plan.petFarms,
    });
    expect(result.plan.skillcapes).toBeUndefined();
    expect(result.plan.searchTimings).toBeUndefined();

    let missing = 0;
    for (const { skillId, targets, summaryStopped } of result.skills) {
      const skill = snapshot.skills[skillId];
      expect(Boolean(summaryStopped)).toBe(targets.length < 2);
      expect(targets.map(({ level }) => level)).toEqual(
        ([99, 120] as const).filter((level) => targets.some((target) => target.level === level))
      );
      for (const level of [99, 120] as const) {
        const target = targets.find((entry) => entry.level === level);
        if ((skill?.xp ?? 0) >= xpForLevel(level)) {
          expect(target).toEqual({ level, reached: true });
        } else if (!skill?.unlocked) {
          expect(target).toMatchObject({
            reached: false,
            fastest: { blockedBy: expect.stringContaining("locked"), steps: [] },
          });
        } else if (target) {
          expect(target.reached).toBe(false);
          expect(target.currentStock?.prepHours).toBe(0);
        } else {
          missing++;
        }
      }
    }
    expect(missing).toBeGreaterThan(0);
  });

  it("runs an on-demand deep search for one skill in slices and resumes it", () => {
    const parsed = decodeSave(readFileSync(EXAMPLE_SAVE_PATH, "utf8"));
    const snapshot = buildSnapshotFromSave(parsed, catalog);
    const job = createCompletionPlanJob(snapshot, { ...EXAMPLE_CONFIG, searchBudgetMs: 250 });
    job.stepBatch(Infinity);
    const plan = job.finalize();
    expect(plan.skillcapes?.skills.find(({ skillId }) => skillId === ATTACK)).toMatchObject({
      skillId: ATTACK,
    });

    // Make the deep slice boundaries deterministic without waiting for a full route search.
    let now = 0;
    const deepJob = job.deepSearch(ATTACK, { now: () => (now += 100) });
    expect(deepJob.stepBatch(Infinity)).toBe("paused");
    expect(deepJob.finalize()).toMatchObject({ skillId: ATTACK, deepSearch: "paused" });

    deepJob.resume();
    expect(deepJob.stepBatch(0)).toBe("running");
    const status = deepJob.stepBatch(Infinity);
    expect(["paused", "done"]).toContain(status);
    expect(deepJob.finalize().deepSearch).toBe(status === "done" ? "complete" : "paused");
  });
});
