# Township Economy (v1.3.1)

## Town Hall

- Requires Township level `80` and `40,000` population.
- Maximum `8`, built in Grasslands.
- Base cost: `100,000,000` GP, `100,000` each of Wood, Stone and Bar, `50,000` each of Herbs and Potions (before cost reductions).
- Each Town Hall adds `+10%` tax, worth `1.5` GP per citizen per hourly Township update.

The [Town Hall](https://wiki.melvoridle.com/w/Town_Hall) page states a technical tax cap of `100%` for mods, versus the `80%` unmodded cap. [Township § Repairing Buildings](https://wiki.melvoridle.com/w/Township#Repairing_Buildings) says Town Halls can degrade and that degraded buildings provide less resources or stats, but does not specify how efficiency affects their tax modifier or its rounding.

### Hourly update and repairs

[Township](https://wiki.melvoridle.com/index.php?title=Township&oldid=86296#Population) grants `1` base XP per citizen each hourly update. From level 15, [health](https://wiki.melvoridle.com/index.php?title=Township&oldid=86296#Health) has a `25%` chance per update to lose one percentage point, down to `20%`. Health affects population. Record it separately from Hall efficiency when comparing tax.

[Repairing Buildings](https://wiki.melvoridle.com/index.php?title=Township&oldid=86296#Repairing_Buildings) gives each building a `25%` chance per update to lose one efficiency point down to `20%`, except Storage and Soul Storage. Repairing **or building another copy in that biome** restores full efficiency. Do not charge both. For a damaged building, the published resource cost before rounding is `base cost / 3 × count in biome × (1 − building discount) × (1 + net repair cost modifier) × (1 − efficiency)` using fractions, with a minimum of one resource. The building discount caps at `80%`. The [Superior Township Skillcape](https://wiki.melvoridle.com/w/Superior_Township_Skillcape) costs `10,000,000 GP` at Township 120 and reduces building resource costs by `20%`, not GP.

### Controlled hourly payouts

A damaged Hall still provided at least one Hall's tax in these controls. At two Halls and `97%` efficiency the rate was `19.4%`, not `20%` or `19%`. Education did not multiply Township XP. The current rate describes one update under the current conditions, not income available before the update or a forecast of later payouts.

All seven saves were exported from synthetic [Cape Economy](../../fixtures/saves/economy.txt) in v1.3.1 `?12097`, Standard, all expansions, no mods or equipped gear. The game loop was stopped in isolated local slot 8 with cloud writes blocked and automatic cloud saving off. Each idle export parsed to exact EOF without warnings, was reconstructed on the web path, and was imported back into that slot byte for byte and decoded. After reimport, calling `updateAllBuildingProvidedStatsMultiplier()`, `computeBuildingTownStats()`, `computeWorship()`, `computeProvidedStats(true)` and `computeTownStats()` in order reproduced the starting timer, population, tax and GP rate in every row.

Township was level `80` (`1,986,069` XP), with `25,000,000` GP, health `100`, no worship, `100` Grasslands Gardens and `72` seasonal updates remaining. XP and building cost modifiers were zero. Spring had `50` education, `250` happiness (`248.5` with worn Gardens), `−25%` repair cost and no GP bonus. Summer had `25` education, `200` happiness, `−10%` repair cost and `+25%` Township GP. Halls and repair reserves were supplied, not purchased. Each non-GP repair resource started at `3,000`.

Each save started two timer ticks before the hourly update. The first `passiveTick()` changed only the timer to one tick left. In the repair arms, `repairBuilding` ran then, before the second `passiveTick()`. That second tick paid the following **gross** amounts, advanced the update count from zero to one and reset the timer to `72,000`. The two repair costs below are separate from those payouts.

| Starting save | Halls × efficiency | Gardens | Population | Hall multiplier | Tax | Starting GP/update | GP paid | XP paid |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [Spring, one Hall](../../fixtures/saves/hall-single-worn.txt) | 1 × 97% | 100% | 126,035 | 1 | 10% | 189,052 | 189,052 | 126,035 |
| [Spring, low efficiency](../../fixtures/saves/hall-double-low.txt) | 2 × 49% | 100% | 126,035 | 1 | 10% | 189,052 | 189,052 | 126,035 |
| [Spring, no repair](../../fixtures/saves/hall-double-worn.txt) | 2 × 97% | 100% | 126,035 | 1.94 | 19.4% | 366,761 | 366,761 | 126,035 |
| [Spring, repair Halls](../../fixtures/saves/hall-double-repair.txt) | 2 × 97% | 100% | 126,035 | 1.94 | 19.4% | 366,761 | 366,761 | 126,035 |
| [Summer, no repair](../../fixtures/saves/hall-double-summer.txt) | 2 × 97% | 100% | 108,030 | 1.94 | 19.4% | 392,959 | 392,959 | 108,030 |
| [Spring, worn Gardens](../../fixtures/saves/gardens-worn.txt) | 2 × 97% | 97% | 125,494 | 1.94 | 19.4% | 365,187 | 365,187 | 125,494 |
| [Spring, repair Gardens](../../fixtures/saves/gardens-repair.txt) | 2 × 97% | 97% | 125,494 | 1.94 | 19.4% | 365,187 | 366,761 | 126,035 |

- Spring production was `13.125` Food, `30` Wood, `37.5` Stone, `7.5` Ore and `7.5` Coal. Summer produced `9.375`, `25`, `25`, `5` and `5`, respectively.
- Repairing the Halls cost the quoted `1,500,000` GP, `1,500` each of Wood, Stone and Bar, and `750` each of Herbs and Potions. Efficiency reached `100%` and the multiplier reached `2`, but the next payout and `computeTownStats()` alone still used `19.4%`. Only the full refresh above showed `20%` and `378,105` GP. In Summer, natural deterioration to `96%` likewise left the old tax in place until the full refresh showed `19.2%` and `388,908` GP.
- Repairing Gardens cost the quoted `1,875` GP, `225` Wood, `75` Stone and `75` Planks. Population rose immediately to `126,035`, so the next update paid `541` more XP and `1,574` more GP than the worn control. Both repairs cleared the corresponding quote.
- In the unrepaired Spring pair of Halls, health fell to `99`, leaving `124,774` citizens and a displayed `363,092` GP after the first payout. The second update paid those values. Twelve subsequent updates after the first all paid the preceding readings, but Hall efficiency stayed at `97%`. This does not establish the natural delay before a changed Hall modifier takes effect.

### Save reconstruction

`skills.melvorD:Township.skillSpecific.tickTimer` counts **game ticks**, not hourly updates. For a created town with an active timer, `1 ≤ ticksLeft ≤ maxTicks = 72,000`, the next update is `ticksLeft × 50 ms` away. Two ticks mean **100 ms to one payout**. An inactive, missing, or inconsistent timer does not establish a wait of one hour. `townData.seasonTicksRemaining` counts seasonal updates, not game ticks.

Use the current population for **one** no-intervention XP payment in the observed Standard Spring and Summer conditions, with no worship or XP modifier. The Spring-to-Summer boundary below pays the Spring reading. Other season boundaries remain unverified. A repair, new construction, or modifier change requires a fresh reading. The first payment cannot fund a purchase before it occurs.

The hourly clock runs while away. After the next update, read the new population, health, building efficiencies, season, and timer before estimating another payment. A timer reset to `72,000` establishes the next interval, not the next payment. In the unrepaired Spring control, repeating the starting population for the second payment would overstate it by `126,035 − 124,774 = 1,261 XP`. Do not charge for a repair or assume a repair restores the previous population without a new reading.

### Reimported repairs and Spring boundary

Using the same isolation, version, and setup as the controls above, refresh the five stats, advance one game tick, and export with one tick left. For [hall-after-repair](../../fixtures/saves/hall-after-repair.txt), repair the Halls before export. For [gardens-after-repair](../../fixtures/saves/gardens-after-repair.txt), repair the Gardens. For [hall-spring-end](../../fixtures/saves/hall-spring-end.txt), set Spring to one seasonal update remaining and do not repair. Each export strict-parsed to exact EOF, and was reimported and decoded twice. The immediate control and both reimports were each refreshed and advanced once (nine trials).

All nine paid `126,035 XP` and reset the timer to `72,000`. The Hall repair started with `23,500,000 GP`, Halls at `100%`, Gardens at `100%`, and population `126,035`: the active session still paid `366,761` at `19.4%`, but both reimports paid `378,105` at `20%`. The Gardens repair started with `24,998,125 GP`, Halls at `97%`, Gardens at `100%`, and population `126,035`: all paid `366,761` at `19.4%`. The Spring-end save started with `25,000,000 GP`, Halls at `97%`, Gardens at `100%`, and population `126,035`: all paid `366,761` at `19.4%` before changing to Summer with `72` updates left. After reimport, the Summer display read `453,726` with Halls at `96%` or `458,452` with Halls at `97%`; neither is evidence of a second payment. Import reconstruction refreshes Hall tax, unlike the stale active-session quote.

For a positive Hall count, the refreshed observations fit `max(1, count × efficiency / 100)` Hall equivalents, at `10` tax percentage points each. No Halls contribute zero. The observed GP amounts fit `floor(population × 15 × tax / 100 × (1 + Township GP bonus / 100))`. One Hall paid `189,052` rather than `189,052.5`. Summer paid `392,959`, not `392,958` from truncating before the bonus. With a zero XP modifier the payout was one XP per citizen, even at `50` education.

These are refreshed rates. Do not apply them immediately after every repair or deterioration, extrapolate them across seasons, infer deterioration probabilities from these runs, or spend a prorated future payout. A payback estimate still needs the timing of modifier refreshes, population changes, repair funding, and future production and costs. If Hall efficiency is missing, the adapter and economy summary leave tax and GP unspecified rather than treating them as zero.

## Township pets

[Shop § Township](https://wiki.melvoridle.com/w/Shop#Township) lists each of these six Base Game pets at **1,000,000 GP**. [Pets § Township Pets](https://wiki.melvoridle.com/w/Pets#Township_Pets) confirms the two requirements below. The linked pet pages give the Pet IDs. The building is [Malcs Cats](https://wiki.melvoridle.com/w/Malcs_Cats) (`melvorF:Malcs_Cats`, maximum `10`), not a count of all town buildings.

| Pet ID | Township level | Malcs Cats built |
| --- | ---: | ---: |
| [melvorF:Marcy](https://wiki.melvoridle.com/w/Marcy) | 35 | 1 |
| [melvorF:Roger](https://wiki.melvoridle.com/w/Roger) | 35 | 2 |
| [melvorF:Ace](https://wiki.melvoridle.com/w/Ace) | 40 | 4 |
| [melvorF:Layla](https://wiki.melvoridle.com/w/Layla) | 60 | 6 |
| [melvorF:MisterFuzzbutt](https://wiki.melvoridle.com/w/Mister_Fuzzbutt) | 80 | 8 |
| [melvorF:OctaviusLepidus](https://wiki.melvoridle.com/w/Octavius_Lepidus_VIII) | 95 | 10 |

Buildings are requirements, not payments. Buying all six from scratch with the requirements already met costs `6 × 1,000,000 = 6,000,000 GP` and requires ten buildings, not the sum of the counts. Each funded purchase is a shop action with no additional training or pet rolls. Neither meeting the gates nor reserving GP alone awards a pet. This prices no future construction, level gains, GP farming or time saved by the purchased effects.
[B](https://wiki.melvoridle.com/w/Pets#Acquiring_Pets) rolls once per hourly Township tick at a base chance of `1/120`. That gives an average of `120` rolls, not a guaranteed unlock after five days. See also the [skill pet formulas](./skill-and-mastery-formulas.md).

## GP modifiers

Township GP modifiers apply to tax income; global GP modifiers do not. See [gp-modifiers.md](./gp-modifiers.md).

## Gem Gloves

`500,000` GP per `2,000` charges.

Sources: wiki pages `Town_Hall`, `Township`, `Gem_Gloves`.
