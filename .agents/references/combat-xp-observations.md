# Combat XP at a level boundary (v1.3.1)

[Stab vs Plant](../../fixtures/saves/stab-plant-boundary.txt) is an inactive synthetic Cape Fresh export. Standard, all three expansions, no mods, no equipment, pets, potions, active prayers or familiars. No Attack or Hitpoints XP modifiers. Local slot 8 only, network locked and cloud autosave off. The web parser reached exact EOF without warnings, and the adapter and each new import agreed on Attack 9 at 1,153.6 XP and Hitpoints 10 at 1,155 XP. The player had 100 HP, Stab, 1–23 damage and a 4,000 ms attack interval.

The [Combat wiki, Gaining Experience](https://wiki.melvoridle.com/w/Combat#Gaining_Experience) specifies 0.4 XP per damage for a single-style skill and 0.133 for Hitpoints. The [level controls](./bank-and-progression.md#woodcutting-level-and-pool-controls) distinguish equality from exceeding a threshold. These runs test which damage is credited and when.

Reimport the exact export separately for each sequence. Stop the main loop, decode, recompute stats, select `melvorD:Plant` in Farmlands, spawn it at 20 HP and call single normal player attacks without enemy turns. Force the hit check true and supply `(desired roll − 0.5) / 23` to `Math.random` only inside the player's original `reduceDamage`. Record the returned roll, applied damage, enemy HP, both XP values and levels **after each attack**. Restore the original functions, stop combat and strict-decode the export. These controls test payout order, not the frequency or time of these events.

| Raw | Applied | Plant HP left | Attack XP | Attack level | Hitpoints XP |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 1 | 19 | 1,154 | 9 | 1,155.133 |
| 3 | 3 | 16 | 1,155.2 | 10 | 1,155.532 |
| 7 | 7 | 9 | 1,158 | 10 | 1,156.463 |
| 23 | 9 | 0 | 1,161.6 | 10 | 1,157.6599999999999 |

A single roll of 20 and a single roll of 23 each dealt 20, ending at 1,161.6 Attack XP and 1,157.66 Hitpoints XP. Twenty separate rolls of 1 ended at 1,161.6000000000017 and 1,157.6600000000008. The second 1-damage hit raised Attack to 10 at 1,154.4. Player HP stayed 100, Hitpoints level stayed 10 and all four final XP pairs survived serialization exactly.

## Slash and Block

Repeat the same four sequences from [Slash](../../fixtures/saves/slash-plant-boundary.txt) and [Block](../../fixtures/saves/block-plant-boundary.txt) with the same settings, isolation and inactive Plant start. In addition to Attack 9, the trained skill starts at 9 with 1,153.6 XP: Strength for Slash, Defence for Block. No XP modifiers on either trained skill. Strict parse, web reconstruction and separate reimports agreed on the starting XP, levels and 4,000 ms interval. For each attack use the current maximum hit as the denominator instead of a constant 23 (initially 37 for Slash and 23 for Block). Check the selected style in game, not just the weapon.

For **both** styles every row above matched with the trained skill substituted for Attack: equality after 1 damage, level 10 after another 3, and 9 credited on the final roll of 23. The single-roll and twenty-hit results also matched the printed XP pairs exactly, including after serialization. The same per-hit bound therefore applies to these two single-skill styles; it is not evidence for shared or magic XP.

**Implications.** The award uses damage applied, not overkill. For Stab in this setup the increments match `(damage / 10) × 4` and `(damage / 10) × 1.33`, added after each hit without rounding to an integer. The first 1 damage added 0.4 and merely reached the threshold; the following hit crossed it **before** the kill. For a fresh 20 HP Plant with only player damage and no healing the total applied damage is 20, nominally 8 Attack XP and 2.66 Hitpoints XP. The actual saved sums depend on hit partition, so a mathematical equality after a whole kill is not a level guarantee.

## Timed unarmed encounters

[Combat § Basic Combat](https://wiki.melvoridle.com/w/Combat#Basic_Combat) gives three seconds between monsters. It does not specify first-spawn timing, whether equal attack timers cancel a killing target's turn, or when the new level takes effect. Reuse the same Stab, Slash and Block exports above, unchanged. The starts and isolation are identical. Each strict reimport restored the selected style, 100 HP, 1,153.6 trained XP, 1,155 Hitpoints XP, no gear, no prayer points or food, and no active action. The unmodified player and Plant intervals were 4,000 and 2,400 ms.

Stop the main loop, restore the exact bytes and recompute stats before **each** run. Call `selectMonster(Plant, Farmlands)` at tick 0, then only `game.tick()` through the second spawn. Do not force a spawn or call `attack()` directly. Fix `Math.random` to 0.94 outside the original damage reducer, use the same roll controls as above inside it with each attacker's current maximum, and force `rollToHit` false for a miss. Record both attack returns, timers and stats at the end of each event and tick. Stop combat, export and strict-decode. Restore the original functions and random source. All 25 final trained-skill and Hitpoints XP pairs matched the serialized values. These are controlled paths, **not** samples of natural outcome frequencies.

The spawn timer started at 60 ticks. The Plant appeared on tick 60 with 20 HP. The new action timers read 81 and 49 at spawn and 80 and 48 at tick end. Each tick took 50 ms of game time. Attack attempts came on ticks 140, 220, 300 and 380 if the target survived. The Plant attacked on ticks 108, 156, 204, 252, 300 and 348 while the fight lasted.

| Forced player rolls | Plant rolls | Level 10 tick | Kill tick | Next spawn | Trained XP at kill |
| --- | --- | ---: | ---: | ---: | ---: |
| 23 | miss | 140 | 140 | 200 | 1,161.6 |
| miss, 23 | miss | 220 | 220 | 280 | 1,161.6 |
| 1, 3, 23 | 1 | 220 | 300 | 360 | 1,161.6000000000001 |
| 1, 3, 7, 23 | 1 | 220 | 380 | 440 | 1,161.6 |
| miss, 1, 23 | 1 | 300 | 300 | 360 | 1,161.6 |

All three styles agreed. Repeat the two `1, 3` starts for each style with regeneration and rating observers. Additional Stab checks: exact 20 matched the overkill timing and XP; two misses then 23 reached 10 at tick 300; `1, 1, 23` reached 10 at tick 220 on 1,154.4 XP. Making the Plant miss throughout `1, 3, 7, 23` left the player at 100 HP without changing the XP or event times.

- The 1-damage hit left the skill at level 9 with exactly 1,154 XP. On exceeding the threshold, Stab accuracy rose from 1,536 to 1,600, Slash maximum hit from 37 to 38, or Block melee evasion from 1,536 to 1,600 **by return from that player attack**.
- On tick 300 the player acted first. Even when that hit left the Plant at zero HP, its due attack still ran, reducing player HP from 97 to 96. The 60-tick spawn timer started by tick end. With `miss, 1, 23` the level and rating had already changed at both returns on that tick. Do not exclude a simultaneous enemy turn or infer the chance to hit from these forced checks.
- The saved regeneration timer started with 187 ticks left. On the controlled hits, tick 187 healed 98 to 99 HP. For the longer sequence tick 387 healed 95 to 96 **during respawn**. Food and prayer remained zero. GP rose from 0 to 5 on these fixed draws; this is not an expected GP rate.

**Conditional deduction.** At this unboosted cadence, from fresh selection the first attempt is `(60 + 80) × 50 ms = 7 s`; a miss moves the next opportunity to `(60 + 2 × 80) × 50 ms = 11 s`. For a first damaging strike, test each integer applied amount `d` from 1 to 20 against `saved XP + (d / 10) × 4 > next threshold`, using the actual operation order. At 1,153.6 the minimum is 2; 1 only reaches equality. The attempted hit need not deal that much. Neither a fractional mean fight nor rounding up its duration establishes an expected arrival. Natural hit and damage sequences through level changes, other damage sources, shared styles, status effects, healing phases and funded repeat safety still require evidence.
