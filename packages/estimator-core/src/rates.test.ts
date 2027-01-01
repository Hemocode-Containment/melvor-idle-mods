import { describe, expect, it } from "vitest";
import {
  combatTriangleMultiplier,
  cookingActionSuccessRatio,
  miningGemChancePct,
  perfectCookRatio,
  computeCouponCollectorOpens,
  computeHitChance,
  computeSkillPetExpectation,
  effectiveDoublingMultiplier,
  effectivePreservationRatio,
  evaluateThievingCycleSeconds,
  expectedCollectionEvents,
  fishingActionChances,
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
  it("caps raw Cooking success at 100% or 75% with Pig + Mole, not at 99%", () => {
    const act = {
      id: "melvorD:Shrimp", name: "Shrimp", levelReq: 1, masteryLevel: 49,
      masteryXp: 0, baseIntervalMs: 2000, baseXp: 5, productQty: 1, inputs: [],
      cookingBaseSuccessPct: 70, perfectProductId: "melvorD:Shrimp_Perfect",
      capturedMasteryLevel: 49, perfectChancePct: 20,
    };
    expect(cookingActionSuccessRatio(act, 0, false, 48)).toBeCloseTo(0.988);
    expect(cookingActionSuccessRatio(act)).toBeCloseTo(0.994);
    expect(cookingActionSuccessRatio(act, 0, false, 50)).toBe(1);
    expect(cookingActionSuccessRatio(act, 0, false, 51)).toBe(1);
    expect(cookingActionSuccessRatio(act, 10, true)).toBe(0.75);
    const clipped = { ...act, cookingBaseSuccessPct: undefined, successChancePct: 100 };
    expect(cookingActionSuccessRatio(clipped)).toBe(1);
    expect(cookingActionSuccessRatio(clipped, -10)).toBeUndefined();
    expect(cookingActionSuccessRatio(act, -5, false, 51)).toBeCloseTo(0.956);
    expect(cookingActionSuccessRatio(act, 0, true, 1)).toBeCloseTo(0.706);
    expect(cookingActionSuccessRatio(act, 0, true, 49)).toBe(0.75);
    expect(perfectCookRatio(act, 0, 50)).toBe(0.25);
    expect(perfectCookRatio({ ...act, perfectCookingEnabled: false }, 0, 99)).toBe(0);
  });
  describe("Fishing primary roll", () => {
    const area = {
      id: "melvorD:TrenchOfDespair", name: "Trench of Despair", isSecret: false,
      fishChance: 70, junkChance: 28, specialChance: 2, fishIds: ["melvorD:Raw_Cave_Fish"],
    };
    const skill = { baseMasteryPoolCap: 20_000_000, masteryPoolXp: 0 };

    it.each([
      [0, 49, 0, 0.70, 0.28, 0.02],
      [4, 49, 0, 0.66, 0.28, 0.06],
      [4, 50, 0, 0.66, 0.25, 0.09],
      [4, 64, 0, 0.66, 0.25, 0.09],
      [4, 65, 0, 0.91, 0, 0.09],
      [4, 50, 4_999_999, 0.66, 0.25, 0.09],
      [4, 50, 5_000_000, 0.91, 0, 0.09],
      [-100, 64, 0, 0.75, 0.25, 0],
      [-100, 65, 0, 1, 0, 0],
      [100, 49, 5_000_000, 0.28, 0, 0.72],
      [100, 50, 5_000_000, 0.25, 0, 0.75],
    ])("resolves shift %i at mastery %i and pool XP %i", (fishingSpecialShiftPct, masteryLevel, masteryPoolXp, fish, junk, special) => {
      const snapshot = { globalModifiers: { cannotFishJunk: false, fishingSpecialShiftPct } };
      expect(fishingActionChances(snapshot, { ...skill, masteryPoolXp }, { masteryLevel }, area))
        .toEqual({ fish, junk, special });
    });

    it("does not treat unverified modifiers or low positive base junk as an ordinary roll", () => {
      const snapshot = { globalModifiers: { cannotFishJunk: false, fishingSpecialShiftPct: 4 } };
      const act = { masteryLevel: 50 };
      expect(fishingActionChances(snapshot, skill, act, area, 0)).toBeUndefined();
      expect(fishingActionChances(snapshot, skill, act, { ...area, fishChance: 96, junkChance: 2 })).toBeUndefined();
      expect(fishingActionChances(
        { ...snapshot, activeSummoningSynergyKey: "melvorF:Ent|melvorF:Octopus" },
        skill, { masteryLevel: 49 }, area
      )).toBeUndefined();
      expect(fishingActionChances({
        ...snapshot,
        activeSummoningSynergyKey: "other",
        synergyCatalog: [{
          key: "other", familiarAId: "a", familiarBId: "b", tierA: 1, tierB: 1,
          levelA: 1, levelB: 1, skillIds: [], modifiers: [
            { modifierId: "melvorD:bonusFishingSpecialChance", value: 6 },
          ],
        }],
      }, skill, act, area)).toBeUndefined();
    });

    it("takes the mastery bonus from fish when the area has no base junk", () => {
      const snapshot = { globalModifiers: { cannotFishJunk: false, fishingSpecialShiftPct: 4 } };
      expect(fishingActionChances(snapshot, skill, { masteryLevel: 50 },
        { ...area, fishChance: 95, junkChance: 0, specialChance: 5 }))
        .toEqual({ fish: 0.88, junk: 0, special: 0.12 });
    });
  });

  it("caps the ordinary gem roll after the off-item modifier", () => {
    expect(miningGemChancePct(199, 0)).toBe(100);
    expect(miningGemChancePct(1, 10)).toBeCloseTo(2.2);
    expect(miningGemChancePct(-1, 0)).toBe(0);
  });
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
    expect(sym.expectedOpens).toBeCloseTo(25 / 3, 10);

    const single = computeCouponCollectorOpens([0.05]);
    expect(single.expectedOpens).toBeCloseTo(20, 4);
    expect(computeCouponCollectorOpens([1 / 319, 1 / 319]).expectedOpens).toBeCloseTo(478.5, 10);
    expect(expectedCollectionEvents([])).toBe(0);
    expect(expectedCollectionEvents([0, 0.1])).toBeUndefined();
    expect(expectedCollectionEvents([0.8, 0.5])).toBeUndefined();
    expect(expectedCollectionEvents([0.5], { prepaidEvents: 1.5 })).toBeUndefined();
  });

  it("matches exhaustive draws after a banked open and one guaranteed double-or-single event", () => {
    // Independently enumerate each outcome's remaining-ID mask, including misses.
    const draws = [[1, 0.5], [2, 0.25], [0, 0.25]] as const;
    const open = (states: number[]) => {
      const next = [0, 0, 0, 0];
      for (let mask = 0; mask < states.length; mask++) {
        for (const [id, p] of draws) next[mask & ~id]! += states[mask]! * p;
      }
      return next;
    };
    function event(states: number[]): number[] {
      const single = open(states);
      return open(single).map((twice, i) => 0.4 * twice + 0.6 * single[i]!);
    }
    let states = event(open([0, 0, 0, 1]));
    let expected = 0;
    for (let k = 0; k < 120; k++) {
      expected += states[1]! + states[2]! + states[3]!;
      states = event(states);
    }
    expect(expectedCollectionEvents([0.5, 0.25], {
      bankedOpens: 1, prepaidEvents: 1, doubleChance: 0.4,
    })).toBeCloseTo(expected, 10);
    expect(expectedCollectionEvents([1], { copies: 2, doubleChance: 1 })).toBe(1);
    expect(expectedCollectionEvents([1], { bankedOpens: 1 })).toBe(0);
    expect(expectedCollectionEvents([0.5], { prepaidEvents: 2 })).toBeCloseTo(0.5);
  });

  it("keeps large weighted tables bounded and accurate without enumerating subsets", () => {
    const probabilities = Array<number>(30).fill(1 / 30);
    const exact = probabilities.reduce((sum, _, i) => sum + 30 / (i + 1), 0);
    expect(computeCouponCollectorOpens(probabilities).expectedOpens).toBeCloseTo(exact, 6);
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

  it("starts the next Thieving attempt on the last stun tick when automatically continuing", () => {
    const thieving = evaluateThievingCycleSeconds({
      actionIntervalMs: 2800,
      stunIntervalMs: 3000,
      stealth: 158,
      npcPerception: 400,
    });
    expect(thieving.successRate).toBeCloseTo(0.516, 10);
    // In v1.3.1 the next result takes 2.8 s without a stun and 5.75 s after a failed attempt.
    expect(thieving.expectedSecondsPerSuccess).toBeCloseTo((0.516 * 2.8 + 0.484 * 5.75) / 0.516, 10);
  });

  it.each([
    [3049, 0, 8.55],
    [3000, 50, 7.075],
    [3000, 100, 5.6],
    [50, 0, 5.6],
    [0, 0, 5.6],
  ])("prices a %i ms Thieving stun with %i percent avoidance", (stunIntervalMs, stunAvoidancePct, expected) => {
    const thieving = evaluateThievingCycleSeconds({
      actionIntervalMs: 2800,
      stunIntervalMs,
      stealth: 100,
      npcPerception: 300,
      stunAvoidancePct,
    });
    expect(thieving.expectedSecondsPerSuccess).toBeCloseTo(expected, 10);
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

  it.each([10, 50, 99, 120])("earns level %i only above the tabulated XP", (level) => {
    const threshold = xpForLevel(level);
    const cap = level > 99 ? 130 : 99;
    expect(xpToLevel(threshold - 0.5, cap)).toBe(level - 1);
    expect(xpToLevel(threshold, cap)).toBe(level - 1);
    expect(xpToLevel(threshold + 0.25, cap)).toBe(level);
    expect(xpToLevel(threshold + 1, cap)).toBe(level);
  });

  it("keeps the minimum and Base Game cap when converting XP", () => {
    expect(xpToLevel(0)).toBe(1);
    expect(xpToLevel(1e12)).toBe(99);
  });
});
