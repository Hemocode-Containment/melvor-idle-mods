# Raw Salmon reward thresholds (v1.3.1)

At Lemvor Pier, Raw Salmon mastery 50 moves three percentage points from junk to specials while junk is available. The fish chance stays at 70%. At mastery 65 or 25% Fishing mastery pool, junk disappears and the fish chance rises to 96% (99% before mastery 50). The action that crosses a threshold still uses its starting chances.

## Reproducing the controls

The full web game ran Standard v1.3.1 with all expansions, no mods loaded, automatic cloud saving off, and cloud writes blocked by a locked proxy. The synthetic Combat replay had Fishing level 90 (5,346,333 XP), Elder Crown, Sunset Rapier, Bone pet, and no Fishing gear. The Melvor pool cap and base were both 20,000,000 XP.

1. Select `melvorD:Raw_Salmon` at `melvorD:LemvorPier` with `onAreaFishSelection`. The linked exports preserve the inactive starting states. Each passed strict parsing. Web reconstruction matched the live Fishing level, mastery level and XP, and pool for all ten.
2. Before **each** trial, re-import the export with `importSaveToSlot(save, 7)` in isolated local slot #8. Read back and decode the exact local bytes, recompute Fishing provided stats and combat, and check the starting state. Keep the game loop stopped.
3. Start the area and run one real `fishing.action()`. Override `Math.random` only inside `FishingAreaChances.rollForRewardType` with the listed draw and restore it immediately. Record the chances at the roll, reward type and items, Fishing XP change, action event interval, ending mastery and pool, and subsequent chances. Item selection, quantity, and interval remain random.

## Starting saves and chance transitions

Chances are **fish/junk/special** percentages read from the game at the roll and after the action. All four independent trials per save had the same level and chance transitions. The pool checkpoint is 5,000,000 XP. The two zero-pool saves isolate mastery crossings.

| Save | Mastery before → after | Initial mastery XP | Initial pool XP | Chances at roll → after |
| --- | --- | --- | --- | --- |
| [1: `salmon-49-4999999`](../../fixtures/saves/salmon-49-4999999.txt) | 49 → 49 | 91722 | 4999999 | 70/29/1 → 99/0/1 |
| [2: `salmon-49-5000000`](../../fixtures/saves/salmon-49-5000000.txt) | 49 → 49 | 91722 | 5000000 | 99/0/1 → 99/0/1 |
| [3: `salmon-50-4999999`](../../fixtures/saves/salmon-50-4999999.txt) | 50 → 50 | 101334 | 4999999 | 70/26/4 → 96/0/4 |
| [4: `salmon-50-5000000`](../../fixtures/saves/salmon-50-5000000.txt) | 50 → 50 | 101334 | 5000000 | 96/0/4 → 96/0/4 |
| [5: `salmon-64-4999999`](../../fixtures/saves/salmon-64-4999999.txt) | 64 → 64 | 407016 | 4999999 | 70/26/4 → 96/0/4 |
| [6: `salmon-64-5000000`](../../fixtures/saves/salmon-64-5000000.txt) | 64 → 64 | 407016 | 5000000 | 96/0/4 → 96/0/4 |
| [7: `salmon-65-4999999`](../../fixtures/saves/salmon-65-4999999.txt) | 65 → 65 | 449429 | 4999999 | 96/0/4 → 96/0/4 |
| [8: `salmon-65-5000000`](../../fixtures/saves/salmon-65-5000000.txt) | 65 → 65 | 449429 | 5000000 | 96/0/4 → 96/0/4 |
| [9: `salmon-49-0-cross`](../../fixtures/saves/salmon-49-0-cross.txt) | 49 → 50 | 101332 | 0 | 70/29/1 → 70/26/4 |
| [10: `salmon-64-0-cross`](../../fixtures/saves/salmon-64-0-cross.txt) | 64 → 65 | 449427 | 0 | 70/26/4 → 96/0/4 |

## Individual actions

The game returned type 0 for fish, 1 for junk, and 2 for specials. Item IDs omit the common `melvorD:` prefix. XP is the change in Fishing skill XP, not mastery XP. Each ending pool value starts from the linked save, not the preceding row.

| Save | Draw | Type | Reward | XP | Interval (ms) | Ending pool XP |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | 0.5 | Fish | 1 × `Raw_Salmon` | 40 | 4900 | 5000125.409791667 |
| 1 | 0.705 | Junk | 1 × `Shell` | 1 | 6250 | 5000160.236979167 |
| 1 | 0.975 | Junk | 1 × `Old_Hat` | 1 | 5950 | 5000152.497604167 |
| 1 | 0.999 | Special | 1 × `Sapphire` | 40 | 9300 | 5000238.920625 |
| 2 | 0.5 | Fish | 1 × `Raw_Salmon` | 40 | 5150 | 5000132.859270833 |
| 2 | 0.705 | Fish | 2 × `Raw_Salmon` | 40 | 5750 | 5000148.338020833 |
| 2 | 0.975 | Fish | 2 × `Raw_Salmon` | 40 | 4450 | 5000114.800729167 |
| 2 | 0.999 | Special | 2 × `Ruby` | 40 | 4750 | 5000122.540104167 |
| 3 | 0.5 | Fish | 2 × `Raw_Salmon` | 40 | 5750 | 5000150.361535274 |
| 3 | 0.705 | Junk | 1 × `Old_Hat` | 1 | 8450 | 5000221.43564749 |
| 3 | 0.975 | Special | 1 × `Emerald` | 40 | 9050 | 5000237.229894649 |
| 3 | 0.999 | Special | 2 × `Ruby` | 40 | 6900 | 5000180.6338423295 |
| 4 | 0.5 | Fish | 1 × `Raw_Salmon` | 40 | 9650 | 5000254.024141809 |
| 4 | 0.705 | Fish | 1 × `Raw_Salmon` | 40 | 6100 | 5000160.574846118 |
| 4 | 0.975 | Special | 1 × `Ruby` | 40 | 7750 | 5000204.009025805 |
| 4 | 0.999 | Special | 1 × `Sapphire` | 40 | 8050 | 5000211.906149385 |
| 5 | 0.5 | Fish | 2 × `Raw_Salmon` | 40 | 8050 | 5000270.167032434 |
| 5 | 0.705 | Junk | 1 × `Rope` | 1 | 5000 | 5000167.42672822 |
| 5 | 0.975 | Special | 2 × `Ruby` | 40 | 5350 | 5000179.216599195 |
| 5 | 0.999 | Special | 1 × `Diamond` | 40 | 5400 | 5000180.900866477 |
| 6 | 0.5 | Fish | 1 × `Raw_Salmon` | 40 | 4750 | 5000160.005391809 |
| 6 | 0.705 | Fish | 1 × `Raw_Salmon` | 40 | 4500 | 5000151.584055398 |
| 6 | 0.975 | Special | 1 × `Treasure_Chest` | 40 | 7100 | 5000239.165954072 |
| 6 | 0.999 | Special | 1 × `Emerald` | 40 | 6750 | 5000227.3760830965 |
| 7 | 0.5 | Fish | 2 × `Raw_Salmon` | 40 | 7500 | 5000255.583806818 |
| 7 | 0.705 | Fish | 2 × `Raw_Salmon` | 40 | 9950 | 5000339.401183712 |
| 7 | 0.975 | Special | 1 × `Emerald` | 40 | 9900 | 5000337.690625 |
| 7 | 0.999 | Special | 1 × `Ruby` | 40 | 8650 | 5000294.926657197 |
| 8 | 0.5 | Fish | 2 × `Raw_Salmon` | 40 | 8400 | 5000287.3738636365 |
| 8 | 0.705 | Fish | 1 × `Raw_Salmon` | 40 | 8650 | 5000295.926657197 |
| 8 | 0.975 | Special | 1 × `Treasure_Chest` | 40 | 5700 | 5000195.003693182 |
| 8 | 0.999 | Special | 1 × `Topaz` | 40 | 9850 | 5000336.980066288 |
| 9 | 0.5 | Fish | 1 × `Raw_Salmon` | 40 | 4500 | 110.5625 |
| 9 | 0.705 | Junk | 2 × `Old_Boot` | 1 | 9900 | 243.2453125 |
| 9 | 0.975 | Junk | 1 × `Rope` | 1 | 7500 | 184.27675189393938 |
| 9 | 0.999 | Special | 2 × `Sapphire` | 40 | 5900 | 144.96437815656566 |
| 10 | 0.5 | Fish | 1 × `Raw_Salmon` | 40 | 5250 | 168.42672821969697 |
| 10 | 0.705 | Junk | 1 × `Old_Hat` | 1 | 9100 | 291.9468434343434 |
| 10 | 0.975 | Special | 1 × `Sapphire` | 40 | 7800 | 250.2401515151515 |
| 10 | 0.999 | Special | 1 × `Ruby` | 40 | 5050 | 162.01445707070707 |

## Interval bounds for carried progress

The v1.3.1 [Fishing: Mechanics](https://wiki.melvoridle.com/index.php?title=Fishing&oldid=86852#Mechanics) section says the interval varies between two endpoints, with boosts applied to both. [Melvor Fish](https://wiki.melvoridle.com/index.php?title=Fishing&oldid=86852#Melvor_Fish) gives the following base catch times in seconds. The [catalog](../../packages/web/static/catalog.json.gz.b64) `skillTemplates` → `melvorD:Fishing` → `actions` has the corresponding 23 Base Game IDs and their **averages** in `baseIntervalMs`; this average does not establish that any individual catch crosses a mastery or pool threshold.

| Seconds | Fish |
| --- | --- |
| 3–8 | Blowfish |
| 3–10 | Poison Fish, Seahorse, Leaping Trout |
| 3–12 | Leaping Salmon |
| 4–8 | Shrimp, Sardine, Herring |
| 4–10 | Trout, Salmon, Fanfish |
| 4–11 | Lobster |
| 4–12 | Leaping Broad Fish |
| 5–12 | Swordfish, Anglerfish, Crab |
| 6–15 | Carp |
| 7–15 | Shark, Skeleton Fish |
| 8–15 | Cave Fish |
| 9–25 | Manta Ray |
| 10–25 | Whale |
| 12–30 | Magic Fish |

Apply [interval modifiers and mastery XP](./skill-and-mastery-formulas.md) separately at each endpoint. For example, Salmon's 4–10 seconds and 40 base Fishing XP are also listed under [Raw Salmon: Creation](https://wiki.melvoridle.com/index.php?title=Raw_Salmon&oldid=83213#Creation). The minimum and maximum bound the possible mastery gain, not the probability of each duration. The observed pre-crossing roll order is independent of whether the player has enough XP to cross on the shortest interval.
## Implications and limits

- At 0.975, mastery 49 below the checkpoint gave junk, but mastery 50 gave a special. At 0.705 both gave junk. With the pool checkpoint active, 0.705 gave fish instead. Suppression leaves the special bonus intact. These outcomes distinguish the resulting allocations, not the internal order of equivalent arithmetic operations.
- The 0.705 draw still gave junk on the action reaching mastery 65 from 64 with an empty pool. Likewise, rolls starting one pool XP short could still give junk below mastery 65. Refresh chances **after** crediting that action, including when it awards junk.
- Fish and specials gave 40 Fishing XP per action, junk gave 1, and receiving two items did not double XP. Only the fish result supplied salmon. Using the recorded chances, mean XP per action is 28.69 at 29% junk, 29.86 at 26% junk, and 40 without junk. Price salmon supply separately from XP and [special drops](./fishing-areas.md).
- These 40 forced draws test conditional rewards, not natural frequencies, exact boundary ties, doubling odds, or interval distributions. The live area inventory had either zero or at least 5% base junk. These controls do not establish how another modifier leaving less than 3% positive junk interacts with the bonus, or verify other fish, realms, modes, or gear combinations.
