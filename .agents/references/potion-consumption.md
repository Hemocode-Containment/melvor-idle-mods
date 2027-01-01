# Potion Consumption Rules (Melvor Idle v1.3.1 Base Game)

Read this file when modeling recurring potion charges/items for active skilling methods.

## Potion Charge Rules

- A save has at most one active potion per skill/action (`activePotions` keyed by skill ID, e.g. `melvorD:Fishing`).
- Each `PotionItem` has base `charges` (varies by tier); `flatPotionCharges` adds to each potion's charges, and `potionPreservationPct` (cap `80%`) reduces expected charge consumption.
- `PotionItem.consumesOn` lists event matchers; one matching event consumes one charge (unless preserved). Recurring potion item input per event = `(1 - preservation) / (tier.charges + flatPotionCharges)`.
- A depleted potion provides no modifiers. [Auto re-use](https://wiki.melvoridle.com/w/Potions#Using_Potions) is a per-skill option that consumes a replacement when the potion runs out. Bank stock alone does not imply continued use. The wiki's “per action” summary means a matching event below, not every action in the skill.
- **Exhaustion control:** start one charge from empty with preservation off. Compare auto re-use off/on with zero or one spare. Record the last matching event's bonus, charges, bank count, and the next event's bonus. Include an intervening nonmatching action, such as a non-Silver bar with Seeing Gold. The event table alone does not specify the order of reward, consumption, and refill.

## Skilling `consumesOn` (pinned v1.3.1 `melvorFull.json` PotionItem data)

| Skill / Potion family | `consumesOn` |
| --- | --- |
| Woodcutting — Bird Nest Potion | `WoodcuttingAction` with `realms: ["melvorD:Melvor"]` |
| Fishing — Fisherman's Potion | `FishingAction` |
| Firemaking — Controlled Heat Potion | `BonfireLit` with `realms: ["melvorD:Melvor"]` (bonfire light/relight event, not per burn action) |
| Cooking — Generous Cook Potion | `CookingAction` |
| Mining — Perfect Swing Potion | `MiningAction` with `categories: ["melvorD:Essence", "melvorD:Ore"]` |
| Smithing — Seeing Gold Potion | `SmithingAction` with `actionIDs: ["melvorD:Silver_Bar"]` |
| Thieving — Gentle Hands Potion | `ThievingAction` |
| Farming — Farming Potion | `FarmingHarvestAction` |
| Fletching — Fletching Potion | `FletchingAction` |
| Crafting — Crafting Potion | `CraftingAction` |
| Runecrafting — Elemental Potion | `RunecraftingAction` with `categoryIDs: ["melvorF:StandardRunes", "melvorF:CombinationRunes"]` |
| Herblore — Herblore Potion | `HerbloreAction` |
| Agility — Performance Enhancing Potion | `AgilityAction` |
| Summoning — Necromancer Potion | `SummoningAction` |
| Astrology — Secret Stardust Potion | `AstrologyAction` |

Non-skilling potions use combat/other events (`PlayerAttack`, `EnemyAttack`, `PlayerHitpointRegeneration`, `PrayerPointConsumption`, `MonsterDrop` with `herbSeed`, `FoodEaten`).

`ThievingAction` fires per pickpocket attempt (including failures), so expected charges per successful pickpocket batch are `attempts = 1 / successRate`. `FarmingHarvestAction` fires per harvested plot, and `AgilityAction` fires per completed obstacle.

Snapshot `potionCatalog` currently retains item IDs, tiers, modifiers, and charges but not `consumesOn`; the shared upkeep helper encodes this verified base-game table.
