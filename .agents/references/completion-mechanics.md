# Completion Log & Base Game Cape of Completion Mechanics (Melvor Idle v1.3.1)

Read this file when computing completion percentages, tracking Base Game (`melvorBaseGame`) counts, or evaluating `Cape_of_Completion` unlock requirements.

## Base Game Completion Formula (`totalProgressBaseGame`)

- `Completion.prototype.computeTotalProgressPercent("melvorBaseGame")` averages the five category percentages equally:
  $$\text{Total\%} = \frac{\text{Skill\%} + \text{Mastery\%} + \text{Item\%} + \text{Monster\%} + \text{Pet\%}}{5}$$
- `CompletionMap.prototype.getCompValue("melvorBaseGame")` sums keys `"melvorD"` and `"melvorF"` (`getSumOfKeys(["melvorD", "melvorF"])`).
- Each category percent is `(100 * current) / maximum` (`100` if `maximum === 0`).
- **Even when expansions (`melvorTotH`, `melvorAoD`, `melvorItA`) are installed**, Base Game completion (`"melvorBaseGame"`) counts only `"melvorD"` and `"melvorF"` entries:
  - **Skills**: `24` Base Game skills (`8` combat, `16` non-combat) capped at level `99` (`24 * 99 = 2,376` Base Game skill levels; TotH levels `100`–`120` belong to `"melvorTotH"`).
  - **Mastery**: `15` Base Game mastery skills (`556` Base Game actions × `99` mastery cap = `55,044` total mastery points; `Township` has `hasMastery = false`).
  - **Items**: `1,281` non-ignored (`!item.ignoreCompletion`) `"melvorD"`/`"melvorF"` items (`game.stats.itemFindCount(item) > 0`).
  - **Monsters**: `161` non-ignored (`!monster.ignoreCompletion`) `"melvorD"`/`"melvorF"` monsters (`game.stats.monsterKillCount(monster) > 0`).
  - **Pets**: `56` non-ignored (`!pet.ignoreCompletion`) `"melvorD"`/`"melvorF"` pets (`game.petManager.isPetUnlocked(pet)`).

## `Cape of Completion` (`melvorF:Cape_of_Completion`) Rules

- **Does not require itself**: `melvorF:Cape_of_Completion` has `ignoreCompletion: true`, so it is excluded from Item Completion denominators.
- **Shop purchase & equip requirement**: `CompletionRequirement` of `100%` in namespace `"melvorBaseGame"`.
- **Shop purchase cost**: `200,000,000 GP` (`200M GP`).
- **Expansion coexistence**: Although `totalProgressBaseGame` ignores expansion items/levels/monsters/pets, an expansion-enabled save may already own expansion gear, Cartography buffs, or level 100–120 capes that speed up Base Game tasks if enabled.

## Completion Log UI Hooks (Verified on `Completion.prototype`)

- `game.completion.setVisibleCompletion(namespace)` updates `visibleCompletion`, toggles `.btn-visible-completion-${ns}` button classes (`btn-info` vs `btn-outline-info`), and re-queues skill/mastery renders.
- `buildCompletionProgress(container, progressMap, totalCategory)` builds rows for `"melvorTrue"`, `"melvorBaseGame"`, and each registered expansion namespace (`"melvorTotH"`, `"melvorAoD"`, `"melvorItA"`, or modded namespaces).
