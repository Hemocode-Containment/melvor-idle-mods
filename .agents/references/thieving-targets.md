# Thieving Targets & Failure Mechanics (Melvor Idle v1.3.1 Base Game)

Read this file when estimating Base Game Thieving per-NPC time, safety, or loot.

## Melvor Thieving Target Data

| NPC ID | Name | Area | Level | Max Hit | Perception |
| --- | --- | --- | ---: | ---: | ---: |
| `melvorF:MAN` | Man | Low Town | 1 | 22 | 110 |
| `melvorF:WOMAN` | Woman | Low Town | 4 | 32 | 140 |
| `melvorF:GOLBIN` | Golbin | Golbin Village | 8 | 40 | 175 |
| `melvorF:BANDIT_THUG` | Bandit Thug | Bandit Hideout | 12 | 54 | 220 |
| `melvorF:GOLBIN_CHIEF` | Golbin Chief | Golbin Village | 16 | 101 | 280 |
| `melvorF:MARAUDER` | Marauder | Bandit Hideout | 21 | 68 | 250 |
| `melvorF:ASSISTANT_COOK` | Assistant Cook | Banquet | 26 | 86 | 275 |
| `melvorF:MERCHANT` | Merchant | Farmer's Market | 31 | 97 | 300 |
| `melvorF:CHEF` | Chef | Banquet | 34 | 108 | 350 |
| `melvorF:BOB_THE_FARMER` | Bob the Farmer | Farmer's Market | 39 | 137 | 420 |
| `melvorF:DOCK_HAND` | Dock Hand | Port of Lemvor | 45 | 119 | 375 |
| `melvorF:TROLL` | Troll | Cave of Giants | 49 | 151 | 450 |
| `melvorF:FISHERMAN` | Fisherman | Port of Lemvor | 54 | 101 | 400 |
| `melvorF:CYCLOPS` | Cyclops | Cave of Giants | 57 | 173 | 520 |
| `melvorF:LUMBERJACK` | Lumberjack | Outskirts | 61 | 155 | 480 |
| `melvorF:SQUIRE` | Squire | Fort | 66 | 169 | 550 |
| `melvorF:MINER` | Miner | Outskirts | 70 | 180 | 600 |
| `melvorF:ACOLYTE` | Acolyte | Wizard Tower | 75 | 162 | 575 |
| `melvorF:COURT_JESTER` | Court Jester | Royal Castle | 79 | 198 | 715 |
| `melvorF:WIZARD` | Wizard | Wizard Tower | 84 | 216 | 750 |
| `melvorF:KNIGHT` | Knight | Fort | 88 | 241 | 820 |
| `melvorF:PRINCESS` | Princess | Royal Castle | 92 | 266 | 890 |
| `melvorF:KING` | King | Royal Castle | 95 | 306 | 950 |

## Failure, Safety & Loot

- A failed pickpocket stuns for `3s` (modified by `thievingStunInterval`; avoidable by `thievingStunAvoidanceChance`) and deals a uniform integer hit from `1` to the NPC's **Max Hit** inclusive. Melvor Realm damage is multiplied by `1 - Damage Reduction / 100`, rounded down; Abyssal Realm damage is not reduced. Avoided stuns deal no damage.
- Auto Eat triggers after each hit and only prevents death when the post-DR failure max hit is `<= maxHitpoints * min(100, autoEatThresholdPct) / 100`; a post-DR hit `>= maxHitpoints` is lethal from full HP and cannot be made viable by manual eating. Auto Eat efficiency is `60%` (Tier I), `80%` (Tier II), or `100%` (Tier III), scaling food healing used automatically; manual eating uses full food healing.
- Food healing uses Cooking's `healsFor * numberMultiplier` (perfect food `1.1x`), multiplied by food-healing bonuses.
- NPC unique chance: `(100 + Stealth) / (10000 * Perception)`. Area unique chance starts at `0.2%`, adds `thievingAreaUniqueChance`, then scales by `1 + thievingAreaUniqueChancePercent / 100`.
- Thieving item doubling chance is `min(1, Stealth / (4 * Perception))`, additive with other Thieving/global doubling up to `100%`, multiplicative with the Leprechaun + Devil 4x outcome.
- Common loot rolls at `75%` (`thieving.itemChance`). Successful pickpocketing can also roll NPC unique, area unique, and a generic rare in the same action.

[Timed Fisherman controls](./fisherman-discovery.md) verify reward acceptance, actual Auto Eat use and the final stun tick shared with the next attempt when Thieving continues automatically.

## Melvor Realm Areas → NPCs

Low Town (`Man`, `Woman`), Golbin Village (`Golbin`, `Golbin Chief`), Bandit Hideout (`Bandit Thug`, `Marauder`), Farmer's Market (`Merchant`, `Bob the Farmer`), Banquet (`Assistant Cook`, `Chef`), Port of Lemvor (`Dock Hand`, `Fisherman`), Cave of Giants (`Troll`, `Cyclops`), Outskirts (`Lumberjack`, `Miner`), Fort (`Squire`, `Knight`), Wizard Tower (`Acolyte`, `Wizard`), Royal Castle (`Court Jester`, `Princess`, `King`).

Sources: wiki `Thieving`, `Thieving/Targets`, `Food#Auto_Eat`, `Leprechaun`; Melvor v1.3.1 `Thieving.actionRewards` failure roll/DR behavior.
