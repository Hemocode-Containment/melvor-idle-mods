import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { gunzipSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { createCompletionPlanJob, xpForLevel } from "@melvor-idle-mods/estimator-core";
import { buildVirtualCombatLoadout, evaluateDetailedMonsterFight, simulateCombatCompletion } from "../../../estimator-core/src/combat-sim.ts";
import { computeItemUnitHours, emptySimModifiers, simulateSkillMastery, smithingCrossings } from "../../../estimator-core/src/mastery-sim.ts";
import { currentFarmingCropBatch, nextPassiveEvent, passiveStretch, simulateFarmingLeveling, simulateFarmingMastery } from "../../../estimator-core/src/farming-township-sim.ts";
import { currentSkillMethods, fishingActionBatch, miningActionBatch } from "../../../estimator-core/src/current-skill-methods.ts";
import { currentGpActivities } from "../../../estimator-core/src/current-gp-activities.ts";
import { estimateCaveFishDiscovery } from "../../../estimator-core/src/cave-fish-discovery.ts";
import { buildCurrentMethods } from "../../../estimator-core/src/current-methods.ts";
import { advanceClock, affordableBatches, createCapeLedger, runActive, schedulePassiveStretch } from "../../../estimator-core/src/skillcape-ledger.ts";
import { createSkillcapeAdviceSession } from "../../../estimator-core/src/skillcape-routes.ts";
import { COOKING_GLOVE_CHARGE, cookingActionSuccessRatio, fishingActionChances } from "../../../estimator-core/src/rates.ts";
import { DEFAULT_ESTIMATOR_CONFIG } from "../../../estimator-core/src/types.ts";
import { buildSummoningSynergies, type CapeCatalogV2 } from "./catalog-capture.ts";
import { decodeSave, type ParsedSaveFile } from "./decode.ts";
import { buildSnapshotFromSave } from "./game-adapter.ts";
import { collectActiveModifiers, createModifierTable } from "./modifiers.ts";
import { createSyntheticParsedSave } from "./test-fixtures.ts";

const CATALOG_PATH = resolve(process.cwd(), "packages/web/static/catalog.json.gz.b64");
const catalogRaw = gunzipSync(
  Buffer.from(readFileSync(CATALOG_PATH, "utf8").replace(/\s+/g, ""), "base64")
).toString("utf8");
const catalog = JSON.parse(catalogRaw) as CapeCatalogV2;

describe("buildSnapshotFromSave (synthetic fixtures)", () => {
  it("preserves saved bank locks separately from chest quantity", () => {
    const chest = "melvorF:Elder_Chest";
    const save = createSyntheticParsedSave({ bankItems: { [chest]: 2 } });
    save.bank.lockedItems = [chest];
    const snapshot = buildSnapshotFromSave(save, catalog);
    expect(snapshot.lockedItemIds).toEqual([chest]);
    expect(snapshot.items[chest]?.bankQty).toBe(2);
  });

  it("reserves all bank tabs and displaced equipment against permanent slots only", () => {
    const save = createSyntheticParsedSave({
      activeNamespaces: ["melvorD", "melvorF", "melvorAoD"],
      bankItems: { "melvorD:Normal_Logs": 500, "melvorD:Bronze_Sword": 1 },
      equipment: [{ slot: "melvorD:Weapon", item: "melvorD:Bronze_Sword" },
        { slot: "melvorD:Helmet", item: "melvorF:Chapeau_Noir" }],
      shopPurchased: { "melvorD:Extra_Bank_Slot": 2 },
      itemStats: { "melvorF:Bank_Slot_Token": { TimesFound: 100, TimesClaimed: 3 } },
    });
    save.bank.tabs.push({ "melvorAoD:Trader_Crate": 12, "melvorD:Futures_Prophecy": 1 });
    expect(buildSnapshotFromSave(save, catalog).bankFreeSlotsLowerBound).toBe(20);
  });

  it("withholds a bank-space proof for uncertain capacity or an incomplete import", () => {
    const save = createSyntheticParsedSave({ gameMode: "melvorF:Hardcore",
      shopPurchased: { "melvorD:Extra_Bank_Slot": 89 } });
    const bound = () => buildSnapshotFromSave(save, catalog).bankFreeSlotsLowerBound;
    expect(bound()).toBeUndefined();
    save.shop.itemsPurchased["melvorD:Extra_Bank_Slot"] = 88;
    expect(bound()).toBe(107);
    save.header.customNamespaces.push("Custom");
    expect(bound()).toBeUndefined();
    save.header.customNamespaces = [];
    save.diagnostics.exactEofMatch = false;
    expect(bound()).toBeUndefined();
  });

  it("does not count a non-mastery recipe towards Cooking or Base Game completion", () => {
    const save = createSyntheticParsedSave({
      activeNamespaces: ["melvorD", "melvorF"],
      skills: { "melvorD:Cooking": {
        xp: xpForLevel(99) + 1,
        mastery: { actionMastery: { "melvorF:Lemon_Cake": xpForLevel(99) + 1, "melvorF:Apple_Pie": xpForLevel(50) + 1 } },
      } },
    });
    const snapshot = buildSnapshotFromSave(save, catalog);
    const cooking = snapshot.skills["melvorD:Cooking"]!;
    expect(cooking.masteryActions).toHaveLength(31);
    expect(cooking.masteryActions.some(action => action.id === "melvorF:Lemon_Cake")).toBe(false);
    expect(cooking.realmCurrentMasteryLevels).toBe(31 + 49);
    expect(snapshot.currentProgress).toMatchObject({ masteryCurrent: 555 + 49, masteryMax: 54_945 });
  });
  it("counts Malcs Cats separately from other Township buildings for pet purchases", () => {
    const save = createSyntheticParsedSave({
      skills: { "melvorD:Township": { xp: xpForLevel(60) + 1, unlocked: true,
        skillSpecific: { biomes: { "melvorF:Grasslands": {
          buildingsBuilt: { "melvorF:Malcs_Cats": 2, "melvorF:Town_Hall": 5 },
        } } },
      } },
    });
    expect(buildSnapshotFromSave(save, catalog)).toMatchObject({ townshipBuildingCount: 7, townshipMalcsCats: 2 });
  });

  it.each([
    { level: 50, primary: 0, interval: 0, mastery: 0, seconds: 7200,
      yieldQty: 50, capeQty: 62, mxp: 12209.790209790212, pool: 6104.895104895105 },
    { level: 99, primary: 5, interval: -10, mastery: 5, seconds: 5760,
      yieldQty: 110, capeQty: 132, mxp: 44664.71261538379, pool: 22332.356307692826 },
  ])("matches single-plot Farming payouts at mastery $level", (row) => {
    const snapshot = buildSnapshotFromSave(decodeSave(
      readFileSync(resolve(`fixtures/saves/farm-all-m${row.level}.txt`), "utf8")), catalog);
    const farm = snapshot.skills["melvorD:Farming"]!;
    expect(farm).toMatchObject({ level: 99, primaryQtyPct: row.primary,
      intervalModPct: row.interval, masteryXpModPct: row.mastery });
    const mods = emptySimModifiers();
    const cape = { ...mods, farmingYieldBonusPct: 25 };
    expect(farm.masteryActions).toHaveLength(24);
    for (const crop of farm.masteryActions) {
      expect(crop.masteryLevel).toBe(row.level);
      const tree = crop.category === "melvorD:Tree";
      const batch = currentFarmingCropBatch(snapshot, farm, crop, mods)!;
      const harvestQty = row.yieldQty * (tree ? 15 : 1);
      expect(batch).toMatchObject({ plots: 1, harvestQty, plantingXp: tree ? 0 : crop.baseXp,
        xpPerHarvest: tree ? crop.baseXp : crop.baseXp * (1 + harvestQty) });
      expect(currentFarmingCropBatch(snapshot, farm, crop, cape)?.harvestQty).toBe(row.capeQty * (tree ? 15 : 1));
    }
    const potato = farm.masteryActions.find((crop) => crop.productId === "melvorD:Potatoes")!;
    const batch = currentFarmingCropBatch(snapshot, farm, potato, mods)!;
    expect(batch.growthHours * 3600).toBe(row.seconds);
    expect(batch.actionMxpPerHarvest).toBeCloseTo(row.mxp, 7);
    expect(batch.poolMxpPerHarvest).toBeCloseTo(row.pool, 7);
  });

  it.each([
    { fixture: "farm-plant-99", endingPool: 225.03636363636363 },
    { fixture: "farm-harvest-99", endingPool: 212.51818181818183 },
  ])("uses the level after planting for a surviving $fixture crop", ({ fixture, endingPool }) => {
    const snapshot = buildSnapshotFromSave(decodeSave(
      readFileSync(resolve(`fixtures/saves/${fixture}.txt`), "utf8")), catalog);
    const farm = snapshot.skills["melvorD:Farming"]!;
    expect(farm).toMatchObject({ level: 98, masteryPoolXp: 200 });
    const potato = farm.masteryActions.find((crop) => crop.productId === "melvorD:Potatoes")!;
    // Match the compost-protected trial without averaging in failed crops.
    snapshot.globalModifiers.farmingCropsCannotDiePct = 100;
    const batch = currentFarmingCropBatch(snapshot, farm, potato, emptySimModifiers())!;
    expect(batch).toMatchObject({ plantingXp: 8, harvestQty: 10 });
    expect(batch.actionMxpPerHarvest).toBeCloseTo(50.07272727272728, 10);
    expect(farm.masteryPoolXp + batch.poolMxpPerHarvest).toBeCloseTo(endingPool, 10);
  });

  it("includes realm actions unlocked by planting in the harvest mastery formula", () => {
    const snapshot = buildSnapshotFromSave(decodeSave(
      readFileSync(resolve("fixtures/saves/farm-plant-99.txt"), "utf8")), catalog);
    snapshot.globalModifiers.farmingCropsCannotDiePct = 100;
    const original = snapshot.skills["melvorD:Farming"]!;
    const levels = [...original.realmMasteryUnlockLevels!];
    levels[levels.length - 1] = 99;
    const farm = { ...original, realmMasteryUnlockLevels: levels,
      realmUnlockedMasteryActions: levels.filter((level) => level <= original.level).length };
    const potato = farm.masteryActions.find((crop) => crop.productId === "melvorD:Potatoes")!;
    const mods = emptySimModifiers();
    const crossing = currentFarmingCropBatch(snapshot, farm, potato, mods)!;
    const afterPlant = currentFarmingCropBatch(snapshot,
      { ...farm, level: 99, xp: farm.xp + crossing.plantingXp,
        realmUnlockedMasteryActions: levels.filter((level) => level <= 99).length }, potato, mods)!;
    expect(crossing.actionMxpPerHarvest).toBeCloseTo(afterPlant.actionMxpPerHarvest, 10);
    expect(crossing.poolMxpPerHarvest).toBeCloseTo(afterPlant.poolMxpPerHarvest, 10);
  });

  it("rounds the cape-adjusted mastery 52 yield before doubling the allotment quantity", () => {
    const snapshot = buildSnapshotFromSave(decodeSave(
      readFileSync(resolve("fixtures/saves/farm-pair-m52.txt"), "utf8")), catalog);
    const farm = snapshot.skills["melvorD:Farming"]!;
    const crop = farm.masteryActions.find((crop) => crop.productId === "melvorD:Potatoes")!;
    const cape = { ...emptySimModifiers(), farmingYieldBonusPct: 25 };
    expect(currentFarmingCropBatch(snapshot, farm, crop, cape)?.harvestQty).toBe(64);
    expect(currentFarmingCropBatch(snapshot, { ...farm, primaryQtyPct: 5 }, crop, cape)?.harvestQty).toBe(66);
  });

  it("retains the empty first allotment for a funded planting without assuming harvest", () => {
    const save = decodeSave(readFileSync(resolve("fixtures/saves/farm-plant.txt"), "utf8"));
    const snapshot = buildSnapshotFromSave(save, catalog);
    expect(snapshot.farmingSavedPlots).toContainEqual(expect.objectContaining({
      id: "melvorD:AllotmentPlot1", state: 1, compostLevel: 0,
    }));
    const farm = snapshot.skills["melvorD:Farming"]!;
    const stock = { "melvorD:Potato_Seed": 3, "melvorD:Compost": 5 };
    expect(nextPassiveEvent(snapshot, farm, emptySimModifiers(), stock)).toMatchObject({
      kind: "plant", inputs: stock, xp: 8, reaches99: false,
    });
  });

  it.each(["melvorF:Seed_Pouch", "melvorF:Seed_Pouch_II"])("does not promise plain planting with %s equipped", (item) => {
    const save = decodeSave(readFileSync(resolve("fixtures/saves/farm-plant.txt"), "utf8"));
    save.combat.player.equipmentSets[0]!.equipment.push(...createSyntheticParsedSave({
      equipment: [{ slot: "melvorD:Consumable", item }],
    }).combat.player.equipmentSets[0]!.equipment);
    const snapshot = buildSnapshotFromSave(save, catalog);
    expect(nextPassiveEvent(snapshot, snapshot.skills["melvorD:Farming"]!, emptySimModifiers(),
      { "melvorD:Potato_Seed": 3, "melvorD:Compost": 5 })).toBeUndefined();
  });

  it.each([
    ["level-1", 6.467828282828283, 12.903159881644731, 0, 0.2],
    ["mastery-2", 6.901161616161617, 13.340870319355167, 0, 0.2],
    ["mastery-50", 328.664173553719, 335.1038822569125, 9.6, 9.8],
    ["mastery-99", 657.1305815733089, 663.5702902765024, 19.4, 24.6],
    ["skill-99", 6.901161616161617, 13.340870319355167, 0, 0.2],
    ["pool-10", 328.664173553719, 351.85907636975816, 9.6, 9.8],
    ["pool-95", 345.097382231405, 351.85907636975816, 9.6, 9.8],
  ] as const)("charges a log and refreshes Fletching after %s, not before", (tag, gain, nextGain, pres, nextPres) => {
    const snapshot = buildSnapshotFromSave(decodeSave(
      readFileSync(resolve(`fixtures/saves/fletching-${tag}.txt`), "utf8")), catalog);
    const id = "melvorD:Fletching";
    const shafts = "melvorF:Arrow_Shafts";
    const cfg = DEFAULT_ESTIMATOR_CONFIG;
    const factory = createCapeLedger(snapshot, buildCurrentMethods(snapshot, cfg), cfg);
    const state = factory.initial({ progression: true });
    const recipes = () => state.rate.methods.forSkill(id).filter(m => m.outputs[shafts]);
    const first = recipes();
    const logs = ["Normal", "Oak", "Willow", "Teak", "Maple", "Mahogany", "Yew", "Magic", "Redwood"];
    for (const [i, log] of logs.entries()) {
      const input = `melvorD:${log}_Logs`;
      const recipe = first.find(m => m.firstBatchInputs?.[input])!;
      expect(recipe.firstBatchInputs).toEqual({ [input]: 1 });
      expect(recipe.inputs[input]).toBeCloseTo(1 - pres / 100, 10);
      expect(recipe.guaranteedOutputs?.[shafts]).toBe((i + 1) * 15);
      expect(recipe.xp[id]).toBe(5);
      expect(recipe.masteryByAction![shafts]).toBeCloseTo(gain, 9);
      expect(recipe.verifiedCrossing?.masteryLevels).toContain(snapshot.skills[id]!.masteryActions[0]!.masteryLevel + 1);
    }
    const normal = first.find(m => m.inputs["melvorD:Normal_Logs"])!;
    expect(runActive(state, normal, 1, "train", id, "Fletch", 1)).toBe(true);
    for (const _ of factory.refresh(state)) { /* rebuild after the event */ }
    const next = recipes().find(m => m.id === normal.id)!;
    const share = tag === "skill-99" || tag === "level-1" ? 0.25 : 0.5;
    expect(state.pool[id]! - snapshot.skills[id]!.masteryPoolXp).toBeCloseTo(gain * share, 7);
    expect(next.masteryByAction![shafts]).toBeCloseTo(nextGain, 9);
    expect(next.inputs["melvorD:Normal_Logs"]).toBeCloseTo(1 - nextPres / 100, 10);
    expect(normal.hours * 3_600_000).toBeCloseTo(2000);
    expect(next.hours * 3_600_000).toBeCloseTo(tag === "pool-95" ? 1800 : 2000);
    const headless = state.rate.methods.forSkill(id).find(m => m.outputs["melvorD:Headless_Arrows"])!;
    expect(headless.hours).toBe(next.hours);
    expect(headless.firstBatchInputs).toEqual({ [shafts]: 15, "melvorD:Feathers": 15 });
    expect(headless.guaranteedOutputs?.["melvorD:Headless_Arrows"]).toBe(15);
  });

  it.each([
    [25, "melvorF:Bronze_Javelin", 5],
    [50, "melvorF:Topaz_Bolts", 3],
  ] as const)("uses the starting category quantity on the %i%% Fletching crossing", (pct, product, base) => {
    const snapshot = buildSnapshotFromSave(decodeSave(
      readFileSync(resolve(`fixtures/saves/fletching-pool-${pct}.txt`), "utf8")), catalog);
    const id = "melvorD:Fletching";
    const skill = snapshot.skills[id]!;
    const cfg = DEFAULT_ESTIMATOR_CONFIG;
    const factory = createCapeLedger(snapshot, buildCurrentMethods(snapshot, cfg), cfg);
    const state = factory.initial({ progression: true });
    const recipe = () => state.rate.methods.forSkill(id).find(m => m.outputs[product])!;
    const first = recipe();
    expect(first.guaranteedOutputs?.[product]).toBe(base);
    expect(first.verifiedCrossing?.poolPcts).toContain(pct);
    expect(runActive(state, first, 1, "train", id, "Fletch", 1)).toBe(true);
    for (const _ of factory.refresh(state)) { /* rebuild after the event */ }
    expect(recipe().guaranteedOutputs?.[product]).toBe(base + 1);
    expect(state.rate.methods.forSkill(id).find(m => m.outputs["melvorD:Headless_Arrows"])!
      .guaranteedOutputs?.["melvorD:Headless_Arrows"]).toBe(15);
    const action = skill.masteryActions.find(a => a.productId === product)!;
    const result = simulateSkillMastery({
      snapshot, skill: { ...skill, masteryActions: [action] }, mods: emptySimModifiers(), unitHours: new Map(),
      bankBudget: new Map(action.inputs.map(c => [c.itemId, snapshot.items[c.itemId]!.bankQty])),
      stopAtPoolPct: pct + 0.0005,
    });
    expect(result.blocker).toBeUndefined();
    expect(result.produced?.get(product)).toBe(2 * base + 1);
    expect(result.finalPoolPct * skill.baseMasteryPoolCap / 100 - skill.masteryPoolXp)
      .toBeCloseTo((first.masteryByAction![action.id]! + recipe().masteryByAction![action.id]!) / 2, 7);
  });

  it.each([0, 1, 100])("prices the Standard gap course with %i Crow and Monkey charges", (count) => {
    const snapshot = buildSnapshotFromSave(decodeSave(
      readFileSync(resolve(`fixtures/saves/agility-crow-monkey-${count}.txt`), "utf8")), catalog);
    const skill = snapshot.skills["melvorD:Agility"]!;
    const simulate = () => simulateSkillMastery({
      snapshot, skill, mods: emptySimModifiers(), unitHours: new Map(), stopAtPoolPct: 0.00003,
    });
    const result = simulate();
    expect(result.blocker).toBeUndefined();
    expect(result.plan.steps.map(s => s.actionId)).toEqual(["melvorF:CargoNet", "melvorF:RopeJump"]);
    expect(result.finalPoolPct * skill.baseMasteryPoolCap / 100).toBeCloseTo(23.225, 8);
    snapshot.activeSummoningSynergyKey = "melvorF:Mole|melvorF:Pig";
    expect(simulate().blocker).toContain("charge depletion");
  });

  it.each([
    ["skill-99", 168.82756051076805, 0.25, 0, 0, 0, 5],
    ["mastery-10", 169.28601295978652, 0.5, 0, 0, 0, 5],
    ["mastery-20", 356.7050190585096, 0.5, 0, 5, 5, 5],
    ["mastery-99", 1837.315167238422, 0.5, 20, 25, 30, 35],
    ["pool-10", 918.9620373546787, 0.5, 10, 10, 10, 15],
    ["pool-25", 964.9101392224127, 0.5, 10, 10, 15, 15],
    ["pool-50", 964.9101392224127, 0.5, 15, 10, 20, 15],
    ["pool-95", 964.9101392224127, 0.5, 20, 10, 20, 25],
  ] as const)("applies Smithing bonuses after the funded %s action", (tag, gain, share, pres, dbl, nextPres, nextDbl) => {
    const save = decodeSave(readFileSync(resolve(`fixtures/saves/smithing-${tag}.txt`), "utf8"));
    const snapshot = buildSnapshotFromSave(save, catalog);
    const id = "melvorD:Smithing";
    const bar = "melvorD:Bronze_Bar";
    const config = DEFAULT_ESTIMATOR_CONFIG;
    const factory = createCapeLedger(snapshot, buildCurrentMethods(snapshot, config), config);
    const state = factory.initial({ progression: true });
    const smelt = () => state.rate.methods.forSkill(id).find(method => method.id === `skill:${id}:${bar}`)!;
    const first = smelt();
    expect(first.masteryByAction![bar]).toBeCloseTo(gain, 9);
    expect(first.verifiedCrossing?.masteryLevels).toContain(snapshot.skills[id]!.masteryActions[0]!.masteryLevel + 1);
    expect(first.inputs["melvorD:Copper_Ore"]).toBeCloseTo(1 - pres / 100);
    expect(first.outputs[bar]).toBeCloseTo(1 + dbl / 100);
    expect(runActive(state, first, 1, "train", id, "Smelt", 1)).toBe(true);
    for (const _ of factory.refresh(state)) { /* rebuild at the crossing */ }
    expect(state.pool[id]).toBeCloseTo(snapshot.skills[id]!.masteryPoolXp + gain * share, 7);
    expect(smelt().inputs["melvorD:Copper_Ore"]).toBeCloseTo(1 - nextPres / 100);
    expect(smelt().outputs[bar]).toBeCloseTo(1 + nextDbl / 100);
    if (tag === "pool-10") expect(smelt().masteryByAction![bar]).toBeCloseTo(983.8377304888509, 9);
    if (tag === "skill-99") expect(smelt().masteryByAction![bar]).toBeCloseTo(187.31229035639413, 9);
  });

  it.each([
    ["cape-mastery-10", [1, 2, 3, 4, 6], 1],
    ["coal-superior", [1, 1, 2, 2, 3], 1.5],
  ] as const)("uses the funded %s bar costs once and never promises the bonus bar", (tag, costs, yieldPerBar) => {
    const save = decodeSave(readFileSync(resolve(`fixtures/saves/smithing-${tag}.txt`), "utf8"));
    const snapshot = buildSnapshotFromSave(save, catalog);
    const id = "melvorD:Smithing";
    const methods = [...currentSkillMethods(snapshot, DEFAULT_ESTIMATOR_CONFIG, new Set([id]))];
    const names = ["Steel", "Mithril", "Adamantite", "Runite", "Dragonite"];
    for (const [i, name] of names.entries()) {
      const bar = `melvorD:${name}_Bar`;
      const method = methods.find((m) => m.id === `skill:${id}:${bar}`)!;
      expect(method.firstBatchInputs?.["melvorD:Coal_Ore"]).toBe(costs[i]);
      expect(method.inputs["melvorD:Coal_Ore"]).toBe(costs[i]);
      expect(method.outputs[bar]).toBe(yieldPerBar);
      expect(method.guaranteedOutputs?.[bar]).toBe(1);
      const source = snapshot.items[bar]!.sources.find((s) => s.sourceId === id)!;
      expect(source.inputs?.find((input) => input.itemId === "melvorD:Coal_Ore")?.quantity).toBe(costs[i]);
    }
    const skill = snapshot.skills[id]!;
    const steel = skill.masteryActions.find((a) => a.id === "melvorD:Steel_Bar")!;
    steel.masteryLevel = 10;
    const next = [...currentSkillMethods(snapshot, DEFAULT_ESTIMATOR_CONFIG, new Set([id]))]
      .find((m) => m.id === `skill:${id}:${steel.id}`)!;
    expect(next.outputs[steel.id]).toBeCloseTo(yieldPerBar + 0.05);
    expect(next.guaranteedOutputs?.[steel.id]).toBe(1);
    expect(!!next.verifiedCrossing).toBe(tag === "cape-mastery-10");
  });

  it("credits only direct pool XP for a Superior cape sword regardless of which recipe comes first", () => {
    const save = decodeSave(readFileSync(resolve("fixtures/saves/smithing-coal-superior.txt"), "utf8"));
    const snapshot = buildSnapshotFromSave(save, catalog);
    const skill = snapshot.skills["melvorD:Smithing"]!;
    const bar = skill.masteryActions.find((a) => a.id === "melvorD:Bronze_Bar")!;
    const sword = skill.masteryActions.find((a) => a.id === "melvorD:Bronze_Sword")!;
    const mods = emptySimModifiers();
    expect(skill.masteryTokenChancePct).toBeGreaterThan(0);
    expect(smithingCrossings(snapshot, skill, mods, bar)).toBeUndefined();
    const method = [...currentSkillMethods(snapshot, DEFAULT_ESTIMATOR_CONFIG, new Set([skill.id]))]
      .find((m) => m.id === `skill:${skill.id}:${sword.id}`)!;
    expect(method.verifiedCrossing?.masteryLevels).toContain(10);
    const directPoolXp = method.masteryByAction![sword.id]! / 2;

    for (const masteryActions of [[bar, sword], [sword, bar]]) {
      const result = simulateSkillMastery({
        snapshot, skill: { ...skill, masteryActions }, mods, unitHours: new Map(),
        bankBudget: new Map([[bar.id, snapshot.items[bar.id]!.bankQty]]),
        forcedOrder: [sword.id], stopAtPoolPct: 0.00001,
      });
      expect(result.reachedTarget).toBe(true);
      expect(result.plan.steps).toMatchObject([{ actionId: sword.id, actionsCount: 1, fromLevel: 9, toLevel: 10 }]);
      expect(result.finalPoolPct * skill.baseMasteryPoolCap / 100 - skill.masteryPoolXp).toBeCloseTo(directPoolXp, 9);
    }
  });

  it("prices a projected ordinary cape once and keeps relic and tablet-dependent recipes unavailable", () => {
    const id = "melvorD:Smithing";
    const steel = "melvorD:Steel_Bar";
    const bronze = "melvorD:Bronze_Bar";
    const load = () => decodeSave(readFileSync(resolve("fixtures/saves/smithing-mastery-10.txt"), "utf8"));
    const evaluate = (save: ParsedSaveFile) => {
      const snapshot = buildSnapshotFromSave(save, catalog);
      const skill = snapshot.skills[id]!;
      const methods = [...currentSkillMethods(snapshot, DEFAULT_ESTIMATOR_CONFIG, new Set([id]))];
      return { snapshot, skill, methods, steel: skill.masteryActions.find((action) => action.id === steel)! };
    };
    const plain = evaluate(load());
    expect(plain.methods.some((method) => method.sourceId === id && method.id === `skill:${id}:${steel}`)).toBe(true);
    expect(smithingCrossings(plain.snapshot, plain.skill, emptySimModifiers(), plain.steel)).toBeDefined();

    const cape = load();
    cape.combat.player.equipmentSets[0]!.equipment.push(...createSyntheticParsedSave({
      equipment: [{ slot: "melvorD:Cape", item: "melvorD:Smithing_Skillcape" }],
    }).combat.player.equipmentSets[0]!.equipment);
    const active = evaluate(cape);
    expect(active.steel.inputs.find((input) => input.itemId === "melvorD:Coal_Ore")?.quantity).toBe(1);
    expect(smithingCrossings(active.snapshot, active.skill, emptySimModifiers())).toBeDefined();
    expect(active.methods.find((method) => method.id === `skill:${id}:${bronze}`)?.verifiedCrossing).toBeDefined();
    expect(plain.steel.inputs.find((input) => input.itemId === "melvorD:Coal_Ore")?.quantity).toBe(2);

    cape.combat.player.equipmentSets[0]!.equipment.find((slot) => slot.item === "melvorD:Smithing_Skillcape")!.equipped = false;
    expect(evaluate(cape).steel.smithingModifiers).toBeUndefined();

    // Fake relic keys on a Standard save do not grant the Smithing master relic.
    const fakeRelic = load();
    fakeRelic.skills[id]!.relics = { "melvorD:Melvor": { one: 1, two: 1, three: 1, four: 1, five: 1 } };
    expect(evaluate(fakeRelic).steel.smithingModifiers?.removeCoalCosts).toBeUndefined();

    // Even all five real Melvor Smithing relics do not activate outside Ancient Relics modes.
    const standardRealRelics = load();
    standardRealRelics.header.activeNamespaces = [...new Set([...(standardRealRelics.header.activeNamespaces ?? []), "melvorAoD"])];
    standardRealRelics.skills[id]!.relics = {
      "melvorD:Melvor": {
        "melvorAoD:SmithingRelic1": 1,
        "melvorAoD:SmithingRelic2": 1,
        "melvorAoD:SmithingRelic3": 1,
        "melvorAoD:SmithingRelic4": 1,
        "melvorAoD:SmithingRelic5": 1,
      },
    };
    expect(evaluate(standardRealRelics).steel.smithingModifiers?.removeCoalCosts).toBeUndefined();

    // Four of five relics on Ancient Relics still do not complete the master relic.
    const fourRelics = load();
    fourRelics.header.activeNamespaces = [...new Set([...(fourRelics.header.activeNamespaces ?? []), "melvorAoD"])];
    fourRelics.gameMode = "melvorAoD:AncientRelics";
    fourRelics.skills[id]!.relics = {
      "melvorD:Melvor": {
        "melvorAoD:SmithingRelic1": 1,
        "melvorAoD:SmithingRelic2": 1,
        "melvorAoD:SmithingRelic3": 1,
        "melvorAoD:SmithingRelic4": 1,
      },
    };
    expect(evaluate(fourRelics).steel.smithingModifiers?.removeCoalCosts).toBeUndefined();

    // All five exact Melvor Smithing relics on Ancient Relics with AoD active grant removeCoalCosts.
    const relic = load();
    relic.header.activeNamespaces = [...new Set([...(relic.header.activeNamespaces ?? []), "melvorAoD"])];
    relic.gameMode = "melvorAoD:AncientRelics";
    relic.skills[id]!.relics = {
      "melvorD:Melvor": {
        "melvorAoD:SmithingRelic1": 1,
        "melvorAoD:SmithingRelic2": 1,
        "melvorAoD:SmithingRelic3": 1,
        "melvorAoD:SmithingRelic4": 1,
        "melvorAoD:SmithingRelic5": 1,
      },
    };
    const removed = evaluate(relic);
    expect(removed.steel.smithingModifiers?.removeCoalCosts).toBe(true);
    expect(removed.methods.some((method) => method.id === `skill:${id}:${steel}`)).toBe(false);
    expect(smithingCrossings(removed.snapshot, removed.skill, emptySimModifiers(), removed.steel)).toBeUndefined();

    const projected = emptySimModifiers();
    projected.smithingCoalCostPct = -50;
    expect(smithingCrossings(plain.snapshot, plain.skill, projected, plain.steel)).toBeDefined();
    expect([...currentSkillMethods(plain.snapshot, DEFAULT_ESTIMATOR_CONFIG, new Set([id]), projected)]
      .find((method) => method.id === `skill:${id}:${steel}`)?.inputs["melvorD:Coal_Ore"]).toBe(1);
    expect([...currentSkillMethods(active.snapshot, DEFAULT_ESTIMATOR_CONFIG, new Set([id]), projected)]
      .some((method) => method.id === `skill:${id}:${steel}`)).toBe(false);
    const steelItem = plain.snapshot.items[steel]!;
    const smithOnly = {
      ...plain.snapshot,
      items: { ...plain.snapshot.items, [steel]: {
        ...steelItem, sources: steelItem.sources.filter((source) => source.sourceId === id),
      } },
    };
    const projectedHours = computeItemUnitHours(smithOnly, projected).get(steel)!;
    expect(projectedHours).toBeLessThan(computeItemUnitHours(smithOnly, emptySimModifiers()).get(steel)!);
    // Compare the same Smithing source on both sides, not an alternative monster drop.
    const equippedOnly = { ...smithOnly, skills: active.snapshot.skills };
    expect(projectedHours).toBeCloseTo(computeItemUnitHours(equippedOnly, emptySimModifiers()).get(steel)!, 9);

    const synergy = load();
    synergy.combat.player.equipmentSets[0]!.equipment.push(...createSyntheticParsedSave({
      equipment: [
        { slot: "melvorD:Summon1", item: "melvorF:Summoning_Familiar_Devil" },
        { slot: "melvorD:Summon2", item: "melvorF:Summoning_Familiar_Salamander" },
      ],
    }).combat.player.equipmentSets[0]!.equipment);
    synergy.skills["melvorD:Summoning"]!.skillSpecific = {
      marksUnlocked: { "melvorF:Devil": 61, "melvorF:Salamander": 61 },
    };
    const flat = evaluate(synergy);
    expect(flat.steel.smithingModifiers?.flatCoalCost).toBe(-3);
    expect(flat.methods.some((method) => method.id === `skill:${id}:${steel}`)).toBe(false);
    const simulation = simulateSkillMastery({
      snapshot: flat.snapshot, skill: { ...flat.skill, masteryActions: [flat.steel] },
      mods: emptySimModifiers(), unitHours: new Map(),
      bankBudget: new Map([["melvorD:Iron_Ore", 100], ["melvorD:Coal_Ore", 100]]),
    });
    expect(simulation.reachedTarget).toBe(false);
    expect(simulation.blocker).toContain("modified recipe");
    expect(simulation.plan.steps).toHaveLength(0);
  });

  it("captures item-scoped Smithing cost modifiers on the affected recipe only", () => {
    const save = decodeSave(readFileSync(resolve("fixtures/saves/smithing-mastery-10.txt"), "utf8"));
    const cape = "melvorD:Smithing_Skillcape";
    save.combat.player.equipmentSets[0]!.equipment.push(...createSyntheticParsedSave({
      equipment: [{ slot: "melvorD:Cape", item: cape }],
    }).combat.player.equipmentSets[0]!.equipment);
    const modifiedCatalog = {
      ...catalog,
      allItemModifiers: {
        ...catalog.allItemModifiers,
        [cape]: {
          ...catalog.allItemModifiers![cape]!,
          modifiers: [{ modifierId: "melvorD:skillCostReduction", value: 10,
            skillId: "melvorD:Smithing", itemId: "melvorD:Iron_Ore" }],
        },
      },
    };
    const snapshot = buildSnapshotFromSave(save, modifiedCatalog);
    const actions = snapshot.skills["melvorD:Smithing"]!.masteryActions;
    expect(actions.find((action) => action.id === "melvorD:Steel_Bar")?.smithingModifiers?.itemCostModified).toBe(true);
    expect(actions.find((action) => action.id === "melvorD:Bronze_Bar")?.smithingModifiers).toBeUndefined();
  });

  it.each([
    ["wood-10-pool-exact", 27.02121212121212, 10, 2, 1.05],
    ["wood-99-pool-exact", 294.975, 99, 11, 1.45],
    ["wood-pool-10", 3.166666666666667, 2, 11, 1],
    ["wood-pool-25", 3.325, 2, 11, 1.05],
    ["wood-pool-50", 3.325, 2, 11, 1.05],
    ["wood-pool-95", 3.325, 2, 11, 1.05],
    ["wood-tier-99", 301.44166666666666, 99, 11, 1.45],
  ] as const)("refreshes the next Normal cut, not the crossing cut, on %s", (tag, gain, level, unlocked, quantity) => {
    const save = decodeSave(readFileSync(resolve(`fixtures/saves/${tag}.txt`), "utf8"));
    const snapshot = buildSnapshotFromSave(save, catalog);
    const id = "melvorD:Woodcutting";
    const normal = "melvorD:Normal";
    const start = snapshot.skills[id]!;
    const config = DEFAULT_ESTIMATOR_CONFIG;
    const factory = createCapeLedger(snapshot, buildCurrentMethods(snapshot, config), config);
    const state = factory.initial({ progression: true });
    const cut = () => state.rate.methods.forSkill(id).find((method) => method.id === `skill:${id}:${normal}`)!;
    const nest = "melvorD:Bird_Nest";
    const initialNests = cut().outputs[nest]!;
    const logs = { "melvorD:Oak_Logs": 2 };
    if (tag === "wood-pool-50") expect(state.rate.methods.saleValue(logs)).toBe(10);
    expect(cut().masteryByAction![normal]).toBeCloseTo(gain, 9);
    expect(cut().verifiedCrossing?.masteryLevels).toContain(level);
    expect(runActive(state, cut(), 1, "train", id, "Chop", 1)).toBe(true);
    for (const _ of factory.refresh(state)) { /* drain the rate rebuild */ }
    expect(state.pool[id]).toBeCloseTo(start.masteryPoolXp + gain / 4, 8);
    const updated = state.rate.snapshot.skills[id]!;
    expect(updated.realmUnlockedMasteryActions).toBe(unlocked);
    expect(updated.masteryActions.find((action) => action.id === normal)?.masteryLevel).toBe(level);
    expect(cut().hours * 3_600_000).toBeCloseTo(level === 99 ? 2800 : 3000);
    expect(cut().outputs["melvorD:Normal_Logs"]).toBeCloseTo(quantity);
    if (tag === "wood-pool-10") expect(cut().masteryByAction![normal]).toBeCloseTo((11 * 21 / 1980 + 4) * 1.5 * 1.05, 9);
    if (tag === "wood-pool-50") expect(state.rate.methods.saleValue(logs)).toBe(15);
    if (tag === "wood-pool-95") {
      expect(initialNests).toBe(0.005);
      expect(cut().outputs[nest]).toBe(0.01);
      // Another rate refresh must neither drop the earned bonus nor award it twice.
      const nextMastery = xpForLevel(level + 1) + 1;
      state.mastery[normal] = nextMastery - start.masteryActions.find((a) => a.id === normal)!.masteryXp;
      for (const _ of factory.refresh(state)) { /* drain */ }
      expect(state.rate.snapshot.skills[id]!.masteryActions.find((a) => a.id === normal)?.masteryLevel).toBe(level + 1);
      expect(cut().outputs[nest]).toBe(0.01);
    }
  });

  it.each(["idle-miolite-hardcore", "idle-miolite-hardcore-plus-one"])(
    "separates the recorded Monarch peak from unverified Drowsy upkeep in %s", (tag) => {
      const snapshot = buildSnapshotFromSave(decodeSave(readFileSync(resolve(`fixtures/saves/${tag}.txt`), "utf8")), catalog);
      const combat = snapshot.combatCatalog!;
      const mods = emptySimModifiers();
      const monster = snapshot.monsters["melvorF:MioliteMonarch"]!;
      // Reproduce the Wind Wave-only control separately from the optimizer's optional extra spells.
      const controlled = { ...snapshot, combatCatalog: { ...combat, curses: [], auroras: [],
        spells: combat.spells.filter((spell) => spell.id === "melvorD:WindWave"),
        prayers: combat.prayers.filter((p) => ["melvorF:Mystic_Will", "melvorF:Mystic_Lore"].includes(p.id)),
      } };
      const loadout = buildVirtualCombatLoadout({ snapshot: controlled, style: "magic", mods, progressionMode: "owned",
        ownedSupplies: { usePrayer: true } });
      const fight = evaluateDetailedMonsterFight({ snapshot: controlled, loadout, mods, monster });
      expect(fight.enemyMaxHitAfterDr).toBe(148);
      expect(fight.eligibility).toBe("unresolved");
      expect(fight.safetyReason).toContain("Drowsy");
      const auxiliary = evaluateDetailedMonsterFight({ snapshot, monster, mods,
        loadout: { ...loadout, auxiliarySpellsActive: true } });
      expect(auxiliary.eligibility).toBe("unresolved");
      expect(auxiliary.safetyReason).toContain("auxiliary spell");
    });
  it.each([["stab", "Attack"], ["slash", "Strength"], ["block", "Defence"]] as const)(
    "times the first %s Plant attempt without claiming a training time", (style, skill) => {
      const snapshot = buildSnapshotFromSave(decodeSave(
        readFileSync(resolve(`fixtures/saves/${style}-plant-boundary.txt`), "utf8")), catalog);
      const result = simulateCombatCompletion({ snapshot, mods: emptySimModifiers() });
      const message = result.blockers.find(s => s.toLowerCase().includes(`unboosted ${style}`));
      expect(message).toContain(`${skill} crosses level 10`);
      expect(message).toContain("at least 2 damage");
      expect(message).toContain("first attempt at 7s, retry at 11s if it misses");
      expect(result.trainingFights).toEqual([]);
      expect(result.xpSegments).toEqual([]);
      snapshot.combat.attackIntervalMs = 3500;
      expect(simulateCombatCompletion({ snapshot, mods: emptySimModifiers() }).blockers.some(
        line => line.includes("first attempt"))).toBe(false);
    });

  it.each([
    ["pair-10", 3850, 6750], ["pair-20", 3750, 6550], ["pair-30", 3600, 6350],
    ["pair-40", 3500, 6150], ["pair-50", 3400, 5950], ["pair-60", 3250, 5700],
    ["pair-70", 3150, 5500], ["pair-80", 3000, 5300], ["pair-90", 2900, 5100],
    ["pair-99", 2900, 5100], ["tier-10", 3850, 7000], ["skill-99", 4000, 7000],
    ["pool-10", 4000, 7000], ["pool-25", 4000, 7000], ["early", 3850, 7000],
  ] as const)("refreshes each Agility award on the gap course: %s", (tag, cargo, rope) => {
    const snapshot = buildSnapshotFromSave(decodeSave(
      readFileSync(resolve(`fixtures/saves/agility-gap-${tag}.txt`), "utf8")), catalog);
    const id = "melvorD:Agility";
    const cfg = DEFAULT_ESTIMATOR_CONFIG;
    const factory = createCapeLedger(snapshot, buildCurrentMethods(snapshot, cfg), cfg);
    const state = factory.initial({ progression: true });
    const lap = () => state.rate.methods.forSkill(id).find((m) => m.agilityObstacles)!.agilityObstacles!;
    const first = lap()[0]!;
    const startPool = state.pool[id]!;
    expect(first.guaranteedGp).toBe(6);
    expect(runActive(state, first, 1, "train", id, "Run", 1)).toBe(true);
    for (const _ of factory.refresh(state)) { /* drain */ }
    const second = lap()[1]!;
    expect(second.guaranteedGp).toBe(tag === "pool-25" || tag === "early" ? 45 : 41);
    if (tag === "skill-99" || tag === "pool-10") {
      expect(state.pool[id]! - startPool).toBeCloseTo(tag === "skill-99" ? 4.2227272727 : 8.4454545455, 8);
      expect(second.masteryByAction!["melvorF:RopeJump"]).toBeCloseTo(31.06241944764, 8);
    }
    expect(runActive(state, second, 1, "train", id, "Run", 1)).toBe(true);
    for (const _ of factory.refresh(state)) { /* drain */ }
    expect(lap().map((m) => Math.round(m.hours * 3_600_000))).toEqual([cargo, rope]);
    if (tag === "skill-99") expect(state.pool[id]! - startPool).toBeCloseTo(19.7539369967, 8);
  });

  it.each([
    ["early", 100, 0.1439444444444444],
    ["skill-99", 1, 4 / 3600],
  ] as const)("stops carried Agility training on the %s course after %i obstacle(s)", (tag, obstacles, hours) => {
    const snapshot = buildSnapshotFromSave(decodeSave(
      readFileSync(resolve(`fixtures/saves/agility-gap-${tag}.txt`), "utf8")), catalog);
    const agility = snapshot.skills["melvorD:Agility"]!;
    const threshold = xpForLevel(99);
    for (const skill of Object.values(snapshot.skills)) {
      if (skill === agility) continue;
      skill.level = skill.virtualLevel = 99;
      skill.xp = threshold + 1;
    }
    if (tag === "early") {
      agility.level = 98;
      agility.xp = threshold - 1049;
    }
    expect(agility.level).toBe(98);
    // The scaled run crosses the 25% pool before Rope Jump; the natural case stops at Cargo Net.
    const remainingGp = tag === "early" ? 74002550 : snapshot.gp + 6;
    const cfg = DEFAULT_ESTIMATOR_CONFIG;
    const methods = buildCurrentMethods(snapshot, cfg);
    const work = createSkillcapeAdviceSession(snapshot, methods, cfg, { comparison: { rows: [] } },
      { unlocks: [] }).capeProgress();
    let result = work.next();
    while (!result.done) result = work.next();
    expect(result.value.blocker).toBeUndefined();
    expect(result.value.remainingGp).toBe(remainingGp);
    if (tag === "early") {
      expect(remainingGp - snapshot.gp).toBe(50 * 6 + 50 * 45);
    }
    expect(result.value.skillsHours).toBeCloseTo(hours, 12);
    expect(result.value.next).toMatchObject({ action: "Agility: Cargo Net", quantity: 1 });
  });

  it("advances funded Potato timers, mastery and capped pool XP without spending random seed returns", () => {
    const snapshot = buildSnapshotFromSave(decodeSave(
      readFileSync(resolve("fixtures/saves/farm-funded-pool.txt"), "utf8")), catalog);
    const farm = snapshot.skills["melvorD:Farming"]!;
    const replay = passiveStretch(snapshot, farm, emptySimModifiers());
    const harvests = replay.events.filter((e) => e.kind === "harvest");
    const timers = replay.events.filter((e) => e.kind === "growth");
    expect(harvests).toHaveLength(1850);
    expect(replay.blocker).toContain("Reserve three Potato Seeds");
    expect(harvests.slice(419, 421).map((e) => e.quantity)).toEqual([88, 106]);
    expect(timers.slice(419, 421).map((e) => e.wallHours)).toEqual([2, 1.8]);
    expect(harvests.slice(977, 979).map((e) => e.quantity)).toEqual([106, 110]);
    expect(timers.slice(1704, 1706).map((e) => e.wallHours)).toEqual([1.8, 1.6]);
    expect(harvests[1795]!.poolMasteryXp).toBeCloseTo(6788.570227868855, 7);
    expect(harvests[1796]!.poolMasteryXp).toBe(0);
    expect(harvests.reduce((n, h) => n + h.quantity!, 0)).toBe(186758);
    expect(replay.events.reduce((n, e) => n + (e.xp ?? 0), 0)).toBe(1508864);
    expect(harvests.reduce((n, h) => n + h.actionMasteryXp!, 0)).toBeCloseTo(80332264.09242159, 6);
    expect(harvests.reduce((n, h) => n + h.poolMasteryXp!, farm.masteryPoolXp)).toBe(19500000);
    const short = passiveStretch(snapshot, farm, emptySimModifiers(), { "melvorD:Potato_Seed": 60, "melvorD:Compost": 9250 });
    expect(short.events.reduce((n, e) => n + (e.quantity ?? 0), 0)).toBe(518);
    expect(short.wallHours).toBe(40);
  });

  it.each([
    { fixture: "farm-pair-m50", quantity: 50, seconds: 7200 },
    { fixture: "farm-pair-pool50", quantity: 52, seconds: 7200 },
    { fixture: "farm-pair-pool95", quantity: 52, seconds: 6480 },
    { fixture: "farm-pair-m99-pool95", quantity: 110, seconds: 5760 },
  ])("reimports intrinsic Farming bonuses from $fixture without Compost", ({ fixture, quantity, seconds }) => {
    const snapshot = buildSnapshotFromSave(decodeSave(
      readFileSync(resolve(`fixtures/saves/${fixture}.txt`), "utf8")), catalog);
    const farm = snapshot.skills["melvorD:Farming"]!;
    // Isolate the controlled first empty plot and leave the target ahead of the replay.
    snapshot.farmingSavedPlots = snapshot.farmingSavedPlots!.filter((plot) => plot.id === "melvorD:AllotmentPlot1");
    farm.level = 98;
    farm.xp = xpForLevel(99) - 10000;
    const replay = passiveStretch(snapshot, farm, emptySimModifiers(), { "melvorD:Potato_Seed": 3 });
    expect(snapshot.standardPlantingCost).toBe(true);
    expect(snapshot.standardPotatoGrowth).toBe(true);
    expect(replay.events.map((event) => event.kind)).toEqual(["plant", "growth", "harvest"]);
    expect(replay.events[0]!.inputs).toEqual({ "melvorD:Potato_Seed": 3 });
    expect(replay.events[1]!.wallHours).toBe(seconds / 3600);
    expect(replay.events[2]!.quantity).toBe(quantity);
  });

  it("does not accept an equipped Farming cape or charge-bearing gear as ordinary Potato replay", () => {
    for (const item of ["melvorD:Farming_Skillcape", "melvorF:Seed_Pouch"]) {
      const save = decodeSave(readFileSync(resolve("fixtures/saves/farm-plant.txt"), "utf8"));
      const slot = item === "melvorD:Farming_Skillcape" ? "melvorD:Cape" : "melvorD:Consumable";
      save.combat.player.equipmentSets[0]!.equipment.push(...createSyntheticParsedSave({
        equipment: [{ slot, item }],
      }).combat.player.equipmentSets[0]!.equipment);
      const snapshot = buildSnapshotFromSave(save, catalog);
      expect(snapshot.standardPlantingCost).toBe(false);
      expect(passiveStretch(snapshot, snapshot.skills["melvorD:Farming"]!, emptySimModifiers(),
        { "melvorD:Potato_Seed": 3, "melvorD:Compost": 5 }).events).toEqual([]);
    }
  });

  it("retains the saved reduced timer when reimporting a growing Potato crop", () => {
    const snapshot = buildSnapshotFromSave(decodeSave(
      readFileSync(resolve("fixtures/saves/farm-pair-m99-pool95.txt"), "utf8")), catalog);
    const farm = snapshot.skills["melvorD:Farming"]!;
    farm.level = 98;
    farm.xp = xpForLevel(99) - 10000;
    snapshot.farmingSavedPlots = [{ id: "melvorD:AllotmentPlot1", state: 2, plantedId: "melvorD:Potatoes",
      compostLevel: 0, growthSeconds: 5760, timer: { ticksLeft: 2, maxTicks: 115200 } }];
    const replay = passiveStretch(snapshot, farm, emptySimModifiers(), { "melvorD:Potato_Seed": 3 });
    expect(replay.events[0]).toMatchObject({ kind: "growth", wallHours: 100 / 3_600_000 });
    expect(replay.events[1]).toMatchObject({ kind: "harvest", quantity: 110 });
    expect(replay.events[2]!.inputs).toEqual({ "melvorD:Potato_Seed": 3 });
    expect(replay.events[3]!.wallHours).toBe(1.6);
  });

  it("keeps equality at mastery 1 and applies the 10% bonus only to later harvests", () => {
    const snapshot = buildSnapshotFromSave(decodeSave(
      readFileSync(resolve("fixtures/saves/farm-pool-crossing.txt"), "utf8")), catalog);
    const farm = snapshot.skills["melvorD:Farming"]!;
    const harvests = passiveStretch(snapshot, farm, emptySimModifiers()).events.filter((e) => e.kind === "harvest");
    const first = farm.masteryActions[0]!.masteryXp + harvests[0]!.actionMasteryXp!;
    expect(first).toBe(83);
    expect(first + harvests[1]!.actionMasteryXp!).toBeCloseTo(132.26727272727274, 10);
  });

  it("uses the pre-harvest pool share at skill 99 and stops on a winning planting", () => {
    for (const via of ["harvest", "plant"]) {
      const snapshot = buildSnapshotFromSave(decodeSave(
        readFileSync(resolve(`fixtures/saves/farm-${via}-99.txt`), "utf8")), catalog);
      const farm = snapshot.skills["melvorD:Farming"]!;
      const result = passiveStretch(snapshot, farm, emptySimModifiers());
      expect(result.reachedTarget).toBe(true);
      expect(result.events.at(-1)).toMatchObject({ kind: via, reaches99: true });
      if (via === "plant") expect(result.wallHours).toBe(0);
      else expect(result.events.at(-1)!.poolMasteryXp).toBeCloseTo(12.51818181818183, 10);
    }
  });

  it("reserves three plantings but earns each Potato harvest only when its timer ends", () => {
    const snapshot = buildSnapshotFromSave(decodeSave(
      readFileSync(resolve("fixtures/saves/farm-three-cycles.txt"), "utf8")), catalog);
    const farm = snapshot.skills["melvorD:Farming"]!;
    const cfg = DEFAULT_ESTIMATOR_CONFIG;
    const state = createCapeLedger(snapshot, buildCurrentMethods(snapshot, cfg), cfg).initial({ progression: true });
    const stretch = passiveStretch(snapshot, farm, emptySimModifiers(), state.stock);
    expect(stretch.wallHours).toBe(6);
    schedulePassiveStretch(state, stretch);
    expect(state.stock["melvorD:Potato_Seed"] ?? 0).toBe(0);
    expect(state.stock["melvorD:Compost"] ?? 0).toBe(0);
    advanceClock(state, 1.99);
    expect(state.xp[farm.id]).toBe(8);
    expect(state.stock["melvorD:Potatoes"] ?? 0).toBe(0);
    advanceClock(state, 0.01);
    expect(state.xp[farm.id]).toBe(96);
    expect(state.stock["melvorD:Potatoes"]).toBe(10);
    advanceClock(state, 5);
    expect(state.xp[farm.id]).toBe(264);
    expect(state.stock["melvorD:Potatoes"]).toBe(30);
    expect(state.pool[farm.id]).toBeCloseTo(246.89168609168607, 9);
    expect(state.concurrentHours).toBe(6);
  });
  it("keeps occupied plots with missing or inactive timers and prioritizes grown plots", () => {
    const save = createSyntheticParsedSave({
      skills: { "melvorD:Farming": {
        xp: 0, unlocked: true,
        skillSpecific: {
          plots: {
            "melvorD:AllotmentPlot1": { state: 2, planted: "melvorD:Potatoes", compostLevel: 0, growthTime: 7200 },
            "melvorD:AllotmentPlot2": { state: 3, planted: "melvorD:Potatoes", compostLevel: 0, growthTime: 7200 },
          },
          growthTimers: [{ active: false, ticksLeft: 2, maxTicks: 144000, plots: ["melvorD:AllotmentPlot1"] }],
        },
      } },
    });
    const snapshot = buildSnapshotFromSave(save, catalog);
    const farm = snapshot.skills["melvorD:Farming"]!;
    expect(snapshot.farmingSavedPlots?.find((plot) => plot.id === "melvorD:AllotmentPlot1")?.timer).toBeUndefined();
    expect(simulateFarmingLeveling(snapshot, farm, emptySimModifiers()).blocker).toContain("harvest grown melvorD:AllotmentPlot2 first");
    snapshot.farmingSavedPlots = snapshot.farmingSavedPlots?.filter((plot) => plot.state === 2);
    expect(simulateFarmingLeveling(snapshot, farm, emptySimModifiers()).blocker).toContain("next growth check is unknown");
  });

  it("preserves the saved Potato growth boundary and uses it only as an import-time event", () => {
    const save = decodeSave(readFileSync(resolve(process.cwd(), "fixtures/saves/farm-saved-boundary.txt"), "utf8"));
    const snapshot = buildSnapshotFromSave(save, catalog);
    expect(snapshot.farmingEmptyPlotsByCategory?.allotment).toBe(0);
    expect(snapshot.farmingSavedPlots).toEqual([{
      id: "melvorD:AllotmentPlot1", state: 2, plantedId: "melvorD:Potatoes",
      compostId: "melvorD:Compost", compostLevel: 100, growthSeconds: 7200,
      timer: { ticksLeft: 2, maxTicks: 144000 },
    }]);
    const farm = snapshot.skills["melvorD:Farming"]!;
    const leveling = simulateFarmingLeveling(snapshot, farm, emptySimModifiers());
    expect(leveling.blocker).toContain("Wait 100 ms");
    expect(leveling.blocker).toContain("guarantees survival");
    expect(leveling.blocker).toContain("Reserve three Potato Seeds");
    expect(simulateFarmingMastery({ snapshot, skill: farm, mods: emptySimModifiers() }).plan.supplyWarning).toBe(leveling.blocker);
    const growth = nextPassiveEvent(snapshot, farm, emptySimModifiers());
    expect(growth).toMatchObject({ kind: "growth", wallHours: 100 / 3_600_000, reaches99: false });
    const waiting = [...currentSkillMethods(snapshot, DEFAULT_ESTIMATOR_CONFIG)]
      .find((method) => method.id === "skill:melvorD:Farming:saved:melvorD:AllotmentPlot1")!;
    expect(waiting.setup[0]).toContain("guarantees survival");
    expect(waiting.inputs).toEqual({});
    snapshot.farmingSavedPlots![0]!.state = 3;
    const harvest = nextPassiveEvent(snapshot, farm, emptySimModifiers())!;
    expect(harvest).toMatchObject({ kind: "harvest", xp: 80, quantity: 10 });
    const method = [...currentSkillMethods(snapshot, DEFAULT_ESTIMATOR_CONFIG)]
      .find((entry) => entry.id === "skill:melvorD:Farming:saved:melvorD:AllotmentPlot1")!;
    expect(method.inputs).toEqual({});
    expect(method.outputs["melvorD:Potatoes"]).toBe(10);
    expect(method.xp[farm.id]).toBe(80);
    expect(method.progressionBlocker).toContain("seed replacement");
  });

  it.each([48, 49, 50, 51])("reconstructs recorded Cooking mastery %i and the six loadouts", (level) => {
    for (const variant of ["plain", "pair", "glove", "pair-glove", "last-glove", "pair-last-glove"]) {
      const parsed = decodeSave(readFileSync(resolve(process.cwd(), `fixtures/saves/cooking-${level}-${variant}.txt`), "utf8"));
      const snapshot = buildSnapshotFromSave(parsed, catalog);
      const recipe = snapshot.skills["melvorD:Cooking"]!.masteryActions.find((action) => action.id === "melvorD:Shrimp")!;
      const pair = variant.includes("pair");
      const gloves = variant.includes("glove");
      const raw = 70 + 0.6 * level + (gloves ? 10 : 0);
      expect(recipe.masteryLevel).toBe(level);
      expect(recipe.cookingBaseSuccessPct! + 0.6 * level).toBeCloseTo(raw);
      expect(recipe.successChancePct).toBeCloseTo(Math.min(pair ? 75 : 100, raw));
      expect(recipe.perfectChancePct).toBe(level >= 50 ? 25 : 20);
      expect(recipe.perfectProductId).toBe("melvorD:Shrimp_Perfect");
      expect(snapshot.activeCookingGloveCharges ?? 0).toBe(gloves ? (variant.includes("last") ? 1 : 2) : 0);
      expect(snapshot.activeSummoningSynergyKey).toBe(pair ? "melvorF:Mole|melvorF:Pig" : undefined);
      expect(snapshot.items["melvorD:Raw_Shrimp"]!.bankQty).toBe(1000);
      expect(parsed.diagnostics.warnings).toEqual([]);
      const method = [...currentSkillMethods(snapshot, DEFAULT_ESTIMATOR_CONFIG)].find((entry) =>
        entry.id === "skill:melvorD:Cooking:melvorD:Shrimp")!;
      const success = Math.min(pair ? 75 : 100, raw) / 100;
      expect(snapshot.items["melvorD:Shrimp"]!.sources.find((source) => source.sourceId === "melvorD:Cooking")!.probability)
        .toBeCloseTo(success * (level >= 50 ? 0.75 : 0.8));
      expect(snapshot.items["melvorD:Shrimp_Perfect"]!.sources.find((source) => source.sourceId === "melvorD:Cooking")!.probability)
        .toBeCloseTo(success * (level >= 50 ? 0.25 : 0.2));
      expect(method.outputs["melvorD:Shrimp"]).toBeCloseTo(success * (level >= 50 ? 0.75 : 0.8));
      expect(method.outputs["melvorD:Shrimp_Perfect"]).toBeCloseTo(success * (level >= 50 ? 0.25 : 0.2));
      expect(method.outputs["melvorD:Coal_Ore"] ?? 0).toBeCloseTo(pair ? 100 * (1 - success) : 0);
      expect(method.inputs[COOKING_GLOVE_CHARGE] ?? 0).toBe(gloves ? 1 : 0);
      if (pair) {
        expect(snapshot.activeCookingTablets).toEqual({
          "melvorF:Summoning_Familiar_Pig": 1000, "melvorF:Summoning_Familiar_Mole": 1000,
        });
        expect(method.inputs["melvorF:Summoning_Familiar_Pig"]).toBe(2);
        expect(method.inputs["melvorF:Summoning_Familiar_Mole"]).toBe(1);
      }
    }
  });

  it("credits only the last charged attempt in the Cooking mastery output", () => {
    const run = (variant: string) => {
      const parsed = decodeSave(readFileSync(resolve(process.cwd(), `fixtures/saves/cooking-48-${variant}.txt`), "utf8"));
      const snapshot = buildSnapshotFromSave(parsed, catalog);
      const skill = snapshot.skills["melvorD:Cooking"]!;
      skill.masteryActions = skill.masteryActions.filter((action) => action.id === "melvorD:Shrimp");
      return simulateSkillMastery({
        snapshot, skill, mods: emptySimModifiers(), unitHours: new Map(),
        bankBudget: new Map([["melvorD:Raw_Shrimp", 1_000_000_000]]),
      });
    };
    const plain = run("plain");
    const charged = run("last-glove");
    expect(charged.plan.steps[0]!.actionsCount).toBe(plain.plan.steps[0]!.actionsCount);
    expect(charged.produced!.get("melvorD:Shrimp")! - plain.produced!.get("melvorD:Shrimp")!).toBeCloseTo(0.012 * 0.8);
    expect(charged.produced!.get("melvorD:Shrimp_Perfect")! - plain.produced!.get("melvorD:Shrimp_Perfect")!).toBeCloseTo(0.012 * 0.2);
  });

  it.each(["last-glove", "pair-last-glove"])("applies the last charged Cooking action before refreshing %s", (variant) => {
    const parsed = decodeSave(readFileSync(resolve(process.cwd(), `fixtures/saves/cooking-48-${variant}.txt`), "utf8"));
    const snapshot = buildSnapshotFromSave(parsed, catalog);
    const methods = buildCurrentMethods(snapshot, DEFAULT_ESTIMATOR_CONFIG);
    const factory = createCapeLedger(snapshot, methods, DEFAULT_ESTIMATOR_CONFIG);
    const ledger = factory.initial();
    const id = "skill:melvorD:Cooking:melvorD:Shrimp";
    const charged = ledger.rate.methods.candidates.find((entry) => entry.id === id)!;
    expect(affordableBatches(ledger, charged, 2)).toBe(1);
    expect(runActive(ledger, charged, 1, "train", "melvorD:Cooking", "test", 1)).toBe(true);
    for (const _ of factory.refresh(ledger)) { /* drain */ }
    const uncharged = ledger.rate.methods.candidates.find((entry) => entry.id === id)!;
    const pair = variant.startsWith("pair");
    expect(charged.outputs["melvorD:Shrimp"]! + charged.outputs["melvorD:Shrimp_Perfect"]!).toBeCloseTo(pair ? 0.75 : 1);
    expect(uncharged.outputs["melvorD:Shrimp"]! + uncharged.outputs["melvorD:Shrimp_Perfect"]!).toBeCloseTo(pair ? 0.75 : 0.988);
    expect(uncharged.inputs[COOKING_GLOVE_CHARGE]).toBeUndefined();
    expect(cookingActionSuccessRatio(snapshot.skills["melvorD:Cooking"]!.masteryActions.find((a) => a.id === "melvorD:Shrimp")!, -10, pair)).toBeCloseTo(pair ? 0.75 : 0.988);
  });
  it("reconstructs Copper gem chance separately from rock doubling and finite glove charges", () => {
    for (const [tag, mastery, bonus, offItem, charges, ore, topaz] of [
      ["mining-9-terra-0-ordinary-no-insignia", 9, 0, 0, 0, 1, 0.005],
      ["mining-10-terra-0-ordinary-no-insignia", 10, 0, 0, 0, 1.01, 0.005],
      ["mining-90-terra-1-ordinary-no-insignia", 90, 1, 0, 0, 1.09, 0.01],
      ["mining-99-terra-1-ordinary-insignia", 99, 1, 10, 0, 1.15, 0.011],
      ["mining-99-terra-1-last-gem-glove-insignia", 99, 101, 10, 1, 1.15, 0.011],
      ["mining-9-terra-0-gem-gloves-no-insignia", 9, 100, 0, 2, 1, 0.005],
    ] as const) {
      const save = decodeSave(readFileSync(resolve(process.cwd(), `fixtures/saves/${tag}.txt`), "utf8"));
      const snapshot = buildSnapshotFromSave(save, catalog);
      const skill = snapshot.skills["melvorD:Mining"]!;
      const action = skill.masteryActions.find((entry) => entry.id === "melvorD:Copper_Ore")!;
      const batch = miningActionBatch(snapshot, skill, action)!;
      expect(action.masteryLevel).toBe(mastery);
      expect(snapshot.globalModifiers.miningGemChanceBonusPct).toBe(bonus);
      expect(snapshot.globalModifiers.offItemChancePct).toBe(offItem);
      expect(snapshot.gemGloveCharges).toBe(charges);
      expect(batch.outputs["melvorD:Copper_Ore"]).toBeCloseTo(ore);
      expect(batch.outputs["melvorD:Topaz"]).toBeCloseTo(topaz);
      expect(batch.inputs["charge:melvorD:Gem_Gloves"]).toBeUndefined();
    }
    const depleted = decodeSave(readFileSync(resolve(process.cwd(),
      "fixtures/saves/mining-99-terra-1-last-gem-glove-insignia.txt"), "utf8"));
    depleted.itemCharges["melvorD:Gem_Gloves"] = 0;
    const snapshot = buildSnapshotFromSave(depleted, catalog);
    const skill = snapshot.skills["melvorD:Mining"]!;
    const rock = skill.masteryActions.find((entry) => entry.id === "melvorD:Copper_Ore")!;
    expect(snapshot.globalModifiers.miningGemChanceBonusPct).toBe(1);
    expect(miningActionBatch(snapshot, skill, rock)!.outputs["melvorD:Topaz"]).toBeCloseTo(0.011);
  });

  it("spends the last Gem Gloves charge without applying Mining Gloves or assuming replacement", () => {
    const save = decodeSave(readFileSync(resolve(process.cwd(),
      "fixtures/saves/mining-99-terra-1-last-gem-glove-insignia.txt"), "utf8"));
    const snapshot = buildSnapshotFromSave(save, catalog);
    const factory = createCapeLedger(snapshot, buildCurrentMethods(snapshot, DEFAULT_ESTIMATOR_CONFIG), DEFAULT_ESTIMATOR_CONFIG);
    const ledger = factory.initial();
    const method = ledger.rate.methods.candidates.find((entry) =>
      entry.id === "skill:melvorD:Mining:melvorD:Copper_Ore:gem-gloves")!;
    expect(method.outputs["melvorD:Copper_Ore"]).toBeCloseTo(1.15);
    expect(method.outputs["melvorD:Topaz"]).toBeCloseTo(0.5);
    expect(method.inputs["charge:melvorD:Mining_Gloves"]).toBeUndefined();
    expect(affordableBatches(ledger, method, 2)).toBe(1);
    expect(runActive(ledger, method, 1, "train", "melvorD:Mining", "test", 1)).toBe(true);
    expect(affordableBatches(ledger, method, 1)).toBe(0);
    expect(ledger.stock["charge:melvorD:Gem_Gloves"] ?? 0).toBe(0);
  });

  it("reconstructs the last Mining Gloves charge without doubling gems or Rune Essence", () => {
    const save = decodeSave(readFileSync(resolve(process.cwd(),
      "fixtures/saves/mining-99-terra-1-mining-glove-no-insignia.txt"), "utf8"));
    const snapshot = buildSnapshotFromSave(save, catalog);
    expect(snapshot.miningGloveCharges).toBe(1);
    const methods = [...currentGpActivities(snapshot, DEFAULT_ESTIMATOR_CONFIG)];
    const method = methods.find((entry) =>
      entry.id === "skill:melvorD:Mining:melvorD:Copper_Ore:mining-gloves")!;
    expect(method.outputs["melvorD:Copper_Ore"]).toBeCloseTo(2.3);
    expect(method.outputs["melvorD:Topaz"]).toBeCloseTo(0.01);
    expect(method.inputs).toEqual({ "charge:melvorD:Mining_Gloves": 1 });
    expect(method.inputs["charge:melvorD:Gem_Gloves"]).toBeUndefined();
    expect(methods.some((entry) => entry.id.endsWith(":Rune_Essence:mining-gloves"))).toBe(false);
    const factory = createCapeLedger(snapshot, buildCurrentMethods(snapshot, DEFAULT_ESTIMATOR_CONFIG), DEFAULT_ESTIMATOR_CONFIG);
    const ledger = factory.initial();
    const charged = ledger.rate.methods.candidates.find((entry) => entry.id === method.id)!;
    expect(affordableBatches(ledger, charged, 2)).toBe(1);
    expect(runActive(ledger, charged, 1, "train", "melvorD:Mining", "test", 1)).toBe(true);
    expect(affordableBatches(ledger, charged, 1)).toBe(0);
    expect(ledger.stock["charge:melvorD:Mining_Gloves"] ?? 0).toBe(0);
    save.itemCharges["melvorD:Mining_Gloves"] = 0;
    const depleted = buildSnapshotFromSave(save, catalog);
    expect(depleted.miningGloveCharges).toBe(0);
    const skill = depleted.skills["melvorD:Mining"]!;
    const rock = skill.masteryActions.find((entry) => entry.id === "melvorD:Copper_Ore")!;
    expect(miningActionBatch(depleted, skill, rock)!.outputs["melvorD:Copper_Ore"]).toBeCloseTo(1.15);
  });

  it("captures empty farming plots and saved Gem Gloves charges without counting occupied plots", () => {
    const save = createSyntheticParsedSave({
      skills: { "melvorD:Farming": {
        xp: xpForLevel(75) + 1, unlocked: true,
        skillSpecific: { plots: {
          "melvorD:AllotmentPlot1": { state: 1 },
          "melvorD:AllotmentPlot2": { state: 2 },
          "melvorD:AllotmentPlot3": { state: 3 },
          "melvorD:AllotmentPlot4": { state: 4 },
          "melvorD:HerbPlot1": { state: 0 },
        } },
      } },
    });
    save.itemCharges["melvorD:Gem_Gloves"] = 73;
    const snapshot = buildSnapshotFromSave(save, catalog);
    expect(snapshot.farmingPlotsByCategory?.allotment).toBe(4);
    expect(snapshot.farmingEmptyPlotsByCategory).toEqual({ allotment: 1, herb: 0, tree: 0 });
    expect(snapshot.gemGloveCharges).toBe(73);
    const absent = buildSnapshotFromSave(createSyntheticParsedSave(), catalog);
    expect(absent.farmingEmptyPlotsByCategory).toBeUndefined();
    expect(absent.gemGloveCharges).toBe(0);
  });
  it("preserves modifier resistance in virtual Passive gear from the shipped catalog", () => {
    const guardian = "melvorF:Guardian_Amulet";
    const fury = "melvorD:Fury_of_the_Elemental_Zodiac";
    const frozen = JSON.parse(catalogRaw) as CapeCatalogV2;
    const original = frozen.data.combatCatalog.equipment[guardian]!;
    delete original.flatResistancePct;
    const capture = (hasGuardian: boolean) => buildSnapshotFromSave(createSyntheticParsedSave({
      dungeonCompletions: { "melvorF:Into_the_Mist": 1 },
      bankItems: { [fury]: 1, ...(hasGuardian ? { [guardian]: 1 } : {}) },
    }), frozen);
    const mods = emptySimModifiers();
    const control = buildVirtualCombatLoadout({ snapshot: capture(false), style: "melee", mods });
    const snapshot = capture(true);
    const loadout = buildVirtualCombatLoadout({ snapshot, style: "melee", mods });

    expect(original.flatResistancePct).toBeUndefined();
    expect(frozen.data.combatCatalog.equipment[guardian]).toBe(original);
    expect(snapshot.combatCatalog!.equipment[guardian]?.flatResistancePct).toBe(5);
    expect(loadout.slots["melvorD:Amulet"]?.id).toBe(fury);
    expect(loadout.slots["melvorD:Passive"]?.id).toBe(guardian);
    expect(loadout.damageReductionPct).toBe(control.damageReductionPct + 5);
  });

  it("excludes non-Normal resistance modifiers when hydrating a frozen catalog", () => {
    const guardian = "melvorF:Guardian_Amulet";
    const frozen = JSON.parse(catalogRaw) as CapeCatalogV2;
    delete frozen.data.combatCatalog.equipment[guardian]!.flatResistancePct;
    frozen.allItemModifiers[guardian]!.modifiers.push({
      modifierId: "melvorD:flatResistance", value: 99, damageTypeId: "melvorItA:Abyssal",
    });
    const snapshot = buildSnapshotFromSave(createSyntheticParsedSave(), frozen);
    expect(snapshot.combatCatalog!.equipment[guardian]?.flatResistancePct).toBe(5);
    expect(frozen.data.combatCatalog.equipment[guardian]?.flatResistancePct).toBeUndefined();
  });

  it("detects Passive slot unlock from Into the Mist completions and checks Passive-slot items", () => {
    const lockedSave = createSyntheticParsedSave({
      dungeonCompletions: {},
      equipment: [{ slot: "melvorD:Passive", item: "melvorF:Aorpheat_s_Signet_Ring" }],
    });
    const unlockedSave = createSyntheticParsedSave({
      dungeonCompletions: { "melvorF:Into_the_Mist": 1 },
      equipment: [{ slot: "melvorD:Passive", item: "melvorF:Aorpheat_s_Signet_Ring" }],
    });

    const lockedSnap = buildSnapshotFromSave(lockedSave, catalog);
    const unlockedSnap = buildSnapshotFromSave(unlockedSave, catalog);

    expect(lockedSnap.combat.passiveSlotUnlocked).toBe(false);
    expect(unlockedSnap.combat.passiveSlotUnlocked).toBe(true);
  });

  it("applies Dragon Burn only when the selected equipment set has the tablet equipped", () => {
    const dragon = "melvorF:Summoning_Familiar_Dragon";
    const save = createSyntheticParsedSave({
      bankItems: { [dragon]: 100 },
      equipment: [{ slot: "melvorD:Summon2", item: dragon }],
    });
    const player = save.combat.player;
    player.equipmentSets.push({ equipment: [], spells: {}, prayers: [] });
    player.equipmentSet = 1;
    expect(buildSnapshotFromSave(save, catalog).combat.dragonBurnChancePct).toBeUndefined();
    player.equipmentSet = 0;
    expect(buildSnapshotFromSave(save, catalog).combat.dragonBurnChancePct).toBe(10);
  });

  it("requires Barbarian Gloves in the selected equipment set", () => {
    const save = createSyntheticParsedSave({
      skills: { "melvorD:Fishing": { xp: xpForLevel(35) + 1, unlocked: true } },
      equipment: [{ slot: "melvorD:Gloves", item: "melvorD:Barbarian_Gloves" }],
    });
    const player = save.combat.player;
    player.equipmentSets.push({ equipment: [], spells: {}, prayers: [] });
    const catchSalmon = (selected: number) => {
      player.equipmentSet = selected;
      const snapshot = buildSnapshotFromSave(save, catalog);
      const skill = snapshot.skills["melvorD:Fishing"]!;
      const action = skill.masteryActions.find((a) => a.id === "melvorD:Leaping_Salmon")!;
      return fishingActionBatch(snapshot, skill, action);
    };
    expect(catchSalmon(1)).toBeUndefined();
    expect(catchSalmon(0)?.outputs["melvorD:Leaping_Salmon"]).toBeGreaterThan(0);
  });

  it("preserves neutral Salmon mastery bounds with the recorded Elder Crown loadout", () => {
    const save = decodeSave(readFileSync(resolve(process.cwd(), "fixtures/saves/salmon-65-4999999.txt"), "utf8"));
    const snapshot = buildSnapshotFromSave(save, catalog);
    expect(snapshot.items["melvorF:Elder_Crown"]?.equipped).toBe(true);
    expect(snapshot.items["melvorD:Sunset_Rapier"]?.equipped).toBe(true);
    const method = [...currentSkillMethods(snapshot, DEFAULT_ESTIMATOR_CONFIG)].find((entry) =>
      entry.id === "skill:melvorD:Fishing:melvorD:Raw_Salmon")!;
    expect(method.guaranteedXp?.["melvorD:Fishing"]).toBe(40);
    expect(method.masteryPerActionRange!.min).toBeGreaterThan(0);
    expect(method.masteryPerActionRange!.max / method.masteryPerActionRange!.min).toBeCloseTo(2.5);
    expect(method.verifiedCrossing).toEqual({ masteryLevels: [50, 65], poolPcts: [25] });
  });

  it("captures the equipped Amulet's separately rounded Cave Fish timer bounds", () => {
    const save = decodeSave(readFileSync(resolve("fixtures/saves/cave-fish-amulet.txt"), "utf8"));
    const snapshot = buildSnapshotFromSave(save, catalog);
    const skill = snapshot.skills["melvorD:Fishing"]!;
    const fishId = "melvorD:Raw_Cave_Fish";
    const action = skill.masteryActions.find((entry) => entry.id === fishId)!;
    expect(snapshot.items["melvorD:Amulet_of_Fishing"]?.equipped).toBe(true);
    expect(action.baseIntervalMs).toBe(11500);
    expect(action.fishingInterval).toEqual({ minMs: 8000, maxMs: 15000, modifierPct: -15, flatMs: 0 });
    expect(action.currentIntervalMs).toBe(9775);
    const method = [...currentSkillMethods(snapshot, DEFAULT_ESTIMATOR_CONFIG, new Set([skill.id]))]
      .find((entry) => entry.id === `skill:${skill.id}:${fishId}`)!;
    expect(method.hours * 3_600_000).toBeCloseTo(9775);
    expect(method.verifiedCrossing).toBeUndefined();
  });

  it.each([
    { fixture: "ameria-49", afterMastery: 50, afterPool: 196.789898989899, before: [0.66, 0.28, 0.06], after: [0.66, 0.25, 0.09] },
    { fixture: "ameria-64", afterMastery: 65, afterPool: 256.8770202020202, before: [0.66, 0.25, 0.09], after: [0.91, 0, 0.09] },
    { fixture: "ameria-pool", afterMastery: 50, afterPool: 5000209.835492425, before: [0.66, 0.25, 0.09], after: [0.91, 0, 0.09] },
    { fixture: "sailor-64", afterMastery: 65, afterPool: 256.8770202020202, before: [0.75, 0.25, 0], after: [1, 0, 0] },
  ])("matches the Cave Fish rolls on both sides of the $fixture crossing", (row) => {
    const snapshot = buildSnapshotFromSave(decodeSave(readFileSync(resolve(`fixtures/saves/cave-${row.fixture}.txt`), "utf8")), catalog);
    const skill = snapshot.skills["melvorD:Fishing"]!;
    const action = skill.masteryActions.find((entry) => entry.id === "melvorD:Raw_Cave_Fish")!;
    const area = snapshot.skillCatalog!.fishingAreas.find((entry) => entry.id === "melvorD:TrenchOfDespair")!;
    const shift = snapshot.globalModifiers.fishingSpecialShiftPct;
    const before = fishingActionChances(snapshot, skill, action, area, shift);
    const after = fishingActionChances(snapshot, skill, action, area, shift, row.afterMastery, row.afterPool);
    expect([before?.fish, before?.junk, before?.special]).toEqual(row.before);
    expect([after?.fish, after?.junk, after?.special]).toEqual(row.after);
  });

  it("prices expected Cave Fish bycatch below the direct action's level without guaranteeing discovery", () => {
    for (const [fixture, fish, expected] of [
      ["net-72", "Raw_Anglerfish", 0.025],
      ["no-net-72", "Raw_Anglerfish", undefined],
      ["hardcore-blowfish-net", "Raw_Blowfish", 0.025],
      ["hardcore-blowfish-no-net", "Raw_Blowfish", undefined],
    ] as const) {
      const snapshot = buildSnapshotFromSave(decodeSave(readFileSync(resolve(`fixtures/saves/cave-${fixture}.txt`), "utf8")), catalog);
      const id = "melvorD:Fishing";
      expect(snapshot.skills[id]?.level).toBe(72);
      const methods = [...currentSkillMethods(snapshot, DEFAULT_ESTIMATOR_CONFIG, new Set([id]))];
      expect(methods.find((entry) => entry.id.endsWith(":Raw_Cave_Fish"))).toBeUndefined();
      const method = methods.find((entry) => entry.id.endsWith(`:${fish}`))!;
      expect(method.outputs["melvorD:Raw_Cave_Fish"]).toBe(expected);
      expect(method.guaranteedOutputs?.["melvorD:Raw_Cave_Fish"]).toBeUndefined();
      if (expected !== undefined) expect(method.masteryPerActionRange).toBeUndefined();
      if (fish === "Raw_Blowfish") expect(method.hours * 3600).toBeCloseTo(3.575);
    }
  });

  it("publishes the Hardcore Blowfish first-discovery clock instead of a generic unit price", () => {
    const load = (fixture: string) => buildSnapshotFromSave(
      decodeSave(readFileSync(resolve(`fixtures/saves/cave-hardcore-blowfish-${fixture}.txt`), "utf8")), catalog);
    const snapshot = load("net");
    const plan = createCompletionPlanJob(snapshot, DEFAULT_ESTIMATOR_CONFIG).initialPlan;
    const routes = plan.caveFishDiscovery?.routes;
    expect(routes?.map(({ id }) => id)).toEqual(["net", "fisherman"]);
    const route = routes?.[0];
    expect(route).toMatchObject({ perAttemptSuccess: 0.025 });
    expect(route?.expectedSeconds).toBeCloseTo(143);
    expect(route).not.toHaveProperty("attempts50");
    expect(route).not.toHaveProperty("attempts90");
    expect(route).not.toHaveProperty("elapsedSeconds");
    const row = plan.itemDemandRows?.find(({ itemId }) => itemId === "melvorD:Raw_Cave_Fish");
    expect(row?.notes).toBe("See Raw Cave Fish first discovery above.");
    expect(row).not.toHaveProperty("hours");
    expect(estimateCaveFishDiscovery(load("last-slot"))?.routes[0]?.conditions).toContain(
      "The import does not establish two free slots. Make room before casting, including for the primary reward.",
    );
    const noNet = load("no-net");
    expect(estimateCaveFishDiscovery(noNet)?.routes.some(({ id }) => id === "net")).toBe(false);
    expect(estimateCaveFishDiscovery(noNet)?.blockers).toContain(
      "Fishing Net + Blowfish: equip a Fishing Net; acquisition is not priced.",
    );
    const bankedNet = structuredClone(noNet);
    bankedNet.items["melvorAoD:Fishing_Net"] = {
      id: "melvorAoD:Fishing_Net",
      name: "Fishing Net",
      discovered: true,
      bankQty: 1,
      equipped: false,
      sellsForGp: 0,
      type: "Equipment",
      category: "Fishing",
      sources: [],
    };
    expect(estimateCaveFishDiscovery(bankedNet)?.blockers).toContain(
      "Fishing Net + Blowfish: Fishing Net is in your bank or another set, not equipped in the active set; equip it to price this setup.",
    );

    const unrelatedSynergy = structuredClone(snapshot);
    unrelatedSynergy.activeSummoningSynergyKey = "melvorF:Crow|melvorF:Monkey";
    expect(estimateCaveFishDiscovery(unrelatedSynergy)?.routes.map(({ id }) => id)).toEqual(["net", "fisherman"]);

    const fishingSynergy = snapshot.synergyCatalog?.find(({ skillIds }) => skillIds.includes("melvorD:Fishing"))?.key;
    expect(fishingSynergy).toBeTruthy();
    const blockedFishing = structuredClone(snapshot);
    blockedFishing.activeSummoningSynergyKey = fishingSynergy;
    const fishingBlockedResult = estimateCaveFishDiscovery(blockedFishing);
    expect(fishingBlockedResult?.routes).toEqual([]);
    expect(fishingBlockedResult?.blockers).toContain(
      "Fishing Net + Blowfish: potion or synergy effects are outside the verified setup.",
    );
    expect(fishingBlockedResult?.blockers.some((b) =>
      b.includes("Fishing fallback is unavailable because active Fishing potions or synergies are outside the verified setup.")
    )).toBe(true);

    snapshot.items["melvorD:Raw_Cave_Fish"]!.discovered = true;
    expect(estimateCaveFishDiscovery(snapshot)).toBeUndefined();
  });

  it("uses the Fisherman replay's accepted common drop odds and overlapping stun", () => {
    const snapshot = buildSnapshotFromSave(decodeSave(
      readFileSync(resolve("fixtures/saves/fisherman-hardcore-one.txt"), "utf8")), catalog);
    const route = estimateCaveFishDiscovery(snapshot)?.routes.find(({ id }) => id === "fisherman");
    const probability = 0.516 * 23 / 508;
    const r = 1 - probability;
    const qFail = 1 - 0.516;
    const cap = 33; // 100 equipped Sharks at ceil((792 - 296) / 200) = 3 max per failure
    expect(route?.perAttemptSuccess).toBeCloseTo(probability);
    expect(route?.attemptCap).toBe(cap);
    expect(route?.worstCaseFoodPerFail).toBe(3);
    expect(route?.budgetedFoodQty).toBe(99);
    expect(route?.fallbackProbability).toBeCloseTo(Math.pow(r, cap), 12);
    expect(route?.expectedSeconds).toBeCloseTo(
      ((1 - Math.pow(r, cap)) / probability) * (2.8 + qFail * 2.95) +
      Math.pow(r, cap - 1) * qFail * 0.05 +
      Math.pow(r, cap) * route!.fallbackExpectedSeconds!,
    );
    expect(route).not.toHaveProperty("attempts50");
    expect(route).not.toHaveProperty("attempts90");
    expect(route).not.toHaveProperty("elapsedSeconds");
    const thievingBlocked = structuredClone(snapshot);
    thievingBlocked.activeSummoningSynergyKey = "melvorF:Leprechaun|melvorF:Monkey";
    expect(estimateCaveFishDiscovery(thievingBlocked)?.blockers).toContain(
      "Fisherman: potion or synergy effects are outside the verified ordinary-loot setup.",
    );
    snapshot.combat.autoEatThresholdPct = 0;
    expect(estimateCaveFishDiscovery(snapshot)?.blockers).toContain(
      "Fisherman: the current setup does not have verified safe Auto Eat for failures.",
    );
  });

  it("keeps the verified plain Cave Fish crossings without guaranteeing a fish", () => {
    const save = decodeSave(readFileSync(resolve("fixtures/saves/cave-fish-plain.txt"), "utf8"));
    const snapshot = buildSnapshotFromSave(save, catalog);
    const skill = snapshot.skills["melvorD:Fishing"]!;
    const fishId = "melvorD:Raw_Cave_Fish";
    const method = [...currentSkillMethods(snapshot, DEFAULT_ESTIMATOR_CONFIG, new Set([skill.id]))]
      .find((entry) => entry.id === `skill:${skill.id}:${fishId}`)!;
    expect(method.verifiedCrossing).toEqual({ masteryLevels: [50, 65], poolPcts: [25] });
    expect(method.masteryPerActionRange!.min).toBeCloseTo(18.044444444444444);
    expect(method.masteryPerActionRange!.max).toBeCloseTo(33.833333333333336);
    expect(method.outputs[fishId]).toBeCloseTo(0.7);
    expect(method.guaranteedOutputs?.[fishId]).toBeUndefined();
  });

  it("restores committed Fishing area fish IDs and access metadata in the snapshot", () => {
    const snap = buildSnapshotFromSave(createSyntheticParsedSave({}), catalog);
    const areas = snap.skillCatalog?.fishingAreas ?? [];
    expect(areas.find((area) => area.id === "melvorD:ShallowShores")?.fishIds).toContain("melvorD:Raw_Shrimp");
    expect(areas.find((area) => area.id === "melvorD:BarbarianFishing")?.requiredItemId)
      .toBe("melvorD:Barbarian_Gloves");
    expect(areas.find((area) => area.id === "melvorD:SecretArea")).toMatchObject({
      isSecret: true,
      fishIds: ["melvorD:Raw_Seahorse", "melvorD:Raw_Skeleton_Fish", "melvorD:Raw_Magic_Fish"],
    });
  });

  it("propagates committed base Arrow Shaft alternatives into the Fletching snapshot", () => {
    const snap = buildSnapshotFromSave(createSyntheticParsedSave({}), catalog);
    const action = snap.skills["melvorD:Fletching"]?.masteryActions.find(
      (candidate) => candidate.id === "melvorF:Arrow_Shafts"
    );
    expect(action?.alternativeCosts).toEqual([
      { itemCosts: [{ itemId: "melvorD:Normal_Logs", quantity: 1 }], quantityMultiplier: 1 },
      { itemCosts: [{ itemId: "melvorD:Oak_Logs", quantity: 1 }], quantityMultiplier: 2 },
      { itemCosts: [{ itemId: "melvorD:Willow_Logs", quantity: 1 }], quantityMultiplier: 3 },
      { itemCosts: [{ itemId: "melvorD:Teak_Logs", quantity: 1 }], quantityMultiplier: 4 },
      { itemCosts: [{ itemId: "melvorD:Maple_Logs", quantity: 1 }], quantityMultiplier: 5 },
      { itemCosts: [{ itemId: "melvorD:Mahogany_Logs", quantity: 1 }], quantityMultiplier: 6 },
      { itemCosts: [{ itemId: "melvorD:Yew_Logs", quantity: 1 }], quantityMultiplier: 7 },
      { itemCosts: [{ itemId: "melvorD:Magic_Logs", quantity: 1 }], quantityMultiplier: 8 },
      { itemCosts: [{ itemId: "melvorD:Redwood_Logs", quantity: 1 }], quantityMultiplier: 9 },
    ]);
  });

  it("does not apply Summoning synergy modifiers when mark levels have not unlocked the synergy", () => {
    const lockedSynergySave = createSyntheticParsedSave({
      equipment: [
        { slot: "melvorD:Summon1", item: "melvorF:Summoning_Familiar_Crow" },
        { slot: "melvorD:Summon2", item: "melvorF:Summoning_Familiar_Monkey" },
      ],
      skills: {
        "melvorD:Summoning": {
          xp: 1_000_000,
          unlocked: true,
          skillSpecific: { marksUnlocked: { "melvorF:Crow": 1, "melvorF:Monkey": 1 } },
        },
      },
    });
    const unlockedSynergySave = createSyntheticParsedSave({
      equipment: [
        { slot: "melvorD:Summon1", item: "melvorF:Summoning_Familiar_Crow" },
        { slot: "melvorD:Summon2", item: "melvorF:Summoning_Familiar_Monkey" },
      ],
      skills: {
        "melvorD:Summoning": {
          xp: 1_000_000,
          unlocked: true,
          skillSpecific: { marksUnlocked: { "melvorF:Crow": 31, "melvorF:Monkey": 31 } },
        },
      },
    });

    const lockedMods = collectActiveModifiers(lockedSynergySave, catalog);
    const unlockedMods = collectActiveModifiers(unlockedSynergySave, catalog);

    expect(lockedMods.some((m) => m.source.startsWith("synergy:"))).toBe(false);
    expect(unlockedMods.some((m) => m.source.startsWith("synergy:"))).toBe(true);
    expect(buildSnapshotFromSave(lockedSynergySave, catalog).activeSummoningSynergyKey).toBeUndefined();
    expect(buildSnapshotFromSave(unlockedSynergySave, catalog).activeSummoningSynergyKey).toBe(
      "melvorF:Crow|melvorF:Monkey"
    );
  });

  it("captures expansion synergy metadata without changing base-game summoning templates", () => {
    const spectre = { id: "melvorTotH:Spectre", tier: 5, product: { id: "melvorTotH:Summoning_Familiar_Spectre" } };
    const capture = buildSummoningSynergies({
      summoning: {
        synergies: [
          {
            summons: [{ id: "melvorF:GolbinThief" }, spectre],
            modifiers: [{ modifier: { id: "melvorD:currencyGainBasedOnSummonDamage" }, value: 1000, currency: { id: "melvorD:GP" } }],
          },
          {
            summons: [{ id: "melvorF:Cyclops" }, spectre],
            modifiers: [{ modifier: { id: "melvorD:flatCurrencyGainOnHitOnSlayerTask" }, value: 1, currency: { id: "melvorD:SlayerCoins" }, damageType: { id: "melvorD:Normal" } }],
          },
          { summons: [{ id: "melvorF:Wolf" }, spectre], modifiers: [] },
        ],
      },
    });
    expect(capture.activeOnlySummoning).toEqual(catalog.activeOnlySummoning);
    expect(capture.synergyOrder).toContain("melvorF:Wolf|melvorTotH:Spectre");
    expect(catalog.summoningTemplates.some((mark) => mark.id === spectre.id)).toBe(false);
  });

  it.each([
    {
      familiar: "Cyclops",
      spectreMarks: 31,
      modifier: "melvorD:flatCurrencyGainOnHitOnSlayerTask",
      currencyId: "melvorD:SlayerCoins",
      damageTypeId: "melvorD:Normal",
      payout: 1,
    },
    {
      familiar: "GolbinThief",
      spectreMarks: 6,
      modifier: "melvorD:currencyGainBasedOnSummonDamage",
      currencyId: "melvorD:GP",
      damageTypeId: undefined,
      payout: 1000,
    },
  ])("captures the unlocked $familiar–Spectre effect without expanding base completion", ({
    familiar, spectreMarks, modifier, currencyId, damageTypeId, payout,
  }) => {
    const familiarItem = familiar === "GolbinThief" ? "Golbin_Thief" : familiar;
    const key = `melvorF:${familiar}|melvorTotH:Spectre`;
    const save = (baseMarks: number, otherMarks: number) => createSyntheticParsedSave({
      activeNamespaces: ["melvorD", "melvorF", "melvorTotH"],
      equipment: [
        { slot: "melvorD:Summon1", item: `melvorF:Summoning_Familiar_${familiarItem}` },
        { slot: "melvorD:Summon2", item: "melvorTotH:Summoning_Familiar_Spectre" },
      ],
      skills: {
        "melvorD:Summoning": {
          xp: 1_000_000,
          unlocked: true,
          skillSpecific: { marksUnlocked: { [`melvorF:${familiar}`]: baseMarks, "melvorTotH:Spectre": otherMarks } },
        },
      },
    });

    const unlocked = save(61, spectreMarks);
    const snapshot = buildSnapshotFromSave(unlocked, catalog);
    const baseline = buildSnapshotFromSave(save(60, spectreMarks), catalog);
    const active = collectActiveModifiers(unlocked, catalog);
    const table = createModifierTable(active);
    expect(active.filter((entry) => entry.source === `synergy:${key}`)).toHaveLength(1);
    expect(table.getValue(modifier, { currencyId, damageTypeId })).toBe(payout);
    expect(table.getValue(modifier, { currencyId: "melvorItA:AbyssalPieces", damageTypeId })).toBe(0);
    if (damageTypeId) expect(table.getValue(modifier, { currencyId, damageTypeId: "melvorItA:Abyssal" })).toBe(0);
    expect(snapshot.activeSummoningSynergyKey).toBe(key);
    if (familiar === "Cyclops") {
      expect(snapshot.combat.passiveModifiers?.slayerCoinPerTaskHitPerResistance).toBe(1);
      expect(snapshot.combatGp?.perTaskHitPerResistance).toBe(0);
    } else {
      expect(snapshot.combatGp?.summonDamagePct).toBe(1000);
      expect(snapshot.combat.passiveModifiers?.slayerCoinPerTaskHitPerResistance).toBe(0);
    }
    expect(snapshot.summoningMarks).toEqual(baseline.summoningMarks?.map((mark) =>
      mark.id === `melvorF:${familiar}` ? { ...mark, count: 61 } : mark
    ));
    expect(snapshot.synergyCatalog).toEqual(baseline.synergyCatalog);
    expect(snapshot.unlockedSummoningSynergies).toEqual(baseline.unlockedSummoningSynergies);
    expect(snapshot.summoningMarks?.some((mark) => mark.id === "melvorTotH:Spectre")).toBe(false);
    expect(snapshot.synergyCatalog?.some((entry) => entry.key === key)).toBe(false);
    expect(snapshot.unlockedSummoningSynergies?.includes(key)).toBe(false);

    for (const locked of [save(60, spectreMarks), save(61, spectreMarks - 1)]) {
      const lockedSnapshot = buildSnapshotFromSave(locked, catalog);
      expect(lockedSnapshot.activeSummoningSynergyKey).toBeUndefined();
      expect(collectActiveModifiers(locked, catalog).some((entry) => entry.source === `synergy:${key}`)).toBe(false);
      expect(lockedSnapshot.combat.passiveModifiers?.slayerCoinPerTaskHitPerResistance).toBe(0);
      expect(lockedSnapshot.combatGp?.summonDamagePct).toBe(0);
    }
  });

  it("only activates Spectre synergy in the active equipment set", () => {
    const save = createSyntheticParsedSave({
      equipment: [
        { slot: "melvorD:Summon1", item: "melvorF:Summoning_Familiar_Cyclops" },
        { slot: "melvorD:Summon2", item: "melvorTotH:Summoning_Familiar_Spectre" },
      ],
      skills: {
        "melvorD:Summoning": {
          xp: 1_000_000,
          unlocked: true,
          skillSpecific: { marksUnlocked: { "melvorF:Cyclops": 61, "melvorTotH:Spectre": 31 } },
        },
      },
    });
    const sets = save.combat.player.equipmentSets;
    sets.push({ ...sets[0]!, equipment: [] });
    save.combat.player.equipmentSet = 1;
    expect(buildSnapshotFromSave(save, catalog).combat.passiveModifiers?.slayerCoinPerTaskHitPerResistance).toBe(0);
  });

  it("uses only Melvor's Agility course and mastery when the Abyss is selected", () => {
    const abyss = "melvorItA:Abyssal";
    const melvor = "melvorD:Melvor";
    const cap = catalog.skillTemplates.find((s) => s.id === "melvorD:Agility")!.baseMasteryPoolCap!;
    const capture = (withMelvor: boolean) => {
      const save = createSyntheticParsedSave({
        activeNamespaces: ["melvorD", "melvorF", "melvorTotH", "melvorAoD", "melvorItA"],
        skills: {
          "melvorD:Agility": {
            xp: 13_100_000,
            unlocked: true,
            mastery: {
              actionMastery: { "melvorItA:Tier_1_1": 1_000_000 },
              masteryPool: { [abyss]: withMelvor ? 0 : cap / 4, ...(withMelvor ? { [melvor]: cap / 4 } : {}) },
            },
            skillSpecific: {
              courses: {
                [abyss]: { builtObstacles: { 0: "melvorItA:Tier_1_1" }, builtPillars: { 0: "melvorItA:WrathObelisk" } },
                ...(withMelvor ? {
                  [melvor]: { builtObstacles: { 0: "melvorF:CargoNet" }, builtPillars: { 0: "melvorF:PillarofGenerosity" } },
                } : {}),
              },
            },
          },
        },
      });
      save.realm = abyss;
      return buildSnapshotFromSave(save, catalog);
    };

    const both = capture(true);
    const abyssOnly = capture(false);
    expect(both.agilityBuiltObstacleIds).toEqual(["melvorF:CargoNet"]);
    expect(both.agilityBuiltPillarId).toBe("melvorF:PillarofGenerosity");
    expect(abyssOnly.agilityBuiltObstacleIds).toEqual([]);
    expect(abyssOnly.agilityBuiltPillarId).toBeUndefined();
    // Cargo Net is active; the built pillar is inactive until the first ten slots are filled.
    expect(both.globalModifiers.currencyGainPct - abyssOnly.globalModifiers.currencyGainPct).toBe(3);

    const skill = both.skills["melvorD:Agility"]!;
    const empty = abyssOnly.skills["melvorD:Agility"]!;
    expect(skill.realmCurrentMasteryLevels).toBe(skill.realmTotalMasteryActions);
    expect(skill.masteryPoolXp).toBe(cap / 4);
    expect(empty.masteryPoolXp).toBe(0);
    expect(skill.masteryXpModPct - empty.masteryXpModPct).toBe(5);
    const cargo = skill.masteryActions.find((a) => a.id === "melvorF:CargoNet")!;
    const emptyCargo = empty.masteryActions.find((a) => a.id === "melvorF:CargoNet")!;
    expect(cargo.agilityGpGainPct! - emptyCargo.agilityGpGainPct!).toBe(10);
    expect(both.agilityCatalog?.obstacles.find((o) => o.id === "melvorF:CargoNet")?.gpReward).toBe(6);
  });

  it.each([false, true])("halves only the mastered obstacle's debuffs (fallback catalog: %s)", (fallback) => {
    const ids = ["CargoNet", "MonkeyBars", "PitJump", "GapJump", "CliffBalance", "TreeHop",
      "WaterTrap", "SpikeJump", "CaveMaze", "BoulderMove"].map((id) => `melvorF:${id}`);
    const agilityCatalog = fallback
      ? { ...catalog, allAgilityObstacleModifiers: {} }
      : catalog;
    const capture = (masteryXp: number) => {
      const save = createSyntheticParsedSave({
        skills: {
          "melvorD:Agility": {
            xp: xpForLevel(99) + 1,
            mastery: { actionMastery: Object.fromEntries([ids[2], ids[4], ids[8]].map((id) => [id!, masteryXp])) },
            skillSpecific: { courses: { "melvorD:Melvor": {
              builtObstacles: Object.fromEntries(ids.map((id, index) => [index, id])),
              builtPillars: { 0: "melvorF:PillarofGenerosity" },
            } } },
          },
        },
      });
      return collectActiveModifiers(save, agilityCatalog);
    };
    const at98 = capture(xpForLevel(99));
    const at99 = capture(xpForLevel(99) + 0.25);
    const value = (entries: typeof at99, source: string, modifierId: string, skillId?: string) =>
      entries.find((entry) => entry.source === source && entry.effect.modifierId === modifierId
        && entry.effect.skillId === skillId)?.effect.value;
    expect(value(at98, `agility:${ids[2]}`, "melvorD:skillXP", "melvorD:Agility")).toBe(-4);
    expect(value(at99, `agility:${ids[2]}`, "melvorD:skillXP", "melvorD:Agility")).toBe(-2);
    expect(value(at99, `agility:${ids[2]}`, "melvorD:skillXP")).toBe(3);
    expect(value(at98, `agility:${ids[4]}`, "melvorD:flatPrayerPointCost")).toBe(2);
    expect(value(at99, `agility:${ids[4]}`, "melvorD:flatPrayerPointCost")).toBe(1);
    expect(value(at99, `agility:${ids[8]}`, "melvorD:flatPrayerPointCost")).toBe(-1);
    expect(value(at99, `agility:${ids[1]}`, "melvorD:skillInterval", "melvorD:Firemaking")).toBe(-4);
    expect(value(at99, "pillar:melvorF:PillarofGenerosity", "melvorD:currencyGain")).toBe(10);
    expect(value(at99, `agility:${ids[6]}`, "melvorD:skillXP")).toBe(-6);
  });

  it("halves positive interval penalties and fractional negative effects at mastery 99", () => {
    const ids = ["CargoNet", "RopeJump", "PitJump", "GapJump", "CliffBalance", "TreeHop",
      "WaterTrap", "SpikeJump", "CaveMaze", "BoulderMove", "PipeMaze", "BoulderBalance", "BalanceTrap"]
      .map((id, i) => `melvor${i >= 10 ? "TotH" : "F"}:${id}`);
    const capture = (last: string) => collectActiveModifiers(createSyntheticParsedSave({ skills: {
      "melvorD:Agility": {
        xp: xpForLevel(120) + 1,
        mastery: { actionMastery: {
          [ids[10]!]: xpForLevel(99) + 1, [last]: xpForLevel(99) + 1,
        } },
        skillSpecific: { courses: { "melvorD:Melvor": {
          builtObstacles: Object.fromEntries(ids.map((id, index) => [index, index === 12 ? last : id])),
        } } },
      },
    } }), catalog);
    const active = capture(ids[12]!);
    expect(active.find((entry) => entry.source === `agility:${ids[12]}`
      && entry.effect.modifierId === "melvorD:skillInterval")?.effect.value).toBe(5);
    expect(active.find((entry) => entry.source === `agility:${ids[12]}`
      && entry.effect.modifierId === "melvorD:globalItemDoublingChance")?.effect.value).toBe(5);
    expect(active.find((entry) => entry.source === `agility:${ids[10]}`
      && entry.effect.modifierId === "melvorD:combatLootDoublingChance")?.effect.value).toBe(-10);
    expect(capture("melvorTotH:CaveTrap").find((entry) => entry.source === "agility:melvorTotH:CaveTrap"
      && entry.effect.modifierId === "melvorD:flatMaxHitpoints")?.effect.value).toBe(-2.5);
  });

  it("keeps built obstacle and pillar ownership while disabling effects after a course gap", () => {
    const ids = ["CargoNet", "RopeJump", "PitJump", "GapJump", "CliffBalance", "TreeHop",
      "WaterTrap", "SpikeJump", "CaveMaze", "BoulderMove"].map((id) => `melvorF:${id}`);
    const capture = (gap: boolean) => {
      const built = Object.fromEntries(ids.map((id, index) => [index, id]));
      if (gap) delete built[1];
      return createSyntheticParsedSave({ skills: { "melvorD:Agility": {
        xp: xpForLevel(99) + 1,
        skillSpecific: { courses: { "melvorD:Melvor": {
          builtObstacles: built, builtPillars: { 0: "melvorF:PillarofGenerosity" },
        } } },
      } } });
    };
    const intact = capture(false);
    const gap = capture(true);
    const all = collectActiveModifiers(intact, catalog);
    const partial = collectActiveModifiers(gap, catalog);
    expect(all.some((entry) => entry.source === `agility:${ids[2]}`)).toBe(true);
    expect(partial.some((entry) => entry.source === `agility:${ids[0]}`)).toBe(true);
    expect(partial.some((entry) => entry.source === `agility:${ids[2]}`)).toBe(false);
    expect(partial.some((entry) => entry.source === "pillar:melvorF:PillarofGenerosity")).toBe(false);
    const snapshot = buildSnapshotFromSave(gap, catalog);
    expect(snapshot.agilityBuiltObstacleIds).toContain(ids[2]);
    expect(snapshot.agilityBuiltPillarId).toBe("melvorF:PillarofGenerosity");
  });

  it("applies Traps Potion GP only to Agility obstacles with a penalty", () => {
    const capture = (charges: number) => buildSnapshotFromSave(createSyntheticParsedSave({
      potionsActive: { "melvorD:Agility": { item: "melvorTotH:Traps_Potion_IV", charges } },
    }), catalog).skills["melvorD:Agility"]!.masteryActions;
    const active = capture(10);
    const depleted = capture(0);
    const bonus = (id: string) =>
      active.find((a) => a.id === id)!.agilityGpGainPct! - depleted.find((a) => a.id === id)!.agilityGpGainPct!;

    expect(bonus("melvorF:PitJump")).toBe(50); // Reduced skill XP.
    expect(bonus("melvorF:CliffBalance")).toBe(50); // Increased prayer cost.
    expect(bonus("melvorF:CaveMaze")).toBe(0); // Reduced prayer cost.
    expect(bonus("melvorF:MonkeyBars")).toBe(0); // Reduced skill interval.
  });

  it.each([0, 10])("does not carry Reaper Potion lifesteal into a replacement loadout (%i charges)", (charges) => {
    const save = createSyntheticParsedSave({
      activeNamespaces: ["melvorD", "melvorF", "melvorTotH"],
      potionsActive: { "melvorD:Combat": { item: "melvorTotH:Reaper_Potion_IV", charges } },
    });
    expect(buildSnapshotFromSave(save, catalog).combat.passiveModifiers?.bleedLifestealPct).toBe(0);
  });

  it("ignores depleted active potions with 0 charges", () => {
    const depletedSave = createSyntheticParsedSave({
      potionsActive: {
        "melvorD:Woodcutting": { item: "melvorF:Bird_Nest_Potion_IV", charges: 0 },
      },
    });
    const activeSave = createSyntheticParsedSave({
      potionsActive: {
        "melvorD:Woodcutting": { item: "melvorF:Bird_Nest_Potion_IV", charges: 10 },
      },
    });

    expect(collectActiveModifiers(depletedSave, catalog).some((m) => m.source.startsWith("potion:"))).toBe(false);
    expect(collectActiveModifiers(activeSave, catalog).some((m) => m.source.startsWith("potion:"))).toBe(true);
  });

  it("projects completion from a Standard save and identifies unsupported Adventure saves", () => {
    const standardSave = createSyntheticParsedSave({
      gameMode: "melvorD:Standard",
      gp: 15_000_000,
    });
    const standardSnap = buildSnapshotFromSave(standardSave, catalog);
    const plan = createCompletionPlanJob(standardSnap, {
      enabled: true,
      allowManualBossClears: true,
      dailyUptimeHours: 24,
      defaultHintMetric: "netTimeSaved",
      roadmapOrder: "netTimeSaved",
      simulationFidelity: "fast",
    }).initialPlan;

    expect(plan.isSupportedMode).toBe(true);
    expect(plan.categories.length).toBe(5);
    expect(plan.capePending).toBe(true);
    expect(plan.totalExpectedHours).toBeUndefined();
    expect(plan.itemDemandRows?.length).toBeGreaterThan(0);
    expect(plan.monsterRows?.length).toBeGreaterThan(0);

    const adventureSave = createSyntheticParsedSave({ gameMode: "melvorF:Adventure" });
    const adventureSnap = buildSnapshotFromSave(adventureSave, catalog);
    expect(adventureSnap.isSupportedMode).toBe(false);
    expect(adventureSnap.unsupportedReason).toBeTruthy();
  });

  it("reads Thieving GP bonuses from equipped gear and pets, not from unworn purchases", () => {
    const npc = (overrides: Parameters<typeof createSyntheticParsedSave>[0]) => {
      const snap = buildSnapshotFromSave(createSyntheticParsedSave(overrides), catalog);
      return snap.skills["melvorD:Thieving"]!.masteryActions.find((a) => a.id === "melvorF:MAN")!;
    };
    const cape = "melvorF:Thieving_Skillcape";
    const bare = npc({ shopPurchased: { [cape]: 1 } });
    // Man's own mastery level 1 already grants +1%.
    expect(bare).toMatchObject({ thievingGpGainPct: 1, thievingFlatGp: 0, thievingFlatRewardGp: 0, thievingMinGpPct: 0 });

    const geared = npc({
      shopPurchased: { [cape]: 1 },
      pets: ["melvorF:Snek"],
      equipment: [
        { slot: "melvorD:Helmet", item: "melvorAoD:Golden_Wreath" },
        { slot: "melvorD:Cape", item: cape },
        { slot: "melvorD:Gloves", item: "melvorF:Gloves_of_Silence" },
        { slot: "melvorD:Consumable", item: "melvorF:Thiefs_Moneysack" },
      ],
    });
    expect(geared).toMatchObject({
      thievingGpGainPct: 151,
      thievingFlatGp: 150,
      thievingFlatRewardGp: 100,
      thievingMinGpPct: 20,
    });
  });

  it("separates Golden Wreath GP from Thieving gear on a decoded save", () => {
    const save = decodeSave(readFileSync(resolve(process.cwd(), "fixtures/saves/fresh.txt"), "utf8"));
    const equipment = save.combat.player.equipmentSets[save.combat.player.equipmentSet]!.equipment;
    equipment.splice(0, equipment.length, ...createSyntheticParsedSave({
      equipment: [
        { slot: "melvorD:Helmet", item: "melvorAoD:Golden_Wreath" },
        { slot: "melvorD:Cape", item: "melvorF:Thieving_Skillcape" },
        { slot: "melvorD:Gloves", item: "melvorF:Gloves_of_Silence" },
        { slot: "melvorD:Consumable", item: "melvorF:Thiefs_Moneysack" },
      ],
    }).combat.player.equipmentSets[0]!.equipment);
    const action = buildSnapshotFromSave(save, catalog).skills["melvorD:Thieving"]!.masteryActions
      .find((a) => a.id === "melvorF:MAN")!;
    expect(action).toMatchObject({ thievingFlatGp: 150, thievingFlatRewardGp: 100 });
  });

  it("reads combat GP effects from the equipped familiar", () => {
    const golbin = { slot: "melvorD:Summon1", item: "melvorF:Summoning_Familiar_Golbin_Thief" };
    expect(buildSnapshotFromSave(createSyntheticParsedSave({}), catalog).combatGp?.perHit).toBe(0);
    expect(buildSnapshotFromSave(createSyntheticParsedSave({ equipment: [golbin] }), catalog).combatGp?.perHit).toBeGreaterThan(0);
  });

  it("keeps equipped Slayer Coin gain separate from GP and task-only bonuses", () => {
    const equipment = [
      { slot: "melvorD:Helmet", item: "melvorF:Slayer_Helmet_Basic" },
      { slot: "melvorD:Boots", item: "melvorF:Boots_Of_Stealth" },
    ];
    const snap = buildSnapshotFromSave(createSyntheticParsedSave({ equipment }), catalog);
    expect(snap.globalModifiers.currencyGainPct).toBe(5);
    expect(snap.combat.passiveModifiers?.slayerCoinGainPct).toBe(2);
    expect(snap.combat.passiveModifiers?.slayerTaskCurrencyPct).toBe(0);
  });

  it.each([
    ["melvorD:Bronze_Throwing_Knife", 2000],
    ["melvorF:Bronze_Javelin", 2200],
  ] as const)("keeps Knight's Defender inactive when %s occupies Weapon from the Quiver", (item, interval) => {
    const save = createSyntheticParsedSave({
      equipment: [
        { slot: "melvorD:Quiver", item },
        { slot: "melvorD:Shield", item: "melvorF:Knights_Defender" },
      ],
    });
    expect(collectActiveModifiers(save, catalog).filter((mod) => mod.source.endsWith("Knights_Defender:conditional"))).toEqual([]);
    const { combat } = buildSnapshotFromSave(save, catalog);
    expect(combat.attackType).toBe("ranged");
    expect(combat.attackIntervalMs).toBe(interval);
    expect(combat.passiveModifiers?.flatAttackIntervalMs).toBe(0);
  });

  it("keeps Knight's Defender active with ordinary ammunition and no weapon or a melee weapon", () => {
    const arrows = "melvorD:Bronze_Arrows";
    // Even a ranged attack type is not enough to make ammunition occupy Weapon.
    const ammoCatalog = {
      ...catalog,
      allItemEquipment: {
        ...catalog.allItemEquipment,
        [arrows]: { ...catalog.allItemEquipment[arrows]!, attackType: "ranged" },
      },
    };
    const equipment = [
      { slot: "melvorD:Quiver", item: arrows },
      { slot: "melvorD:Shield", item: "melvorF:Knights_Defender" },
    ];
    const unarmedSave = createSyntheticParsedSave({ equipment });
    const conditional = collectActiveModifiers(unarmedSave, ammoCatalog)
      .filter((mod) => mod.source.endsWith("Knights_Defender:conditional"))
      .map((mod) => [mod.effect.modifierId, mod.effect.value]);
    expect(conditional).toEqual([
      ["melvorD:flatMeleeDefenceBonus", 7],
      ["melvorD:flatAttackInterval", -100],
      ["melvorD:flatResistance", -3],
    ]);
    const unarmed = buildSnapshotFromSave(unarmedSave, ammoCatalog);
    expect(unarmed.combat.attackType).toBe("melee");
    expect(unarmed.combat.attackIntervalMs).toBe(3900);
    expect(unarmed.combat.passiveModifiers?.flatAttackIntervalMs).toBe(0);

    equipment.push({ slot: "melvorD:Weapon", item: "melvorD:Bronze_Sword" });
    const armed = buildSnapshotFromSave(createSyntheticParsedSave({ equipment }), ammoCatalog);
    expect(armed.combat.attackType).toBe("melee");
    expect(armed.combat.attackIntervalMs).toBe(2300);
  });

  it("prefers the Weapon slot over a weapon-occupying Quiver item", () => {
    const save = createSyntheticParsedSave({
      equipment: [
        { slot: "melvorD:Quiver", item: "melvorD:Bronze_Throwing_Knife" },
        { slot: "melvorD:Weapon", item: "melvorD:Bronze_Sword" },
        { slot: "melvorD:Shield", item: "melvorF:Knights_Defender" },
      ],
    });
    expect(collectActiveModifiers(save, catalog).some((mod) =>
      mod.source.endsWith("Knights_Defender:conditional")
    )).toBe(true);
    expect(buildSnapshotFromSave(save, catalog).combat.attackType).toBe("melee");
  });

  it("applies damage-type conditions of equipped items, such as the Slayer Harvest Scroll", () => {
    const equipment = [{ slot: "melvorD:Consumable", item: "melvorF:Slayer_Harvest_Scroll" }];
    const snap = buildSnapshotFromSave(createSyntheticParsedSave({ equipment }), catalog);
    expect(snap.combat.passiveModifiers?.slayerCoinLifestealPct).toBe(50);
  });

  it("keeps only unlocked Wolf + Unicorn bleed lifesteal when changing gear, including the Passive slot", () => {
    const capture = (wolfMarks: number) => buildSnapshotFromSave(createSyntheticParsedSave({
      activeNamespaces: ["melvorD", "melvorF", "melvorTotH", "melvorAoD"],
      dungeonCompletions: { "melvorF:Into_the_Mist": 1 },
      equipment: [
        { slot: "melvorD:Summon1", item: "melvorF:Summoning_Familiar_Wolf" },
        { slot: "melvorD:Summon2", item: "melvorF:Summoning_Familiar_Unicorn" },
        { slot: "melvorD:Passive", item: "melvorF:Elder_Crown" },
        { slot: "melvorD:Ring", item: "melvorTotH:Blood_Ring" },
        { slot: "melvorD:Shield", item: "melvorAoD:Darksteel_Shield" },
      ],
      skills: {
        "melvorD:Summoning": {
          xp: 3_000_000,
          unlocked: true,
          skillSpecific: { marksUnlocked: { "melvorF:Wolf": wolfMarks, "melvorF:Unicorn": 6 } },
        },
      },
    }), catalog);

    expect(capture(30).combat.passiveModifiers?.bleedLifestealPct).toBe(0);
    const unlocked = capture(31);
    expect(unlocked.combat.passiveModifiers?.bleedLifestealPct).toBe(50);
    expect(unlocked.combatCatalog?.ownedEquipmentIds).toContain("melvorF:Elder_Crown");
    expect(unlocked.combatCatalog?.equipment["melvorTotH:Blood_Ring"]).toBeUndefined();
    expect(unlocked.combatCatalog?.equipment["melvorAoD:Darksteel_Shield"]).toBeUndefined();
  });

  it("keeps Wolf lifesteal but pays Slayer Coins only once the Cyclops synergy unlocks", () => {
    const capture = (wolfMarks: number) => {
      const save = createSyntheticParsedSave({
        equipment: [
          { slot: "melvorD:Summon1", item: "melvorF:Summoning_Familiar_Cyclops" },
          { slot: "melvorD:Summon2", item: "melvorF:Summoning_Familiar_Wolf" },
          { slot: "melvorD:Helmet", item: "melvorF:Elder_Crown" },
        ],
        skills: {
          "melvorD:Summoning": {
            xp: 1_000_000,
            unlocked: true,
            skillSpecific: { marksUnlocked: { "melvorF:Wolf": wolfMarks, "melvorF:Cyclops": 6 } },
          },
        },
      });
      return buildSnapshotFromSave(save, catalog).combat.passiveModifiers;
    };

    // The selected helmet, unlike the familiar, is reapplied by the combat loadout.
    expect(capture(30)).toMatchObject({ lifestealPct: 2, slayerCoinLifestealPct: 0 });
    expect(capture(31)).toMatchObject({ lifestealPct: 2, slayerCoinLifestealPct: 200 });
  });

  it("treats the Leprechaun as worn only in the active equipment set", () => {
    const leprechaun = { slot: "melvorD:Summon1", item: "melvorF:Summoning_Familiar_Leprechaun" };
    const active = createSyntheticParsedSave({ equipment: [leprechaun] });
    const inactive = createSyntheticParsedSave({ equipment: [leprechaun] });
    const sets = inactive.combat.player.equipmentSets;
    sets.push(sets[0]!);
    sets[0] = { ...sets[0]!, equipment: [] };

    expect(buildSnapshotFromSave(active, catalog).leprechaunEquipped).toBe(true);
    const snap = buildSnapshotFromSave(inactive, catalog);
    expect(snap.items[leprechaun.item]!.equipped).toBe(true);
    expect(snap.leprechaunEquipped).toBe(false);
  });

  it("includes Melvor realm-scoped masteryXP modifiers in skill modQuery", () => {
    const wcPoolCap =
      catalog.skillTemplates.find((s) => s.id === "melvorD:Woodcutting")?.baseMasteryPoolCap ?? 4_500_000;
    const withoutPool = createSyntheticParsedSave({
      skills: {
        "melvorD:Woodcutting": {
          xp: 1_000_000,
          unlocked: true,
          mastery: { actionMastery: {}, masteryPool: { "melvorD:Melvor": 0 } },
        },
      },
    });
    const withPoolAndWreath = createSyntheticParsedSave({
      equipment: [{ slot: "melvorD:Helmet", item: "melvorAoD:Golden_Wreath" }],
      skills: {
        "melvorD:Woodcutting": {
          xp: 1_000_000,
          unlocked: true,
          mastery: {
            actionMastery: {},
            masteryPool: { "melvorD:Melvor": Math.ceil(wcPoolCap * 0.15) },
          },
        },
      },
    });

    const baseSnap = buildSnapshotFromSave(withoutPool, catalog);
    const boostedSnap = buildSnapshotFromSave(withPoolAndWreath, catalog);

    expect(boostedSnap.skills["melvorD:Woodcutting"]!.masteryXpModPct).toBeCloseTo(
      baseSnap.skills["melvorD:Woodcutting"]!.masteryXpModPct + 8,
      6
    );
  });

  it("includes Melvor realm-scoped Thieving stealth bonuses from the 10% mastery pool checkpoint", () => {
    const thievingPoolCap =
      catalog.skillTemplates.find((s) => s.id === "melvorD:Thieving")?.baseMasteryPoolCap ?? 17_000_000;
    const baseSave = createSyntheticParsedSave({
      skills: {
        "melvorD:Thieving": {
          xp: 1_500_000,
          unlocked: true,
          mastery: { actionMastery: {}, masteryPool: { "melvorD:Melvor": 0 } },
        },
      },
    });
    const pool10Save = createSyntheticParsedSave({
      skills: {
        "melvorD:Thieving": {
          xp: 1_500_000,
          unlocked: true,
          mastery: {
            actionMastery: {},
            masteryPool: { "melvorD:Melvor": Math.ceil(thievingPoolCap * 0.1) },
          },
        },
      },
    });

    const baseSnap = buildSnapshotFromSave(baseSave, catalog);
    const pool10Snap = buildSnapshotFromSave(pool10Save, catalog);
    expect(pool10Snap.globalModifiers.thievingStealth - baseSnap.globalModifiers.thievingStealth).toBe(30);
  });
});
