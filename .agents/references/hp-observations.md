# Maximum HP and Auto Eat III in Standard v1.3.1

At Hitpoints level 99, the Dragonfire Shield and Zon together gave **1,050 HP**. Zon alone gave **1,019 HP**, with an Auto Eat threshold of **407.6**. A hit leaving 407 HP triggered eating. A hit leaving 408 did not.

## Reproducing the controls

1. Use the vanilla web game v1.3.1 (`?12097`, save format 131), Standard mode, all expansions enabled, and no mods loaded. The experiment used only local slot #8 (index 7) with the proxy locked against account and cloud writes and automatic cloud saving disabled. Use an isolated, backed-up slot under the same protections.
2. Start from the linked synthetic exports below. To recreate them from the synthetic Combat replay, buy Auto Eat I through III, equip 100 Sharks, and set Hitpoints XP to one above the threshold for the listed level. Keep the Elder Crown, Sunset Rapier, and Bone pet. Each start had 74,000,000 GP, 900 Sharks in the bank, full HP, and 100% Auto Eat efficiency.
3. Apply only the changes named in the table. Equip the Dragonfire Shield or Poison Virulence Ring with `player.equipItem`. Unlock Zon through the pet manager. For the course, set Agility to level 99 and build slots 0–6 in order: `CargoNet`, `RopeJump`, `BalanceSeesaw`, `CaveClimb`, `RockClimb`, `TreeHop`, `SpikeTrap`, each at mastery 1. The floor control combines the course and ring.
4. Strict-parse each export, import it with `importSaveToSlot`, and compare the local slot readback byte for byte with the export. Decode in the game with the loop stopped and recalculate combat stats. Compare the live maximum with the web reconstruction of the same export.
5. Restore the same saved start for each hit. Check the starting fields above and below before each trial. Set `T = floor(autoEatThreshold)` and aim for `T - 1`, `T`, then `T + 1` HP in separate trials. Call `player.damage(maxHitpoints - aim, 'Attack')` once and record HP and equipped Sharks immediately afterward.

## Starting values

Flat values are raw modifier units. Threshold and heal-to target are live HP values, not rounded UI labels. Web HP is the snapshot recorded during the experiment, not the expected result.

| Export | Level | Change | Flat | % | Live HP | Web HP | Threshold | Target |
| --- | ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| [hp99-none](../../fixtures/saves/hp99-none.txt) | 99 | None | 0 | 0 | 990 | 990 | 396 | 792 |
| [hp99-shield](../../fixtures/saves/hp99-shield.txt) | 99 | Shield | 3 | 0 | 1020 | 1020 | 408 | 816 |
| [hp99-zon](../../fixtures/saves/hp99-zon.txt) | 99 | Zon | 0 | 3 | 1019 | 1019 | 407.6 | 815.2 |
| [hp99-both](../../fixtures/saves/hp99-both.txt) | 99 | Shield + Zon | 3 | 3 | 1050 | 1050 | 420 | 840 |
| [hp100-none](../../fixtures/saves/hp100-none.txt) | 100 | None | 0 | 0 | 1000 | 990 | 400 | 800 |
| [hp100-shield](../../fixtures/saves/hp100-shield.txt) | 100 | Shield | 3 | 0 | 1030 | 1020 | 412 | 824 |
| [hp100-zon](../../fixtures/saves/hp100-zon.txt) | 100 | Zon | 0 | 3 | 1030 | 1019 | 412 | 824 |
| [hp100-both](../../fixtures/saves/hp100-both.txt) | 100 | Shield + Zon | 3 | 3 | 1060 | 1050 | 424 | 848 |
| [hp97-both](../../fixtures/saves/hp97-both.txt) | 97 | Shield + Zon | 3 | 3 | 1030 | 1030 | 412 | 824 |
| [hp98-both](../../fixtures/saves/hp98-both.txt) | 98 | Shield + Zon | 3 | 3 | 1040 | 1040 | 416 | 832 |
| [hp10-none](../../fixtures/saves/hp10-none.txt) | 10 | None | 0 | 0 | 100 | 100 | 40 | 80 |
| [hp10-ring](../../fixtures/saves/hp10-ring.txt) | 10 | Ring | -3 | 0 | 70 | 100 | 28 | 56 |
| [hp10-course](../../fixtures/saves/hp10-course.txt) | 10 | Course | -8 | 0 | 20 | 100 | 8 | 16 |
| [hp10-floor](../../fixtures/saves/hp10-floor.txt) | 10 | Course + ring | -11 | 0 | 10 | 100 | 4 | 8 |

## Damage and food observations

Each cell reads `aim → final HP / equipped Sharks left`. The aim is the calculated HP before eating, not a separate reading between damage and healing.

| Export | T − 1 | T | T + 1 |
| --- | --- | --- | --- |
| hp99-none | 395 → 795 / 98 | 396 → 796 / 98 | 397 → 397 / 100 |
| hp99-shield | 407 → 1007 / 97 | 408 → 1008 / 97 | 409 → 409 / 100 |
| hp99-zon | 406 → 1006 / 97 | 407 → 1007 / 97 | 408 → 408 / 100 |
| hp99-both | 419 → 1019 / 97 | 420 → 1020 / 97 | 421 → 421 / 100 |
| hp100-none | 399 → 999 / 97 | 400 → 800 / 98 | 401 → 401 / 100 |
| hp100-shield | 411 → 1011 / 97 | 412 → 1012 / 97 | 413 → 413 / 100 |
| hp100-zon | 411 → 1011 / 97 | 412 → 1012 / 97 | 413 → 413 / 100 |
| hp100-both | 423 → 1023 / 97 | 424 → 1024 / 97 | 425 → 425 / 100 |
| hp97-both | 411 → 1011 / 97 | 412 → 1012 / 97 | 413 → 413 / 100 |
| hp98-both | 415 → 1015 / 97 | 416 → 1016 / 97 | 417 → 417 / 100 |
| hp10-none | 39 → 100 / 99 | 40 → 100 / 99 | 41 → 41 / 100 |
| hp10-ring | 27 → 70 / 99 | 28 → 70 / 99 | 29 → 29 / 100 |
| hp10-course | 7 → 20 / 99 | 8 → 20 / 99 | 9 → 9 / 100 |
| hp10-floor | 3 → 10 / 99 | 4 → 10 / 99 | 5 → 5 / 100 |

## What the controls distinguish

- **Maximum HP:** `max(10, floor(10 × (level + flat) × (100 + percent) / 100))` fits these starts. Zon alone at 99 gives `1019.7 → 1019`. With the shield and Zon at levels 97, 98, 99, and 100, the values truncate to `1030 → 1030`, `1040.3 → 1040`, `1050.6 → 1050`, and `1060.9 → 1060`. Applying Zon before adding the shield at 99 would give `1049.7 → 1049`. Rounding to nearest after applying Zon last would give 1051. Neither matches.
- **Lower bound:** At level 10 the penalties reduce 100 HP to 70 or 20. Together they give 10 instead of the unclamped −10. This supports a 10 HP floor, not a 100 HP floor. These controls do not distinguish where the clamp acts relative to a percentage modifier at the minimum.
- **Reconstruction:** All four level-100 snapshots matched the corresponding level-99 values instead of live HP. All three level-10 penalty snapshots stayed at 100. Using those values would understate the level-100 safety threshold and overstate it under penalties. Use live HP for survival and food calculations, including any combat time that depends on resupply.
- **Eating:** At positive integer HP the observed boundary was inclusive at `T`. Whole Sharks healed 200 HP each up to maximum HP. The 80% target determined when to stop, not a healing cap. At 400/1000 HP two Sharks reached 800 exactly. At 399, two would leave 799, so a third brought HP to 999.

These single nonlethal callbacks do not test fractional remaining HP, whether the comparison itself floors the threshold, or rounding of a fractional heal-to target when one HP changes the food count. They do not establish natural simultaneous damage order, manual survival, idle safety for a whole encounter, other foods or tiers, or Hardcore behavior. See [combat and idle safety](./combat-and-drops-mechanics.md) for the separate encounter requirements.
