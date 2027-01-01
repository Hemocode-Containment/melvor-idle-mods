# Static Item & Skill Reference (Melvor Idle v1.3.1)

Read this file when interpreting item roles, Archaeology Museum mechanics, or skill-level requirements without querying the wiki.

## Archaeology & Grand Museum (`melvorAoD`)

- **Donation vs. Generic Artefacts**:
  - Unique artefacts should be donated once to the Museum (`skills.melvorAoD:Archaeology.skillSpecific.museum.donated`).
  - Generic artefacts (e.g., \`melvorAoD:Giant_Clay_Pot\`, \`melvorAoD:Crumbled_Artefact\`) can be donated/converted into \`melvorAoD:Museum_Token\`s once logged — **caveat**: never dump \`melvorAoD:Giant_Clay_Pot\` while AoD Farming plots remain locked (\`1,340\` needed total; see [farming.md](./farming.md)), and never dump \`melvorAoD:Crumbled_Artefact\` while \`melvorAoD:AoD4\` is open (\`200\` needed; see [township-tasks.md](./township-tasks.md)).
  - **Upgraded artefacts vs. raw artefacts**: Crafted/upgraded items like \`melvorAoD:Fishing_Net\` (upgraded from 10× \`melvorAoD:Torn_Fishing_Net\` via \`bank.itemUpgrades\`) may carry \`category: "Archaeology"\` with \`item.isArtefact === false\`. Only items where \`item.isArtefact\` (or dig-site \`artefactLocationCache\`) is true belong in the Museum; \`museum.donatedItems\` and \`museum.isItemDonated(item)\` track \`Torn_Fishing_Net\`, not \`Fishing_Net\`.
  - **Lock caveat**: Locked bank items are excluded from Museum donation/conversion until unlocked.
- **Museum milestone thresholds** tracked in `museum.items`:
  `10, 20, 25, 30, 40, 50, 60, 70, 75, 80, 90, 100, 110, 120, 125, 130, 140, 150, 160, 170, 175, 180, 190, 200, 210, 220, 230, 240, 250, 260, 271`.
- **Museum credit**: [The Museum](https://wiki.melvoridle.com/w/Archaeology#The_Museum) exchanges generic artefacts `1:1` for tokens without reserving the one-time donation first. An item find, a donation, and a token exchange are different events.
- **Astrology constellation `melvorAoD:Nysa`**: provides Cartography/Archaeology buffs (survey interval, XP).

### Expansion equipment for Base Game tasks

Expansion ownership does not grant the item or change the [Base Game denominator](./completion-mechanics.md). [Cartography](https://wiki.melvoridle.com/w/Cartography#Points_of_Interest) distinguishes active bonuses that require standing on a hex from [passive milestones](https://wiki.melvoridle.com/w/Cartography#Mastery_Unlocks) such as `+5%` skill XP at 100 mastered hexes and `+5%` mastery XP at 200. Include required surveys and travel before applying a bonus.

[Dig sites](https://wiki.melvoridle.com/w/Archaeology#Dig_Sites) require a level-5 survey. Discovery supplies an Excellent map. [Replacement maps](https://wiki.melvoridle.com/w/Cartography#Creating_Maps) start Poor, cost paper, and lose refinements on depletion. [Artefact chance](https://wiki.melvoridle.com/w/Archaeology#Artefact_Chance) depends on the map's value for that size and the tool level, divided by the number of selected tools. The item table's weight **within a size** is not the chance per excavation. Map action preservation is separate from ordinary preservation.

[Throne of the Herald](https://wiki.melvoridle.com/w/Throne_of_the_Herald_Expansion#Content) raises Base Game skill caps to 120. [Cartography and Archaeology](https://wiki.melvoridle.com/index.php?title=Atlas_of_Discovery_Expansion&oldid=66558) reach 120 without Throne. Neither a virtual level nor an expansion namespace proves that a player owns a superior cape. The synthetic [fresh save](../../fixtures/saves/fresh.txt) records the Melvor map's 100 and 200 milestones as `melvorAoD:100` and `melvorAoD:200` in `worldMaps["melvorAoD:Melvor"].bonuses`. The saved boolean records whether the reward was awarded, not whether its key exists (`WorldMapMasteryBonus.awarded`).

- [Golden Wreath](https://wiki.melvoridle.com/index.php?title=Golden_Wreath&oldid=62913) occupies Helmet or Passive, has no equip requirement, and is not a consumable. Its `melvorAoD:Golden_Wreath` entry in the [v1.3.1 catalog](../../packages/web/static/catalog.json.gz.b64) grants `+3%` non-combat skill XP, `+3%` Melvor mastery XP, and `+100 GP` on qualifying rewards ([GP rules](./gp-modifiers.md)). Eight Golden Leaves make one Wreath. A past find or a stack of leaves is not an owned Wreath.
- [Barrier](https://wiki.melvoridle.com/w/Barrier#Mechanics) prevents health damage until it breaks. Familiars and player Barrier damage can break it. Some monsters regenerate Barrier, even from zero. Check the encounter's passives, available damage sources, survival, and resupply before pricing repeat kills.
- [Ancient Scythe](https://wiki.melvoridle.com/index.php?title=Ancient_Scythe&oldid=63029): find the large [Torn Chart](https://wiki.melvoridle.com/w/Torn_Chart) at Old Village, then discover [Ancient Market](https://wiki.melvoridle.com/w/Ancient_Market) (Cartography 5, Archaeology 6 to dig). Scythe weight is `2/1,011` among small finds. The weapon gives `+8%` base Farming quantity in Melvor and `+15%` Farming doubling chance, not a flat `23%` yield increase.
- [Candelabra (Lit)](https://wiki.melvoridle.com/index.php?title=Candelabra_(Lit)&oldid=64843) requires Firemaking 65 to equip. Combine one [Candelabra](https://wiki.melvoridle.com/w/Candelabra) and three [Candles](https://wiki.melvoridle.com/w/Candles), both medium finds at [Cathedral](https://wiki.melvoridle.com/w/Cathedral) (Cartography 90, Archaeology 105). It is a [consumable](https://wiki.melvoridle.com/w/Consumables), not permanent gear. Check which active and passive events consume it and when its bonuses stop before valuing a stack.
- [Ghostly Parrot](https://wiki.melvoridle.com/w/Ghostly_Parrot) occupies the cape slot and boosts listed off-item chances, not all rare drops. The large [Ancient Wall Chart](https://wiki.melvoridle.com/w/Ancient_Wall_Chart) at Cathedral reveals the [Shipwreck Cove dig site](https://wiki.melvoridle.com/w/Shipwreck_Cove_(Dig_Site)). Find the tiny [Misty Jewel](https://wiki.melvoridle.com/w/Misty_Jewel) at Archaeology 110 to unlock the [area](https://wiki.melvoridle.com/w/Shipwreck_Cove_(Combat_Area)). The cape's `33/15,100` chance per [Cursed Pirate Captain](https://wiki.melvoridle.com/w/Cursed_Pirate_Captain) does not establish a farming rate. Its regenerating [Barrier](https://wiki.melvoridle.com/w/Barrier#Mechanics) requires a damage source, upkeep, and verified repeat safety.

Compare locked, accessible but unowned, and equipped states against the same remaining Base Game work. Record map actions, inputs, occupied slots, active modifiers, and depletion. The item descriptions establish neither a net saving nor the order of simultaneous events.

## Equipment Tier Requirements (Base Game)

- **Melee / Armour**: Bronze (Lv 1), Iron (Lv 1), Steel (Lv 10), Black (Lv 10), Mithril (Lv 20), Adamant (Lv 30), Rune (Lv 40), Dragon (Lv 60).
- **Ranged (Crossbows & Arrows)**: Adamant Crossbow / Adamant Arrows (Lv 40 Ranged), Rune Arrows (Lv 50 Ranged), Dragon Arrows (Lv 60 Ranged).
- **Skill / Utility items**:
  - `melvorD:Circlet_of_Rhaelyx` + `melvorD:Jewel_of_Rhaelyx` → `Crown_of_Rhaelyx` (rare skilling drop; keep).
  - `melvorD:Signet_Ring_Half_A` (skilling) + `Signet_Ring_Half_B` (combat) → `Aorpheats_Signet_Ring` (keep).
  - `melvorF:Chapeau_Noir`, `melvorF:Thievers_Cape`, `melvorF:Boots_Of_Stealth`, `melvorF:Fine_Coinpurse`, `melvorF:Golbin_Mask` (Thieving utility; keep).

## Shop-Buyable & Openable Items

- **Shop-buyable Cooking staples**: `melvorD:Bag_of_Flour`, `melvorD:Cream` (infinite in Shop for GP).
- **Openable containers (can drop multiple new item IDs)**: `melvorD:Bird_Nest`, `melvorAoD:Trader_Crate`, `melvorF:Bobbys_Pocket`, `melvorF:Herb_Sack`, `melvorAoD:Bag_of_Coal`, `melvorAoD:Bag_of_Shards`, `melvorAoD:Small_Lockbox`, `melvorAoD:Old_Pirate_Treasure`.
- **Farming/Herblore pairings**: `melvorD:Strawberries` are used in `Gentle_Hands_Potion` (Thieving); `melvorD:Snape_Grass` and herbs feed Herblore potions.

### Shared collection events: Dragons Den

[Dragons Den](https://wiki.melvoridle.com/w/Dragons_Den) awards one Elder Chest before doubling and one `1/350` Harley opportunity per clear. The [Elder Chest](https://wiki.melvoridle.com/index.php?title=Elder_Chest&oldid=70365#Loot_Table) source table lists both Elder Dragon and Dragons Den. [Dungeon Mechanics](https://wiki.melvoridle.com/index.php?title=Dungeons&oldid=86512#Dungeon_Mechanics) rules out a second individual monster reward here. [Double Loot](https://wiki.melvoridle.com/w/Double_Loot#Combat) doubles a drop stack, not the clear count. [Locked containers](https://wiki.melvoridle.com/w/Bank#Rightmost_Panel) must be unlocked to open.

Twin Exiles and Ancient Crossbow each have weight `1/319` per chest. **Conditional check:** for independent openings with one mutually exclusive selection each, one missing item takes `319` opens on average, both take `319/2 + 319 = 478.5`, not `638`. These are opens, not clears. Neither the table nor the traces below establish independence between openings or between loot and pet rolls. Do not infer a joint distribution from marginal rates or count the encounter again for the pet.

#### Which collection actions are guaranteed?

- [Bank § Rightmost Panel, revision 86926](https://wiki.melvoridle.com/index.php?title=Bank&oldid=86926#Rightmost_Panel): a locked container cannot be opened. Use `bank.lockedItems` and whole units still in the bank. A previously found chest, an equipped item, a spent chest and an average future yield are not available openings. Leave space for the result. One opening with a guaranteed positive stack of the sole result settles that find with no further encounter; a chance of a find is not a find. The current source capture has mean stack quantity but not the minimum or opening requirements, so a `probability: 1` entry alone does not prove a positive stack or eligibility.
- [Dungeon Mechanics, revision 86512](https://wiki.melvoridle.com/index.php?title=Dungeons&oldid=86512#Dungeon_Mechanics): a fixed roster repeats its listed monsters, including repeated entries. Credit their kills once per occurrence and one completion per clear. Ordinary dungeon waves do not also pay the individual monsters' normal drops. God Dungeon shards are an exception; do not infer their quantities from a normal monster table. `dungeon.rewards` and `dungeon.oneTimeReward` are different: [first-clear rewards](./combat-and-drops-mechanics.md#slayer-dungeons--strongholds) cannot be farmed again.
- [Pet thresholds](./skill-and-mastery-formulas.md#pet-drop-formulas-petmanagerprototype) count the same eligible future kills or clears already required for the log and guaranteed rewards. Count those once, not once per target. When saved Golden Golbin progress cannot distinguish Raid kills from Village kills, the exact remaining counter and the post-Raid Village trigger need separate evidence.

For example, if a fixed dungeon lists A, A, B and neither monster is in the [log](./completion-mechanics.md), one complete run gives two A kills and one B kill, **two** new monster entries and **one** clear. If B has no other eligible encounter and another dungeon contains only A, complete the required A, A, B clear first; a separate A-only clear would duplicate work. This says nothing about the result of opening a chest or winning a pet roll. The [dungeon mechanics](https://wiki.melvoridle.com/index.php?title=Dungeons&oldid=86512#Dungeon_Mechanics) exclude Into the Mist, Impending Darkness and [Lair of the Spider Queen](https://wiki.melvoridle.com/w/Lair_of_the_Spider_Queen#Monsters) from the fixed-roster rule.

#### Which rewards share a fixed clear?

- [Chicken Coop](https://wiki.melvoridle.com/w/Chicken_Coop) has four Chickens, a Chick and a Mumma Chicken. If the latter two require a complete run, a separate Chicken fight adds nothing to the log. The same clear awards one Egg Chest before doubling; it does not establish any particular contents.
- [Volcanic Cave](https://wiki.melvoridle.com/index.php?title=Volcanic_Cave&oldid=87072) awards an Elite Chest **and** a Fire Cape per clear; [Infernal Stronghold](https://wiki.melvoridle.com/index.php?title=Infernal_Stronghold&oldid=84330) awards an Infernal Core **and** an Infernal Cape. The [v1.3.1 catalog](../../packages/web/static/catalog.json.gz.b64) lists both pairs as ordinary `Dungeon:` sources, not `Dungeon First Clear:` or `Dungeon Event:` sources. Its Volcanic Cave `oneTimeRewardId` is `melvorD:Futures_Prophecy`, not the Fire Cape. The catalog contains no Base Game chest outcome with probability one.
- Reserve free bank slots for all rewards before the clear. A [full bank can lose items](https://wiki.melvoridle.com/w/FAQ), and the [Ring of Deception](https://wiki.melvoridle.com/index.php?title=Ring_of_Deception&oldid=63023) adds a 3% chance of no combat item drops from monsters or dungeons. It is the only item with `noCombatDropChance` in the catalog. Without evidence of bank space and unsuppressed drops, do not promise a discovery, spend a reward, or time the item route as if the clear were sufficient. The wave kills do not depend on banking the reward.
- A sufficient import-time bound uses full-version Standard or Hardcore permanent base slots, verified GP shop purchases and claimed tokens, minus every occupied tab slot and an allowance for each equipped item without a bank stack. Ignore positive temporary bonuses; reject negative bank-space modifiers, modded or incomplete saves, active combat and unsupported modes. This is not an estimate of total capacity. It does not survive untracked training or prior encounters. Reserve each distinct recurring reward, the first-clear story book where applicable, and both possible [Signet Half B / Gold Topaz Ring](https://wiki.melvoridle.com/w/Signet_Ring_Half_(b)) bank stacks; dungeon waves can trigger the rare roll even without ordinary monster loot. God Dungeon shards and other unenumerated payouts require separate evidence. A preset can remove its last banked equipment stack, so it is not assumed to remain available.

#### Dragons Den completion and opening controls

In v1.3.1 `?12097`, doubling produced **one stack of two Elder Chests, one clear, and one call to `rollForPet`**. Opening the chests separately produced two calls to `getDrop`. The game also called `rollForPet` when Harley was already unlocked. The hook recorded ownership before and after the call, not eligibility or whether the method drew a random number.

Each linked Standard save starts from Cape Combat (all expansions, Auto Eat III, 100 Sharks). Local slot #8 ran without mods behind a locked proxy, with cloud autosave off and the loop stopped. Each idle export passed strict parsing with exact EOF and no warnings. After building the web snapshot, the game re-imported the same bytes, decoded them, and matched the recorded starting fields. Both weapons were absent from the bank. `game.stats.Items.add(item, ItemStats.TimesFound, …)` established the find counts: Twin Exiles was always missing, and Ancient Crossbow had one find in the one-missing rows and zero in the two-missing rows. These counts refer only to the two targets.

| Starting save | Harley | Helmet / loot doubling | Ordinary opening | Forced double, in opening order |
| --- | --- | --- | --- | --- |
| [One missing](../../fixtures/saves/one-missing-pet-missing.txt) | Missing | Empty / 0% | 6 Elder Dragonhide | Not run |
| [Two missing](../../fixtures/saves/two-missing-pet-missing.txt) | Missing | Empty / 0% | 8 Elder Dragonhide | Not run |
| [One missing](../../fixtures/saves/one-missing-pet-owned.txt) | Owned | Empty / 0% | 8 Elder Dragonhide | Not run |
| [Two missing](../../fixtures/saves/two-missing-pet-owned.txt) | Owned | Empty / 0% | 2 Elder Dragonhide | Not run |
| [One missing](../../fixtures/saves/one-missing-hat.txt) | Missing | Chapeau Noir / 10% | 1 Ancient D-hide Vambraces | 7 Elder Dragonhide, then 1 Elder Dragonhide |
| [Two missing](../../fixtures/saves/two-missing-hat.txt) | Missing | Chapeau Noir / 10% | 4 Elder Dragonhide | 14 Elder Dragonhide, then 1 Ancient D-hide Vambraces |

All starts had one clear, `noCombatDropChance = 0`, 9 of 20 bank slots occupied, and no Elder Chest, lock, or pending result. Harley was the dungeon pet with `fixedPetClears` false. Set `areaProgress` to the last monster index and call `manager.increaseDungeonProgress(dungeon, boss)` with Elder Dragon. For each forced double, independently re-import the hat save and fix `Math.random` at `0.05` only during this call. Restore it before opening. This controls the whole completion call, not just the doubling check.

The bank accepted the dungeon stack (one chest in each ordinary trial), then the Harley call returned, then completion returned with two clears. Each `bank.processItemOpen(chest, 1)` selected one stack, the bank accepted it, and one chest was consumed without a pending result. All trials ended with zero chests, unchanged weapon counts, and unchanged Harley ownership. These were completion calls, not fights. They do not measure natural odds, verify a new target find or pet unlock, or establish safe repeat times.
