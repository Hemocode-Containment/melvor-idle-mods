# Expansion Consumables and Static Capture Notes (v1.3.1)

These facts come from the full Character Select `cape-expansion-v1` registry capture and read-only live game prototype inspection (`melvoridle.com/index_game.php`, v1.3.1 `?12097`, PlayFab locked, zero save mutations). **Runtime slot #8 trials were not run in this session** because the signed-in account profile had `19` loaded mods (including a `consumeItemQuantities` mod hook); we never switched the manager's mod profile.

## `melvorAoD:Candelabra_Lit`

- **Modifiers (`item.modifiers`):** `+4%` `melvorD:nonCombatSkillXP`, `+4%` `melvorD:masteryXP` (`melvorD:Melvor`), `+3%` `melvorD:skillPreservationChance`, `-3%` `melvorD:skillInterval`.
- **Sell price:** `60 GP`.
- **Lighting upgrade (`bank.itemUpgrades`):** `1 × melvorAoD:Candelabra` + `3 × melvorAoD:Candles` → `1 × melvorAoD:Candelabra_Lit` (`0 GP`).
- **Sourcing (`melvorAoD:Cathedral`, Archaeology 105, medium artefacts, `totalWeight = 2,018`):** `melvorAoD:Candles` weight `1,500`, `melvorAoD:Candelabra` weight `500`. Expected bottleneck is `2,018 / 500 = 4.036` medium artefacts per `Candelabra_Lit` before excavation preservation.
- **Event triggers (`consumesOn`, 21 entries):** `WoodcuttingAction`, `FishingAction`, `FiremakingAction`, `CookingAction`, `MiningAction`, `SmithingAction`, `FarmingPlantAction`, `ThievingAction`, `FletchingAction`, `CraftingAction`, `RunecraftingAction`, `HerbloreAction`, `AgilityAction`, `SummoningAction`, `AstrologyAction`, `AltMagicAction`, `ArchaeologyAction`, `CartographySurvey`, `CartographyMapUpgrade`, `CartographyPaperMaking`, `HarvestingAction`.
- **Preservation clamp (`Player.prototype.getConsumablePreservationChance`):** `clampValue(this.modifiers.consumablePreservationChance, 0, 80)`.

## Still Pending Zero-Mod Slot #8 Verification

- Confirm runtime `consumeItemQuantities` depletion order, `consumablePreservationChance` rolling, and whether `Candelabra_Lit` consumes a charge on failed vs. successful actions across each trigger type.
- Until verified on a zero-mod test account, `modifiers.ts` excludes expansion consumables from permanent free modifiers and exposes them through `collectTrackedExpansionConsumables` and `estimateConsumableUpkeep` (`runtimeVerified: false`).
