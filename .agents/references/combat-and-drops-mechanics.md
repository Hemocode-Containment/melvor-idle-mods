# Combat, Drops & Special Item Sources (Melvor Idle v1.3.1 Base Game)

Read this file when simulating combat TTK, idle-safety thresholds, Slayer/Dungeon/Stronghold clears, or rare/special Base Game item acquisition.

## Attack styles and hidden levels

The wiki's [v1.3.1 data, revision 86471](https://wiki.melvoridle.com/index.php?title=Module:GameData/data&oldid=86471) (`_dataVersion.fileVersion = 12094`, `attackStyles[].modifiers.flatHiddenSkillLevel` and `experienceGain`) gives **+6** to Attack for Stab, Strength for Slash, Defence for Block, and Magic for Magic. Each awards its skill alone at ratio 4. Defensive casting instead splits both the bonus (+3 Magic, +3 Defence) and XP (2 each); a loadout awarding only Magic XP uses Magic, not Defensive. Rapid gives `flatAttackInterval = -400` ms and no hidden levels. [Melee § Attack Styles](https://wiki.melvoridle.com/index.php?title=Melee&oldid=85735#Attack_Styles) distinguishes these stat bonuses from equipment requirements.

[Combat § Hidden Skill Levels](https://wiki.melvoridle.com/index.php?title=Combat&oldid=87053#Hidden_Skill_Levels) adds hidden levels to the visible level, even at the cap. Thus a level-99 skill with no other bonuses contributes 105 when its +6 style is selected. Apply this once, before the following calculations in the same [Combat mechanics reference](https://wiki.melvoridle.com/index.php?title=Combat&oldid=87053):

- **Accuracy Rating:** Stab raises effective Attack; Magic raises effective Magic. The `+9` in `(level + 9) × (attack bonus + 64)` is separate. Slash and Block use their own equipment bonuses but do not add hidden Attack.
- **Max Hit:** Slash raises effective Strength in the melee formula. Magic raises the effective level in `1 + (level + 1) / 200` for standard spells, not fixed-damage Ancient Magicks. Apply this factor when comparing spell damage as well as when calculating the chosen spell's hit.
- **Evasion Rating:** Block raises Defence for melee and ranged evasion. Both Block and Magic affect magic evasion: use the respective boosted level in `floor(0.3 × Defence + 0.7 × Magic)` before calculating the rating, not a flat increase to the result.

## Combat XP awards and level crossings

- [Combat § Gaining Experience](https://wiki.melvoridle.com/w/Combat#Gaining_Experience) and the [skill XP formulas](./skill-and-mastery-formulas.md#skill-xp-formula-skillprototypemodifyxp) give `damage / 10 × 4` for an ordinary single-skill style and `damage / 10 × 1.33` for Hitpoints before bonuses. [Combat § Calculating Damage Dealt](https://wiki.melvoridle.com/w/Combat#Calculating_Damage_Dealt) distinguishes the roll from damage after modifiers. Reflect does not earn XP.
- [Standard unarmed Stab controls](./combat-xp-observations.md) on a [synthetic Plant fight](../../fixtures/saves/stab-plant-boundary.txt) establish that the final award uses damage **applied**, not the uncapped roll. Starting at 1,153.6 Attack XP, 1 damage reaches exactly 1,154 and leaves Attack at 9. Another damaging hit can earn level 10 before the kill. The [strict threshold](./bank-and-progression.md#xp--mastery-level-curve) applies after each award. Adding twenty awards for 1 damage did not produce the same saved XP as adding one for 20.
- **Untimed deduction for one fresh Plant:** If unboosted Stab alone removes all 20 HP, without healing, the positive applied hits are an ordered partition of 20. Misses add nothing. For each damage total `d` from 1 to 20, consider every last hit `h` from 1 to `d`. Add `(h / 10) × ratio` to the lower and upper XP totals for `d − h`, starting both bounds at the saved XP. Take the minimum and maximum over these alternatives. Addition is monotone, so this encloses all per-hit sums without assuming any hit sequence is likely or even attainable. A lower bound above the next level's table value proves the crossing **by** the end of this kill; an upper bound at or below it rules the crossing out. A straddling interval cannot decide it. For example, starting at 1,146, one 20-damage hit ends at 1,154 but twenty 1-damage hits can end above it.
- A bound conditional on finishing a kill does not establish idle safety, upkeep, the last hit's time or a number of repeats. Mean DPS, damage shares, task mixes, and XP from expected loot grinds are rate diagnostics, not an ordered award stream. Do not turn them into fractional level unlocks, transfer excess melee XP to another skill, or round an expected fight count into a guaranteed award. A timed projection needs the sequence and distribution of damage, assists, healing and costs through the crossing.

## Player maximum HP

- [Finn, the Cat § Effect](https://wiki.melvoridle.com/index.php?title=Finn,_the_Cat&oldid=47215) gives +10 maximum HP. In the [v1.3.1 data, revision 86471](https://wiki.melvoridle.com/index.php?title=Module:GameData/data&oldid=86471), `pets[melvorD:FinnTheCat].modifiers.flatMaxHitpoints` is `1`. Thus one raw flat unit contributes 10 HP, consistent with the [combat scale](./skill-and-mastery-formulas.md) and the [Dragonfire Shield § Modifiers](https://wiki.melvoridle.com/index.php?title=Dragonfire_Shield&oldid=58535) (+30 HP for `flatMaxHitpoints: 3` in the [tracked catalog](../../packages/web/static/catalog.json.gz.b64), `allItemModifiers.melvorD:Dragonfire_Shield`).
- [Zon § Effect](https://wiki.melvoridle.com/index.php?title=Zon&oldid=86438) gives +3% maximum HP (`pets[melvorItA:Zon].modifiers.maxHitpoints = 3` in the same data). This is one percentage bonus, not a second bonus on the already increased maximum.
- **Deduction:** The [controlled level-99 Standard character](./bleed-observations.md) had 990 HP. With just Finn this becomes 1,000 HP, or 1,030 with Finn and the shield. A virtual fight replaces the active equipment. Start with the level's unmodified HP, then count the retained passives and selected equipment once. Do not add them to the displayed maximum. At Auto Eat III without threshold modifiers, the three thresholds are 396, 400, and 412 HP.
- **Controlled Standard observations:** [HP controls](./hp-observations.md) support `max(10, floor(10 × (level + flat) × (100 + percent) / 100))` for the tested states. At level 99 the shield and Zon give `1,020 × 1.03 = 1,050.6`, truncated to 1,050; Zon alone gives 1,019. Level-10 penalties support a 10 HP floor. The controls do not resolve percentage ordering at that floor or all possible modifiers and modes.
- **Reconstruction limitation:** The recorded web snapshots cap the tested level-100 HP at its level-99 value and omit the tested level-10 penalties. Do not certify borderline safety or HP-dependent upkeep from those snapshots until corrected.

## Passive healing and food

[Hardcore, revision 83379](https://wiki.melvoridle.com/index.php?title=Hardcore&oldid=83379) has **no passive HP regeneration**. This removes both the healing credit against food and the [GP paid on HP regenerated](./combat-gp.md). It does not remove lifesteal or establish whether a prayer charges on a timer without healing.

[Hitpoints, revision 79501](https://wiki.melvoridle.com/index.php?title=Hitpoints&oldid=79501) gives the default 10-second heal as `floor((maximum HP / 100 + flat bonus) × (1 + percentage bonus / 100))`. At a constant 990 HP without bonuses, this gives 9 HP per tick, not 9.9. [Slayer Areas, revision 86389](https://wiki.melvoridle.com/index.php?title=Slayer_Areas&oldid=86389#Area_Effects) lists −100% regeneration in the Desolate Plains. Negation reduces the penalty by percentage points, at most to zero. With 50% negation the same player gets 4 HP per tick.

These are per-tick values. The sustained food rate averages ticks over combat and respawn, capped by damage left after lifesteal. It does not establish tick phase, overhealing on individual ticks, bonuses absent from the snapshot, or the distribution of maximum HP at each tick during Affliction.

## Combat Rate & Idle-Safety Formulas (`Character`, `Player`, `CombatManager`)

- **Attack interval (`computeAttackInterval`)**: `roundToTickInterval(modifyAttackInterval(equipmentStats.attackSpeed || 4000))`, clamped `>= 250 ms`.
- **Hit chance (`computeHitchance`)**:
  - If target has `protection !== 0`: `100 - protection`%.
  - Else if `accuracy < targetEvasion`: `(0.5 * accuracy / targetEvasion) * 100`%.
  - Else: `(1 - 0.5 * targetEvasion / accuracy) * 100`%.
- **Combat Triangle (`Player.applyTriangleToDamage`, `Player.modifyResistance`)**: only player attacks use `damageModifier[playerType][enemyType]`. For enemy attacks, multiply player resistance by `reductionModifier[playerType][enemyType]`, clamp to the damage type's cap, and keep fractional resistance until `Character.modifyAttackDamage` rounds each final hit down.
- **Idle-Safe Auto-Eat Threshold (`Player`)**:
  - `autoEatThreshold = maxHitpoints * Math.min(100, autoEatThreshold%) / 100` (`20%` / `30%` / `40%` for Auto-Eat I / II / III).
  - Sustained idle safety requires `floor(enemyMaxHit * (1 - DR / 100)) <= autoEatThreshold` (accounting for enemy stun/sleep/freeze damage multipliers and bleed/burn DoT).
  - [Food § Auto Eat, revision 86816](https://wiki.melvoridle.com/index.php?title=Food&oldid=86816#Auto_Eat) lists threshold / efficiency / heal-to percentages of 20/60/40, 30/80/60 and 40/100/80. Auto Eat works while stunned or asleep and does not reset attacks. It requires selected, equipped food; changing stacks on depletion requires Cooking Upgrade 2. A bank balance alone is not a healing setup.
  - [Controlled Auto Eat III trials](./hp-observations.md) triggered at integer HP equal to the threshold and at 407 below the fractional threshold 407.6, but not at 408. Whole Sharks healed until reaching the 80% target, with the final heal capped at maximum HP. These trials do not resolve fractional remaining HP, fractional target rounding, or event order within a multi-hit attack.
  - [Controlled dungeon first clears](./dungeon-controls.md) recorded Auto Eat between separate Malcs Claws strikes and Prat Volley hits. The Monarch wake-boundary controls establish the damage and wake ordering for the specified 2600 / 3000 ms single-attack schedule; Trio timing and other schedules remain unverified. One controlled clear does not establish repeat idle safety.
  - [Manual Eating](https://wiki.melvoridle.com/index.php?title=Food&oldid=86816#Manual_Eating) resets the player's attack and can prolong stun or sleep. Permission to attempt a manual gatekeeper is not evidence for a survivable sequence or its duration. A first clear needs its own verified action sequence; it cannot authorize repeated farming.
  - [Malcs](https://wiki.melvoridle.com/w/Malcs,_the_Guardian_of_Melvor) selects Razor-Sharp Claws 70% and Dragonbreath 30%, leaving no normal attack. Its two 520-damage Claws strikes are separate. [Miolite Trio](https://wiki.melvoridle.com/w/Miolite_Trio) applies Sleep on Spores; [Sleep](https://wiki.melvoridle.com/w/Sleep) increases incoming hit damage by 20%, not the 30% Stun bonus. Conservatively include the bonus except for the documented Monarch schedule.
  - The [controlled damage callbacks](./bleed-observations.md) establish synchronous Auto Eat between explicitly invoked callbacks, but not scheduling of naturally simultaneous damage events. Use a conservative combined bound for sequences and simultaneous damage, or leave the setup unresolved. Captured attack summaries are approximations, not proof of an omitted special's damage or effects.
  - [Damage Reduction Potion](https://wiki.melvoridle.com/w/Damage_Reduction_Potion) consumes a charge when attacked by a non-stunned monster; charging it per player attack underprices upkeep. Curses, auroras, prayer, food, ammunition and tablets also require individually priced, sustainable inputs. No manual first-clear sequence or its duration is verified by these references.

## Slayer, Dungeons & Strongholds

- **Slayer Area XP**: `enemy.maxHitpoints / 10 / 2` per kill in Slayer Areas; Slayer Task adds `enemy.maxHitpoints / 10` per kill.
- **Slayer Task Currency (`rewardSlayerTaskCurrency`)**: `(enemy.maxHitpoints / 10 * category.percent) / 10 + styleLevelBonus * combatLevel`. The **enemy's** attack type selects the flat bonus. The task-specific `currencyGainFromSlayerTasks` adds to the currency's general gain percentage. `addCurrency` rounds the modified amount down per kill.
- **Dungeons (`increaseDungeonProgress`)**:
  - Clearing all monsters rolls `lootDoublingChance` (`2x` dungeon chest/rewards) and awards `oneTimeReward` (e.g., `Fire_Cape` / `Infernal_Cape` / God Dungeon upgrades) on first clear.
  - `Into_the_Mist` (`melvorF:Into_the_Mist`) has `fixedPetClears: true` (`weight: 5`, guaranteed `Pablo` on 5th clear) and disables `autoRestartDungeon`.
  - `Impending_Darkness` (`melvorF:Impending_Darkness`): `weight: 1` (`Bone` pet on 1st clear) and `dungeon.event.itemRewards` awards `Shield_Of_Melee_Power`, `Shield_Of_Ranged_Power`, `Shield_Of_Magic_Power`, `Ring_Of_Power`, and `Impending_Darkness` across clears.
- **Strongholds (`increaseStrongholdProgress`)**:
  - Tiers: `Standard`, `Augmented`, `Superior`.
  - A successful tier reward roll gives all items in that tier's reward list together. The required items for `Augmented` come from `Standard`, and those for `Superior` come from `Augmented`.
  - Stronghold pets (`Hades`, `Caleb`, `Cindar`, `Maxwell`, `weight: 250`) **only roll on `Superior` tier**.

## Global Rare & Special Base Game Items (All `1,281` Items Covered)

- **Shop Charged Gloves**: `Cooking_Gloves`, `Mining_Gloves`, `Smithing_Gloves`, `Gem_Gloves`, `Thieving_Gloves` live under `ShopPurchase.contains.itemCharges`.
- **`Signet_Ring_Half_A` (`melvorD:Signet_Ring_Half_A`)**: `Skill.rareDrops` (`altItem` when `allowSignetDrops > 0`, i.e., `Gold_Topaz_Ring` equipped); base `%` chance scales linearly with skill level (`level * 0.0000060606...%`, i.e., `level / 16,500,000` probability per action, modified by `offItemChance`).
- **`Signet_Ring_Half_B` (`melvorD:Signet_Ring_Half_B`)**: `CombatManager.dropSignetHalfB`: `(monster.combatLevel / 5000)%` = `monster.combatLevel / 500,000` probability per normal-damage kill while `allowSignetDrops > 0`.
- **`Circlet_of_Rhaelyx` & `Jewel_of_Rhaelyx`**: `Skill.rareDrops` (`TotalMasteryScaling`: `0.00001%` base `+ 4e-8 * totalMastery` up to `0.001%` = `1/100,000`). Combine into `Crown_of_Rhaelyx` (`+10%` preservation, `+15%` when charged with `Charge_Stone_of_Rhaelyx`, itself crafted from `Mysterious_Stone` — a separate `0.025%` = `1/4,000` rare drop).
- **`Clue_Chasers_Insignia` (`melvorD:Clue_Chasers_Insignia`)**: Bank Tab `0` slot `0`–`5` ordered arrangement (`Maple_Logs`, `Redwood_Logs`, `Raw_Swordfish`, `Raw_Crab`, `Herring`, `Burnt_Cave_Fish`); grants `+10%` `offItemChance` (Global Rare Items, Mastery Tokens, Bird Nests, Gems, Coal).
- **Multi-Item Chest / Drop-Table Coupon-Collector**: For a chest/table containing $k$ needed items with draw probabilities $p_1, \dots, p_k$ per open, expected opens to collect all $k$ equals the exact inclusion-exclusion expectation $\sum_{\emptyset \ne S \subseteq \{1..k\}} (-1)^{|S|-1} / \sum_{i \in S} p_i$ (or Poissonized numerical integral $\int_0^\infty (1 - \prod_{i=1}^k (1 - e^{-p_i t}))\,dt$, which scales to arbitrary $k$ in $O(k)$ time per quadrature point).
