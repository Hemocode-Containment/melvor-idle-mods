# Summoning Reference (Melvor Idle v1.3.1)

Read this file when planning Summoning tablet crafting, shard budgeting, mark unlocking, or synergy XP loops.

## Familiars: Unlock Levels, Source Skills & Non-Shard Categories

| Familiar | Summoning Level | Source Skill | Non-Shard Ingredient Category |
| --- | --- | --- | --- |
| `Ent` | 1 | Woodcutting | Logs |
| `Mole` | 5 | Mining | Ores |
| `Octopus` | 15 | Fishing | Raw / cooked fish |
| `Pig` | 25 | Cooking | Cooked food |
| `Crow` | 35 | Runecrafting | Runes |
| `Leprechaun` | 45 | Thieving | Thieving / utility items |
| `Monkey` | 55 | Crafting | Crafting items (leather, jewelry, dragonhide) |
| `Yak` | 65 | Defence (Combat) | Defensive armour / shields |
| `Salamander` | 65 | Smithing | Metal bars / smithing outputs |
| `Bear` | 80 (Tier 3) | Herblore | Herbs directly |
| `Devil` | 90 (Tier 3) | Firemaking | Logs |

- **Mark unlock rule**: After discovering Mark 1 of a familiar, craft at least **1** batch of its tablets to unlock further mark drops for that familiar.

## Summoning Shards & Crafting Costs

- **Shard colors**: `Green`, `Red`, `Blue`, `Silver`, `Gold`, `Black`.
- **Base shop price**: `200 GP` per shard.
- **Base craft output**: `25` tablets per craft (increased by tablet Mastery, Skillcape, Necromancer gear, and potions).
- **Non-shard quantity scaling**: Inversely proportional to the chosen item's GP sell value ($\text{Qty} \approx \text{Target GP} / \text{Sell Value}$), capped around `50` items per craft before Mastery reductions.
- **Tier 3 `Bear` & `Devil` shard cost**: `10` Green + `8` Silver + `6` Black Shards per craft.
- **Bear herb quantities (base)**: `50` Garum / Sourweed / Mantalyme, `25` Lemontyle, `12` Oxilyme, `6` Poraxx, `4` Pigtayle, or `3` Barrentoe.

## Recipe Inputs (Melvor Idle v1.3.1)

- **Authoritative base list**: [Module:GameData/data revision 86471](https://wiki.melvoridle.com/index.php?title=Module:GameData/data&oldid=86471) (`gameVersion: "1.3.1"`, `fileVersion: "12094"`) provides all 20 full-base recipes and their `nonShardItemCosts` (205 alternatives). All option prices match the committed catalog's item `sellsForGp`; official client build 12097 confirms the formulas below (`summoning.js`, `artisanSkill.js`, `skill.js`).
- **Neutral quantities**: Target 1,000 GP per batch divided by `max(20, item.sellsForGp)`, rounded up, floored at 1. Changes to `25` tablets per craft come from Mastery, Skillcape, potions and gear, not the base recipe.
- **Alternative selection**: Each recipe chooses **one** non-shard option per batch; fixed shard costs are also part of the recipe. `Leprechaun` has no item alternatives and costs `1,000 GP`; `Cyclops` also has no item alternatives and costs `1,000 Slayer Coins`. Their fixed currencies are separate from shard `itemCosts`. `Monkey` has 20 ring alternatives (`Silver_Topaz_Ring` starts at 6).
- **Unresolved preservation scope:** The [general preservation page](https://wiki.melvoridle.com/w/Preservation_Chance) says resource preservation creates items “at no cost,” but does not explicitly distinguish GP or Slayer Coins from item costs. The recipe data establishes separate currency costs, not whether a successful preservation roll prevents their deduction. Do not treat either always charging or preserving currencies as verified. Compare a preserved and an unpreserved Leprechaun and Cyclops action with the same modifiers, recording shard and currency deltas. An authoritative v1.3.1 cost-consumption implementation could also resolve this without a live session.
- **Reductions when crafting**: Generic `skillCostReduction` and `nonShardSummoningCostReduction` apply to non-shard items and currencies (Summoning caps combined reduction at 80%); generic reduction applies to shards. `Salamander` ignores non-shard item reduction when `disableSalamanderItemReduction` is active. Mastery gives +5% at levels 10–90 and +5% at 99 (non-shard only); level 50 and 99 each give -1 shard, and Mastery Pool 25%/95% give -1 shard for tiers 1+2 / tier 3. Apply percentage to the **unrounded** base price-derived quantity, `ceil`, subtract flat cost (shards only), floor at 1. Capture/catalog stores neutral inputs and applies character reductions at use, not capture.

## XP Formula & Key Skilling Synergies

- **Usage XP**: Most Summoning XP comes from *using* tablets rather than crafting them:
  $$\text{XP per action} = \frac{\text{Action Time} \times \text{Required Level} \times 10}{\text{Required Level} + 10}$$
  - Example multipliers (`L * 10 / (L + 10)`): Lv 5 `Mole` = `3.33`, Lv 35 `Crow` = `7.78`, Lv 65 `Salamander` = `8.67`, Lv 80 `Bear` = `8.89`.
- **Key skilling synergies**:
  - `Ent + Bear` (Woodcutting + Bird Nest Potion): `+1` minimum Bird Nest per action.
  - `Crow + Bear` (Runecrafting + Elemental Potion): chance for random Combination Runes.
  - `Pig + Octopus` (Fishing): `+75%` chance for 1 cooked fish.
  - `Pig + Monkey` (Crafting): costs one fewer Dragonhide, minimum one. The unlocked, equipped synergy consumes one charge from each familiar in addition to the usual Crafting familiar charge. Sources: [Monkey synergies](https://wiki.melvoridle.com/w/Monkey#Synergies), [Synergy](https://wiki.melvoridle.com/w/Synergy).
  - `Pig + Mole` (active Cooking): success is capped at `75%`. Each failed attempt grants `100` Coal Ore, including failures on non-fish recipes.
  - `Pig + Devil` (Firemaking / Cooking): Mastery XP boost.
  - `Mole + Crow` (Mining): `2x` Rune Essence.
  - `Mole + Devil` (Firemaking): `+10%` chance for a Diamond per action.
  - `Leprechaun + Monkey` (Thieving): common drops that sell for GP are sold automatically for `15x` base sale price; NPC and area uniques are not. Doubling does not add to this GP, and global GP modifiers exclude item sales. No Stealth or GP% bonus (the `Leprechaun` familiar alone gives `+50` GP from Thieving). Sources: wiki `Leprechaun` synergy table, `Money_Making/Thieving_with_Leprechaun_+_Monkey_Synergy`.
  - `Leprechaun + Devil` (Thieving): `50%` for `+100% GP`, `35%` for `4x` items, `15%` for no items or GP. No Stealth bonus.
  - `Crow + Devil` (Runecrafting): `+10` Fire Runes per elemental craft.
  - `Centaur + Cyclops` (Ranged Slayer): `+10%` of Ranged Max Hit added to Min Hit.

## Pig + Mole: Active Cooking

- [Pig, Synergies](https://wiki.melvoridle.com/w/Pig#Synergies) lists Summoning 25, Mole Mark Level 3, and Pig Mark Level 2. Both familiars must be equipped. In the [synthetic controls](./cooking-thresholds.md), an already-equipped, marked pair was active at Summoning level 1; this does not establish normal acquisition eligibility. The [v1.3.1 synergy data](https://wiki.melvoridle.com/index.php?title=Module:GameData/data&oldid=86471) for `melvorF:Mole` and `melvorF:Pig` sets `cookingSuccessCap: -25`, `flatCoalGainedOnCookingFailure: 100`, and `consumesOn: CookingAction` without a success or recipe filter.
- [Cooking, Success & Failure](https://wiki.melvoridle.com/w/Cooking#Success_&_Failure) gives `70%` base success and `+0.6` percentage points per recipe Mastery level. With this pair active, take the lower of the modified chance and `100% - 25% = 75%`. For example, Mastery 1 gives `70.6%`, not `75%`. [Shrimp controls](./cooking-thresholds.md) observed the cap, coal and tablet payouts with and without charged gloves. [Passive Cooking](https://wiki.melvoridle.com/w/Cooking#Passive_Cooking) always succeeds, even with this pair.
- For success probability `p`, successful attempts yield food. A failure gives `1` Cooking XP and no burnt item ([Unlisted Items, Cooking](https://wiki.melvoridle.com/w/Unlisted_Items#Cooking)). Expected base Cooking XP per attempt is `p × recipe XP + (1 − p) × 1`, before [skill XP modifiers](./skill-and-mastery-formulas.md#skill-xp-formula-skillprototypemodifyxp). Ingredients are lost unless preserved. With the pair active, expected Coal Ore per attempt is `100 × (1 − p)`, independent of food quantity, doubling, and perfect cooks. Without the pair, the failure grants no Coal Ore.
- [Summoning, Using Familiars](https://wiki.melvoridle.com/w/Summoning#Using_Familiars) and [Synergy](https://wiki.melvoridle.com/w/Synergy) specify one charge for the associated skill and one extra charge from each familiar on a matching action. Each active attempt therefore uses `2` Pig and `1` Mole before Summoning charge preservation, even on success. Both use the same action time in the usage XP formula above. Pig's `+10%` Cooking resource preservation applies to ingredients, not tablets.
