# Combat GP (v1.3.1)

Read this file when estimating GP earned from combat.

## When a monster pays GP

- Monsters fought in combat areas, Slayer areas, and Strongholds can drop GP on each kill.
- Inside a dungeon only the **last monster** drops GP, once per clear. Per-hit and per-kill effects apply to every monster.
- GP is collected automatically and does not depend on the item drop chance.
- Each monster drops a uniform `min`–`max` amount (`currencyDrops` in wiki `Module:GameData/data3`). The web catalog stores 119 ranges as `gpDrop`, including the nine dungeon bosses below.

## Dungeon-only final monsters

These drop GP but appear in no combat area:

| Monster | GP |
| --- | --- |
| `melvorD:MummaChicken` | 70–700 |
| `melvorD:SpiderKing` | 350–3,500 |
| `melvorD:ProtectorofIce` | 1,400–7,000 |
| `melvorD:TheKraken` | 280–1,120 |
| `melvorD:MalcsTheGuardianOfMelvor` | 14,000–35,000 |
| `melvorD:BanditLeader` | 300–1,000 |
| `melvorF:MioliteMonarch` | 0–1 |
| `melvorF:Ahrenia` (`Into the Mist`) | 1,000,000 |
| `melvorF:BaneInstrumentOfFear` | 1 |

## Payouts and multipliers

If the roll plus "GP from Monster drops" is zero or less, the monster pays nothing, including no flat GP. Otherwise, each roll pays `floor((drop + "GP from Monster drops") × (1 + GP% / 100)) + flat GP`, with a minimum of zero.

`GP%` adds Global GP (`currencyGain`) and `+X% GP from Combat` (`currencyGainFromCombat`). Flat GP (`flatCurrencyGain`, `Golden_Wreath` `+100`) applies to **each payout**, including each per-hit one, after rounding the modified amount down. For variable hits the estimate rounds the mean award per event, not the entire fight's earnings.

Monster drops also add `+X GP from Monster drops` (`flatCurrencyGainFromMonsterDrops`) to the amount, and `currencyGainFromMonsterDrops` plus, on a Slayer task, `currencyGainFromSlayerTaskMonsterDrops` to `GP%`.

## Other payouts

| Modifier | Pays | Base-game source | Other sources |
| --- | --- | --- | --- |
| `flatCurrencyGainOnEnemyHit` | per hit | `Golbin Thief` familiar, `Top_Hat` | AoD `Candle_Lamp_Lit`, `Fox + Golbin Thief` |
| `flatCurrencyGainOnEnemyHitBasedOnCombatLevel` | first successful hit per attack, × monster combat level | none | `Golbin Thief + Spider` (conditional), AoD `Old_Pirate_Pants` |
| `flatCurrencyGainWhenHitBasedOnResistance` | first successful hit per enemy attack, × player DR | `Golbin Thief + Yak` | |
| `currencyGainPerMelee/Ranged/MagicDamageDealt` | % of damage | `Golbin Thief + Minotaur` / `Centaur` / `Witch` | |
| `currencyGainPerDamageDealtBasedOnCurrencyAmount` | % of damage per 1M GP held | `Confetti_Crossbow` | |
| `currencyGainPerDamageDealt` | % of damage | none | TotH `Lightning Spirit` / `Siren` synergies (conditional) |
| `currencyGainOnRegenBasedOnHPGained` | % of HP regenerated | `Golbin Thief + Unicorn` | |
| `currencyGainOnMonsterKillBasedOnEvasion` | % of monster evasion per kill | `Golbin Thief + Occultist` | |
| `flatCurrencyGainOnMonsterKillBasedOnCombatLevel` | × combat level per kill | none | Abyssal synergy |
| `currencyGainBasedOnSummonDamage` | % of summon damage | none | TotH `Golbin Thief + Spectre` (1,000%) |

`Golbin Thief + Dragon` adds `+200%` drop GP while the monster burns. The `Dragon` applies `Burn` (2.5 s) on 10% of attacks, so the model uses about 8% uptime.

## Not modeled (no base-game source)

- `currencyGainBasedOnBarrierDamage`: AoD `Barrier + Golbin Thief`; base-game monsters have no barriers.
- `currencyGainFromMonsterDropsBasedOnDebuffs`: Abyssal synergy only.
- Conditional `Golbin Thief` synergies with TotH familiars (stun, sleep, slow and poison).

## Slayer Coins, not GP

These share the modifier names above but only ever pay Slayer Coins (checked by `currencyID` in the wiki data):

| Modifier | Pays | Base-game source | Other sources |
| --- | --- | --- | --- |
| `currencyGainFromLifesteal` | % of healing | `Wolf + Cyclops`, `Slayer_Harvest_Scroll` | Abyssal |
| `currencyGainPerMagicDamageDealtOnSlayerTask` | % of damage on task | `Witch + Cyclops` | |
| `flatCurrencyGainOnHitOnSlayerTask` | 1 SC per point of the monster's Normal equipment resistance per hit on task | none | TotH `Cyclops + Spectre` |
| `currencyGainPerDamageDealt` | % of damage | none | TotH `Cyclops + Lightning Spirit` / `Siren` (conditional) |
| `currencyGainPerPoisonDamage` | % of poison damage | none | TotH `Cyclops + Spider`, AoD `SlayerRelic1` |

`Slayer_Harvest_Scroll` applies only while dealing Normal damage, which all base-game combat does.

`Spectre` is tier 5, so its partner needs mark level 6 (61 marks). `Spectre` needs mark level 4 (31 marks) with tier 3 `Cyclops`, or level 2 (6 marks) with tier 1 `Golbin Thief`. Both tablets must be equipped. These TotH synergies can pay on base-game monsters but do not count toward base-game completion. Source: [wiki game data](https://wiki.melvoridle.com/index.php?title=Module:GameData/data&action=raw), Spectre recipe and the two `summonIDs` pairs.

`addCurrency` queries `currencyGain` for the currency being paid. Slayer Coin gain applies to both the task reward and the effects above. GP gain applies to neither. Only the task reward receives `currencyGainFromSlayerTasks`.

The game rounds each payment down separately. The estimate uses mean damage per hit and mean healing per lifesteal hit before rounding, rather than replaying individual damage rolls.

Sources: wiki `Monsters`, `Combat/Boosts`, `Burn`, `Module:GameData/data`, `data2`, `data3` (every combat currency modifier in them is listed above). Payout order and triggers come from the live v1.3.1 client (`dropEnemyCurrency`, `addCurrency`, `onHit`, `onBeingHit`, `rewardCurrencyForDamage`, `rewardCurrencyForKill`, `increaseDungeonProgress`).
