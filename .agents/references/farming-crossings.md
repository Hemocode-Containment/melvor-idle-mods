# Farming growth and harvest crossings (Melvor Idle v1.3.1)

Standard, all expansions, no mods. Synthetic local slot 8, cloud writes blocked. Reimport each linked start before a trial. The live level, XP, mastery, pool, plots, starting supplies and equipment agreed with the export and web decode. Elder Crown and Sunset Rapier equipped, no active skill, ordinary costs, no doubling or skill XP bonus. The Melvor realm has 39 actions and a 19,500,000 XP pool. Where specified, equip the ordinary [Farming Skillcape](https://wiki.melvoridle.com/index.php?title=Farming_Skillcape&oldid=58620) (+25% yield). Use constant random draws as controls, restored after each trial. They do **not** measure odds.

## When the game reads each bonus

[Item mastery](https://wiki.melvoridle.com/index.php?title=Farming&oldid=86321#Item_Mastery_Unlocks) gives survival at 50, +20% yield and −10% growth time at 99. [Pool checkpoints](https://wiki.melvoridle.com/index.php?title=Farming&oldid=86321#Mastery_Pool_Checkpoints) give +5% mastery XP at 10%, survival at 25%, +5% yield at 50%, −10% interval at 95%. Those guarantees come from the published rules, not a run of successes.

Paired starts: level 99 (13,034,432 XP), 27 unlocked actions, two empty allotments, nine Potato Seeds, fifteen Compost, cape banked. Other actions at mastery 1. Plant Potatoes on both without fertilizer unless noted. Each costs three seeds and gives 8 XP. Use draw 0.94, advance each 50 ms passive tick, try harvesting with one tick left (false), tick once, then harvest plots in order. Nothing paid at growth itself. For pool switches set the indicated percentage of the base cap and refresh provided stats immediately before the specified event.

- **Growth check:** [mastery 1](../../fixtures/saves/farm-pair-m1.txt), empty pool: both plots reported 50% and died. Set the pool to 25% one tick before completion: both reported 100% and grew. [Mastery 49 at 25%](../../fixtures/saves/farm-pair-survival.txt): both grew; clearing the pool on the last tick killed both. Restoring 25% after death did not revive them. At [mastery 49 just below 50](../../fixtures/saves/farm-pair-m49.txt), five Compost only on plot 1 gave grown/dead. The first harvest reached 51; the dead plot still paid nothing. Composting both gave 48 then 50 Potatoes, also in reverse plot order.
- **Harvest:** [mastery 50](../../fixtures/saves/farm-pair-m50.txt) gave 50 then 50 (400 XP each); [50% pool](../../fixtures/saves/farm-pair-pool50.txt) gave 52 then 52 (416 each). Switching the pool after growth in either direction matched the new setting. Equipping the cape before planting or after growth gave 62 then 62 (496 each). Equipping it between harvests gave 50 then 62. With no cape, reversing plot order at draw 0.4 still gave 50 then 50 but refunded one seed each instead of three. Mastery XP was 11,736.923076923078 then 11,971.342657342655 without the cape: simultaneous plots are not identical awards.
- **Planting:** [mastery 98 just below 99](../../fixtures/saves/farm-pair-m98.txt) gave two 7,200 s timers, 88 then 106 Potatoes. The second harvest used the old duration (49,233.782937062904 mastery XP); replanting took 6,480 s. [Starting at 99](../../fixtures/saves/farm-pair-m99.txt) gave 6,480 s and 106 (44,310.4046433568 mastery XP). Switching from [95% pool](../../fixtures/saves/farm-pair-pool95.txt) to zero on the last tick retained 6,480 s for both, then 7,200 s on replant. The reverse gave 7,200 then 6,480 s. [Both reductions](../../fixtures/saves/farm-pair-m99-pool95.txt) gave 5,760 s, not 5,832 s. Thus add the percentage points at planting and retain the saved duration for mastery.

## Per-harvest rounding and category controls

[Crop Harvest Quantity](https://wiki.melvoridle.com/index.php?title=Farming&oldid=86321#Crop_Harvest_Quantity) gives the unboosted formula and category multipliers. Do not round its base separately when boosted. At [mastery 52](../../fixtures/saves/farm-pair-m52.txt), equip the cape after growth: `floor((5 + 0.4 × 52) × 1.25) × 2 = 64` (512 XP), not `floor(25 × 1.25) × 2 = 62`. With the 50% pool the first harvest gave 66, the next at mastery 53 gave 68.

From the mastery 1 paired start, repeat on plot 1 at each mastery 1–99, setting XP to zero or one above the threshold, resetting pool to 25% or 50%, refreshing counts and stats and restocking three seeds when short. With and without the cape, all 396 timed trials matched `floor((5 + 0.4 × mastery) × (1 + (pool bonus + cape bonus + mastery bonus) / 100)) × 2`, eight times that quantity in skill XP and 144,000 ticks (129,600 at 99). In particular 99 with all bonuses gave 132, not the result of multiplying the bonuses together.

[All actions at 50](../../fixtures/saves/farm-all-m50.txt) and [all at 99](../../fixtures/saves/farm-all-m99.txt) set the 24 Base Game actions only, with 1,215 and 2,391 total realm levels respectively. Skill 99, one empty plot per category, 200 bank slots, at least two plantings of each seed. Plant and harvest each eligible Base Game crop once in registry order with no fertilizer, stepping all ticks as above. Reimport for each column. All 96 trials grew. The timer equalled the catalog base at 50 and 80% of base at 99 with 95% pool. Each planting used 3, 2 or 1 seed for allotments, herbs or trees respectively.

| Start | Draw | Cape | Allotment or herb | Tree |
| --- | ---: | --- | ---: | ---: |
| 50, empty pool | 0.94 | No | 50 | 750 |
| 50, empty pool | 0.41 | Yes | 62 | 930 |
| 99, 95% pool | 0.94 | No | 110 | 1,650 |
| 99, 95% pool | 0.41 | Yes | 132 | 1,980 |

The tree multiplier replaces 2 with 30 **after** rounding. [Gaining Experience](https://wiki.melvoridle.com/index.php?title=Farming&oldid=86321#Gaining_Experience): planting gave one base XP award for non-trees and zero for trees. Harvest gave base XP times actual quantity for non-trees and one base award for trees (e.g. Apple 48,925 in every control). Use the [realm mastery formula](./skill-and-mastery-formulas.md) with interval argument `planted seconds × actual quantity / category divider` (3 for herbs and allotments, 10 for trees). First Potato at 50 without cape: `((27 × 1215 / 3861 + 50 × 3.9) × (7200 × 50 / 3 / 1000)) / 2 = 12209.790209790212`, half to pool. At 99 the corresponding result using 2,391 levels, 5,760 s, 110 units and ×1.05 was 44,664.71261538379. Apple at 99 gave 669,970.6892307699 mastery XP at 19,200 s with 1,650 fruit, zero additional pool at cap.

## Funded first-allotment replay

Start from [20 plantings](../../fixtures/saves/farm-funded-series.txt) or [1,850 plantings](../../fixtures/saves/farm-funded-pool.txt): level 1, mastery 1, zero skill and action XP, pool 200, one empty plot, three seeds and five ordinary Compost per cycle. Apply all five before planting each time, advance to one tick left, verify harvest fails, tick once, harvest and repeat immediately. Compost cleared every time. The first 20 at draws 0.94 and 0.4 agreed on every award except seed refunds (23 versus 11 seeds left). After cycle 5: 472 XP, level 5, 3 unlocked actions instead of 1, mastery 6, 44 realm levels. After 20: 518 Potatoes, 4,304 XP, level 19, mastery 46, 68,572.9958041958 mastery XP and 17,343.24895104895 pool XP.

The long run used draw 0.94. Every planting, harvest quantity, skill XP, mastery XP, capped pool balance and timer agreed with the rules above using **pre-harvest** skill level, realm counts and mastery. Add mastery XP, increase the realm sum by the actual levels gained, and cap the pool credit at remaining space. Apply harvest skill XP separately. For the next action count every realm unlock requirement met by the new skill level, including expansion crops. Never use the new level to reprice an award already made.

| Harvest | Change | Crossing crop → next crop |
| ---: | --- | --- |
| 291 | 10% pool | 36,621.72083916 → 38,452.80688112 mastery XP |
| 420 | mastery 99 | 88 → 106 Potatoes; 7,200 → 6,480 s |
| 559 | 25% pool | 106 → 106, already protected |
| 978 | 50% pool | 106 → 110 |
| 1,705 | 95% pool | 6,480 → 5,760 s |
| 1,796 | pool full | 6,788.57022787 → 0 credited pool XP |

After 1,850: 186,758 Potatoes, 1,508,864 Farming XP (77), 80,332,264.09242159 mastery XP, 26 unlocked, 137 realm levels, 19,500,000 pool XP. [Equality control](../../fixtures/saves/farm-pool-crossing.txt): start at mastery XP `83 − 46.92121212121212`, pool 1,949,999. First harvest ended at exactly 83, still mastery 1; second reached 132.26727272727274, mastery 2. Use strict [level thresholds](./bank-and-progression.md). [Skill 99 on harvest](../../fixtures/saves/farm-harvest-99.txt) versus [on planting](../../fixtures/saves/farm-plant-99.txt): start 40 or 7 XP below 99, pool 200. Both awarded 50.07272727272728 mastery XP. Ending pool 212.51818181818183 versus 225.03636363636363 distinguishes 25% before the harvest XP from 50% after planting had already reached 99.

These are conditional replays with unchanged loadout, ordinary seed and Compost costs, space for rewards, immediate check-ins, no spending and no new external effects. Stop and recheck on a setup change, including a pet unlock. Never budget seed refunds, infer a return distribution, or extrapolate these timings to charge expiry, preservation, another fertilizer or concurrent crops. A funded Potato route is not an optimal Farming or full mastery ETA.
