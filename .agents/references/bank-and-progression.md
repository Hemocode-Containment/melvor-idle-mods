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

- Standard Melvor/RuneScape formula for level $L$:
  $$\text{XP}(L) = \left\lfloor \frac{1}{4} \sum_{l=1}^{L-1} \left\lfloor l + 300 \cdot 2^{l/7} \right\rfloor \right\rfloor$$
- Standard skill cap is `99` (`13,034,431 XP`), `120` with Throne of the Herald (`melvorTotH`), and `1`–`99` for action mastery.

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
