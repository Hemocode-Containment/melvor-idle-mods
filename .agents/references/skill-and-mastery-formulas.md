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

[Earning Mastery XP](https://wiki.melvoridle.com/w/Mastery#Earning_Mastery_XP) counts mastery actions in the **action's realm**, regardless of the completion goal. For a Melvor action, include eligible Throne of the Herald and Atlas of Discovery actions when those expansions are active. Exclude Abyssal actions, non-mastery recipes, and the level 99 Skill Mastery milestone. Each untrained action contributes one level to the current sum, even if it is still locked. Only the unlocked count depends on which skill-level requirements the player meets.

The wiki's Woodcutting example gives `3,168` maximum mastery levels across both realms. Subtracting `1,188` Abyssal levels leaves `1,980` for Melvor (`20 × 99`). All `20` trees affect Mastery XP when both expansions are loaded, but only the `9` Base Game trees count toward the [Base Game Cape](./completion-mechanics.md).

- **Base Mastery XP per action** (`getBaseMasteryXPToAddForAction(action, interval)`):
  $$\text{BaseMXP} = \frac{\left(\frac{U \cdot C_{\text{total}}}{M_{\text{max}}} + L_{\text{action}} \cdot \frac{N_{\text{total}}}{10}\right) \cdot \frac{\text{interval}}{1000}}{2}$$
  where:
  - $U$ = `totalUnlockedMasteryActionsInRealm` (actions unlocked by player's current skill level in that realm)
  - $C_{\text{total}}$ = sum of current mastery levels across actions in that realm
  - $M_{\text{max}}$ = `trueMaxTotalMasteryLevelInRealm` (`N_total * 99` in the Melvor realm)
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

## Production action mastery thresholds

The pinned [v1.3.1 catalog](../../packages/web/static/catalog.json.gz.b64), `skillTemplates` → skill ID → `masteryLevelBonuses`, specifies `autoScopeToAction` for the following bonuses. Values are percentage points unless noted; they apply to the selected action, not every action in the skill. Add them to other applicable bonuses before the preservation or doubling cap below.

- `melvorD:Smithing`: `skillItemDoublingChance` adds `5` at mastery `10/30/50/70/90`; `skillPreservationChance` adds `5` at `20/40/60/80`. At `99`, add another `10` to each.
- `melvorD:Crafting`, `melvorD:Fletching`, and `melvorD:Herblore`: `skillPreservationChance` adds `0.2` for each level `2–99`, plus another `5` at `99`. The mastery-only total at `99` is `24.6`, before other modifiers and the cap.
- `melvorD:Woodcutting`: `skillItemDoublingChance` adds `5` at each of `10/20/30/40/50/60/70/80/90`; mastery `99` separately adds `−200 ms` to `flatSkillInterval`.
- `melvorD:Cooking`: `successfulCookChance` adds `0.6` for each level `1–99`. `perfectCookChance` adds `5` at each of `10/20/30/40/50/60/70/80/90`, plus `50` at `99`. Mastery `99` also adds `20` to `foodHealingValue`. See the [measured success caps and charge depletion](./cooking-thresholds.md).
- `melvorD:Summoning`: `nonShardSummoningCostReduction` adds `5` at each of `10/20/30/40/50/60/70/80/90`, plus `5` at `99`. `flatSummoningShardCost` adds `−1` at `50` and another `−1` at `99`; `flatBasePrimaryProductQuantity` adds `10` tablets at `99`. These are modifier values, not proof of cost rounding or execution order.

The catalog records thresholds and scopes, not whether the action that reaches a threshold receives the old or new bonus. Split projections at thresholds and leave the boundary action unresolved until independently verified.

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
    - **Dungeons**: [Boss Pets](https://wiki.melvoridle.com/w/Pets#Boss_Pets) roll per clear, not per wave or reward chest. Base Game weights are `350` through Dragons Den, `200` for Volcanic Cave and Infernal Stronghold, and `150` for the four God Dungeons.
    - **Strongholds**: `UndeadStronghold` (`Hades`), `MagicStronghold` (`Caleb`), `DragonStronghold` (`Cindar`), `GodStronghold` (`Maxwell`), `weight: 250` on **Superior clears only**.
- **Deterministic / Other Base Game Pets**:
  - [Pablo](https://wiki.melvoridle.com/w/Pablo) unlocks on the fifth total [Into the Mist](https://wiki.melvoridle.com/w/Into_the_Mist) clear, **not** a `1/5` roll. Four prior clears leave one, not five. [Bone](https://wiki.melvoridle.com/w/Bone) unlocks on the first Impending Darkness clear. Both are thresholds. A clear already counted for another goal advances the same count.
  - **Golden Golbin** (`melvorD:GoldenGolbin`): [42,069 qualifying kills](https://wiki.melvoridle.com/index.php?title=Golden_Golbin&oldid=85595), not a per-kill random roll. Count [Village Golbins](https://wiki.melvoridle.com/index.php?title=Golbin_(monster)&oldid=57744) (`melvorD:Golbin`, not Ranged Golbins) and Raid Golbins. Reaching the threshold in a Raid requires one more Village kill to award the pet. With 42,068 saved Village kills and the pet still missing, the next Village kill either reaches the threshold or triggers the award after a Raid. A scheduled Village kill that brings the known count to 42,069 likewise leaves no further work. Below that, unknown Raid progress can change the remaining count. Do not assume zero Raid kills.
  - `Mark` (`melvorF:Mark`): Achieve Level 4 in all Base Game Summoning Marks.
  - **B** (`melvorF:B`): [Acquiring Pets](https://wiki.melvoridle.com/index.php?title=Pets&oldid=86213#Skill_Pets) lists B as an exception to the skill-level formula. Each automatic hourly Township update rolls `1/120`. Level and building requirements apply to Township **shop** pets. [Township](https://wiki.melvoridle.com/index.php?title=Township&oldid=86296#Seasons) continues hourly updates as seasons change. The seasonal modifiers change production and other stats, not B's chance or the update interval.
    - For an unlocked, created town with a [valid active timer](./township-economy.md#save-reconstruction), the first roll is `ticksLeft / 72,000` hours away. The 120 rolls expected include that first roll, so the mean wait is `ticksLeft / 72,000 + 119` hours, not five days from every import. No population, XP, or tax forecast is needed.
    - A level gained on that same first update adds no time to the wait for B. When another activity may end later, the larger of the two averages does not in general give the expected time to finish both. That calculation needs their joint timing.

## Mastery Tokens (`SkillWithMastery.prototype`, verified live on v1.3.1)

- `masteryTokenChance` (%) = `(totalUnlockedMasteryActionsInRealm(defaultRealm) / 185) * (1 + offItemChance / 100)`.
- `rollForMasteryTokens(rewards, realm)` rolls once per action, independent of the action interval, and grants `1 + flatMasteryTokens` tokens per success.
- Each token is worth `0.1%` of the skill's `baseMasteryPoolCap`, so faster actions at equal mastery level earn more token pool XP per hour.
- `getBaseMasteryPoolCap(realm)` and `getTrueTotalMasteryActionsInRealm(realm)` count every loaded action in the realm. On `example_save.txt` (expansions loaded) Firemaking reports `11` actions and a `5,500,000` cap, while only `9` of those logs are base game, so snapshots must not use the realm total as the base-game action count.
