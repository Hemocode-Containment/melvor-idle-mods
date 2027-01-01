import { describe, expect, it } from "vitest";
import {
  ANCIENT_RELIC_GAMEMODES,
  MAX_CONSUMABLE_PRESERVATION_PCT,
  SMITHING_MELVOR_RELIC_IDS,
  archaeologyArtefactXpForDigSite,
  archaeologyBaseXpForDigSite,
  estimateConsumableUpkeep,
  estimateDigSiteArtefactExpectation,
  evaluateBarrierEncounterModel,
  priceSuperiorSkillcapeDescriptor,
} from "./expansion-pricing.ts";

describe("expansion-pricing", () => {
  it("clamps consumable preservation to 0..80% and finds the Cathedral 3:1 bottleneck for Candelabra (Lit)", () => {
    const candelabra = {
      id: "melvorAoD:Candelabra_Lit",
      consumesOn: ["WoodcuttingAction", "FishingAction"],
      modifiers: [{ modifierId: "melvorD:nonCombatSkillXP", value: 4 }],
      upgradeRecipe: {
        fromItemId: "melvorAoD:Candelabra",
        toItemId: "melvorAoD:Candelabra_Lit",
        upgradedQuantity: 1,
        itemCosts: [
          { itemId: "melvorAoD:Candelabra", quantity: 1 },
          { itemId: "melvorAoD:Candles", quantity: 3 },
        ],
        currencyCosts: [],
      },
    };
    const cathedral = {
      id: "melvorAoD:Cathedral",
      level: 105,
      artefacts: {
        medium: {
          totalWeight: 2018,
          drops: [
            { itemId: "melvorAoD:Candles", weight: 1500 },
            { itemId: "melvorAoD:Candelabra", weight: 500 },
          ],
        },
      },
    };
    const capped = estimateConsumableUpkeep(candelabra, "WoodcuttingAction", 95, [cathedral]);
    expect(capped?.preservationPct).toBe(MAX_CONSUMABLE_PRESERVATION_PCT);
    expect(capped?.chargesPerAction).toBeCloseTo(0.2);
    expect(capped?.bottleneckSiteId).toBe("melvorAoD:Cathedral");
    expect(capped?.bottleneckSize).toBe("medium");
    expect(capped?.expectedArtefactsPerUnit).toBeCloseTo(2018 / 500, 10);
    expect(capped?.runtimeVerified).toBe(false);
    expect(estimateConsumableUpkeep(candelabra, "CombatAction", 0, [cathedral])).toBeUndefined();
  });

  it("computes exact dig-site XP and Ancient Scythe drop odds", () => {
    expect(archaeologyBaseXpForDigSite(6)).toBe(1);
    expect(archaeologyBaseXpForDigSite(105)).toBeCloseTo(12.6);
    expect(archaeologyArtefactXpForDigSite(105)).toBeCloseTo(630);
    const scythe = estimateDigSiteArtefactExpectation({
      id: "melvorAoD:AncientMarket",
      level: 6,
      artefacts: { small: { totalWeight: 2022, drops: [{ itemId: "melvorAoD:Ancient_Scythe", weight: 4 }] } },
      mapCreationCost: { items: [{ itemId: "melvorAoD:Paper", quantity: 100 }] },
    }, "small", "melvorAoD:Ancient_Scythe");
    expect(scythe?.probabilityPerSizeRoll).toBeCloseTo(4 / 2022, 12);
    expect(scythe?.expectedRollsPerDrop).toBeCloseTo(2022 / 4, 10);
    expect(scythe?.mapPaperCost).toBe(100);
  });

  it("matches Cursed Pirate Captain Barrier pool, regen, and Ghostly Parrot odds", () => {
    const model = evaluateBarrierEncounterModel({
      id: "melvorAoD:CursedPirateCaptain",
      barrierPercent: 50,
      levels: { Hitpoints: 710 },
      passives: [{ id: "melvorAoD:BarrierRegen" }, { id: "melvorAoD:Ghostly" }],
      specialAttacks: [{ id: "melvorAoD:CursedBlunderbuss", chance: 50 }],
      lootChance: 33,
      lootTable: [
        { itemId: "melvorAoD:Ghostly_Parrot", weight: 1 },
        { itemId: "melvorD:Treasure_Chest", weight: 100 },
        { itemId: "melvorD:Diamond", weight: 50 },
      ],
    });
    expect(model?.maxHp).toBe(7100);
    expect(model?.maxBarrier).toBe(3550);
    expect(model?.barrierRegenPerCycle).toBe(887);
    expect(model?.barrierRegenEveryTurns).toBe(7);
    expect(model?.hasGhostlyPassive).toBe(true);
    expect(model?.dropProbabilities["melvorAoD:Ghostly_Parrot"]).toBeCloseTo(33 / 15_100, 12);
    expect(model?.expectedKillsFor("melvorAoD:Ghostly_Parrot")).toBeCloseTo(15_100 / 33, 8);
    expect(model?.idleSafeVerified).toBe(false);
  });

  it("prices Superior Skillcape shop quotes and enforces Smithing relic scope", () => {
    const locked = priceSuperiorSkillcapeDescriptor({
      id: "melvorTotH:Superior_Fishing_Skillcape",
      currencies: [{ currencyId: "melvorD:GP", type: "Fixed", cost: 10_000_000 }],
      purchaseRequirements: [JSON.stringify({ type: "SkillLevel", skill: "melvorD:Fishing", level: 120 })],
    }, { hasTotH: true, currentGp: 5_000_000, skillXp: 94_442_738, skillId: "melvorD:Fishing", bankFreeSlots: 0 });
    expect(locked.eligibleNow).toBe(false);
    expect(locked.blockers).toHaveLength(3);

    expect(SMITHING_MELVOR_RELIC_IDS).toHaveLength(5);
    expect(ANCIENT_RELIC_GAMEMODES.has("melvorAoD:AncientRelics")).toBe(true);
    expect(ANCIENT_RELIC_GAMEMODES.has("melvorD:Standard")).toBe(false);
  });
});
