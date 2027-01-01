# Smithing coal and additional bars (v1.3.1)

[Smithing, Skillcape and Summoning boosts](https://wiki.melvoridle.com/w/Smithing#Summoning_Boosts), [Smithing Skillcape, effect](https://wiki.melvoridle.com/w/Smithing_Skillcape) and [Superior Smithing Skillcape, effect](https://wiki.melvoridle.com/w/Superior_Smithing_Skillcape) give −50%, −75%, Devil + Salamander −3 coal, and a 50% chance of one additional standard bar that cannot double with the superior cape. They do not resolve the minimum or application order.

## Reproduction

Official web game, Standard, all expansions active, no mods, isolated local slot 8 with cloud writes blocked. Start with the [mastery 10 control](../../fixtures/saves/smithing-mastery-10.txt) from [Smithing crossings](./smithing-crossings.md). Same equipment and funding, including 128 Coal Ore. Equip the indicated cape at skill 99 or, for Superior, 120 (104,273,168 XP). For paired controls set Summoning to 99, 61 marks each, Devil in Summon 1 and Salamander in Summon 2, 100 tablets each except where specified. No other active Smithing effects. Strict decode: exact end, no warnings or mods. Reimport each export byte-for-byte and refresh provided, mastery and combat stats. Compare equipment, synergy, stock, XP, mastery, costs, pool and idle state with the export and web reconstruction. Web Base Game level is capped at 99; use virtual level for 120.

Start each recipe and run two actual `action()` completions before stopping. Use Bronze Bar as the no-coal control, then the five coal recipes in table order. Record costs, inventory and tablet differences, interval, preservation and doubling around each completion. Fix `Math.random()` at 0.999999 to exercise consumption and ordinary yield; restore it afterwards. The other controlled draws below distinguish branches, not odds.

## Coal consumed per action

| Setup | Steel | Mithril | Adamantite | Runite | Dragonite |
| --- | ---: | ---: | ---: | ---: | ---: |
| No effects | 2 | 4 | 6 | 8 | 12 |
| [Ordinary](../../fixtures/saves/smithing-cape-mastery-10.txt) | 1 | 2 | 3 | 4 | 6 |
| [Superior](../../fixtures/saves/smithing-coal-superior.txt) | 1 | 1 | 2 | 2 | 3 |
| [Pair](../../fixtures/saves/smithing-coal-pair.txt) | 1 | 1 | 3 | 5 | 9 |
| [Ordinary + pair](../../fixtures/saves/smithing-coal-ordinary-pair.txt) | 1 | 1 | 1 | 1 | 3 |
| [Superior + pair](../../fixtures/saves/smithing-coal-superior-pair.txt) | 1 | 1 | 1 | 1 | 1 |

All 72 completions took 2,000 ms, gave one bar, consumed the displayed costs and used the original non-coal ingredients. The first took mastery 9 → 10 and doubling 0 → 5%; the next began with 5%. For these five recipes the table equals `max(1, ceil(listed × (1 + percent / 100)) + flat)`. Adamantite at −75% costs 2, not 1. Runite with the ordinary cape and pair costs 1, not `ceil((8 − 3) / 2) = 3`. This is a deduction for the tested inputs, not a general rounding rule for other recipes. In live queries the coal-specific cost getters already included the percentage and flat changes as positive reductions. Do not apply them twice.

With the pair, preservation read 5% instead of zero. A coal action used one tablet of each kind on this branch; Bronze consumed neither. Reimport [one tablet each](../../fixtures/saves/smithing-coal-last-pair.txt) and do Dragonite first. It consumed 1 Dragonite Ore, 2 Runite Ore, 3 coal and both tablets. Preservation became 0%; the next action cost the same ores and 6 coal. Do not extend the paired discount indefinitely or rank it without accounting for tablet supply, depletion and other effects. These trials do not establish all charge-preservation branches.

## Superior yield and ordinary cape crossings

Reimport Superior separately for constant draws 0.5, 0.2 and 0.001. The six pairs gave respectively 1 then 1, 2 then 2, and 2 then 3 bars. A 0.2 pass across all 115 recipes gave one extra product on both completions of only Bronze, Iron, Steel, Gold, Mithril, Adamantite, Runite, Dragonite and Silver Bars. Thus for these standard bars add the wiki's `0.50 × 1` after expected ordinary doubling, not to the base quantity. The additional bar is not guaranteed. These controls do not verify all mastery or pool transitions with Superior.

Repeat the [crossing protocol](./smithing-crossings.md) at 99, equipped with the ordinary cape, including resetting the starting pool before each recipe in the pool series. Reimported starting saves for mastery [10](../../fixtures/saves/smithing-cape-mastery-10.txt), [20](../../fixtures/saves/smithing-cape-mastery-20.txt), [30](../../fixtures/saves/smithing-cape-mastery-30.txt), [40](../../fixtures/saves/smithing-cape-mastery-40.txt), [50](../../fixtures/saves/smithing-cape-mastery-50.txt), [60](../../fixtures/saves/smithing-cape-mastery-60.txt), [70](../../fixtures/saves/smithing-cape-mastery-70.txt), [80](../../fixtures/saves/smithing-cape-mastery-80.txt), [90](../../fixtures/saves/smithing-cape-mastery-90.txt), [99](../../fixtures/saves/smithing-cape-mastery-99.txt), and pool [10](../../fixtures/saves/smithing-cape-pool-10.txt), [25](../../fixtures/saves/smithing-cape-pool-25.txt), [50](../../fixtures/saves/smithing-cape-pool-50.txt), [95](../../fixtures/saves/smithing-cape-pool-95.txt) percent. All 1,610 pairs matched the unmodified interval, mastery and pool XP, preservation, doubling and base output; only coal changed, as above. Not evidence for relics, other cost modifiers, stacked capes, expansion recipes, other modes or an acquisition route.
