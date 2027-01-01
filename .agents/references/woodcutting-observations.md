# Woodcutting: the cut that earns a bonus

Melvor Idle v1.3.1, Standard, all expansions, no loaded mods. Synthetic Combat character (Elder Crown, Sunset Rapier, Bone pet), no Woodcutting skill XP, interval or doubling boosts outside the indicated mastery bonuses. No active tree on import. Cloud writes blocked, autosave off, loop stopped, isolated local slot 8. Each linked export reimported before each arm, bytes compared and decoded to exact EOF without warnings. Refresh total current mastery, unlocked mastery actions, provided stats and combat stats **before** reading rates. A decode alone can retain the previous arm's cached totals.

The wiki lists [item mastery unlocks](https://wiki.melvoridle.com/w/Woodcutting#Item_Mastery_Unlocks) and [pool checkpoints](https://wiki.melvoridle.com/w/Woodcutting#Mastery_Pool_Checkpoints), but not which cut receives them. The following single-tree controls distinguish ordering, not random odds. Select just the named tree, observe its actual doubling query, force the indicated uniform draw for the single `action()` call, restore randomness and stop. Compare banked logs before and after. Recheck mastery and chance after stopping.

## Every doubling tier

Woodcutting level 98 (level table + 1 XP), pool 1.5 XP. Each of Normal, Oak, Willow, Teak, Maple, Mahogany, Yew, Magic and Redwood starts at mastery XP `T(level) − 0.5`, one level below the target. Run each tree separately, with and without first buying one level for all 1.5 pool XP. Use a draw halfway between the two chances. These are the observed chance pairs for **each** tree, in percent:

| Start | Natural cut → after | Draw | Prepaid cut |
| --- | ---: | ---: | ---: |
| [10](../../fixtures/saves/wood-tier-10.txt) | 0 → 5 | 2.5 | 5 |
| [20](../../fixtures/saves/wood-tier-20.txt) | 5 → 10 | 7.5 | 10 |
| [30](../../fixtures/saves/wood-tier-30.txt) | 10 → 15 | 12.5 | 15 |
| [40](../../fixtures/saves/wood-tier-40.txt) | 15 → 20 | 17.5 | 20 |
| [50](../../fixtures/saves/wood-tier-50.txt) | 20 → 25 | 22.5 | 25 |
| [60](../../fixtures/saves/wood-tier-60.txt) | 25 → 30 | 27.5 | 30 |
| [70](../../fixtures/saves/wood-tier-70.txt) | 30 → 35 | 32.5 | 35 |
| [80](../../fixtures/saves/wood-tier-80.txt) | 35 → 40 | 37.5 | 40 |
| [90](../../fixtures/saves/wood-tier-90.txt) | 40 → 45 | 42.5 | 45 |

All 81 natural cuts paid one log, using the starting mastery and chance. All 81 prepaid cuts used the new chance and paid two logs. Thus the crossing cut uses the old chance; the extra five points affect the next cut. Other intermediate levels change the next mastery XP through the starting level and realm sum, not the doubling tier.

## Pool crossings

Same skill and trees, each at mastery 1, `T(2) − 0.5` XP, pool cap 10,000,000. Start 0.5 XP short of the checkpoint. In nine separate cuts per save the query saw mastery 1, chance 0, then mastery became 2. Each cut paid one log.

- [10%](../../fixtures/saves/wood-pool-10.txt): Normal earned 3.1666666666666714 mastery XP, pool ended at 1,000,000.2916666666. Redwood earned 15.833333333333329, pool 1,000,003.4583333334. No new doubling.
- [25%](../../fixtures/saves/wood-pool-25.txt): Normal earned 3.325000000000003, pool 2,500,000.33125. Redwood earned 16.625, pool 2,500,003.65625. Doubling became 5% only after the cut.

The [realm formula](https://wiki.melvoridle.com/w/Mastery#Earning_Mastery_XP) gives `(11 × 20 / (20 × 99) + 1 × 20 / 10) × seconds / 2`. Normal (3 s) and Redwood (15 s) match the unboosted formula at the 10% crossing, and exactly 1.05 times that rate within floating precision when 10% was already active. The pool gain is one quarter of that cut's mastery XP.

## Log sales, nests and the last interval reduction

Repeat the same separate imports, in tree order Normal, Oak, Willow, Teak, Maple, Mahogany, Yew, Magic, Redwood. Compare the action timer at start and immediately after the cut. Read the bank's quote without selling, for stacks of one and two. Check the Bird Nest quantity in both the random product query and the bank. These tests use the same [unlock and pool rules](https://wiki.melvoridle.com/w/Woodcutting#Mastery_Pool_Checkpoints) and unchanged Standard setup above.

- [Mastery 99](../../fixtures/saves/wood-tier-99.txt): all nine start at mastery 98, XP 13,034,430.5, current realm sum 893, pool 1.5. Use draw 0.85. Without spending, the first intervals were 3,000, 4,000, 5,000, 6,000, 8,000, 10,000, 12,000, 20,000 and 15,000 ms. Every next interval was 200 ms shorter. Spending first gave the shorter interval immediately, with pool 0 and mastery XP 13,034,432. Both arms retained 45% doubling and gave one log each. Do not subtract 200 ms again from an already reduced interval.
- [Pool 50%](../../fixtures/saves/wood-pool-50.txt): start at 4,999,999.5 pool XP, mastery 1 at 82.5 XP as above. Draw 0.85 gave one log per control. Before, the single prices were 1, 5, 10, 20, 35, 50, 75, 400, 25 GP; pairs were exactly twice those. After, singles were 1, 7, 15, 30, 52, 75, 112, 600, 37; pairs were 3, 15, 30, 60, 105, 150, 225, 1,200, 75. Apply the 50% bonus at sale, flooring the stack, not the unit: two Oak Logs give 15, not 14. A pooled long-run rate is not a finite stack quote.
- [Pool 95%](../../fixtures/saves/wood-pool-95.txt): start at 9,499,999.5, draw 0.001. Every crossing paid two logs and **one** Bird Nest; the query changed from one to two nests after the cut. The stack prices stayed at the boosted values above. Both pool controls earned 3.325 mastery XP on Normal and 16.625 on Redwood within floating precision. Neither proves odds, simultaneous tree behavior or charge depletion.

## Simultaneous skill and mastery levels

Reimport the [level 10](../../fixtures/saves/wood-10-pool-exact.txt) and [level 99](../../fixtures/saves/wood-99-pool-exact.txt) starts from the [threshold controls](./bank-and-progression.md#woodcutting-level-and-pool-controls). Both use the 3 s Normal Tree. At 9→10, natural cuts with draws 2.5% and 7.5% both saw 0% and paid one log. Buying mastery 10 first left skill 9, changed the query to 5%, and paid two and one logs respectively. At 98→99, both natural cuts with an 85% draw saw 45% and paid one log. Apply the [interval reduction](https://wiki.melvoridle.com/w/Woodcutting#Item_Mastery_Unlocks) after that cut.

The refreshed realm counters `(unlocked, current levels, total actions)` were `(1, 28, 20)` and `(11, 117, 20)`. Thus the awards are `(1 × 28 / 1980 + 9 × 2) × 1.5 = 27.021212…` and `(11 × 117 / 1980 + 98 × 2) × 1.5 = 294.975`. Both match the game. Substituting nine Base Game trees for the realm total would give a different result. Restrict the completion goal, not the formula's realm counters.
