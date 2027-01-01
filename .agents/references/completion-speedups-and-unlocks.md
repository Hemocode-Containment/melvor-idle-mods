# Base Game Speedup Unlocks & Synergy Catalog (Melvor Idle v1.3.1)

Read this file when ranking long-term time-saving candidate unlocks (`Net Time Saved` and `ROI`) for Base Game completion (`melvorBaseGame`).

Expansion entitlement alone does not establish an owned reward or a profitable detour. See [controlled expansion observations](./expansion-observations.md) for Fishing capes, the Ancient Scythe, and the Ghostly Parrot. Their acquisition routes were not timed; price all prerequisites, equipment tradeoffs, and upkeep before claiming net time saved.

## Global Speedup Unlocks (Affect Many/All Skills or Combat)

- **Firemaking Mastery & Skillcape**:
  - `Firemaking_Skillcape`: `+5%` global `skillXP` (plus `+100%` random Coal Ore and Ash).
  - `Firemaking` Mastery Pool `10%` (`+5%` **Firemaking-only** `masteryXP`), `25%` (`-10%` Firemaking `skillInterval`), `50%` (`+25%` GP from logs), and `95%` (`+5%` **global** `masteryXP`).
  - Individual Base Game Firemaking log 99 Masteries (`9` logs × `+0.25%` = `+2.25%` global `masteryXP`).
- **Global Skilling Gear & Rings**:
  - `Ancient_Ring_Of_Skills` (Fishing special drop): `+8%` `nonCombatSkillXP`.
  - `Ancient_Ring_Of_Mastery` (Fishing special drop): `+7%` `masteryXP`.
  - `Crown_of_Rhaelyx` (`Circlet_of_Rhaelyx` + `Jewel_of_Rhaelyx`, both `TotalMasteryScaling` rare drops): `+10%` `skillPreservationChance` (`+15%` when charged with `Charge_Stone_of_Rhaelyx` crafted from `Mysterious_Stone`, or up to `+25%` effective total when paired with Rhaelyx's `bypassGlobalPreservationChance` effect; wait-verify in combat/artisan stats).
  - `Clue_Chasers_Insignia`: `+10%` `offItemChance` (Global Rares, Mastery Tokens, Bird Nests, Gems, and Coal; does not apply to dungeon chest drops).
  - `Aorpheats_Signet_Ring` (`Signet_Ring_Half_A` + `Signet_Ring_Half_B`): `+10%` `globalItemDoublingChance`, `-5%` `combatLootDoublingChance`, `+100%` GP in Agility/Thieving/Firemaking/Combat.
  - `Chapeau_Noir`: `+10%` `combatLootDoublingChance` and `+10%` Thieving `skillItemDoublingChance`.
- **Max Skillcape (`melvorF:Max_Skillcape`)**: Combines all 24 Base Game skillcapes (`23,000,000 GP`) in one cape slot once all 24 skills reach level `99`.
- **Global Pets**:
  - `Ty` (`melvorD:Ty`, Mastery): `+3%` global `masteryXP`.
  - `Saki` (`melvorF:Saki`, virtual Mastery `120` in any skill): `+1%` global `masteryXP`.
  - `Marcy` (`+2%` Township `skillXP`), `Ace` (`+1%` global `globalItemDoublingChance`), `MisterFuzzbutt` (`+5%` `currencyGain` GP) — Township Shop (`TownshipBuilding` `1`, `4`, `8`).
  - `Aquarias` (Air God Dungeon): `+1%` `globalItemDoublingChance`.
  - `Pablo` (`Into_the_Mist`, 5 clears) & `Maxwell` (`StrongholdOfTheGods` Superior): `+2%` `damageDealtToAllMonsters`.
  - `Otto` (`Dark_Waters` Slayer, weight `7500`): `-100 ms` `flatAttackInterval`.
  - `TimTheWolf` (Summoning): `-1` `flatSummoningShardCost`.
  - `Mark` (Level 4 in all Base Game Summoning Marks): `+10%` `summoningChargePreservationChance`.

## God Dungeon & Shop Upgrades

- **God Dungeon Upgrades (`50,000,000 GP` each after 1 clear; prerequisite chain `Volcanic_Cave` -> `Air` -> `Water` -> `Earth` -> `Fire`)**:
  - `Perpetual_Haste` (Air God): `-15%` base Crafting & Fletching interval.
  - `Expanded_Knowledge` (Water God): `-15%` base Herblore & Runecrafting interval.
  - `Master_of_Nature` (Earth God): `-15%` base Mining & Woodcutting interval.
  - `Art_of_Control` (Fire God): `-15%` base Cooking, Firemaking & Smithing interval.
- **Core Shop Progression**:
  - `Auto_Eat_Tier_I` / `II` / `III` (raises Auto-Eat threshold `20% -> 30% -> 40%`, unlocks higher idle combat).
  - `Multi_Tree` (`1,000,000 GP`, simultaneous 2-tree Woodcutting).
  - Tool upgrades (`Dragon_Axe`, `Dragon_Fishing_Rod`, `Dragon_Pickaxe`, `Redwood_Cooking_Fire`).
  - `Extra_Equipment_Set_I` / `II` / `III`, `Dungeon_Equipment_Swapping`, `Auto_Slayer`, `LootContainerStacking`.
  - **Township Skilling Outfits** (`Woodcutters_*` .. `Star_Gazing_*`, gated by `20`/`40`/`60`/`80`/`95` Township Tasks).

## Mastery Pool `95%` Checkpoints & High-Impact Skill Milestones

- **High-leverage `95%` Pool Checkpoints**:
  - `Firemaking` (`+5%` Firemaking `masteryXP` at `10%`, `-10%` Firemaking interval at `25%`, `+25%` log GP at `50%`, `+5%` global `masteryXP` at `95%`), `Fishing` (`cannotFishJunk` at `25%`, `+25%` additional special item at `95%`), `Thieving` (`-200 ms` + `+3%` `masteryXP` at `25%`, `+100` stealth & `+200%` area unique chance at `95%`), `Runecrafting` (`+5` base runes at `95%`), `Summoning` (`-1` T1/T2 shard at `25%`, `+10%` preservation at `50%`, `-1` T3 shard & `+10` base tablets at `95%`), `Astrology` (`+5%` Stardust at `25%`, `+3%` Golden Stardust at `50%`, `+2%` Golden Stardust at `95%`), `Smithing` (`+10%` preservation at `25%+50%`, `+10%` doubling at `95%`).
- **Astrology (`11` Base Constellations)**: Deterministic Stardust upgrades granting `skillXP`, `masteryXP`, `skillInterval`, `skillItemDoublingChance`, `fishingSpecialChance`, `noMiningNodeDamageChance`, `thievingStealth`, and combat stats across paired skills.
- **Agility (`10` Obstacle Slots + Pillar, `50M GP` + `5,000` Gold Bars + `5,000` Silver Bars)**: Slot `10` Pillars (`PillarofSkilling` `+3%` global doubling/`+3%` preservation/`+2%` masteryXP/`+10%` Farming `basePrimaryProductQuantity`; `PillarofCombat` `-200 ms` respawn/`+5%` min hit/`+10%` evasions/`+1` HP regen/`+5` Slayer negation; `PillarofGenerosity` `+10` bank space/`+10%` GP/`+10%` potion preservation/`+5` flat potion charges/`+5%` summoning charge preservation).
- **Key Skillcapes (`1,000,000 GP` each; namespace `melvorD` for early skills, `melvorF` for Crafting/Fletching/Runecrafting/Thieving/Herblore/Agility/Summoning/Astrology/Township/Slayer/Prayer/Magic/Ranged)**: `Woodcutting` (`-15%` interval), `Fishing` (`2x` fish), `Cooking` (`100%` cook success & `-15%` interval), `Mining` (`+1` Coal), `Smithing` (`-50%` Coal), `Crafting` (`-500 ms`), `Fletching` (`2x`), `Runecrafting` (`+15%` doubling & `+5` additional runes), `Herblore` (`2x`), `Thieving` (`-500 ms`, `+150` stealth, `+100%` GP), `Summoning` (`+20%` preservation, `+10` base tablets, `+10%` charge preservation), `Farming` (`+25%` yield), `Astrology` (`+1` base Stardust & Golden Stardust), `Slayer` (`bypassSlayerItems`, `+5%` slayer task dmg, `+25` Slayer area negation).
- **Key Potions (live charges `[I, II, III, IV]`)**: `Diamond_Luck_Potion` `[5,10,15,25]`, `Damage_Reduction_Potion` `[10,15,20,30]`, `Performance_Enhancing_Potion` `[10,20,30,50]` (`-4/-6/-8/-12%` Agility interval), `Secret_Stardust_Potion` `[5,10,15,25]` (`-3/-5/-10/-15%` Astrology interval), `Herblore_Potion` `[20,30,40,60]`, `Bird_Nest_Potion` `[50,50,75,100]`, `Gentle_Hands_Potion` `[20,30,40,50]` (`+15/+30/+50/+75` stealth), `Crafting_Potion` `[10,10,10,15]` (`+5/+10/+15/+25%`), `Fletching_Potion` `[20,30,40,50]` (`+5/+10/+15/+25%`), `Generous_Cook_Potion` `[15,30,40,60]` (`+10/+20/+30/+50%`), `Fishermans_Potion` `[5,10,15,20]` (`+3/+5/+8/+12%`).
