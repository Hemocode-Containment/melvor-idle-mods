# Cave Fish discovery with modifiers or a full bank (Melvor Idle v1.3.1)

These controls extend the [ordinary Cave Fish tests](./cave-fish-observations.md). Standard, all expansions, no loaded mods, disposable slot 8 with cloud/account writes blocked. Same tutorial-complete synthetic character, Elder Crown and Sunset Rapier except where an item replaces a slot, no equipped Fishing potion or synergy. Before each independent arm strict-parse and reimport the linked start, refresh realm mastery counts and provided/combat stats, and match skill XP, action mastery, pool, area selection, equipment and no previous Cave Fish discovery. Match duplicated two-handed slots by item identity. Advance the native timer to one tick left and confirm no payout yet, then tick once per cast. Forced draws below distinguish execution order; they do not estimate natural odds.

## Ordinary chances with a global special shift

[Ameria](./astrology-constellations.md) unique slot 0 provides +1 point of `fishingSpecialChance` per rank. Raise the synthetic Astrology level and Ameria mastery to 20, then set four ranks of that slot. No other rank grants are needed. [Sailor's Top](https://wiki.melvoridle.com/w/Sailor%27s_Top) supplies −100 points of the same modifier and is tested without Ameria. These are global fish-to-special shifts, not the separate scoped `bonusFishingSpecialChance` from some synergies.

| Start | Starting mastery XP / pool XP | Reward draw | Chances before → after (fish/junk/special) | First → second payout |
| --- | ---: | ---: | --- | --- |
| [Ameria, mastery 49](../../fixtures/saves/cave-ameria-49.txt) | 101,332.5 / 0 | 0.93 | 66/28/6 → 66/25/9 | Shell → Sapphire |
| [Ameria, mastery 64](../../fixtures/saves/cave-ameria-64.txt) | 449,427.5 / 0 | 0.8 | 66/25/9 → 91/0/9 | Shell → Cave Fish |
| [Ameria, just below pool 25%](../../fixtures/saves/cave-ameria-pool.txt) | 101,334 / 4,999,999 | 0.8 | 66/25/9 → 91/0/9 | Shell → Cave Fish |
| [Sailor's Top, mastery 64](../../fixtures/saves/cave-sailor-64.txt) | 449,427.5 / 0 | 0.999999 | 75/25/0 → 100/0/0 | Shell → Cave Fish |

All starts had Fishing level 75 and XP 1,210,422. Both timers were 8,000 ms (low endpoint); a Shell gave 1 XP, and a Sapphire or Cave Fish gave 300 XP. In the pool test, first-cast mastery XP 843.3419696969697 advanced the pool to 5,000,209.835492425 without changing the roll already made. In the mastery-64 tests, first-cast mastery XP 1,027.5080808080809 crossed 65 before the next cast. The 100% next-cast result follows from the shift clamp eliminating all special chance and mastery removing all junk, not from a sequence with no observed misses.

**Order:** Start from the published Trench 70/28/2. For ordinary mastery 50+, transfer three points from junk to special while at least three junk points exist. Apply the global shift to fish → special, clamped between `−special` and `fish`; then move all remaining junk to fish when the no-junk rule is active. E.g. `70/28/2 → 70/25/5 → 66/25/9 → 91/0/9`. The selected cast uses its starting chances. These controls do not establish additional stacking rules for other scoped special bonuses or charges.

## Fishing Net: the selected fish can miss while Cave Fish is discovered

[Fishing Net](https://wiki.melvoridle.com/index.php?title=Fishing_Net&oldid=66585) adds a 10% chance to catch a random fish from the same area and can catch a locked fish. [Net at Fishing level 72](../../fixtures/saves/cave-net-72.txt) and [no-Net control](../../fixtures/saves/cave-no-net-72.txt) have 899,258 XP, Anglerfish mastery 1, no pool XP, 21 unlocked Melvor mastery actions and no Cave Fish. The Net replaces the rapier; it has no charges. Selecting Cave Fish directly at level 72 left Fishing and its timer inactive; Anglerfish could run with a 5,000 ms first timer.

Override the primary draw only inside the primary reward roll. At the `additionalSameAreaFishChance` query, use a separate chance draw and, on success, a separate selection draw. Leave unrelated draws at 0.5. For a primary junk roll (0.8), side chance draw 0.09999 and selection draw 0.875 discovered Cave Fish while the primary event still reported Shell. Exactly 0.1 failed the side roll. With side chance draw 0.01, selection draws 0.125 / 0.375 / 0.625 / 0.875 gave one Blowfish / Poison Fish / Anglerfish / Cave Fish respectively. At the same side settings, primary draws 0.5 and 0.99 gave Anglerfish and Sapphire respectively **plus** one Cave Fish. The no-Net control yielded only Shell. [Net while targeting Cave Fish](../../fixtures/saves/cave-net-selected.txt) gave one primary Cave Fish plus one side Cave Fish, matching the bank and discovery counts rather than the primary event quantity alone.

The native side roll draws an inclusive uniform index over all four Trench fish, not just unlocked ones. In six independent reimports of the [level-72 Net start](../../fixtures/saves/cave-net-72.txt), the same junk and successful side trigger paired with selection draw `boundary − 10⁻⁹` and exactly `boundary` produced Blowfish → Poison Fish at 0.25, Poison Fish → Anglerfish at 0.50, and Anglerfish → Cave Fish at 0.75. Only the last draw incremented Cave Fish discovery. These boundaries distinguish equal quarter-width bins from unequal weights.

Its chance is 10% after every primary outcome in these controls, and the side payout is one. With bank space, Anglerfish with just the Net therefore gives `0.10 / 4 = 0.025` Cave Fish in expectation per cast and a 2.5% per-cast chance of first discovery while that state holds. Targeting Cave Fish directly adds `0.025` to the expected **quantity**, but first discovery counts the union of main and side success, not both events as separate successes. With bank acceptance and conditional side chance 0.025 after each failed main roll, that union is `pMain + (1 − pMain) × 0.025`. Do not assert either a guaranteed side catch or a funded Net acquisition from this equipment-only test.

### Hardcore Blowfish with the Net

In Hardcore v1.3.1, reimport the [Net](../../fixtures/saves/cave-hardcore-blowfish-net.txt), [no-Net](../../fixtures/saves/cave-hardcore-blowfish-no-net.txt) and [one-space Net](../../fixtures/saves/cave-hardcore-blowfish-last-slot.txt) starts. These tutorial-complete synthetic starts have Fishing 72 (899,258 XP), [Blowfish](https://wiki.melvoridle.com/index.php?title=Raw_Blowfish&oldid=59258#Creation) mastery 1, empty pool, and no previous Cave Fish discovery. The Mithril rod upgrade chain and Amulet of Fishing match the target interval reduction (−35%) without reproducing the example character's equipment. Reimports matched the mode, equipment, rates and state. No boosts other than the specified gear affected the primary or side outcome.

The timer endpoints were 1,950 and 5,200 ms. With the Net, separate low/high timer controls deposited Cave Fish with Blowfish, Shell or Sapphire as the primary reward. A side draw of 0.099999 could succeed; exactly 0.10 did not. Each selection boundary (0.25, 0.50, 0.75) changed to the next fish exactly at the boundary. No-Net yielded only Shell. In the one-space start, Shell consumed the last slot before the Cave Fish deposit, and Fishing stopped without discovery.

Verified under these conditions: `0.10 × 1/4 = 0.025` per cast when the bank can accept the side fish. The matched mean timer is `(1.950 + 5.200) / 2 = 3.575 s`, giving `3.575 / 0.025 = 143 s` of fishing on average under stable timing and acceptance. This does not price equipping gear or banking, or prove acceptance for the next cast after a different primary reward.

## A roll is not a discovery until the bank accepts it

[Settings § General Settings](https://wiki.melvoridle.com/index.php?title=Settings&oldid=86006#General_Settings) documents Ignore Bank Full. Fill to 20 occupied / 20 slots with inert stacks, or leave one slot. No stack of Cave Fish exists. Use the ordinary Cave Fish setup and draw 0.5 to produce a native primary Cave Fish event after 8,000 ms.

| Start | After the cast | Skill XP | Cave Fish / find count |
| --- | --- | ---: | ---: |
| [Full, stop](../../fixtures/saves/cave-bank-full-stop.txt) | Fishing stopped | +300 | 0 / 0 |
| [Full, ignore](../../fixtures/saves/cave-bank-full-ignore.txt) | Fishing continued | +300 | 0 / 0 |
| [One space](../../fixtures/saves/cave-bank-one-space.txt) | Fishing continued | +300 | 1 / 1 |

Net tests at level 72 used primary Shell (0.8) and a successful Cave Fish side roll (0.01, then 0.875). [One free slot, no Shell stack](../../fixtures/saves/cave-net-one-space.txt) gave the last slot to Shell, then lost the Cave Fish and stopped. [Two spaces](../../fixtures/saves/cave-net-two-spaces.txt) accepted both. [One space with a Shell stack](../../fixtures/saves/cave-net-stacked-junk.txt) also accepted both: Shell stacked, leaving space for the Cave Fish. Thus the order and identity of earlier rewards matter even within one cast. These are observations of acceptance and discovery, not estimates of a typical bank's available space.

## Fresh casts after junk removal

[Sailor's Top at mastery 65](../../fixtures/saves/cave-sailor-direct-65.txt): Fishing 75, 1,210,422 skill XP, mastery XP 449,429, pool 0, no Cave Fish, ordinary open bank, no duration modifier. The very high draw `1 − Number.EPSILON` for both timer and outcome still stored one Cave Fish and recorded first discovery at 15,000 ms. The next primary chance is 100% by the verified chance clamp and absence of junk. The mean fresh-cast duration is 11,500 ms; no material input or repeated roll is needed.

[Plain mastery 65 just before pool 95%](../../fixtures/saves/cave-pool95-stable.txt): same skill and mastery state, pool 18,999,999. Two 8,000 ms casts with the draw 0.95 each produced Sapphire, no Cave Fish, and retained 95/0/5 before and after the pool crossed 19,000,000. Reimport and draw 0.949999: one Cave Fish. [Fishing § Mastery Unlocks](https://wiki.melvoridle.com/index.php?title=Fishing&oldid=86852#Mastery_Unlocks) gives no further change to primary outcome chance or interval after mastery 65; 95% pool can add a special item on a special, not change the primary roll or its timer. With no new gear or chance-changing effects, a constant 95% primary probability and the 11,500 ms mean give `11.5 / 0.95` seconds of fishing **conditional on accepting all primary rolls and restarting as needed**. This does not price any banking time, hidden previous runs, or state beyond the specified conditions.

## Exact controls for the first mastery or pool crossing

These are fishing-clock references, not full routes. Assume each reward can enter the bank, no other effect changes the roll or timer, and each cast can start immediately. Start fresh in the linked save. The first cast uses the pre-crossing chances; even the shortest 8 s cast earns enough mastery or pool XP to cross the indicated threshold on a miss. Longer casts earn no less mastery XP because its interval term is proportional to elapsed time.

The native timer mean is 11.5 s. The first cast is always paid for; the continuation is paid for only on a miss. With first-cast probability `p₀` and constant post-crossing probability `p₁`, expected fishing time is `11.5 + (1 − p₀) × 11.5 / p₁`.

| Fixture | `p₀` | Constant `p₁` after a miss | Expected fishing time |
| --- | ---: | ---: | ---: |
| [Sailor's Top, mastery 64](../../fixtures/saves/cave-sailor-64.txt) | 0.75 | 1 | 14.375 s |
| [Plain, mastery 64](../../fixtures/saves/cave-fish-mastery65.txt) | 0.70 | 0.95 | 15.132 s |
| [Ameria +4, mastery 64](../../fixtures/saves/cave-ameria-64.txt) or [just below pool 25%](../../fixtures/saves/cave-ameria-pool.txt) | 0.66 | 0.91 | 15.797 s |

For the Sailor's Top start, discovery is guaranteed by the second cast under these assumptions: 75% on the first and 25% on the second, with no third cast. In the [plain pool crossing below mastery 50](../../fixtures/saves/cave-fish-pool25.txt), the first chance is 0.70; misses lead to 0.98 until mastery 50 transfers three points to special, then 0.95. Monotone bounds for its expected fishing time are `11.5 + 0.30 × 11.5 / 0.98` and `11.5 + 0.30 × 11.5 / 0.95` seconds. Do not use the lower bound as an exact estimate.

These references cannot turn an uncertain bank into an accepting bank. At a fixed partial timer, replace only the first timer term with its verified remaining time; a miss still advances mastery XP using the **whole** interval.

## Alternative: pickpocket the Fisherman

[Fisherman § Loot](https://wiki.melvoridle.com/index.php?title=Fisherman&oldid=85179#Possible_Common_Drops:) lists level 54 Thieving and one Raw Cave Fish with probability `23/508` **per successful pickpocket**. The table already includes the 75% common-loot roll; its entries sum to 3/4. Do not multiply by 0.75 a second time or add doubling to the discovery probability. If success chance `s`, bank acceptance, timing, and safety are all fixed, the per-attempt discovery chance is `s × 23/508`; a failed attempt consumes time and can stun or consume food. A supported route must carry those effects and check its bank and food policy. No Fisherman route was timed in these controls.

## What the stopping calculation needs

Start from a verified eligible route, including remaining time of an active cast if known. Use already discovered as a zero-time absorbing state. A cast outcome consists of the actual tick duration, primary/side rewards, bank acceptance in order, and the resulting skill XP, mastery, pool, modifiers, charges and bank state. For each possible outcome, charge that duration once and recurse only on outcomes still missing Cave Fish. A failed bank deposit still advances XP in the tested setup. Do not turn an expected drop count or an action event into a guaranteed discovery, and do not charge a second training block for actions already used by this calculation.

For a fixed setup with unchanged conditional success probability `p` and mean duration `d` on every retry, `E = d + (1 − p) E = d/p`. This does not price reaching an eligible route from import. Across changes, derive conditional transitions from each state. To avoid expanding an infinite tree, use the remaining undiscovered probability times a tail bound `maxCastDuration / minConditionalSuccess` **only** when both bounds are verified for all remaining reachable states with the funded bank/check-in policy. A full bank with no modeled remedy makes the success lower bound zero. Unsupported setups, unpriced unlocks and shared collection/XP outside the verified route remain blockers. See the [native Fisherman tests](./fisherman-discovery.md) for an alternate route without Fishing level 75.
