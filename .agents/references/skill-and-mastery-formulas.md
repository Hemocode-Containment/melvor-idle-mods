# Skill XP, Mastery, Preservation, Doubling & Pet Formulas (Melvor Idle v1.3.1)

Read this file when estimating action intervals, XP/hr, Mastery XP/hr, Mastery Pool allocation, preservation/doubling yields, or Pet drop expectations.

## Action Interval Formula (`Skill.prototype.modifyInterval`)

1. Start from base action `interval` (ms).
2. Apply percentage interval modifier: `interval *= 1 + percentModifier / 100`.
3. Apply flat interval modifier (ms): `interval += flatModifier`.
4. If `game.modifiers.halveSkillInterval > 0`: `interval /= 2`.
5. Round down to `50 ms` tick (`TICK_INTERVAL`): `Math.floor(interval / 50) * 50`.
6. Clamp floor: `Math.max(interval, 250)` (minimum `250 ms` = `5` ticks).

## Skill XP Formula (`Skill.prototype.modifyXP`)

- `xp = baseXP * (1 + getXPModifier(action) / 100)` (halved if `halveSkillXP > 0`).
- **Combat XP (`Player.prototype.rewardXPAndPetsForDamage`)**:
  - `damageDealt = damage / numberMultiplier` (`numberMultiplier === 10`).
  - Active `attackStyle.experienceGain` grants `gain.ratio * damageDealt` to each listed combat skill.
  - Hitpoints gains `damageDealt * 1.33`.
  - Prayer gains `(sum(prayer.pointsPerPlayer) / 3) * damageDealt` (only when `attackCount === 1`).

## Mastery XP & Mastery Pool Formulas (`SkillWithMastery.prototype`)

- **Base Mastery XP per action** (`getBaseMasteryXPToAddForAction(action, interval)`):
  $$\text{BaseMXP} = \frac{\left(\frac{U \cdot C_{\text{total}}}{M_{\text{max}}} + L_{\text{action}} \cdot \frac{N_{\text{total}}}{10}\right) \cdot \frac{\text{interval}}{1000}}{2}$$
  where:
  - $U$ = `totalUnlockedMasteryActionsInRealm` (actions unlocked by player's current skill level in that realm)
  - $C_{\text{total}}$ = sum of current mastery levels across actions in that realm
  - $M_{\text{max}}$ = `trueMaxTotalMasteryLevelInRealm` (`N_total * 99` in Base Game)
  - $N_{\text{total}}$ = `trueTotalMasteryActionsInRealm`
  - $L_{\text{action}}$ = current mastery level (`1`–`99`) of `action`
  - $\text{interval}$ = `this.masteryModifiedInterval` (ms), **not** always the modified action cycle time:
    - **Fixed `masteryModifiedInterval` (8 artisan skills)**: interval reductions speed up Mastery XP/hr directly because per-action Mastery XP stays fixed (`Firemaking`: `activeRecipe.baseInterval * 0.6`, `Cooking`: `activeRecipe.baseInterval * 0.85`, `Smithing`: `1700 ms`, `Fletching`: `1300 ms`, `Crafting`: `1650 ms`, `Runecrafting`: `1700 ms`, `Herblore`: `1700 ms`, `Summoning`: `4850 ms`).
    - **Dynamic `masteryModifiedInterval` (6 gathering/utility skills)**: passes `this.actionInterval` or `this.currentActionInterval` (`Woodcutting`, `Fishing`, `Mining`, `Thieving`, `Agility`, `Astrology`). Note that `Mining` rock respawn downtime and `Thieving` stun time are not part of `actionInterval`, so reducing stuns or rock depletion directly accelerates Mastery XP/hr.
    - Note `Skill.baseInterval`: `Mining` (`3000 ms`), `Thieving` (`3000 ms`), `Crafting` (`3000 ms`), `Smithing` (`2000 ms`), `Fletching` (`2000 ms`), `Runecrafting` (`2000 ms`), `Herblore` (`2000 ms`), and `Summoning` (`5000 ms`) store `baseInterval` on the skill object rather than individual actions.
- **Modified Mastery XP**:
  - Multiplied by `(1 + masteryXPModifier / 100)` (includes `melvorD:masteryXP` plus active Astrology `masteryXPConstellations * maxValueModifiers`; halved if `halveMasteryXP > 0`).
- **Mastery Pool allocation**:
  - Skill level `< 99`: `xpToAdd / 4` (`25%`) added to Mastery Pool.
  - Skill level `>= 99`: `xpToAdd / 2` (`50%`) added to Mastery Pool.
- **Mastery Pool Cap**:
  - Base cap: `trueTotalMasteryActionsInRealm * 500,000`.
  - Effective cap: `Math.floor(baseCap * (100 + game.modifiers.masteryPoolCap) / 100)`.
  - Mastery Pool Checkpoints: `10%`, `25%`, `50%`, `95%` of base pool cap.
- **Hidden `Saki` Pet (`melvorF:Saki`)**:
  - Unlocked automatically when any `toStrang` mastery skill action exceeds `exp.levelToXP(120)` mastery XP (`104,273,167 XP`).

## Preservation & Doubling (`SkillWithMastery.prototype`)

- **Preservation chance**: `clampValue(skillPreservationChance + bypassGlobalPreservationChance, 0, 80 + skillPreservationCap)`.
  - Expected input consumption factor per action: `1 - preservationChance / 100`.
- **Doubling chance**: `clampValue(globalItemDoublingChance + skillItemDoublingChance, 0, 100)`.
  - Expected output multiplier per action: `1 + doublingChance / 100` (applies to primary outputs before non-doubling flat bonuses).

## Pet Drop Formulas (`PetManager.prototype`)

- **Standard Skill Pets** (`rollForSkillPet`):
  - Per-action probability (%):
    $$P\% = \frac{(\text{interval} / 1000) \cdot \text{virtualLevel}}{250{,}000} \cdot \left(1 + \frac{\text{skillPetLocationChance}}{100}\right)$$
  - Expected actions to unlock: `100 / P% = 25,000,000 / ((interval / 1000) * virtualLevel * (1 + skillPetLocationChance / 100))`.
  - **Special scaling (`scaleChanceWithMasteryPool: true`)**: `Ty` (`melvorD:Ty`) multiplies `interval` by `(1 + masteryPoolProgress / 100)` before calling `rollForSkillPet`.
  - **Farming Pet (`melvorD:LarryTheLonelyLizard`)**: `Farming.plantPlot` sets `plot.growthTime = interval / 1000` (in seconds), and `harvestPlot` passes `plot.growthTime` to `rollForPets`, yielding `((growthSec * virtualLevel) / 25,000,000) * (1 + skillPetLocationChance / 100)`% per plot harvest (also scaled by `masteryPoolProgress` if `scaleChanceWithMasteryPool` is true).
  - **Combat Skill Pets** (`Bruce`, `LilRon`, `Leonardo`, `FinnTheCat`, `Marahute`, `Salem`, `Monkey`, `Asura`): rolled per player damaging attack using `timers.act.maxTicks * 50` as `interval`. `Monkey` (`Prayer`) rolls only when active prayers consume points (`attackCount === 1`); `Asura` (`Slayer`) rolls only while `onSlayerTask`.
- **Fixed-Weight Pets (`rollForPet`: Dungeons, Monsters, Slayer Areas, Strongholds)**:
  - Per-clear/kill probability: `1 / weight` (expected clears/kills = `weight`):
    - **Slayer Areas**: `Peri` (`Perilous_Peaks`, `weight: 7500`), `Otto` (`Dark_Waters`, `weight: 7500`).
    - **Dungeons**: Base Game dungeons (`weight: 350` early/mid, `200` Volcanic Cave & Infernal Stronghold, `150` Air/Water/Earth/Fire God Dungeons, `5` Into the Mist, `1` Impending Darkness).
    - **Strongholds**: `UndeadStronghold` (`Hades`), `MagicStronghold` (`Caleb`), `DragonStronghold` (`Cindar`), `GodStronghold` (`Maxwell`), `weight: 250`.
- **Deterministic / Other Base Game Pets**:
  - **Golden Golbin** (`melvorD:GoldenGolbin`): 42,069 kills, not a per-kill random roll. Count Village Golbins (not Ranged Golbins) and Raid Golbins. If the threshold is reached during a Raid, kill one more Village Golbin to receive the pet. For a Village-only route below the threshold, subtract qualifying kills already made and credited future kills from 42,069, flooring at zero. [Golden Golbin, acquisition](https://wiki.melvoridle.com/w/Golden_Golbin).
  - `Mark` (`melvorF:Mark`): Achieve Level 4 in all Base Game Summoning Marks.
  - `B` (`melvorF:B`): Township tick roll (`1 / (oneDayInTicks * 5)` per tick = 5 days expected).

## Mastery Tokens (`SkillWithMastery.prototype`, verified live on v1.3.1)

- `masteryTokenChance` (%) = `(totalUnlockedMasteryActionsInRealm(defaultRealm) / 185) * (1 + offItemChance / 100)`.
- `rollForMasteryTokens(rewards, realm)` rolls once per action, independent of the action interval, and grants `1 + flatMasteryTokens` tokens per success.
- Each token is worth `0.1%` of the skill's `baseMasteryPoolCap`, so faster actions at equal mastery level earn more token pool XP per hour.
- `getBaseMasteryPoolCap(realm)` and `getTrueTotalMasteryActionsInRealm(realm)` count every loaded action in the realm. On `example_save.txt` (expansions loaded) Firemaking reports `11` actions and a `5,500,000` cap, while only `9` of those logs are base game, so snapshots must not use the realm total as the base-game action count.
