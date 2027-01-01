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
  - Base success `70%` (`+ successfulCookChance`, capped at `100 + cookingSuccessCap`; `Pig + Mole` caps at `75%`).
  - **Perfect Cook**: grants the `Perfect_*` food variant (`perfectCookChance%`, separate Item Completion entries from normal cooked food; disableable in settings).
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
  - At **obstacle mastery 99** (not Agility level 99 or a mastery pool checkpoint), halve only that obstacle's passive debuffs. Apply the factor to each penalty before combining effects: Pit Jump keeps `+3%` global skill XP but its `−4%` Agility XP becomes `−2%`; Cliff Balance's `+2` prayer point cost becomes `+1`. A negative number need not be a debuff: Cave Maze's `−1` prayer cost and Monkey Bars' `−4%` Firemaking interval stay unchanged. Conversely, Balance Trap's `+10%` Agility interval becomes `+5%`. Lower accuracy, potion charge preservation and combat GP are penalties too (Forest Maze, Rune Crawl and Freezing Climb). [Agility, Obstacle Mastery Unlocks](https://wiki.melvoridle.com/w/Agility#Obstacle_Mastery_Unlocks) and [Melvor Obstacles, Bonuses](https://wiki.melvoridle.com/w/Agility#Melvor_Obstacles).
  - An obstacle's passive effects require every earlier slot in its course to be filled; a running course restarts at the first empty slot. A passive pillar requires every slot whose Agility requirement is at most the pillar's requirement to be filled. Melvor slots 1–10 unlock at levels 1–90, while slots 11–15 require levels 100–120; consequently the level-99 base pillar requires slots 1–10, and the level-120 elite pillar requires slots 1–15. Abyssal slots 1–12 unlock at levels 1–55, and their level-60 obelisk requires all 12. [Agility, Obstacles](https://wiki.melvoridle.com/w/Agility#Obstacles), [Melvor Obstacles](https://wiki.melvoridle.com/w/Agility#Melvor_Obstacles), [Abyssal Obstacles](https://wiki.melvoridle.com/w/Agility#Abyssal_Obstacles), and [Passive Pillars](https://wiki.melvoridle.com/w/Agility#Passive_Pillars).
  - **Model limitation:** hypothetical course-change recommendations do not yet recompute all downstream obstacle and pillar effects when a gap is filled. Do not rely on their estimated gains or rankings for a gapped course. A controlled comparison needs the same owned course before and after filling its first empty slot, including every newly activated effect and pillar. Unknown/modded obstacle modifier polarity is not established by the Melvor obstacle table; their level-99 effects likewise require independent polarity evidence before use.
  - Switching obstacles refunds nothing. Each previous build of the same obstacle reduces its **item** costs by 4 percentage points, up to 10 builds (`4 × 10 = 40%`). This discount does not reduce GP or Slayer Coins. [Agility, Obstacles](https://wiki.melvoridle.com/w/Agility#Obstacles).
- **Astrology (`melvorD:Astrology`)**:
  - Deterministic Stardust / Golden Stardust upgrades (no RNG rerolls); `randomProductChance` and `flatBaseRandomProductQuantity` directly boost Stardust yields.
- **Township (`melvorD:Township`)**:
  - Real-time tick every `3,600 s` (`1 hour`, `PASSIVE_TICK_LENGTH`); `TICK_LENGTH = 300 s` applies to legacy ticks.
  - Township Shop unlocks all `11` Skilling Outfits + `Skilling_Outfit_Upgrade` (gated by `TownshipTask` counts `20, 40, 60, 80, 95`) and `6` Township pets + cosmetic hats (gated by `TownshipBuilding` counts `1..10`).
- **Alt Magic (`melvorD:Magic`)**: `14` Base Game spells (`2,000 ms` base interval); grants Magic XP and utility outputs (bars, prayer points, gems, GP).
