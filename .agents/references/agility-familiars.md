# Agility with Crow and Monkey (v1.3.1)

[Crow, Synergies](https://wiki.melvoridle.com/w/Crow#Synergies) specifies a Crafting item-doubling bonus for this pair. [Summoning](./summoning.md) associates Crow with Runecrafting and Monkey with Crafting. To check whether the pair consumes charges or alters the next obstacle in Agility, compare it with both no equipment in those slots and a consuming Crafting action.

## Starting conditions

Official web game, all expansions active, no mods. Isolated local slot 8 with cloud writes blocked and automatic cloud saving off. Each synthetic save is idle with 30 Leather, Summoning 99 and 61 marks for both familiars. Place Crow in Summon 1 and Monkey in Summon 2, or neither. Exports strict-decoded with exact end and no warnings; reimport the original bytes before each run. Compare skill and mastery XP, starting obstacles, pool, GP, equipped IDs and quantities, active pair and mode with the web reconstruction. Recompute course length, mastery totals, unlocked actions, provided stats and combat stats after reload.

- Standard [neither](../../fixtures/saves/agility-crow-monkey-0.txt), [100 each](../../fixtures/saves/agility-crow-monkey-100.txt), [one each](../../fixtures/saves/agility-crow-monkey-1.txt). The [gap course](./non-combat-skills-completion.md#agility-course-gap-and-pillar-of-combat), Agility 99, Cargo Net and Rope Jump mastery 1, pool 0. Elder Crown, Sunset Rapier and Bone.
- Hardcore [neither](../../fixtures/saves/agility-hardcore-crow-monkey-0.txt), [100 each](../../fixtures/saves/agility-hardcore-crow-monkey-100.txt), [one each](../../fixtures/saves/agility-hardcore-crow-monkey-1.txt). The [Miolite Hardcore level 37 loadout](./dungeon-controls.md), Agility 80, Cargo Net mastery 77 then Pit Jump mastery 1, no other obstacles or pillars, pool 0. Set skill and Cargo Net XP to one above the level threshold. The two-obstacle course isolates the pair, not the effects of a longer course.

The Hardcore exports place Pit Jump in serialized slot 1 after Cargo Net in slot 0. Its normal catalog slot is **2**, not 1. The game ran the serialized sequence shown below. This distinguishes the saved running order from the catalog construction categories. Follow the saved slots when running an existing course, but do not infer legal construction or price a rebuild from this nonstandard layout. The Standard course uses ordinary slots.

## Results

Fix `Math.random` to 0.94 and restore afterwards. Start Agility, perform four `action()` completions and stop. Reimport independently, select Leather Gloves in Crafting, start and complete one action, then stop. Measure intervals, bank and equipment changes, skill, Summoning and mastery XP, pool, GP and next obstacle.

| Mode and first lap | ms | Skill XP | Mastery XP | Pool XP | GP | Next |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| Standard Cargo Net | 4,000 | 8 | 16.890909 | 8.445455 | 6 | Rope Jump |
| Standard Rope Jump | 7,000 | 13 | 29.559091 | 14.779545 | 41 | Cargo Net |
| Hardcore Cargo Net | 3,150 | 7.92 | 959.601988 | 239.900497 | 6 | Pit Jump |
| Hardcore Pit Jump | 4,000 | 36.63 | 17.742207 | 4.435552 | 24 | Cargo Net |

The three equipment conditions in each mode agreed. Neither familiar lost charges and Summoning received zero XP on all four obstacle events. With 100 tablets each, Leather Gloves instead left 99 each, and with one each it left zero and deactivated the pair. The equipped Crafting controls gave 48.717949 Summoning XP in Standard and 50.179487 in Hardcore; the unequipped ones gave zero.

In the loaded game, the pair's only charge matcher was Crafting, Crow's only matcher was Runecrafting and Monkey's only matcher was Crafting. The Agility event matches none of these, and the pair's doubling modifiers apply only to Leather Armour and Dragonhide Crafting. Thus these obstacles need no Crow or Monkey replacements. Do not infer the same for another pair, charge consumption in the affected skills, other effects or untested progression boundaries. These controlled draws are not estimates of preservation odds.
