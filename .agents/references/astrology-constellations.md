# Base Game Astrology Constellations (Melvor Idle v1.3.1)

Verified live from `game.astrology.actions.allObjects` (`melvorF` namespace). Each constellation has 3 standard slots (Stardust, max `8` ranks, rank costs `10`→`1,280` doubling) and 3 unique slots (Golden Stardust, max `5` ranks, costs `50`→`800`). Standard slots unlock at constellation Mastery `1`/`40`/`80`; unique slots at `20`/`60`/`99`. Every value below is per rank.

| Constellation (Lv) | Skills | Std 0 (M1) | Std 1 (M40) | Std 2 (M80) | Uni 0 (M20) | Uni 1 (M60) | Uni 2 (M99) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Deedree (1) | Woodcutting, Farming | `+1%` skill XP (both) | `+1%` mastery XP (both) | `+1%` doubling (both) | `+1%` Bird Nest (Woodcutting) | `+1%` base primary qty (Farming) | `+1%` Stardust from Magic Tree (Woodcutting) |
| Iridan (10) | Attack, Smithing | `+1%` Attack XP, `+1%` accuracy | `+1%` Smithing skill + mastery XP | `+1%` Smithing doubling | `+1` hidden Attack | `-1%` Smithing interval | `+1%` min hit from max hit |
| Ameria (20) | Fishing, Firemaking | `+1%` skill XP (both) | `+1%` mastery XP (both) | `+1%` doubling (both) | `+1%` fishing special | `-1%` interval (both) | `+1%` Diamond from Firemaking |
| Terra (30) | Strength, Mining | `+1%` Strength XP, `+1%` accuracy | `+1%` Mining skill + mastery XP | `+1%` Mining doubling | `+1` hidden Strength, `+1%` melee strength | `+1%` Mining gem chance | `+1%` no node damage (Ore + Essence) |
| Vale (40) | Hitpoints, Cooking | `+1%` Hitpoints XP, `+1%` accuracy | `+1%` Cooking skill + mastery XP | `+1%` Cooking doubling | `-1%` Cooking interval | `+1%` lifesteal | `+1%` food healing, `+1%` food preservation |
| Syllia (50) | Ranged, Fletching | `+1%` Ranged XP, `+1%` accuracy | `+1%` Fletching skill + mastery XP | `+1%` Fletching doubling | `+1` hidden Ranged, `+1%` ranged strength | `+1%` ammo preservation | `+1%` extra Fletching product (not doubled) |
| Arachi (60) | Magic, Runecrafting | `+1%` Magic XP, `+1%` accuracy | `+1%` Runecrafting skill + mastery XP | `+1%` Runecrafting doubling | `+1` hidden Magic, `+1%` magic damage | `+1%` Alt. Magic rune preservation | `+1%` elemental runes from standard runes |
| Ko (70) | Agility, Thieving | `+1%` skill XP (both) | `+1%` mastery XP (both) | `+1%` Thieving doubling | `-1%` interval (both) | `+1%` GP from Agility | `+10` Thieving stealth |
| Tellus (80) | Defence, Slayer | `+1%` Defence XP, `+1` hidden Defence | `+1%` Slayer XP | `+1%` combat GP | `+1%` Slayer Coins | `+1%` damage in Slayer areas | `+1%` reflect damage |
| Hyden (90) | Prayer, Crafting | `+1%` Prayer XP | `+1%` Crafting skill + mastery XP | `+1%` Crafting doubling | `-1%` Crafting interval | `+1%` extra Crafting product (not doubled) | `+1%` prayer point preservation |
| Qimican (95) | Summoning, Herblore | `+1%` skill XP (both) | `+1%` mastery XP (both) | `+1%` doubling (both) | `-1%` interval (both) | `+1%` potion charge preservation | `+1%` Summoning charge preservation |

## Modeling notes

- `currencyGain` carries a `currency` scope (`melvorD:SlayerCoins` for Tellus) or a `skill` scope (`melvorD:Agility` for Ko). It is not global GP.
- `noMiningNodeDamageChance` has two effects in one slot, one scoped to `melvorD:Ore` and one to `melvorD:Essence`. Rock HP is `5 + Mastery level` and depleted rocks respawn after `respawnMs`.
- Hidden levels only affect their own style. Hidden Defence raises evasion, so it does not shorten kills.
- Deedree's Magic Tree Stardust adds Stardust, not logs, so it is not log doubling.
- Thieving stealth per NPC is `Thieving level + NPC Mastery level + 75 at Mastery 99 + global stealth`.
