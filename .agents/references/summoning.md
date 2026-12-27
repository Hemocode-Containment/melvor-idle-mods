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

## XP Formula & Key Skilling Synergies

- **Usage XP**: Most Summoning XP comes from *using* tablets rather than crafting them:
  $$\text{XP per action} = \frac{\text{Action Time} \times \text{Required Level} \times 10}{\text{Required Level} + 10}$$
  - Example multipliers (`L * 10 / (L + 10)`): Lv 5 `Mole` = `3.33`, Lv 35 `Crow` = `7.78`, Lv 65 `Salamander` = `8.67`, Lv 80 `Bear` = `8.89`.
- **Key skilling synergies**:
  - `Ent + Bear` (Woodcutting + Bird Nest Potion): `+1` minimum Bird Nest per action.
  - `Crow + Bear` (Runecrafting + Elemental Potion): chance for random Combination Runes.
  - `Pig + Octopus` (Fishing): `+75%` chance for 1 cooked fish.
  - `Pig + Mole` (Cooking): `75%` cooking success cap; burnt fish grant `100` Coal Ore.
  - `Pig + Devil` (Firemaking / Cooking): Mastery XP boost.
  - `Mole + Crow` (Mining): `2x` Rune Essence.
  - `Mole + Devil` (Firemaking): `+10%` chance for a Diamond per action.
  - `Leprechaun + Monkey` (Thieving): common drops that sell for GP are sold automatically for `15x` base sale price; NPC and area uniques are not. Doubling does not add to this GP, and global GP modifiers exclude item sales. No Stealth or GP% bonus (the `Leprechaun` familiar alone gives `+50` GP from Thieving). Sources: wiki `Leprechaun` synergy table, `Money_Making/Thieving_with_Leprechaun_+_Monkey_Synergy`.
  - `Leprechaun + Devil` (Thieving): `50%` for `+100% GP`, `35%` for `4x` items, `15%` for no items or GP. No Stealth bonus.
  - `Crow + Devil` (Runecrafting): `+10` Fire Runes per elemental craft.
  - `Centaur + Cyclops` (Ranged Slayer): `+10%` of Ranged Max Hit added to Min Hit.
