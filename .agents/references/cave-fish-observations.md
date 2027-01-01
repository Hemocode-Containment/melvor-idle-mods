# Raw Cave Fish timer and first discovery (Melvor Idle v1.3.1)

[Melvor Fishing Areas](https://wiki.melvoridle.com/index.php?title=Fishing&oldid=86852#Melvor_Fishing_Areas) gives Trench of Despair **70% fish, 28% junk, 2% special**. [Melvor Fish](https://wiki.melvoridle.com/index.php?title=Fishing&oldid=86852#Melvor_Fish) gives level 75, 8–15 s, and 300 XP. [Raw Cave Fish § Loot](https://wiki.melvoridle.com/index.php?title=Raw_Cave_Fish&oldid=59261#Loot) lists an alternative from Thieving Fisherman; it is not an automatic catch. No alternative was tested here.

## Reproduce

Standard v1.3.1 with all expansions, no loaded mods, slot 8 in a disposable browser with account writes blocked and automatic cloud saving disabled. Start at Fishing level 75 (1,210,422 XP), tutorial complete, Trench selected, no Cave Fish ever found, Elder Crown and Sunset Rapier equipped, no Fishing potion or synergy. The pool base and capacity were 20,000,000, and 23 of 40 Melvor-realm actions were unlocked. Only the amulet control adds Fishing gear.

Reimport each start before every independent arm. Refresh unlocked and current realm mastery totals and provided/combat stats after decoding: an in-process reload from a higher Fishing level otherwise retained its higher unlocked count. Match skill XP/level, action mastery, pool, realm counts, equipment, stock, selection and catalog fields against strict web parsing. Use the native action timer and stop the game loop. In the `actionInterval` getter only, use the listed timer draw; leave the subsequent getter calls on the listed alternate draw. In `rollForRewardType` only, use the listed reward draw. Other draws were fixed at `0.5` as a control; restore all overrides in `finally`. Advance to one 50 ms tick remaining; assert no XP, reward or action event yet. Tick once and record the event, item discovery, XP, mastery, pool and next chances.

## Interval and award timing

| Start | First timer draw | Later interval draw | Reward draw | Wall / event ms | Result | Skill XP | Mastery XP |
| --- | ---: | ---: | ---: | ---: | --- | ---: | ---: |
| [Plain](../../fixtures/saves/cave-fish-plain.txt) | Just below 1 | 0 | 0.5 | 15,000 | Raw Cave Fish ×1; first discovery | 300 | 33.833333333333336 |
| Plain | 0 | Just below 1 | 0.9799 | 8,000 | Shell ×1; no fish | 1 | 18.044444444444444 |
| Plain | 0.5 | 0 | 0.98 | 11,500 | Sapphire ×1; no fish | 300 | 25.93888888888889 |
| [Amulet](../../fixtures/saves/cave-fish-amulet.txt) | 0 | 0 | 0.5 | 6,800 | Raw Cave Fish ×1; first discovery | 300 | 15.337777777777777 |
| Amulet | Just below 1 | 0 | 0.98 | 12,750 | Sapphire ×1; no fish | 300 | 28.758333333333333 |

At 0.69999 the plain reward was fish; exactly 0.70 gave junk. Exactly 0.98 gave special. All three outcomes earned the same mastery XP at the same elapsed timer and pre-action counts. The event and mastery used the interval that **elapsed**, not the newly sampled reward interval. With no mastery modifier, the plain 15 s award was `((23 × 88 / (40 × 99) + 1 × 4) × 15) / 2`; 25% went to the pool at skill level 75.

[Amulet of Fishing](https://wiki.melvoridle.com/index.php?title=Amulet_of_Fishing&oldid=58115) applies −15% Fishing interval. The game modifies and tick-rounds each bound, then draws a whole tick uniformly between the two bounds, inclusive. This ordering is also distinguishable at either endpoint; use the [common interval rounding](./skill-and-mastery-formulas.md#action-interval-formula-skillprototypemodifyinterval) for each bound. For equal-weight consecutive ticks the mean is `(low + high) / 2`; it is not itself rounded again. Plain: 160–300 inclusive (141 ticks), mean 11,500 ms. Amulet: 136–255 inclusive (120 ticks), mean **9,775 ms**, not 9,750 ms from modifying and rounding the base mean. This follows from the two observed endpoints and the inclusive integer roll, not an estimate from sampled averages.

## Reward boundary crossings

In each two-action arm keep the same reward draw and 8,000 ms timer. The first catch used its **starting** chances; the next used the refresh after the boundary.

| Start | Starting mastery XP / pool XP | Draw | Chances before → after (fish/junk/special) | First → second result |
| --- | ---: | ---: | --- | --- |
| [Mastery 50 crossing](../../fixtures/saves/cave-fish-mastery50.txt) | 101,332.5 / 0 | 0.96 | 70/28/2 → 70/25/5 | Shell → Sapphire |
| [Mastery 65 crossing](../../fixtures/saves/cave-fish-mastery65.txt) | 449,427.5 / 0 | 0.75 | 70/25/5 → 95/0/5 | Shell → Raw Cave Fish |
| [Pool 25% crossing](../../fixtures/saves/cave-fish-pool25.txt) | 91,722 / 4,999,999 | 0.75 | 70/28/2 → 98/0/2 | Shell → Raw Cave Fish |
| [Already at 25%, mastery 50](../../fixtures/saves/cave-fish-pool25-at.txt) | 101,334 / 5,000,000 | 0.9499 / 0.95 | 95/0/5 unchanged | Separate reimports: Raw Cave Fish / Sapphire |

- Endpoint-bin check: from both the plain and amulet imports, probe the native getter at `(k + 0.001) / n` and `(k + 0.999) / n` for each integer bin `k = 0 … n−1`. All 522 probes (282 plain, 240 amulet) produced the corresponding tick. These are bin checks, not independently timed catches.
- [Skill 99 equality](../../fixtures/saves/cave-fish-skill99.txt): start at 13,034,430 Fishing XP, level 98, mastery 1, empty pool and 26 unlocked Melvor actions. Three 8,000 ms junk catches at draw 0.75 ended at XP 13,034,431 / 13,034,432 / 13,034,433, at levels 98 / 99 / 99. Each gave 18.31111111111111 mastery XP. The pool ended at 4.5777777777777775 / 9.155555555555555 / 18.31111111111111. The catch that crossed 99 still paid one quarter; only the next paid one half.

These controls use native timers and rewards but do **not** estimate natural randomness from forced draws. The listed chances are published or directly read at a controlled threshold, not inferred from frequencies. Without a separate side catch, the item log gains no Cave Fish on junk or a special. See [the shifted, Net and bank controls](./cave-fish-discovery-controls.md) for alternate discovery paths and acceptance conditions. Average fish output is not guaranteed starting inventory, including at 95–98%. A first-discovery ETA through changing levels or setup still needs a conditional stopping calculation; an independently scheduled average number of catches must not unlock a recipe or be counted as a guaranteed item.
