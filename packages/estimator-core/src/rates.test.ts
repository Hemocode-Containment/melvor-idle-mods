import { describe, expect, it } from "vitest";
import {
  combatTriangleMultiplier,
  computeCouponCollectorOpens,
  computeHitChance,
  computeSkillPetExpectation,
  effectiveDoublingMultiplier,
  effectivePreservationRatio,
  evaluateThievingCycleSeconds,
  geometricRollQuantiles,
  masteryTokenPoolXpPerAction,
  markDiscoveryChancePct,
  markEquippedModifier,
  masteryXpPerAction,
  meanMonsterDropGp,
  modifyInterval,
  modifyXp,
  thievingGpFallbackGp,
  xpForLevel,
  xpToLevel,
  xpRemaining,
} from "./rates.ts";

describe("rates", () => {
  it("pays general flat GP only on positive monster drops and rounds each roll before averaging", () => {
    const monarch = { min: 0, max: 1 };
    expect(meanMonsterDropGp(monarch, 50, 0, 100)).toBe(50.5);
    expect(meanMonsterDropGp(monarch, 50, 1, 100)).toBe(102);
    expect(meanMonsterDropGp(monarch, 100, 0, 100)).toBe(51);
    expect(meanMonsterDropGp({ min: 100, max: 100 }, -100)).toBe(0);
  });

  it("shares one thieving GP fallback across planner and items-sim", () => {
    expect(thievingGpFallbackGp(10)).toBe(480);
    expect(thievingGpFallbackGp(0)).toBe(220);
  });

  it("replicates live mark discovery and prefers the captured token chance", () => {
    expect(markDiscoveryChancePct(2.5, 3000, 0)).toBe(3.75);
    // Live `Summoning.getChanceForMark` values: 4850 ms and 240,000 ms on a tier-1 recipe, unequipped /
    // combat-equipped / mastery-equipped. The game applies no cap, so neither does the helper.
    expect(markDiscoveryChancePct(1, 4850, 1)).toBeCloseTo(0.60625, 12);
    expect(markDiscoveryChancePct(2, 4850, 1)).toBeCloseTo(1.2125, 12);
    expect(markDiscoveryChancePct(2.5, 4850, 1)).toBeCloseTo(1.515625, 12);
    expect(markDiscoveryChancePct(1, 240_000, 1)).toBe(30);
    expect(markDiscoveryChancePct(2, 240_000, 1)).toBe(60);
    expect(markDiscoveryChancePct(2.5, 240_000, 1)).toBe(75);
    expect(markEquippedModifier(true, true)).toBe(2);
    expect(markEquippedModifier(false, true)).toBe(2.5);
    expect(markEquippedModifier(false, false)).toBe(1);
    expect(
      masteryTokenPoolXpPerAction({
        chancePct: 10,
        realmUnlockedActions: 1,
        offItemChancePct: 0,
        baseMasteryPoolCap: 5_500_000,
      })
    ).toBe(550);
    // Without a captured chance the pool still falls back to the game's `unlocked / 185` estimate.
    expect(
      masteryTokenPoolXpPerAction({ realmUnlockedActions: 20, offItemChancePct: 0, baseMasteryPoolCap: 5_500_000 })
    ).toBeCloseTo((5_500_000 * 0.001 * 20) / 185 / 100, 10);
  });

  it("computes RuneScape/Melvor XP curve accurately", () => {
    expect(xpForLevel(1)).toBe(0);
    expect(xpForLevel(2)).toBe(83);
    expect(xpForLevel(99)).toBe(13_034_431);
    expect(xpForLevel(120)).toBe(104_273_167);
    expect(xpRemaining(13_034_431, 99)).toBe(0);
    expect(xpRemaining(3_034_431, 99)).toBe(10_000_000);
  });

  it("applies percent, flat, halving, 50ms tick rounding, and 250ms floor in modifyInterval", () => {
    expect(modifyInterval(3000, -15, -500)).toBe(2050);
    expect(modifyInterval(2000, -15, -200)).toBe(1500);
    expect(modifyInterval(1000, -90, -500)).toBe(250);
    expect(modifyInterval(2150, 0, 0, true)).toBe(1050); // 1075 rounded down to 50ms tick
  });

  it("computes skill XP, mastery XP, and pool split", () => {
    expect(modifyXp(100, 25, false)).toBe(125);
    expect(modifyXp(100, 25, true)).toBe(62.5);

    const mxp99 = masteryXpPerAction({
      unlockedActions: 9,
      totalCurrentMasteryLevels: 450,
      trueMaxMasteryLevels: 891,
      trueTotalActions: 9,
      actionMasteryLevel: 50,
      modifiedIntervalMs: 2000,
      masteryXpModPct: 10,
      skillLevel: 99,
    });
    // Base = ((9*450/891 + 50*0.9) * 2) / 2 = ~49.5454, *1.1 = ~54.5, pool = 50% at lv99
    expect(mxp99.actionMasteryXp).toBeCloseTo(54.5, 1);
    expect(mxp99.poolMasteryXp).toBeCloseTo(mxp99.actionMasteryXp / 2, 5);
  });

  it("clamps preservation and doubling chances properly", () => {
    expect(effectivePreservationRatio(85, 0)).toBe(0.8);
    expect(effectivePreservationRatio(85, 10)).toBe(0.85);
    expect(effectivePreservationRatio(85, 10, true)).toBe(0);
    expect(effectiveDoublingMultiplier(140)).toBe(2);
    expect(effectiveDoublingMultiplier(140, true)).toBe(1);
  });

  it("computes skill pet, Ty pool-scaling, and Farming pet expectations", () => {
    const std = computeSkillPetExpectation({
      intervalMs: 2000,
      virtualLevel: 99,
      petLocationChancePct: 0,
    });
    // P% = (2 * 99) / 250000 = 0.000792% -> prob = 7.92e-6 -> E = ~126,262.6 actions
    expect(std.expectedActions).toBeCloseTo(126_262.63, 0);
    expect(std.p50Actions).toBeLessThan(std.expectedActions);
    expect(std.p90Actions).toBeGreaterThan(std.expectedActions);

    const ty = computeSkillPetExpectation({
      intervalMs: 2000,
      virtualLevel: 99,
      petLocationChancePct: 0,
      masteryPoolProgressPct: 100,
      scaleWithMasteryPool: true,
    });
    expect(ty.expectedActions).toBeCloseTo(std.expectedActions / 2, 0);

    const larry = computeSkillPetExpectation({
      intervalMs: 3_600_000,
      virtualLevel: 99,
      petLocationChancePct: 0,
      isFarming: true,
    });
    // Farming passes plot.growthTime in seconds (3600) -> P% = 3600*99/25000000 = 0.014256% -> ~7014.59 harvests
    expect(larry.expectedActions).toBeCloseTo((25_000_000 * 100) / (3600 * 99), 0);
  });

  it("computes coupon-collector expectations accurately for symmetric and skewed chests", () => {
    // Classic 4-item uniform coupon collector: E[T] = 4 * (1 + 1/2 + 1/3 + 1/4) = 25/3 = 8.3333
    const sym = computeCouponCollectorOpens([0.25, 0.25, 0.25, 0.25]);
    expect(sym.expectedOpens).toBeCloseTo(8.3333, 0);
    expect(sym.p50Opens).toBeLessThanOrEqual(sym.p90Opens);

    const single = computeCouponCollectorOpens([0.05]);
    expect(single.expectedOpens).toBeCloseTo(20, 4);
    expect(geometricRollQuantiles(0.05).p50).toBe(14);
  });

  it("evaluates combat hit chance and triangle multipliers", () => {
    expect(computeHitChance(1000, 1000)).toBeCloseTo(0.5, 4);
    expect(computeHitChance(2000, 1000)).toBeCloseTo(0.75, 4);
    expect(combatTriangleMultiplier("melee", "ranged", false)).toBe(1.1);
    expect(combatTriangleMultiplier("melee", "ranged", true)).toBe(1.15);

    const thieving = evaluateThievingCycleSeconds({
      actionIntervalMs: 2500,
      stunIntervalMs: 3000,
      stealth: 100,
      npcPerception: 100,
    });
    expect(thieving.successRate).toBe(1);
    expect(thieving.expectedSecondsPerSuccess).toBe(2.5);
  });
});

describe("mastery token and level helpers", () => {
  it("computes expected token pool XP per action", () => {
    // 11 unlocked / 185 = 5.946% per action, 0.1% of a 5.5M pool = 5,500 XP per token.
    const v = masteryTokenPoolXpPerAction({
      realmUnlockedActions: 11,
      offItemChancePct: 0,
      baseMasteryPoolCap: 5_500_000,
    });
    expect(v).toBeCloseTo((11 / 185 / 100) * 5500, 6);
    const boosted = masteryTokenPoolXpPerAction({
      realmUnlockedActions: 11,
      offItemChancePct: 10,
      baseMasteryPoolCap: 5_500_000,
      flatMasteryTokens: 1,
    });
    expect(boosted).toBeCloseTo(v * 1.1 * 2, 6);
  });

  it("inverts xpForLevel", () => {
    expect(xpToLevel(0)).toBe(1);
    expect(xpToLevel(xpForLevel(50))).toBe(50);
    expect(xpToLevel(xpForLevel(50) - 1)).toBe(49);
    expect(xpToLevel(1e12)).toBe(99);
  });
});
