# Bank Capacity & Progression Rules (Melvor Idle v1.3.1)

Read this file when analyzing bank space, capacity limits, expansion paths, or skill/mastery levels.

## Bank Capacity Formula & Gamemode Caps

- **Base slots**:
  - Demo (`melvorD` only): `12` starting slots.
  - Full game (`melvorF` active): `20` starting slots.
- **Shop purchases**:
  - **Base / Full (`shop.itemsPurchased["melvorD:Extra_Bank_Slot"]`)**: Unlimited in Standard and Adventure; cost scales up and caps at `5,000,000 GP` per slot after `118` purchases. Capped at `88` purchases on **Hardcore (`melvorF:Hardcore`)** (`20 + 88 = 108` slots before tokens, Abyssal slots, or modifiers).
  - **Into the Abyss (`shop.itemsPurchased["melvorItA:Extra_Bank_Slot"]`)**: Requires `melvorItA`; costs `5,000,000 AP` (`melvorItA:AbyssalPieces`) per slot. Capped at `88` purchases on Hardcore (`196` total shop slots with base + ItA).
- **Non-token `melvorD:bankSpace` modifiers**:
  - **Agility Pillar `melvorF:PillarofGenerosity`** (Lv 99 Agility, `melvorF`): `+10` bank space (`50M GP`, `5,000` Gold Bar, `5,000` Silver Bar; active while built in the Melvor Agility course).
  - **Agility Elite Pillar `melvorTotH:ElitePillarOfEndowment`** (Lv 120 Agility, `melvorTotH`): `+50` bank space (`250M GP`, `10,000` Carrion Logs, `10,000` Divinite Bar; active while built in the Melvor Agility course).
  - **Agility Abyssal Pillar `melvorItA:SlothObelisk`** (`melvorItA`): `+50` bank space (`250M AP`, `30,000` Voidia Logs, `30,000` Netherite Bar; active while built in the Abyssal Agility course).
  - **Astrology `melvorTotH:Rosaniya`** (Lv 110 Astrology, Mastery Lv 60, `melvorTotH`): Unique modifier slot index `1` grants `+10` bank space per rank up to `5` ranks (`+50` total; costs `50, 100, 200, 400, 800` Golden Stardust).
- **Bank Slot Tokens (`melvorF:Bank_Slot_Token`)**:
  - Claiming a token permanently adds `+1` bank slot, does not raise Shop slot GP cost, and bypasses the Hardcore shop cap.
  - Tracked in `stats.items["melvorF:Bank_Slot_Token"].TimesClaimed` (and `TimesFound`).
  - **Elemental God Dungeon chests (`melvorF`)**: ~1% to 1.5% drop rate (repeatable).
  - **Archaeology Museum milestones (`melvorAoD`)**: `78` total tokens across `27` milestones (`10` through `260` by `10`s plus `271`; `1` token each except `100` -> `8`, `200` -> `16`, and `271` -> `30`). Claimed flags live in `skills["melvorAoD:Archaeology"].skillSpecific.museum.items["melvorAoD:<N>"]`.
  - **Cartography Hex Mastery bonuses (`melvorAoD`)**: `100` total tokens across `5` milestones (`100` mastered hexes -> `5`, `200` -> `10`, `300` -> `25`, `500` -> `15`, `750` -> `45`; a hex is mastered at `864` total surveys). Claimed flags live in `skills["melvorAoD:Cartography"].skillSpecific.worldMaps["melvorAoD:Melvor"].bonuses["melvorAoD:<N>"]`.
  - **Township tasks**: See [township-tasks.md](./township-tasks.md) (including `melvorF:VeryHard0`, which trades `5x` tokens for `10x` tokens for a net `+5`).
- **Estimated capacity in save**:
  `baseSlots + shopSlotsPurchased + abyssalShopSlotsPurchased + tokensClaimed + activeBankSpaceModifiers`

## XP & Mastery Level Curve

- Standard Melvor/RuneScape formula for level $L$ ([Experience Table, Skill Exp Table](https://wiki.melvoridle.com/w/Experience_Table#Skill_Exp_Table), cumulative XP formula and level 99 row):
  $$\text{XP}(L) = \left\lfloor \frac{1}{4} \sum_{l=1}^{L-1} \left\lfloor l + 300 \cdot 2^{l/7} \right\rfloor \right\rfloor$$
- Standard skill cap is `99` (`13,034,431 XP`), `120` with Throne of the Herald (`melvorTotH`), and `1`–`99` for action mastery.
- A skill or action earns the next level **above**, not at, the tabulated XP. Fractional excess counts. For a fixed positive gain `g` starting at `x ≤ T`, the least whole number of awards satisfying `x + n × g > T` is `floor((T − x) / g) + 1`. Do not use that count for variable gains or round XP to integers. The table value `T` is still the XP curve, not the first integer which earns the level.

### Woodcutting level and pool controls

Standard v1.3.1, all expansions, no loaded mods, Elder Crown, Sunset Rapier and Bone pet, zero Woodcutting skill and mastery XP modifiers, Melvor pool cap 10,000,000. These inactive synthetic Combat exports strict-parsed to exact EOF with no warnings; web reconstruction and reimport into isolated local slot 8 reproduced both XP values, both levels and the pool. Cloud writes were blocked and automatic saving off. Stop the loop, reimport and decode before **each** arm, recompute Woodcutting provided stats and combat stats. Both skill and Normal Tree mastery start at `T − 0.5`.

| Save | T | Starting levels | Pool | Spend one mastery level |
| --- | ---: | ---: | ---: | --- |
| [Oak unlock](../../fixtures/saves/wood-10-pool-exact.txt) | 1,154 | 9 | 1.5 | Mastery 10 at 1,155; pool 0 |
| [Short pool](../../fixtures/saves/wood-99-pool-short.txt) | 13,034,431 | 98 | 1 | No change |
| [Exact pool](../../fixtures/saves/wood-99-pool-exact.txt) | 13,034,431 | 98 | 1.5 | Mastery 99 at 13,034,432; pool 0 |

- Independently award `0.5`, `0.75` or `1.5` with `addXP` and `addMasteryXP` for Normal. In all three saves, both levels stayed unchanged at `T`, advanced at `T + 0.25` and advanced at `T + 1`. Export and decode each outcome: both levels persisted. At exactly 1,154 Oak was still locked and doubling was 0%; at 1,154.25 Oak unlocked and doubling was 5%. At exactly 13,034,431 Normal still took 3,000 ms; at 13,034,431.25 it took 2,800 ms.
- Independently call `levelUpMasteryWithPoolXP(Normal, 1)` and reimport the result. The table records both live and reloaded outcomes. Skill XP did not move. The [Mastery Pool](https://wiki.melvoridle.com/w/Mastery#The_Mastery_Pool) converts 1:1 and spending can remove checkpoint bonuses. Here the game targeted `T + 1`, so the cost was exactly `T + 1 − (T − 0.5) = 1.5`, not the smaller amount that would have crossed the level through training. Spend at the end of training, not before a rate that relies on retained checkpoints.
- In separate controls, refresh the realm mastery level sum and unlocked action count after decode, recompute provided and combat stats, select Normal, run one actual `action()` and stop. [Refreshed controls](./woodcutting-observations.md#simultaneous-skill-and-mastery-levels) supersede the earlier stale-counter measurements. The 9→10 cut ended at mastery XP 1,180.521212121212 and pool 8.255303030303029; the 98→99 cut ended at 13,034,725.475 and 75.24375. The latter pool gain was `75.24375 − 1.5 = 73.74375`, **one quarter** of `294.975`, not one half. The 3,000 ms interval became 2,800 ms after the cut.
- [Multi-level purchase](../../fixtures/saves/wood-10-pool-multi.txt): same level-9 start, pool 2,000. Reimport separately for purchases of 1, 2, 5 and 10 levels. The first three ended at mastery XP 1,155, 1,359 and 2,108 (levels 10, 11 and 14), leaving 1,998.5, 1,794.5 and 1,045.5 pool XP. Each charged `T(final) + 1 − 1,153.5`, **not** an extra XP per level. Buying ten levels required `3,973 + 1 − 1,153.5 = 2,820.5`; the game refused the entire purchase, retaining level 9 and all 2,000 pool XP.

## Bank Cleanup Heuristics

When advising how to free bank space on a character, follow this priority order:

1. **Protect & reserve for ALL open Township Tasks AND locked Farming plot unlocks first**:
   - Check `skills.melvorD:Township.skillSpecific.tasksCompleted` and `casualTasks.currentCasualTasks` against [township-tasks.md](./township-tasks.md), and check `skills.melvorD:Farming.skillSpecific.plots` (`state === 0`) against [farming.md](./farming.md).
   - Reserve the exact quantity required across all uncompleted Main Tasks (`Easy`–`Elite` + owned expansions), active Casual Tasks, and locked Farming plots (such as `melvorAoD:Giant_Clay_Pot`). Only the **surplus above those reserves** is eligible for Summoning conversion, Museum dumping, or selling.
   - Prioritize turning in ready or near-ready Township Tasks (especially those awarding `Bank_Slot_Token`s such as `AoD17`/`AoD18`, or unlocking key synergies such as `Normal4` for `Elemental_Potion_III`).
2. **Protect equipped, charged, active Farming, and mod-referenced items**:
   - Never suggest selling/dropping items that are `equippedInSets`, have active `itemCharges`, appear in `modReferencedBy` (e.g. `Skill_Equipment_Profiles`), or are active in `skills.melvorD:Farming.skillSpecific.plots` (`farmingActive`).
3. **Convert zero-task-demand items (or post-reserve surplus) into Summoning tablets**:
   - Before selling eligible materials, convert them into Summoning tablets for highest-level unlocked familiars and synergy loops (`Bear` Lv 80, `Salamander` Lv 65, `Crow` Lv 35, `Pig` Lv 25, `Ent` Lv 1), while saving high-tier logs for Lv 90 `Devil` (see [summoning.md](./summoning.md)).
4. **Sell remaining zero-task-demand clutter & consolidate**:
   - **Consolidate**: smelt ores into existing bar stacks (`Dragonite_Ore` → `Dragonite_Bar`), and donate/convert generic Archaeology artefacts only when they have zero open Township Task or Farming plot-unlock demand (unlocking them first).
   - **Sell**: shop-buyable Cooking staples (`Cream`, `Bag_of_Flour`), unused gear/ammo, and redundant Lv 99 Farming seeds that have zero open Township Task demand.
5. **Openable chests warning**:
   - Do not open multi-drop chests/crates (`melvorAoD:Trader_Crate`, `melvorF:Bobbys_Pocket`, etc.) until *after* freeing bank space and reserving any Township Task quantities (`AoD7`: 1,000 `Trader_Crate`, `Easy7`: 5 `Bobbys_Pocket`).
