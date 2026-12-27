# Combat, Drops & Special Item Sources (Melvor Idle v1.3.1 Base Game)

Read this file when simulating combat TTK, idle-safety thresholds, Slayer/Dungeon/Stronghold clears, or rare/special Base Game item acquisition.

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
  - Gatekeeper clears (`Into_the_Mist`, `Impending_Darkness`, initial God Dungeon unlocks) can be flagged as manual/active clears when below idle-safe DR.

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
