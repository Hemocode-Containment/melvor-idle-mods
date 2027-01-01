# Farming Unlocks & Plot Reference (Melvor Idle v1.3.1)

Read this file when checking locked Farming plots, plot-unlock item costs, or Farming shop upgrades.

## Plot States

In `skills.melvorD:Farming.skillSpecific.plots`, each plot's `state` enum is:
- `0` = Locked
- `1` = Empty
- `2` = Growing
- `3` = Grown
- `4` = Dead

## Planting, growth, and harvest

- [Seeds](https://wiki.melvoridle.com/index.php?title=Farming&oldid=86321#Seeds) cost `3/2/1` per allotment/herb/tree planting before modifiers. Without fertiliser, survival starts at `50%`. Crop mastery `50` **or** the `25%` pool checkpoint guarantees survival. Weird Gloop still adds `10%` yield. Do not credit a grown plot's output before harvest.
- [Experience](https://wiki.melvoridle.com/index.php?title=Farming&oldid=86321#Gaining_Experience): allotments and herbs grant base skill XP at planting and base XP times harvest quantity at harvest. Trees grant no planting XP and fixed harvest XP. Mastery XP depends on harvest quantity for all three. [Seed returns](https://wiki.melvoridle.com/index.php?title=Farming&oldid=86321#Seed_Return_Chance) start at mastery 16 for herbs and allotments. The averages of `2` seeds at mastery 75 and `3.5` at 99 do not guarantee enough seeds to replant.
- [Harvest quantity](https://wiki.melvoridle.com/index.php?title=Farming&oldid=86321#Crop_Harvest_Quantity) starts at `floor(5 + 0.4 × crop mastery)`. Apply yield bonuses before multiplying by `2` for allotments and herbs or `30` for trees. At mastery 50, an unboosted successful harvest gives `50` produce or `750` logs. [Mastery 99](https://wiki.melvoridle.com/index.php?title=Farming&oldid=86321#Item_Mastery_Unlocks) adds `20%` yield and reduces growth time by `10%` for that crop. The page does not specify how to round a fractional yield bonus. Check each harvest before multiplying by the number of plots.
- For herb and allotment seed returns, let `x` be mastery divided by `15` (use `120 / 15` at mastery 99) and `n = floor(x)`. The [mean per successful harvest](https://wiki.melvoridle.com/index.php?title=Farming&oldid=86321#Seed_Return_Chance) is `n / x × (x − (n + 1) / 2)`. Keep this separate from seeds in the bank.
- **Timing still needed:** change the pool across `25%` between planting and growth completion, then change yield gear between growth and harvest. Record plot state, remaining timer, survival check, seeds, produce, XP, and [potion charges](./potion-consumption.md) at each boundary. Include a dead plot and multiple plots ready together. The controls below show crop mastery is read at harvest, but do not establish when other modifiers are read or which harvest uses the last charge.

## Controlled Potato harvests (v1.3.1)

Vanilla `?12097`, Standard, all expansions active, no mods, synthetic Combat-based exports. The stopped game was re-imported from the same strict-parsed export for each trial; these are single controlled outcomes, not probability estimates. The web save decoder and snapshot reconstruction were checked against each start. They preserve empty-plot counts, stock, XP and mastery counts; occupied plot snapshots retain planted crop, compost, growth seconds and the active saved timer where available.

At import, harvest a grown plot first. If an empty plot can be planted now, account for that planting before waiting. Otherwise wait until the earliest active growth timer expires, check the plot, and harvest **only if grown**. A missing timer makes the next check unknown. The timer alone does not award a crop, even with Compost at level 100. Read mastery when harvesting, not when planting. For an unboosted grown Potato plot, count one harvest and no planting XP for that crop. The planted crop needs no more seeds. A repeat requires three banked Potato Seeds, not an expected refund, and a new growth check.

| Export | Recorded start | Trial |
| --- | --- | --- |
| [farm-plant](../../fixtures/saves/farm-plant.txt) | Plot 1 empty, 3 Potato Seeds, 5 Compost, 0 Potatoes, 0 Farming XP, Potato mastery 1 / 0 XP, pool 200 | Compost, plant, grow, harvest |
| [farm-spend-at-harvest](../../fixtures/saves/farm-spend-at-harvest.txt) | Same | As above, then spend pool XP after growth and before harvest |
| [farm-saved-boundary](../../fixtures/saves/farm-saved-boundary.txt) | Plot 1 growing Potatoes, compost level 100, 7,200 seconds growth, active timer 2 of 144,000 ticks (100 ms left); stock 0, XP 8, mastery 1 / 0 XP, pool 200 | Advance to boundary, harvest |

All three starts had level 1, crop base XP 8, 7,200,000 ms interval, mastery divider 3, realm unlocked/current/true action counts 1/39/39 and zero skill XP, mastery XP and doubling modifiers. On the first two starts, five Compost gave level 100 and a reported 100% growth chance; planting consumed all three seeds and granted 8 XP. At one tick (50 ms) left, harvest returned false without changing the plot. One passive tick made it grown; another left it grown without awarding produce or XP. Harvest returned true, emptied and cleared the plot. Replant failed with no seeds. The saved-boundary export reproduced these boundary outcomes.

At mastery 1 the successful harvest gave 10 Potatoes, 80 harvest XP, 46.92121212121212 action mastery XP and 11.73030303030302 pool XP. In the spend control, spending 175 pool XP changed mastery to 3 after growth; harvest gave 12 Potatoes, 96 XP, 168.63291375291374 action mastery XP and 42.15822843822843 pool XP (mastery became 4). This distinguishes mastery at harvest from mastery at planting for these rewards. The observed mastery XP agrees with the [shared mastery formula](./skill-and-mastery-formulas.md) using the realm counts and `growthSeconds × quantity / divider` as the interval argument; using growth milliseconds instead overstates it 1,000-fold. This does not establish compost timing, failures, modifier rounding, seed-return probability, or other crop categories.

### One funded Potato planting

The v1.3.1 catalog (`skillTemplates` → `melvorD:Farming` → `masteryLevelBonuses`, level 1) adds `0.4` to `flatBasePrimaryProductQuantity` per mastery level, scoped to the crop. The plain harvest controls already include this bonus: `floor(5 + 0.4 × 1) × 2 = 10` and `floor(5 + 0.4 × 3) × 2 = 12`. Check for **additional** yield effects, not a zero total. These two observations do not establish how other yield modifiers round.

The [farm-plant start](../../fixtures/saves/farm-plant.txt) has `melvorD:AllotmentPlot1` empty (`state = 1`), no planted crop or compost, compost level `0`, and growth time `0`. To repeat the controlled setup on this plot, apply five [Compost](https://wiki.melvoridle.com/w/Compost) before planting three [Potato Seeds](https://wiki.melvoridle.com/index.php?title=Potato_Seeds&oldid=83210) (`melvorD:Potato_Seed`). Five is the cost of this setup, not a requirement for planting in general. See [Compost and Weird Gloop](https://wiki.melvoridle.com/index.php?title=Farming&oldid=86321#Compost_and_Weird_Gloop) and [Allotments](https://wiki.melvoridle.com/index.php?title=Farming&oldid=86321#Allotments_2).

- Planting awards `8` Farming XP immediately, no produce, and [no mastery XP](https://wiki.melvoridle.com/index.php?title=Farming&oldid=86321#Mastery_Experience). A new crop has not yet passed its growth check.
- For the grown controls above, harvesting clears the plot. If the harvest alone [passes the target XP](./bank-and-progression.md), stop before paying for another planting. Otherwise, with all five Compost and three seeds already available after bank locks and [task reservations](./township-tasks.md), harvesting then repeating the planting gives `80 + 8 = 88` or `96 + 8 = 104` immediate XP. The only produce is the original `10` or `12` Potatoes. This sum follows from the two [separate XP awards](https://wiki.melvoridle.com/index.php?title=Farming&oldid=86321#Gaining_Experience), not a second observed harvest.
- The original crop's inputs were paid before import. Do not subtract them again or fund the next planting with an average seed return. At mastery `1` and `3`, [returns have not unlocked](https://wiki.melvoridle.com/index.php?title=Farming&oldid=86321#Seed_Return_Chance). Budget the full three seeds and five Compost without crediting unverified preservation; the actual spend may be lower. Partial fertilisation, compost preservation, and a different yield or XP modifier are outside these controls.
- [Seed Pouch](https://wiki.melvoridle.com/w/Seed_Pouch) and [Seed Pouch II](https://wiki.melvoridle.com/w/Seed_Pouch_II) each consume one pouch per allotment planting and reduce the seed cost by one. [Farming boosts](https://wiki.melvoridle.com/w/Farming/Boosts#Cost_Reduction_Boosts) lists other seed-cost modifiers and [compost preservation](https://wiki.melvoridle.com/w/Farming/Boosts#Preservation_Boosts). The controlled five-Compost replant is not established if compost can persist after harvest; it also omits the extra pouch input. Require confirmed ordinary planting costs, no pouch, and no relevant compost preservation before using this budget.

### Three funded Potato cycles

[The three-cycle export](../../fixtures/saves/farm-three-cycles.txt) is the `farm-plant` start with nine seeds and fifteen Compost. In v1.3.1 Standard with all expansions, no mods and unchanged equipment, guarded reimports at constant random draws of `0.9999` and `0.4` produced the same results. Each of three plantings consumed three seeds and five Compost. Each reported `100%` growth chance, remained growing with one tick left, became grown on tick `144,000`, and was harvested immediately. Each harvest cleared the plot and Compost. A fourth planting failed with zero seeds. The unlocked and total realm action counts stayed at `1` and `39`.

| After harvest | Potatoes | Farming XP / level | Potato mastery XP / level | Pool XP | Current realm mastery levels |
| --- | ---: | --- | --- | ---: | ---: |
| 1 | 10 | 88 / 2 | 46.92121212121212 / 1 | 211.73030303030302 | 39 |
| 2 | 20 | 176 / 3 | 93.84242424242424 / 2 | 223.46060606060604 | 40 |
| 3 | 30 | 264 / 3 | 187.56674436674436 / 3 | 246.89168609168607 | 41 |

Planting XP and level were `8 / 1`, `96 / 2`, and `184 / 3`, respectively. These draws and successful crops do not establish random return or preservation rates. The separate published Compost rule supplies the survival guarantee; do not extrapolate a fourth harvest or a different mastery-counter setup from these results.

### When to count the next harvest

[Longer funded controls](./farming-crossings.md) supersede the three-harvest limit when the full realm unlock table, mastery counters, pool and unchanged setup are known. Follow the funded first allotment until supplies run out or the target is reached. For a single paid crop use the verified harvest-time mastery and bonus rounding; without the inputs for progression, do not infer subsequent mastery or pool awards.

A verified ordinary first allotment can resume after import with mastery or pool checkpoints active. Keep a paid crop's saved duration. If the crop's mastery is at least 50 or the pool is at least 25% when growth ends, no Compost is required for survival; still reserve all three new seeds and credit no refunds. When the existing pool already covers all remaining masteries, budget each [pool purchase](./bank-and-progression.md#woodcutting-level-and-pool-controls) at `T + 1 − XP` once. Reaching exactly `T` does not complete the mastery.

[Five ordinary Compost guarantee survival](https://wiki.melvoridle.com/index.php?title=Farming&oldid=86321#Compost_and_Weird_Gloop). Each adds 10 percentage points to the base 50% and must be applied **before** planting. The five applications correspond to the saved level `100` in these controls. This guarantee comes from the published rule, not the number of successful trials.

On a single unmodified Potato plot, allow `144,000 × 50 ms = 2 hours` per new planting. For a crop already growing, use only its remaining ticks. Growth can finish while away, but the harvest and any replanting require the player to return. Do not award produce, harvest XP, or mastery XP merely for elapsed time. Stop after the first award that passes the target. Otherwise pay for each new planting separately. Do not assume partial Compost is sufficient or that a saved timer also covers the next planting.

A single already-paid crop can have a known harvest without matching a full replay checkpoint. With five ordinary Compost, unchanged plain modifiers and Potato mastery `1` or `2` at harvest, [quantity](https://wiki.melvoridle.com/index.php?title=Farming&oldid=86321#Crop_Harvest_Quantity) is `floor(5 + 0.4 × mastery) × 2 = 10`, and [harvest XP](https://wiki.melvoridle.com/index.php?title=Farming&oldid=86321#Gaining_Experience) is `8 × 10 = 80`. Neither depends on the starting skill XP or realm mastery counts. If the single growing first allotment has the recorded full timer length and valid remaining ticks, wait those ticks and harvest once. Outside the recorded checkpoints, do not carry over the trials' mastery or pool gains or schedule another crop. Mastery `3` in the spend control was reached **after** growth; that control does not extend the three-cycle sequence.

[Mastery pool bonuses](https://wiki.melvoridle.com/index.php?title=Farming&oldid=86321#Mastery_Pool_Checkpoints) change mastery XP at `10%`, survival at `25%`, quantity at `50%`, and interval at `95%`. Check the new mastery level and pool after each harvest. Do not carry an unmodified rate across a new bonus, pool spend, gear change, or charge expiry.

## Item-Gated AoD Plot Unlocks (`melvorAoD:Giant_Clay_Pot`)

All 8 Atlas of Discovery Farming plots require `melvorAoD:Giant_Clay_Pot` plus GP:

| Plot ID | Farming Level | `Giant_Clay_Pot` Cost | GP Cost |
| --- | --- | --- | --- |
| `melvorAoD:AllotmentPlot16` | 5 | 20 | 10,000 |
| `melvorAoD:AllotmentPlot17` | 25 | 100 | 350,000 |
| `melvorAoD:AllotmentPlot18` | 55 | 200 | 100,000 |
| `melvorAoD:AllotmentPlot19` | 85 | 350 | 4,000,000 |
| `melvorAoD:HerbPlot13` | 5 | 20 | 10,000 |
| `melvorAoD:HerbPlot14` | 25 | 100 | 350,000 |
| `melvorAoD:HerbPlot15` | 55 | 200 | 900,000 |
| `melvorAoD:HerbPlot16` | 85 | 350 | 17,000,000 |

- **Combined total (all 8 AoD plots)**: `1,340` `melvorAoD:Giant_Clay_Pot` + `22,720,000 GP`.

## Base & Shop Farming Unlocks

- `melvorD:Farming_Skillcape` (requires Lv 99 Farming)
- `melvorD:Compost` and `melvorD:Weird_Gloop` (always available in Shop)

## Prioritization Rule

- Reserve exact item costs (`melvorAoD:Giant_Clay_Pot`) for all locked Farming plots (`state === 0`) at Tier 1 alongside open Township Tasks. Never dump `Giant_Clay_Pot` for Archaeology Museum Tokens while any AoD plot remains locked.
- Do not block selling excess Lv 99 seeds purely for crop Mastery unless explicitly requested.
