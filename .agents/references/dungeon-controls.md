# Dungeon first-clear controls in Melvor Idle v1.3.1

All ten synthetic starts cleared once without manual eating or switches on the same controlled random stream. Auto Eat healed between Malcs's two Claws strikes. In both Miolite runs, the player was already out of Sleep before the next enemy attack. The Zombie Leader and Kraken each landed a hit larger than the lower-level setup's Auto Eat threshold.

These are observations for the [five disputed setups](./strategy-audit.md#safety-do-not-treat-a-manual-or-incomplete-clear-as-idle-safe-5-claims), not idle recommendations. The runs show what happened on one path, not the worst reachable sequence, natural odds, average time, or sustainable supply cost.

## Starting saves and controls

Each pair changes only the Hitpoints level by one. Paired values throughout read **original / one level higher**. The links are the starting saves, not the states after clearing. Threshold and heal-to target are in HP. DR is the starting resistance percentage before the enemy's style changes it.

| Dungeon and mode | Original level | Higher level | Full HP | Auto Eat | Threshold | Target | DR |
| --- | --- | --- | --- | --- | --- | --- | ---: |
| Undead Graveyard, Standard | [34](../../fixtures/saves/idle-undead-standard.txt) | [35](../../fixtures/saves/idle-undead-standard-plus-one.txt) | 340/350 | I | 68/70 | 136/140 | 3 |
| Deep Sea Ship, Standard | [38](../../fixtures/saves/idle-deep-standard.txt) | [39](../../fixtures/saves/idle-deep-standard-plus-one.txt) | 380/390 | III | 152/156 | 304/312 | 25 |
| Miolite Caves, Standard | [41](../../fixtures/saves/idle-miolite-standard.txt) | [42](../../fixtures/saves/idle-miolite-standard-plus-one.txt) | 410/420 | III | 164/168 | 328/336 | 15 |
| Miolite Caves, Hardcore | [37](../../fixtures/saves/idle-miolite-hardcore.txt) | [38](../../fixtures/saves/idle-miolite-hardcore-plus-one.txt) | 370/380 | III | 148/152 | 296/304 | 26 |
| Volcanic Cave, Hardcore | [89](../../fixtures/saves/idle-volcanic-hardcore.txt) | [90](../../fixtures/saves/idle-volcanic-hardcore-plus-one.txt) | 890/900 | III | 356/360 | 712/720 | 32 |

Each setup started fresh with the other combat skills and Summoning at 99, full HP, 1,000 equipped Lobsters, 1,000,000 prayer points, no pets, and zero prior clears. The gear and supplies were granted, not earned. Each listed rune or arrow stack started at 1,000. Armour sets below specify the pieces equipped, not a full-set assumption.

| Setup | Style, spell, and active prayers | Equipment and ammunition |
| --- | --- | --- |
| Undead | Magic, `FireBolt`; `Mystic_Will` | Fire Acolyte Wizard hat, robes, bottoms, and boots; `Magic_Wand_Basic`, `Mithril_Shield_T_G`; Air, Chaos, and Fire runes |
| Ship | Stab; `Improved_Reflexes`, `Superhuman_Strength` | Adamant `(G)` helmet, platebody, platelegs, boots, and shield; `Adamant_Scimitar`, `Amulet_of_Glory`, `Silver_Diamond_Ring`, `Paladin_Gloves`, `Obsidian_Cape` |
| Miolite Standard | Accurate; `Hawk_Eye`, `Safeguard` | `Ice_Helmet`, `Ice_Boots`, `Ice_Shortbow`, upgraded Green D-hide body, chaps, and vambraces, `Elite_Amulet_of_Ranged`, `Silver_Diamond_Ring`, `Obsidian_Cape`, `Rune_Arrows` |
| Miolite Hardcore | Magic, `WindWave`; `Mystic_Will`, `Mystic_Lore` | Air Adept Wizard hat, robes, bottoms, and boots; `Magic_Wand_Powerful`, `Rune_Shield_T_G`, `Silver_Diamond_Ring`, `Paladin_Gloves`; Air and Blood runes |
| Volcanic | Stab; `Incredible_Reflexes`, `Chivalry` | Rune `(G)` helmet, platebody, platelegs, boots, and shield; `Sunset_Rapier`, `Elite_Amulet_of_Defence`, `Silver_Diamond_Ring`, `Paladin_Gloves` |

## Reproducing the runs

1. Use the official v1.3.1 web game (`?12097`), all expansions enabled, no mods loaded. Use only an isolated, backed-up local slot #8 (index 7), with the proxy locked against account and cloud writes and automatic cloud saving off. Keep the real-time loop stopped. Do not run these controls on a live character.
2. Restore the linked export before each run. The starts used `game.currentGamemode` before export with `game.generateSaveString()` and the corresponding mode on import. Strict-parse the export in the web estimator and compare mode, Hitpoints level, maximum HP, Auto Eat percentage, equipment count, and prayer. Import with `importSaveToSlot`, compare the slot readback byte for byte, and decode in game. Check `isPermaDeath` (false for `melvorD:Standard`, true for `melvorF:Hardcore`), the combat triangle, and the starting values, active gear, spells, prayers, and provisions above. Hardcore was not a relabeled Standard snapshot.
3. Instrument player damage to record tick, wave, source, damage, HP and food before and after, status flags, and active effect count. Listen for enemy attacks (including zero damage), effect applications, wave changes, and completion. Record the enemy's style and stat maximum, player resistance and threshold, and stock at each wave start. Abort before a lethal hit and restore the start rather than allowing a death. The guard never fired here.
4. Immediately before `selectDungeon`, set `state = 1729`. Replace `Math.random` only for selection and the tick loop. On **each** draw first update `state = (Math.imul(1664525, state) + 1013904223) >>> 0`, then return `state / 4294967296`. Select the dungeon on the combat manager and advance `game.tick()` one 50 ms tick at a time until the first clear. Do not eat manually, switch, reseed between waves, or draw random numbers for logging. Record final stock and restore the original random function on exit.

### First-clear totals

Ticks and draw counts matched within each pair, as did wave starts, attack IDs, raw and applied damage, and effect events. Resource columns show **consumption**, not stock left. Use ticks and draw counts to detect a different replay before comparing particular hits.

| Setup | Clear tick | Draws | Final HP | Lobsters | Prayer points | Runes or arrows |
| --- | ---: | ---: | --- | --- | ---: | --- |
| Undead | 1832 | 358 | 200/210 | 0/0 | 26 | 78 Air, 26 Chaos, 104 Fire |
| Ship | 8520 | 1267 | 380/390 | 9/9 | 660 | None |
| Miolite Standard | 2854 | 573 | 327/337 | 11/11 | 126 | 44 Rune Arrows |
| Miolite Hardcore | 4304 | 710 | 210/158 | 25/24 | 186 | 620 Air, 62 Blood |
| Volcanic | 4396 | 934 | 520/530 | 163/163 | 712 | None |

## Wave observations

Waves below are numbered from 1. **Tick** is the start of the wave, not the first attack. **Stat** is the enemy's displayed maximum at that point, not a bound on every special. **DR** is the player's effective resistance percentage against that wave. **Hits/events** counts positive damage callbacks over enemy attack events, including individual strikes and zeroes. **Peak** is the largest observed damage after reduction, or `-` if none landed.

**HP out** is HP at the next wave start or first clear. Food, prayer points (PP), and ammunition or rune use are differences between the same boundaries. HP can recover between callbacks, so do not infer damage by subtracting boundary HP. Every positive attack event matched a player damage callback by tick, wave, and damage. All recorded damage sources were `Attack`.

### Undead Graveyard, Standard

All enemies used melee. Runes are Air, Chaos, Fire in that order.

| Wave | Tick | Enemy | Stat | DR | Hits/events | Peak | HP out | Food | PP | Runes |
| ---: | ---: | --- | ---: | ---: | --- | ---: | --- | --- | ---: | --- |
| 1 | 60 | Zombie Hand | 42 | 3.75 | 0/1 | - | 340/350 | 0/0 | 2 | 6, 2, 8 |
| 2 | 224 | Zombie Hand | 42 | 3.75 | 0/0 | - | 340/350 | 0/0 | 1 | 3, 1, 4 |
| 3 | 336 | Zombie Hand | 42 | 3.75 | 0/1 | - | 340/350 | 0/0 | 2 | 6, 2, 8 |
| 4 | 500 | Zombie | 52 | 3.75 | 0/1 | - | 340/350 | 0/0 | 2 | 6, 2, 8 |
| 5 | 664 | Zombie | 52 | 3.75 | 0/3 | - | 340/350 | 0/0 | 4 | 12, 4, 16 |
| 6 | 932 | Zombie | 52 | 3.75 | 0/3 | - | 340/350 | 0/0 | 4 | 12, 4, 16 |
| 7 | 1200 | Ghost | 62 | 3.75 | 2/5 | 13 | 326/336 | 0/0 | 5 | 15, 5, 20 |
| 8 | 1520 | Zombie Leader | 106 | 3.75 | 2/5 | 77 | 200/210 | 0/0 | 6 | 18, 6, 24 |

The Ghost dealt 1 and 13. At tick 1700 the Zombie Leader rolled 80 and dealt 77, more than **both** thresholds (68/70). The lower-level player had 329 HP before the hit, not 69. The last hit dealt 55 at tick 1820. Neither run needed food, which does not make Auto Eat I sufficient against this enemy.

### Deep Sea Ship, Standard

All enemies used melee. Only normal attacks were recorded here and in Undead Graveyard.

| Wave | Tick | Enemy | Stat | DR | Hits/events | Peak | HP out | Food | PP |
| ---: | ---: | --- | ---: | ---: | --- | ---: | --- | --- | ---: |
| 1 | 60 | Pirate | 84 | 25 | 0/2 | - | 380/390 | 0/0 | 16 |
| 2 | 312 | Pirate | 84 | 25 | 0/4 | - | 380/390 | 0/0 | 24 |
| 3 | 660 | Pirate | 84 | 25 | 0/2 | - | 380/390 | 0/0 | 16 |
| 4 | 912 | Pirate | 84 | 25 | 0/3 | - | 380/390 | 0/0 | 20 |
| 5 | 1212 | Pirate | 84 | 25 | 0/5 | - | 380/390 | 0/0 | 32 |
| 6 | 1656 | Pirate | 84 | 25 | 0/3 | - | 380/390 | 0/0 | 20 |
| 7 | 1956 | Pirate | 84 | 25 | 0/2 | - | 380/390 | 0/0 | 16 |
| 8 | 2208 | First Mate | 131 | 25 | 2/7 | 61 | 312/322 | 0/0 | 36 |
| 9 | 2700 | Pirate Captain | 177 | 25 | 2/15 | 47 | 252/262 | 0/0 | 80 |
| 10 | 3720 | The Kraken | 204 | 25 | 12/60 | 153 | 380/390 | 9/9 | 400 |

At tick 5160 the Kraken rolled 204 and dealt 153. That exceeds 152 at level 38 but not 156 at level 39. The hit took 158/168 HP to a calculated 5/15 before eating. Three Lobsters brought the player to 335/345 by callback return. Each run also spent three at ticks 6520 and 7800. The higher level changes the single-hit comparison; the lower-level clear depended on having more than 153 HP before that hit.

### Miolite Caves, Standard

| Wave | Tick | Enemy and style | Stat | DR | Hits/events | Peak | HP out | Food | PP | Arrows |
| ---: | ---: | --- | ---: | ---: | --- | ---: | --- | --- | ---: | ---: |
| 1 | 60 | Sprig, melee | 72 | 14.25 | 0/2 | - | 410/420 | 0/0 | 8 | 3 |
| 2 | 276 | Sprig, melee | 72 | 14.25 | 0/2 | - | 410/420 | 0/0 | 8 | 3 |
| 3 | 492 | Trio, magic | 120 | 18.75 | 0/2 | - | 410/420 | 0/0 | 8 | 3 |
| 4 | 708 | Trio, magic | 120 | 18.75 | 0/4 | - | 410/420 | 0/0 | 14 | 5 |
| 5 | 1028 | Warden, melee | 152 | 14.25 | 3/9 | 117 | 270/280 | 0/0 | 29 | 10 |
| 6 | 1608 | Warden, melee | 152 | 14.25 | 3/6 | 66 | 362/372 | 2/2 | 20 | 7 |
| 7 | 2032 | Monarch, magic | 183 | 18.75 | 10/13 | 162 | 327/337 | 9/9 | 39 | 13 |

Both Trio `Spores` events dealt zero. All four Monarch `DrowsySporesEnemy` hits used raw 200, above the stat of 183, and dealt 162. At tick 2272 the level-41 player went from 310 HP to a calculated 148, then to 368 with two Lobsters. Sleep was recorded on the same tick. A second 162 hit at 2332 did not produce another Sleep event.

### Miolite Caves, Hardcore

Runes are Air, Blood in that order.

| Wave | Tick | Enemy and style | Stat | DR | Hits/events | Peak | HP out | Food | PP | Runes |
| ---: | ---: | --- | ---: | ---: | --- | ---: | --- | --- | ---: | --- |
| 1 | 60 | Sprig, melee | 72 | 32.5 | 0/1 | - | 370/380 | 0/0 | 6 | 20, 2 |
| 2 | 224 | Sprig, melee | 72 | 32.5 | 1/1 | 14 | 356/366 | 0/0 | 6 | 20, 2 |
| 3 | 388 | Trio, magic | 120 | 26 | 4/6 | 111 | 367/157 | 2/0 | 18 | 60, 6 |
| 4 | 846 | Trio, magic | 120 | 26 | 2/7 | 70 | 255/265 | 0/2 | 27 | 90, 9 |
| 5 | 1374 | Warden, melee | 152 | 32.5 | 2/5 | 42 | 191/201 | 0/0 | 18 | 60, 6 |
| 6 | 1746 | Warden, melee | 152 | 32.5 | 1/5 | 51 | 360/370 | 2/2 | 18 | 60, 6 |
| 7 | 2118 | Monarch, magic | 183 | 26 | 26/36 | 148 | 210/158 | 21/20 | 93 | 310, 31 |

At tick 748 a hit for 19 left a calculated 147/157. Only level 37 crossed its threshold (148/152), spending two Lobsters. Level 38 spent two at tick 906 in the next wave. The Monarch's nine `DrowsySporesEnemy` hits each dealt 148 from raw 200, equal to the lower threshold. At tick 2658 the hit left a calculated 9/19 before three Lobsters brought HP to 339/349.

### Sleep and Drowsy in Miolite Caves

Each Sleep event below had the sleeping flag set. In every case Drowsy appeared **52 ticks later** with sleeping false. The next enemy attack event was **60 ticks after Sleep**, eight ticks after Drowsy. No damage callback in any setup had Stun, Sleep, or Freeze flagged. No effect applications were logged outside Miolite.

| Setup and source | Sleep ticks | Example next attack |
| --- | --- | --- |
| Standard Monarch | 2092, 2272 | At 2152, raw 53 dealt 43. From 200 HP, two Lobsters brought level 41 to 377. |
| Hardcore Trio | 568 | `Spores` dealt 111 from raw 150 at 568, above the Trio's raw stat of 120. At 628, raw 71 dealt 52. |
| Hardcore Monarch | 2178, 2358, 2658, 2898, 3078, 3258, 3618 | At 2238, raw 179 dealt 132. From 212 HP, two Lobsters brought level 37 to 300. |

The next hits in these examples agree with resistance alone. An active effect count of one did not mean asleep. A Sleep event and healing on the same tick do not establish healing **while already asleep**.

[Sprig](https://wiki.melvoridle.com/index.php?title=Miolite_Sprig&oldid=57787#Attacks), [Trio](https://wiki.melvoridle.com/index.php?title=Miolite_Trio&oldid=57788#Attacks), and [Warden](https://wiki.melvoridle.com/index.php?title=Miolite_Warden&oldid=57789#Attacks) each select `Spores` 10% of the time. It deals 150 damage and applies one turn of Sleep **on a hit**. [Drowsy](https://wiki.melvoridle.com/index.php?title=Drowsy&oldid=86292) always follows [Sleep](https://wiki.melvoridle.com/index.php?title=Sleep&oldid=78299), not just the Monarch's unavoidable attack. Even when the amplified hit fits under Auto Eat, a safe hit bound alone does not price these waves.

To establish repeat costs, compare an avoidable miss, a landed Sleep, and another landed application during and immediately after the two Drowsy turns. Record the player's timer just before Sleep, each turn reset and expiry, attacks lost, and prayer, arrow, and rune deltas. Repeat with Frozen Shot applied and expiring, and with a wave change during Drowsy. The first wake alone does not establish these transitions.

#### Monarch wake boundary

The [Miolite Monarch's attacks](https://wiki.melvoridle.com/w/Miolite_Monarch#Attacks) are a normal hit (75%) or unavoidable Drowsy Spores (25%, 200 damage and one turn of Sleep). [Sleep, revision 78299](https://wiki.melvoridle.com/index.php?title=Sleep&oldid=78299) loses one stack per turn and increases incoming hit damage by 20%. [Drowsy, revision 86292](https://wiki.melvoridle.com/index.php?title=Drowsy&oldid=86292) increases the attack interval by 10% and prevents Sleep for two turns.

Repeat the [replay procedure](#reproducing-the-runs) with the original [Standard level 41](../../fixtures/saves/idle-miolite-standard.txt) and [Hardcore level 37](../../fixtures/saves/idle-miolite-hardcore.txt) starts and their listed loadouts. At the first Monarch Sleep, record the damage callback, effect application, and both action timers at the end of that tick. The original and reimported starts agreed:

| Mode | Tick | `DrowsySporesEnemy` raw → applied | HP before → after | Player / Monarch interval | Ticks left |
| --- | ---: | --- | --- | --- | --- |
| Standard | 2092 | 200 → 162 | 362 → 200 | 2600 / 3000 ms | 52 / 60 |
| Hardcore | 2178 | 200 → 148 | 360 → 212 | 2600 / 3000 ms | 52 / 60 |

In both modes the damage came **before** Sleep. For each comparison, reimport the same start and repeat to the end of that application tick. Leave the enemy timer unchanged for the control. For each forced offset, change only the Monarch's timer with `e.timers.act.start(offset * 50)`, where `e` is the enemy. Record the next normal hit and the sleeping flag at its damage callback.

| Ticks after Sleep | Sleeping | Standard raw → applied | Hardcore raw → applied |
| --- | --- | --- | --- |
| 60 (unchanged) | No | 53 → 43 | 179 → 132 |
| 51 (forced) | Yes, one player tick left | 168 → 163 | 48 → 42 |
| 52 (forced) | No, Drowsy applied with 57 player ticks | 53 → 43 | 179 → 132 |
| 53 (forced) | No | 53 → 43 | 179 → 132 |

At +51 the damage agrees with `floor(168 × 1.2 × 0.8125) = 163` and `floor(48 × 1.2 × 0.74) = 42`. At +52 the player woke before damage. The forced offsets distinguish event order, not naturally reachable attacks or their odds.

**Hit bound.** With the observed single attacks, no other turn changes, and a 2600 ms player turn, the first observed Sleep ended at tick 52. Drowsy increases the player's interval to 2860 ms, or 57 full 50 ms ticks, and prevents another Sleep for two turns. The Monarch has no second strike and waits 60 ticks between attacks. Under these bounds the applying hit and the next hit do not gain the Sleep bonus. The larger awake raw hit is `max(183, 200) = 200`. Do not extend this conclusion to the Trio, another interval, extra attacks or casts, manual eating, or other effects that could change either timer. The observations do not establish the expected number of lost attacks, Drowsy uptime, resource use, or repeat safety.

The Standard setup has an additional limitation: the [Ice Shortbow](https://wiki.melvoridle.com/w/Ice_Shortbow) can use Frozen Shot, which increases the enemy's attack interval by 10% for three enemy turns. The first Sleep controls above had an unmodified 3000 ms enemy interval, but the complete Standard kit does not establish the no-other-turn-effects premise for every possible sequence. Keep the Standard fight blocked unless that interaction is bounded separately.

### Volcanic Cave, Hardcore

| Wave | Tick | Enemy and style | Stat | DR | Hits/events | Peak | HP out | Food | PP |
| ---: | ---: | --- | ---: | ---: | --- | ---: | --- | --- | ---: |
| 1 | 60 | Bat, melee | 52 | 32 | 0/0 | - | 890/900 | 0/0 | 8 |
| 2 | 164 | Big Bat, melee | 82 | 32 | 0/0 | - | 890/900 | 0/0 | 8 |
| 3 | 268 | The Eye, magic | 140 | 16 | 1/2 | 7 | 883/893 | 0/0 | 24 |
| 4 | 460 | Resurrected Eye, magic | 238 | 16 | 5/6 | 137 | 527/537 | 0/0 | 64 |
| 5 | 872 | Vicious Serpent, ranged | 282 | 40 | 1/7 | 86 | 441/451 | 0/0 | 72 |
| 6 | 1328 | Fire Spirit, magic | 339 | 16 | 9/9 | 271 | 804/814 | 16/16 | 104 |
| 7 | 1960 | Prat, ranged | 501 | 40 | 13/15 | 282 | 516/746 | 15/17 | 104 |
| 8 | 2592 | Malcs, melee | 982 | 32 | 269/281 | 353 | 520/530 | 132/130 | 328 |

Prat used three `Volley` sequences of three strikes each, four ticks apart. Malcs used no normal attacks. The 24 `RazorSharpClaws` events formed 12 pairs four ticks apart. Twelve landed for 353 each from raw 520, not 982. The 257 `Dragonbreath` hits dealt 40 each from raw 60, two ticks apart: eight runs of 30 and a final 17 through the clear tick.

| Tick | Event | Level | HP before | Damage | Lobsters spent | HP on return |
| ---: | --- | ---: | ---: | ---: | ---: | ---: |
| 2460 | Volley, second | 89 | 531 | 262 | 5 | 819 |
| 2464 | Volley, third | 89 | 819 | 240 | 0 | 579 |
| 2652 | Claws, first | 89 | 516 | 353 | 5 | 713 |
| 2656 | Claws, second | 89 | 713 | 353 | 0 | 360 |
| 2652 | Claws, first | 90 | 746 | 353 | 0 | 393 |
| 2656 | Claws, second | 90 | 393 | 353 | 7 | 810 |
| 2926 | Dragonbreath | 89 | 371 | 40 | 4 | 771 |
| 2928 | Dragonbreath | 89 | 771 | 40 | 0 | 731 |

At level 89, treating Claws as one 706 hit would kill a player starting at 516 HP. The second strike instead started at **713 HP**, after the first callback's healing. At level 90 the first strike did not trigger eating. The two players entered Malcs with different HP because of earlier food use, not just the extra 10 maximum HP. A fresh full-HP start per wave would miss that difference.

For [Malcs, revision 87123](https://wiki.melvoridle.com/index.php?title=Malcs,_the_Guardian_of_Melvor&oldid=87123#Attacks), the 70% Claws choice is avoidable and the 30% Dragonbreath choice is unavoidable. At constant 32% resistance without other reductions, each landed Claws strike costs `floor(520 × 0.68) = 353` HP. A complete Dragonbreath costs `30 × floor(60 × 0.68) = 1,200` HP, not 1,224. Apply resistance and round each fixed hit before weighting by selection and hit chance. A kill partway through a sequence still truncates it, as in the recorded 17-hit tail.

## Limits for the estimator

Use the separate damage and healing boundaries above for the observed sequences. They do not establish ordering for genuinely simultaneous hits or damage over time. The [controlled Auto Eat trials](./hp-observations.md) isolate the HP boundary; the [combat reference](./combat-and-drops-mechanics.md) describes the separate safety and upkeep requirements.

A first clear under fixed draws does not verify a manual rescue strategy, prove that a specific low-HP state is reachable, or rule out another damaging sequence. Before allowing idle repeats, bound reachable damage between opportunities to eat, including status overlap, and establish that the chosen food, prayer, ammunition, and runes remain supplied. These controls did not test depletion, restart, acquisition costs, or a change of equipment, prayer, or spell mid-fight.

### Deductions for the five paired setups

These are bounds for the specified gear and prayers, not a replay of every possible fight. Apply the combat triangle to resistance and floor each incoming hit. Auto Eat checks at or below the threshold, but a hit must leave positive HP before healing.

| Setup | Lower / higher threshold | Relevant bound and eligibility |
| --- | --- | --- |
| Undead Standard | 68 / 70 | Zombie Leader: `floor(106 × (1 − 0.0375)) = 102`. Both fail the single-hit threshold. The recorded 77 hit did not start near the threshold. |
| Ship Standard | 152 / 156 | Kraken: `floor(204 × 0.75) = 153`. Level 38 fails; level 39 passes this hit bound. A pass alone does not establish supplies or the rest of the dungeon. |
| Miolite Standard | 164 / 168 | Monarch: `floor(200 × 0.8125) = 162` under the [2600 / 3000 ms hit bound](#monarch-wake-boundary). The Ice Shortbow can change enemy timing, so this does not establish the bound for the whole kit. |
| Miolite Hardcore | 148 / 152 | Monarch: `floor(200 × 0.74) = 148`. Equality at level 37 and the level-38 bound pass for that hit on the same schedule. |
| Volcanic Hardcore | 356 / 360 | Prat's maximum Volley strike is `floor(501 × 0.60) = 300`; Malcs's Claws strike is `floor(520 × 0.68) = 353`. The controlled separate-hit boundaries permit comparing these strikes individually. Malcs's recorded Dragonbreath also had healing between the 100 ms strikes at ticks 2926 and 2928. The captured 70% Claws and 30% Dragonbreath leave no normal Malcs attack; applying the 982 stat as an additional normal attack is incorrect. |

The estimator applies these separate-hit boundaries only to the captured Prat Volley, Malcs Claws, and Malcs Dragonbreath IDs, counts, and intervals. It still carries the total strikes into expected incoming damage and food use. Other attacks, altered intervals, possible simultaneous damage, and overlapping damage-over-time ticks keep conservative combined bounds. A Sleep-amplified hit that is not established to occur is unresolved rather than proof of an unsafe reachable hit. A separately established lethal or above-threshold awake hit still fails.

The named-gear check must succeed before using a conditional kit: a defensive shield cannot be combined with a two-handed weapon unless an eligible one-handed replacement is available. Neither a per-hit pass nor a synthetic clear establishes that food is selected and renewable, that prayer points, arrows, or runes can be replenished, or that required gear is owned and usable. Those are separate eligibility and upkeep checks. The recorded paths do not resolve naturally simultaneous damage, food depletion, or alternate attack timing.
