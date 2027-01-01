# Fisherman first discovery, bank and food (Melvor Idle v1.3.1)

Source data: [Fisherman § Loot](https://wiki.melvoridle.com/index.php?title=Fisherman&oldid=85179#Possible_Common_Drops:) (level 54, perception 400, common loot), [Thieving § Failure](https://wiki.melvoridle.com/index.php?title=Thieving&oldid=86959#Failure) (3 s stun and damage), [Hardcore](https://wiki.melvoridle.com/index.php?title=Hardcore&oldid=83379) (no passive HP regeneration), and [Auto Eat controls](./hp-observations.md). The native bank and stun timing below are observations, not inferred from long-run drop counts.

## Starts and action controls

All fixtures are sanitized, tutorial-complete isolated slot-8 exports on the full v1.3.1 game with all expansions and no active or saved mods. Account/cloud writes were blocked and Auto Cloud Save was off. Standard except the two labeled Hardcore starts. Thieving level 77, XP 1,475,582, Fisherman mastery 81 (2,192,819 XP), zero Melvor pool, Elder Crown and Sunset Rapier, no skill potion or synergy, 990 max HP, zero normal resistance, Auto Eat III (396 trigger, 792 target, 100% efficiency), Sharks that heal 200 each, food switching disabled. The bank starts with 20 slots. It does not contain Cave Fish and the item has never been found. Counts and current HP vary below. The restock start includes 902 banked Sharks.

Strict-decode and reimport the exact start before each arm, then refresh provided and combat stats and the Thieving mastery counters. Match mode, skill/mastery XP, selected food, HP, bank occupancy, Cave Fish discovery, local settings and no active action. Use native `startThieving`, pause the loop, and advance 50 ms ticks. Verify no event or payout before the final action tick. For boundary tests scope random draws to success, common loot, weighted selection, damage, or the named area roll, and restore defaults after the trial. Unrelated reward draws were held high for the individual controls. Use `game.tick()` for combined stun/restart and refill traces so passive systems still run. These are deliberate outcomes, not frequency samples.

## First accepted Cave Fish

Success was 51.6% for these starts: draw `0.515999999` succeeded and `0.516` failed. On a success the common roll uses a 75% gate (exactly `0.75` did not draw from the table). The native common weights totaled 381. Draws immediately below and exactly at `331/381` gave Shark then Cave Fish; immediately below and exactly at `354/381` gave Cave Fish then Manta Ray. Thus a success gives Cave Fish with probability `0.75 × 23/381 = 23/508`. Forcing doubling gave two banked Cave Fish and two items found on one success; it did not create a second chance of discovery. This is the ordinary route with the common item deposited, not a synergy that sells it or suppresses item rewards.

| Start | Controlled payouts | First discovery and repeat state |
| --- | --- | --- |
| [Standard, one slot](../../fixtures/saves/fisherman-one.txt) | Cave Fish followed by Shipwheel on the same attempt | Cave Fish accepted first and discovered; Shipwheel rejected; stopped |
| Same one-slot start | No common drop and Shipwheel on attempt 1; Cave Fish on attempt 2 | Shipwheel took the last slot; Cave Fish rejected, no discovery; stopped |
| [Standard, full, stop](../../fixtures/saves/fisherman-full-stop.txt) | Cave Fish | Item rejected, no discovery; stopped |
| [Standard, full, ignore](../../fixtures/saves/fisherman-full-ignore.txt) | Cave Fish | Item rejected, no discovery; continued |
| [Hardcore, one slot](../../fixtures/saves/fisherman-hardcore-one.txt) | Failed attempt, then Cave Fish followed by Shipwheel | Cave Fish accepted and discovered; Shipwheel rejected; stopped |
| [Hardcore, full](../../fixtures/saves/fisherman-hardcore-full.txt) | Cave Fish | Item rejected, no discovery; stopped |

Every successful attempt in these controls granted 46 Thieving XP, 386.413475936 mastery XP and 96.603368984 pool XP whether or not the bank accepted the item. A failed attempt granted none of those. One currently free slot guarantees room **on that attempt** with these ordinary loot rules, not on a later attempt after other rewards.

## Failure clock and paid food

With Continue Thieving on Stun enabled, a 2,800 ms first attempt failed at game tick 56. Its stun timer started at 60 ticks (3,000 ms). On the last stun tick, the new 56-tick action timer started and immediately spent its first tick. The next attempt resolved at tick 171: 115 ticks, or **5,750 ms**, after the failure. Both Standard and Hardcore reproduced the overlap. Native stun interval is rounded down to a 50 ms tick (shared [interval rule](./skill-and-mastery-formulas.md#action-interval-formula-skillprototypemodifyinterval)), then clamped to a 250 ms minimum. Repeated attempts with automatic continuation add `stun interval − 50 ms` per unavoided failed stun; that is not a claim about a manual restart or an instant-action mode.

| Start | Forced raw hit | After failure | Sharks used |
| --- | ---: | ---: | ---: |
| [497 HP](../../fixtures/saves/fisherman-threshold.txt) | 101 | 396 triggers eating to 796 | 2 |
| Same 497 HP | 1 | 496 | 0 |
| [498 HP](../../fixtures/saves/fisherman-above.txt) | 101 | 397, just above threshold | 0 |
| [397 HP, one Shark](../../fixtures/saves/fisherman-last-food.txt) | 101 | 296 heals to 496, no food left | 1 |
| Same last-Shark run, next attempts | 101, then 1 | 395, then 394 with no equipped food; Thieving did not stop for missing food | 0 |
| [Hardcore, 497 HP](../../fixtures/saves/fisherman-hardcore-one.txt) | 101 | 396 triggers eating to 796 | 2 |

The threshold/last-food arms isolate action ticks and do not include passive HP ticks. In the whole-game Standard failure→success replay, HP recovered from 796 to 805 between awards; the corresponding Hardcore replay stayed at 796. In the [funded refill control](../../fixtures/saves/fisherman-restock.txt), after the first failure used the last equipped Shark, equipping two during the stun moved the actual bank stack from 902 to 900 and equipped quantity from zero to two without healing immediately. The next two 101-hit failures used zero then both Sharks (with Standard passive regeneration); the next success banked the Cave Fish. Neither an empty food slot nor an unfinished food order stops repeat failures automatically. A nonlethal test does not certify unlimited unattended farming with finite food.

### Hardcore cake at 90% Auto Eat

In three synthetic Hardcore reimports, Auto Eat III plus the eight-obstacle Melvor course reproduced 90% efficiency; the course includes Cargo Net, River Crossing, Pit Jump, Gap Jump, Tree Climb, Raft Drifting, Heat Trap and Tree Hang. Selected food was 1,392 Perfect Strawberry Cakes, 297 raw healing each. Force a failed 2,800 ms Fisherman attempt and a 97 HP hit at zero resistance to reproduce the intended post-mitigation loss. Read actual HP and whole food consumed, not nominal food worth. No mods or passive regeneration.

| Fixture | Max HP / pre-hit HP | HP after hit, before food | Final HP / cakes used |
| --- | --- | ---: | --- |
| [One cake](../../fixtures/saves/fisherman-hardcore-cake-one.txt) | 560 / 321 | 224 | 491 / 1 |
| [Two, clipped](../../fixtures/saves/fisherman-hardcore-cake-two.txt) | 560 / 225 | 128 | 560 / 2 |
| [Two, unclipped](../../fixtures/saves/fisherman-hardcore-cake-two-unclipped.txt) | 990 / 397 | 300 | 834 / 2 |

The unclipped gain is 534, not 535: efficiency rounds down **per cake** before multiplying by quantity. The 560-HP state confirmed the two-cake budget at the minimum post-hit HP for the intended setup. It does not establish that a separate imported character has the same effective threshold or damage taken.

For recurring Thieving upkeep, convert expected damage using the rounded healing of the selected food, not its fractional pre-rounding value. At 90%, 297 raw healing buys 267 effective HP per serving. This average demand does not certify a finite stock against a streak of failures.

## Conditional worked comparison

These are reconstructed example inputs matching an unedited setup with `+145` Melvor-realm Thieving stealth (`+40` gear, `+50` Ko, `+25` Bandit Hideout, and `+30` from the `10%` Thieving mastery pool checkpoint; an earlier `+115` reconstruction omitted the realm-scoped `10%` pool bonus and understated success as `74.6%` / `97.685 s`). The Hardcore cake controls verify 90% Auto Eat healing and consumption with the stated HP and loss in a synthetic setup. They do not establish an import's equipment changes, auto-food swapping, or bank capacity. For the comparison, assume the reconstructed effects persist, reserve space before every attempt, and charge neither setup nor bank/check-in time.

- **Food budget.** Assume 469/560 starting HP, a 224 HP trigger, a 448 HP target, a 97 maximum post-resistance hit, and 90% efficiency. With the selected 41 Chicken Soup (110 raw healing, 99 effective), healing up to the target after 42 maximum hits can require at most `ceil((448 − 469 + 42 × 97) / 99) = 41` food. There is no clipping before the target: one last serving can put HP at most at 546. This only covers a 42-attempt budget, not the policy below. For that policy, first select the equipped stack of 1,392 [Perfect Strawberry Cakes](https://wiki.melvoridle.com/index.php?title=Strawberry_Cake_(Perfect)&oldid=59567) (297 raw healing). With at least `floor(297 × 0.90) = 267` healing, a hit from above 224 HP leaves at least 128 HP, so at most `ceil((448 − 128) / 267) = 2` cakes are needed per failure. Budget 900 cakes for 450 attempts even if every attempt fails, and switch at the cap if not discovered. Do not apply this budget if the reconstructed HP, hit, or food effects do not hold.
- **Fishing-only benchmark.** Using the [strict XP threshold](./bank-and-progression.md#xp--mastery-level-curve), an XP gap of 252,826.63 to equality and [Raw Fanfish](https://wiki.melvoridle.com/index.php?title=Raw_Fanfish&oldid=59264#Creation) at 139.2 XP per cast with no junk require `floor(252826.63 / 139.2) + 1 = 1817` casts. Their reconstructed 2.60–6.50 s interval averages 4.55 s, for `1817 × 4.55 = 8267.35 s` to reach level 75. Adding the [fixed direct-Cave benchmark](./cave-fish-observations.md) at a 7.475 s mean and 0.66 success chance (`7.475 / 0.66 ≈ 11.33 s`) gives about 8,278.68 s to first accepted Cave Fish. Use this as a fixed-rate comparison, not an exact state-changing route.
- **Capped Fisherman benchmark.** With `303` stealth (`77` Thieving, `81` Fisherman mastery, and `+145` stealth modifiers), pickpocket success is `403/500 = 0.806`, fail probability is `0.194`, and with no stun avoidance `p = 0.806 × 23/508` (`3.6492%`) and `r = 1 − p`. Each attempted pickpocket costs 2.55 s (`3.1223 s` mean including `0.194 × 2.95 s` stun wait). Sum the cost with weights `1, r, …, r^449`, then add `r^450` times the Fishing-only benchmark (`r^450 ≈ 5.43 × 10⁻⁸`). If a stun prevents switching at the cap, wait the full 3.00 s after the final failed pickpocket rather than overlapping its last tick: add `r^449 × 0.194 × 0.05 s`. The result is about **85.561 s** of active time (`85.5609 s` uncapped) under the stated policy, not a guarantee that the fish arrives in 450 attempts or an estimate including bank or food-switch time.

### Compare the two verified routes

| Policy at the reconstructed rates | Discovery per attempt | Mean active time | Median attempts | At least 90% by |
| --- | ---: | ---: | ---: | ---: |
| Fisherman, switch after 450 misses to level-75 training and direct fishing | 3.6492% | 85.561 s | 19 pickpockets | 62 pickpockets |
| [Net + Blowfish](./cave-fish-discovery-controls.md#hardcore-blowfish-with-the-net), repeat with accepting bank | 2.5% | 143 s | 28 casts | 91 casts |

| Active-time percentiles (50 ms tick renewal DP, fixed rates) | 10% | 25% | 50% (median) | 75% | 90% | 95% |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Fisherman (`2.55 s` attempt, `2.95 s` stun wait, `80.6%` success) | 10.2 s | 25.5 s | 59.85 s | 118.35 s | 196.05 s | 254.7 s |
| Net + Blowfish (`1.95–5.20 s` uniform cast, `2.5%` per attempt) | 16.55 s | 42.3 s | 99.65 s | 197.6 s | 327.1 s | 425.05 s |

For a sustained conditional probability `p`, the chance of at least one accepted fish in `n` attempts is `1 − (1 − p)^n`, so the attempt quantile for probability `q` is `ceil(log(1 − q) / log(1 − p))` (`q = 0.5` for `attempts50`, `q = 0.9` for `attempts90`). Because individual attempts have variable durations (random Fishing cast ticks or conditional Thieving stun delays), active-time percentiles (`elapsedSeconds`) come from an exact discrete tick renewal CDF rather than multiplying attempt counts by mean duration. The Fisherman cap leaves about `5.43 × 10⁻⁸` probability of needing the fallback at fixed rates. The mean difference is **57.439 s** of active time. Net wins on elapsed time if Fisherman's extra expected overhead over Net exceeds that gap. This does not price obtaining or equipping an unequipped Net.

The estimator's Raw Cave Fish comparison prices the imported starting rates held constant (`estimateCaveFishDiscovery` in `packages/estimator-core/src/cave-fish-discovery.ts`), not this reconstructed 450-attempt policy. It assumes room for the actual deposit before each attempt, fresh timers, unchanged effects, ordinary loot (no conversion to GP), and continued play with enough safe food as needed. Summoning synergies only block a route when `synergyCatalog` shows that they affect that route's skill (`Fishing` vs `Thieving`), or when synergy metadata is missing; an unequipped owned `melvorAoD:Fishing_Net` reports that it is in the bank or another equipment set rather than equipped. The comparison does not price bank visits, food, acquiring or equipping items, or XP/mastery progression. Missing or unverified prerequisites block that route instead of taking its displayed time as zero. These comparisons neither fund future recipes nor change the Cape total.

## Use in a route comparison

For stable success probability `s`, stun avoidance `a`, ordinary accepted common loot and immediately resumed attempts, first-discovery probability per attempt is `p = s × 23/508`. The clock-only mean is `(action time + (1 − s) × (1 − a) × (stun time − 50 ms)) / p`. Failure overhead is charged only to failed attempts. Exact active-time quantiles (`p10`, `p25`, `p50`, `p75`, `p90`, and `p95`) follow from discrete renewal equations over `50 ms` ticks (omitted when the quantile DP exceeds `2,000,000` steps):

- **Uniform Fishing casts** on integer ticks `[t_min, t_max]` (`span = t_max − t_min + 1`): `F(t) = 0` for `t < t_min`, and `F(t) = (1 / span) × sum_{d = t_min}^{min(t_max, t)} (p + (1 − p) × F(t − d))` for `t >= t_min` (`uniformTicksTimePercentiles` evaluates this in `O(t)` via a prefix-sum ring buffer; when `t_min === t_max`, each quantile equals `attemptsForQuantile(p, q) × t_min × 50 ms`).
- **Thieving attempts** of `a` ticks with stun wait `w = max(0, floor(stunMs / 50) − 1)` ticks: with `q_stun = (1 − s) × (1 − a_dodge)` and `q_fast = 1 − p − q_stun`, `F(t) = 0` for `t < a` and `F(t) = p + q_fast × F(t − a) + q_stun × F(t − a − w)` (`F(u) = 0` for `u < 0`), stepped by `gcd(a, w)` ticks in `thievingAttemptTimePercentiles` (`attemptsForQuantile(p, q) × actionMs` directly when `q_stun === 0` or `w === 0`).

A real save comparison needs a bank policy that preserves room on every attempt, setup and bank time, and a funded policy to refill or switch before applicable food limits. Keep HP, whole food, regeneration if applicable, XP, mastery, charges, bank and accepted rewards in the same state; do not fund the next attempt with mean loot. Compare against level-75 training and the first accepted Cave Fish after training, not against the training time alone. Fishing XP obtained on that route also advances the Cape and must not be charged again later. An already-owned Fishing Net supplies a separate alternative when its equip and side-catch route are verified for the setup.
