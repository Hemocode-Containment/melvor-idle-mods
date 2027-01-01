import { describe, expect, it } from "vitest";
import { computeBankSlotAdvice } from "./bank-slot.ts";
import { createSyntheticParsedSave } from "../save/test-fixtures.ts";

describe("computeBankSlotAdvice", () => {
  it("withholds a recommendation at the Hardcore cap without a comparable alternative", () => {
    const parsed = createSyntheticParsedSave({
      gameMode: "melvorF:Hardcore",
      activeNamespaces: ["melvorD", "melvorF"],
      gp: 50_000_000,
      shopPurchased: { "melvorD:Extra_Bank_Slot": 88 },
      itemStats: { "melvorF:Bank_Slot_Token": { TimesClaimed: 3, TimesFound: 3 } },
    });
    const advice = computeBankSlotAdvice(parsed, { activeGpPerHour: 2_000_000 });

    expect(advice.current.isHardcore).toBe(true);
    expect(advice.current.atHardcoreShopCap).toBe(true);
    expect(advice.nextShopSlot).toEqual({ available: false, atHardcoreCap: true });
    expect(advice.tokenSources.some((s) => s.kind === "shop")).toBe(false);
    expect(advice.recommended).toMatchObject({ id: "none", slotsGranted: 0 });
    expect(advice.recommended).not.toHaveProperty("hoursEstimate");
    expect(advice.recommended.reason).toMatch(/Hardcore GP shop cap/i);
    expect(advice.tokenSources.find((s) => s.kind === "dungeonChest")?.note).toMatch(/idle-safe/i);
    for (const source of advice.tokenSources) {
      expect(source).not.toHaveProperty("hoursEstimate");
      expect(source).not.toHaveProperty("hoursPerSlot");
    }
  });

  it("ranks unclaimed Bank_Slot_Token items already in the bank first (0h) and warns about VeryHard0", () => {
    const parsed = createSyntheticParsedSave({
      gameMode: "melvorD:Standard",
      activeNamespaces: ["melvorD", "melvorF"],
      gp: 50_000_000,
      bankItems: { "melvorF:Bank_Slot_Token": 5 },
    });
    const advice = computeBankSlotAdvice(parsed, { activeGpPerHour: 2_000_000 });

    expect(advice.recommended.id).toBe("melvorF:Bank_Slot_Token:in-bank");
    expect(advice.recommended.hoursEstimate).toBe(0);
    expect(advice.recommended.reason).toMatch(/VeryHard0/i);
    // VeryHard0 itself is also claimable now because 5 tokens are in bank!
    const vh0 = advice.tokenSources.find((s) => s.taskId === "melvorF:VeryHard0");
    expect(vh0?.claimableNow).toBe(true);
  });

  it("computes single-slot GP time (0h when affordable) instead of whole-cape GP deficit", () => {
    const parsed = createSyntheticParsedSave({
      gameMode: "melvorD:Standard",
      activeNamespaces: ["melvorD", "melvorF"],
      gp: 10_000_000,
      shopPurchased: { "melvorD:Extra_Bank_Slot": 100 },
    });
    const advice = computeBankSlotAdvice(parsed, {
      nextShopSlotCostGp: 5_000_000,
      activeGpPerHour: 2_000_000,
    });

    expect(advice.nextShopSlot.available).toBe(true);
    expect(advice.nextShopSlot.hoursEstimate).toBe(0);
    expect(advice.recommended.id).toBe("melvorD:Extra_Bank_Slot");
    expect(advice.recommended.hoursEstimate).toBe(0);
  });

  it("prices only the next GP deficit, even when unpriced alternatives grant more slots", () => {
    const parsed = createSyntheticParsedSave({
      gp: 1_000_000,
      activeNamespaces: ["melvorD", "melvorF", "melvorItA", "melvorTotH", "melvorAoD"],
      abyssalPieces: 4_999_999,
    });
    const advice = computeBankSlotAdvice(parsed, {
      nextShopSlotCostGp: 5_000_000,
      activeGpPerHour: 2_000_000,
    });
    expect(advice.nextShopSlot.hoursEstimate).toBe(2);
    expect(advice.recommended).toMatchObject({ id: "melvorD:Extra_Bank_Slot", hoursEstimate: 2 });
    expect(advice.tokenSources[0]).toMatchObject({ kind: "shop", hoursEstimate: 2, hoursPerSlot: 2 });
    expect(advice.nextAbyssalShopSlot).toEqual({ available: true, atHardcoreCap: false, costAp: 5_000_000 });
    expect(advice.tokenSources.find((s) => s.kind === "abyssalShop")?.note).toMatch(/AP earning rate/);
    for (const source of advice.tokenSources.slice(1)) {
      expect(source).not.toHaveProperty("hoursEstimate");
      expect(source).not.toHaveProperty("hoursPerSlot");
    }
  });

  it.each([undefined, 0, -1, Number.NaN, Number.POSITIVE_INFINITY])(
    "does not price a GP deficit at an unavailable active rate (%s)",
    (activeGpPerHour) => {
      const parsed = createSyntheticParsedSave({ gp: 0 });
      const advice = computeBankSlotAdvice(parsed, {
        nextShopSlotCostGp: 5_000_000,
        ...(activeGpPerHour === undefined ? {} : { activeGpPerHour }),
      });
      expect(advice.nextShopSlot).toEqual({ available: true, atHardcoreCap: false, costGp: 5_000_000 });
      expect(advice.recommended).toMatchObject({ id: "none", slotsGranted: 0 });
      expect(advice.recommended.reason).toMatch(/active GP rate/);
      expect(advice.recommended).not.toHaveProperty("hoursEstimate");
      expect(advice.tokenSources.find((s) => s.kind === "shop")?.note).toMatch(/active GP rate/);
    }
  );

  it("does not use a legacy passive GP rate to price the shop deficit", () => {
    const parsed = createSyntheticParsedSave({ gp: 1_000_000 });
    const options = { nextShopSlotCostGp: 5_000_000, activeGpPerHour: 2_000_000, passiveGpPerHour: 8_000_000 };
    const advice = computeBankSlotAdvice(parsed, options);
    expect(advice.nextShopSlot.hoursEstimate).toBe(2);
    const passiveOnly = { nextShopSlotCostGp: 5_000_000, passiveGpPerHour: 8_000_000 };
    expect(computeBankSlotAdvice(parsed, passiveOnly).recommended.id).toBe("none");
  });

  it("keeps incomplete pillar and Rosaniya requirements without inventing acquisition times", () => {
    const parsed = createSyntheticParsedSave({
      gameMode: "melvorF:Hardcore",
      activeNamespaces: ["melvorD", "melvorF", "melvorTotH"],
      gp: 50_000_000,
      shopPurchased: { "melvorD:Extra_Bank_Slot": 88 },
      bankItems: { "melvorD:Gold_Bar": 4_999, "melvorD:Silver_Bar": 5_000 },
      skills: {
        "melvorD:Agility": {
          xp: 14_000_000,
          skillSpecific: { courses: { "melvorD:Melvor": {
            builtObstacles: Object.fromEntries(Array.from({ length: 9 }, (_, i) => [i, `obstacle-${i}`])),
            builtPillars: {},
          } } },
        },
      },
    });
    const advice = computeBankSlotAdvice(parsed);
    const pillar = advice.tokenSources.find((s) => s.id === "melvorF:PillarofGenerosity");
    expect(pillar).toMatchObject({ claimableNow: false });
    expect(pillar?.note).toMatch(/10 obstacle slots/);
    expect(pillar).not.toHaveProperty("hoursEstimate");
    const rosaniya = advice.tokenSources.find((s) => s.kind === "astrology");
    expect(rosaniya).toMatchObject({ claimableNow: false });
    expect(rosaniya).not.toHaveProperty("hoursEstimate");
    expect(advice.recommended.id).toBe("none");
  });

  it("distinguishes an immediately affordable Abyssal slot from a capped purchase", () => {
    const save = (apPurchases: number) => createSyntheticParsedSave({
      gameMode: "melvorF:Hardcore",
      activeNamespaces: ["melvorD", "melvorF", "melvorItA"],
      abyssalPieces: 5_000_000,
      shopPurchased: { "melvorD:Extra_Bank_Slot": 88, "melvorItA:Extra_Bank_Slot": apPurchases },
    });
    const ready = computeBankSlotAdvice(save(87));
    expect(ready.nextAbyssalShopSlot?.hoursEstimate).toBe(0);
    expect(ready.recommended).toMatchObject({ id: "melvorItA:Extra_Bank_Slot", hoursEstimate: 0 });
    const capped = computeBankSlotAdvice(save(88));
    expect(capped.nextAbyssalShopSlot).toEqual({ available: false, atHardcoreCap: true });
    expect(capped.recommended.id).toBe("none");
    expect(capped.recommended.reason).toMatch(/AP shop cap/);
  });

  it("credits recorded kills without assuming the remaining kills can be safely farmed", () => {
    const parsed = createSyntheticParsedSave({
      monsterStats: {
        "melvorF:Ahrenia": { KilledByPlayer: 5 },
        "melvorF:MalcsTheLeaderOfDragons": { KilledByPlayer: 499 },
      },
    });
    const advice = computeBankSlotAdvice(parsed);
    expect(advice.recommended).toMatchObject({
      id: "melvorF:Bank_Slot_Token:melvorF:Elite17", slotsGranted: 3, hoursEstimate: 0,
    });
    const partial = advice.tokenSources.find((s) => s.taskId === "melvorF:Elite20");
    expect(partial).toMatchObject({ progressLabel: "499 / 500 kills", claimableNow: false });
    expect(partial?.note).toMatch(/idle-safe/);
    expect(partial).not.toHaveProperty("hoursEstimate");
  });

  it("does NOT recommend already-claimed Museum milestones or already-completed Township tasks", () => {
    const donated = Array.from({ length: 42 }, (_, i) => `melvorAoD:Artefact_${i}`);
    const parsed = createSyntheticParsedSave({
      gameMode: "melvorF:Hardcore",
      activeNamespaces: ["melvorD", "melvorF", "melvorAoD"],
      shopPurchased: { "melvorD:Extra_Bank_Slot": 88 },
      skills: {
        "melvorAoD:Archaeology": {
          skillSpecific: {
            museum: {
              donated,
              items: {
                "melvorAoD:10": true,
                "melvorAoD:20": true,
                "melvorAoD:30": true,
                "melvorAoD:40": true,
                "melvorAoD:50": false,
              },
            },
          },
        },
        "melvorD:Township": {
          skillSpecific: { tasksCompleted: ["melvorAoD:AoD11", "melvorAoD:AoD17"] },
        },
      },
    });
    const advice = computeBankSlotAdvice(parsed);

    expect(advice.tokenSources.some((s) => s.id === "melvorF:Bank_Slot_Token:museum-40")).toBe(false);
    expect(advice.tokenSources.some((s) => s.taskId === "melvorAoD:AoD17")).toBe(false);
    expect(advice.completedSources.some((s) => s.id === "melvorF:Bank_Slot_Token:museum-40")).toBe(true);
    expect(advice.completedSources.some((s) => s.taskId === "melvorAoD:AoD17")).toBe(true);
    const next = advice.tokenSources.find((s) => s.id === "melvorF:Bank_Slot_Token:museum-50");
    expect(next?.progressLabel).toBe("42 / 50 donations");
    expect(next).not.toHaveProperty("hoursEstimate");
    expect(advice.recommended.id).toBe("none");
    for (const source of advice.completedSources) {
      expect(source).not.toHaveProperty("hoursEstimate");
      expect(source).not.toHaveProperty("hoursPerSlot");
    }
  });

  it("flags unclaimed earned Museum milestones and turn-in-ready Township tasks as claimableNow", () => {
    const donated = Array.from({ length: 12 }, (_, i) => `melvorAoD:Artefact_${i}`);
    const pois: Record<string, { discovered: boolean }> = {};
    for (let i = 0; i < 22; i += 1) pois[`poi_${i}`] = { discovered: true };
    const parsed = createSyntheticParsedSave({
      gameMode: "melvorF:Hardcore",
      activeNamespaces: ["melvorD", "melvorF", "melvorAoD"],
      shopPurchased: { "melvorD:Extra_Bank_Slot": 88 },
      skills: {
        "melvorAoD:Archaeology": {
          skillSpecific: { museum: { donated, items: { "melvorAoD:10": false } } },
        },
        "melvorAoD:Cartography": {
          skillSpecific: { worldMaps: { "melvorAoD:Melvor": { pois, hexes: {}, bonuses: {} } } },
        },
      },
    });
    const advice = computeBankSlotAdvice(parsed);
    const museum10 = advice.tokenSources.find((s) => s.id === "melvorF:Bank_Slot_Token:museum-10");
    const aod11 = advice.tokenSources.find((s) => s.taskId === "melvorAoD:AoD11");
    expect(museum10?.claimableNow).toBe(true);
    expect(aod11).toMatchObject({ claimableNow: true, hoursEstimate: 0, hoursPerSlot: 0 });
    // AoD11 grants +3 slots vs Museum 10's +1 slot, so both are 0h and AoD11 wins tie-break!
    expect(advice.recommended.id).toContain("AoD11");
  });

  it("gates AoD, TotH, and ItA sources on activeNamespaces", () => {
    const baseOnly = createSyntheticParsedSave({
      activeNamespaces: ["melvorD", "melvorF"],
    });
    const advice = computeBankSlotAdvice(baseOnly);
    expect(advice.tokenSources.some((s) => s.kind === "museumMilestone")).toBe(false);
    expect(advice.tokenSources.some((s) => s.kind === "cartographyMastery")).toBe(false);
    expect(advice.tokenSources.some((s) => s.kind === "astrology")).toBe(false);
    expect(advice.tokenSources.some((s) => s.kind === "abyssalShop")).toBe(false);
    expect(advice.tokenSources.some((s) => s.id === "melvorF:PillarofGenerosity")).toBe(true);
  });

  it("includes non-token Agility Pillars, Astrology Rosaniya, Cartography Mastery, and ItA AP shop slots", () => {
    const hexes: Record<string, Record<string, number>> = { "0": {} };
    for (let i = 0; i < 105; i += 1) hexes["0"]![String(i)] = 864;
    const parsed = createSyntheticParsedSave({
      gameMode: "melvorF:Hardcore",
      activeNamespaces: ["melvorD", "melvorF", "melvorTotH", "melvorAoD", "melvorItA"],
      gp: 60_000_000,
      abyssalPieces: 10_000_000,
      shopPurchased: { "melvorD:Extra_Bank_Slot": 88, "melvorItA:Extra_Bank_Slot": 2 },
      bankItems: {
        "melvorD:Gold_Bar": 6000,
        "melvorD:Silver_Bar": 6000,
        "melvorF:Golden_Stardust": 200,
      },
      skills: {
        "melvorD:Agility": {
          xp: 14_000_000, // Lv 99+
          skillSpecific: { courses: { "melvorD:Melvor": {
            builtObstacles: Object.fromEntries(Array.from({ length: 10 }, (_, i) => [i, `obstacle-${i}`])),
            builtPillars: {},
          } } },
        },
        "melvorD:Astrology": {
          xp: 45_000_000, // Lv 110+
          mastery: { actionMastery: { "melvorTotH:Rosaniya": 500_000 } }, // Mastery Lv 60+
          skillSpecific: {
            actions: [{ recipe: "melvorTotH:Rosaniya", uniqueModsBought: [0, 1, 0] }],
          },
        },
        "melvorAoD:Cartography": {
          skillSpecific: {
            worldMaps: {
              "melvorAoD:Melvor": {
                hexes,
                pois: {},
                bonuses: { "melvorAoD:100": false },
              },
            },
          },
        },
      },
    });
    const advice = computeBankSlotAdvice(parsed);

    // Capacity estimate includes +10 from Rosaniya rank 1 and +2 from ItA AP shop!
    expect(advice.current.abyssalShopSlotsPurchased).toBe(2);
    expect(advice.current.modifierBankSlots).toBe(10);
    expect(advice.current.estimatedMaxSlots).toBe(20 + 88 + 2 + 10);

    const pillar = advice.tokenSources.find((s) => s.id === "melvorF:PillarofGenerosity");
    const rosaniya = advice.tokenSources.find((s) => s.id === "melvorTotH:Rosaniya:bankSpace");
    const carto100 = advice.tokenSources.find((s) => s.id === "melvorF:Bank_Slot_Token:cartography-100");
    const abyssalShop = advice.tokenSources.find((s) => s.id === "melvorItA:Extra_Bank_Slot");

    expect(pillar?.claimableNow).toBe(true);
    expect(rosaniya?.claimableNow).toBe(true);
    expect(carto100?.claimableNow).toBe(true);
    expect(abyssalShop?.claimableNow).toBe(true);
    expect(advice.nextAbyssalShopSlot?.available).toBe(true);
    for (const source of [pillar, rosaniya, carto100, abyssalShop]) {
      expect(source).toMatchObject({ hoursEstimate: 0, hoursPerSlot: 0 });
    }
  });

  it("does not credit a built pillar through an empty obstacle slot", () => {
    const obstacles = Object.fromEntries(Array.from({ length: 10 }, (_, i) => [i, `obstacle-${i}`]));
    const capture = (gap: boolean) => {
      const builtObstacles = { ...obstacles };
      if (gap) delete builtObstacles[4];
      return computeBankSlotAdvice(createSyntheticParsedSave({ skills: {
        "melvorD:Agility": { skillSpecific: { courses: { "melvorD:Melvor": {
          builtObstacles, builtPillars: { 0: "melvorF:PillarofGenerosity" },
        } } } },
      } }));
    };
    const intact = capture(false);
    const gap = capture(true);
    expect(intact.current.modifierBankSlots - gap.current.modifierBankSlots).toBe(10);
    expect(gap.completedSources.find((source) => source.id === "melvorF:PillarofGenerosity")?.progressLabel)
      .toContain("inactive");
  });

  it("accounts for surveyed-but-undiscovered Cartography POIs without marking them claimableNow", () => {
    const pois: Record<string, { discovered: boolean; surveyOrder?: number }> = {};
    for (let i = 0; i < 10; i += 1) pois[`disc_${i}`] = { discovered: true, surveyOrder: i };
    // Fully surveyed lower-tier POI (surveyOrder set, not 864 XP) -> counts as surveyed ready.
    pois["ready_low"] = { discovered: false, surveyOrder: 42 };
    // Mastered POI with cleared surveyOrder (65535) -> counts as surveyed ready via catalog hex XP.
    pois["ready_mastered"] = { discovered: false, surveyOrder: 65535 };
    // Partially surveyed 108-619 XP POI with cleared surveyOrder -> excluded from surveyed ready.
    pois["partial_only"] = { discovered: false, surveyOrder: 65535 };

    const parsed = createSyntheticParsedSave({
      gameMode: "melvorF:Hardcore",
      activeNamespaces: ["melvorD", "melvorF", "melvorAoD"],
      shopPurchased: { "melvorD:Extra_Bank_Slot": 88 },
      skills: {
        "melvorAoD:Cartography": {
          skillSpecific: {
            worldMaps: {
              "melvorAoD:Melvor": {
                pois,
                hexes: {
                  "1": { "1": 24 },
                  "2": { "2": 864 },
                  "3": { "3": 122 },
                },
                bonuses: {},
              },
            },
          },
        },
      },
    });

    const advice = computeBankSlotAdvice(parsed, {
      cartographyPois: {
        ready_low: { mapId: "melvorAoD:Melvor", q: 1, r: 1 },
        ready_mastered: { mapId: "melvorAoD:Melvor", q: 2, r: 2 },
        partial_only: { mapId: "melvorAoD:Melvor", q: 3, r: 3 },
      },
    });
    const aod11 = advice.tokenSources.find((s) => s.taskId === "melvorAoD:AoD11")!;
    expect(aod11.claimableNow).toBe(false);
    expect(aod11.progressLabel).toBe("10 / 20 discovered · 2 surveyed ready");
    expect(aod11).not.toHaveProperty("hoursEstimate");
    expect(aod11.note).toMatch(/hidden POIs/i);

    // Without catalog coordinates, surveyOrder still detects ready_low (not ready_mastered).
    const fallbackAdvice = computeBankSlotAdvice(parsed);
    const fallbackAod11 = fallbackAdvice.tokenSources.find((s) => s.taskId === "melvorAoD:AoD11")!;
    expect(fallbackAod11.progressLabel).toBe("10 / 20 discovered · 1 surveyed ready");
    expect(fallbackAod11).not.toHaveProperty("hoursEstimate");

    // Even when discovered + surveyedReady >= target, task must stay claimableNow: false.
    const almostPois: Record<string, { discovered: boolean; surveyOrder?: number }> = {};
    for (let i = 0; i < 15; i += 1) almostPois[`d_${i}`] = { discovered: true, surveyOrder: i };
    for (let i = 0; i < 10; i += 1) almostPois[`r_${i}`] = { discovered: false, surveyOrder: 100 + i };
    const almostParsed = createSyntheticParsedSave({
      gameMode: "melvorF:Hardcore",
      activeNamespaces: ["melvorD", "melvorF", "melvorAoD"],
      shopPurchased: { "melvorD:Extra_Bank_Slot": 88 },
      skills: {
        "melvorAoD:Cartography": {
          skillSpecific: {
            worldMaps: { "melvorAoD:Melvor": { pois: almostPois, hexes: {}, bonuses: {} } },
          },
        },
      },
    });
    const almostAod11 = computeBankSlotAdvice(almostParsed).tokenSources.find(
      (s) => s.taskId === "melvorAoD:AoD11"
    )!;
    expect(almostAod11.claimableNow).toBe(false);
    expect(almostAod11).not.toHaveProperty("hoursEstimate");
  });
});
