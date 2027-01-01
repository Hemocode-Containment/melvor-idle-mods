# Mining Gloves & Gem Gloves (Melvor Idle v1.3.1)

Read this file when accounting for charged Mining gloves in rate or supply calculations.

- **Mining Gloves (`melvorD:Mining_Gloves`)**: Shop purchase costs `75,000 GP` and grants `500` charges (`150 GP / charge`). Each time an **ore** is mined while equipped, ore received is doubled and `1` charge is consumed. No effect on Rune Essence or gem veins.
- **Gem Gloves (`melvorD:Gem_Gloves`)**: Shop purchase costs `500,000 GP` and grants `2,000` charges (`250 GP / charge`). Each time an **ore** is mined while equipped with a charge remaining, one gem is granted from the standard gem table (100% gem chance) and `1` charge is consumed. No effect on Rune Essence or gem veins.
- **Gem table weights (total 40)**: Topaz `20`, Sapphire `7`, Ruby `7`, Emerald `4`, Diamond `2`.
- **Rock mastery**: [Mining, Item Mastery Unlocks](https://wiki.melvoridle.com/index.php?title=Mining&oldid=87058#Item_Mastery_Unlocks) gives no doubling at levels 1–9, then 1 percentage point per 10 levels through 90, and **15% total** at 99. For rock mastery `m`, the bonus is `floor(min(m, 90) / 10) + (m >= 99 ? 6 : 0)` percentage points. It is not a bonus per Mining skill level.
- **Which drops double**: [Mining, Normal Gems](https://wiki.melvoridle.com/index.php?title=Mining&oldid=87058#Normal_Gems) says all normal gems can double, including those guaranteed by Gem Gloves. [Mining, Doubling Boosts](https://wiki.melvoridle.com/index.php?title=Mining/Boosts&oldid=86145#Doubling_Boosts) includes the chance to double items in Mining. The [v1.3.1 catalog](../../packages/web/static/catalog.json.gz.b64), `skillTemplates` → `melvorD:Mining` → `masteryLevelBonuses`, identifies both mastery tiers as that same `melvorD:skillItemDoublingChance`, scoped to the rock (`autoScopeToAction`). The skill-wide chance excludes them. Add the selected rock's bonus once to the chance for its primary product and once to the chance for each normal gem drop. This does not require the two rolls to be independent.
- Gem Gloves guarantee a separate gem roll per eligible Mining action; normal Mining gem chance is `(1 + miningGemChance) * (1 + offItemChance / 100)%` (see `non-combat-skills-completion.md`).

## Gem sales at fixed mastery

The [Gem Gloves drop table](https://wiki.melvoridle.com/index.php?title=Gem_Gloves&oldid=65636#Gem_Drop_Rates) gives an expected sale price of `(20×225 + 7×335 + 7×555 + 4×555 + 2×1,150) / 40 = 381.25 GP` per gem. At fixed mastery 1 with no other doubling, 2,000 eligible charges guarantee 2,000 gems. Selling those gems alone gives `2,000 × 381.25 = 762,500 GP` in expectation, or `262,500 GP` after one `500,000 GP` purchase without a discount. This excludes ore, any extra ordinary roll, and mastery gained while mining.

Before correction, `beginners-guide:gem-gloves` on the fresh checkpoint with `500,000 GP` used a `1.004` multiplier at mastery 1. That produced `2,008` expected gems, `765,550 GP` gross and `265,550 GP` net. The excess was `8 × 381.25 = 3,050 GP`, not an observed game reward.
