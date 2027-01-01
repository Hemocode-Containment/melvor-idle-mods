# Completion Log & Base Game Cape of Completion Mechanics (Melvor Idle v1.3.1)

Read this file when computing completion percentages, tracking Base Game (`melvorBaseGame`) counts, or evaluating `Cape_of_Completion` unlock requirements.

## Base Game Completion Formula (`totalProgressBaseGame`)

- `Completion.prototype.computeTotalProgressPercent("melvorBaseGame")` averages the five category percentages equally:
  $$\text{Total\%} = \frac{\text{Skill\%} + \text{Mastery\%} + \text{Item\%} + \text{Monster\%} + \text{Pet\%}}{5}$$
- `CompletionMap.prototype.getCompValue("melvorBaseGame")` sums keys `"melvorD"` and `"melvorF"` (`getSumOfKeys(["melvorD", "melvorF"])`).
- Each category percent is `(100 * current) / maximum` (`100` if `maximum === 0`).
- **Even when expansions (`melvorTotH`, `melvorAoD`, `melvorItA`) are installed**, Base Game completion (`"melvorBaseGame"`) counts only `"melvorD"` and `"melvorF"` entries:
  - **Skills**: `24` Base Game skills (`8` combat, `16` non-combat) capped at level `99` (`24 * 99 = 2,376` Base Game skill levels; TotH levels `100`–`120` belong to `"melvorTotH"`).
  - **Mastery**: `15` Base Game mastery skills, `555` mastery actions × `99` = `54,945` mastery points. Township has no mastery. Do not count a recipe merely because it occurs in a skill's list of actions.
  - **Items**: `1,281` non-ignored (`!item.ignoreCompletion`) `"melvorD"`/`"melvorF"` items (`game.stats.itemFindCount(item) > 0`).
  - **Monsters**: `161` non-ignored (`!monster.ignoreCompletion`) `"melvorD"`/`"melvorF"` monsters (`game.stats.monsterKillCount(monster) > 0`).
  - **Pets**: `56` non-ignored (`!pet.ignoreCompletion`) `"melvorD"`/`"melvorF"` pets (`game.petManager.isPetUnlocked(pet)`).

### Why 556 recipes and actions give only 555 mastery targets

[Completion Log § Categories](https://wiki.melvoridle.com/w/Completion_Log#Categories) requires level 99 for each mastery. [Mastery § The Mastery Pool](https://wiki.melvoridle.com/w/Mastery#The_Mastery_Pool) gives 500,000 pool XP per mastery action. The [Cooking checkpoint table](https://wiki.melvoridle.com/index.php?title=Cooking&oldid=86932#Mastery_Pool_Checkpoints) gives 1,550,000 XP at 10% without expansions. Thus `1,550,000 / 0.10 / 500,000 = 31` Cooking masteries, not 32. The [Lemon Cake recipe](https://wiki.melvoridle.com/w/Lemon_Cake#Creation) requires prior Red Herring and Abnormal Log finds and level 99 in all Cooking masteries; it cannot itself be a prerequisite mastery.

The [v1.3.1 catalog](../../packages/web/static/catalog.json.gz.b64) agrees: `skillTemplates` for Cooking lists `melvorF:Lemon_Cake` with `hasMastery: false`, and `totalMasteryActionsByNamespace` gives 30 demo plus one full-game mastery. Summing the two Base Game namespace counts across Woodcutting, Fishing, Firemaking, Cooking, Mining, Smithing, Thieving, Farming, Fletching, Crafting, Runecrafting, Herblore, Agility, Summoning and Astrology gives `9 + 23 + 9 + 31 + 11 + 115 + 23 + 24 + 57 + 57 + 84 + 30 + 51 + 20 + 11 = 555`. A non-mastery recipe contributes neither a starting level nor an outstanding mastery task. This does not establish eligibility to craft it or change the Item Log.

## `Cape of Completion` (`melvorF:Cape_of_Completion`) Rules

- **Does not require itself**: `melvorF:Cape_of_Completion` has `ignoreCompletion: true`, so it is excluded from Item Completion denominators.
- **Shop purchase & equip requirement**: `CompletionRequirement` of `100%` in namespace `"melvorBaseGame"`.
- **Shop purchase cost**: `200,000,000 GP` (`200M GP`).
- **Expansion coexistence**: Although `totalProgressBaseGame` ignores expansion items/levels/monsters/pets, an expansion-enabled save may already own expansion gear, Cartography buffs, or level 100–120 capes that speed up Base Game tasks if enabled.

## Completion Log UI Hooks (Verified on `Completion.prototype`)

- `game.completion.setVisibleCompletion(namespace)` updates `visibleCompletion`, toggles `.btn-visible-completion-${ns}` button classes (`btn-info` vs `btn-outline-info`), and re-queues skill/mastery renders.
- `buildCompletionProgress(container, progressMap, totalCategory)` builds rows for `"melvorTrue"`, `"melvorBaseGame"`, and each registered expansion namespace (`"melvorTotH"`, `"melvorAoD"`, `"melvorItA"`, or modded namespaces).
