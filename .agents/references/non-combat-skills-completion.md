# Non-Combat Skill Completion Mechanics (Melvor Idle v1.3.1 Base Game)

Read this file when estimating Base Game gathering, artisan, and utility skill rates, special drops, or bottleneck mechanics.

## Gathering Skills

- **Woodcutting (`melvorD:Woodcutting`)**:
  - Multi-tree cutting sets `actionInterval` to `Math.max(...activeTrees.map(getTreeInterval))` (simultaneous logs/XP/mastery for both active trees at the slower tree's interval).
  - `Bird_Nest` drops use `randomProductChance` and `flatBaseRandomProductQuantity` (boosted by `Ent + Bear` synergy and `Clue_Chasers_Insignia`).
- **Mining (`melvorD:Mining`)**:
  - Base interval `3,000 ms`, base node HP `5` (`+ flatMiningNodeHP`, where each mastery level grants `+1`, plus `Cool_Rock` pet `+5`).
  - `noMiningNodeDamageChance` prevents HP loss; when HP hits `0`, rock enters `respawnTimer` (`baseRespawnInterval * (1 + miningNodeRespawnInterval / 100)`, min `250 ms`).
  - Gem drop chance per action: `(1 + miningGemChance) * (1 + offItemChance / 100)`% (`Gem_Gloves` charges guarantee gem rolls).
- **Fishing (`melvorD:Fishing`)**:
  - Variable interval `[getMinFishInterval(fish), getMaxFishInterval(fish)]` (expected interval = `(min + max) / 2`).
  - Area roll splits into **Fish**, **Junk** (eliminated by `cannotFishJunk`), and **Special** (`fishingSpecialChance` shifts Fish -> Special; `bonusFishingSpecialChance` adds directly; `fishingAdditionalSpecialItemChance` rolls a 2nd special drop).
  - Secret Area requires `Message_In_A_Bottle`; Barbarian Fishing grants Strength XP alongside Fishing XP (see [fishing-areas.md](./fishing-areas.md)).
- **Thieving (`melvorD:Thieving`)**:
  - Base action interval `3,000 ms`, base stun interval `3,000 ms` (`thievingStunInterval`), base success `70%`? Actual formula:
    - `successRate% = Math.min(100, (100 * (100 + stealth)) / (100 + npc.perception))` where `stealth = skill level + that NPC's Mastery level (+75 once at NPC Mastery 99) + global `thievingStealth` (gear/constellation/synergy)` — see astrology-constellations.md.
    - Expected cycle time per successful pickpocket: `actionInterval + ((1 - pSuccess) / pSuccess) * stunInterval` (or `(actionInterval + (1 - pSuccess) * stunInterval) / pSuccess`).
  - Common loot table rolls at `75%` (`itemChance`); NPC unique drop chance = `(100 + stealth) / 100 / npc.perception`%; Area unique drop base chance = `0.2%` (`+ thievingAreaUniqueChance`, scaled by `1 + thievingAreaUniqueChancePercent / 100`).

## Artisan & Support Skills

- **Firemaking (`melvorD:Firemaking`)**:
  - `masteryModifiedInterval = baseInterval * 0.6` (with `-0.1%` interval per mastery level).
  - `getPercentageIntervalModifier(action)` already folds in `-0.1% * masteryLevel` for that specific log, so snapshots must normalize it before applying per-log mastery levels (verified on `example_save.txt`: Oak at Lv 1 runs `1750 ms`, Yew at Lv 92 runs `5000 ms`).
  - **Global Mastery Speedup**: `10%` pool (`+5%` global `masteryXP`), `95%` pool (`+5%` global `masteryXP`), and **each log at 99 Mastery grants `+0.25%` global `masteryXP`** (`9 * 0.25% = +2.25%` in Base Game).
  - Bonfire adds `bonfireBonusXP%` while lit (`bonfireInterval` modified by `firemakingBonfireInterval`).
- **Cooking (`melvorD:Cooking`)**:
  - **Active success** starts at `70%` plus `0.6` percentage points per recipe mastery level before other bonuses. [Pig + Mole](./summoning.md#pig--mole-active-cooking) changes `cookingSuccessCap` by `−25` points, limiting success to `75%`, not setting it to `75%`. [Passive Cooking](https://wiki.melvoridle.com/index.php?title=Cooking&oldid=86932#Passive_Cooking) still succeeds.
  - **Measured cap and charge:** [Shrimp controls](./cooking-thresholds.md) observed an ordinary `100%` cap and a `75%` cap with Pig + Mole. The last Cooking Gloves charge applies to its action, then the success chance is recalculated without the `+10` points. A capped display loses excess raw chance, so it alone cannot price a negative modifier.
  - **Perfect Cook**: grants the recipe's perfect food variant (for example `melvorD:Shrimp_Perfect`), with separate Item Completion entries from normal cooked food; disableable in settings.
  - **Passive Cooking**: runs concurrently in other categories at `5x` active interval (`*(1 + passiveCookingInterval / 100)`), no Mastery/Pet/Preservation/Doubling.
- **Herblore (`melvorD:Herblore`)**:
  - Potion Recipes craft Tier I (Lv 1), II (Lv 20), III (Lv 50), or IV (Lv 90) based on recipe mastery level; **each tier (`I`–`IV`) is a distinct Item Completion entry**.
  - Once mastery passes a tier threshold, lower-tier potions are obtained via `randomHerblorePotionChance` (Herblore Potion) or drops/boxes—so crafting Tier I–III before pushing mastery to 90 saves extra farming.
- **Summoning (`melvorD:Summoning`)**:
  - Mark level thresholds (`Summoning.markLevels`): `[1, 6, 16, 31, 46, 61]` (Level 4 = `31` marks, required for `Mark` pet).
  - Mark discovery chance per skill action: `(equippedModifier * modifiedInterval) / (2000 * (tier + 1)^2)`% (`equippedModifier = 2.5` in mastery skills / `2` in combat when that tablet is equipped, else `1`).
  - After discovering Mark 1, **must craft `>= 1` tablet batch** before Marks 2+ can drop.
- **Farming (`melvorD:Farming`)**:
  - Wall-clock growth timer concurrent with active skills; survival chance `50 + compostLevel / 2`% (`100%` with Weird Gloop / `farmingCropsCannotDie`).
  - Mastery XP per harvest scales with `(plot.growthTime * harvestQuantity) / category.masteryXPDivider`.
- **Agility (`melvorD:Agility`)**:
  - Starting a run selects the first obstacle. Each **completed obstacle** pays its own Agility XP, Mastery XP and GP. Continue in slot order, returning to the first slot at a gap or the end. Finishing a lap grants no additional reward. A stop after the first obstacle earns nothing from the remaining slots. [Agility, Obstacles](https://wiki.melvoridle.com/w/Agility#Obstacles). Use that obstacle's modified interval for [Mastery XP](./skill-and-mastery-formulas.md#mastery-xp--mastery-pool-formulas-skillwithmasteryprototype).
  - Each of mastery levels 10, 20, …, 90 reduces **that obstacle's** interval by another 3%. The Melvor pool gives +5% Agility Mastery XP at 10% and +10% Agility GP at 25%. The 50% and 95% checkpoints only reduce construction costs; they do not change course rewards. [Obstacle Mastery Unlocks](https://wiki.melvoridle.com/w/Agility#Obstacle_Mastery_Unlocks) and [Mastery Pool Checkpoints](https://wiki.melvoridle.com/w/Agility#Mastery_Pool_Checkpoints).
  - At **obstacle mastery 99** (not Agility level 99 or a mastery pool checkpoint), halve only that obstacle's passive debuffs. Apply the factor to each penalty before combining effects: Pit Jump keeps `+3%` global skill XP but its `−4%` Agility XP becomes `−2%`; Cliff Balance's `+2` prayer point cost becomes `+1`. A negative number need not be a debuff: Cave Maze's `−1` prayer cost and Monkey Bars' `−4%` Firemaking interval stay unchanged. Conversely, Balance Trap's `+10%` Agility interval becomes `+5%`. Lower accuracy, potion charge preservation and combat GP are penalties too (Forest Maze, Rune Crawl and Freezing Climb). [Agility, Obstacle Mastery Unlocks](https://wiki.melvoridle.com/w/Agility#Obstacle_Mastery_Unlocks) and [Melvor Obstacles, Bonuses](https://wiki.melvoridle.com/w/Agility#Melvor_Obstacles).
  - An obstacle's passive effects require every earlier slot in its course to be filled; a running course restarts at the first empty slot. A passive pillar requires every slot whose Agility requirement is at most the pillar's requirement to be filled. Melvor slots 1–10 unlock at levels 1–90, while slots 11–15 require levels 100–120; consequently the level-99 base pillar requires slots 1–10, and the level-120 elite pillar requires slots 1–15. Abyssal slots 1–12 unlock at levels 1–55, and their level-60 obelisk requires all 12. [Agility, Obstacles](https://wiki.melvoridle.com/w/Agility#Obstacles), [Melvor Obstacles](https://wiki.melvoridle.com/w/Agility#Melvor_Obstacles), [Abyssal Obstacles](https://wiki.melvoridle.com/w/Agility#Abyssal_Obstacles), and [Passive Pillars](https://wiki.melvoridle.com/w/Agility#Passive_Pillars).
  - [Controlled course comparison](#agility-course-gap-and-pillar-of-combat): filling the third slot reactivated the later obstacles and the selected Pillar of Combat. The estimator uses the active prefix for the current course and withholds hypothetical changes across a gap. The comparison did not measure rebuilding costs or establish the polarity of unknown or modded effects at mastery 99.
  - Switching obstacles refunds nothing. Each previous build of the same obstacle reduces its **item** costs by 4 percentage points, up to 10 builds (`4 × 10 = 40%`). This discount does not reduce GP or Slayer Coins. [Agility, Obstacles](https://wiki.melvoridle.com/w/Agility#Obstacles).
  - [Passive Pillars](https://wiki.melvoridle.com/index.php?title=Agility&oldid=85771#Passive_Pillars) charges for changing the selected pillar. To isolate reactivation, keep the pillar selected. A gap in slot 10 disables both Melvor pillars; a gap only in slot 11 leaves the base pillar active. Compare the first missing slot, active modifiers, lap endpoint, and materials spent before and after rebuilding. Do not price a pillar switch just because its prerequisite became active again.
- **Astrology (`melvorD:Astrology`)**:
  - Deterministic Stardust / Golden Stardust upgrades (no RNG rerolls); `randomProductChance` and `flatBaseRandomProductQuantity` directly boost Stardust yields.
- **Township (`melvorD:Township`)**:
  - Real-time tick every `3,600 s` (`1 hour`, `PASSIVE_TICK_LENGTH`); `TICK_LENGTH = 300 s` applies to legacy ticks.
  - Township Shop unlocks all `11` Skilling Outfits + `Skilling_Outfit_Upgrade` (gated by `TownshipTask` counts `20, 40, 60, 80, 95`) and `6` Township pets + cosmetic hats (gated by `TownshipBuilding` counts `1..10`).
- **Alt Magic (`melvorD:Magic`)**: `14` Base Game spells (`2,000 ms` base interval); grants Magic XP and utility outputs (bars, prayer points, gems, GP).

## Agility course gap and Pillar of Combat

Removing `BalanceSeesaw` left two consecutive obstacles active, even though the seven later obstacles were still built. Restoring it reduced maximum HP from 990 to 930 in both courses. Only the course with the Pillar of Combat gained a `−200 ms` monster respawn modifier.

Use the [HP 99 control setup](./hp-observations.md#reproducing-the-controls) (`hp99-none`, Elder Crown, Sunset Rapier, Bone pet, Auto Eat III, 100 Sharks). These synthetic Standard saves used v1.3.1 (`?12097`, format 131), all expansions, no mods, and local slot #8 with writes to the account and cloud blocked and automatic cloud saving off. Each export was strict-parsed, imported, checked byte for byte against the local save, and decoded. Recompute provided stats and combat stats after loading each control.

At Agility 99, slots 0–9 held `CargoNet`, `RopeJump`, `BalanceSeesaw`, `CaveClimb`, `RockClimb`, `TreeHop`, `SpikeTrap`, `PipeCrawl`, `IceJump`, and `BoulderMove`, all at mastery 1. The gap saves omit slot 2. The pillar saves have `PillarofCombat` selected in category 0.

| Synthetic export | Consecutive obstacles | Maximum HP (game and web) | `flatMonsterRespawnInterval` (game) |
| --- | ---: | ---: | ---: |
| [Gap, no pillar](../../fixtures/saves/agility-plain-gap.txt) | 2 | 990 | 0 ms |
| [Gap, Pillar of Combat](../../fixtures/saves/agility-pillar-gap.txt) | 2 | 990 | 0 ms |
| [Complete, no pillar](../../fixtures/saves/agility-plain-full.txt) | 10 | 930 | 0 ms |
| [Complete, Pillar of Combat](../../fixtures/saves/agility-pillar-full.txt) | 10 | 930 | −200 ms |

For each gap save, restore `BalanceSeesaw` with `builtObstacles.set(2, obstacle)` and recompute both sets of stats without changing the pillar. Each restored course matched its complete control on all three measures. This directly restored the slot without buying anything, so it tested reactivation, not the cost of rebuilding or switching pillars.

A separate action-order control used the same [gap](../../fixtures/saves/agility-plain-gap.txt) and [full](../../fixtures/saves/agility-plain-full.txt) synthetic Standard exports, all expansions, no mods, in isolated local slot #8. Reimport the exact bytes before each run. After decoding, call `computeNumUnlockedObstacles()`, `updateTotalCurrentMasteryLevel()`, `updateTotalUnlockedMasteryActions()`, `computeProvidedStats()` and `combat.computeAllStats()`; the first is necessary to avoid stale course length. Both start at skill 99, 13,034,432 XP, pool 0, with unlocked/current/total realm mastery counts 54/79/79. Fix `Math.random` at 0.94, call `start()`, then one `action()` per row. Stop and start again: both courses restart at Cargo Net.

| Save | Completed obstacle | Interval | Skill XP | GP | Action mastery XP | Pool XP | Next obstacle |
| --- | --- | ---: | ---: | ---: | ---: | ---: | --- |
| Gap | Cargo Net | 4,000 ms | 8 | 6 | 16.89090909090909 | 8.445454545454545 | Rope Jump |
| Gap | Rope Jump | 7,000 ms | 13 | 41 | 29.55909090909091 | 14.779545454545456 | Cargo Net |
| Gap | Cargo Net | 4,000 ms | 8 | 6 | 16.89090909090909 | 8.445454545454545 | Rope Jump |
| Full | Cargo Net | 4,000 ms | 8.16 | 6 | 18.58 | 9.29 | Rope Jump |
| Full | Rope Jump | 7,000 ms | 13.26 | 41 | 32.515 | 16.2575 | Balance Seesaw |

The full course's other active obstacle modifiers change its XP and mastery awards; these are not comparable to the gap by treating later rewards as already earned.

Three additional gap-course exports use the same isolation, reconstruction and fixed random draw. Each starts at skill 99 with pool allocation of half of action mastery XP. The initial realm unlocked/total counts are 54/79. Run four completions, Cargo Net / Rope Jump / Cargo Net / Rope Jump:

| Export | Initial change | Starting current mastery sum | Action mastery XP, in completion order |
| --- | --- | ---: | --- |
| [Tier 10](../../fixtures/saves/agility-gap-tier-10.txt) | Cargo Net XP is 0.5 below the level-10 threshold; pool 0 | 87 | 143.40138089758352, 29.776582278481012, 153.2446202531646, 29.80074798619103 |
| [Pool 10%](../../fixtures/saves/agility-gap-pool-10.txt) | Cargo Net XP is 0.5 below the level-2 threshold; pool 3,949,999.5 | 79 | 16.89090909090909, 31.06241944764097, 34.33995397008054, 31.06241944764097 |
| [Pool 25%](../../fixtures/saves/agility-gap-pool-25.txt) | Cargo Net XP is 0.5 below the level-2 threshold; pool 9,874,999.5 | 79 | 17.735454545454544, 31.06241944764097, 34.33995397008054, 31.06241944764097 |

Cargo Net takes 4,000 ms in these controls except its second tier-10 completion, which takes 3,850 ms after its first completion reaches mastery 10. Rope Jump always takes 7,000 ms. Cargo Net awards 8 skill XP and 6 GP; Rope Jump awards 13 skill XP and 41 GP, except that each Rope Jump after the pool-25% crossing awards 45 GP. The crossing action uses its old mastery level and pool-10% multiplier; subsequent actions use the updated mastery sum and pool bonus. Rope Jump has base 40 GP, so with Cargo Net's 3% global GP, `floor(40 × 1.03) = 41` and `floor(40 × 1.13) = 45`.

Repeat the four-action control at [skill 98](../../fixtures/saves/agility-gap-skill-99.txt), 13,034,430.5 skill XP and the pool-10% start above. The mastery gains matched that row. Cargo Net added 4.22272727265954 pool XP (one quarter) while reaching skill 99; Rope Jump then added 15.531209724023938 (one half). At [skill 30](../../fixtures/saves/agility-gap-early.txt), 14,832.5 skill XP, 19 unlocked, Cargo Net mastery 9 at 1,153.5 XP and pool 9,874,999.5, the first two gains were 149.7538434982739 and 29.818154008438817, pool gains 37.43846087530255 and 7.454538501799107. The second Cargo Net took 3,850 ms and both Rope Jumps paid 45 GP. No construction or unlock was attempted.

In the following separate reimports both obstacles start 0.5 XP short of the named mastery threshold, pool zero, skill 99. Same gap, draw and four completions. Times are milliseconds in order; the first two actions used their **prior** intervals. For base interval `b` and new mastery `m`, the next interval is `50 × floor(b × (1 − 0.03 × floor(m / 10)) / 50)` in this unmodified setup.

| Threshold | Cargo Net | Rope Jump | Cargo Net | Rope Jump |
| --- | ---: | ---: | ---: | ---: |
| [10](../../fixtures/saves/agility-gap-pair-10.txt) | 4000 | 7000 | 3850 | 6750 |
| [20](../../fixtures/saves/agility-gap-pair-20.txt) | 3850 | 6750 | 3750 | 6550 |
| [30](../../fixtures/saves/agility-gap-pair-30.txt) | 3750 | 6550 | 3600 | 6350 |
| [40](../../fixtures/saves/agility-gap-pair-40.txt) | 3600 | 6350 | 3500 | 6150 |
| [50](../../fixtures/saves/agility-gap-pair-50.txt) | 3500 | 6150 | 3400 | 5950 |
| [60](../../fixtures/saves/agility-gap-pair-60.txt) | 3400 | 5950 | 3250 | 5700 |
| [70](../../fixtures/saves/agility-gap-pair-70.txt) | 3250 | 5700 | 3150 | 5500 |
| [80](../../fixtures/saves/agility-gap-pair-80.txt) | 3150 | 5500 | 3000 | 5300 |
| [90](../../fixtures/saves/agility-gap-pair-90.txt) | 3000 | 5300 | 2900 | 5100 |
| [99](../../fixtures/saves/agility-gap-pair-99.txt) | 2900 | 5100 | 2900 | 5100 |

At 10 the mastery levels after each completion were 10, 11, 11, 12: one award can skip a level. At 99 the levels were all 99 and mastery gains were 1125.323141541332, 1979.0341657083482, 1136.7981645576656 and 1999.196772152558. XP and GP stayed at 8/6 and 13/41. Neither obstacle has a passive penalty; these results do not establish when other obstacles halve their debuffs or the cost of replacing one.
