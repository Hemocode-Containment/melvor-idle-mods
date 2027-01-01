import { describe, expect, it } from "vitest";
import { computeBankSlotAdvice } from "./bank-slot.ts";
import { createSyntheticParsedSave } from "../save/test-fixtures.ts";

describe("computeBankSlotAdvice", () => {
  it("Hardcore at 88/88 GP shop slots: GP shop unavailable and non-shop path recommended", () => {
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
    expect(advice.nextShopSlot.available).toBe(false);
    expect(advice.tokenSources.some((s) => s.kind === "shop")).toBe(false);
    expect(advice.recommended.reason).toMatch(/Hardcore GP shop cap/i);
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
    // Next unclaimed museum milestone is 50 (8 donations away)
    expect(advice.recommended.id).toBe("melvorF:Bank_Slot_Token:museum-50");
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
    expect(aod11?.claimableNow).toBe(true);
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
    // 10 remaining: 2 ready to travel (0.01h each) + 8 unsurveyed (0.18h each) = 1.46h.
    expect(aod11.hoursEstimate).toBeCloseTo(2 * 0.01 + 8 * 0.18, 6);
    expect(aod11.note).toMatch(/hidden POIs/i);

    // Without catalog coordinates, surveyOrder still detects ready_low (not ready_mastered).
    const fallbackAdvice = computeBankSlotAdvice(parsed);
    const fallbackAod11 = fallbackAdvice.tokenSources.find((s) => s.taskId === "melvorAoD:AoD11")!;
    expect(fallbackAod11.progressLabel).toBe("10 / 20 discovered · 1 surveyed ready");
    expect(fallbackAod11.hoursEstimate).toBeCloseTo(1 * 0.01 + 9 * 0.18, 6);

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
    expect(almostAod11.hoursEstimate).toBeCloseTo(5 * 0.01, 6);
  });
});
