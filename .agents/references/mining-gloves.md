# Mining Gloves & Gem Gloves (Melvor Idle v1.3.1)

On Copper Ore, **rock mastery doubled ore, not normal gems**. Charged Gem Gloves added 100 percentage points to the normal gem roll. They did not grant a second roll. These results affect expected gem supplies, sale proceeds, and the value of [Terra](./astrology-constellations.md).

- **Mining Gloves (`melvorD:Mining_Gloves`)** cost `75,000 GP` for `500` charges (`150 GP/charge`). Each eligible action consumes one charge and doubles ore before any chance to double it again.
- **Gem Gloves (`melvorD:Gem_Gloves`)** cost `500,000 GP` for `2,000` charges (`250 GP/charge`). Each eligible action consumes one charge and adds 100 percentage points before the off-item multiplier. That guaranteed the normal gem roll in the tested setups; sufficiently negative modifiers can lower the calculated chance. A separate gem doubling check follows.
- Neither glove works on Rune Essence or gem veins. The [normal gem table](https://wiki.melvoridle.com/index.php?title=Gem_Gloves&oldid=65636#Gem_Drop_Rates) has weight 40: Topaz 20, Sapphire 7, Ruby 7, Emerald 4, Diamond 2.

## Copper Ore controls

These are synthetic Standard saves from v1.3.1 `?12097`, all expansions, no loaded mods. The [combat seed](../../fixtures/saves/hp99-none.txt) had 99 Hitpoints, Auto Eat III, 100 Sharks, an Elder Crown and Sunset Rapier equipped, no course, and no prior Copper mastery. No Mole or Octopus was equipped. Set Copper mastery XP to the level threshold plus one, Terra's second unique slot to rank 0 or 1, and equip only the indicated extra gear. The Clue Chasers Insignia added `10%` off-item chance. Export idle, strict-parse, reconstruct in the web adapter, and reimport the exact save into local slot #8. Match the recorded state before starting Mining. Automatic cloud saving was off and writes were blocked.

Each link is a starting save. The two ordinary columns differ only in Terra's gem rank. Ore and gem columns are the game's doubling chances, **not** frequencies estimated from the trials.

| Copper mastery | Terra 0 | Terra 1 | Ore | Gem |
| --- | --- | --- | ---: | ---: |
| 9 | [1%](../../fixtures/saves/mining-9-terra-0-ordinary-no-insignia.txt) | [2%](../../fixtures/saves/mining-9-terra-1-ordinary-no-insignia.txt) | 0% | 0% |
| 10 | [1%](../../fixtures/saves/mining-10-terra-0-ordinary-no-insignia.txt) | [2%](../../fixtures/saves/mining-10-terra-1-ordinary-no-insignia.txt) | 1% | 0% |
| 89 | [1%](../../fixtures/saves/mining-89-terra-0-ordinary-no-insignia.txt) | [2%](../../fixtures/saves/mining-89-terra-1-ordinary-no-insignia.txt) | 8% | 0% |
| 90 | [1%](../../fixtures/saves/mining-90-terra-0-ordinary-no-insignia.txt) | [2%](../../fixtures/saves/mining-90-terra-1-ordinary-no-insignia.txt) | 9% | 0% |
| 98 | [1%](../../fixtures/saves/mining-98-terra-0-ordinary-no-insignia.txt) | [2%](../../fixtures/saves/mining-98-terra-1-ordinary-no-insignia.txt) | 9% | 0% |
| 99 | [1%](../../fixtures/saves/mining-99-terra-0-ordinary-no-insignia.txt) | [2%](../../fixtures/saves/mining-99-terra-1-ordinary-no-insignia.txt) | 15% | 0% |

The other 20 controls gave these raw percentages at both mastery levels. A value above 100% still triggered just one successful check.

| Gear and starting charges | Mastery 9, Terra 0 | Mastery 9, Terra 1 | Mastery 99, Terra 0 | Mastery 99, Terra 1 |
| --- | ---: | ---: | ---: | ---: |
| Insignia | [1.1%](../../fixtures/saves/mining-9-terra-0-ordinary-insignia.txt) | [2.2%](../../fixtures/saves/mining-9-terra-1-ordinary-insignia.txt) | [1.1%](../../fixtures/saves/mining-99-terra-0-ordinary-insignia.txt) | [2.2%](../../fixtures/saves/mining-99-terra-1-ordinary-insignia.txt) |
| Gem Gloves, 2 | [101%](../../fixtures/saves/mining-9-terra-0-gem-gloves-no-insignia.txt) | [102%](../../fixtures/saves/mining-9-terra-1-gem-gloves-no-insignia.txt) | [101%](../../fixtures/saves/mining-99-terra-0-gem-gloves-no-insignia.txt) | [102%](../../fixtures/saves/mining-99-terra-1-gem-gloves-no-insignia.txt) |
| Gem Gloves, 1 | [101%](../../fixtures/saves/mining-9-terra-0-last-gem-glove-no-insignia.txt) | [102%](../../fixtures/saves/mining-9-terra-1-last-gem-glove-no-insignia.txt) | [101%](../../fixtures/saves/mining-99-terra-0-last-gem-glove-no-insignia.txt) | [102%](../../fixtures/saves/mining-99-terra-1-last-gem-glove-no-insignia.txt) |
| Gem Gloves, 1 + Insignia | [111.1%](../../fixtures/saves/mining-9-terra-0-last-gem-glove-insignia.txt) | [112.2%](../../fixtures/saves/mining-9-terra-1-last-gem-glove-insignia.txt) | [111.1%](../../fixtures/saves/mining-99-terra-0-last-gem-glove-insignia.txt) | [112.2%](../../fixtures/saves/mining-99-terra-1-last-gem-glove-insignia.txt) |
| Mining Gloves, 1 | [1%](../../fixtures/saves/mining-9-terra-0-mining-glove-no-insignia.txt) | [2%](../../fixtures/saves/mining-9-terra-1-mining-glove-no-insignia.txt) | [1%](../../fixtures/saves/mining-99-terra-0-mining-glove-no-insignia.txt) | [2%](../../fixtures/saves/mining-99-terra-1-mining-glove-no-insignia.txt) |

1. With the game loop stopped, start Copper Ore and call `mining.action()` once. In separate bank trials force only the first non-certain gem draw after `getRockGemChance` to `0` or `0.999999999999`. Check bank deltas and remaining charges. Each ordinary or Mining Gloves pair gave one gem then none. Gem Gloves gave one in both trials. Two charges became one. One became zero, and the ordinary chance returned immediately (`1%`, `2%`, `1.1%`, or `2.2%`). The next action ran without forced draws. Mining Gloves gave two ore, or four with a successful ore double, for one charge.
2. Independently reimport each start for each draw and trace the real action. Log `getRockGemChance`, its `rollPercentage` call, `addRandomGemReward`, and the nested gem doubling roll. Override `Math.random` only during the targeted rolls, using the same low or high value for both. A failed gem check stopped there. A success called the reward once and tested doubling at `0%`, which failed even on the low control. With Terra 1, Insignia, and the last Gem Gloves charge, both traces were `112.2 → success → one reward → 0% double, false`. The single check in the action trace, not a finite run of single drops, distinguishes a guarantee from a second roll.

## Applying the results

[Rock mastery](https://wiki.melvoridle.com/index.php?title=Mining&oldid=87058#Item_Mastery_Unlocks) adds `floor(min(m, 90) / 10) + (m >= 99 ? 6 : 0)` percentage points to ore doubling. The [catalog](../../packages/web/static/catalog.json.gz.b64) scopes these `skillItemDoublingChance` bonuses to the rock (`autoScopeToAction`). Do not apply them to the gem reward. [Normal gems](https://wiki.melvoridle.com/index.php?title=Mining&oldid=87058#Normal_Gems) can double, including guaranteed ones. Use skill-wide doubling without the rock bonus or Mining Gloves' ore multiplier. These controls did not measure a positive skill-wide doubling bonus, familiar rewards, natural odds, or an action crossing a mastery threshold.

For each constant setup, the raw gem chance is `(1 + miningGemChance) × (1 + offItemChance / 100)%`, including `+100` only for charged Gem Gloves. Clamp the probability, not the input modifier. Expected gems are `eligible actions × probability × (1 + gem doubling probability)`. Split at charge exhaustion and changes to these modifiers, not at ore-only mastery tiers. Terra's extra credit is the difference between boosted and original expectations. At the cap it is zero.

The expected sale price is `(20×225 + 7×335 + 7×555 + 4×555 + 2×1,150) / 40 = 381.25 GP` per gem. With no gem doubling and the tested non-negative modifiers, 2,000 charged actions give 2,000 gems at any tested mastery. Expected sales are `762,500 GP`, or `262,500 GP` net after one `500,000 GP` purchase. This excludes ore. Compared with mining without gloves at 1%, subtract the 20 ordinary gems forgone (`7,625 GP`) for an incremental `254,875 GP`.

Before correction, `beginners-guide:gem-gloves` at mastery 1 used a `1.004` multiplier, overstating sales by `3,050 GP`. The mastery 99 web reconstruction also applied the ore multiplier to Topaz (`0.00575` per ordinary action instead of `0.005`), and equipped Gem Gloves could confer the guarantee without a charge input. The captured mastery, gem modifier, off-item bonus, skill-wide doubling, and Gem Gloves charges matched the 32 starting saves. The errors were in using those values for repeated actions. Current methods now distinguish uncharged ore from the two mutually exclusive charged glove variants; finite routes consume owned charges, while recurring GP estimates price replacement packs.