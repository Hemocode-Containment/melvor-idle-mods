# Active Cooking thresholds (v1.3.1)

Standard Shrimp controls measured an ordinary success cap of 100%, and a 75% cap with Pig + Mole. The pair lowers the cap; it does not subtract 25 points from an already capped display. Charged Cooking Gloves add 10 points to the raw chance but do not raise either cap. The last charged attempt uses the charged chance; the next attempt uses the uncharged chance.

## Controls and reconstruction

The full game ran Standard v1.3.1 with all expansions, no mods, automatic cloud saving off, and cloud writes blocked by a locked proxy. Each synthetic Combat-derived save has Elder Crown and Sunset Rapier, selects `melvorD:Shrimp`, and starts with 1,000 Raw Shrimp. The pair controls equip 1,000 Pig and 1,000 Mole tablets with 100 marks each. Summoning level was 1: the active pair was nevertheless observed, not inferred from the crafting level. Glove controls equip Cooking Gloves with two or one charge. Each save was strictly parsed, re-imported into isolated local slot #8 and checked before each real `cooking.action()` with the game loop stopped. Web decoding and reconstruction matched all 24 starting mastery levels and XP, chances, perfect chances, cap and coal modifiers, bank, equipment, marks, and charges. The active flag was false in the exported starting states; the trial started Cooking after re-import.

| Mastery | Plain | Pig + Mole | Two charges | Pair + two charges | Last charge | Pair + last charge |
| --- | --- | --- | --- | --- | --- | --- |
| 48 | [save](../../fixtures/saves/cooking-48-plain.txt) | [save](../../fixtures/saves/cooking-48-pair.txt) | [save](../../fixtures/saves/cooking-48-glove.txt) | [save](../../fixtures/saves/cooking-48-pair-glove.txt) | [save](../../fixtures/saves/cooking-48-last-glove.txt) | [save](../../fixtures/saves/cooking-48-pair-last-glove.txt) |
| 49 | [save](../../fixtures/saves/cooking-49-plain.txt) | [save](../../fixtures/saves/cooking-49-pair.txt) | [save](../../fixtures/saves/cooking-49-glove.txt) | [save](../../fixtures/saves/cooking-49-pair-glove.txt) | [save](../../fixtures/saves/cooking-49-last-glove.txt) | [save](../../fixtures/saves/cooking-49-pair-last-glove.txt) |
| 50 | [save](../../fixtures/saves/cooking-50-plain.txt) | [save](../../fixtures/saves/cooking-50-pair.txt) | [save](../../fixtures/saves/cooking-50-glove.txt) | [save](../../fixtures/saves/cooking-50-pair-glove.txt) | [save](../../fixtures/saves/cooking-50-last-glove.txt) | [save](../../fixtures/saves/cooking-50-pair-last-glove.txt) |
| 51 | [save](../../fixtures/saves/cooking-51-plain.txt) | [save](../../fixtures/saves/cooking-51-pair.txt) | [save](../../fixtures/saves/cooking-51-glove.txt) | [save](../../fixtures/saves/cooking-51-pair-glove.txt) | [save](../../fixtures/saves/cooking-51-last-glove.txt) | [save](../../fixtures/saves/cooking-51-pair-last-glove.txt) |

| Mastery | Raw, no gloves | Ordinary cap → chance | Pair cap → chance | Raw, charged gloves | Ordinary charged → chance | Pair charged → chance | Perfect chance |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 48 | 98.8 | 100 → 98.8 | 75 → 75 | 108.8 | 100 → 100 | 75 → 75 | 20 |
| 49 | 99.4 | 100 → 99.4 | 75 → 75 | 109.4 | 100 → 100 | 75 → 75 | 20 |
| 50 | 100 | 100 → 100 | 75 → 75 | 110 | 100 → 100 | 75 → 75 | 25 |
| 51 | 100.6 | 100 → 100 | 75 → 75 | 110.6 | 100 → 100 | 75 → 75 | 25 |

The ordinary values resolve the conflict between the wiki's [Success & Failure](https://wiki.melvoridle.com/index.php?title=Cooking&oldid=86932#Success_&_Failure) and [Item Mastery Unlocks](https://wiki.melvoridle.com/index.php?title=Cooking&oldid=86932#Item_Mastery_Unlocks). The observed pair agrees with the [synergy data](./summoning.md#pig--mole-active-cooking). When raw chance is unavailable, a capped display alone cannot recover excess needed to price a negative modifier.

## Outcomes and depletion

For each case, the first non-certain success roll was forced low or high, separately after re-import. Other rolls remained uncontrolled. At ordinary mastery 48 and 49, low succeeded and high failed. At 50 and 51 or with charged gloves, the success chance was 100%, so neither control forced a success roll. With the pair, low succeeded and high failed at every tested mastery and glove state. Successful actions produced one normal Shrimp or one `melvorD:Shrimp_Perfect`; failed pair actions produced 100 Coal Ore and no food. Ordinary failures produced neither food nor coal. Raw Shrimp generally fell by one; an observed pair success and an observed pair failure preserved it, consistent with uncontrolled preservation. Each pair action used two Pig and one Mole tablets in these trials, whether successful or failed.

A two-charge glove had one charge left after one action. With one charge initially, the first action used the charged chance and left zero; after it, ordinary mastery 48/49 reported 98.8/99.4%, while mastery 50/51 remained 100%. With the pair, all four remained at 75%. A second unforced action confirmed the depleted state and consumed another two Pig and one Mole tablets when equipped. The glove item remained equipped.

These are conditional tests of specific outcomes and reported chances, not estimates of natural odds, preservation, or guaranteed outcomes from a finite failure-free sample. Perfect selection, preservation, doubling, and the second action were not controlled. Other recipes, modifiers, modes, and cap changes were not measured by this experiment.

## Recipe XP and usable food

The v1.3.1 [Cooking: Perfect Cook](https://wiki.melvoridle.com/index.php?title=Cooking&oldid=86932#Perfect_Cook) section distinguishes normal and perfect ingredients and the setting to disable perfect cooks. [Shrimp: Creation](https://wiki.melvoridle.com/index.php?title=Shrimp&oldid=83227#Creation) and [Shrimp (Perfect): Creation](https://wiki.melvoridle.com/index.php?title=Shrimp_(Perfect)&oldid=59414#Creation) both list one Raw Shrimp, 5 base Cooking XP, 2 seconds and one food of the corresponding kind. [Salmon: Uses](https://wiki.melvoridle.com/index.php?title=Raw_Salmon&oldid=83213#Uses) also lists the same recipe XP for both results.

In the [v1.3.1 catalog](../../packages/web/static/catalog.json.gz.b64), `skillTemplates` → `melvorD:Cooking` → `actions` gives one `baseXp`, `baseQuantity` and `itemCosts` per recipe, with separate `productId` and `perfectProductId`. For example, Bread has base quantity 3 and costs one Bag of Flour. A certain active success earns the recipe XP even when the variant is random. Only a fixed variant can supply that specific ingredient on **every** success. Count the recipe amount before random doubling and require all the listed costs before preservation. This does not establish the event order at a mastery or pool change.
