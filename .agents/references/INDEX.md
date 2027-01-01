# Melvor Idle v1.3.1 Reference Index

Use this index to locate static Melvor Idle v1.3.1 game mechanics and data before querying the wiki.

## Lookup Map

| Mechanic / Game Data | File | Covers |
| --- | --- | --- |
| Bank capacity, Hardcore shop cap, Bank Slot Tokens, XP/Mastery curves, bank cleanup | [bank-and-progression.md](./bank-and-progression.md) | Base slots (12 demo / 20 full), Hardcore 88-slot shop cap, token sources, RuneScape XP formula, cleanup heuristics |
| Woodcutting crossing cuts | [woodcutting-observations.md](./woodcutting-observations.md) | Nine single-tree doubling tiers, 10% and 25% pool order, realm counts and simultaneous levels |
| Smithing crossing actions | [smithing-crossings.md](./smithing-crossings.md) | Preservation, doubling, all four pool checkpoints and skill 99 across Base Game recipes |
| Smithing coal and additional bars | [smithing-coal.md](./smithing-coal.md) | Ordinary and Superior capes, Devil + Salamander, last charges, actual costs and undoubled output |
| Fletching and shaft ingredients | [fletching-crossings.md](./fletching-crossings.md) | Nine logs, paid alternatives, item mastery, category changes, interval and skill 99 |
| Agility with Crow and Monkey | [agility-familiars.md](./agility-familiars.md) | Standard and Hardcore obstacle events with empty, full and last-charge controls |
| Archaeology Museum, equipment tiers, shop staples, openable containers, Farming/Herblore links | [items-and-skills.md](./items-and-skills.md) | Generic vs. unique artefacts, Museum milestones (`10`–`271`), gear level tiers, shop-buyable Cooking items, chests/nests |
| Summoning familiars, shards, non-shard scaling, XP formula, synergies | [summoning.md](./summoning.md) | Unlock levels (`Ent`–`Devil`), 200 GP shard colors, `Bear` herb costs, usage XP formula, skilling synergies |
| Town Hall requirements, cost, tax value, GP modifier scope, Gem Gloves charges | [township-economy.md](./township-economy.md) | Township `80` / `40,000` population, max `8`, `+10%` tax each (`1.5` GP per citizen per hour), global GP modifiers excluded |
| Which bonuses scale which GP sources | [gp-modifiers.md](./gp-modifiers.md) | Global GP vs. item sales, Thieving GP% and flat GP, item doubling vs. pickpocketed GP |
| Bleed attacks, gear and monster bleeds | [bleed.md](./bleed.md) | Damage groups, tick rounding, exclusivity, ignored effects, conditional gear, and probability estimates |
| Controlled bleed observations | [bleed-observations.md](./bleed-observations.md) | Reproduction with a synthetic save, damage and resistance order, Shell gear and conflicting tooltips |
| Burn and poison damage | [burn-and-poison.md](./burn-and-poison.md) | Damage and caps, player and monster sources, resistance, model assumptions |
| Controlled Burn and Poison observations | [burn-and-poison-observations.md](./burn-and-poison-observations.md) | Dragon's trigger, tick rounding, cap order, and reapplication |
| Stuns, slows, combos and monster self-buffs | [combat-status-effects.md](./combat-status-effects.md) | Stun/Sleep/Freeze rules, slows, combo stacks, debuffs on you, gear effects |
| Conditional base-game combat gear | [conditional-gear.md](./conditional-gear.md) | HP, attack-style and damage-type conditions and how the estimator treats them |
| GP from monster kills and dungeon clears | [combat-gp.md](./combat-gp.md) | Which fights pay GP, dungeon final-monster drops, combat GP and per-hit payouts, Slayer Coin payouts |
| Township Tasks, item reserves, `Bank_Slot_Token` tasks, Casual Tasks | [township-tasks.md](./township-tasks.md) | Full-stack turn-in rule, `Bank_Slot_Token` tasks (`Elite`/`AoD`), item-demand reserve table, verified Casual Tasks |
| Farming plot unlocks, plot states, AoD `Giant_Clay_Pot` costs | [farming.md](./farming.md) | Plot `state` enum (`0`–`4`), `AllotmentPlot16`–`19` & `HerbPlot13`–`16` unlock costs (`1,340` pots total), shop unlocks |
| Farming growth and harvest crossings | [farming-crossings.md](./farming-crossings.md) | All 24 Base Game crops, yield rounding, timer and survival checks, sequential mastery and pool awards |
| Fishing area requirements, Secret Area bottle, special drop weights | [fishing-areas.md](./fishing-areas.md) | Area table (`Barbarian_Gloves`, `Message_In_A_Bottle`, Cartography POI), `secretAreaUnlocked`, special/junk IDs |
| Fishing mastery and pool thresholds | [fishing-thresholds.md](./fishing-thresholds.md) | Raw Salmon controlled rolls, XP and rewards, threshold crossings, fixtures and limits |
| Raw Cave Fish timing and discovery | [cave-fish-observations.md](./cave-fish-observations.md) | Native timer and interval endpoints, junk versus special awards, mastery and pool crossings, first item discovery |
| Cave Fish modifiers and bank acceptance | [cave-fish-discovery-controls.md](./cave-fish-discovery-controls.md) | Ameria and Sailor's Top shifts, Net side catches below level 75, contested bank slots and conditional discovery time |
| Cooking success and glove thresholds | [cooking-thresholds.md](./cooking-thresholds.md) | Shrimp controls, ordinary and Pig + Mole caps, last glove charge, food and coal payouts |
| Completion Log & Base Game `Cape_of_Completion` rules | [completion-mechanics.md](./completion-mechanics.md) | `totalProgressBaseGame` (`melvorD` + `melvorF`), category counts (`24` skills, `54,945` mastery, `1,281` items, `161` monsters, `56` pets), `ignoreCompletion`, UI hooks |
| Skill XP, Mastery XP, preservation, doubling & Pet formulas | [skill-and-mastery-formulas.md](./skill-and-mastery-formulas.md) | `modifyInterval` (`50 ms` tick, `250 ms` min), `getBaseMasteryXPToAddForAction`, pool 25%/50% split, `rollForSkillPet`, `Ty`/`Saki`/dungeon/stronghold pets |
| Non-combat Base Game skill mechanics & bottlenecks | [non-combat-skills-completion.md](./non-combat-skills-completion.md) | Woodcutting multi-tree, Mining rock HP/respawn, Fishing junk/special, Thieving stealth/stun, Firemaking global mastery, Cooking/Herblore/Summoning/Farming/Agility/Astrology/Township |
| Melvor Thieving target stats, areas, failure damage and loot | [thieving-targets.md](./thieving-targets.md) | All 23 Base Game NPCs: level, Area, Max Hit, Perception; Auto Eat threshold, unique/area/item-doubling formulas |
| Fisherman first discovery | [fisherman-discovery.md](./fisherman-discovery.md) | Standard and Hardcore native loot order, bank rejection, same-tick stun recovery, whole-food consumption and refill |
| Mining Gloves and Gem Gloves charges, costs and effects | [mining-gloves.md](./mining-gloves.md) | `75,000 GP / 500` Mining Gloves (`150 GP/charge`), `500,000 GP / 2,000` Gem Gloves (`250 GP/charge`), gem table weights |
| Combat TTK, idle-safety, Dungeons/Strongholds & rare items | [combat-and-drops-mechanics.md](./combat-and-drops-mechanics.md) | `computeHitchance`, Auto-Eat DR thresholds, Slayer XP/coins, `Impending_Darkness` rewards, Superior Stronghold pets, `Signet_Ring` / `Rhaelyx` / `Clue_Chasers_Insignia`, chest math |
| Controlled maximum HP and Auto Eat observations | [hp-observations.md](./hp-observations.md) | Synthetic Standard saves, HP modifiers and floor, Auto Eat III thresholds and food trials |
| Controlled combat XP awards | [combat-xp-observations.md](./combat-xp-observations.md) | Timed Stab, Slash and Block, equality, overkill, simultaneous lethal turns, regeneration and respawn |
| Controlled expansion unlock and equipment observations | [expansion-observations.md](./expansion-observations.md) | Thirteen synthetic Standard controls for Ancient Market, Fishing capes, Shipwreck Cove, Barrier, and owned effects; acquisition remains untimed |
| Expansion consumables and depletion triggers | [expansion-consumables.md](./expansion-consumables.md) | Full v1.3.1 `Candelabra_Lit` modifiers, 21 `consumesOn` triggers, `Cathedral` 3:1 upgrade sourcing, 80% preservation clamp, and zero-mod runtime gaps |
| Controlled dungeon first clears and per-wave safety | [dungeon-controls.md](./dungeon-controls.md) | Ten paired Standard and Hardcore saves, wave damage and supplies, separate-hit Auto Eat, Sleep timing, and evidence gaps |
| Base Game speedup unlocks & synergy catalog | [completion-speedups-and-unlocks.md](./completion-speedups-and-unlocks.md) | Global XP/mastery unlocks, God Dungeon upgrades, 95% pool checkpoints, Astrology constellations, Agility pillars, Skillcapes, Potions |
| Base Game Astrology constellations, Stardust slots, modifier scopes | [astrology-constellations.md](./astrology-constellations.md) | All 11 constellations and 66 slots (modifier IDs, scopes, unlock Mastery levels, rank counts), plus `currencyGain` / Mining / hidden-level modeling notes |
| Potion consumption / `consumesOn` rules for skilling upkeep | [potion-consumption.md](./potion-consumption.md) | Pinned v1.3.1 `PotionItem.consumesOn` per skilling potion family, charge preservation/flat charges, conditional BonfireLit event |

## Player Strategies (Separate from Mechanics)

| Lookup | File | Covers |
| --- | --- | --- |
| Player guides across game modes and expansions | [Strategy snapshot](./strategies/INDEX.md) | Fixed wiki guide revisions; routes, gear choices, and assumptions to check, not v1.3.1 mechanics evidence |
| Strategy comparisons | [Simulation audit](./strategy-audit.md) | Timed web results, separate component comparisons, and unresolved decisions. Not mechanics evidence. |
| Web performance, worker pool, and Wasm ceiling | [Web performance benchmark](./web-performance-benchmark.md) | Production bundle sizes, Chromium trace, `profile:advice` breakdown, 1–4 worker scaling, and Wasm feasibility decision (not mechanics evidence) |

## Granularity & Normalization Rules

- Keep each reference file focused on a single mechanic, skill, or data domain so it stays small and cheap to read.
- Whenever a file grows large or accumulates multiple distinct subsystems, split and normalize it into narrower topic files (for example, `archaeology-museum.md`, `equipment-tiers.md`, or `township-tasks.md`).
- Update the **Lookup Map** table above in the same change whenever a reference file is added, split, or renamed.
