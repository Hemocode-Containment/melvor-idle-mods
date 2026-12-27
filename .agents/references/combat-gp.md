# Combat GP (v1.3.1)

Read this file when estimating GP earned from killing monsters.

## When a monster pays GP

- Monsters fought in combat areas, Slayer areas, and Strongholds can drop GP on each kill.
- Inside a dungeon only the **last monster** pays GP, once per clear (in addition to the dungeon rewards).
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

## Bonuses

If the roll plus "GP from Monster drops" is zero or less, the monster pays nothing, including no flat GP. Otherwise, each roll pays `floor((drop + "GP from Monster drops") × (1 + GP% / 100)) + flat GP`, with a minimum of zero.

- `GP%` adds Global GP (`currencyGain`), `+X% GP from Combat` (`currencyGainFromCombat`), and `+X% GP from Monster drops` (`currencyGainFromMonsterDrops`).
- `+X GP from Monster drops` (`flatCurrencyGainFromMonsterDrops`): `Gold_Topaz_Necklace` `+50`, `Gloves_of_Silence` `+150`.
- `+X GP gained when earning GP` (`flatCurrencyGain`, all sources except Alt. Magic and item sales): `Golden_Wreath` `+100`.
- `+X% GP from Combat`: `Gold_Topaz_Ring` `+15%`, `Gold_Topaz_Necklace` `+10%`.
- The order of the flat and percentage terms comes from the live v1.3.1 client (`dropEnemyCurrency`, `addCurrency`).

## Not modeled

GP gained per hit or per damage dealt, GP per damage reduction when hit, and Slayer-task drop bonuses.

Sources: wiki `Monsters`, `Combat/Boosts` (Currency Boosts), `Module:GameData/data3`, `Golden_Wreath`, `Gold_Topaz_Necklace`, `Gloves_of_Silence`, `Gold_Topaz_Ring`; dungeon rule also checked in the live client (`increaseDungeonProgress`).
