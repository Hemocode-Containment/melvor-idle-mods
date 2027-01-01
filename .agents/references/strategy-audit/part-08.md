# Player strategy audit ledger (8 of 10)

[Previous: part-07.md](./part-07.md) · [Summary](../strategy-audit.md) · [Next: part-09.md](./part-09.md)

### [Herblore/Training · revision 77221](https://wiki.melvoridle.com/index.php?title=Herblore/Training&oldid=77221)

[herblore-training](../strategies/herblore-training.md). Possibly outdated; last updated for 1.1.2.

<a id="herblore-training--herb-efficiency"></a>

#### herblore-training:herb-efficiency

**Farming-limited progression: XP per herb.** Farm usable one-herb tiers; stop Garum when enough for 15 then plant Sourweed. At 40 keep Seeing Gold through 45 rather than Fishermans: prose 36 XP/two Lemontyle, table 33 XP and equal Lemontyle/Raw Crab. Compare XP/herb separately from XP/craft.

**Inputs:** Fixed pinned guide revision; synthetic economy checkpoint with declared skill XP and optional explicit stock or gear. Current game modifier state and all other prerequisites retained. Base Game catalog, expected batches and discrete first-batch requirements; no personal save or live game.

**Output:** Timed current-stock skill advice, focused next-stretch advice, eligible named actions, batch XP/inputs/yield and current-stock versus recurring supply frontier.. **Code:** current-skill-methods.ts: ordinaryActionBatch/currentSkillMethods; current-methods.ts: forSkill/producing/solve; skillcape-routes.ts: skill analysis; ui/views.ts: buildCapeTarget; save/game-adapter.ts and modifiers.ts.

- **1–15 checkpoint bank** ([state 330](./part-10.md#state-330); economy; Herblore XP set to level 1 (0 XP), unlocked; checkpoint bank unchanged). Herblore: Bird Nest Potion [skill:melvorD:Herblore:melvorF:Bird_Nest_Potion]: 5 XP/batch, 2 s, 9,000 XP/h at this state, side-skill XP/batch none; inputs/batch 1 Garum Herb, 2 Potato Seeds; first batch 1 Garum Herb, 2 Potato Seeds; 5 XP per expected melvorD:Garum_Herb, 2.5 XP per expected melvorD:Potato_Seed; outputs/batch 1 Bird Nest Potion I, gross sale 1 GP/batch; direct 0 GP cost and 0 GP received. This is one batch, not a cross-level route.
  - **Planner:** Timed routes phase complete; 99: no steps; stops: Restock Garum Herb (melvorD:Garum_Herb): 1 more needed for Herblore: Bird Nest Potion. | 120: no steps; stops: Restock Garum Herb (melvorD:Garum_Herb): 1 more needed for Herblore: Bird Nest Potion.. Focused skill analysis 99: Herblore: Bird Nest Potion (9,000 XP/h, 0.043 h, missing 78 melvorD:Garum_Herb, 156 melvorD:Potato_Seed, 0 GP) | 120: Herblore: Bird Nest Potion (9,000 XP/h, 0.043 h, missing 78 melvorD:Garum_Herb, 156 melvorD:Potato_Seed, 0 GP). These are visible current-stock and next-stretch choices, not forced recipe selections.
  - Separate analysis: skill:melvorD:Herblore complete.
  - Target 1→15, current XP 0. Missing/locked/unmodeled named actions: none. Herblore: Bird Nest Potion: one batch from current bank: no supply plan in the completed current-eligible frontier. Recurring one-batch self-supply, no free bank liquidation: no supply plan in the completed current-eligible frontier. Suppliers of melvorD:Garum_Herb: Open: Herb Box I [chest]. Suppliers of melvorD:Potato_Seed: Open: Standard Chest [chest], Open: Bird Nest [chest]. The current catalog uses 36 XP, 2 Lemontyle and 2 Raw Crab for Fishermans, whereas the source table says 33 XP and equal quantities; the 33-XP row is not substituted into the recipe.

- **1–15 hypothetical supplied ingredients** ([state 513](./part-10.md#state-513); economy; Herblore XP set to level 1 (0 XP), unlocked; hypothetical large ingredient stocks for Bird_Nest_Potion; no free future ingredients implied). Herblore: Bird Nest Potion [skill:melvorD:Herblore:melvorF:Bird_Nest_Potion]: 5 XP/batch, 2 s, 9,000 XP/h at this state, side-skill XP/batch none; inputs/batch 1 Garum Herb, 2 Potato Seeds; first batch 1 Garum Herb, 2 Potato Seeds; 5 XP per expected melvorD:Garum_Herb, 2.5 XP per expected melvorD:Potato_Seed; outputs/batch 1 Bird Nest Potion I, gross sale 1 GP/batch; direct 0 GP cost and 0 GP received. This is one batch, not a cross-level route.
  - **Planner:** Timed routes phase complete; 99: Herblore: Bird Nest Potion → Herblore: Bird Nest Potion → Herblore: Bird Nest Potion → Herblore: Bird Nest Potion → Herblore: Bird Nest Potion → Herblore: Bird Nest Potion → Herblore: Bird Nest Potion → Herblore: Bird Nest Potion → Herblore: Bird Nest Potion → Herblore: Bird Nest Potion → Herblore: Bird Nest Potion → Herblore: Bird Nest Potion → Herblore: Bird Nest Potion → Herblore: Bird Nest Potion → Herblore: Bird Nest Potion → Herblore: Bird Nest Potion → Herblore: Bird Nest Potion → Herblore: Bird Nest Potion → Herblore: Bird Nest Potion → Herblore: Bird Nest Potion → Herblore: Bird Nest Potion → Herblore: Bird Nest Potion → Herblore: Bird Nest Potion → Herblore: Bird Nest Potion → Herblore: Bird Nest Potion → Herblore: Bird Nest Potion → Herblore: Bird Nest Potion → Herblore: Bird Nest Potion → Herblore: Bird Nest Potion → Herblore: Bird Nest Potion → Herblore: Bird Nest Potion | 120: Herblore: Bird Nest Potion → Herblore: Bird Nest Potion → Herblore: Bird Nest Potion → Herblore: Bird Nest Potion → Herblore: Bird Nest Potion → Herblore: Bird Nest Potion → Herblore: Bird Nest Potion → Herblore: Bird Nest Potion → Herblore: Bird Nest Potion → Herblore: Bird Nest Potion → Herblore: Bird Nest Potion → Herblore: Bird Nest Potion → Herblore: Bird Nest Potion → Herblore: Bird Nest Potion → Herblore: Bird Nest Potion → Herblore: Bird Nest Potion → Herblore: Bird Nest Potion → Herblore: Bird Nest Potion → Herblore: Bird Nest Potion → Herblore: Bird Nest Potion → Herblore: Bird Nest Potion → Herblore: Bird Nest Potion → Herblore: Bird Nest Potion → Herblore: Bird Nest Potion → Herblore: Bird Nest Potion → Herblore: Bird Nest Potion → Herblore: Bird Nest Potion → Herblore: Bird Nest Potion → Herblore: Bird Nest Potion → Herblore: Bird Nest Potion → Herblore: Bird Nest Potion → Herblore: Bird Nest Potion. Focused skill analysis 99: no training-only stretch | 120: no training-only stretch. These are visible current-stock and next-stretch choices, not forced recipe selections.
  - Separate analysis: skill:melvorD:Herblore complete.
  - Target 1→15, current XP 0. Missing/locked/unmodeled named actions: none. Herblore: Bird Nest Potion: one batch from current bank: 1 frontier option(s), one minimum-active plan: active 0.001 h, passive 0 h, sum of batch clocks 0.001 h, GP cost 0, GP earned 0, starting GP required 0 (check against available cash); steps 1 × Herblore: Bird Nest Potion; ending relevant stock 99,999,998 Potato Seeds, 99,999,999 Garum Herb, 1 Bird Nest Potion I. Recurring one-batch self-supply, no free bank liquidation: no supply plan in the completed current-eligible frontier. Suppliers of melvorD:Garum_Herb: Open: Herb Box I [chest]. Suppliers of melvorD:Potato_Seed: Open: Standard Chest [chest], Open: Bird Nest [chest]. The current catalog uses 36 XP, 2 Lemontyle and 2 Raw Crab for Fishermans, whereas the source table says 33 XP and equal quantities; the 33-XP row is not substituted into the recipe.

- **15–20 checkpoint bank** ([state 514](./part-10.md#state-514); economy; Herblore XP set to level 15 (2,412 XP), unlocked; checkpoint bank unchanged). Herblore: Ranged Assistance Potion [skill:melvorD:Herblore:melvorF:Ranged_Assistance_Potion]: 14 XP/batch, 2 s, 25,200 XP/h at this state, side-skill XP/batch none; inputs/batch 1 Sourweed Herb, 1 Raw Beef; first batch 1 Sourweed Herb, 1 Raw Beef; 14 XP per expected melvorD:Sourweed_Herb, 14 XP per expected melvorD:Raw_Beef; outputs/batch 1 Ranged Assistance Potion I, gross sale 6 GP/batch; direct 0 GP cost and 0 GP received. This is one batch, not a cross-level route.
  - **Planner:** Timed routes phase complete; 99: no steps; stops: Restock Sourweed Herb (melvorD:Sourweed_Herb): 1 more needed for Herblore: Ranged Assistance Potion. | 120: no steps; stops: Restock Sourweed Herb (melvorD:Sourweed_Herb): 1 more needed for Herblore: Ranged Assistance Potion.. Focused skill analysis 99: Herblore: Ranged Assistance Potion (25,200 XP/h, 0.044 h, missing 80 melvorD:Sourweed_Herb, 80 melvorD:Raw_Beef, 0 GP) | 120: Herblore: Ranged Assistance Potion (25,200 XP/h, 0.044 h, missing 80 melvorD:Sourweed_Herb, 80 melvorD:Raw_Beef, 0 GP). These are visible current-stock and next-stretch choices, not forced recipe selections.
  - Separate analysis: skill:melvorD:Herblore complete.
  - Target 15→20, current XP 2,412. Missing/locked/unmodeled named actions: none. Herblore: Ranged Assistance Potion: one batch from current bank: no supply plan in the completed current-eligible frontier. Recurring one-batch self-supply, no free bank liquidation: no supply plan in the completed current-eligible frontier. Suppliers of melvorD:Sourweed_Herb: Open: Herb Box I [chest]. Suppliers of melvorD:Raw_Beef: none currently eligible. The current catalog uses 36 XP, 2 Lemontyle and 2 Raw Crab for Fishermans, whereas the source table says 33 XP and equal quantities; the 33-XP row is not substituted into the recipe.

- **immediately below 15 unlock** ([state 515](./part-10.md#state-515); economy; Herblore XP set to level 14 (2,108 XP), unlocked; checkpoint bank unchanged). No named current-eligible method at this state; Ranged_Assistance_Potion absent. 
  - **Planner:** Timed routes phase complete; 99: no steps; stops: Restock Garum Herb (melvorD:Garum_Herb): 1 more needed for Herblore: Melee Evasion Potion. | 120: no steps; stops: Restock Garum Herb (melvorD:Garum_Herb): 1 more needed for Herblore: Melee Evasion Potion.. Focused skill analysis 99: Herblore: Melee Evasion Potion (18,000 XP/h, 0.017 h, missing 31 melvorD:Garum_Herb, 31 melvorD:Raw_Chicken, 0 GP) | 120: Herblore: Melee Evasion Potion (18,000 XP/h, 0.017 h, missing 31 melvorD:Garum_Herb, 31 melvorD:Raw_Chicken, 0 GP). These are visible current-stock and next-stretch choices, not forced recipe selections.
  - Separate analysis: skill:melvorD:Herblore complete.
  - Target 15→20, current XP 2,108. Missing/locked/unmodeled named actions: Ranged_Assistance_Potion. The current catalog uses 36 XP, 2 Lemontyle and 2 Raw Crab for Fishermans, whereas the source table says 33 XP and equal quantities; the 33-XP row is not substituted into the recipe.
  - **coverage:** Named recipe Ranged_Assistance_Potion requires level 15; it is not current-eligible.

- **15–20 hypothetical supplied ingredients** ([state 516](./part-10.md#state-516); economy; Herblore XP set to level 15 (2,412 XP), unlocked; hypothetical large ingredient stocks for Ranged_Assistance_Potion; no free future ingredients implied). Herblore: Ranged Assistance Potion [skill:melvorD:Herblore:melvorF:Ranged_Assistance_Potion]: 14 XP/batch, 2 s, 25,200 XP/h at this state, side-skill XP/batch none; inputs/batch 1 Sourweed Herb, 1 Raw Beef; first batch 1 Sourweed Herb, 1 Raw Beef; 14 XP per expected melvorD:Sourweed_Herb, 14 XP per expected melvorD:Raw_Beef; outputs/batch 1 Ranged Assistance Potion I, gross sale 6 GP/batch; direct 0 GP cost and 0 GP received. This is one batch, not a cross-level route.
  - **Planner:** Timed routes phase complete; 99: Herblore: Ranged Assistance Potion → Herblore: Ranged Assistance Potion → Herblore: Ranged Assistance Potion → Herblore: Ranged Assistance Potion → Herblore: Ranged Assistance Potion → Herblore: Ranged Assistance Potion → Herblore: Ranged Assistance Potion → Herblore: Ranged Assistance Potion → Herblore: Ranged Assistance Potion → Herblore: Ranged Assistance Potion → Herblore: Ranged Assistance Potion → Herblore: Ranged Assistance Potion → Herblore: Ranged Assistance Potion → Herblore: Ranged Assistance Potion → Herblore: Ranged Assistance Potion → Herblore: Ranged Assistance Potion → Herblore: Ranged Assistance Potion → Herblore: Ranged Assistance Potion → Herblore: Ranged Assistance Potion → Herblore: Ranged Assistance Potion → Herblore: Ranged Assistance Potion → Herblore: Ranged Assistance Potion → Herblore: Ranged Assistance Potion → Herblore: Ranged Assistance Potion → Herblore: Ranged Assistance Potion → Herblore: Ranged Assistance Potion → Herblore: Ranged Assistance Potion | 120: Herblore: Ranged Assistance Potion → Herblore: Ranged Assistance Potion → Herblore: Ranged Assistance Potion → Herblore: Ranged Assistance Potion → Herblore: Ranged Assistance Potion → Herblore: Ranged Assistance Potion → Herblore: Ranged Assistance Potion → Herblore: Ranged Assistance Potion → Herblore: Ranged Assistance Potion → Herblore: Ranged Assistance Potion → Herblore: Ranged Assistance Potion → Herblore: Ranged Assistance Potion → Herblore: Ranged Assistance Potion → Herblore: Ranged Assistance Potion → Herblore: Ranged Assistance Potion → Herblore: Ranged Assistance Potion → Herblore: Ranged Assistance Potion → Herblore: Ranged Assistance Potion → Herblore: Ranged Assistance Potion → Herblore: Ranged Assistance Potion → Herblore: Ranged Assistance Potion → Herblore: Ranged Assistance Potion → Herblore: Ranged Assistance Potion → Herblore: Ranged Assistance Potion → Herblore: Ranged Assistance Potion → Herblore: Ranged Assistance Potion → Herblore: Ranged Assistance Potion → Herblore: Ranged Assistance Potion. Focused skill analysis 99: no training-only stretch | 120: no training-only stretch. These are visible current-stock and next-stretch choices, not forced recipe selections.
  - Separate analysis: skill:melvorD:Herblore complete.
  - Target 15→20, current XP 2,412. Missing/locked/unmodeled named actions: none. Herblore: Ranged Assistance Potion: one batch from current bank: 1 frontier option(s), one minimum-active plan: active 0.001 h, passive 0 h, sum of batch clocks 0.001 h, GP cost 0, GP earned 0, starting GP required 0 (check against available cash); steps 1 × Herblore: Ranged Assistance Potion; ending relevant stock 99,999,999 Sourweed Herb, 99,999,999 Raw Beef, 1 Ranged Assistance Potion I. Recurring one-batch self-supply, no free bank liquidation: no supply plan in the completed current-eligible frontier. Suppliers of melvorD:Sourweed_Herb: Open: Herb Box I [chest]. Suppliers of melvorD:Raw_Beef: none currently eligible. The current catalog uses 36 XP, 2 Lemontyle and 2 Raw Crab for Fishermans, whereas the source table says 33 XP and equal quantities; the 33-XP row is not substituted into the recipe.

- **36–40 checkpoint bank** ([state 517](./part-10.md#state-517); economy; Herblore XP set to level 36 (24,816 XP), unlocked; checkpoint bank unchanged). Herblore: Seeing Gold Potion [skill:melvorD:Herblore:melvorF:Seeing_Gold_Potion]: 33 XP/batch, 2 s, 59,400 XP/h at this state, side-skill XP/batch none; inputs/batch 1 Mantalyme Herb, 1 Silver Bar; first batch 1 Mantalyme Herb, 1 Silver Bar; 33 XP per expected melvorD:Mantalyme_Herb, 33 XP per expected melvorD:Silver_Bar; outputs/batch 1 Seeing Gold Potion I, gross sale 40 GP/batch; direct 0 GP cost and 0 GP received. This is one batch, not a cross-level route.
  - **Planner:** Timed routes phase complete; 99: no steps; stops: Restock Mantalyme Herb (melvorD:Mantalyme_Herb): 1 more needed for Herblore: Seeing Gold Potion. | 120: no steps; stops: Restock Mantalyme Herb (melvorD:Mantalyme_Herb): 1 more needed for Herblore: Seeing Gold Potion.. Focused skill analysis 99: Herblore: Seeing Gold Potion (59,400 XP/h, 0.209 h, missing 377 melvorD:Mantalyme_Herb, 377 melvorD:Silver_Bar, 0 GP) | 120: Herblore: Seeing Gold Potion (59,400 XP/h, 0.209 h, missing 377 melvorD:Mantalyme_Herb, 377 melvorD:Silver_Bar, 0 GP). These are visible current-stock and next-stretch choices, not forced recipe selections.
  - Separate analysis: skill:melvorD:Herblore complete.
  - Target 36→40, current XP 24,816. Missing/locked/unmodeled named actions: none. Herblore: Seeing Gold Potion: one batch from current bank: no supply plan in the completed current-eligible frontier. Recurring one-batch self-supply, no free bank liquidation: no supply plan in the completed current-eligible frontier. Suppliers of melvorD:Mantalyme_Herb: Open: Herb Box I [chest]. Suppliers of melvorD:Silver_Bar: Smithing: Silver Bar [skill], Open: Bar Box I [chest], Open: Pirate Booty [chest], Open: Elite Chest [chest], Open: Fire Chest [chest]. The current catalog uses 36 XP, 2 Lemontyle and 2 Raw Crab for Fishermans, whereas the source table says 33 XP and equal quantities; the 33-XP row is not substituted into the recipe.

- **immediately below 36 unlock** ([state 518](./part-10.md#state-518); economy; Herblore XP set to level 35 (22,407 XP), unlocked; checkpoint bank unchanged). No named current-eligible method at this state; Seeing_Gold_Potion absent. 
  - **Planner:** Timed routes phase complete; 99: no steps; stops: Restock Lemontyle Herb (melvorD:Lemontyle_Herb): 1 more needed for Herblore: Regeneration Potion. | 120: no steps; stops: Restock Lemontyle Herb (melvorD:Lemontyle_Herb): 1 more needed for Herblore: Regeneration Potion.. Focused skill analysis 99: Herblore: Regeneration Potion (55,800 XP/h, 0.043 h, missing 78 melvorD:Lemontyle_Herb, 78 melvorD:Ruby, 0 GP) | 120: Herblore: Regeneration Potion (55,800 XP/h, 0.043 h, missing 78 melvorD:Lemontyle_Herb, 78 melvorD:Ruby, 0 GP). These are visible current-stock and next-stretch choices, not forced recipe selections.
  - Separate analysis: skill:melvorD:Herblore complete.
  - Target 36→40, current XP 22,407. Missing/locked/unmodeled named actions: Seeing_Gold_Potion. The current catalog uses 36 XP, 2 Lemontyle and 2 Raw Crab for Fishermans, whereas the source table says 33 XP and equal quantities; the 33-XP row is not substituted into the recipe.
  - **coverage:** Named recipe Seeing_Gold_Potion requires level 36; it is not current-eligible.

- **36–40 hypothetical supplied ingredients** ([state 519](./part-10.md#state-519); economy; Herblore XP set to level 36 (24,816 XP), unlocked; hypothetical large ingredient stocks for Seeing_Gold_Potion; no free future ingredients implied). Herblore: Seeing Gold Potion [skill:melvorD:Herblore:melvorF:Seeing_Gold_Potion]: 33 XP/batch, 2 s, 59,400 XP/h at this state, side-skill XP/batch none; inputs/batch 1 Mantalyme Herb, 1 Silver Bar; first batch 1 Mantalyme Herb, 1 Silver Bar; 33 XP per expected melvorD:Mantalyme_Herb, 33 XP per expected melvorD:Silver_Bar; outputs/batch 1 Seeing Gold Potion I, gross sale 40 GP/batch; direct 0 GP cost and 0 GP received. This is one batch, not a cross-level route.
  - **Planner:** Timed routes phase complete; 99: Herblore: Seeing Gold Potion → Herblore: Seeing Gold Potion → Herblore: Seeing Gold Potion → Herblore: Seeing Gold Potion → Herblore: Seeing Gold Potion → Herblore: Seeing Gold Potion → Herblore: Seeing Gold Potion → Herblore: Seeing Gold Potion → Herblore: Seeing Gold Potion → Herblore: Seeing Gold Potion → Herblore: Seeing Gold Potion → Herblore: Seeing Gold Potion → Herblore: Seeing Gold Potion → Herblore: Seeing Gold Potion → Herblore: Seeing Gold Potion → Herblore: Seeing Gold Potion → Herblore: Seeing Gold Potion → Herblore: Seeing Gold Potion → Herblore: Seeing Gold Potion → Herblore: Seeing Gold Potion → Herblore: Seeing Gold Potion | 120: Herblore: Seeing Gold Potion → Herblore: Seeing Gold Potion → Herblore: Seeing Gold Potion → Herblore: Seeing Gold Potion → Herblore: Seeing Gold Potion → Herblore: Seeing Gold Potion → Herblore: Seeing Gold Potion → Herblore: Seeing Gold Potion → Herblore: Seeing Gold Potion → Herblore: Seeing Gold Potion → Herblore: Seeing Gold Potion → Herblore: Seeing Gold Potion → Herblore: Seeing Gold Potion → Herblore: Seeing Gold Potion → Herblore: Seeing Gold Potion → Herblore: Seeing Gold Potion → Herblore: Seeing Gold Potion → Herblore: Seeing Gold Potion → Herblore: Seeing Gold Potion → Herblore: Seeing Gold Potion → Herblore: Seeing Gold Potion → Herblore: Seeing Gold Potion. Focused skill analysis 99: no training-only stretch | 120: no training-only stretch. These are visible current-stock and next-stretch choices, not forced recipe selections.
  - Separate analysis: skill:melvorD:Herblore complete.
  - Target 36→40, current XP 24,816. Missing/locked/unmodeled named actions: none. Herblore: Seeing Gold Potion: one batch from current bank: 1 frontier option(s), one minimum-active plan: active 0.001 h, passive 0 h, sum of batch clocks 0.001 h, GP cost 0, GP earned 0, starting GP required 0 (check against available cash); steps 1 × Herblore: Seeing Gold Potion; ending relevant stock 99,999,999 Silver Bar, 99,999,999 Mantalyme Herb, 1 Seeing Gold Potion I. Recurring one-batch self-supply, no free bank liquidation: no supply plan in the completed current-eligible frontier. Suppliers of melvorD:Mantalyme_Herb: Open: Herb Box I [chest]. Suppliers of melvorD:Silver_Bar: Smithing: Silver Bar [skill], Open: Bar Box I [chest], Open: Pirate Booty [chest], Open: Elite Chest [chest], Open: Fire Chest [chest]. The current catalog uses 36 XP, 2 Lemontyle and 2 Raw Crab for Fishermans, whereas the source table says 33 XP and equal quantities; the 33-XP row is not substituted into the recipe.

- **40–45 checkpoint bank** ([state 520](./part-10.md#state-520); economy; Herblore XP set to level 40 (37,225 XP), unlocked; checkpoint bank unchanged). Herblore: Fishermans Potion [skill:melvorD:Herblore:melvorF:Fishermans_Potion]: 36 XP/batch, 2 s, 64,800 XP/h at this state, side-skill XP/batch none; inputs/batch 2 Lemontyle Herb, 2 Raw Crab; first batch 2 Lemontyle Herb, 2 Raw Crab; 18 XP per expected melvorD:Lemontyle_Herb, 18 XP per expected melvorD:Raw_Crab; outputs/batch 1 Fishermans Potion I, gross sale 60 GP/batch; direct 0 GP cost and 0 GP received. This is one batch, not a cross-level route.
  Herblore: Seeing Gold Potion [skill:melvorD:Herblore:melvorF:Seeing_Gold_Potion]: 33 XP/batch, 2 s, 59,400 XP/h at this state, side-skill XP/batch none; inputs/batch 1 Mantalyme Herb, 1 Silver Bar; first batch 1 Mantalyme Herb, 1 Silver Bar; 33 XP per expected melvorD:Mantalyme_Herb, 33 XP per expected melvorD:Silver_Bar; outputs/batch 1 Seeing Gold Potion I, gross sale 40 GP/batch; direct 0 GP cost and 0 GP received. This is one batch, not a cross-level route.
  - **Planner:** Timed routes phase complete; 99: no steps; stops: Restock Lemontyle Herb (melvorD:Lemontyle_Herb): 1 more needed for Herblore: Famished Potion. | 120: no steps; stops: Restock Lemontyle Herb (melvorD:Lemontyle_Herb): 1 more needed for Herblore: Famished Potion.. Focused skill analysis 99: Herblore: Famished Potion (68,400 XP/h, 0.122 h, missing 219 melvorD:Lemontyle_Herb, 219 melvorF:Wildflower, 0 GP) | 120: Herblore: Famished Potion (68,400 XP/h, 0.122 h, missing 219 melvorD:Lemontyle_Herb, 219 melvorF:Wildflower, 0 GP). These are visible current-stock and next-stretch choices, not forced recipe selections.
  - Separate analysis: skill:melvorD:Herblore complete.
  - Target 40→45, current XP 37,225. Missing/locked/unmodeled named actions: none. Herblore: Fishermans Potion: one batch from current bank: no supply plan in the completed current-eligible frontier. Recurring one-batch self-supply, no free bank liquidation: no supply plan in the completed current-eligible frontier. Suppliers of melvorD:Lemontyle_Herb: Open: Herb Box I [chest]. Suppliers of melvorD:Raw_Crab: Fishing: Raw Crab [skill]. Herblore: Seeing Gold Potion: one batch from current bank: no supply plan in the completed current-eligible frontier. Recurring one-batch self-supply, no free bank liquidation: no supply plan in the completed current-eligible frontier. Suppliers of melvorD:Mantalyme_Herb: Open: Herb Box I [chest]. Suppliers of melvorD:Silver_Bar: Smithing: Silver Bar [skill], Open: Bar Box I [chest], Open: Pirate Booty [chest], Open: Elite Chest [chest], Open: Fire Chest [chest]. The current catalog uses 36 XP, 2 Lemontyle and 2 Raw Crab for Fishermans, whereas the source table says 33 XP and equal quantities; the 33-XP row is not substituted into the recipe.

- **immediately below 40 unlock** ([state 521](./part-10.md#state-521); economy; Herblore XP set to level 39 (33,649 XP), unlocked; checkpoint bank unchanged). Herblore: Seeing Gold Potion [skill:melvorD:Herblore:melvorF:Seeing_Gold_Potion]: 33 XP/batch, 2 s, 59,400 XP/h at this state, side-skill XP/batch none; inputs/batch 1 Mantalyme Herb, 1 Silver Bar; first batch 1 Mantalyme Herb, 1 Silver Bar; 33 XP per expected melvorD:Mantalyme_Herb, 33 XP per expected melvorD:Silver_Bar; outputs/batch 1 Seeing Gold Potion I, gross sale 40 GP/batch; direct 0 GP cost and 0 GP received. This is one batch, not a cross-level route.
  - **Planner:** Timed routes phase complete; 99: no steps; stops: Restock Mantalyme Herb (melvorD:Mantalyme_Herb): 1 more needed for Herblore: Seeing Gold Potion. | 120: no steps; stops: Restock Mantalyme Herb (melvorD:Mantalyme_Herb): 1 more needed for Herblore: Seeing Gold Potion.. Focused skill analysis 99: Herblore: Seeing Gold Potion (59,400 XP/h, 0.061 h, missing 109 melvorD:Mantalyme_Herb, 109 melvorD:Silver_Bar, 0 GP) | 120: Herblore: Seeing Gold Potion (59,400 XP/h, 0.061 h, missing 109 melvorD:Mantalyme_Herb, 109 melvorD:Silver_Bar, 0 GP). These are visible current-stock and next-stretch choices, not forced recipe selections.
  - Separate analysis: skill:melvorD:Herblore complete.
  - Target 40→45, current XP 33,649. Missing/locked/unmodeled named actions: Fishermans_Potion. Herblore: Seeing Gold Potion: one batch from current bank: no supply plan in the completed current-eligible frontier. Recurring one-batch self-supply, no free bank liquidation: no supply plan in the completed current-eligible frontier. Suppliers of melvorD:Mantalyme_Herb: Open: Herb Box I [chest]. Suppliers of melvorD:Silver_Bar: Smithing: Silver Bar [skill], Open: Bar Box I [chest], Open: Pirate Booty [chest], Open: Elite Chest [chest], Open: Fire Chest [chest]. The current catalog uses 36 XP, 2 Lemontyle and 2 Raw Crab for Fishermans, whereas the source table says 33 XP and equal quantities; the 33-XP row is not substituted into the recipe.

- **40–45 hypothetical supplied ingredients** ([state 522](./part-10.md#state-522); economy; Herblore XP set to level 40 (37,225 XP), unlocked; hypothetical large ingredient stocks for Seeing_Gold_Potion, Fishermans_Potion; no free future ingredients implied). Herblore: Fishermans Potion [skill:melvorD:Herblore:melvorF:Fishermans_Potion]: 36 XP/batch, 2 s, 64,800 XP/h at this state, side-skill XP/batch none; inputs/batch 2 Lemontyle Herb, 2 Raw Crab; first batch 2 Lemontyle Herb, 2 Raw Crab; 18 XP per expected melvorD:Lemontyle_Herb, 18 XP per expected melvorD:Raw_Crab; outputs/batch 1 Fishermans Potion I, gross sale 60 GP/batch; direct 0 GP cost and 0 GP received. This is one batch, not a cross-level route.
  Herblore: Seeing Gold Potion [skill:melvorD:Herblore:melvorF:Seeing_Gold_Potion]: 33 XP/batch, 2 s, 59,400 XP/h at this state, side-skill XP/batch none; inputs/batch 1 Mantalyme Herb, 1 Silver Bar; first batch 1 Mantalyme Herb, 1 Silver Bar; 33 XP per expected melvorD:Mantalyme_Herb, 33 XP per expected melvorD:Silver_Bar; outputs/batch 1 Seeing Gold Potion I, gross sale 40 GP/batch; direct 0 GP cost and 0 GP received. This is one batch, not a cross-level route.
  - **Planner:** Timed routes phase complete; 99: Herblore: Fishermans Potion → Herblore: Fishermans Potion → Herblore: Fishermans Potion → Herblore: Fishermans Potion → Herblore: Fishermans Potion → Herblore: Fishermans Potion → Herblore: Fishermans Potion → Herblore: Fishermans Potion → Herblore: Fishermans Potion → Herblore: Fishermans Potion → Herblore: Fishermans Potion → Herblore: Fishermans Potion → Herblore: Fishermans Potion → Herblore: Fishermans Potion → Herblore: Fishermans Potion → Herblore: Fishermans Potion → Herblore: Fishermans Potion → Herblore: Fishermans Potion → Herblore: Fishermans Potion → Herblore: Fishermans Potion | 120: Herblore: Fishermans Potion → Herblore: Fishermans Potion → Herblore: Fishermans Potion → Herblore: Fishermans Potion → Herblore: Fishermans Potion → Herblore: Fishermans Potion → Herblore: Fishermans Potion → Herblore: Fishermans Potion → Herblore: Fishermans Potion → Herblore: Fishermans Potion → Herblore: Fishermans Potion → Herblore: Fishermans Potion → Herblore: Fishermans Potion → Herblore: Fishermans Potion → Herblore: Fishermans Potion → Herblore: Fishermans Potion → Herblore: Fishermans Potion → Herblore: Fishermans Potion → Herblore: Fishermans Potion → Herblore: Fishermans Potion → Herblore: Fishermans Potion. Focused skill analysis 99: no training-only stretch | 120: no training-only stretch. These are visible current-stock and next-stretch choices, not forced recipe selections.
  - Separate analysis: skill:melvorD:Herblore complete.
  - Target 40→45, current XP 37,225. Missing/locked/unmodeled named actions: none. Herblore: Fishermans Potion: one batch from current bank: 1 frontier option(s), one minimum-active plan: active 0.001 h, passive 0 h, sum of batch clocks 0.001 h, GP cost 0, GP earned 0, starting GP required 0 (check against available cash); steps 1 × Herblore: Fishermans Potion; ending relevant stock 99,999,998 Raw Crab, 99,999,998 Lemontyle Herb, 1 Fishermans Potion I. Recurring one-batch self-supply, no free bank liquidation: no supply plan in the completed current-eligible frontier. Suppliers of melvorD:Lemontyle_Herb: Open: Herb Box I [chest]. Suppliers of melvorD:Raw_Crab: Fishing: Raw Crab [skill]. Herblore: Seeing Gold Potion: one batch from current bank: 1 frontier option(s), one minimum-active plan: active 0.001 h, passive 0 h, sum of batch clocks 0.001 h, GP cost 0, GP earned 0, starting GP required 0 (check against available cash); steps 1 × Herblore: Seeing Gold Potion; ending relevant stock 99,999,999 Silver Bar, 99,999,999 Mantalyme Herb, 1 Seeing Gold Potion I. Recurring one-batch self-supply, no free bank liquidation: no supply plan in the completed current-eligible frontier. Suppliers of melvorD:Mantalyme_Herb: Open: Herb Box I [chest]. Suppliers of melvorD:Silver_Bar: Smithing: Silver Bar [skill], Open: Bar Box I [chest], Open: Pirate Booty [chest], Open: Elite Chest [chest], Open: Fire Chest [chest]. The current catalog uses 36 XP, 2 Lemontyle and 2 Raw Crab for Fishermans, whereas the source table says 33 XP and equal quantities; the 33-XP row is not substituted into the recipe.

<a id="herblore-training--stockpile"></a>

#### herblore-training:stockpile

**Herb-stockpile progression: XP per craft with manageable ingredients.** When herbs are abundant, check secondary supply for Bird Nest → Controlled Heat → Generous Cook → Fishermans → Skilled Fletching → Crafting → Perfect Swing → Performance Enhancing → Herblore → Generous Harvest. Contrast combat recipes. Final 74–99 budget 106,591 Pigtayle, 213,182 each Snape Grass and Carrot.

**Inputs:** Fixed pinned guide revision; synthetic economy checkpoint with declared skill XP and optional explicit stock or gear. Current game modifier state and all other prerequisites retained. Base Game catalog, expected batches and discrete first-batch requirements; no personal save or live game.

**Output:** Timed current-stock skill advice, focused next-stretch advice, eligible named actions, batch XP/inputs/yield and current-stock versus recurring supply frontier.. **Code:** current-skill-methods.ts: ordinaryActionBatch/currentSkillMethods; current-methods.ts: forSkill/producing/solve; skillcape-routes.ts: skill analysis; ui/views.ts: buildCapeTarget; save/game-adapter.ts and modifiers.ts.

- **1–20 checkpoint bank** ([state 330](./part-10.md#state-330); economy; Herblore XP set to level 1 (0 XP), unlocked; checkpoint bank unchanged). Herblore: Bird Nest Potion [skill:melvorD:Herblore:melvorF:Bird_Nest_Potion]: 5 XP/batch, 2 s, 9,000 XP/h at this state, side-skill XP/batch none; inputs/batch 1 Garum Herb, 2 Potato Seeds; first batch 1 Garum Herb, 2 Potato Seeds; 5 XP per expected melvorD:Garum_Herb, 2.5 XP per expected melvorD:Potato_Seed; outputs/batch 1 Bird Nest Potion I, gross sale 1 GP/batch; direct 0 GP cost and 0 GP received. This is one batch, not a cross-level route.
  - **Planner:** Timed routes phase complete; 99: no steps; stops: Restock Garum Herb (melvorD:Garum_Herb): 1 more needed for Herblore: Bird Nest Potion. | 120: no steps; stops: Restock Garum Herb (melvorD:Garum_Herb): 1 more needed for Herblore: Bird Nest Potion.. Focused skill analysis 99: Herblore: Bird Nest Potion (9,000 XP/h, 0.043 h, missing 78 melvorD:Garum_Herb, 156 melvorD:Potato_Seed, 0 GP) | 120: Herblore: Bird Nest Potion (9,000 XP/h, 0.043 h, missing 78 melvorD:Garum_Herb, 156 melvorD:Potato_Seed, 0 GP). These are visible current-stock and next-stretch choices, not forced recipe selections.
  - Separate analysis: skill:melvorD:Herblore complete.
  - Target 1→20, current XP 0. Missing/locked/unmodeled named actions: none. Herblore: Bird Nest Potion: one batch from current bank: no supply plan in the completed current-eligible frontier. Recurring one-batch self-supply, no free bank liquidation: no supply plan in the completed current-eligible frontier. Suppliers of melvorD:Garum_Herb: Open: Herb Box I [chest]. Suppliers of melvorD:Potato_Seed: Open: Standard Chest [chest], Open: Bird Nest [chest]. Forced saved-stock prefix: none; active training 0 h, elapsed 0 h; stopped at 0 XP: Bird_Nest_Potion: current stock or GP cannot pay its full next batch. This is not an end-to-end or player-selected route.

- **1–20 hypothetical supplied ingredients** ([state 513](./part-10.md#state-513); economy; Herblore XP set to level 1 (0 XP), unlocked; hypothetical large ingredient stocks for Bird_Nest_Potion; no free future ingredients implied). Herblore: Bird Nest Potion [skill:melvorD:Herblore:melvorF:Bird_Nest_Potion]: 5 XP/batch, 2 s, 9,000 XP/h at this state, side-skill XP/batch none; inputs/batch 1 Garum Herb, 2 Potato Seeds; first batch 1 Garum Herb, 2 Potato Seeds; 5 XP per expected melvorD:Garum_Herb, 2.5 XP per expected melvorD:Potato_Seed; outputs/batch 1 Bird Nest Potion I, gross sale 1 GP/batch; direct 0 GP cost and 0 GP received. This is one batch, not a cross-level route.
  - **Planner:** Timed routes phase complete; 99: Herblore: Bird Nest Potion → Herblore: Bird Nest Potion → Herblore: Bird Nest Potion → Herblore: Bird Nest Potion → Herblore: Bird Nest Potion → Herblore: Bird Nest Potion → Herblore: Bird Nest Potion → Herblore: Bird Nest Potion → Herblore: Bird Nest Potion → Herblore: Bird Nest Potion → Herblore: Bird Nest Potion → Herblore: Bird Nest Potion → Herblore: Bird Nest Potion → Herblore: Bird Nest Potion → Herblore: Bird Nest Potion → Herblore: Bird Nest Potion → Herblore: Bird Nest Potion → Herblore: Bird Nest Potion → Herblore: Bird Nest Potion → Herblore: Bird Nest Potion → Herblore: Bird Nest Potion → Herblore: Bird Nest Potion → Herblore: Bird Nest Potion → Herblore: Bird Nest Potion → Herblore: Bird Nest Potion → Herblore: Bird Nest Potion → Herblore: Bird Nest Potion → Herblore: Bird Nest Potion → Herblore: Bird Nest Potion → Herblore: Bird Nest Potion → Herblore: Bird Nest Potion | 120: Herblore: Bird Nest Potion → Herblore: Bird Nest Potion → Herblore: Bird Nest Potion → Herblore: Bird Nest Potion → Herblore: Bird Nest Potion → Herblore: Bird Nest Potion → Herblore: Bird Nest Potion → Herblore: Bird Nest Potion → Herblore: Bird Nest Potion → Herblore: Bird Nest Potion → Herblore: Bird Nest Potion → Herblore: Bird Nest Potion → Herblore: Bird Nest Potion → Herblore: Bird Nest Potion → Herblore: Bird Nest Potion → Herblore: Bird Nest Potion → Herblore: Bird Nest Potion → Herblore: Bird Nest Potion → Herblore: Bird Nest Potion → Herblore: Bird Nest Potion → Herblore: Bird Nest Potion → Herblore: Bird Nest Potion → Herblore: Bird Nest Potion → Herblore: Bird Nest Potion → Herblore: Bird Nest Potion → Herblore: Bird Nest Potion → Herblore: Bird Nest Potion → Herblore: Bird Nest Potion → Herblore: Bird Nest Potion → Herblore: Bird Nest Potion → Herblore: Bird Nest Potion → Herblore: Bird Nest Potion. Focused skill analysis 99: no training-only stretch | 120: no training-only stretch. These are visible current-stock and next-stretch choices, not forced recipe selections.
  - Separate analysis: skill:melvorD:Herblore complete.
  - Target 1→20, current XP 0. Missing/locked/unmodeled named actions: none. Herblore: Bird Nest Potion: one batch from current bank: 1 frontier option(s), one minimum-active plan: active 0.001 h, passive 0 h, sum of batch clocks 0.001 h, GP cost 0, GP earned 0, starting GP required 0 (check against available cash); steps 1 × Herblore: Bird Nest Potion; ending relevant stock 99,999,998 Potato Seeds, 99,999,999 Garum Herb, 1 Bird Nest Potion I. Recurring one-batch self-supply, no free bank liquidation: no supply plan in the completed current-eligible frontier. Suppliers of melvorD:Garum_Herb: Open: Herb Box I [chest]. Suppliers of melvorD:Potato_Seed: Open: Standard Chest [chest], Open: Bird Nest [chest]. Forced saved-stock prefix: Herblore: Bird Nest Potion: 78 batches → Herblore: Bird Nest Potion: 153 batches → Herblore: Bird Nest Potion: 86 batches → Herblore: Bird Nest Potion: 166 batches → Herblore: Bird Nest Potion: 222 batches → Herblore: Bird Nest Potion: 190 batches; active training 0.497 h, elapsed 0.497 h; stopped at 4,475 XP: Controlled_Heat_Potion: current stock or GP cannot pay its full next batch. This is not an end-to-end or player-selected route.

- **20–32 checkpoint bank** ([state 523](./part-10.md#state-523); economy; Herblore XP set to level 20 (4,471 XP), unlocked; checkpoint bank unchanged). Herblore: Ranged Assistance Potion [skill:melvorD:Herblore:melvorF:Ranged_Assistance_Potion]: 14 XP/batch, 2 s, 25,200 XP/h at this state, side-skill XP/batch none; inputs/batch 1 Sourweed Herb, 1 Raw Beef; first batch 1 Sourweed Herb, 1 Raw Beef; 14 XP per expected melvorD:Sourweed_Herb, 14 XP per expected melvorD:Raw_Beef; outputs/batch 1 Ranged Assistance Potion I, gross sale 6 GP/batch; direct 0 GP cost and 0 GP received. This is one batch, not a cross-level route.
  Herblore: Controlled Heat Potion [skill:melvorD:Herblore:melvorF:Controlled_Heat_Potion]: 18 XP/batch, 2 s, 32,400 XP/h at this state, side-skill XP/batch none; inputs/batch 2 Sourweed Herb, 3 Mahogany Logs; first batch 2 Sourweed Herb, 3 Mahogany Logs; 9 XP per expected melvorD:Sourweed_Herb, 6 XP per expected melvorD:Mahogany_Logs; outputs/batch 1 Controlled Heat Potion I, gross sale 38 GP/batch; direct 0 GP cost and 0 GP received. This is one batch, not a cross-level route.
  - **Planner:** Timed routes phase complete; 99: no steps; stops: Restock Sourweed Herb (melvorD:Sourweed_Herb): 2 more needed for Herblore: Controlled Heat Potion. | 120: no steps; stops: Restock Sourweed Herb (melvorD:Sourweed_Herb): 2 more needed for Herblore: Controlled Heat Potion.. Focused skill analysis 99: Herblore: Controlled Heat Potion (32,400 XP/h, 0.104 h, missing 376 melvorD:Sourweed_Herb, 564 melvorD:Mahogany_Logs, 0 GP) | 120: Herblore: Controlled Heat Potion (32,400 XP/h, 0.104 h, missing 376 melvorD:Sourweed_Herb, 564 melvorD:Mahogany_Logs, 0 GP). These are visible current-stock and next-stretch choices, not forced recipe selections.
  - Separate analysis: skill:melvorD:Herblore complete.
  - Target 20→32, current XP 4,471. Missing/locked/unmodeled named actions: none. Herblore: Ranged Assistance Potion: one batch from current bank: no supply plan in the completed current-eligible frontier. Recurring one-batch self-supply, no free bank liquidation: no supply plan in the completed current-eligible frontier. Suppliers of melvorD:Sourweed_Herb: Open: Herb Box I [chest]. Suppliers of melvorD:Raw_Beef: none currently eligible. Herblore: Controlled Heat Potion: one batch from current bank: no supply plan in the completed current-eligible frontier. Recurring one-batch self-supply, no free bank liquidation: no supply plan in the completed current-eligible frontier. Suppliers of melvorD:Sourweed_Herb: Open: Herb Box I [chest]. Suppliers of melvorD:Mahogany_Logs: Woodcutting: Mahogany Tree [skill], Open: Pile of Logs [chest], Open: Wood Box II [chest]. Forced saved-stock prefix: none; active training 0 h, elapsed 0 h; stopped at 4,471 XP: Controlled_Heat_Potion: current stock or GP cannot pay its full next batch. This is not an end-to-end or player-selected route.

- **immediately below 20 unlock** ([state 524](./part-10.md#state-524); economy; Herblore XP set to level 19 (3,974 XP), unlocked; checkpoint bank unchanged). Herblore: Ranged Assistance Potion [skill:melvorD:Herblore:melvorF:Ranged_Assistance_Potion]: 14 XP/batch, 2 s, 25,200 XP/h at this state, side-skill XP/batch none; inputs/batch 1 Sourweed Herb, 1 Raw Beef; first batch 1 Sourweed Herb, 1 Raw Beef; 14 XP per expected melvorD:Sourweed_Herb, 14 XP per expected melvorD:Raw_Beef; outputs/batch 1 Ranged Assistance Potion I, gross sale 6 GP/batch; direct 0 GP cost and 0 GP received. This is one batch, not a cross-level route.
  - **Planner:** Timed routes phase complete; 99: no steps; stops: Restock Sourweed Herb (melvorD:Sourweed_Herb): 1 more needed for Herblore: Hinder Potion. | 120: no steps; stops: Restock Sourweed Herb (melvorD:Sourweed_Herb): 1 more needed for Herblore: Hinder Potion.. Focused skill analysis 99: Herblore: Hinder Potion (28,800 XP/h, 0.018 h, missing 32 melvorD:Sourweed_Herb, 32 melvorF:Goo, 0 GP) | 120: Herblore: Hinder Potion (28,800 XP/h, 0.018 h, missing 32 melvorD:Sourweed_Herb, 32 melvorF:Goo, 0 GP). These are visible current-stock and next-stretch choices, not forced recipe selections.
  - Separate analysis: skill:melvorD:Herblore complete.
  - Target 20→32, current XP 3,974. Missing/locked/unmodeled named actions: Controlled_Heat_Potion. Herblore: Ranged Assistance Potion: one batch from current bank: no supply plan in the completed current-eligible frontier. Recurring one-batch self-supply, no free bank liquidation: no supply plan in the completed current-eligible frontier. Suppliers of melvorD:Sourweed_Herb: Open: Herb Box I [chest]. Suppliers of melvorD:Raw_Beef: none currently eligible. Forced saved-stock prefix: none; active training 0 h, elapsed 0 h; stopped at 3,974 XP: Bird_Nest_Potion: current stock or GP cannot pay its full next batch. This is not an end-to-end or player-selected route.
  - **coverage:** Named recipe Controlled_Heat_Potion requires level 20; it is not current-eligible.

- **20–32 hypothetical supplied ingredients** ([state 525](./part-10.md#state-525); economy; Herblore XP set to level 20 (4,471 XP), unlocked; hypothetical large ingredient stocks for Controlled_Heat_Potion, Ranged_Assistance_Potion; no free future ingredients implied). Herblore: Ranged Assistance Potion [skill:melvorD:Herblore:melvorF:Ranged_Assistance_Potion]: 14 XP/batch, 2 s, 25,200 XP/h at this state, side-skill XP/batch none; inputs/batch 1 Sourweed Herb, 1 Raw Beef; first batch 1 Sourweed Herb, 1 Raw Beef; 14 XP per expected melvorD:Sourweed_Herb, 14 XP per expected melvorD:Raw_Beef; outputs/batch 1 Ranged Assistance Potion I, gross sale 6 GP/batch; direct 0 GP cost and 0 GP received. This is one batch, not a cross-level route.
  Herblore: Controlled Heat Potion [skill:melvorD:Herblore:melvorF:Controlled_Heat_Potion]: 18 XP/batch, 2 s, 32,400 XP/h at this state, side-skill XP/batch none; inputs/batch 2 Sourweed Herb, 3 Mahogany Logs; first batch 2 Sourweed Herb, 3 Mahogany Logs; 9 XP per expected melvorD:Sourweed_Herb, 6 XP per expected melvorD:Mahogany_Logs; outputs/batch 1 Controlled Heat Potion I, gross sale 38 GP/batch; direct 0 GP cost and 0 GP received. This is one batch, not a cross-level route.
  - **Planner:** Timed routes phase complete; 99: Herblore: Controlled Heat Potion → Herblore: Controlled Heat Potion → Herblore: Controlled Heat Potion → Herblore: Controlled Heat Potion → Herblore: Controlled Heat Potion → Herblore: Controlled Heat Potion → Herblore: Controlled Heat Potion → Herblore: Controlled Heat Potion → Herblore: Controlled Heat Potion → Herblore: Controlled Heat Potion → Herblore: Controlled Heat Potion → Herblore: Controlled Heat Potion → Herblore: Controlled Heat Potion → Herblore: Controlled Heat Potion → Herblore: Controlled Heat Potion → Herblore: Controlled Heat Potion → Herblore: Controlled Heat Potion → Herblore: Controlled Heat Potion → Herblore: Controlled Heat Potion → Herblore: Controlled Heat Potion → Herblore: Controlled Heat Potion → Herblore: Controlled Heat Potion → Herblore: Controlled Heat Potion → Herblore: Controlled Heat Potion → Herblore: Controlled Heat Potion | 120: Herblore: Controlled Heat Potion → Herblore: Controlled Heat Potion → Herblore: Controlled Heat Potion → Herblore: Controlled Heat Potion → Herblore: Controlled Heat Potion → Herblore: Controlled Heat Potion → Herblore: Controlled Heat Potion → Herblore: Controlled Heat Potion → Herblore: Controlled Heat Potion → Herblore: Controlled Heat Potion → Herblore: Controlled Heat Potion → Herblore: Controlled Heat Potion → Herblore: Controlled Heat Potion → Herblore: Controlled Heat Potion → Herblore: Controlled Heat Potion → Herblore: Controlled Heat Potion → Herblore: Controlled Heat Potion → Herblore: Controlled Heat Potion → Herblore: Controlled Heat Potion → Herblore: Controlled Heat Potion → Herblore: Controlled Heat Potion → Herblore: Controlled Heat Potion → Herblore: Controlled Heat Potion → Herblore: Controlled Heat Potion → Herblore: Controlled Heat Potion → Herblore: Controlled Heat Potion. Focused skill analysis 99: no training-only stretch | 120: no training-only stretch. These are visible current-stock and next-stretch choices, not forced recipe selections.
  - Separate analysis: skill:melvorD:Herblore complete.
  - Target 20→32, current XP 4,471. Missing/locked/unmodeled named actions: none. Herblore: Ranged Assistance Potion: one batch from current bank: 1 frontier option(s), one minimum-active plan: active 0.001 h, passive 0 h, sum of batch clocks 0.001 h, GP cost 0, GP earned 0, starting GP required 0 (check against available cash); steps 1 × Herblore: Ranged Assistance Potion; ending relevant stock 99,999,999 Sourweed Herb, 99,999,999 Raw Beef, 1 Ranged Assistance Potion I. Recurring one-batch self-supply, no free bank liquidation: no supply plan in the completed current-eligible frontier. Suppliers of melvorD:Sourweed_Herb: Open: Herb Box I [chest]. Suppliers of melvorD:Raw_Beef: none currently eligible. Herblore: Controlled Heat Potion: one batch from current bank: 1 frontier option(s), one minimum-active plan: active 0.001 h, passive 0 h, sum of batch clocks 0.001 h, GP cost 0, GP earned 0, starting GP required 0 (check against available cash); steps 1 × Herblore: Controlled Heat Potion; ending relevant stock 99,999,997 Mahogany Logs, 99,999,998 Sourweed Herb, 1 Controlled Heat Potion I. Recurring one-batch self-supply, no free bank liquidation: no supply plan in the completed current-eligible frontier. Suppliers of melvorD:Sourweed_Herb: Open: Herb Box I [chest]. Suppliers of melvorD:Mahogany_Logs: Woodcutting: Mahogany Tree [skill], Open: Pile of Logs [chest], Open: Wood Box II [chest]. Forced saved-stock prefix: Herblore: Controlled Heat Potion: 188 batches → Herblore: Controlled Heat Potion: 478 batches; active training 0.37 h, elapsed 0.37 h; stopped at 16,459 XP: Generous_Cook_Potion: current stock or GP cannot pay its full next batch. This is not an end-to-end or player-selected route.

- **32–40 checkpoint bank** ([state 526](./part-10.md#state-526); economy; Herblore XP set to level 32 (16,457 XP), unlocked; checkpoint bank unchanged). Herblore: Magic Assistance Potion [skill:melvorD:Herblore:melvorF:Magic_Assistance_Potion]: 22 XP/batch, 2 s, 39,600 XP/h at this state, side-skill XP/batch none; inputs/batch 1 Mantalyme Herb, 1 Holy Dust; first batch 1 Mantalyme Herb, 1 Holy Dust; 22 XP per expected melvorD:Mantalyme_Herb, 22 XP per expected melvorF:Holy_Dust; outputs/batch 1 Magic Assistance Potion I, gross sale 30 GP/batch; direct 0 GP cost and 0 GP received. This is one batch, not a cross-level route.
  Herblore: Generous Cook Potion [skill:melvorD:Herblore:melvorF:Generous_Cook_Potion]: 28 XP/batch, 2 s, 50,400 XP/h at this state, side-skill XP/batch none; inputs/batch 1 Mantalyme Herb, 2 Swordfish; first batch 1 Mantalyme Herb, 2 Swordfish; 28 XP per expected melvorD:Mantalyme_Herb, 14 XP per expected melvorD:Swordfish; outputs/batch 1 Generous Cook Potion I, gross sale 58 GP/batch; direct 0 GP cost and 0 GP received. This is one batch, not a cross-level route.
  - **Planner:** Timed routes phase complete; 99: no steps; stops: Restock Mantalyme Herb (melvorD:Mantalyme_Herb): 1 more needed for Herblore: Generous Cook Potion. | 120: no steps; stops: Restock Mantalyme Herb (melvorD:Mantalyme_Herb): 1 more needed for Herblore: Generous Cook Potion.. Focused skill analysis 99: Herblore: Generous Cook Potion (50,400 XP/h, 0.118 h, missing 213 melvorD:Mantalyme_Herb, 426 melvorD:Swordfish, 0 GP) | 120: Herblore: Generous Cook Potion (50,400 XP/h, 0.118 h, missing 213 melvorD:Mantalyme_Herb, 426 melvorD:Swordfish, 0 GP). These are visible current-stock and next-stretch choices, not forced recipe selections.
  - Separate analysis: skill:melvorD:Herblore complete.
  - Target 32→40, current XP 16,457. Missing/locked/unmodeled named actions: none. Herblore: Magic Assistance Potion: one batch from current bank: no supply plan in the completed current-eligible frontier. Recurring one-batch self-supply, no free bank liquidation: no supply plan in the completed current-eligible frontier. Suppliers of melvorD:Mantalyme_Herb: Open: Herb Box I [chest]. Suppliers of melvorF:Holy_Dust: none currently eligible. Herblore: Generous Cook Potion: one batch from current bank: no supply plan in the completed current-eligible frontier. Recurring one-batch self-supply, no free bank liquidation: no supply plan in the completed current-eligible frontier. Suppliers of melvorD:Mantalyme_Herb: Open: Herb Box I [chest]. Suppliers of melvorD:Swordfish: Cooking: Swordfish [skill], Open: Food Box I [chest]. Forced saved-stock prefix: none; active training 0 h, elapsed 0 h; stopped at 16,457 XP: Generous_Cook_Potion: current stock or GP cannot pay its full next batch. This is not an end-to-end or player-selected route.

- **immediately below 32 unlock** ([state 527](./part-10.md#state-527); economy; Herblore XP set to level 31 (14,834 XP), unlocked; checkpoint bank unchanged). Herblore: Magic Assistance Potion [skill:melvorD:Herblore:melvorF:Magic_Assistance_Potion]: 22 XP/batch, 2 s, 39,600 XP/h at this state, side-skill XP/batch none; inputs/batch 1 Mantalyme Herb, 1 Holy Dust; first batch 1 Mantalyme Herb, 1 Holy Dust; 22 XP per expected melvorD:Mantalyme_Herb, 22 XP per expected melvorF:Holy_Dust; outputs/batch 1 Magic Assistance Potion I, gross sale 30 GP/batch; direct 0 GP cost and 0 GP received. This is one batch, not a cross-level route.
  - **Planner:** Timed routes phase complete; 99: no steps; stops: Restock Mantalyme Herb (melvorD:Mantalyme_Herb): 1 more needed for Herblore: Magic Assistance Potion. | 120: no steps; stops: Restock Mantalyme Herb (melvorD:Mantalyme_Herb): 1 more needed for Herblore: Magic Assistance Potion.. Focused skill analysis 99: Herblore: Magic Assistance Potion (39,600 XP/h, 0.041 h, missing 74 melvorD:Mantalyme_Herb, 74 melvorF:Holy_Dust, 0 GP) | 120: Herblore: Magic Assistance Potion (39,600 XP/h, 0.041 h, missing 74 melvorD:Mantalyme_Herb, 74 melvorF:Holy_Dust, 0 GP). These are visible current-stock and next-stretch choices, not forced recipe selections.
  - Separate analysis: skill:melvorD:Herblore complete.
  - Target 32→40, current XP 14,834. Missing/locked/unmodeled named actions: Generous_Cook_Potion. Herblore: Magic Assistance Potion: one batch from current bank: no supply plan in the completed current-eligible frontier. Recurring one-batch self-supply, no free bank liquidation: no supply plan in the completed current-eligible frontier. Suppliers of melvorD:Mantalyme_Herb: Open: Herb Box I [chest]. Suppliers of melvorF:Holy_Dust: none currently eligible. Forced saved-stock prefix: none; active training 0 h, elapsed 0 h; stopped at 14,834 XP: Controlled_Heat_Potion: current stock or GP cannot pay its full next batch. This is not an end-to-end or player-selected route.
  - **coverage:** Named recipe Generous_Cook_Potion requires level 32; it is not current-eligible.

- **32–40 hypothetical supplied ingredients** ([state 528](./part-10.md#state-528); economy; Herblore XP set to level 32 (16,457 XP), unlocked; hypothetical large ingredient stocks for Generous_Cook_Potion, Magic_Assistance_Potion; no free future ingredients implied). Herblore: Magic Assistance Potion [skill:melvorD:Herblore:melvorF:Magic_Assistance_Potion]: 22 XP/batch, 2 s, 39,600 XP/h at this state, side-skill XP/batch none; inputs/batch 1 Mantalyme Herb, 1 Holy Dust; first batch 1 Mantalyme Herb, 1 Holy Dust; 22 XP per expected melvorD:Mantalyme_Herb, 22 XP per expected melvorF:Holy_Dust; outputs/batch 1 Magic Assistance Potion I, gross sale 30 GP/batch; direct 0 GP cost and 0 GP received. This is one batch, not a cross-level route.
  Herblore: Generous Cook Potion [skill:melvorD:Herblore:melvorF:Generous_Cook_Potion]: 28 XP/batch, 2 s, 50,400 XP/h at this state, side-skill XP/batch none; inputs/batch 1 Mantalyme Herb, 2 Swordfish; first batch 1 Mantalyme Herb, 2 Swordfish; 28 XP per expected melvorD:Mantalyme_Herb, 14 XP per expected melvorD:Swordfish; outputs/batch 1 Generous Cook Potion I, gross sale 58 GP/batch; direct 0 GP cost and 0 GP received. This is one batch, not a cross-level route.
  - **Planner:** Timed routes phase complete; 99: Herblore: Generous Cook Potion → Herblore: Generous Cook Potion → Herblore: Generous Cook Potion → Herblore: Generous Cook Potion → Herblore: Generous Cook Potion → Herblore: Generous Cook Potion → Herblore: Generous Cook Potion → Herblore: Generous Cook Potion → Herblore: Generous Cook Potion → Herblore: Generous Cook Potion → Herblore: Generous Cook Potion → Herblore: Generous Cook Potion → Herblore: Generous Cook Potion → Herblore: Generous Cook Potion → Herblore: Generous Cook Potion → Herblore: Generous Cook Potion → Herblore: Generous Cook Potion → Herblore: Generous Cook Potion → Herblore: Generous Cook Potion → Herblore: Generous Cook Potion → Herblore: Generous Cook Potion → Herblore: Generous Cook Potion → Herblore: Generous Cook Potion | 120: Herblore: Generous Cook Potion → Herblore: Generous Cook Potion → Herblore: Generous Cook Potion → Herblore: Generous Cook Potion → Herblore: Generous Cook Potion → Herblore: Generous Cook Potion → Herblore: Generous Cook Potion → Herblore: Generous Cook Potion → Herblore: Generous Cook Potion → Herblore: Generous Cook Potion → Herblore: Generous Cook Potion → Herblore: Generous Cook Potion → Herblore: Generous Cook Potion → Herblore: Generous Cook Potion → Herblore: Generous Cook Potion → Herblore: Generous Cook Potion → Herblore: Generous Cook Potion → Herblore: Generous Cook Potion → Herblore: Generous Cook Potion → Herblore: Generous Cook Potion → Herblore: Generous Cook Potion → Herblore: Generous Cook Potion → Herblore: Generous Cook Potion → Herblore: Generous Cook Potion. Focused skill analysis 99: no training-only stretch | 120: no training-only stretch. These are visible current-stock and next-stretch choices, not forced recipe selections.
  - Separate analysis: skill:melvorD:Herblore complete.
  - Target 32→40, current XP 16,457. Missing/locked/unmodeled named actions: none. Herblore: Magic Assistance Potion: one batch from current bank: 1 frontier option(s), one minimum-active plan: active 0.001 h, passive 0 h, sum of batch clocks 0.001 h, GP cost 0, GP earned 0, starting GP required 0 (check against available cash); steps 1 × Herblore: Magic Assistance Potion; ending relevant stock 99,999,999 Mantalyme Herb, 99,999,999 Holy Dust, 1 Magic Assistance Potion I. Recurring one-batch self-supply, no free bank liquidation: no supply plan in the completed current-eligible frontier. Suppliers of melvorD:Mantalyme_Herb: Open: Herb Box I [chest]. Suppliers of melvorF:Holy_Dust: none currently eligible. Herblore: Generous Cook Potion: one batch from current bank: 1 frontier option(s), one minimum-active plan: active 0.001 h, passive 0 h, sum of batch clocks 0.001 h, GP cost 0, GP earned 0, starting GP required 0 (check against available cash); steps 1 × Herblore: Generous Cook Potion; ending relevant stock 99,999,998 Swordfish, 99,999,999 Mantalyme Herb, 1 Generous Cook Potion I. Recurring one-batch self-supply, no free bank liquidation: no supply plan in the completed current-eligible frontier. Suppliers of melvorD:Mantalyme_Herb: Open: Herb Box I [chest]. Suppliers of melvorD:Swordfish: Cooking: Swordfish [skill], Open: Food Box I [chest]. Forced saved-stock prefix: Herblore: Generous Cook Potion: 213 batches → Herblore: Generous Cook Potion: 86 batches → Herblore: Generous Cook Potion: 443 batches; active training 0.412 h, elapsed 0.412 h; stopped at 37,233 XP: Fishermans_Potion: current stock or GP cannot pay its full next batch. This is not an end-to-end or player-selected route.

- **40–42 checkpoint bank** ([state 520](./part-10.md#state-520); economy; Herblore XP set to level 40 (37,225 XP), unlocked; checkpoint bank unchanged). Herblore: Regeneration Potion [skill:melvorD:Herblore:melvorF:Regeneration_Potion]: 31 XP/batch, 2 s, 55,800 XP/h at this state, side-skill XP/batch none; inputs/batch 1 Lemontyle Herb, 1 Ruby; first batch 1 Lemontyle Herb, 1 Ruby; 31 XP per expected melvorD:Lemontyle_Herb, 31 XP per expected melvorD:Ruby; outputs/batch 1 Regeneration Potion I, gross sale 400 GP/batch; direct 0 GP cost and 0 GP received. This is one batch, not a cross-level route.
  Herblore: Fishermans Potion [skill:melvorD:Herblore:melvorF:Fishermans_Potion]: 36 XP/batch, 2 s, 64,800 XP/h at this state, side-skill XP/batch none; inputs/batch 2 Lemontyle Herb, 2 Raw Crab; first batch 2 Lemontyle Herb, 2 Raw Crab; 18 XP per expected melvorD:Lemontyle_Herb, 18 XP per expected melvorD:Raw_Crab; outputs/batch 1 Fishermans Potion I, gross sale 60 GP/batch; direct 0 GP cost and 0 GP received. This is one batch, not a cross-level route.
  Herblore: Seeing Gold Potion [skill:melvorD:Herblore:melvorF:Seeing_Gold_Potion]: 33 XP/batch, 2 s, 59,400 XP/h at this state, side-skill XP/batch none; inputs/batch 1 Mantalyme Herb, 1 Silver Bar; first batch 1 Mantalyme Herb, 1 Silver Bar; 33 XP per expected melvorD:Mantalyme_Herb, 33 XP per expected melvorD:Silver_Bar; outputs/batch 1 Seeing Gold Potion I, gross sale 40 GP/batch; direct 0 GP cost and 0 GP received. This is one batch, not a cross-level route.
  - **Planner:** Timed routes phase complete; 99: no steps; stops: Restock Lemontyle Herb (melvorD:Lemontyle_Herb): 1 more needed for Herblore: Famished Potion. | 120: no steps; stops: Restock Lemontyle Herb (melvorD:Lemontyle_Herb): 1 more needed for Herblore: Famished Potion.. Focused skill analysis 99: Herblore: Famished Potion (68,400 XP/h, 0.122 h, missing 219 melvorD:Lemontyle_Herb, 219 melvorF:Wildflower, 0 GP) | 120: Herblore: Famished Potion (68,400 XP/h, 0.122 h, missing 219 melvorD:Lemontyle_Herb, 219 melvorF:Wildflower, 0 GP). These are visible current-stock and next-stretch choices, not forced recipe selections.
  - Separate analysis: skill:melvorD:Herblore complete.
  - Target 40→42, current XP 37,225. Missing/locked/unmodeled named actions: none. Herblore: Regeneration Potion: one batch from current bank: no supply plan in the completed current-eligible frontier. Recurring one-batch self-supply, no free bank liquidation: no supply plan in the completed current-eligible frontier. Suppliers of melvorD:Lemontyle_Herb: Open: Herb Box I [chest]. Suppliers of melvorD:Ruby: Mining: Copper [skill], Mining: Tin [skill], Mining: Iron [skill], Mining: Coal [skill], Mining: Silver [skill], Mining: Gold [skill], Mining: Mithril [skill], Mining: Copper (Gem Gloves) [skill]; 18 further indexed candidates. Herblore: Fishermans Potion: one batch from current bank: no supply plan in the completed current-eligible frontier. Recurring one-batch self-supply, no free bank liquidation: no supply plan in the completed current-eligible frontier. Suppliers of melvorD:Lemontyle_Herb: Open: Herb Box I [chest]. Suppliers of melvorD:Raw_Crab: Fishing: Raw Crab [skill]. Herblore: Seeing Gold Potion: one batch from current bank: no supply plan in the completed current-eligible frontier. Recurring one-batch self-supply, no free bank liquidation: no supply plan in the completed current-eligible frontier. Suppliers of melvorD:Mantalyme_Herb: Open: Herb Box I [chest]. Suppliers of melvorD:Silver_Bar: Smithing: Silver Bar [skill], Open: Bar Box I [chest], Open: Pirate Booty [chest], Open: Elite Chest [chest], Open: Fire Chest [chest]. Forced saved-stock prefix: none; active training 0 h, elapsed 0 h; stopped at 37,225 XP: Fishermans_Potion: current stock or GP cannot pay its full next batch. This is not an end-to-end or player-selected route.

- **immediately below 40 unlock** ([state 521](./part-10.md#state-521); economy; Herblore XP set to level 39 (33,649 XP), unlocked; checkpoint bank unchanged). Herblore: Regeneration Potion [skill:melvorD:Herblore:melvorF:Regeneration_Potion]: 31 XP/batch, 2 s, 55,800 XP/h at this state, side-skill XP/batch none; inputs/batch 1 Lemontyle Herb, 1 Ruby; first batch 1 Lemontyle Herb, 1 Ruby; 31 XP per expected melvorD:Lemontyle_Herb, 31 XP per expected melvorD:Ruby; outputs/batch 1 Regeneration Potion I, gross sale 400 GP/batch; direct 0 GP cost and 0 GP received. This is one batch, not a cross-level route.
  Herblore: Seeing Gold Potion [skill:melvorD:Herblore:melvorF:Seeing_Gold_Potion]: 33 XP/batch, 2 s, 59,400 XP/h at this state, side-skill XP/batch none; inputs/batch 1 Mantalyme Herb, 1 Silver Bar; first batch 1 Mantalyme Herb, 1 Silver Bar; 33 XP per expected melvorD:Mantalyme_Herb, 33 XP per expected melvorD:Silver_Bar; outputs/batch 1 Seeing Gold Potion I, gross sale 40 GP/batch; direct 0 GP cost and 0 GP received. This is one batch, not a cross-level route.
  - **Planner:** Timed routes phase complete; 99: no steps; stops: Restock Mantalyme Herb (melvorD:Mantalyme_Herb): 1 more needed for Herblore: Seeing Gold Potion. | 120: no steps; stops: Restock Mantalyme Herb (melvorD:Mantalyme_Herb): 1 more needed for Herblore: Seeing Gold Potion.. Focused skill analysis 99: Herblore: Seeing Gold Potion (59,400 XP/h, 0.061 h, missing 109 melvorD:Mantalyme_Herb, 109 melvorD:Silver_Bar, 0 GP) | 120: Herblore: Seeing Gold Potion (59,400 XP/h, 0.061 h, missing 109 melvorD:Mantalyme_Herb, 109 melvorD:Silver_Bar, 0 GP). These are visible current-stock and next-stretch choices, not forced recipe selections.
  - Separate analysis: skill:melvorD:Herblore complete.
  - Target 40→42, current XP 33,649. Missing/locked/unmodeled named actions: Fishermans_Potion. Herblore: Regeneration Potion: one batch from current bank: no supply plan in the completed current-eligible frontier. Recurring one-batch self-supply, no free bank liquidation: no supply plan in the completed current-eligible frontier. Suppliers of melvorD:Lemontyle_Herb: Open: Herb Box I [chest]. Suppliers of melvorD:Ruby: Mining: Copper [skill], Mining: Tin [skill], Mining: Iron [skill], Mining: Coal [skill], Mining: Silver [skill], Mining: Gold [skill], Mining: Mithril [skill], Mining: Copper (Gem Gloves) [skill]; 18 further indexed candidates. Herblore: Seeing Gold Potion: one batch from current bank: no supply plan in the completed current-eligible frontier. Recurring one-batch self-supply, no free bank liquidation: no supply plan in the completed current-eligible frontier. Suppliers of melvorD:Mantalyme_Herb: Open: Herb Box I [chest]. Suppliers of melvorD:Silver_Bar: Smithing: Silver Bar [skill], Open: Bar Box I [chest], Open: Pirate Booty [chest], Open: Elite Chest [chest], Open: Fire Chest [chest]. Forced saved-stock prefix: none; active training 0 h, elapsed 0 h; stopped at 33,649 XP: Generous_Cook_Potion: current stock or GP cannot pay its full next batch. This is not an end-to-end or player-selected route.
  - **coverage:** Named recipe Fishermans_Potion requires level 40; it is not current-eligible.

- **40–42 hypothetical supplied ingredients** ([state 529](./part-10.md#state-529); economy; Herblore XP set to level 40 (37,225 XP), unlocked; hypothetical large ingredient stocks for Fishermans_Potion, Seeing_Gold_Potion, Regeneration_Potion; no free future ingredients implied). Herblore: Regeneration Potion [skill:melvorD:Herblore:melvorF:Regeneration_Potion]: 31 XP/batch, 2 s, 55,800 XP/h at this state, side-skill XP/batch none; inputs/batch 1 Lemontyle Herb, 1 Ruby; first batch 1 Lemontyle Herb, 1 Ruby; 31 XP per expected melvorD:Lemontyle_Herb, 31 XP per expected melvorD:Ruby; outputs/batch 1 Regeneration Potion I, gross sale 400 GP/batch; direct 0 GP cost and 0 GP received. This is one batch, not a cross-level route.
  Herblore: Fishermans Potion [skill:melvorD:Herblore:melvorF:Fishermans_Potion]: 36 XP/batch, 2 s, 64,800 XP/h at this state, side-skill XP/batch none; inputs/batch 2 Lemontyle Herb, 2 Raw Crab; first batch 2 Lemontyle Herb, 2 Raw Crab; 18 XP per expected melvorD:Lemontyle_Herb, 18 XP per expected melvorD:Raw_Crab; outputs/batch 1 Fishermans Potion I, gross sale 60 GP/batch; direct 0 GP cost and 0 GP received. This is one batch, not a cross-level route.
  Herblore: Seeing Gold Potion [skill:melvorD:Herblore:melvorF:Seeing_Gold_Potion]: 33 XP/batch, 2 s, 59,400 XP/h at this state, side-skill XP/batch none; inputs/batch 1 Mantalyme Herb, 1 Silver Bar; first batch 1 Mantalyme Herb, 1 Silver Bar; 33 XP per expected melvorD:Mantalyme_Herb, 33 XP per expected melvorD:Silver_Bar; outputs/batch 1 Seeing Gold Potion I, gross sale 40 GP/batch; direct 0 GP cost and 0 GP received. This is one batch, not a cross-level route.
  - **Planner:** Timed routes phase complete; 99: Herblore: Fishermans Potion → Herblore: Fishermans Potion → Herblore: Fishermans Potion → Herblore: Fishermans Potion → Herblore: Fishermans Potion → Herblore: Fishermans Potion → Herblore: Fishermans Potion → Herblore: Fishermans Potion → Herblore: Fishermans Potion → Herblore: Fishermans Potion → Herblore: Fishermans Potion → Herblore: Fishermans Potion → Herblore: Fishermans Potion → Herblore: Fishermans Potion → Herblore: Fishermans Potion → Herblore: Fishermans Potion → Herblore: Fishermans Potion → Herblore: Fishermans Potion → Herblore: Fishermans Potion → Herblore: Fishermans Potion | 120: Herblore: Fishermans Potion → Herblore: Fishermans Potion → Herblore: Fishermans Potion → Herblore: Fishermans Potion → Herblore: Fishermans Potion → Herblore: Fishermans Potion → Herblore: Fishermans Potion → Herblore: Fishermans Potion → Herblore: Fishermans Potion → Herblore: Fishermans Potion → Herblore: Fishermans Potion → Herblore: Fishermans Potion → Herblore: Fishermans Potion → Herblore: Fishermans Potion → Herblore: Fishermans Potion → Herblore: Fishermans Potion → Herblore: Fishermans Potion → Herblore: Fishermans Potion → Herblore: Fishermans Potion → Herblore: Fishermans Potion → Herblore: Fishermans Potion. Focused skill analysis 99: no training-only stretch | 120: no training-only stretch. These are visible current-stock and next-stretch choices, not forced recipe selections.
  - Separate analysis: skill:melvorD:Herblore complete.
  - Target 40→42, current XP 37,225. Missing/locked/unmodeled named actions: none. Herblore: Regeneration Potion: one batch from current bank: 1 frontier option(s), one minimum-active plan: active 0.001 h, passive 0 h, sum of batch clocks 0.001 h, GP cost 0, GP earned 0, starting GP required 0 (check against available cash); steps 1 × Herblore: Regeneration Potion; ending relevant stock 99,999,999 Ruby, 99,999,999 Lemontyle Herb, 1 Regeneration Potion I. Recurring one-batch self-supply, no free bank liquidation: no supply plan in the completed current-eligible frontier. Suppliers of melvorD:Lemontyle_Herb: Open: Herb Box I [chest]. Suppliers of melvorD:Ruby: Mining: Copper [skill], Mining: Tin [skill], Mining: Iron [skill], Mining: Coal [skill], Mining: Silver [skill], Mining: Gold [skill], Mining: Mithril [skill], Mining: Copper (Gem Gloves) [skill]; 18 further indexed candidates. Herblore: Fishermans Potion: one batch from current bank: 1 frontier option(s), one minimum-active plan: active 0.001 h, passive 0 h, sum of batch clocks 0.001 h, GP cost 0, GP earned 0, starting GP required 0 (check against available cash); steps 1 × Herblore: Fishermans Potion; ending relevant stock 99,999,998 Raw Crab, 99,999,998 Lemontyle Herb, 1 Fishermans Potion I. Recurring one-batch self-supply, no free bank liquidation: no supply plan in the completed current-eligible frontier. Suppliers of melvorD:Lemontyle_Herb: Open: Herb Box I [chest]. Suppliers of melvorD:Raw_Crab: Fishing: Raw Crab [skill]. Herblore: Seeing Gold Potion: one batch from current bank: 1 frontier option(s), one minimum-active plan: active 0.001 h, passive 0 h, sum of batch clocks 0.001 h, GP cost 0, GP earned 0, starting GP required 0 (check against available cash); steps 1 × Herblore: Seeing Gold Potion; ending relevant stock 99,999,999 Silver Bar, 99,999,999 Mantalyme Herb, 1 Seeing Gold Potion I. Recurring one-batch self-supply, no free bank liquidation: no supply plan in the completed current-eligible frontier. Suppliers of melvorD:Mantalyme_Herb: Open: Herb Box I [chest]. Suppliers of melvorD:Silver_Bar: Smithing: Silver Bar [skill], Open: Bar Box I [chest], Open: Pirate Booty [chest], Open: Elite Chest [chest], Open: Fire Chest [chest]. Forced saved-stock prefix: Herblore: Fishermans Potion: 231 batches; active training 0.128 h, elapsed 0.128 h; stopped at 45,541 XP: Fletching_Potion: current stock or GP cannot pay its full next batch. This is not an end-to-end or player-selected route.

- **42–49 checkpoint bank** ([state 530](./part-10.md#state-530); economy; Herblore XP set to level 42 (45,530 XP), unlocked; checkpoint bank unchanged). Herblore: Seeing Gold Potion [skill:melvorD:Herblore:melvorF:Seeing_Gold_Potion]: 33 XP/batch, 2 s, 59,400 XP/h at this state, side-skill XP/batch none; inputs/batch 1 Mantalyme Herb, 1 Silver Bar; first batch 1 Mantalyme Herb, 1 Silver Bar; 33 XP per expected melvorD:Mantalyme_Herb, 33 XP per expected melvorD:Silver_Bar; outputs/batch 1 Seeing Gold Potion I, gross sale 40 GP/batch; direct 0 GP cost and 0 GP received. This is one batch, not a cross-level route.
  Herblore: Skilled Fletching Potion [skill:melvorD:Herblore:melvorF:Fletching_Potion]: 39 XP/batch, 2 s, 70,200 XP/h at this state, side-skill XP/batch none; inputs/batch 2 Lemontyle Herb, 2 Bowstring; first batch 2 Lemontyle Herb, 2 Bowstring; 19.5 XP per expected melvorD:Lemontyle_Herb, 19.5 XP per expected melvorD:Bowstring; outputs/batch 1 Skilled Fletching Potion I, gross sale 67 GP/batch; direct 0 GP cost and 0 GP received. This is one batch, not a cross-level route.
  - **Planner:** Timed routes phase complete; 99: no steps; stops: Restock Lemontyle Herb (melvorD:Lemontyle_Herb): 2 more needed for Herblore: Skilled Fletching Potion. | 120: no steps; stops: Restock Lemontyle Herb (melvorD:Lemontyle_Herb): 2 more needed for Herblore: Skilled Fletching Potion.. Focused skill analysis 99: Herblore: Skilled Fletching Potion (70,200 XP/h, 0.228 h, missing 820 melvorD:Lemontyle_Herb, 820 melvorD:Bowstring, 0 GP) | 120: Herblore: Skilled Fletching Potion (70,200 XP/h, 0.228 h, missing 820 melvorD:Lemontyle_Herb, 820 melvorD:Bowstring, 0 GP). These are visible current-stock and next-stretch choices, not forced recipe selections.
  - Separate analysis: skill:melvorD:Herblore complete.
  - Target 42→49, current XP 45,530. Missing/locked/unmodeled named actions: none. Herblore: Seeing Gold Potion: one batch from current bank: no supply plan in the completed current-eligible frontier. Recurring one-batch self-supply, no free bank liquidation: no supply plan in the completed current-eligible frontier. Suppliers of melvorD:Mantalyme_Herb: Open: Herb Box I [chest]. Suppliers of melvorD:Silver_Bar: Smithing: Silver Bar [skill], Open: Bar Box I [chest], Open: Pirate Booty [chest], Open: Elite Chest [chest], Open: Fire Chest [chest]. Herblore: Skilled Fletching Potion: one batch from current bank: no supply plan in the completed current-eligible frontier. Recurring one-batch self-supply, no free bank liquidation: no supply plan in the completed current-eligible frontier. Suppliers of melvorD:Lemontyle_Herb: Open: Herb Box I [chest]. Suppliers of melvorD:Bowstring: Shop: Bowstring [shop], Upgrade from Rope [upgrade]. Forced saved-stock prefix: none; active training 0 h, elapsed 0 h; stopped at 45,530 XP: Fletching_Potion: current stock or GP cannot pay its full next batch. This is not an end-to-end or player-selected route.

- **immediately below 42 unlock** ([state 531](./part-10.md#state-531); economy; Herblore XP set to level 41 (41,172 XP), unlocked; checkpoint bank unchanged). Herblore: Seeing Gold Potion [skill:melvorD:Herblore:melvorF:Seeing_Gold_Potion]: 33 XP/batch, 2 s, 59,400 XP/h at this state, side-skill XP/batch none; inputs/batch 1 Mantalyme Herb, 1 Silver Bar; first batch 1 Mantalyme Herb, 1 Silver Bar; 33 XP per expected melvorD:Mantalyme_Herb, 33 XP per expected melvorD:Silver_Bar; outputs/batch 1 Seeing Gold Potion I, gross sale 40 GP/batch; direct 0 GP cost and 0 GP received. This is one batch, not a cross-level route.
  - **Planner:** Timed routes phase complete; 99: no steps; stops: Restock Lemontyle Herb (melvorD:Lemontyle_Herb): 1 more needed for Herblore: Famished Potion. | 120: no steps; stops: Restock Lemontyle Herb (melvorD:Lemontyle_Herb): 1 more needed for Herblore: Famished Potion.. Focused skill analysis 99: Herblore: Famished Potion (68,400 XP/h, 0.064 h, missing 115 melvorD:Lemontyle_Herb, 115 melvorF:Wildflower, 0 GP) | 120: Herblore: Famished Potion (68,400 XP/h, 0.064 h, missing 115 melvorD:Lemontyle_Herb, 115 melvorF:Wildflower, 0 GP). These are visible current-stock and next-stretch choices, not forced recipe selections.
  - Separate analysis: skill:melvorD:Herblore complete.
  - Target 42→49, current XP 41,172. Missing/locked/unmodeled named actions: Fletching_Potion. Herblore: Seeing Gold Potion: one batch from current bank: no supply plan in the completed current-eligible frontier. Recurring one-batch self-supply, no free bank liquidation: no supply plan in the completed current-eligible frontier. Suppliers of melvorD:Mantalyme_Herb: Open: Herb Box I [chest]. Suppliers of melvorD:Silver_Bar: Smithing: Silver Bar [skill], Open: Bar Box I [chest], Open: Pirate Booty [chest], Open: Elite Chest [chest], Open: Fire Chest [chest]. Forced saved-stock prefix: none; active training 0 h, elapsed 0 h; stopped at 41,172 XP: Fishermans_Potion: current stock or GP cannot pay its full next batch. This is not an end-to-end or player-selected route.
  - **coverage:** Named recipe Fletching_Potion requires level 42; it is not current-eligible.

- **42–49 hypothetical supplied ingredients** ([state 532](./part-10.md#state-532); economy; Herblore XP set to level 42 (45,530 XP), unlocked; hypothetical large ingredient stocks for Fletching_Potion, Seeing_Gold_Potion; no free future ingredients implied). Herblore: Seeing Gold Potion [skill:melvorD:Herblore:melvorF:Seeing_Gold_Potion]: 33 XP/batch, 2 s, 59,400 XP/h at this state, side-skill XP/batch none; inputs/batch 1 Mantalyme Herb, 1 Silver Bar; first batch 1 Mantalyme Herb, 1 Silver Bar; 33 XP per expected melvorD:Mantalyme_Herb, 33 XP per expected melvorD:Silver_Bar; outputs/batch 1 Seeing Gold Potion I, gross sale 40 GP/batch; direct 0 GP cost and 0 GP received. This is one batch, not a cross-level route.
  Herblore: Skilled Fletching Potion [skill:melvorD:Herblore:melvorF:Fletching_Potion]: 39 XP/batch, 2 s, 70,200 XP/h at this state, side-skill XP/batch none; inputs/batch 2 Lemontyle Herb, 2 Bowstring; first batch 2 Lemontyle Herb, 2 Bowstring; 19.5 XP per expected melvorD:Lemontyle_Herb, 19.5 XP per expected melvorD:Bowstring; outputs/batch 1 Skilled Fletching Potion I, gross sale 67 GP/batch; direct 0 GP cost and 0 GP received. This is one batch, not a cross-level route.
  - **Planner:** Timed routes phase complete; 99: Herblore: Skilled Fletching Potion → Herblore: Skilled Fletching Potion → Herblore: Skilled Fletching Potion → Herblore: Skilled Fletching Potion → Herblore: Skilled Fletching Potion → Herblore: Skilled Fletching Potion → Herblore: Skilled Fletching Potion → Herblore: Skilled Fletching Potion → Herblore: Skilled Fletching Potion → Herblore: Skilled Fletching Potion → Herblore: Skilled Fletching Potion → Herblore: Skilled Fletching Potion → Herblore: Skilled Fletching Potion → Herblore: Skilled Fletching Potion → Herblore: Skilled Fletching Potion → Herblore: Skilled Fletching Potion → Herblore: Skilled Fletching Potion → Herblore: Skilled Fletching Potion → Herblore: Skilled Fletching Potion | 120: Herblore: Skilled Fletching Potion → Herblore: Skilled Fletching Potion → Herblore: Skilled Fletching Potion → Herblore: Skilled Fletching Potion → Herblore: Skilled Fletching Potion → Herblore: Skilled Fletching Potion → Herblore: Skilled Fletching Potion → Herblore: Skilled Fletching Potion → Herblore: Skilled Fletching Potion → Herblore: Skilled Fletching Potion → Herblore: Skilled Fletching Potion → Herblore: Skilled Fletching Potion → Herblore: Skilled Fletching Potion → Herblore: Skilled Fletching Potion → Herblore: Skilled Fletching Potion → Herblore: Skilled Fletching Potion → Herblore: Skilled Fletching Potion → Herblore: Skilled Fletching Potion → Herblore: Skilled Fletching Potion → Herblore: Skilled Fletching Potion. Focused skill analysis 99: no training-only stretch | 120: no training-only stretch. These are visible current-stock and next-stretch choices, not forced recipe selections.
  - Separate analysis: skill:melvorD:Herblore complete.
  - Target 42→49, current XP 45,530. Missing/locked/unmodeled named actions: none. Herblore: Seeing Gold Potion: one batch from current bank: 1 frontier option(s), one minimum-active plan: active 0.001 h, passive 0 h, sum of batch clocks 0.001 h, GP cost 0, GP earned 0, starting GP required 0 (check against available cash); steps 1 × Herblore: Seeing Gold Potion; ending relevant stock 99,999,999 Silver Bar, 99,999,999 Mantalyme Herb, 1 Seeing Gold Potion I. Recurring one-batch self-supply, no free bank liquidation: no supply plan in the completed current-eligible frontier. Suppliers of melvorD:Mantalyme_Herb: Open: Herb Box I [chest]. Suppliers of melvorD:Silver_Bar: Smithing: Silver Bar [skill], Open: Bar Box I [chest], Open: Pirate Booty [chest], Open: Elite Chest [chest], Open: Fire Chest [chest]. Herblore: Skilled Fletching Potion: one batch from current bank: 1 frontier option(s), one minimum-active plan: active 0.001 h, passive 0 h, sum of batch clocks 0.001 h, GP cost 0, GP earned 0, starting GP required 0 (check against available cash); steps 1 × Herblore: Skilled Fletching Potion; ending relevant stock 99,999,998 Bowstring, 99,999,998 Lemontyle Herb, 1 Skilled Fletching Potion I. Recurring one-batch self-supply, no free bank liquidation: no supply plan in the completed current-eligible frontier. Suppliers of melvorD:Lemontyle_Herb: Open: Herb Box I [chest]. Suppliers of melvorD:Bowstring: Shop: Bowstring [shop], Upgrade from Rope [upgrade]. Forced saved-stock prefix: Herblore: Skilled Fletching Potion: 410 batches → Herblore: Skilled Fletching Potion: 349 batches → Herblore: Skilled Fletching Potion: 426 batches; active training 0.658 h, elapsed 0.658 h; stopped at 91,745 XP: Crafting_Potion: current stock or GP cannot pay its full next batch. This is not an end-to-end or player-selected route.

- **49–53 checkpoint bank** ([state 533](./part-10.md#state-533); economy; Herblore XP set to level 49 (91,722 XP), unlocked; checkpoint bank unchanged). Herblore: Crafting Potion [skill:melvorD:Herblore:melvorF:Crafting_Potion]: 41 XP/batch, 2 s, 73,800 XP/h at this state, side-skill XP/batch none; inputs/batch 1 Lemontyle Herb, 3 Leather; first batch 1 Lemontyle Herb, 3 Leather; 41 XP per expected melvorD:Lemontyle_Herb, 13.667 XP per expected melvorD:Leather; outputs/batch 1 Crafting Potion I, gross sale 50 GP/batch; direct 0 GP cost and 0 GP received. This is one batch, not a cross-level route.
  Herblore: Ranged Strength Potion [skill:melvorD:Herblore:melvorF:Ranged_Strength_Potion]: 45 XP/batch, 2 s, 81,000 XP/h at this state, side-skill XP/batch none; inputs/batch 2 Oxilyme Herb, 2 Eyeball; first batch 2 Oxilyme Herb, 2 Eyeball; 22.5 XP per expected melvorD:Oxilyme_Herb, 22.5 XP per expected melvorF:Eyeball; outputs/batch 1 Ranged Strength Potion I, gross sale 120 GP/batch; direct 0 GP cost and 0 GP received. This is one batch, not a cross-level route.
  - **Planner:** Timed routes phase complete; 99: no steps; stops: Restock Lemontyle Herb (melvorD:Lemontyle_Herb): 2 more needed for Herblore: Secret Stardust Potion. | 120: no steps; stops: Restock Lemontyle Herb (melvorD:Lemontyle_Herb): 2 more needed for Herblore: Secret Stardust Potion.. Focused skill analysis 99: Herblore: Secret Stardust Potion (84,600 XP/h, 0.114 h, missing 410 melvorD:Lemontyle_Herb, 205 melvorF:Stardust, 0 GP) | 120: Herblore: Secret Stardust Potion (84,600 XP/h, 0.114 h, missing 410 melvorD:Lemontyle_Herb, 205 melvorF:Stardust, 0 GP). These are visible current-stock and next-stretch choices, not forced recipe selections.
  - Separate analysis: skill:melvorD:Herblore complete.
  - Target 49→53, current XP 91,722. Missing/locked/unmodeled named actions: none. Herblore: Crafting Potion: one batch from current bank: no supply plan in the completed current-eligible frontier. Recurring one-batch self-supply, no free bank liquidation: no supply plan in the completed current-eligible frontier. Suppliers of melvorD:Lemontyle_Herb: Open: Herb Box I [chest]. Suppliers of melvorD:Leather: Shop: Leather [shop]. Herblore: Ranged Strength Potion: one batch from current bank: no supply plan in the completed current-eligible frontier. Recurring one-batch self-supply, no free bank liquidation: no supply plan in the completed current-eligible frontier. Suppliers of melvorD:Oxilyme_Herb: Open: Herb Box II [chest]. Suppliers of melvorF:Eyeball: none currently eligible. Forced saved-stock prefix: none; active training 0 h, elapsed 0 h; stopped at 91,722 XP: Crafting_Potion: current stock or GP cannot pay its full next batch. This is not an end-to-end or player-selected route.

- **immediately below 49 unlock** ([state 534](./part-10.md#state-534); economy; Herblore XP set to level 48 (83,015 XP), unlocked; checkpoint bank unchanged). Herblore: Ranged Strength Potion [skill:melvorD:Herblore:melvorF:Ranged_Strength_Potion]: 45 XP/batch, 2 s, 81,000 XP/h at this state, side-skill XP/batch none; inputs/batch 2 Oxilyme Herb, 2 Eyeball; first batch 2 Oxilyme Herb, 2 Eyeball; 22.5 XP per expected melvorD:Oxilyme_Herb, 22.5 XP per expected melvorF:Eyeball; outputs/batch 1 Ranged Strength Potion I, gross sale 120 GP/batch; direct 0 GP cost and 0 GP received. This is one batch, not a cross-level route.
  - **Planner:** Timed routes phase complete; 99: no steps; stops: Restock Lemontyle Herb (melvorD:Lemontyle_Herb): 2 more needed for Herblore: Secret Stardust Potion. | 120: no steps; stops: Restock Lemontyle Herb (melvorD:Lemontyle_Herb): 2 more needed for Herblore: Secret Stardust Potion.. Focused skill analysis 99: Herblore: Secret Stardust Potion (84,600 XP/h, 0.103 h, missing 372 melvorD:Lemontyle_Herb, 186 melvorF:Stardust, 0 GP) | 120: Herblore: Secret Stardust Potion (84,600 XP/h, 0.103 h, missing 372 melvorD:Lemontyle_Herb, 186 melvorF:Stardust, 0 GP). These are visible current-stock and next-stretch choices, not forced recipe selections.
  - Separate analysis: skill:melvorD:Herblore complete.
  - Target 49→53, current XP 83,015. Missing/locked/unmodeled named actions: Crafting_Potion. Herblore: Ranged Strength Potion: one batch from current bank: no supply plan in the completed current-eligible frontier. Recurring one-batch self-supply, no free bank liquidation: no supply plan in the completed current-eligible frontier. Suppliers of melvorD:Oxilyme_Herb: Open: Herb Box II [chest]. Suppliers of melvorF:Eyeball: none currently eligible. Forced saved-stock prefix: none; active training 0 h, elapsed 0 h; stopped at 83,015 XP: Fletching_Potion: current stock or GP cannot pay its full next batch. This is not an end-to-end or player-selected route.
  - **coverage:** Named recipe Crafting_Potion requires level 49; it is not current-eligible.

- **49–53 hypothetical supplied ingredients** ([state 535](./part-10.md#state-535); economy; Herblore XP set to level 49 (91,722 XP), unlocked; hypothetical large ingredient stocks for Crafting_Potion, Ranged_Strength_Potion; no free future ingredients implied). Herblore: Crafting Potion [skill:melvorD:Herblore:melvorF:Crafting_Potion]: 41 XP/batch, 2 s, 73,800 XP/h at this state, side-skill XP/batch none; inputs/batch 1 Lemontyle Herb, 3 Leather; first batch 1 Lemontyle Herb, 3 Leather; 41 XP per expected melvorD:Lemontyle_Herb, 13.667 XP per expected melvorD:Leather; outputs/batch 1 Crafting Potion I, gross sale 50 GP/batch; direct 0 GP cost and 0 GP received. This is one batch, not a cross-level route.
  Herblore: Ranged Strength Potion [skill:melvorD:Herblore:melvorF:Ranged_Strength_Potion]: 45 XP/batch, 2 s, 81,000 XP/h at this state, side-skill XP/batch none; inputs/batch 2 Oxilyme Herb, 2 Eyeball; first batch 2 Oxilyme Herb, 2 Eyeball; 22.5 XP per expected melvorD:Oxilyme_Herb, 22.5 XP per expected melvorF:Eyeball; outputs/batch 1 Ranged Strength Potion I, gross sale 120 GP/batch; direct 0 GP cost and 0 GP received. This is one batch, not a cross-level route.
  - **Planner:** Timed routes phase complete; 99: Herblore: Ranged Strength Potion → Herblore: Ranged Strength Potion → Herblore: Ranged Strength Potion → Herblore: Ranged Strength Potion → Herblore: Ranged Strength Potion → Herblore: Ranged Strength Potion → Herblore: Ranged Strength Potion → Herblore: Ranged Strength Potion → Herblore: Ranged Strength Potion → Herblore: Ranged Strength Potion → Herblore: Ranged Strength Potion → Herblore: Ranged Strength Potion → Herblore: Ranged Strength Potion → Herblore: Ranged Strength Potion → Herblore: Ranged Strength Potion → Herblore: Ranged Strength Potion | 120: Herblore: Ranged Strength Potion → Herblore: Ranged Strength Potion → Herblore: Ranged Strength Potion → Herblore: Ranged Strength Potion → Herblore: Ranged Strength Potion → Herblore: Ranged Strength Potion → Herblore: Ranged Strength Potion → Herblore: Ranged Strength Potion → Herblore: Ranged Strength Potion → Herblore: Ranged Strength Potion → Herblore: Ranged Strength Potion → Herblore: Ranged Strength Potion → Herblore: Ranged Strength Potion → Herblore: Ranged Strength Potion → Herblore: Ranged Strength Potion → Herblore: Ranged Strength Potion → Herblore: Ranged Strength Potion. Focused skill analysis 99: no training-only stretch | 120: no training-only stretch. These are visible current-stock and next-stretch choices, not forced recipe selections.
  - Separate analysis: skill:melvorD:Herblore complete.
  - Target 49→53, current XP 91,722. Missing/locked/unmodeled named actions: none. Herblore: Crafting Potion: one batch from current bank: 1 frontier option(s), one minimum-active plan: active 0.001 h, passive 0 h, sum of batch clocks 0.001 h, GP cost 0, GP earned 0, starting GP required 0 (check against available cash); steps 1 × Herblore: Crafting Potion; ending relevant stock 99,999,997 Leather, 99,999,999 Lemontyle Herb, 1 Crafting Potion I. Recurring one-batch self-supply, no free bank liquidation: no supply plan in the completed current-eligible frontier. Suppliers of melvorD:Lemontyle_Herb: Open: Herb Box I [chest]. Suppliers of melvorD:Leather: Shop: Leather [shop]. Herblore: Ranged Strength Potion: one batch from current bank: 1 frontier option(s), one minimum-active plan: active 0.001 h, passive 0 h, sum of batch clocks 0.001 h, GP cost 0, GP earned 0, starting GP required 0 (check against available cash); steps 1 × Herblore: Ranged Strength Potion; ending relevant stock 99,999,998 Oxilyme Herb, 99,999,998 Eyeball, 1 Ranged Strength Potion I. Recurring one-batch self-supply, no free bank liquidation: no supply plan in the completed current-eligible frontier. Suppliers of melvorD:Oxilyme_Herb: Open: Herb Box II [chest]. Suppliers of melvorF:Eyeball: none currently eligible. Forced saved-stock prefix: Herblore: Crafting Potion: 235 batches → Herblore: Crafting Potion: 860 batches; active training 0.608 h, elapsed 0.608 h; stopped at 136,617 XP: Perfect_Swing_Potion: current stock or GP cannot pay its full next batch. This is not an end-to-end or player-selected route.

- **53–62 checkpoint bank** ([state 536](./part-10.md#state-536); economy; Herblore XP set to level 53 (136,595 XP), unlocked; checkpoint bank unchanged). Herblore: Perfect Swing Potion [skill:melvorD:Herblore:melvorF:Perfect_Swing_Potion]: 53 XP/batch, 2 s, 95,400 XP/h at this state, side-skill XP/batch none; inputs/batch 1 Oxilyme Herb, 2 Coal Ore, 1 Gold Ore; first batch 1 Oxilyme Herb, 2 Coal Ore, 1 Gold Ore; 53 XP per expected melvorD:Oxilyme_Herb, 26.5 XP per expected melvorD:Coal_Ore, 53 XP per expected melvorD:Gold_Ore; outputs/batch 1 Perfect Swing Potion I, gross sale 102 GP/batch; direct 0 GP cost and 0 GP received. This is one batch, not a cross-level route.
  Herblore: Ranged Strength Potion [skill:melvorD:Herblore:melvorF:Ranged_Strength_Potion]: 45 XP/batch, 2 s, 81,000 XP/h at this state, side-skill XP/batch none; inputs/batch 2 Oxilyme Herb, 2 Eyeball; first batch 2 Oxilyme Herb, 2 Eyeball; 22.5 XP per expected melvorD:Oxilyme_Herb, 22.5 XP per expected melvorF:Eyeball; outputs/batch 1 Ranged Strength Potion I, gross sale 120 GP/batch; direct 0 GP cost and 0 GP received. This is one batch, not a cross-level route.
  - **Planner:** Timed routes phase complete; 99: no steps; stops: Restock Oxilyme Herb (melvorD:Oxilyme_Herb): 1 more needed for Herblore: Perfect Swing Potion. | 120: no steps; stops: Restock Oxilyme Herb (melvorD:Oxilyme_Herb): 1 more needed for Herblore: Perfect Swing Potion.. Focused skill analysis 99: Herblore: Perfect Swing Potion (95,400 XP/h, 0.315 h, missing 567 melvorD:Oxilyme_Herb, 1,134 melvorD:Coal_Ore, 567 melvorD:Gold_Ore, 0 GP) | 120: Herblore: Perfect Swing Potion (95,400 XP/h, 0.315 h, missing 567 melvorD:Oxilyme_Herb, 1,134 melvorD:Coal_Ore, 567 melvorD:Gold_Ore, 0 GP). These are visible current-stock and next-stretch choices, not forced recipe selections.
  - Separate analysis: skill:melvorD:Herblore complete.
  - Target 53→62, current XP 136,595. Missing/locked/unmodeled named actions: none. Herblore: Perfect Swing Potion: one batch from current bank: no supply plan in the completed current-eligible frontier. Recurring one-batch self-supply, no free bank liquidation: no supply plan in the completed current-eligible frontier. Suppliers of melvorD:Oxilyme_Herb: Open: Herb Box II [chest]. Suppliers of melvorD:Coal_Ore: Firemaking: Normal Logs [skill], Mining: Coal [skill], Mining: Coal (Gem Gloves) [skill], Mining: Coal (Mining Gloves) [skill], Open: Pile of Ores [chest], Open: Standard Chest [chest], Open: Earth Chest [chest]. Suppliers of melvorD:Gold_Ore: Mining: Gold [skill], Mining: Gold (Gem Gloves) [skill], Mining: Gold (Mining Gloves) [skill], Open: Pile of Ores [chest], Open: Standard Chest [chest], Open: Ore Box II [chest]. Herblore: Ranged Strength Potion: one batch from current bank: no supply plan in the completed current-eligible frontier. Recurring one-batch self-supply, no free bank liquidation: no supply plan in the completed current-eligible frontier. Suppliers of melvorD:Oxilyme_Herb: Open: Herb Box II [chest]. Suppliers of melvorF:Eyeball: none currently eligible. Forced saved-stock prefix: none; active training 0 h, elapsed 0 h; stopped at 136,595 XP: Perfect_Swing_Potion: current stock or GP cannot pay its full next batch. This is not an end-to-end or player-selected route.

- **immediately below 53 unlock** ([state 537](./part-10.md#state-537); economy; Herblore XP set to level 52 (123,661 XP), unlocked; checkpoint bank unchanged). Herblore: Ranged Strength Potion [skill:melvorD:Herblore:melvorF:Ranged_Strength_Potion]: 45 XP/batch, 2 s, 81,000 XP/h at this state, side-skill XP/batch none; inputs/batch 2 Oxilyme Herb, 2 Eyeball; first batch 2 Oxilyme Herb, 2 Eyeball; 22.5 XP per expected melvorD:Oxilyme_Herb, 22.5 XP per expected melvorF:Eyeball; outputs/batch 1 Ranged Strength Potion I, gross sale 120 GP/batch; direct 0 GP cost and 0 GP received. This is one batch, not a cross-level route.
  - **Planner:** Timed routes phase complete; 99: no steps; stops: Restock Oxilyme Herb (melvorD:Oxilyme_Herb): 2 more needed for Herblore: Lucky Herb Potion. | 120: no steps; stops: Restock Oxilyme Herb (melvorD:Oxilyme_Herb): 2 more needed for Herblore: Lucky Herb Potion.. Focused skill analysis 99: Herblore: Lucky Herb Potion (84,600 XP/h, 0.153 h, missing 552 melvorD:Oxilyme_Herb, 552 melvorD:Compost, 0 GP) | 120: Herblore: Lucky Herb Potion (84,600 XP/h, 0.153 h, missing 552 melvorD:Oxilyme_Herb, 552 melvorD:Compost, 0 GP). These are visible current-stock and next-stretch choices, not forced recipe selections.
  - Separate analysis: skill:melvorD:Herblore complete.
  - Target 53→62, current XP 123,661. Missing/locked/unmodeled named actions: Perfect_Swing_Potion. Herblore: Ranged Strength Potion: one batch from current bank: no supply plan in the completed current-eligible frontier. Recurring one-batch self-supply, no free bank liquidation: no supply plan in the completed current-eligible frontier. Suppliers of melvorD:Oxilyme_Herb: Open: Herb Box II [chest]. Suppliers of melvorF:Eyeball: none currently eligible. Forced saved-stock prefix: none; active training 0 h, elapsed 0 h; stopped at 123,661 XP: Crafting_Potion: current stock or GP cannot pay its full next batch. This is not an end-to-end or player-selected route.
  - **coverage:** Named recipe Perfect_Swing_Potion requires level 53; it is not current-eligible.

- **53–62 hypothetical supplied ingredients** ([state 538](./part-10.md#state-538); economy; Herblore XP set to level 53 (136,595 XP), unlocked; hypothetical large ingredient stocks for Perfect_Swing_Potion, Ranged_Strength_Potion; no free future ingredients implied). Herblore: Perfect Swing Potion [skill:melvorD:Herblore:melvorF:Perfect_Swing_Potion]: 53 XP/batch, 2 s, 95,400 XP/h at this state, side-skill XP/batch none; inputs/batch 1 Oxilyme Herb, 2 Coal Ore, 1 Gold Ore; first batch 1 Oxilyme Herb, 2 Coal Ore, 1 Gold Ore; 53 XP per expected melvorD:Oxilyme_Herb, 26.5 XP per expected melvorD:Coal_Ore, 53 XP per expected melvorD:Gold_Ore; outputs/batch 1 Perfect Swing Potion I, gross sale 102 GP/batch; direct 0 GP cost and 0 GP received. This is one batch, not a cross-level route.
  Herblore: Ranged Strength Potion [skill:melvorD:Herblore:melvorF:Ranged_Strength_Potion]: 45 XP/batch, 2 s, 81,000 XP/h at this state, side-skill XP/batch none; inputs/batch 2 Oxilyme Herb, 2 Eyeball; first batch 2 Oxilyme Herb, 2 Eyeball; 22.5 XP per expected melvorD:Oxilyme_Herb, 22.5 XP per expected melvorF:Eyeball; outputs/batch 1 Ranged Strength Potion I, gross sale 120 GP/batch; direct 0 GP cost and 0 GP received. This is one batch, not a cross-level route.
  - **Planner:** Timed routes phase complete; 99: Herblore: Perfect Swing Potion → Herblore: Perfect Swing Potion → Herblore: Perfect Swing Potion → Herblore: Perfect Swing Potion → Herblore: Perfect Swing Potion → Herblore: Perfect Swing Potion → Herblore: Perfect Swing Potion → Herblore: Perfect Swing Potion → Herblore: Perfect Swing Potion → Herblore: Perfect Swing Potion → Herblore: Perfect Swing Potion → Herblore: Perfect Swing Potion → Herblore: Perfect Swing Potion → Herblore: Perfect Swing Potion | 120: Herblore: Perfect Swing Potion → Herblore: Perfect Swing Potion → Herblore: Perfect Swing Potion → Herblore: Perfect Swing Potion → Herblore: Perfect Swing Potion → Herblore: Perfect Swing Potion → Herblore: Perfect Swing Potion → Herblore: Perfect Swing Potion → Herblore: Perfect Swing Potion → Herblore: Perfect Swing Potion → Herblore: Perfect Swing Potion → Herblore: Perfect Swing Potion → Herblore: Perfect Swing Potion → Herblore: Perfect Swing Potion → Herblore: Perfect Swing Potion. Focused skill analysis 99: no training-only stretch | 120: no training-only stretch. These are visible current-stock and next-stretch choices, not forced recipe selections.
  - Separate analysis: skill:melvorD:Herblore complete.
  - Target 53→62, current XP 136,595. Missing/locked/unmodeled named actions: none. Herblore: Perfect Swing Potion: one batch from current bank: 1 frontier option(s), one minimum-active plan: active 0.001 h, passive 0 h, sum of batch clocks 0.001 h, GP cost 0, GP earned 0, starting GP required 0 (check against available cash); steps 1 × Herblore: Perfect Swing Potion; ending relevant stock 99,999,998 Coal Ore, 99,999,999 Gold Ore, 99,999,999 Oxilyme Herb, 1 Perfect Swing Potion I. Recurring one-batch self-supply, no free bank liquidation: no supply plan in the completed current-eligible frontier. Suppliers of melvorD:Oxilyme_Herb: Open: Herb Box II [chest]. Suppliers of melvorD:Coal_Ore: Firemaking: Normal Logs [skill], Mining: Coal [skill], Mining: Coal (Gem Gloves) [skill], Mining: Coal (Mining Gloves) [skill], Open: Pile of Ores [chest], Open: Standard Chest [chest], Open: Earth Chest [chest]. Suppliers of melvorD:Gold_Ore: Mining: Gold [skill], Mining: Gold (Gem Gloves) [skill], Mining: Gold (Mining Gloves) [skill], Open: Pile of Ores [chest], Open: Standard Chest [chest], Open: Ore Box II [chest]. Herblore: Ranged Strength Potion: one batch from current bank: 1 frontier option(s), one minimum-active plan: active 0.001 h, passive 0 h, sum of batch clocks 0.001 h, GP cost 0, GP earned 0, starting GP required 0 (check against available cash); steps 1 × Herblore: Ranged Strength Potion; ending relevant stock 99,999,998 Oxilyme Herb, 99,999,998 Eyeball, 1 Ranged Strength Potion I. Recurring one-batch self-supply, no free bank liquidation: no supply plan in the completed current-eligible frontier. Suppliers of melvorD:Oxilyme_Herb: Open: Herb Box II [chest]. Suppliers of melvorF:Eyeball: none currently eligible. Forced saved-stock prefix: Herblore: Perfect Swing Potion: 567 batches → Herblore: Perfect Swing Potion: 691 batches → Herblore: Perfect Swing Potion: 1,330 batches → Herblore: Perfect Swing Potion: 1,133 batches; active training 2.067 h, elapsed 2.067 h; stopped at 333,808 XP: Performance_Enhancing_Potion: current stock or GP cannot pay its full next batch. This is not an end-to-end or player-selected route.

- **62–71 checkpoint bank** ([state 539](./part-10.md#state-539); economy; Herblore XP set to level 62 (333,805 XP), unlocked; checkpoint bank unchanged). Herblore: Melee Strength Potion [skill:melvorD:Herblore:melvorF:Melee_Strength_Potion]: 60 XP/batch, 2 s, 108,000 XP/h at this state, side-skill XP/batch none; inputs/batch 1 Poraxx Herb, 1 Eyeball, 1 Dragon Bones; first batch 1 Poraxx Herb, 1 Eyeball, 1 Dragon Bones; 60 XP per expected melvorF:Poraxx_Herb, 60 XP per expected melvorF:Eyeball, 60 XP per expected melvorD:Dragon_Bones; outputs/batch 1 Melee Strength Potion I, gross sale 130 GP/batch; direct 0 GP cost and 0 GP received. This is one batch, not a cross-level route.
  Herblore: Performance Enhancing Potion [skill:melvorD:Herblore:melvorF:Performance_Enhancing_Potion]: 61 XP/batch, 2 s, 109,800 XP/h at this state, side-skill XP/batch none; inputs/batch 2 Poraxx Herb, 1 Raw Poison Fish; first batch 2 Poraxx Herb, 1 Raw Poison Fish; 30.5 XP per expected melvorF:Poraxx_Herb, 61 XP per expected melvorD:Raw_Poison_Fish; outputs/batch 1 Performance Enhancing Potion I, gross sale 225 GP/batch; direct 0 GP cost and 0 GP received. This is one batch, not a cross-level route.
  - **Planner:** Timed routes phase complete; 99: no steps; stops: Restock Poraxx Herb (melvorF:Poraxx_Herb): 2 more needed for Herblore: Performance Enhancing Potion. | 120: no steps; stops: Restock Poraxx Herb (melvorF:Poraxx_Herb): 2 more needed for Herblore: Performance Enhancing Potion.. Focused skill analysis 99: Herblore: Performance Enhancing Potion (109,800 XP/h, 0.317 h, missing 1,142 melvorF:Poraxx_Herb, 571 melvorD:Raw_Poison_Fish, 0 GP) | 120: Herblore: Performance Enhancing Potion (109,800 XP/h, 0.317 h, missing 1,142 melvorF:Poraxx_Herb, 571 melvorD:Raw_Poison_Fish, 0 GP). These are visible current-stock and next-stretch choices, not forced recipe selections.
  - Separate analysis: skill:melvorD:Herblore complete.
  - Target 62→71, current XP 333,805. Missing/locked/unmodeled named actions: none. Herblore: Melee Strength Potion: one batch from current bank: no supply plan in the completed current-eligible frontier. Recurring one-batch self-supply, no free bank liquidation: no supply plan in the completed current-eligible frontier. Suppliers of melvorF:Poraxx_Herb: Open: Herb Box II [chest]. Suppliers of melvorF:Eyeball: none currently eligible. Suppliers of melvorD:Dragon_Bones: Open: Stack of Bones [chest]. Herblore: Performance Enhancing Potion: one batch from current bank: no supply plan in the completed current-eligible frontier. Recurring one-batch self-supply, no free bank liquidation: no supply plan in the completed current-eligible frontier. Suppliers of melvorF:Poraxx_Herb: Open: Herb Box II [chest]. Suppliers of melvorD:Raw_Poison_Fish: Fishing: Raw Poison Fish [skill]. Forced saved-stock prefix: none; active training 0 h, elapsed 0 h; stopped at 333,805 XP: Performance_Enhancing_Potion: current stock or GP cannot pay its full next batch. This is not an end-to-end or player-selected route.

- **immediately below 62 unlock** ([state 540](./part-10.md#state-540); economy; Herblore XP set to level 61 (302,289 XP), unlocked; checkpoint bank unchanged). Herblore: Melee Strength Potion [skill:melvorD:Herblore:melvorF:Melee_Strength_Potion]: 60 XP/batch, 2 s, 108,000 XP/h at this state, side-skill XP/batch none; inputs/batch 1 Poraxx Herb, 1 Eyeball, 1 Dragon Bones; first batch 1 Poraxx Herb, 1 Eyeball, 1 Dragon Bones; 60 XP per expected melvorF:Poraxx_Herb, 60 XP per expected melvorF:Eyeball, 60 XP per expected melvorD:Dragon_Bones; outputs/batch 1 Melee Strength Potion I, gross sale 130 GP/batch; direct 0 GP cost and 0 GP received. This is one batch, not a cross-level route.
  - **Planner:** Timed routes phase complete; 99: no steps; stops: Restock Poraxx Herb (melvorF:Poraxx_Herb): 1 more needed for Herblore: Melee Strength Potion. | 120: no steps; stops: Restock Poraxx Herb (melvorF:Poraxx_Herb): 1 more needed for Herblore: Melee Strength Potion.. Focused skill analysis 99: Herblore: Melee Strength Potion (108,000 XP/h, 0.292 h, missing 526 melvorF:Poraxx_Herb, 526 melvorF:Eyeball, 526 melvorD:Dragon_Bones, 0 GP) | 120: Herblore: Melee Strength Potion (108,000 XP/h, 0.292 h, missing 526 melvorF:Poraxx_Herb, 526 melvorF:Eyeball, 526 melvorD:Dragon_Bones, 0 GP). These are visible current-stock and next-stretch choices, not forced recipe selections.
  - Separate analysis: skill:melvorD:Herblore complete.
  - Target 62→71, current XP 302,289. Missing/locked/unmodeled named actions: Performance_Enhancing_Potion. Herblore: Melee Strength Potion: one batch from current bank: no supply plan in the completed current-eligible frontier. Recurring one-batch self-supply, no free bank liquidation: no supply plan in the completed current-eligible frontier. Suppliers of melvorF:Poraxx_Herb: Open: Herb Box II [chest]. Suppliers of melvorF:Eyeball: none currently eligible. Suppliers of melvorD:Dragon_Bones: Open: Stack of Bones [chest]. Forced saved-stock prefix: none; active training 0 h, elapsed 0 h; stopped at 302,289 XP: Perfect_Swing_Potion: current stock or GP cannot pay its full next batch. This is not an end-to-end or player-selected route.
  - **coverage:** Named recipe Performance_Enhancing_Potion requires level 62; it is not current-eligible.

- **62–71 hypothetical supplied ingredients** ([state 541](./part-10.md#state-541); economy; Herblore XP set to level 62 (333,805 XP), unlocked; hypothetical large ingredient stocks for Performance_Enhancing_Potion, Melee_Strength_Potion; no free future ingredients implied). Herblore: Melee Strength Potion [skill:melvorD:Herblore:melvorF:Melee_Strength_Potion]: 60 XP/batch, 2 s, 108,000 XP/h at this state, side-skill XP/batch none; inputs/batch 1 Poraxx Herb, 1 Eyeball, 1 Dragon Bones; first batch 1 Poraxx Herb, 1 Eyeball, 1 Dragon Bones; 60 XP per expected melvorF:Poraxx_Herb, 60 XP per expected melvorF:Eyeball, 60 XP per expected melvorD:Dragon_Bones; outputs/batch 1 Melee Strength Potion I, gross sale 130 GP/batch; direct 0 GP cost and 0 GP received. This is one batch, not a cross-level route.
  Herblore: Performance Enhancing Potion [skill:melvorD:Herblore:melvorF:Performance_Enhancing_Potion]: 61 XP/batch, 2 s, 109,800 XP/h at this state, side-skill XP/batch none; inputs/batch 2 Poraxx Herb, 1 Raw Poison Fish; first batch 2 Poraxx Herb, 1 Raw Poison Fish; 30.5 XP per expected melvorF:Poraxx_Herb, 61 XP per expected melvorD:Raw_Poison_Fish; outputs/batch 1 Performance Enhancing Potion I, gross sale 225 GP/batch; direct 0 GP cost and 0 GP received. This is one batch, not a cross-level route.
  - **Planner:** Timed routes phase complete; 99: Herblore: Performance Enhancing Potion → Herblore: Performance Enhancing Potion → Herblore: Performance Enhancing Potion → Herblore: Lethal Toxins Potion → Herblore: Lethal Toxins Potion → Herblore: Lethal Toxins Potion → Herblore: Lethal Toxins Potion → Herblore: Lethal Toxins Potion → Herblore: Lethal Toxins Potion → Herblore: Lethal Toxins Potion | 120: Herblore: Performance Enhancing Potion → Herblore: Performance Enhancing Potion → Herblore: Performance Enhancing Potion → Herblore: Lethal Toxins Potion → Herblore: Lethal Toxins Potion → Herblore: Lethal Toxins Potion → Herblore: Lethal Toxins Potion → Herblore: Lethal Toxins Potion → Herblore: Lethal Toxins Potion → Herblore: Lethal Toxins Potion → Herblore: Lethal Toxins Potion. Focused skill analysis 99: no training-only stretch | 120: no training-only stretch. These are visible current-stock and next-stretch choices, not forced recipe selections.
  - Separate analysis: skill:melvorD:Herblore complete.
  - Target 62→71, current XP 333,805. Missing/locked/unmodeled named actions: none. Herblore: Melee Strength Potion: one batch from current bank: 1 frontier option(s), one minimum-active plan: active 0.001 h, passive 0 h, sum of batch clocks 0.001 h, GP cost 0, GP earned 0, starting GP required 0 (check against available cash); steps 1 × Herblore: Melee Strength Potion; ending relevant stock 99,999,999 Dragon Bones, 99,999,999 Eyeball, 99,999,999 Poraxx Herb, 1 Melee Strength Potion I. Recurring one-batch self-supply, no free bank liquidation: no supply plan in the completed current-eligible frontier. Suppliers of melvorF:Poraxx_Herb: Open: Herb Box II [chest]. Suppliers of melvorF:Eyeball: none currently eligible. Suppliers of melvorD:Dragon_Bones: Open: Stack of Bones [chest]. Herblore: Performance Enhancing Potion: one batch from current bank: 1 frontier option(s), one minimum-active plan: active 0.001 h, passive 0 h, sum of batch clocks 0.001 h, GP cost 0, GP earned 0, starting GP required 0 (check against available cash); steps 1 × Herblore: Performance Enhancing Potion; ending relevant stock 99,999,999 Raw Poison Fish, 99,999,998 Poraxx Herb, 1 Performance Enhancing Potion I. Recurring one-batch self-supply, no free bank liquidation: no supply plan in the completed current-eligible frontier. Suppliers of melvorF:Poraxx_Herb: Open: Herb Box II [chest]. Suppliers of melvorD:Raw_Poison_Fish: Fishing: Raw Poison Fish [skill]. Forced saved-stock prefix: Herblore: Performance Enhancing Potion: 571 batches → Herblore: Performance Enhancing Potion: 1,325 batches → Herblore: Performance Enhancing Potion: 2,551 batches → Herblore: Performance Enhancing Potion: 3,433 batches; active training 4.378 h, elapsed 4.378 h; stopped at 814,485 XP: Herblore_Potion: current stock or GP cannot pay its full next batch. This is not an end-to-end or player-selected route.

- **71–74 checkpoint bank** ([state 542](./part-10.md#state-542); economy; Herblore XP set to level 71 (814,446 XP), unlocked; checkpoint bank unchanged). Herblore: Herblore Potion [skill:melvorD:Herblore:melvorF:Herblore_Potion]: 99 XP/batch, 2 s, 178,200 XP/h at this state, side-skill XP/batch none; inputs/batch 3 Pigtayle Herb; first batch 3 Pigtayle Herb; 33 XP per expected melvorF:Pigtayle_Herb; outputs/batch 1 Herblore Potion I, gross sale 450 GP/batch; direct 0 GP cost and 0 GP received. This is one batch, not a cross-level route.
  Herblore: Magic Damage Potion [skill:melvorD:Herblore:melvorF:Magic_Damage_Potion]: 85 XP/batch, 2 s, 153,000 XP/h at this state, side-skill XP/batch none; inputs/batch 1 Poraxx Herb, 1 Eyeball, 1 Snape Grass; first batch 1 Poraxx Herb, 1 Eyeball, 1 Snape Grass; 85 XP per expected melvorF:Poraxx_Herb, 85 XP per expected melvorF:Eyeball, 85 XP per expected melvorD:Snape_Grass; outputs/batch 1 Magic Damage Potion I, gross sale 140 GP/batch; direct 0 GP cost and 0 GP received. This is one batch, not a cross-level route.
  - **Planner:** Timed routes phase complete; 99: no steps; stops: Restock Pigtayle Herb (melvorF:Pigtayle_Herb): 3 more needed for Herblore: Herblore Potion. | 120: no steps; stops: Restock Pigtayle Herb (melvorF:Pigtayle_Herb): 3 more needed for Herblore: Herblore Potion.. Focused skill analysis 99: Herblore: Herblore Potion (178,200 XP/h, 1.002 h, missing 5,409 melvorF:Pigtayle_Herb, 0 GP) | 120: Herblore: Herblore Potion (178,200 XP/h, 1.002 h, missing 5,409 melvorF:Pigtayle_Herb, 0 GP). These are visible current-stock and next-stretch choices, not forced recipe selections.
  - Separate analysis: skill:melvorD:Herblore complete.
  - Target 71→74, current XP 814,446. Missing/locked/unmodeled named actions: none. Herblore: Herblore Potion: one batch from current bank: no supply plan in the completed current-eligible frontier. Recurring one-batch self-supply, no free bank liquidation: no supply plan in the completed current-eligible frontier. Suppliers of melvorF:Pigtayle_Herb: Open: Herb Box II [chest]. Herblore: Magic Damage Potion: one batch from current bank: no supply plan in the completed current-eligible frontier. Recurring one-batch self-supply, no free bank liquidation: no supply plan in the completed current-eligible frontier. Suppliers of melvorF:Poraxx_Herb: Open: Herb Box II [chest]. Suppliers of melvorF:Eyeball: none currently eligible. Suppliers of melvorD:Snape_Grass: Open: Crate of Food [chest]. Forced saved-stock prefix: none; active training 0 h, elapsed 0 h; stopped at 814,446 XP: Herblore_Potion: current stock or GP cannot pay its full next batch. This is not an end-to-end or player-selected route.

- **immediately below 71 unlock** ([state 543](./part-10.md#state-543); economy; Herblore XP set to level 70 (737,628 XP), unlocked; checkpoint bank unchanged). Herblore: Magic Damage Potion [skill:melvorD:Herblore:melvorF:Magic_Damage_Potion]: 85 XP/batch, 2 s, 153,000 XP/h at this state, side-skill XP/batch none; inputs/batch 1 Poraxx Herb, 1 Eyeball, 1 Snape Grass; first batch 1 Poraxx Herb, 1 Eyeball, 1 Snape Grass; 85 XP per expected melvorF:Poraxx_Herb, 85 XP per expected melvorF:Eyeball, 85 XP per expected melvorD:Snape_Grass; outputs/batch 1 Magic Damage Potion I, gross sale 140 GP/batch; direct 0 GP cost and 0 GP received. This is one batch, not a cross-level route.
  - **Planner:** Timed routes phase complete; 99: no steps; stops: Restock Poraxx Herb (melvorF:Poraxx_Herb): 2 more needed for Herblore: Lethal Toxins Potion. | 120: no steps; stops: Restock Poraxx Herb (melvorF:Poraxx_Herb): 2 more needed for Herblore: Lethal Toxins Potion.. Focused skill analysis 99: Herblore: Lethal Toxins Potion (165,600 XP/h, 0.464 h, missing 1,670 melvorF:Poraxx_Herb, 1,670 melvorD:Raw_Poison_Fish, 0 GP) | 120: Herblore: Lethal Toxins Potion (165,600 XP/h, 0.464 h, missing 1,670 melvorF:Poraxx_Herb, 1,670 melvorD:Raw_Poison_Fish, 0 GP). These are visible current-stock and next-stretch choices, not forced recipe selections.
  - Separate analysis: skill:melvorD:Herblore complete.
  - Target 71→74, current XP 737,628. Missing/locked/unmodeled named actions: Herblore_Potion. Herblore: Magic Damage Potion: one batch from current bank: no supply plan in the completed current-eligible frontier. Recurring one-batch self-supply, no free bank liquidation: no supply plan in the completed current-eligible frontier. Suppliers of melvorF:Poraxx_Herb: Open: Herb Box II [chest]. Suppliers of melvorF:Eyeball: none currently eligible. Suppliers of melvorD:Snape_Grass: Open: Crate of Food [chest]. Forced saved-stock prefix: none; active training 0 h, elapsed 0 h; stopped at 737,628 XP: Performance_Enhancing_Potion: current stock or GP cannot pay its full next batch. This is not an end-to-end or player-selected route.
  - **coverage:** Named recipe Herblore_Potion requires level 71; it is not current-eligible.

- **71–74 hypothetical supplied ingredients** ([state 544](./part-10.md#state-544); economy; Herblore XP set to level 71 (814,446 XP), unlocked; hypothetical large ingredient stocks for Herblore_Potion, Magic_Damage_Potion; no free future ingredients implied). Herblore: Herblore Potion [skill:melvorD:Herblore:melvorF:Herblore_Potion]: 99 XP/batch, 2 s, 178,200 XP/h at this state, side-skill XP/batch none; inputs/batch 3 Pigtayle Herb; first batch 3 Pigtayle Herb; 33 XP per expected melvorF:Pigtayle_Herb; outputs/batch 1 Herblore Potion I, gross sale 450 GP/batch; direct 0 GP cost and 0 GP received. This is one batch, not a cross-level route.
  Herblore: Magic Damage Potion [skill:melvorD:Herblore:melvorF:Magic_Damage_Potion]: 85 XP/batch, 2 s, 153,000 XP/h at this state, side-skill XP/batch none; inputs/batch 1 Poraxx Herb, 1 Eyeball, 1 Snape Grass; first batch 1 Poraxx Herb, 1 Eyeball, 1 Snape Grass; 85 XP per expected melvorF:Poraxx_Herb, 85 XP per expected melvorF:Eyeball, 85 XP per expected melvorD:Snape_Grass; outputs/batch 1 Magic Damage Potion I, gross sale 140 GP/batch; direct 0 GP cost and 0 GP received. This is one batch, not a cross-level route.
  - **Planner:** Timed routes phase complete; 99: Herblore: Herblore Potion → Herblore: Herblore Potion → Herblore: Herblore Potion → Herblore: Herblore Potion → Herblore: Herblore Potion → Herblore: Herblore Potion | 120: Herblore: Herblore Potion → Herblore: Herblore Potion → Herblore: Herblore Potion → Herblore: Herblore Potion → Herblore: Herblore Potion → Herblore: Herblore Potion → Herblore: Herblore Potion. Focused skill analysis 99: no training-only stretch | 120: no training-only stretch. These are visible current-stock and next-stretch choices, not forced recipe selections.
  - Separate analysis: skill:melvorD:Herblore complete.
  - Target 71→74, current XP 814,446. Missing/locked/unmodeled named actions: none. Herblore: Herblore Potion: one batch from current bank: 1 frontier option(s), one minimum-active plan: active 0.001 h, passive 0 h, sum of batch clocks 0.001 h, GP cost 0, GP earned 0, starting GP required 0 (check against available cash); steps 1 × Herblore: Herblore Potion; ending relevant stock 99,999,997 Pigtayle Herb, 1 Herblore Potion I. Recurring one-batch self-supply, no free bank liquidation: no supply plan in the completed current-eligible frontier. Suppliers of melvorF:Pigtayle_Herb: Open: Herb Box II [chest]. Herblore: Magic Damage Potion: one batch from current bank: 1 frontier option(s), one minimum-active plan: active 0.001 h, passive 0 h, sum of batch clocks 0.001 h, GP cost 0, GP earned 0, starting GP required 0 (check against available cash); steps 1 × Herblore: Magic Damage Potion; ending relevant stock 99,999,999 Snape Grass, 99,999,999 Eyeball, 99,999,999 Poraxx Herb, 1 Magic Damage Potion I. Recurring one-batch self-supply, no free bank liquidation: no supply plan in the completed current-eligible frontier. Suppliers of melvorF:Poraxx_Herb: Open: Herb Box II [chest]. Suppliers of melvorF:Eyeball: none currently eligible. Suppliers of melvorD:Snape_Grass: Open: Crate of Food [chest]. Forced saved-stock prefix: Herblore: Herblore Potion: 1,803 batches → Herblore: Herblore Potion: 1,044 batches; active training 1.582 h, elapsed 1.582 h; stopped at 1,096,299 XP: Farming_Potion: current stock or GP cannot pay its full next batch. This is not an end-to-end or player-selected route.

- **74–99 checkpoint bank** ([state 545](./part-10.md#state-545); economy; Herblore XP set to level 74 (1,096,279 XP), unlocked; checkpoint bank unchanged). Herblore: Generous Harvest Potion [skill:melvorD:Herblore:melvorF:Farming_Potion]: 112 XP/batch, 2 s, 201,600 XP/h at this state, side-skill XP/batch none; inputs/batch 1 Pigtayle Herb, 2 Snape Grass, 2 Carrot; first batch 1 Pigtayle Herb, 2 Snape Grass, 2 Carrot; 112 XP per expected melvorF:Pigtayle_Herb, 56 XP per expected melvorD:Snape_Grass, 56 XP per expected melvorD:Carrot; outputs/batch 1 Generous Harvest Potion I, gross sale 312 GP/batch; direct 0 GP cost and 0 GP received. This is one batch, not a cross-level route.
  Herblore: Magic Damage Potion [skill:melvorD:Herblore:melvorF:Magic_Damage_Potion]: 85 XP/batch, 2 s, 153,000 XP/h at this state, side-skill XP/batch none; inputs/batch 1 Poraxx Herb, 1 Eyeball, 1 Snape Grass; first batch 1 Poraxx Herb, 1 Eyeball, 1 Snape Grass; 85 XP per expected melvorF:Poraxx_Herb, 85 XP per expected melvorF:Eyeball, 85 XP per expected melvorD:Snape_Grass; outputs/batch 1 Magic Damage Potion I, gross sale 140 GP/batch; direct 0 GP cost and 0 GP received. This is one batch, not a cross-level route.
  - **Planner:** Timed routes phase complete; 99: no steps; stops: Restock Pigtayle Herb (melvorF:Pigtayle_Herb): 1 more needed for Herblore: Generous Harvest Potion. | 120: no steps; stops: Restock Pigtayle Herb (melvorF:Pigtayle_Herb): 1 more needed for Herblore: Generous Harvest Potion.. Focused skill analysis 99: Herblore: Generous Harvest Potion (201,600 XP/h, 0.567 h, missing 1,020 melvorF:Pigtayle_Herb, 2,040 melvorD:Snape_Grass, 2,040 melvorD:Carrot, 0 GP) | 120: Herblore: Generous Harvest Potion (201,600 XP/h, 0.567 h, missing 1,020 melvorF:Pigtayle_Herb, 2,040 melvorD:Snape_Grass, 2,040 melvorD:Carrot, 0 GP). These are visible current-stock and next-stretch choices, not forced recipe selections.
  - Separate analysis: skill:melvorD:Herblore complete.
  - Target 74→99, current XP 1,096,279. Missing/locked/unmodeled named actions: none. Herblore: Generous Harvest Potion: one batch from current bank: no supply plan in the completed current-eligible frontier. Recurring one-batch self-supply, no free bank liquidation: no supply plan in the completed current-eligible frontier. Suppliers of melvorF:Pigtayle_Herb: Open: Herb Box II [chest]. Suppliers of melvorD:Snape_Grass: Open: Crate of Food [chest]. Suppliers of melvorD:Carrot: Open: Crate of Food [chest]. Herblore: Magic Damage Potion: one batch from current bank: no supply plan in the completed current-eligible frontier. Recurring one-batch self-supply, no free bank liquidation: no supply plan in the completed current-eligible frontier. Suppliers of melvorF:Poraxx_Herb: Open: Herb Box II [chest]. Suppliers of melvorF:Eyeball: none currently eligible. Suppliers of melvorD:Snape_Grass: Open: Crate of Food [chest]. Guide planning figure for Farming_Potion: 106,591 (guide quantity, not assumed to be the model batch count). Forced saved-stock prefix: none; active training 0 h, elapsed 0 h; stopped at 1,096,279 XP: Farming_Potion: current stock or GP cannot pay its full next batch. This is not an end-to-end or player-selected route.

- **immediately below 74 unlock** ([state 546](./part-10.md#state-546); economy; Herblore XP set to level 73 (992,896 XP), unlocked; checkpoint bank unchanged). Herblore: Magic Damage Potion [skill:melvorD:Herblore:melvorF:Magic_Damage_Potion]: 85 XP/batch, 2 s, 153,000 XP/h at this state, side-skill XP/batch none; inputs/batch 1 Poraxx Herb, 1 Eyeball, 1 Snape Grass; first batch 1 Poraxx Herb, 1 Eyeball, 1 Snape Grass; 85 XP per expected melvorF:Poraxx_Herb, 85 XP per expected melvorF:Eyeball, 85 XP per expected melvorD:Snape_Grass; outputs/batch 1 Magic Damage Potion I, gross sale 140 GP/batch; direct 0 GP cost and 0 GP received. This is one batch, not a cross-level route.
  - **Planner:** Timed routes phase complete; 99: no steps; stops: Restock Pigtayle Herb (melvorF:Pigtayle_Herb): 3 more needed for Herblore: Herblore Potion. | 120: no steps; stops: Restock Pigtayle Herb (melvorF:Pigtayle_Herb): 3 more needed for Herblore: Herblore Potion.. Focused skill analysis 99: Herblore: Herblore Potion (178,200 XP/h, 0.581 h, missing 3,135 melvorF:Pigtayle_Herb, 0 GP) | 120: Herblore: Herblore Potion (178,200 XP/h, 0.581 h, missing 3,135 melvorF:Pigtayle_Herb, 0 GP). These are visible current-stock and next-stretch choices, not forced recipe selections.
  - Separate analysis: skill:melvorD:Herblore complete.
  - Target 74→99, current XP 992,896. Missing/locked/unmodeled named actions: Farming_Potion. Herblore: Magic Damage Potion: one batch from current bank: no supply plan in the completed current-eligible frontier. Recurring one-batch self-supply, no free bank liquidation: no supply plan in the completed current-eligible frontier. Suppliers of melvorF:Poraxx_Herb: Open: Herb Box II [chest]. Suppliers of melvorF:Eyeball: none currently eligible. Suppliers of melvorD:Snape_Grass: Open: Crate of Food [chest]. Guide planning figure for Farming_Potion: 106,591 (guide quantity, not assumed to be the model batch count). Forced saved-stock prefix: none; active training 0 h, elapsed 0 h; stopped at 992,896 XP: Herblore_Potion: current stock or GP cannot pay its full next batch. This is not an end-to-end or player-selected route.
  - **coverage:** Named recipe Farming_Potion requires level 74; it is not current-eligible.

- **74–99 hypothetical supplied ingredients** ([state 547](./part-10.md#state-547); economy; Herblore XP set to level 74 (1,096,279 XP), unlocked; hypothetical large ingredient stocks for Farming_Potion, Magic_Damage_Potion; no free future ingredients implied). Herblore: Generous Harvest Potion [skill:melvorD:Herblore:melvorF:Farming_Potion]: 112 XP/batch, 2 s, 201,600 XP/h at this state, side-skill XP/batch none; inputs/batch 1 Pigtayle Herb, 2 Snape Grass, 2 Carrot; first batch 1 Pigtayle Herb, 2 Snape Grass, 2 Carrot; 112 XP per expected melvorF:Pigtayle_Herb, 56 XP per expected melvorD:Snape_Grass, 56 XP per expected melvorD:Carrot; outputs/batch 1 Generous Harvest Potion I, gross sale 312 GP/batch; direct 0 GP cost and 0 GP received. This is one batch, not a cross-level route.
  Herblore: Magic Damage Potion [skill:melvorD:Herblore:melvorF:Magic_Damage_Potion]: 85 XP/batch, 2 s, 153,000 XP/h at this state, side-skill XP/batch none; inputs/batch 1 Poraxx Herb, 1 Eyeball, 1 Snape Grass; first batch 1 Poraxx Herb, 1 Eyeball, 1 Snape Grass; 85 XP per expected melvorF:Poraxx_Herb, 85 XP per expected melvorF:Eyeball, 85 XP per expected melvorD:Snape_Grass; outputs/batch 1 Magic Damage Potion I, gross sale 140 GP/batch; direct 0 GP cost and 0 GP received. This is one batch, not a cross-level route.
  - **Planner:** Timed routes phase complete; 99: Herblore: Generous Harvest Potion → Herblore: Generous Harvest Potion → Herblore: Generous Harvest Potion → Herblore: Generous Harvest Potion | 120: Herblore: Generous Harvest Potion → Herblore: Generous Harvest Potion → Herblore: Generous Harvest Potion → Herblore: Generous Harvest Potion → Herblore: Generous Harvest Potion. Focused skill analysis 99: no training-only stretch | 120: no training-only stretch. These are visible current-stock and next-stretch choices, not forced recipe selections.
  - Separate analysis: skill:melvorD:Herblore complete.
  - Target 74→99, current XP 1,096,279. Missing/locked/unmodeled named actions: none. Herblore: Generous Harvest Potion: one batch from current bank: 1 frontier option(s), one minimum-active plan: active 0.001 h, passive 0 h, sum of batch clocks 0.001 h, GP cost 0, GP earned 0, starting GP required 0 (check against available cash); steps 1 × Herblore: Generous Harvest Potion; ending relevant stock 99,999,998 Snape Grass, 99,999,998 Carrot, 99,999,999 Pigtayle Herb, 1 Generous Harvest Potion I. Recurring one-batch self-supply, no free bank liquidation: no supply plan in the completed current-eligible frontier. Suppliers of melvorF:Pigtayle_Herb: Open: Herb Box II [chest]. Suppliers of melvorD:Snape_Grass: Open: Crate of Food [chest]. Suppliers of melvorD:Carrot: Open: Crate of Food [chest]. Herblore: Magic Damage Potion: one batch from current bank: 1 frontier option(s), one minimum-active plan: active 0.001 h, passive 0 h, sum of batch clocks 0.001 h, GP cost 0, GP earned 0, starting GP required 0 (check against available cash); steps 1 × Herblore: Magic Damage Potion; ending relevant stock 99,999,999 Snape Grass, 99,999,999 Eyeball, 99,999,999 Poraxx Herb, 1 Magic Damage Potion I. Recurring one-batch self-supply, no free bank liquidation: no supply plan in the completed current-eligible frontier. Suppliers of melvorF:Poraxx_Herb: Open: Herb Box II [chest]. Suppliers of melvorF:Eyeball: none currently eligible. Suppliers of melvorD:Snape_Grass: Open: Crate of Food [chest]. Guide planning figure for Farming_Potion: 106,591 (guide quantity, not assumed to be the model batch count). Forced saved-stock sequence reached level 99: Herblore: Generous Harvest Potion: 1,020 batches → Herblore: Generous Harvest Potion: 18,287 batches → Herblore: Generous Harvest Potion: 18,640 batches → Herblore: Generous Harvest Potion: 68,644 batches; actual active training 59.217 h, elapsed 59.217 h. No additional supplies were injected or purchased during the sequence.

<a id="herblore-training--potion-tiers"></a>

#### herblore-training:potion-tiers

**Potion Mastery for planned use.** Train a useful potion instead of always switching for XP. Compare product tiers at mastery 19/20, 49/50 and 89/90 and the cost of not switching.

**Inputs:** Fixed pinned guide revision; synthetic economy checkpoint with declared skill XP and optional explicit stock or gear. Current game modifier state and all other prerequisites retained. Base Game catalog, expected batches and discrete first-batch requirements; no personal save or live game.

**Output:** Timed current-stock skill advice, focused next-stretch advice, eligible named actions, batch XP/inputs/yield and current-stock versus recurring supply frontier.. **Code:** current-skill-methods.ts: ordinaryActionBatch/currentSkillMethods; current-methods.ts: forSkill/producing/solve; skillcape-routes.ts: skill analysis; ui/views.ts: buildCapeTarget; save/game-adapter.ts and modifiers.ts.

**Not modeled:** No named potion or demand: use Bird Nest as a conditional starting recipe, not as a universally useful choice.

- **Bird Nest mastery 19** ([state 548](./part-10.md#state-548); economy; Herblore XP set to level 40 (37,225 XP), unlocked; checkpoint bank unchanged; Bird Nest Potion action mastery 19). Herblore: Bird Nest Potion [skill:melvorD:Herblore:melvorF:Bird_Nest_Potion]: 5 XP/batch, 2 s, 9,000 XP/h at this state, side-skill XP/batch none; inputs/batch 0.964 Garum Herb, 1.928 Potato Seeds; first batch 1 Garum Herb, 2 Potato Seeds; 5.187 XP per expected melvorD:Garum_Herb, 2.593 XP per expected melvorD:Potato_Seed; outputs/batch 1 Bird Nest Potion I, gross sale 1 GP/batch; direct 0 GP cost and 0 GP received. This is one batch, not a cross-level route.
  Herblore: Fishermans Potion [skill:melvorD:Herblore:melvorF:Fishermans_Potion]: 36 XP/batch, 2 s, 64,800 XP/h at this state, side-skill XP/batch none; inputs/batch 2 Lemontyle Herb, 2 Raw Crab; first batch 2 Lemontyle Herb, 2 Raw Crab; 18 XP per expected melvorD:Lemontyle_Herb, 18 XP per expected melvorD:Raw_Crab; outputs/batch 1 Fishermans Potion I, gross sale 60 GP/batch; direct 0 GP cost and 0 GP received. This is one batch, not a cross-level route.
  Herblore: Seeing Gold Potion [skill:melvorD:Herblore:melvorF:Seeing_Gold_Potion]: 33 XP/batch, 2 s, 59,400 XP/h at this state, side-skill XP/batch none; inputs/batch 1 Mantalyme Herb, 1 Silver Bar; first batch 1 Mantalyme Herb, 1 Silver Bar; 33 XP per expected melvorD:Mantalyme_Herb, 33 XP per expected melvorD:Silver_Bar; outputs/batch 1 Seeing Gold Potion I, gross sale 40 GP/batch; direct 0 GP cost and 0 GP received. This is one batch, not a cross-level route.
  - **Planner:** Timed routes phase complete; 99: no steps; stops: Restock Lemontyle Herb (melvorD:Lemontyle_Herb): 1 more needed for Herblore: Famished Potion. | 120: no steps; stops: Restock Lemontyle Herb (melvorD:Lemontyle_Herb): 1 more needed for Herblore: Famished Potion.. Focused skill analysis 99: Herblore: Famished Potion (68,400 XP/h, 0.122 h, missing 219 melvorD:Lemontyle_Herb, 219 melvorF:Wildflower, 0 GP) | 120: Herblore: Famished Potion (68,400 XP/h, 0.122 h, missing 219 melvorD:Lemontyle_Herb, 219 melvorF:Wildflower, 0 GP). These are visible current-stock and next-stretch choices, not forced recipe selections.
  - Separate analysis: skill:melvorD:Herblore complete.
  - Target 40→42, current XP 37,225. Missing/locked/unmodeled named actions: none. Herblore: Bird Nest Potion: one batch from current bank: no supply plan in the completed current-eligible frontier. Recurring one-batch self-supply, no free bank liquidation: no supply plan in the completed current-eligible frontier. Suppliers of melvorD:Garum_Herb: Open: Herb Box I [chest]. Suppliers of melvorD:Potato_Seed: Open: Standard Chest [chest], Open: Bird Nest [chest]. Herblore: Fishermans Potion: one batch from current bank: no supply plan in the completed current-eligible frontier. Recurring one-batch self-supply, no free bank liquidation: no supply plan in the completed current-eligible frontier. Suppliers of melvorD:Lemontyle_Herb: Open: Herb Box I [chest]. Suppliers of melvorD:Raw_Crab: Fishing: Raw Crab [skill]. Herblore: Seeing Gold Potion: one batch from current bank: no supply plan in the completed current-eligible frontier. Recurring one-batch self-supply, no free bank liquidation: no supply plan in the completed current-eligible frontier. Suppliers of melvorD:Mantalyme_Herb: Open: Herb Box I [chest]. Suppliers of melvorD:Silver_Bar: Smithing: Silver Bar [skill], Open: Bar Box I [chest], Open: Pirate Booty [chest], Open: Elite Chest [chest], Open: Fire Chest [chest].
  - **coverage:** No named potion or demand: use Bird Nest as a conditional starting recipe, not as a universally useful choice.

- **Bird Nest mastery 20** ([state 549](./part-10.md#state-549); economy; Herblore XP set to level 40 (37,225 XP), unlocked; checkpoint bank unchanged; Bird Nest Potion action mastery 20). Herblore: Bird Nest Potion [skill:melvorD:Herblore:melvorF:Bird_Nest_Potion]: 5 XP/batch, 2 s, 9,000 XP/h at this state, side-skill XP/batch none; inputs/batch 0.962 Garum Herb, 1.924 Potato Seeds; first batch 1 Garum Herb, 2 Potato Seeds; 5.198 XP per expected melvorD:Garum_Herb, 2.599 XP per expected melvorD:Potato_Seed; outputs/batch 1 Bird Nest Potion II, gross sale 2 GP/batch; direct 0 GP cost and 0 GP received. This is one batch, not a cross-level route.
  Herblore: Fishermans Potion [skill:melvorD:Herblore:melvorF:Fishermans_Potion]: 36 XP/batch, 2 s, 64,800 XP/h at this state, side-skill XP/batch none; inputs/batch 2 Lemontyle Herb, 2 Raw Crab; first batch 2 Lemontyle Herb, 2 Raw Crab; 18 XP per expected melvorD:Lemontyle_Herb, 18 XP per expected melvorD:Raw_Crab; outputs/batch 1 Fishermans Potion I, gross sale 60 GP/batch; direct 0 GP cost and 0 GP received. This is one batch, not a cross-level route.
  Herblore: Seeing Gold Potion [skill:melvorD:Herblore:melvorF:Seeing_Gold_Potion]: 33 XP/batch, 2 s, 59,400 XP/h at this state, side-skill XP/batch none; inputs/batch 1 Mantalyme Herb, 1 Silver Bar; first batch 1 Mantalyme Herb, 1 Silver Bar; 33 XP per expected melvorD:Mantalyme_Herb, 33 XP per expected melvorD:Silver_Bar; outputs/batch 1 Seeing Gold Potion I, gross sale 40 GP/batch; direct 0 GP cost and 0 GP received. This is one batch, not a cross-level route.
  - **Planner:** Timed routes phase complete; 99: no steps; stops: Restock Lemontyle Herb (melvorD:Lemontyle_Herb): 1 more needed for Herblore: Famished Potion. | 120: no steps; stops: Restock Lemontyle Herb (melvorD:Lemontyle_Herb): 1 more needed for Herblore: Famished Potion.. Focused skill analysis 99: Herblore: Famished Potion (68,400 XP/h, 0.122 h, missing 219 melvorD:Lemontyle_Herb, 219 melvorF:Wildflower, 0 GP) | 120: Herblore: Famished Potion (68,400 XP/h, 0.122 h, missing 219 melvorD:Lemontyle_Herb, 219 melvorF:Wildflower, 0 GP). These are visible current-stock and next-stretch choices, not forced recipe selections.
  - Separate analysis: skill:melvorD:Herblore complete.
  - Target 40→42, current XP 37,225. Missing/locked/unmodeled named actions: none. Herblore: Bird Nest Potion: one batch from current bank: no supply plan in the completed current-eligible frontier. Recurring one-batch self-supply, no free bank liquidation: no supply plan in the completed current-eligible frontier. Suppliers of melvorD:Garum_Herb: Open: Herb Box I [chest]. Suppliers of melvorD:Potato_Seed: Open: Standard Chest [chest], Open: Bird Nest [chest]. Herblore: Fishermans Potion: one batch from current bank: no supply plan in the completed current-eligible frontier. Recurring one-batch self-supply, no free bank liquidation: no supply plan in the completed current-eligible frontier. Suppliers of melvorD:Lemontyle_Herb: Open: Herb Box I [chest]. Suppliers of melvorD:Raw_Crab: Fishing: Raw Crab [skill]. Herblore: Seeing Gold Potion: one batch from current bank: no supply plan in the completed current-eligible frontier. Recurring one-batch self-supply, no free bank liquidation: no supply plan in the completed current-eligible frontier. Suppliers of melvorD:Mantalyme_Herb: Open: Herb Box I [chest]. Suppliers of melvorD:Silver_Bar: Smithing: Silver Bar [skill], Open: Bar Box I [chest], Open: Pirate Booty [chest], Open: Elite Chest [chest], Open: Fire Chest [chest].
  - **coverage:** No named potion or demand: use Bird Nest as a conditional starting recipe, not as a universally useful choice.

- **Bird Nest mastery 49** ([state 550](./part-10.md#state-550); economy; Herblore XP set to level 40 (37,225 XP), unlocked; checkpoint bank unchanged; Bird Nest Potion action mastery 49). Herblore: Bird Nest Potion [skill:melvorD:Herblore:melvorF:Bird_Nest_Potion]: 5 XP/batch, 2 s, 9,000 XP/h at this state, side-skill XP/batch none; inputs/batch 0.904 Garum Herb, 1.808 Potato Seeds; first batch 1 Garum Herb, 2 Potato Seeds; 5.531 XP per expected melvorD:Garum_Herb, 2.765 XP per expected melvorD:Potato_Seed; outputs/batch 1 Bird Nest Potion II, gross sale 2 GP/batch; direct 0 GP cost and 0 GP received. This is one batch, not a cross-level route.
  Herblore: Fishermans Potion [skill:melvorD:Herblore:melvorF:Fishermans_Potion]: 36 XP/batch, 2 s, 64,800 XP/h at this state, side-skill XP/batch none; inputs/batch 2 Lemontyle Herb, 2 Raw Crab; first batch 2 Lemontyle Herb, 2 Raw Crab; 18 XP per expected melvorD:Lemontyle_Herb, 18 XP per expected melvorD:Raw_Crab; outputs/batch 1 Fishermans Potion I, gross sale 60 GP/batch; direct 0 GP cost and 0 GP received. This is one batch, not a cross-level route.
  Herblore: Seeing Gold Potion [skill:melvorD:Herblore:melvorF:Seeing_Gold_Potion]: 33 XP/batch, 2 s, 59,400 XP/h at this state, side-skill XP/batch none; inputs/batch 1 Mantalyme Herb, 1 Silver Bar; first batch 1 Mantalyme Herb, 1 Silver Bar; 33 XP per expected melvorD:Mantalyme_Herb, 33 XP per expected melvorD:Silver_Bar; outputs/batch 1 Seeing Gold Potion I, gross sale 40 GP/batch; direct 0 GP cost and 0 GP received. This is one batch, not a cross-level route.
  - **Planner:** Timed routes phase complete; 99: no steps; stops: Restock Lemontyle Herb (melvorD:Lemontyle_Herb): 1 more needed for Herblore: Famished Potion. | 120: no steps; stops: Restock Lemontyle Herb (melvorD:Lemontyle_Herb): 1 more needed for Herblore: Famished Potion.. Focused skill analysis 99: Herblore: Famished Potion (68,400 XP/h, 0.122 h, missing 219 melvorD:Lemontyle_Herb, 219 melvorF:Wildflower, 0 GP) | 120: Herblore: Famished Potion (68,400 XP/h, 0.122 h, missing 219 melvorD:Lemontyle_Herb, 219 melvorF:Wildflower, 0 GP). These are visible current-stock and next-stretch choices, not forced recipe selections.
  - Separate analysis: skill:melvorD:Herblore complete.
  - Target 40→42, current XP 37,225. Missing/locked/unmodeled named actions: none. Herblore: Bird Nest Potion: one batch from current bank: no supply plan in the completed current-eligible frontier. Recurring one-batch self-supply, no free bank liquidation: no supply plan in the completed current-eligible frontier. Suppliers of melvorD:Garum_Herb: Open: Herb Box I [chest]. Suppliers of melvorD:Potato_Seed: Open: Standard Chest [chest], Open: Bird Nest [chest]. Herblore: Fishermans Potion: one batch from current bank: no supply plan in the completed current-eligible frontier. Recurring one-batch self-supply, no free bank liquidation: no supply plan in the completed current-eligible frontier. Suppliers of melvorD:Lemontyle_Herb: Open: Herb Box I [chest]. Suppliers of melvorD:Raw_Crab: Fishing: Raw Crab [skill]. Herblore: Seeing Gold Potion: one batch from current bank: no supply plan in the completed current-eligible frontier. Recurring one-batch self-supply, no free bank liquidation: no supply plan in the completed current-eligible frontier. Suppliers of melvorD:Mantalyme_Herb: Open: Herb Box I [chest]. Suppliers of melvorD:Silver_Bar: Smithing: Silver Bar [skill], Open: Bar Box I [chest], Open: Pirate Booty [chest], Open: Elite Chest [chest], Open: Fire Chest [chest].
  - **coverage:** No named potion or demand: use Bird Nest as a conditional starting recipe, not as a universally useful choice.

- **Bird Nest mastery 50** ([state 551](./part-10.md#state-551); economy; Herblore XP set to level 40 (37,225 XP), unlocked; checkpoint bank unchanged; Bird Nest Potion action mastery 50). Herblore: Bird Nest Potion [skill:melvorD:Herblore:melvorF:Bird_Nest_Potion]: 5 XP/batch, 2 s, 9,000 XP/h at this state, side-skill XP/batch none; inputs/batch 0.902 Garum Herb, 1.804 Potato Seeds; first batch 1 Garum Herb, 2 Potato Seeds; 5.543 XP per expected melvorD:Garum_Herb, 2.772 XP per expected melvorD:Potato_Seed; outputs/batch 1 Bird Nest Potion III, gross sale 3 GP/batch; direct 0 GP cost and 0 GP received. This is one batch, not a cross-level route.
  Herblore: Fishermans Potion [skill:melvorD:Herblore:melvorF:Fishermans_Potion]: 36 XP/batch, 2 s, 64,800 XP/h at this state, side-skill XP/batch none; inputs/batch 2 Lemontyle Herb, 2 Raw Crab; first batch 2 Lemontyle Herb, 2 Raw Crab; 18 XP per expected melvorD:Lemontyle_Herb, 18 XP per expected melvorD:Raw_Crab; outputs/batch 1 Fishermans Potion I, gross sale 60 GP/batch; direct 0 GP cost and 0 GP received. This is one batch, not a cross-level route.
  Herblore: Seeing Gold Potion [skill:melvorD:Herblore:melvorF:Seeing_Gold_Potion]: 33 XP/batch, 2 s, 59,400 XP/h at this state, side-skill XP/batch none; inputs/batch 1 Mantalyme Herb, 1 Silver Bar; first batch 1 Mantalyme Herb, 1 Silver Bar; 33 XP per expected melvorD:Mantalyme_Herb, 33 XP per expected melvorD:Silver_Bar; outputs/batch 1 Seeing Gold Potion I, gross sale 40 GP/batch; direct 0 GP cost and 0 GP received. This is one batch, not a cross-level route.
  - **Planner:** Timed routes phase complete; 99: no steps; stops: Restock Lemontyle Herb (melvorD:Lemontyle_Herb): 1 more needed for Herblore: Famished Potion. | 120: no steps; stops: Restock Lemontyle Herb (melvorD:Lemontyle_Herb): 1 more needed for Herblore: Famished Potion.. Focused skill analysis 99: Herblore: Famished Potion (68,400 XP/h, 0.122 h, missing 219 melvorD:Lemontyle_Herb, 219 melvorF:Wildflower, 0 GP) | 120: Herblore: Famished Potion (68,400 XP/h, 0.122 h, missing 219 melvorD:Lemontyle_Herb, 219 melvorF:Wildflower, 0 GP). These are visible current-stock and next-stretch choices, not forced recipe selections.
  - Separate analysis: skill:melvorD:Herblore complete.
  - Target 40→42, current XP 37,225. Missing/locked/unmodeled named actions: none. Herblore: Bird Nest Potion: one batch from current bank: no supply plan in the completed current-eligible frontier. Recurring one-batch self-supply, no free bank liquidation: no supply plan in the completed current-eligible frontier. Suppliers of melvorD:Garum_Herb: Open: Herb Box I [chest]. Suppliers of melvorD:Potato_Seed: Open: Standard Chest [chest], Open: Bird Nest [chest]. Herblore: Fishermans Potion: one batch from current bank: no supply plan in the completed current-eligible frontier. Recurring one-batch self-supply, no free bank liquidation: no supply plan in the completed current-eligible frontier. Suppliers of melvorD:Lemontyle_Herb: Open: Herb Box I [chest]. Suppliers of melvorD:Raw_Crab: Fishing: Raw Crab [skill]. Herblore: Seeing Gold Potion: one batch from current bank: no supply plan in the completed current-eligible frontier. Recurring one-batch self-supply, no free bank liquidation: no supply plan in the completed current-eligible frontier. Suppliers of melvorD:Mantalyme_Herb: Open: Herb Box I [chest]. Suppliers of melvorD:Silver_Bar: Smithing: Silver Bar [skill], Open: Bar Box I [chest], Open: Pirate Booty [chest], Open: Elite Chest [chest], Open: Fire Chest [chest].
  - **coverage:** No named potion or demand: use Bird Nest as a conditional starting recipe, not as a universally useful choice.

- **Bird Nest mastery 89** ([state 552](./part-10.md#state-552); economy; Herblore XP set to level 40 (37,225 XP), unlocked; checkpoint bank unchanged; Bird Nest Potion action mastery 89). Herblore: Bird Nest Potion [skill:melvorD:Herblore:melvorF:Bird_Nest_Potion]: 5 XP/batch, 2 s, 9,000 XP/h at this state, side-skill XP/batch none; inputs/batch 0.824 Garum Herb, 1.648 Potato Seeds; first batch 1 Garum Herb, 2 Potato Seeds; 6.068 XP per expected melvorD:Garum_Herb, 3.034 XP per expected melvorD:Potato_Seed; outputs/batch 1 Bird Nest Potion III, gross sale 3 GP/batch; direct 0 GP cost and 0 GP received. This is one batch, not a cross-level route.
  Herblore: Fishermans Potion [skill:melvorD:Herblore:melvorF:Fishermans_Potion]: 36 XP/batch, 2 s, 64,800 XP/h at this state, side-skill XP/batch none; inputs/batch 2 Lemontyle Herb, 2 Raw Crab; first batch 2 Lemontyle Herb, 2 Raw Crab; 18 XP per expected melvorD:Lemontyle_Herb, 18 XP per expected melvorD:Raw_Crab; outputs/batch 1 Fishermans Potion I, gross sale 60 GP/batch; direct 0 GP cost and 0 GP received. This is one batch, not a cross-level route.
  Herblore: Seeing Gold Potion [skill:melvorD:Herblore:melvorF:Seeing_Gold_Potion]: 33 XP/batch, 2 s, 59,400 XP/h at this state, side-skill XP/batch none; inputs/batch 1 Mantalyme Herb, 1 Silver Bar; first batch 1 Mantalyme Herb, 1 Silver Bar; 33 XP per expected melvorD:Mantalyme_Herb, 33 XP per expected melvorD:Silver_Bar; outputs/batch 1 Seeing Gold Potion I, gross sale 40 GP/batch; direct 0 GP cost and 0 GP received. This is one batch, not a cross-level route.
  - **Planner:** Timed routes phase complete; 99: no steps; stops: Restock Lemontyle Herb (melvorD:Lemontyle_Herb): 1 more needed for Herblore: Famished Potion. | 120: no steps; stops: Restock Lemontyle Herb (melvorD:Lemontyle_Herb): 1 more needed for Herblore: Famished Potion.. Focused skill analysis 99: Herblore: Famished Potion (68,400 XP/h, 0.122 h, missing 219 melvorD:Lemontyle_Herb, 219 melvorF:Wildflower, 0 GP) | 120: Herblore: Famished Potion (68,400 XP/h, 0.122 h, missing 219 melvorD:Lemontyle_Herb, 219 melvorF:Wildflower, 0 GP). These are visible current-stock and next-stretch choices, not forced recipe selections.
  - Separate analysis: skill:melvorD:Herblore complete.
  - Target 40→42, current XP 37,225. Missing/locked/unmodeled named actions: none. Herblore: Bird Nest Potion: one batch from current bank: no supply plan in the completed current-eligible frontier. Recurring one-batch self-supply, no free bank liquidation: no supply plan in the completed current-eligible frontier. Suppliers of melvorD:Garum_Herb: Open: Herb Box I [chest]. Suppliers of melvorD:Potato_Seed: Open: Standard Chest [chest], Open: Bird Nest [chest]. Herblore: Fishermans Potion: one batch from current bank: no supply plan in the completed current-eligible frontier. Recurring one-batch self-supply, no free bank liquidation: no supply plan in the completed current-eligible frontier. Suppliers of melvorD:Lemontyle_Herb: Open: Herb Box I [chest]. Suppliers of melvorD:Raw_Crab: Fishing: Raw Crab [skill]. Herblore: Seeing Gold Potion: one batch from current bank: no supply plan in the completed current-eligible frontier. Recurring one-batch self-supply, no free bank liquidation: no supply plan in the completed current-eligible frontier. Suppliers of melvorD:Mantalyme_Herb: Open: Herb Box I [chest]. Suppliers of melvorD:Silver_Bar: Smithing: Silver Bar [skill], Open: Bar Box I [chest], Open: Pirate Booty [chest], Open: Elite Chest [chest], Open: Fire Chest [chest].
  - **coverage:** No named potion or demand: use Bird Nest as a conditional starting recipe, not as a universally useful choice.

- **Bird Nest mastery 90** ([state 553](./part-10.md#state-553); economy; Herblore XP set to level 40 (37,225 XP), unlocked; checkpoint bank unchanged; Bird Nest Potion action mastery 90). Herblore: Bird Nest Potion [skill:melvorD:Herblore:melvorF:Bird_Nest_Potion]: 5 XP/batch, 2 s, 9,000 XP/h at this state, side-skill XP/batch none; inputs/batch 0.822 Garum Herb, 1.644 Potato Seeds; first batch 1 Garum Herb, 2 Potato Seeds; 6.083 XP per expected melvorD:Garum_Herb, 3.041 XP per expected melvorD:Potato_Seed; outputs/batch 1 Bird Nest Potion IV, gross sale 4 GP/batch; direct 0 GP cost and 0 GP received. This is one batch, not a cross-level route.
  Herblore: Fishermans Potion [skill:melvorD:Herblore:melvorF:Fishermans_Potion]: 36 XP/batch, 2 s, 64,800 XP/h at this state, side-skill XP/batch none; inputs/batch 2 Lemontyle Herb, 2 Raw Crab; first batch 2 Lemontyle Herb, 2 Raw Crab; 18 XP per expected melvorD:Lemontyle_Herb, 18 XP per expected melvorD:Raw_Crab; outputs/batch 1 Fishermans Potion I, gross sale 60 GP/batch; direct 0 GP cost and 0 GP received. This is one batch, not a cross-level route.
  Herblore: Seeing Gold Potion [skill:melvorD:Herblore:melvorF:Seeing_Gold_Potion]: 33 XP/batch, 2 s, 59,400 XP/h at this state, side-skill XP/batch none; inputs/batch 1 Mantalyme Herb, 1 Silver Bar; first batch 1 Mantalyme Herb, 1 Silver Bar; 33 XP per expected melvorD:Mantalyme_Herb, 33 XP per expected melvorD:Silver_Bar; outputs/batch 1 Seeing Gold Potion I, gross sale 40 GP/batch; direct 0 GP cost and 0 GP received. This is one batch, not a cross-level route.
  - **Planner:** Timed routes phase complete; 99: no steps; stops: Restock Lemontyle Herb (melvorD:Lemontyle_Herb): 1 more needed for Herblore: Famished Potion. | 120: no steps; stops: Restock Lemontyle Herb (melvorD:Lemontyle_Herb): 1 more needed for Herblore: Famished Potion.. Focused skill analysis 99: Herblore: Famished Potion (68,400 XP/h, 0.122 h, missing 219 melvorD:Lemontyle_Herb, 219 melvorF:Wildflower, 0 GP) | 120: Herblore: Famished Potion (68,400 XP/h, 0.122 h, missing 219 melvorD:Lemontyle_Herb, 219 melvorF:Wildflower, 0 GP). These are visible current-stock and next-stretch choices, not forced recipe selections.
  - Separate analysis: skill:melvorD:Herblore complete.
  - Target 40→42, current XP 37,225. Missing/locked/unmodeled named actions: none. Herblore: Bird Nest Potion: one batch from current bank: no supply plan in the completed current-eligible frontier. Recurring one-batch self-supply, no free bank liquidation: no supply plan in the completed current-eligible frontier. Suppliers of melvorD:Garum_Herb: Open: Herb Box I [chest]. Suppliers of melvorD:Potato_Seed: Open: Standard Chest [chest], Open: Bird Nest [chest]. Herblore: Fishermans Potion: one batch from current bank: no supply plan in the completed current-eligible frontier. Recurring one-batch self-supply, no free bank liquidation: no supply plan in the completed current-eligible frontier. Suppliers of melvorD:Lemontyle_Herb: Open: Herb Box I [chest]. Suppliers of melvorD:Raw_Crab: Fishing: Raw Crab [skill]. Herblore: Seeing Gold Potion: one batch from current bank: no supply plan in the completed current-eligible frontier. Recurring one-batch self-supply, no free bank liquidation: no supply plan in the completed current-eligible frontier. Suppliers of melvorD:Mantalyme_Herb: Open: Herb Box I [chest]. Suppliers of melvorD:Silver_Bar: Smithing: Silver Bar [skill], Open: Bar Box I [chest], Open: Pirate Booty [chest], Open: Elite Chest [chest], Open: Fire Chest [chest].
  - **coverage:** No named potion or demand: use Bird Nest as a conditional starting recipe, not as a universally useful choice.

<a id="herblore-training--boosters"></a>

#### herblore-training:boosters

**XP and faster actions without worsening the herb bottleneck.** Qimican +8% XP/mastery/doubling, −5% interval. 25% pool +3% XP, clothing +2% each, either scroll +3%. Expanded Knowledge −15%, Stirrer/Hoard −0.1 s, Candelabra −3% with preservation. Mud Crawl +2% XP/+3 preservation vs −10% farm yield; Tree Climb +4% XP/−10 preservation; Abyssal 10-3 −5% at −16% evasion/accuracy.

**Inputs:** Fixed pinned guide revision; synthetic economy checkpoint with declared skill XP and optional explicit stock or gear. Current game modifier state and all other prerequisites retained. Base Game catalog, expected batches and discrete first-batch requirements; no personal save or live game.

**Output:** Timed roadmap and skill advice; captured named modifier scopes and actual current batch.. **Code:** current-skill-methods.ts: ordinaryActionBatch/currentSkillMethods; current-methods.ts: forSkill/producing/solve; skillcape-routes.ts: skill analysis; ui/views.ts: buildCapeTarget; save/game-adapter.ts and modifiers.ts.

- **fresh unchanged equipment** ([state 1](./part-10.md#state-1); fresh). Effective Herblore level 1, XP modifier 0%, interval 0% and 0 ms, preservation 0%, cap bonus 80%, doubling 0%. Herblore: Bird Nest Potion [skill:melvorD:Herblore:melvorF:Bird_Nest_Potion]: 5 XP/batch, 2 s, 9,000 XP/h at this state, side-skill XP/batch none; inputs/batch 1 Garum Herb, 2 Potato Seeds; first batch 1 Garum Herb, 2 Potato Seeds; 5 XP per expected melvorD:Garum_Herb, 2.5 XP per expected melvorD:Potato_Seed; outputs/batch 1 Bird Nest Potion I, gross sale 1 GP/batch; direct 0 GP cost and 0 GP received. This is one batch, not a cross-level route.
  Captured named effects (not equipped merely because they appear here): Qimican: absent from captured stat registry or requires a separate mode/POI/relic; no inferred effect
  melvorF:Potion_Makers_Hat: melvorD:skillXP=2 skill=melvorD:Herblore; conditional none | melvorF:Potion_Makers_Hat: melvorD:skillXP=2 skill=melvorD:Herblore, 100,000 GP and 0 Slayer Coins
  melvorF:Potion_Makers_Body: melvorD:skillXP=2 skill=melvorD:Herblore; conditional none | melvorF:Potion_Makers_Body: melvorD:skillXP=2 skill=melvorD:Herblore, 100,000 GP and 0 Slayer Coins
  melvorF:Potion_Makers_Leggings: melvorD:skillXP=2 skill=melvorD:Herblore; conditional none | melvorF:Potion_Makers_Leggings: melvorD:skillXP=2 skill=melvorD:Herblore, 100,000 GP and 0 Slayer Coins
  melvorF:Potion_Makers_Boots: melvorD:skillXP=2 skill=melvorD:Herblore; conditional none | melvorF:Potion_Makers_Boots: melvorD:skillXP=2 skill=melvorD:Herblore, 100,000 GP and 0 Slayer Coins
  melvorF:Skillers_Hat: melvorD:nonCombatSkillXP=2; conditional none
  melvorF:Skillers_Body: melvorD:nonCombatSkillXP=2; conditional none
  melvorF:Skillers_Leggings: melvorD:nonCombatSkillXP=2; conditional none
  melvorF:Skillers_Boots: melvorD:nonCombatSkillXP=2; conditional none
  melvorF:Herblore_Scroll_Of_XP: melvorD:skillXP=3 skill=melvorD:Herblore; conditional none
  melvorItA:Enhanced_Township_Herb_Scroll: melvorD:skillXP=3 skill=melvorD:Herblore, melvorD:abyssalSkillXP=3 skill=melvorD:Herblore, melvorD:randomProductChance=0.2 skill=melvorD:Astrology, melvorD:randomProductChance=0.2 skill=melvorD:Astrology; conditional none
  melvorF:Expanded_Knowledge: melvorD:skillInterval=-15 skill=melvorD:Runecrafting, melvorD:skillInterval=-15 skill=melvorD:Herblore, 50,000,000 GP and 0 Slayer Coins
  melvorTotH:Potion_Stirrer: melvorD:potionChargePreservationChance=10, melvorD:flatSkillInterval=-100 skill=melvorD:Herblore; conditional none
  The Secret Glacial Hoard: absent from captured stat registry or requires a separate mode/POI/relic; no inferred effect
  melvorAoD:Candelabra_Lit: melvorD:nonCombatSkillXP=4, melvorD:masteryXP=4 realm=melvorD:Melvor, melvorD:skillPreservationChance=3, melvorD:skillInterval=-3; conditional none
  Mud Crawl: absent from captured stat registry or requires a separate mode/POI/relic; no inferred effect
  Tree Climb: absent from captured stat registry or requires a separate mode/POI/relic; no inferred effect
  Abyssal Agility 10-3: absent from captured stat registry or requires a separate mode/POI/relic; no inferred effect
  25% pool: absent from captured stat registry or requires a separate mode/POI/relic; no inferred effect
  - **Planner:** Timed routes phase complete; 99: no steps; stops: Restock Garum Herb (melvorD:Garum_Herb): 1 more needed for Herblore: Bird Nest Potion. | 120: no steps; stops: Restock Garum Herb (melvorD:Garum_Herb): 1 more needed for Herblore: Bird Nest Potion.. Focused skill analysis 99: Herblore: Bird Nest Potion (9,000 XP/h, 0.043 h, missing 78 melvorD:Garum_Herb, 156 melvorD:Potato_Seed, 0 GP) | 120: Herblore: Bird Nest Potion (9,000 XP/h, 0.043 h, missing 78 melvorD:Garum_Herb, 156 melvorD:Potato_Seed, 0 GP). These are visible current-stock and next-stretch choices, not forced recipe selections. Timed roadmap phase complete; visible best/runner-up unlocks: none in timed result.
  - Separate analysis: skill:melvorD:Herblore complete.
  - Catalog effects are scoped, gated and may conflict in the same slot. Separate additive lines do not establish a legal combined setup or total duration; unmodeled effects, missing acquisition, duration/charges, mode and action scopes cannot be treated as zero.
  - **coverage:** The complete guide setup has unspecified or expansion-only pieces; captured individual effects are evidence, not a reconstructed loadout or recommendation.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Fishing: the action's area or its fish, junk and special roll chances are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **economy unchanged equipment** ([state 2](./part-10.md#state-2); economy). Effective Herblore level 1, XP modifier 0%, interval 0% and 0 ms, preservation 0%, cap bonus 80%, doubling 0%. Herblore: Bird Nest Potion [skill:melvorD:Herblore:melvorF:Bird_Nest_Potion]: 5 XP/batch, 2 s, 9,000 XP/h at this state, side-skill XP/batch none; inputs/batch 1 Garum Herb, 2 Potato Seeds; first batch 1 Garum Herb, 2 Potato Seeds; 5 XP per expected melvorD:Garum_Herb, 2.5 XP per expected melvorD:Potato_Seed; outputs/batch 1 Bird Nest Potion I, gross sale 1 GP/batch; direct 0 GP cost and 0 GP received. This is one batch, not a cross-level route.
  Captured named effects (not equipped merely because they appear here): Qimican: absent from captured stat registry or requires a separate mode/POI/relic; no inferred effect
  melvorF:Potion_Makers_Hat: melvorD:skillXP=2 skill=melvorD:Herblore; conditional none | melvorF:Potion_Makers_Hat: melvorD:skillXP=2 skill=melvorD:Herblore, 100,000 GP and 0 Slayer Coins
  melvorF:Potion_Makers_Body: melvorD:skillXP=2 skill=melvorD:Herblore; conditional none | melvorF:Potion_Makers_Body: melvorD:skillXP=2 skill=melvorD:Herblore, 100,000 GP and 0 Slayer Coins
  melvorF:Potion_Makers_Leggings: melvorD:skillXP=2 skill=melvorD:Herblore; conditional none | melvorF:Potion_Makers_Leggings: melvorD:skillXP=2 skill=melvorD:Herblore, 100,000 GP and 0 Slayer Coins
  melvorF:Potion_Makers_Boots: melvorD:skillXP=2 skill=melvorD:Herblore; conditional none | melvorF:Potion_Makers_Boots: melvorD:skillXP=2 skill=melvorD:Herblore, 100,000 GP and 0 Slayer Coins
  melvorF:Skillers_Hat: melvorD:nonCombatSkillXP=2; conditional none
  melvorF:Skillers_Body: melvorD:nonCombatSkillXP=2; conditional none
  melvorF:Skillers_Leggings: melvorD:nonCombatSkillXP=2; conditional none
  melvorF:Skillers_Boots: melvorD:nonCombatSkillXP=2; conditional none
  melvorF:Herblore_Scroll_Of_XP: melvorD:skillXP=3 skill=melvorD:Herblore; conditional none
  melvorItA:Enhanced_Township_Herb_Scroll: melvorD:skillXP=3 skill=melvorD:Herblore, melvorD:abyssalSkillXP=3 skill=melvorD:Herblore, melvorD:randomProductChance=0.2 skill=melvorD:Astrology, melvorD:randomProductChance=0.2 skill=melvorD:Astrology; conditional none
  melvorF:Expanded_Knowledge: melvorD:skillInterval=-15 skill=melvorD:Runecrafting, melvorD:skillInterval=-15 skill=melvorD:Herblore, 50,000,000 GP and 0 Slayer Coins
  melvorTotH:Potion_Stirrer: melvorD:potionChargePreservationChance=10, melvorD:flatSkillInterval=-100 skill=melvorD:Herblore; conditional none
  The Secret Glacial Hoard: absent from captured stat registry or requires a separate mode/POI/relic; no inferred effect
  melvorAoD:Candelabra_Lit: melvorD:nonCombatSkillXP=4, melvorD:masteryXP=4 realm=melvorD:Melvor, melvorD:skillPreservationChance=3, melvorD:skillInterval=-3; conditional none
  Mud Crawl: absent from captured stat registry or requires a separate mode/POI/relic; no inferred effect
  Tree Climb: absent from captured stat registry or requires a separate mode/POI/relic; no inferred effect
  Abyssal Agility 10-3: absent from captured stat registry or requires a separate mode/POI/relic; no inferred effect
  25% pool: absent from captured stat registry or requires a separate mode/POI/relic; no inferred effect
  - **Planner:** Timed routes phase complete; 99: no steps; stops: Restock Garum Herb (melvorD:Garum_Herb): 1 more needed for Herblore: Bird Nest Potion. | 120: no steps; stops: Restock Garum Herb (melvorD:Garum_Herb): 1 more needed for Herblore: Bird Nest Potion.. Focused skill analysis 99: Herblore: Bird Nest Potion (9,000 XP/h, 0.043 h, missing 78 melvorD:Garum_Herb, 156 melvorD:Potato_Seed, 0 GP) | 120: Herblore: Bird Nest Potion (9,000 XP/h, 0.043 h, missing 78 melvorD:Garum_Herb, 156 melvorD:Potato_Seed, 0 GP). These are visible current-stock and next-stretch choices, not forced recipe selections. Timed roadmap phase complete; visible best/runner-up unlocks: none in timed result.
  - Separate analysis: skill:melvorD:Herblore complete.
  - Catalog effects are scoped, gated and may conflict in the same slot. Separate additive lines do not establish a legal combined setup or total duration; unmodeled effects, missing acquisition, duration/charges, mode and action scopes cannot be treated as zero.
  - **coverage:** The complete guide setup has unspecified or expansion-only pieces; captured individual effects are evidence, not a reconstructed loadout or recommendation.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Fishing: the action's area or its fish, junk and special roll chances are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **combat unchanged equipment** ([state 9](./part-10.md#state-9); combat). Effective Herblore level 1, XP modifier 0%, interval 0% and 0 ms, preservation 0%, cap bonus 80%, doubling 0%. Herblore: Bird Nest Potion [skill:melvorD:Herblore:melvorF:Bird_Nest_Potion]: 5 XP/batch, 2 s, 9,000 XP/h at this state, side-skill XP/batch none; inputs/batch 1 Garum Herb, 2 Potato Seeds; first batch 1 Garum Herb, 2 Potato Seeds; 5 XP per expected melvorD:Garum_Herb, 2.5 XP per expected melvorD:Potato_Seed; outputs/batch 1 Bird Nest Potion I, gross sale 1 GP/batch; direct 0 GP cost and 0 GP received. This is one batch, not a cross-level route.
  Captured named effects (not equipped merely because they appear here): Qimican: absent from captured stat registry or requires a separate mode/POI/relic; no inferred effect
  melvorF:Potion_Makers_Hat: melvorD:skillXP=2 skill=melvorD:Herblore; conditional none | melvorF:Potion_Makers_Hat: melvorD:skillXP=2 skill=melvorD:Herblore, 100,000 GP and 0 Slayer Coins
  melvorF:Potion_Makers_Body: melvorD:skillXP=2 skill=melvorD:Herblore; conditional none | melvorF:Potion_Makers_Body: melvorD:skillXP=2 skill=melvorD:Herblore, 100,000 GP and 0 Slayer Coins
  melvorF:Potion_Makers_Leggings: melvorD:skillXP=2 skill=melvorD:Herblore; conditional none | melvorF:Potion_Makers_Leggings: melvorD:skillXP=2 skill=melvorD:Herblore, 100,000 GP and 0 Slayer Coins
  melvorF:Potion_Makers_Boots: melvorD:skillXP=2 skill=melvorD:Herblore; conditional none | melvorF:Potion_Makers_Boots: melvorD:skillXP=2 skill=melvorD:Herblore, 100,000 GP and 0 Slayer Coins
  melvorF:Skillers_Hat: melvorD:nonCombatSkillXP=2; conditional none
  melvorF:Skillers_Body: melvorD:nonCombatSkillXP=2; conditional none
  melvorF:Skillers_Leggings: melvorD:nonCombatSkillXP=2; conditional none
  melvorF:Skillers_Boots: melvorD:nonCombatSkillXP=2; conditional none
  melvorF:Herblore_Scroll_Of_XP: melvorD:skillXP=3 skill=melvorD:Herblore; conditional none
  melvorItA:Enhanced_Township_Herb_Scroll: melvorD:skillXP=3 skill=melvorD:Herblore, melvorD:abyssalSkillXP=3 skill=melvorD:Herblore, melvorD:randomProductChance=0.2 skill=melvorD:Astrology, melvorD:randomProductChance=0.2 skill=melvorD:Astrology; conditional none
  melvorF:Expanded_Knowledge: melvorD:skillInterval=-15 skill=melvorD:Runecrafting, melvorD:skillInterval=-15 skill=melvorD:Herblore, 50,000,000 GP and 0 Slayer Coins
  melvorTotH:Potion_Stirrer: melvorD:potionChargePreservationChance=10, melvorD:flatSkillInterval=-100 skill=melvorD:Herblore; conditional none
  The Secret Glacial Hoard: absent from captured stat registry or requires a separate mode/POI/relic; no inferred effect
  melvorAoD:Candelabra_Lit: melvorD:nonCombatSkillXP=4, melvorD:masteryXP=4 realm=melvorD:Melvor, melvorD:skillPreservationChance=3, melvorD:skillInterval=-3; conditional none
  Mud Crawl: absent from captured stat registry or requires a separate mode/POI/relic; no inferred effect
  Tree Climb: absent from captured stat registry or requires a separate mode/POI/relic; no inferred effect
  Abyssal Agility 10-3: absent from captured stat registry or requires a separate mode/POI/relic; no inferred effect
  25% pool: absent from captured stat registry or requires a separate mode/POI/relic; no inferred effect
  - **Planner:** Timed routes phase complete; 99: no steps; stops: Restock Garum Herb (melvorD:Garum_Herb): 1 more needed for Herblore: Bird Nest Potion. | 120: no steps; stops: Restock Garum Herb (melvorD:Garum_Herb): 1 more needed for Herblore: Bird Nest Potion.. Focused skill analysis 99: Herblore: Bird Nest Potion (9,000 XP/h, 0.043 h, missing 78 melvorD:Garum_Herb, 156 melvorD:Potato_Seed, 0 GP) | 120: Herblore: Bird Nest Potion (9,000 XP/h, 0.043 h, missing 78 melvorD:Garum_Herb, 156 melvorD:Potato_Seed, 0 GP). These are visible current-stock and next-stretch choices, not forced recipe selections. Timed roadmap phase complete; visible best/runner-up unlocks: none in timed result.
  - Separate analysis: skill:melvorD:Herblore complete.
  - Catalog effects are scoped, gated and may conflict in the same slot. Separate additive lines do not establish a legal combined setup or total duration; unmodeled effects, missing acquisition, duration/charges, mode and action scopes cannot be treated as zero.
  - **coverage:** The complete guide setup has unspecified or expansion-only pieces; captured individual effects are evidence, not a reconstructed loadout or recommendation.
  - **Limits:** Cape blocked: Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Excluded: Ancient Relics.** Mode-specific skill relics are not Standard or Hardcore bonuses; consumable Lesser Relics are separate.

### [Herblore/Abyssal Training · revision 86424](https://wiki.melvoridle.com/index.php?title=Herblore/Abyssal_Training&oldid=86424)

[herblore-abyssal-training](../strategies/herblore-abyssal-training.md). Version not stated; marked incomplete (training and skill tree).

<a id="herblore-abyssal-training--boosters"></a>

#### herblore-abyssal-training:boosters

**Abyssal potion-making setup.** Compare Crown/Peasant vs Skillers; Voidtaker vs Insignia; Void Stabilisation, Alchemic Practice or Herblore IV; ordinary Bear/Owl, Candelabra or Enhanced Herb Scroll. Stirrer vs Upright/Inverted, Hoard −0.1 s/+10% extra undoubled, Expanded Knowledge −15%, Qimican and 10-3 −5%, Golem +6%, Pillar, hex, Harold, Zon and Conqueror bonuses.

**Inputs:** Fixed pinned guide revision; synthetic economy checkpoint with declared skill XP and optional explicit stock or gear. Current game modifier state and all other prerequisites retained. Base Game catalog, expected batches and discrete first-batch requirements; no personal save or live game.

**Output:** Timed roadmap and skill advice; captured named modifier scopes and actual current batch.. **Code:** current-skill-methods.ts: ordinaryActionBatch/currentSkillMethods; current-methods.ts: forSkill/producing/solve; skillcape-routes.ts: skill analysis; ui/views.ts: buildCapeTarget; save/game-adapter.ts and modifiers.ts.

- **fresh unchanged equipment** ([state 1](./part-10.md#state-1); fresh). Effective Herblore level 1, XP modifier 0%, interval 0% and 0 ms, preservation 0%, cap bonus 80%, doubling 0%. Herblore: Bird Nest Potion [skill:melvorD:Herblore:melvorF:Bird_Nest_Potion]: 5 XP/batch, 2 s, 9,000 XP/h at this state, side-skill XP/batch none; inputs/batch 1 Garum Herb, 2 Potato Seeds; first batch 1 Garum Herb, 2 Potato Seeds; 5 XP per expected melvorD:Garum_Herb, 2.5 XP per expected melvorD:Potato_Seed; outputs/batch 1 Bird Nest Potion I, gross sale 1 GP/batch; direct 0 GP cost and 0 GP received. This is one batch, not a cross-level route.
  Captured named effects (not equipped merely because they appear here): melvorD:Crown_of_Rhaelyx: melvorD:skillPreservationChance=10; conditional BankItem/melvorD:Charge_Stone_of_Rhaelyx: melvorD:skillPreservationChance=15
  melvorAoD:Peasant_Shirt: melvorD:skillPreservationChance=8, melvorD:currencyGain=-30; conditional none
  melvorF:Skillers_Hat: melvorD:nonCombatSkillXP=2; conditional none
  melvorF:Skillers_Body: melvorD:nonCombatSkillXP=2; conditional none
  melvorF:Skillers_Leggings: melvorD:nonCombatSkillXP=2; conditional none
  melvorF:Skillers_Boots: melvorD:nonCombatSkillXP=2; conditional none
  melvorTotH:Superior_Cape_Of_Completion: melvorD:masteryPoolCap=25, melvorD:minHitBasedOnMaxHit=5, melvorD:meleeStrengthBonus=5, melvorD:reflectDamage=5, melvorD:lifesteal=5, melvorD:rangedStrengthBonus=5, melvorD:doubleRuneProvision=2, melvorD:magicDamageBonus=5, melvorD:prayerPointCost=-75, melvorD:prayerPointPreservationChance=5, melvorD:damageDealtToSlayerTasks=8, melvorD:flatSlayerAreaEffectNegation=35, melvorD:bypassAllSlayerItems=1, melvorD:currencyGain=10, melvorD:currencyGain=150 skill=melvorD:Thieving, melvorD:currencyGain=20 skill=melvorD:Agility, melvorD:skillInterval=-20 skill=melvorD:Woodcutting, melvorD:skillInterval=-25 skill=melvorD:Cooking, melvorD:skillInterval=-10 skill=melvorD:Summoning, melvorD:skillInterval=-10 skill=melvorD:Astrology, melvorD:doubleItemsSkill=1 skill=melvorD:Fishing, melvorD:doubleItemsSkill=1 skill=melvorD:Fletching, melvorD:doubleItemsSkill=1 skill=melvorD:Herblore, melvorD:additionalPrimaryProductChance=100 skill=melvorD:Fishing, melvorD:additionalPrimaryProductChance=100 skill=melvorD:Fletching, melvorD:additionalPrimaryProductChance=15 skill=melvorD:Crafting, melvorD:additionalPrimaryProductChance=100 skill=melvorD:Herblore, melvorD:additionalPrimaryProductChance=50 skill=melvorD:Smithing category=melvorD:Bars, melvorD:additionalRandomSkillItemChance=1 skill=melvorD:Fishing realm=melvorD:Melvor, melvorD:skillXP=8, melvorD:randomProductChance=100 skill=melvorD:Firemaking, melvorD:randomProductChance=100 skill=melvorD:Firemaking, melvorD:randomProductChance=100 skill=melvorD:Firemaking, melvorD:successfulCookChance=100, melvorD:perfectCookChance=4, melvorD:bonusCoalMining=2, melvorD:smithingCoalCost=-75, melvorD:flatSkillInterval=-800 skill=melvorD:Thieving, melvorD:flatSkillInterval=-800 skill=melvorD:Crafting, melvorD:thievingStealth=270, melvorD:thievingStunAvoidanceChance=20 realm=melvorD:Melvor, melvorD:basePrimaryProductQuantity=40 skill=melvorD:Farming, melvorD:skillItemDoublingChance=20 skill=melvorD:Farming, melvorD:skillItemDoublingChance=25 skill=melvorD:Runecrafting, melvorD:flatAdditionalPrimaryProductQuantity=8 skill=melvorD:Runecrafting subcategory=melvorF:Runes, melvorD:runePreservationChance=10, melvorD:potionChargePreservationChance=5, melvorD:skillPreservationChance=25 skill=melvorD:Summoning, melvorD:summoningChargePreservationChance=15, melvorD:flatBasePrimaryProductQuantity=1 skill=melvorD:Fletching category=melvorF:Bolts, melvorD:flatBasePrimaryProductQuantity=10 skill=melvorD:Summoning realm=melvorD:Melvor, melvorD:summoningMaxHit=10, melvorD:flatBaseRandomProductQuantity=2 skill=melvorD:Astrology, melvorD:flatBaseRandomProductQuantity=2 skill=melvorD:Astrology, melvorD:flatBaseRandomProductQuantity=1 skill=melvorD:Woodcutting, melvorD:agilityObstacleCost=-30 realm=melvorD:Melvor, melvorD:townshipBuildingCost=-20, melvorD:gemVeinChance=5, melvorD:agilityPillarCost=-20 realm=melvorD:Melvor, melvorD:foodPreservationChance=5, melvorD:flatHPRegen=1.5, melvorD:ammoPreservationChance=75; conditional none
  melvorItA:Lost_Ring_of_the_Abyss: melvorD:abyssalSkillXP=8; conditional none
  melvorItA:Abyssal_Skilling_Gem: melvorD:abyssalSkillXP=6, melvorD:masteryXP=5 realm=melvorItA:Abyssal, melvorD:skillCostReduction=5 realm=melvorItA:Abyssal, melvorD:flatAdditionalPrimaryProductQuantity=1 realm=melvorItA:Abyssal; conditional none
  melvorD:Aorpheats_Signet_Ring: melvorD:combatLootDoublingChance=-5, melvorD:globalItemDoublingChance=10, melvorD:currencyGain=100 skill=melvorD:Agility, melvorD:currencyGain=100 skill=melvorD:Thieving, melvorD:currencyGain=100 skill=melvorD:Firemaking, melvorD:currencyGainFromCombat=100; conditional none
  melvorItA:Voidtaker_Amulet: melvorD:abyssalSkillXP=3, melvorD:skillCostReduction=5 realm=melvorItA:Abyssal, melvorD:globalItemDoublingChance=-5; conditional none
  melvorD:Clue_Chasers_Insignia: melvorD:offItemChance=10; conditional none
  melvorItA:Abyssal_Hourglass_Upright: melvorD:skillCostReduction=-10 realm=melvorItA:Abyssal, melvorD:flatAdditionalPrimaryProductQuantity=1, melvorD:abyssalSkillXP=6, melvorD:masteryXP=-6 realm=melvorItA:Abyssal, melvorD:skillPreservationChance=-10; conditional none
  melvorItA:Abyssal_Hourglass_Inverted: melvorD:skillCostReduction=10 realm=melvorItA:Abyssal, melvorD:flatAdditionalPrimaryProductQuantity=-1, melvorD:abyssalSkillXP=-6, melvorD:masteryXP=6 realm=melvorItA:Abyssal, melvorD:skillPreservationChance=10; conditional none
  melvorAoD:Candelabra_Lit: melvorD:nonCombatSkillXP=4, melvorD:masteryXP=4 realm=melvorD:Melvor, melvorD:skillPreservationChance=3, melvorD:skillInterval=-3; conditional none
  melvorItA:Abyssal_Herblore_Gloves: no captured effects; conditional ItemCharge/melvorItA:Abyssal_Herblore_Gloves: melvorD:abyssalSkillXP=4 skill=melvorD:Herblore, melvorD:skillCostReduction=5 skill=melvorD:Herblore realm=melvorItA:Abyssal, melvorD:randomHerblorePotionChance=10 realm=melvorItA:Abyssal
  melvorItA:Void_Stabilisation_Potion_IV: melvorD:skillCostReduction=15 skill=melvorD:Herblore realm=melvorItA:Abyssal, melvorD:flatAdditionalPrimaryProductQuantity=1 skill=melvorD:Herblore realm=melvorItA:Abyssal; conditional none
  melvorTotH:Alchemic_Practice_Potion_IV: melvorD:skillItemDoublingChance=25 skill=melvorD:Herblore; conditional none
  melvorF:Herblore_Potion_IV: melvorD:randomHerblorePotionChance=6; conditional none
  melvorF:Summoning_Familiar_Bear: melvorD:skillPreservationChance=5 skill=melvorD:Herblore; conditional none
  melvorTotH:Summoning_Familiar_Owl: melvorD:skillInterval=-5 skill=melvorD:Astrology; conditional none
  melvorItA:Enhanced_Township_Herb_Scroll: melvorD:skillXP=3 skill=melvorD:Herblore, melvorD:abyssalSkillXP=3 skill=melvorD:Herblore, melvorD:randomProductChance=0.2 skill=melvorD:Astrology, melvorD:randomProductChance=0.2 skill=melvorD:Astrology; conditional none
  melvorTotH:Potion_Stirrer: melvorD:potionChargePreservationChance=10, melvorD:flatSkillInterval=-100 skill=melvorD:Herblore; conditional none
  The Secret Glacial Hoard: absent from captured stat registry or requires a separate mode/POI/relic; no inferred effect
  melvorF:Expanded_Knowledge: melvorD:skillInterval=-15 skill=melvorD:Runecrafting, melvorD:skillInterval=-15 skill=melvorD:Herblore, 50,000,000 GP and 0 Slayer Coins
  Qimican: absent from captured stat registry or requires a separate mode/POI/relic; no inferred effect
  Abyssal Agility 10-3: absent from captured stat registry or requires a separate mode/POI/relic; no inferred effect
  melvorItA:Golem_Gloves: melvorD:skillCostReduction=5 realm=melvorItA:Abyssal, melvorD:abyssalSkillXP=13, melvorD:skillInterval=6; conditional none
  Elite Pillar of Expertise: absent from captured stat registry or requires a separate mode/POI/relic; no inferred effect
  944 Hexes Mastered: absent from captured stat registry or requires a separate mode/POI/relic; no inferred effect
  melvorTotH:Harold: melvorD:masteryPoolCap=50, melvorD:skillInterval=-2, melvorD:flatAttackInterval=-100, melvorD:flatMonsterRespawnInterval=-200, melvorD:masteryXP=5, melvorD:currencyGain=5, melvorD:currencyGain=5, melvorD:globalItemDoublingChance=2, melvorD:evasion=5, melvorD:accuracyRating=5, melvorD:minHitBasedOnMaxHit=2, melvorD:runePreservationChance=3, melvorD:ammoPreservationChance=3, melvorD:potionChargePreservationChance=3, melvorD:summoningChargePreservationChance=3
  melvorItA:Zon: melvorD:masteryXP=15, melvorD:skillCostReduction=5 realm=melvorItA:Abyssal, melvorD:flatSkillInterval=-100, melvorD:flatAttackInterval=-100, melvorD:maxHitpoints=3, melvorD:masteryPoolCap=25, melvorD:skillPreservationCap=2, melvorD:flatAdditionalPrimaryProductQuantity=1, melvorD:instantCorruptionChance=25
  The Unyielding Conqueror: absent from captured stat registry or requires a separate mode/POI/relic; no inferred effect
  - **Planner:** Timed routes phase complete; 99: no steps; stops: Restock Garum Herb (melvorD:Garum_Herb): 1 more needed for Herblore: Bird Nest Potion. | 120: no steps; stops: Restock Garum Herb (melvorD:Garum_Herb): 1 more needed for Herblore: Bird Nest Potion.. Focused skill analysis 99: Herblore: Bird Nest Potion (9,000 XP/h, 0.043 h, missing 78 melvorD:Garum_Herb, 156 melvorD:Potato_Seed, 0 GP) | 120: Herblore: Bird Nest Potion (9,000 XP/h, 0.043 h, missing 78 melvorD:Garum_Herb, 156 melvorD:Potato_Seed, 0 GP). These are visible current-stock and next-stretch choices, not forced recipe selections. Timed roadmap phase complete; visible best/runner-up unlocks: none in timed result.
  - Separate analysis: skill:melvorD:Herblore complete.
  - Catalog effects are scoped, gated and may conflict in the same slot. Separate additive lines do not establish a legal combined setup or total duration; unmodeled effects, missing acquisition, duration/charges, mode and action scopes cannot be treated as zero.
  - **coverage:** The complete guide setup has unspecified or expansion-only pieces; captured individual effects are evidence, not a reconstructed loadout or recommendation.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Fishing: the action's area or its fish, junk and special roll chances are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **economy unchanged equipment** ([state 2](./part-10.md#state-2); economy). Effective Herblore level 1, XP modifier 0%, interval 0% and 0 ms, preservation 0%, cap bonus 80%, doubling 0%. Herblore: Bird Nest Potion [skill:melvorD:Herblore:melvorF:Bird_Nest_Potion]: 5 XP/batch, 2 s, 9,000 XP/h at this state, side-skill XP/batch none; inputs/batch 1 Garum Herb, 2 Potato Seeds; first batch 1 Garum Herb, 2 Potato Seeds; 5 XP per expected melvorD:Garum_Herb, 2.5 XP per expected melvorD:Potato_Seed; outputs/batch 1 Bird Nest Potion I, gross sale 1 GP/batch; direct 0 GP cost and 0 GP received. This is one batch, not a cross-level route.
  Captured named effects (not equipped merely because they appear here): melvorD:Crown_of_Rhaelyx: melvorD:skillPreservationChance=10; conditional BankItem/melvorD:Charge_Stone_of_Rhaelyx: melvorD:skillPreservationChance=15
  melvorAoD:Peasant_Shirt: melvorD:skillPreservationChance=8, melvorD:currencyGain=-30; conditional none
  melvorF:Skillers_Hat: melvorD:nonCombatSkillXP=2; conditional none
  melvorF:Skillers_Body: melvorD:nonCombatSkillXP=2; conditional none
  melvorF:Skillers_Leggings: melvorD:nonCombatSkillXP=2; conditional none
  melvorF:Skillers_Boots: melvorD:nonCombatSkillXP=2; conditional none
  melvorTotH:Superior_Cape_Of_Completion: melvorD:masteryPoolCap=25, melvorD:minHitBasedOnMaxHit=5, melvorD:meleeStrengthBonus=5, melvorD:reflectDamage=5, melvorD:lifesteal=5, melvorD:rangedStrengthBonus=5, melvorD:doubleRuneProvision=2, melvorD:magicDamageBonus=5, melvorD:prayerPointCost=-75, melvorD:prayerPointPreservationChance=5, melvorD:damageDealtToSlayerTasks=8, melvorD:flatSlayerAreaEffectNegation=35, melvorD:bypassAllSlayerItems=1, melvorD:currencyGain=10, melvorD:currencyGain=150 skill=melvorD:Thieving, melvorD:currencyGain=20 skill=melvorD:Agility, melvorD:skillInterval=-20 skill=melvorD:Woodcutting, melvorD:skillInterval=-25 skill=melvorD:Cooking, melvorD:skillInterval=-10 skill=melvorD:Summoning, melvorD:skillInterval=-10 skill=melvorD:Astrology, melvorD:doubleItemsSkill=1 skill=melvorD:Fishing, melvorD:doubleItemsSkill=1 skill=melvorD:Fletching, melvorD:doubleItemsSkill=1 skill=melvorD:Herblore, melvorD:additionalPrimaryProductChance=100 skill=melvorD:Fishing, melvorD:additionalPrimaryProductChance=100 skill=melvorD:Fletching, melvorD:additionalPrimaryProductChance=15 skill=melvorD:Crafting, melvorD:additionalPrimaryProductChance=100 skill=melvorD:Herblore, melvorD:additionalPrimaryProductChance=50 skill=melvorD:Smithing category=melvorD:Bars, melvorD:additionalRandomSkillItemChance=1 skill=melvorD:Fishing realm=melvorD:Melvor, melvorD:skillXP=8, melvorD:randomProductChance=100 skill=melvorD:Firemaking, melvorD:randomProductChance=100 skill=melvorD:Firemaking, melvorD:randomProductChance=100 skill=melvorD:Firemaking, melvorD:successfulCookChance=100, melvorD:perfectCookChance=4, melvorD:bonusCoalMining=2, melvorD:smithingCoalCost=-75, melvorD:flatSkillInterval=-800 skill=melvorD:Thieving, melvorD:flatSkillInterval=-800 skill=melvorD:Crafting, melvorD:thievingStealth=270, melvorD:thievingStunAvoidanceChance=20 realm=melvorD:Melvor, melvorD:basePrimaryProductQuantity=40 skill=melvorD:Farming, melvorD:skillItemDoublingChance=20 skill=melvorD:Farming, melvorD:skillItemDoublingChance=25 skill=melvorD:Runecrafting, melvorD:flatAdditionalPrimaryProductQuantity=8 skill=melvorD:Runecrafting subcategory=melvorF:Runes, melvorD:runePreservationChance=10, melvorD:potionChargePreservationChance=5, melvorD:skillPreservationChance=25 skill=melvorD:Summoning, melvorD:summoningChargePreservationChance=15, melvorD:flatBasePrimaryProductQuantity=1 skill=melvorD:Fletching category=melvorF:Bolts, melvorD:flatBasePrimaryProductQuantity=10 skill=melvorD:Summoning realm=melvorD:Melvor, melvorD:summoningMaxHit=10, melvorD:flatBaseRandomProductQuantity=2 skill=melvorD:Astrology, melvorD:flatBaseRandomProductQuantity=2 skill=melvorD:Astrology, melvorD:flatBaseRandomProductQuantity=1 skill=melvorD:Woodcutting, melvorD:agilityObstacleCost=-30 realm=melvorD:Melvor, melvorD:townshipBuildingCost=-20, melvorD:gemVeinChance=5, melvorD:agilityPillarCost=-20 realm=melvorD:Melvor, melvorD:foodPreservationChance=5, melvorD:flatHPRegen=1.5, melvorD:ammoPreservationChance=75; conditional none
  melvorItA:Lost_Ring_of_the_Abyss: melvorD:abyssalSkillXP=8; conditional none
  melvorItA:Abyssal_Skilling_Gem: melvorD:abyssalSkillXP=6, melvorD:masteryXP=5 realm=melvorItA:Abyssal, melvorD:skillCostReduction=5 realm=melvorItA:Abyssal, melvorD:flatAdditionalPrimaryProductQuantity=1 realm=melvorItA:Abyssal; conditional none
  melvorD:Aorpheats_Signet_Ring: melvorD:combatLootDoublingChance=-5, melvorD:globalItemDoublingChance=10, melvorD:currencyGain=100 skill=melvorD:Agility, melvorD:currencyGain=100 skill=melvorD:Thieving, melvorD:currencyGain=100 skill=melvorD:Firemaking, melvorD:currencyGainFromCombat=100; conditional none
  melvorItA:Voidtaker_Amulet: melvorD:abyssalSkillXP=3, melvorD:skillCostReduction=5 realm=melvorItA:Abyssal, melvorD:globalItemDoublingChance=-5; conditional none
  melvorD:Clue_Chasers_Insignia: melvorD:offItemChance=10; conditional none
  melvorItA:Abyssal_Hourglass_Upright: melvorD:skillCostReduction=-10 realm=melvorItA:Abyssal, melvorD:flatAdditionalPrimaryProductQuantity=1, melvorD:abyssalSkillXP=6, melvorD:masteryXP=-6 realm=melvorItA:Abyssal, melvorD:skillPreservationChance=-10; conditional none
  melvorItA:Abyssal_Hourglass_Inverted: melvorD:skillCostReduction=10 realm=melvorItA:Abyssal, melvorD:flatAdditionalPrimaryProductQuantity=-1, melvorD:abyssalSkillXP=-6, melvorD:masteryXP=6 realm=melvorItA:Abyssal, melvorD:skillPreservationChance=10; conditional none
  melvorAoD:Candelabra_Lit: melvorD:nonCombatSkillXP=4, melvorD:masteryXP=4 realm=melvorD:Melvor, melvorD:skillPreservationChance=3, melvorD:skillInterval=-3; conditional none
  melvorItA:Abyssal_Herblore_Gloves: no captured effects; conditional ItemCharge/melvorItA:Abyssal_Herblore_Gloves: melvorD:abyssalSkillXP=4 skill=melvorD:Herblore, melvorD:skillCostReduction=5 skill=melvorD:Herblore realm=melvorItA:Abyssal, melvorD:randomHerblorePotionChance=10 realm=melvorItA:Abyssal
  melvorItA:Void_Stabilisation_Potion_IV: melvorD:skillCostReduction=15 skill=melvorD:Herblore realm=melvorItA:Abyssal, melvorD:flatAdditionalPrimaryProductQuantity=1 skill=melvorD:Herblore realm=melvorItA:Abyssal; conditional none
  melvorTotH:Alchemic_Practice_Potion_IV: melvorD:skillItemDoublingChance=25 skill=melvorD:Herblore; conditional none
  melvorF:Herblore_Potion_IV: melvorD:randomHerblorePotionChance=6; conditional none
  melvorF:Summoning_Familiar_Bear: melvorD:skillPreservationChance=5 skill=melvorD:Herblore; conditional none
  melvorTotH:Summoning_Familiar_Owl: melvorD:skillInterval=-5 skill=melvorD:Astrology; conditional none
  melvorItA:Enhanced_Township_Herb_Scroll: melvorD:skillXP=3 skill=melvorD:Herblore, melvorD:abyssalSkillXP=3 skill=melvorD:Herblore, melvorD:randomProductChance=0.2 skill=melvorD:Astrology, melvorD:randomProductChance=0.2 skill=melvorD:Astrology; conditional none
  melvorTotH:Potion_Stirrer: melvorD:potionChargePreservationChance=10, melvorD:flatSkillInterval=-100 skill=melvorD:Herblore; conditional none
  The Secret Glacial Hoard: absent from captured stat registry or requires a separate mode/POI/relic; no inferred effect
  melvorF:Expanded_Knowledge: melvorD:skillInterval=-15 skill=melvorD:Runecrafting, melvorD:skillInterval=-15 skill=melvorD:Herblore, 50,000,000 GP and 0 Slayer Coins
  Qimican: absent from captured stat registry or requires a separate mode/POI/relic; no inferred effect
  Abyssal Agility 10-3: absent from captured stat registry or requires a separate mode/POI/relic; no inferred effect
  melvorItA:Golem_Gloves: melvorD:skillCostReduction=5 realm=melvorItA:Abyssal, melvorD:abyssalSkillXP=13, melvorD:skillInterval=6; conditional none
  Elite Pillar of Expertise: absent from captured stat registry or requires a separate mode/POI/relic; no inferred effect
  944 Hexes Mastered: absent from captured stat registry or requires a separate mode/POI/relic; no inferred effect
  melvorTotH:Harold: melvorD:masteryPoolCap=50, melvorD:skillInterval=-2, melvorD:flatAttackInterval=-100, melvorD:flatMonsterRespawnInterval=-200, melvorD:masteryXP=5, melvorD:currencyGain=5, melvorD:currencyGain=5, melvorD:globalItemDoublingChance=2, melvorD:evasion=5, melvorD:accuracyRating=5, melvorD:minHitBasedOnMaxHit=2, melvorD:runePreservationChance=3, melvorD:ammoPreservationChance=3, melvorD:potionChargePreservationChance=3, melvorD:summoningChargePreservationChance=3
  melvorItA:Zon: melvorD:masteryXP=15, melvorD:skillCostReduction=5 realm=melvorItA:Abyssal, melvorD:flatSkillInterval=-100, melvorD:flatAttackInterval=-100, melvorD:maxHitpoints=3, melvorD:masteryPoolCap=25, melvorD:skillPreservationCap=2, melvorD:flatAdditionalPrimaryProductQuantity=1, melvorD:instantCorruptionChance=25
  The Unyielding Conqueror: absent from captured stat registry or requires a separate mode/POI/relic; no inferred effect
  - **Planner:** Timed routes phase complete; 99: no steps; stops: Restock Garum Herb (melvorD:Garum_Herb): 1 more needed for Herblore: Bird Nest Potion. | 120: no steps; stops: Restock Garum Herb (melvorD:Garum_Herb): 1 more needed for Herblore: Bird Nest Potion.. Focused skill analysis 99: Herblore: Bird Nest Potion (9,000 XP/h, 0.043 h, missing 78 melvorD:Garum_Herb, 156 melvorD:Potato_Seed, 0 GP) | 120: Herblore: Bird Nest Potion (9,000 XP/h, 0.043 h, missing 78 melvorD:Garum_Herb, 156 melvorD:Potato_Seed, 0 GP). These are visible current-stock and next-stretch choices, not forced recipe selections. Timed roadmap phase complete; visible best/runner-up unlocks: none in timed result.
  - Separate analysis: skill:melvorD:Herblore complete.
  - Catalog effects are scoped, gated and may conflict in the same slot. Separate additive lines do not establish a legal combined setup or total duration; unmodeled effects, missing acquisition, duration/charges, mode and action scopes cannot be treated as zero.
  - **coverage:** The complete guide setup has unspecified or expansion-only pieces; captured individual effects are evidence, not a reconstructed loadout or recommendation.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Fishing: the action's area or its fish, junk and special roll chances are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **combat unchanged equipment** ([state 9](./part-10.md#state-9); combat). Effective Herblore level 1, XP modifier 0%, interval 0% and 0 ms, preservation 0%, cap bonus 80%, doubling 0%. Herblore: Bird Nest Potion [skill:melvorD:Herblore:melvorF:Bird_Nest_Potion]: 5 XP/batch, 2 s, 9,000 XP/h at this state, side-skill XP/batch none; inputs/batch 1 Garum Herb, 2 Potato Seeds; first batch 1 Garum Herb, 2 Potato Seeds; 5 XP per expected melvorD:Garum_Herb, 2.5 XP per expected melvorD:Potato_Seed; outputs/batch 1 Bird Nest Potion I, gross sale 1 GP/batch; direct 0 GP cost and 0 GP received. This is one batch, not a cross-level route.
  Captured named effects (not equipped merely because they appear here): melvorD:Crown_of_Rhaelyx: melvorD:skillPreservationChance=10; conditional BankItem/melvorD:Charge_Stone_of_Rhaelyx: melvorD:skillPreservationChance=15
  melvorAoD:Peasant_Shirt: melvorD:skillPreservationChance=8, melvorD:currencyGain=-30; conditional none
  melvorF:Skillers_Hat: melvorD:nonCombatSkillXP=2; conditional none
  melvorF:Skillers_Body: melvorD:nonCombatSkillXP=2; conditional none
  melvorF:Skillers_Leggings: melvorD:nonCombatSkillXP=2; conditional none
  melvorF:Skillers_Boots: melvorD:nonCombatSkillXP=2; conditional none
  melvorTotH:Superior_Cape_Of_Completion: melvorD:masteryPoolCap=25, melvorD:minHitBasedOnMaxHit=5, melvorD:meleeStrengthBonus=5, melvorD:reflectDamage=5, melvorD:lifesteal=5, melvorD:rangedStrengthBonus=5, melvorD:doubleRuneProvision=2, melvorD:magicDamageBonus=5, melvorD:prayerPointCost=-75, melvorD:prayerPointPreservationChance=5, melvorD:damageDealtToSlayerTasks=8, melvorD:flatSlayerAreaEffectNegation=35, melvorD:bypassAllSlayerItems=1, melvorD:currencyGain=10, melvorD:currencyGain=150 skill=melvorD:Thieving, melvorD:currencyGain=20 skill=melvorD:Agility, melvorD:skillInterval=-20 skill=melvorD:Woodcutting, melvorD:skillInterval=-25 skill=melvorD:Cooking, melvorD:skillInterval=-10 skill=melvorD:Summoning, melvorD:skillInterval=-10 skill=melvorD:Astrology, melvorD:doubleItemsSkill=1 skill=melvorD:Fishing, melvorD:doubleItemsSkill=1 skill=melvorD:Fletching, melvorD:doubleItemsSkill=1 skill=melvorD:Herblore, melvorD:additionalPrimaryProductChance=100 skill=melvorD:Fishing, melvorD:additionalPrimaryProductChance=100 skill=melvorD:Fletching, melvorD:additionalPrimaryProductChance=15 skill=melvorD:Crafting, melvorD:additionalPrimaryProductChance=100 skill=melvorD:Herblore, melvorD:additionalPrimaryProductChance=50 skill=melvorD:Smithing category=melvorD:Bars, melvorD:additionalRandomSkillItemChance=1 skill=melvorD:Fishing realm=melvorD:Melvor, melvorD:skillXP=8, melvorD:randomProductChance=100 skill=melvorD:Firemaking, melvorD:randomProductChance=100 skill=melvorD:Firemaking, melvorD:randomProductChance=100 skill=melvorD:Firemaking, melvorD:successfulCookChance=100, melvorD:perfectCookChance=4, melvorD:bonusCoalMining=2, melvorD:smithingCoalCost=-75, melvorD:flatSkillInterval=-800 skill=melvorD:Thieving, melvorD:flatSkillInterval=-800 skill=melvorD:Crafting, melvorD:thievingStealth=270, melvorD:thievingStunAvoidanceChance=20 realm=melvorD:Melvor, melvorD:basePrimaryProductQuantity=40 skill=melvorD:Farming, melvorD:skillItemDoublingChance=20 skill=melvorD:Farming, melvorD:skillItemDoublingChance=25 skill=melvorD:Runecrafting, melvorD:flatAdditionalPrimaryProductQuantity=8 skill=melvorD:Runecrafting subcategory=melvorF:Runes, melvorD:runePreservationChance=10, melvorD:potionChargePreservationChance=5, melvorD:skillPreservationChance=25 skill=melvorD:Summoning, melvorD:summoningChargePreservationChance=15, melvorD:flatBasePrimaryProductQuantity=1 skill=melvorD:Fletching category=melvorF:Bolts, melvorD:flatBasePrimaryProductQuantity=10 skill=melvorD:Summoning realm=melvorD:Melvor, melvorD:summoningMaxHit=10, melvorD:flatBaseRandomProductQuantity=2 skill=melvorD:Astrology, melvorD:flatBaseRandomProductQuantity=2 skill=melvorD:Astrology, melvorD:flatBaseRandomProductQuantity=1 skill=melvorD:Woodcutting, melvorD:agilityObstacleCost=-30 realm=melvorD:Melvor, melvorD:townshipBuildingCost=-20, melvorD:gemVeinChance=5, melvorD:agilityPillarCost=-20 realm=melvorD:Melvor, melvorD:foodPreservationChance=5, melvorD:flatHPRegen=1.5, melvorD:ammoPreservationChance=75; conditional none
  melvorItA:Lost_Ring_of_the_Abyss: melvorD:abyssalSkillXP=8; conditional none
  melvorItA:Abyssal_Skilling_Gem: melvorD:abyssalSkillXP=6, melvorD:masteryXP=5 realm=melvorItA:Abyssal, melvorD:skillCostReduction=5 realm=melvorItA:Abyssal, melvorD:flatAdditionalPrimaryProductQuantity=1 realm=melvorItA:Abyssal; conditional none
  melvorD:Aorpheats_Signet_Ring: melvorD:combatLootDoublingChance=-5, melvorD:globalItemDoublingChance=10, melvorD:currencyGain=100 skill=melvorD:Agility, melvorD:currencyGain=100 skill=melvorD:Thieving, melvorD:currencyGain=100 skill=melvorD:Firemaking, melvorD:currencyGainFromCombat=100; conditional none
  melvorItA:Voidtaker_Amulet: melvorD:abyssalSkillXP=3, melvorD:skillCostReduction=5 realm=melvorItA:Abyssal, melvorD:globalItemDoublingChance=-5; conditional none
  melvorD:Clue_Chasers_Insignia: melvorD:offItemChance=10; conditional none
  melvorItA:Abyssal_Hourglass_Upright: melvorD:skillCostReduction=-10 realm=melvorItA:Abyssal, melvorD:flatAdditionalPrimaryProductQuantity=1, melvorD:abyssalSkillXP=6, melvorD:masteryXP=-6 realm=melvorItA:Abyssal, melvorD:skillPreservationChance=-10; conditional none
  melvorItA:Abyssal_Hourglass_Inverted: melvorD:skillCostReduction=10 realm=melvorItA:Abyssal, melvorD:flatAdditionalPrimaryProductQuantity=-1, melvorD:abyssalSkillXP=-6, melvorD:masteryXP=6 realm=melvorItA:Abyssal, melvorD:skillPreservationChance=10; conditional none
  melvorAoD:Candelabra_Lit: melvorD:nonCombatSkillXP=4, melvorD:masteryXP=4 realm=melvorD:Melvor, melvorD:skillPreservationChance=3, melvorD:skillInterval=-3; conditional none
  melvorItA:Abyssal_Herblore_Gloves: no captured effects; conditional ItemCharge/melvorItA:Abyssal_Herblore_Gloves: melvorD:abyssalSkillXP=4 skill=melvorD:Herblore, melvorD:skillCostReduction=5 skill=melvorD:Herblore realm=melvorItA:Abyssal, melvorD:randomHerblorePotionChance=10 realm=melvorItA:Abyssal
  melvorItA:Void_Stabilisation_Potion_IV: melvorD:skillCostReduction=15 skill=melvorD:Herblore realm=melvorItA:Abyssal, melvorD:flatAdditionalPrimaryProductQuantity=1 skill=melvorD:Herblore realm=melvorItA:Abyssal; conditional none
  melvorTotH:Alchemic_Practice_Potion_IV: melvorD:skillItemDoublingChance=25 skill=melvorD:Herblore; conditional none
  melvorF:Herblore_Potion_IV: melvorD:randomHerblorePotionChance=6; conditional none
  melvorF:Summoning_Familiar_Bear: melvorD:skillPreservationChance=5 skill=melvorD:Herblore; conditional none
  melvorTotH:Summoning_Familiar_Owl: melvorD:skillInterval=-5 skill=melvorD:Astrology; conditional none
  melvorItA:Enhanced_Township_Herb_Scroll: melvorD:skillXP=3 skill=melvorD:Herblore, melvorD:abyssalSkillXP=3 skill=melvorD:Herblore, melvorD:randomProductChance=0.2 skill=melvorD:Astrology, melvorD:randomProductChance=0.2 skill=melvorD:Astrology; conditional none
  melvorTotH:Potion_Stirrer: melvorD:potionChargePreservationChance=10, melvorD:flatSkillInterval=-100 skill=melvorD:Herblore; conditional none
  The Secret Glacial Hoard: absent from captured stat registry or requires a separate mode/POI/relic; no inferred effect
  melvorF:Expanded_Knowledge: melvorD:skillInterval=-15 skill=melvorD:Runecrafting, melvorD:skillInterval=-15 skill=melvorD:Herblore, 50,000,000 GP and 0 Slayer Coins
  Qimican: absent from captured stat registry or requires a separate mode/POI/relic; no inferred effect
  Abyssal Agility 10-3: absent from captured stat registry or requires a separate mode/POI/relic; no inferred effect
  melvorItA:Golem_Gloves: melvorD:skillCostReduction=5 realm=melvorItA:Abyssal, melvorD:abyssalSkillXP=13, melvorD:skillInterval=6; conditional none
  Elite Pillar of Expertise: absent from captured stat registry or requires a separate mode/POI/relic; no inferred effect
  944 Hexes Mastered: absent from captured stat registry or requires a separate mode/POI/relic; no inferred effect
  melvorTotH:Harold: melvorD:masteryPoolCap=50, melvorD:skillInterval=-2, melvorD:flatAttackInterval=-100, melvorD:flatMonsterRespawnInterval=-200, melvorD:masteryXP=5, melvorD:currencyGain=5, melvorD:currencyGain=5, melvorD:globalItemDoublingChance=2, melvorD:evasion=5, melvorD:accuracyRating=5, melvorD:minHitBasedOnMaxHit=2, melvorD:runePreservationChance=3, melvorD:ammoPreservationChance=3, melvorD:potionChargePreservationChance=3, melvorD:summoningChargePreservationChance=3
  melvorItA:Zon: melvorD:masteryXP=15, melvorD:skillCostReduction=5 realm=melvorItA:Abyssal, melvorD:flatSkillInterval=-100, melvorD:flatAttackInterval=-100, melvorD:maxHitpoints=3, melvorD:masteryPoolCap=25, melvorD:skillPreservationCap=2, melvorD:flatAdditionalPrimaryProductQuantity=1, melvorD:instantCorruptionChance=25
  The Unyielding Conqueror: absent from captured stat registry or requires a separate mode/POI/relic; no inferred effect
  - **Planner:** Timed routes phase complete; 99: no steps; stops: Restock Garum Herb (melvorD:Garum_Herb): 1 more needed for Herblore: Bird Nest Potion. | 120: no steps; stops: Restock Garum Herb (melvorD:Garum_Herb): 1 more needed for Herblore: Bird Nest Potion.. Focused skill analysis 99: Herblore: Bird Nest Potion (9,000 XP/h, 0.043 h, missing 78 melvorD:Garum_Herb, 156 melvorD:Potato_Seed, 0 GP) | 120: Herblore: Bird Nest Potion (9,000 XP/h, 0.043 h, missing 78 melvorD:Garum_Herb, 156 melvorD:Potato_Seed, 0 GP). These are visible current-stock and next-stretch choices, not forced recipe selections. Timed roadmap phase complete; visible best/runner-up unlocks: none in timed result.
  - Separate analysis: skill:melvorD:Herblore complete.
  - Catalog effects are scoped, gated and may conflict in the same slot. Separate additive lines do not establish a legal combined setup or total duration; unmodeled effects, missing acquisition, duration/charges, mode and action scopes cannot be treated as zero.
  - **coverage:** The complete guide setup has unspecified or expansion-only pieces; captured individual effects are evidence, not a reconstructed loadout or recommendation.
  - **Limits:** Cape blocked: Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Excluded: Ancient Relics.** Mode-specific skill relics are not Standard or Hardcore bonuses; consumable Lesser Relics are separate.
- **Excluded: Abyssal XP, Esmé, Abyssal Octopus/Bear, skill tree, corrupted cost and Master Relic.** There is no Abyssal XP, skill-tree or Abyssal recipe target in the current-supplies, 120 (base methods) or Base Game Cape projection. Melvor-scope gear is tested separately.

### [Agility/Training · revision 77544](https://wiki.melvoridle.com/index.php?title=Agility/Training&oldid=77544)

[agility-training-leveling](../strategies/agility-training-leveling.md). Last updated for 1.2.2; the guide warns it may be out of date.

<a id="agility-training-leveling--base-course"></a>

#### agility-training-leveling:base-course

**Base Game: fill the course, then swap the slow obstacles.** Fill the course through 90; replace Pit Jump, Tree Climb and Raft Drifting at 80 and Tree Hang at 90.

**Inputs:** Paid courses; M50, requirements already met; before/after swaps use identical skill levels and pool.

**Output:** Built course XP/h, GP/h, costs, mastery and visible route. **Code:** current-skill-methods.ts agilityMethods; current-skill-methods.ts currentSkillMethods; skillcape-routes.ts

<!-- evidence agility-training-leveling:base-course 7463d4f0db8a0d5acf72ce8b5ba79c32a954af221dbdf8d1056d6a95960c2092 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** non-combat-skills-completion.md; skill-and-mastery-formulas.md

- **level 1, paid guide course; Farming 60, Woodcutting 80, Firemaking 80, Defence 70, Prayer 70, Cooking 60, Mining 60, Slayer 60, Thieving 60, Agility 1; paid course CargoNet; M50, 1 build(s) each** ([state 554](./part-10.md#state-554); economy; level 1, paid guide course; Farming 60, Woodcutting 80, Firemaking 80, Defence 70, Prayer 70, Cooking 60, Mining 60, Slayer 60, Thieving 60, Agility 1; paid course CargoNet; M50, 1 build(s) each). 3.4 s/lap, 8470.59 XP/h, 6352.94 gross GP/h; recurring inputs none. Current Agility XP modifier 0%, interval 0%.
  - **Planner:** Agility 99 timed complete: route 1538.79 h (1538.79 training, 0 prep): Agility: Built obstacle course → 10, Agility: Built obstacle course → 20, Agility: Built obstacle course → 30, Agility: Built obstacle course → 40, Agility: Built obstacle course → 50, Agility: Built obstacle course → 60, Agility: Built obstacle course → 70, Agility: Built obstacle course → 80, Agility: Built obstacle course → 90, Agility: Built obstacle course → 95, Agility: Built obstacle course → 99; GP: Agility: Built obstacle course 6352.94 GP/h; overall Smithing: Gold Bar; Mastery: no plan returned
  - Quoted prices, not costs already paid: Balance Seesaw level-locked, 150000 GP, 0 SC, none; Mountain Climb level-locked, 500000 GP, 0 SC, Bones × 1000; Tree Balance level-locked, 1000000 GP, 0 SC, none; Spike Jump level-locked, 5000000 GP, 150000 SC, Emerald × 2000; Ice Jump level-locked, 10000000 GP, 0 SC, Crab × 2500, Coal_Ore × 5000, Diamond × 2000; Boulder Move level-locked, 20000000 GP, 0 SC, Dragonite_Bar × 10000, Redwood_Logs × 10000. Affordability and required consecutive tiers are separate. Each previous build discounts item costs 4 percentage points up to 40%; GP and SC are separate. No refunds. Standalone built-course gross GP 6352.94/h.
  - **coverage:** Built-course-only index does not replay sequential construction, M99 penalty transitions or stock consumption. Compare levels separately, not summed projected times.

- **level 10, paid guide course; Farming 60, Woodcutting 80, Firemaking 80, Defence 70, Prayer 70, Cooking 60, Mining 60, Slayer 60, Thieving 60, Agility 10; paid course CargoNet → BalanceBeam; M50, 1 build(s) each** ([state 555](./part-10.md#state-555); economy; level 10, paid guide course; Farming 60, Woodcutting 80, Firemaking 80, Defence 70, Prayer 70, Cooking 60, Mining 60, Slayer 60, Thieving 60, Agility 10; paid course CargoNet → BalanceBeam; M50, 1 build(s) each). 6.8 s/lap, 10260 XP/h, 21705.88 gross GP/h; recurring inputs none. Current Agility XP modifier 2%, interval 0%.
  - **Planner:** Agility 99 timed complete: route 1270.3 h (1270.3 training, 0 prep): Agility: Built obstacle course → 20, Agility: Built obstacle course → 30, Agility: Built obstacle course → 40, Agility: Built obstacle course → 50, Agility: Built obstacle course → 60, Agility: Built obstacle course → 70, Agility: Built obstacle course → 80, Agility: Built obstacle course → 90, Agility: Built obstacle course → 95, Agility: Built obstacle course → 99; GP: Agility: Built obstacle course 21705.88 GP/h; overall Smithing: Gold Bar; Mastery: no plan returned
  - Quoted prices, not costs already paid: Balance Seesaw level-locked, 150000 GP, 0 SC, none; Mountain Climb level-locked, 500000 GP, 0 SC, Bones × 1000; Tree Balance level-locked, 1000000 GP, 0 SC, none; Spike Jump level-locked, 5000000 GP, 150000 SC, Emerald × 2000; Ice Jump level-locked, 10000000 GP, 0 SC, Crab × 2500, Coal_Ore × 5000, Diamond × 2000; Boulder Move level-locked, 20000000 GP, 0 SC, Dragonite_Bar × 10000, Redwood_Logs × 10000. Affordability and required consecutive tiers are separate. Each previous build discounts item costs 4 percentage points up to 40%; GP and SC are separate. No refunds. Standalone built-course gross GP 21705.88/h.
  - **coverage:** Built-course-only index does not replay sequential construction, M99 penalty transitions or stock consumption. Compare levels separately, not summed projected times.

- **level 20, paid guide course; Farming 60, Woodcutting 80, Firemaking 80, Defence 70, Prayer 70, Cooking 60, Mining 60, Slayer 60, Thieving 60, Agility 20; paid course CargoNet → BalanceBeam → PitJump; M50, 1 build(s) each** ([state 556](./part-10.md#state-556); economy; level 20, paid guide course; Farming 60, Woodcutting 80, Firemaking 80, Defence 70, Prayer 70, Cooking 60, Mining 60, Slayer 60, Thieving 60, Agility 20; paid course CargoNet → BalanceBeam → PitJump; M50, 1 build(s) each). 10.2 s/lap, 19962.35 XP/h, 22941.18 gross GP/h; recurring inputs none. Current Agility XP modifier 1%, interval 0%.
  - **Planner:** Agility 99 timed complete: route 652.73 h (652.73 training, 0 prep): Agility: Built obstacle course → 30, Agility: Built obstacle course → 40, Agility: Built obstacle course → 50, Agility: Built obstacle course → 60, Agility: Built obstacle course → 70, Agility: Built obstacle course → 80, Agility: Built obstacle course → 90, Agility: Built obstacle course → 95, Agility: Built obstacle course → 99; GP: Agility: Built obstacle course 22941.18 GP/h; overall Smithing: Gold Bar; Mastery: no plan returned
  - Quoted prices, not costs already paid: Balance Seesaw level-eligible, 150000 GP, 0 SC, none; Mountain Climb level-locked, 500000 GP, 0 SC, Bones × 1000; Tree Balance level-locked, 1000000 GP, 0 SC, none; Spike Jump level-locked, 5000000 GP, 150000 SC, Emerald × 2000; Ice Jump level-locked, 10000000 GP, 0 SC, Crab × 2500, Coal_Ore × 5000, Diamond × 2000; Boulder Move level-locked, 20000000 GP, 0 SC, Dragonite_Bar × 10000, Redwood_Logs × 10000. Affordability and required consecutive tiers are separate. Each previous build discounts item costs 4 percentage points up to 40%; GP and SC are separate. No refunds. Standalone built-course gross GP 22941.18/h.
  - **coverage:** Built-course-only index does not replay sequential construction, M99 penalty transitions or stock consumption. Compare levels separately, not summed projected times.

- **level 30, paid guide course; Farming 60, Woodcutting 80, Firemaking 80, Defence 70, Prayer 70, Cooking 60, Mining 60, Slayer 60, Thieving 60, Agility 30; paid course CargoNet → BalanceBeam → PitJump → GapJump; M50, 1 build(s) each** ([state 557](./part-10.md#state-557); economy; level 30, paid guide course; Farming 60, Woodcutting 80, Firemaking 80, Defence 70, Prayer 70, Cooking 60, Mining 60, Slayer 60, Thieving 60, Agility 30; paid course CargoNet → BalanceBeam → PitJump → GapJump; M50, 1 build(s) each). 15.3 s/lap, 24715.29 XP/h, 26117.65 gross GP/h; recurring inputs none. Current Agility XP modifier 1%, interval 0%.
  - **Planner:** Agility 99 timed complete: route 526.84 h (526.84 training, 0 prep): Agility: Built obstacle course → 40, Agility: Built obstacle course → 50, Agility: Built obstacle course → 60, Agility: Built obstacle course → 70, Agility: Built obstacle course → 80, Agility: Built obstacle course → 90, Agility: Built obstacle course → 95, Agility: Built obstacle course → 99; GP: Agility: Built obstacle course 26117.65 GP/h; overall Smithing: Gold Bar; Mastery: no plan returned
  - Quoted prices, not costs already paid: Balance Seesaw level-eligible, 150000 GP, 0 SC, none; Mountain Climb level-locked, 500000 GP, 0 SC, Bones × 1000; Tree Balance level-locked, 1000000 GP, 0 SC, none; Spike Jump level-locked, 5000000 GP, 150000 SC, Emerald × 2000; Ice Jump level-locked, 10000000 GP, 0 SC, Crab × 2500, Coal_Ore × 5000, Diamond × 2000; Boulder Move level-locked, 20000000 GP, 0 SC, Dragonite_Bar × 10000, Redwood_Logs × 10000. Affordability and required consecutive tiers are separate. Each previous build discounts item costs 4 percentage points up to 40%; GP and SC are separate. No refunds. Standalone built-course gross GP 26117.65/h.
  - **coverage:** Built-course-only index does not replay sequential construction, M99 penalty transitions or stock consumption. Compare levels separately, not summed projected times.

- **level 40, paid guide course; Farming 60, Woodcutting 80, Firemaking 80, Defence 70, Prayer 70, Cooking 60, Mining 60, Slayer 60, Thieving 60, Agility 40; paid course CargoNet → BalanceBeam → PitJump → GapJump → TreeClimb; M50, 1 build(s) each** ([state 558](./part-10.md#state-558); economy; level 40, paid guide course; Farming 60, Woodcutting 80, Firemaking 80, Defence 70, Prayer 70, Cooking 60, Mining 60, Slayer 60, Thieving 60, Agility 40; paid course CargoNet → BalanceBeam → PitJump → GapJump → TreeClimb; M50, 1 build(s) each). 19.55 s/lap, 28615.86 XP/h, 37565.22 gross GP/h; recurring inputs none. Current Agility XP modifier 5%, interval 0%.
  - **Planner:** Agility 99 timed complete: route 454.2 h (454.2 training, 0 prep): Agility: Built obstacle course → 50, Agility: Built obstacle course → 60, Agility: Built obstacle course → 70, Agility: Built obstacle course → 80, Agility: Built obstacle course → 90, Agility: Built obstacle course → 95, Agility: Built obstacle course → 99; GP: Agility: Built obstacle course 37565.22 GP/h; overall Smithing: Gold Bar; Mastery: no plan returned
  - Quoted prices, not costs already paid: Balance Seesaw level-eligible, 150000 GP, 0 SC, none; Mountain Climb level-eligible, 500000 GP, 0 SC, Bones × 1000; Tree Balance level-locked, 1000000 GP, 0 SC, none; Spike Jump level-locked, 5000000 GP, 150000 SC, Emerald × 2000; Ice Jump level-locked, 10000000 GP, 0 SC, Crab × 2500, Coal_Ore × 5000, Diamond × 2000; Boulder Move level-locked, 20000000 GP, 0 SC, Dragonite_Bar × 10000, Redwood_Logs × 10000. Affordability and required consecutive tiers are separate. Each previous build discounts item costs 4 percentage points up to 40%; GP and SC are separate. No refunds. Standalone built-course gross GP 37565.22/h.
  - **coverage:** Built-course-only index does not replay sequential construction, M99 penalty transitions or stock consumption. Compare levels separately, not summed projected times.

- **level 50, paid guide course; Farming 60, Woodcutting 80, Firemaking 80, Defence 70, Prayer 70, Cooking 60, Mining 60, Slayer 60, Thieving 60, Agility 50; paid course CargoNet → BalanceBeam → PitJump → GapJump → TreeClimb → RaftDrifting; M50, 1 build(s) each** ([state 559](./part-10.md#state-559); economy; level 50, paid guide course; Farming 60, Woodcutting 80, Firemaking 80, Defence 70, Prayer 70, Cooking 60, Mining 60, Slayer 60, Thieving 60, Agility 50; paid course CargoNet → BalanceBeam → PitJump → GapJump → TreeClimb → RaftDrifting; M50, 1 build(s) each). 25.5 s/lap, 33797.65 XP/h, 64658.82 gross GP/h; recurring inputs none. Current Agility XP modifier 5%, interval 0%.
  - **Planner:** Agility 99 timed complete: route 382.66 h (382.66 training, 0 prep): Agility: Built obstacle course → 60, Agility: Built obstacle course → 70, Agility: Built obstacle course → 80, Agility: Built obstacle course → 90, Agility: Built obstacle course → 95, Agility: Built obstacle course → 99; GP: Agility: Built obstacle course 64658.82 GP/h; overall Smithing: Gold Bar; Mastery: no plan returned
  - Quoted prices, not costs already paid: Balance Seesaw level-eligible, 150000 GP, 0 SC, none; Mountain Climb level-eligible, 500000 GP, 0 SC, Bones × 1000; Tree Balance level-eligible, 1000000 GP, 0 SC, none; Spike Jump level-locked, 5000000 GP, 150000 SC, Emerald × 2000; Ice Jump level-locked, 10000000 GP, 0 SC, Crab × 2500, Coal_Ore × 5000, Diamond × 2000; Boulder Move level-locked, 20000000 GP, 0 SC, Dragonite_Bar × 10000, Redwood_Logs × 10000. Affordability and required consecutive tiers are separate. Each previous build discounts item costs 4 percentage points up to 40%; GP and SC are separate. No refunds. Standalone built-course gross GP 64658.82/h.
  - **coverage:** Built-course-only index does not replay sequential construction, M99 penalty transitions or stock consumption. Compare levels separately, not summed projected times.

- **level 60, paid guide course; Farming 60, Woodcutting 80, Firemaking 80, Defence 70, Prayer 70, Cooking 60, Mining 60, Slayer 60, Thieving 60, Agility 60; paid course CargoNet → BalanceBeam → PitJump → GapJump → TreeClimb → RaftDrifting → HeatTrap; M50, 1 build(s) each** ([state 560](./part-10.md#state-560); economy; level 60, paid guide course; Farming 60, Woodcutting 80, Firemaking 80, Defence 70, Prayer 70, Cooking 60, Mining 60, Slayer 60, Thieving 60, Agility 60; paid course CargoNet → BalanceBeam → PitJump → GapJump → TreeClimb → RaftDrifting → HeatTrap; M50, 1 build(s) each). 29.75 s/lap, 45995.29 XP/h, 161183.19 gross GP/h; recurring inputs none. Current Agility XP modifier 5%, interval 0%.
  - **Planner:** Agility 99 timed complete: route 277.44 h (277.44 training, 0 prep): Agility: Built obstacle course → 70, Agility: Built obstacle course → 80, Agility: Built obstacle course → 90, Agility: Built obstacle course → 95, Agility: Built obstacle course → 99; GP: Agility: Built obstacle course 161183.19 GP/h; overall Agility: Built obstacle course; Mastery: no plan returned
  - Quoted prices, not costs already paid: Balance Seesaw level-eligible, 150000 GP, 0 SC, none; Mountain Climb level-eligible, 500000 GP, 0 SC, Bones × 1000; Tree Balance level-eligible, 1000000 GP, 0 SC, none; Spike Jump level-locked, 5000000 GP, 150000 SC, Emerald × 2000; Ice Jump level-locked, 10000000 GP, 0 SC, Crab × 2500, Coal_Ore × 5000, Diamond × 2000; Boulder Move level-locked, 20000000 GP, 0 SC, Dragonite_Bar × 10000, Redwood_Logs × 10000. Affordability and required consecutive tiers are separate. Each previous build discounts item costs 4 percentage points up to 40%; GP and SC are separate. No refunds. Standalone built-course gross GP 161183.19/h.
  - **coverage:** Built-course-only index does not replay sequential construction, M99 penalty transitions or stock consumption. Compare levels separately, not summed projected times.

- **level 70, paid guide course; Farming 60, Woodcutting 80, Firemaking 80, Defence 70, Prayer 70, Cooking 60, Mining 60, Slayer 60, Thieving 60, Agility 70; paid course CargoNet → BalanceBeam → PitJump → GapJump → TreeClimb → RaftDrifting → HeatTrap → TreeHang; M50, 1 build(s) each** ([state 561](./part-10.md#state-561); economy; level 70, paid guide course; Farming 60, Woodcutting 80, Firemaking 80, Defence 70, Prayer 70, Cooking 60, Mining 60, Slayer 60, Thieving 60, Agility 70; paid course CargoNet → BalanceBeam → PitJump → GapJump → TreeClimb → RaftDrifting → HeatTrap → TreeHang; M50, 1 build(s) each). 36.55 s/lap, 55288.32 XP/h, 370538.99 gross GP/h; recurring inputs none. Current Agility XP modifier -1%, interval 0%.
  - **Planner:** Agility 99 timed complete: route 222.42 h (222.42 training, 0 prep): Agility: Built obstacle course → 80, Agility: Built obstacle course → 90, Agility: Built obstacle course → 95, Agility: Built obstacle course → 99; GP: Agility: Built obstacle course 370538.99 GP/h; overall Agility: Built obstacle course; Mastery: no plan returned
  - Quoted prices, not costs already paid: Balance Seesaw level-eligible, 150000 GP, 0 SC, none; Mountain Climb level-eligible, 500000 GP, 0 SC, Bones × 1000; Tree Balance level-eligible, 1000000 GP, 0 SC, none; Spike Jump level-eligible, 5000000 GP, 150000 SC, Emerald × 2000; Ice Jump level-locked, 10000000 GP, 0 SC, Crab × 2500, Coal_Ore × 5000, Diamond × 2000; Boulder Move level-locked, 20000000 GP, 0 SC, Dragonite_Bar × 10000, Redwood_Logs × 10000. Affordability and required consecutive tiers are separate. Each previous build discounts item costs 4 percentage points up to 40%; GP and SC are separate. No refunds. Standalone built-course gross GP 370538.99/h.
  - **coverage:** Built-course-only index does not replay sequential construction, M99 penalty transitions or stock consumption. Compare levels separately, not summed projected times.

- **80 before swaps; Farming 60, Woodcutting 80, Firemaking 80, Defence 70, Prayer 70, Cooking 60, Mining 60, Slayer 60, Thieving 60, Agility 80; paid course CargoNet → BalanceBeam → PitJump → GapJump → TreeClimb → RaftDrifting → HeatTrap → TreeHang → IceJump; M50, 1 build(s) each** ([state 562](./part-10.md#state-562); economy; 80 before swaps; Farming 60, Woodcutting 80, Firemaking 80, Defence 70, Prayer 70, Cooking 60, Mining 60, Slayer 60, Thieving 60, Agility 80; paid course CargoNet → BalanceBeam → PitJump → GapJump → TreeClimb → RaftDrifting → HeatTrap → TreeHang → IceJump; M50, 1 build(s) each). 41.65 s/lap, 75472.94 XP/h, 672115.25 gross GP/h; recurring inputs none. Current Agility XP modifier -1%, interval 0%.
  - **Planner:** Agility 99 timed complete: route 146.4 h (146.4 training, 0 prep): Agility: Built obstacle course → 90, Agility: Built obstacle course → 95, Agility: Built obstacle course → 99; GP: Agility: Built obstacle course 672115.25 GP/h; overall Agility: Built obstacle course; Mastery: no plan returned
  - Quoted prices, not costs already paid: Balance Seesaw level-eligible, 150000 GP, 0 SC, none; Mountain Climb level-eligible, 500000 GP, 0 SC, Bones × 1000; Tree Balance level-eligible, 1000000 GP, 0 SC, none; Spike Jump level-eligible, 5000000 GP, 150000 SC, Emerald × 2000; Ice Jump level-eligible, 10000000 GP, 0 SC, Crab × 2400, Coal_Ore × 4800, Diamond × 1920; Boulder Move level-locked, 20000000 GP, 0 SC, Dragonite_Bar × 10000, Redwood_Logs × 10000. Affordability and required consecutive tiers are separate. Each previous build discounts item costs 4 percentage points up to 40%; GP and SC are separate. No refunds. Standalone built-course gross GP 672115.25/h.
  - **coverage:** Built-course-only index does not replay sequential construction, M99 penalty transitions or stock consumption. Compare levels separately, not summed projected times.

- **80 after swaps; Farming 60, Woodcutting 80, Firemaking 80, Defence 70, Prayer 70, Cooking 60, Mining 60, Slayer 60, Thieving 60, Agility 80; paid course CargoNet → BalanceBeam → BalanceSeesaw → GapJump → MountainClimb → TreeBalance → HeatTrap → TreeHang → IceJump; M50, 1 build(s) each** ([state 563](./part-10.md#state-563); economy; 80 after swaps; Farming 60, Woodcutting 80, Firemaking 80, Defence 70, Prayer 70, Cooking 60, Mining 60, Slayer 60, Thieving 60, Agility 80; paid course CargoNet → BalanceBeam → BalanceSeesaw → GapJump → MountainClimb → TreeBalance → HeatTrap → TreeHang → IceJump; M50, 1 build(s) each). 37.05 s/lap, 72198.22 XP/h, 926574.9 gross GP/h; recurring inputs none. Current Agility XP modifier -14%, interval -24%.
  - **Planner:** Agility 99 timed complete: route 153.04 h (153.04 training, 0 prep): Agility: Built obstacle course → 90, Agility: Built obstacle course → 95, Agility: Built obstacle course → 99; GP: Agility: Built obstacle course 926574.9 GP/h; overall Agility: Built obstacle course; Mastery: no plan returned
  - Quoted prices, not costs already paid: Balance Seesaw level-eligible, 150000 GP, 0 SC, none; Mountain Climb level-eligible, 500000 GP, 0 SC, Bones × 960; Tree Balance level-eligible, 1000000 GP, 0 SC, none; Spike Jump level-eligible, 5000000 GP, 150000 SC, Emerald × 2000; Ice Jump level-eligible, 10000000 GP, 0 SC, Crab × 2400, Coal_Ore × 4800, Diamond × 1920; Boulder Move level-locked, 20000000 GP, 0 SC, Dragonite_Bar × 10000, Redwood_Logs × 10000. Affordability and required consecutive tiers are separate. Each previous build discounts item costs 4 percentage points up to 40%; GP and SC are separate. No refunds. Standalone built-course gross GP 926574.9/h.
  - **coverage:** Built-course-only index does not replay sequential construction, M99 penalty transitions or stock consumption. Compare levels separately, not summed projected times.

- **90 before Spike Jump; Farming 60, Woodcutting 99, Firemaking 99, Defence 70, Prayer 70, Cooking 60, Mining 60, Slayer 60, Thieving 60, Agility 90; paid course CargoNet → BalanceBeam → BalanceSeesaw → GapJump → MountainClimb → TreeBalance → HeatTrap → TreeHang → IceJump → BoulderMove; M50, 1 build(s) each** ([state 564](./part-10.md#state-564); economy; 90 before Spike Jump; Farming 60, Woodcutting 99, Firemaking 99, Defence 70, Prayer 70, Cooking 60, Mining 60, Slayer 60, Thieving 60, Agility 90; paid course CargoNet → BalanceBeam → BalanceSeesaw → GapJump → MountainClimb → TreeBalance → HeatTrap → TreeHang → IceJump → BoulderMove; M50, 1 build(s) each). 45.55 s/lap, 96788.23 XP/h, 1057396.27 gross GP/h; recurring inputs none. Current Agility XP modifier -14%, interval -24%.
  - **Planner:** Agility 99 timed complete: route 79.43 h (79.43 training, 0 prep): Agility: Built obstacle course → 95, Agility: Built obstacle course → 99; GP: Agility: Built obstacle course 1057396.27 GP/h; overall Agility: Built obstacle course; Mastery: no plan returned
  - Quoted prices, not costs already paid: Balance Seesaw level-eligible, 150000 GP, 0 SC, none; Mountain Climb level-eligible, 500000 GP, 0 SC, Bones × 960; Tree Balance level-eligible, 1000000 GP, 0 SC, none; Spike Jump level-eligible, 5000000 GP, 150000 SC, Emerald × 2000; Ice Jump level-eligible, 10000000 GP, 0 SC, Crab × 2400, Coal_Ore × 4800, Diamond × 1920; Boulder Move level-eligible, 20000000 GP, 0 SC, Dragonite_Bar × 9600, Redwood_Logs × 9600. Affordability and required consecutive tiers are separate. Each previous build discounts item costs 4 percentage points up to 40%; GP and SC are separate. No refunds. Standalone built-course gross GP 1057396.27/h.
  - **coverage:** Built-course-only index does not replay sequential construction, M99 penalty transitions or stock consumption. Compare levels separately, not summed projected times.

- **90 after Spike Jump; Farming 60, Woodcutting 99, Firemaking 99, Defence 70, Prayer 70, Cooking 60, Mining 60, Slayer 60, Thieving 60, Agility 90; paid course CargoNet → BalanceBeam → BalanceSeesaw → GapJump → MountainClimb → TreeBalance → HeatTrap → SpikeJump → IceJump → BoulderMove; M50, 1 build(s) each** ([state 565](./part-10.md#state-565); economy; 90 after Spike Jump; Farming 60, Woodcutting 99, Firemaking 99, Defence 70, Prayer 70, Cooking 60, Mining 60, Slayer 60, Thieving 60, Agility 90; paid course CargoNet → BalanceBeam → BalanceSeesaw → GapJump → MountainClimb → TreeBalance → HeatTrap → SpikeJump → IceJump → BoulderMove; M50, 1 build(s) each). 45.55 s/lap, 99178.22 XP/h, 1051942.92 gross GP/h; recurring inputs none. Current Agility XP modifier -8%, interval -24%.
  - **Planner:** Agility 99 timed complete: route 77.52 h (77.52 training, 0 prep): Agility: Built obstacle course → 95, Agility: Built obstacle course → 99; GP: Agility: Built obstacle course 1051942.92 GP/h; overall Agility: Built obstacle course; Mastery: no plan returned
  - Quoted prices, not costs already paid: Balance Seesaw level-eligible, 150000 GP, 0 SC, none; Mountain Climb level-eligible, 500000 GP, 0 SC, Bones × 960; Tree Balance level-eligible, 1000000 GP, 0 SC, none; Spike Jump level-eligible, 5000000 GP, 150000 SC, Emerald × 1920; Ice Jump level-eligible, 10000000 GP, 0 SC, Crab × 2400, Coal_Ore × 4800, Diamond × 1920; Boulder Move level-eligible, 20000000 GP, 0 SC, Dragonite_Bar × 9600, Redwood_Logs × 9600. Affordability and required consecutive tiers are separate. Each previous build discounts item costs 4 percentage points up to 40%; GP and SC are separate. No refunds. Standalone built-course gross GP 1051942.92/h.
  - **coverage:** Built-course-only index does not replay sequential construction, M99 penalty transitions or stock consumption. Compare levels separately, not summed projected times.

<a id="agility-training-leveling--build-costs"></a>

#### agility-training-leveling:build-costs

**Base Game: fill the course, then swap the slow obstacles.** Course has material, GP and Slayer Coin costs and repeated builds can lower item cost.

**Inputs:** Level 80, M80, zero pool; compare zero and ten previous builds.

**Output:** Live build prices and bank recommendation. **Code:** game-adapter.ts getObstacleBuildCosts; advice/bank-slot.ts computeBankSlotAdvice

<!-- evidence agility-training-leveling:build-costs 63b6e57db6312cc8763b6708bd7c8672e3865dd623b72e39051a5587af9a5d0b -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** non-combat-skills-completion.md; skill-and-mastery-formulas.md; bank-and-progression.md

- **0 previous builds; Farming 60, Woodcutting 80, Firemaking 80, Defence 70, Prayer 70, Cooking 60, Mining 60, Slayer 60, Thieving 60, Agility 80; paid course CargoNet → BalanceBeam → BalanceSeesaw → GapJump → MountainClimb → TreeBalance → HeatTrap → TreeHang → IceJump; M80, 0 build(s) each; Agility pool 0%** ([state 566](./part-10.md#state-566); economy; 0 previous builds; Farming 60, Woodcutting 80, Firemaking 80, Defence 70, Prayer 70, Cooking 60, Mining 60, Slayer 60, Thieving 60, Agility 80; paid course CargoNet → BalanceBeam → BalanceSeesaw → GapJump → MountainClimb → TreeBalance → HeatTrap → TreeHang → IceJump; M80, 0 build(s) each; Agility pool 0%). 31.6 s/lap, 84650.13 XP/h, 1086379.75 gross GP/h; recurring inputs none. Current Agility XP modifier -14%, interval -24%.
  - **Planner:** Agility 99 timed complete: route 130.53 h (130.53 training, 0 prep): Agility: Built obstacle course → 90, Agility: Built obstacle course → 95, Agility: Built obstacle course → 99; GP: Agility: Built obstacle course 1086379.75 GP/h; overall Agility: Built obstacle course; Mastery: no plan returned
  - Quoted prices, not costs already paid: Balance Seesaw level-eligible, 135000 GP, 0 SC, none; Mountain Climb level-eligible, 450000 GP, 0 SC, Bones × 900; Tree Balance level-eligible, 900000 GP, 0 SC, none; Spike Jump level-eligible, 5000000 GP, 150000 SC, Emerald × 2000; Ice Jump level-eligible, 9000000 GP, 0 SC, Crab × 2250, Coal_Ore × 4500, Diamond × 1800; Boulder Move level-locked, 20000000 GP, 0 SC, Dragonite_Bar × 10000, Redwood_Logs × 10000. Affordability and required consecutive tiers are separate. Each previous build discounts item costs 4 percentage points up to 40%; GP and SC are separate. No refunds. Standalone built-course gross GP 1086379.75/h.
  - **coverage:** Built-course-only index does not replay sequential construction, M99 penalty transitions or stock consumption. Compare levels separately, not summed projected times.

- **10 previous builds; Farming 60, Woodcutting 80, Firemaking 80, Defence 70, Prayer 70, Cooking 60, Mining 60, Slayer 60, Thieving 60, Agility 80; paid course CargoNet → BalanceBeam → BalanceSeesaw → GapJump → MountainClimb → TreeBalance → HeatTrap → TreeHang → IceJump; M80, 10 build(s) each; Agility pool 0%** ([state 567](./part-10.md#state-567); economy; 10 previous builds; Farming 60, Woodcutting 80, Firemaking 80, Defence 70, Prayer 70, Cooking 60, Mining 60, Slayer 60, Thieving 60, Agility 80; paid course CargoNet → BalanceBeam → BalanceSeesaw → GapJump → MountainClimb → TreeBalance → HeatTrap → TreeHang → IceJump; M80, 10 build(s) each; Agility pool 0%). 31.6 s/lap, 84650.13 XP/h, 1086379.75 gross GP/h; recurring inputs none. Current Agility XP modifier -14%, interval -24%.
  - **Planner:** Agility 99 timed complete: route 130.53 h (130.53 training, 0 prep): Agility: Built obstacle course → 90, Agility: Built obstacle course → 95, Agility: Built obstacle course → 99; GP: Agility: Built obstacle course 1086379.75 GP/h; overall Agility: Built obstacle course; Mastery: no plan returned
  - Quoted prices, not costs already paid: Balance Seesaw level-eligible, 135000 GP, 0 SC, none; Mountain Climb level-eligible, 450000 GP, 0 SC, Bones × 500; Tree Balance level-eligible, 900000 GP, 0 SC, none; Spike Jump level-eligible, 5000000 GP, 150000 SC, Emerald × 2000; Ice Jump level-eligible, 9000000 GP, 0 SC, Crab × 1250, Coal_Ore × 2500, Diamond × 1000; Boulder Move level-locked, 20000000 GP, 0 SC, Dragonite_Bar × 10000, Redwood_Logs × 10000. Affordability and required consecutive tiers are separate. Each previous build discounts item costs 4 percentage points up to 40%; GP and SC are separate. No refunds. Standalone built-course gross GP 1086379.75/h.
  - **coverage:** Built-course-only index does not replay sequential construction, M99 penalty transitions or stock consumption. Compare levels separately, not summed projected times.

<a id="agility-training-leveling--xp-gp"></a>

#### agility-training-leveling:xp-gp

**Leveling boosters: XP, time and GP.** Trade global XP for GP using Book of Scholars or Fine Coinpurse; interval and GP equipment change courses.

**Inputs:** Same conditional paid level 90 course, M50; same shield slot, no acquisition credited.

**Output:** Built course XP/h and GP/h and normal visible recommendations. **Code:** agility.ts agilityCourseRate; current-skill-methods.ts currentSkillMethods; skillcape-routes.ts

<!-- evidence agility-training-leveling:xp-gp a33e689601cedea8038ad2bf3adb7f19f37fc5b979d74bf5c81c8c408fb2f88a -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** non-combat-skills-completion.md; skill-and-mastery-formulas.md; gp-modifiers.md; potion-consumption.md

**Not modeled:** Expansion obstacles, capes and Eagle are not base course actions; production and ownership of their consumables are not free.

- **no shield; Farming 60, Woodcutting 99, Firemaking 99, Defence 70, Prayer 70, Cooking 60, Mining 60, Slayer 60, Thieving 60, Agility 90; paid course CargoNet → BalanceBeam → BalanceSeesaw → GapJump → MountainClimb → TreeBalance → HeatTrap → SpikeJump → IceJump → BoulderMove; M50, 1 build(s) each** ([state 565](./part-10.md#state-565); economy; no shield; Farming 60, Woodcutting 99, Firemaking 99, Defence 70, Prayer 70, Cooking 60, Mining 60, Slayer 60, Thieving 60, Agility 90; paid course CargoNet → BalanceBeam → BalanceSeesaw → GapJump → MountainClimb → TreeBalance → HeatTrap → SpikeJump → IceJump → BoulderMove; M50, 1 build(s) each). 45.55 s/lap, 99178.22 XP/h, 1051942.92 gross GP/h; recurring inputs none. Current Agility XP modifier -8%, interval -24%.
  - **Planner:** Agility 99 timed complete: route 77.52 h (77.52 training, 0 prep): Agility: Built obstacle course → 95, Agility: Built obstacle course → 99; GP: Agility: Built obstacle course 1051942.92 GP/h; overall Agility: Built obstacle course; Mastery: no plan returned
  - Quoted prices, not costs already paid: Balance Seesaw level-eligible, 150000 GP, 0 SC, none; Mountain Climb level-eligible, 500000 GP, 0 SC, Bones × 960; Tree Balance level-eligible, 1000000 GP, 0 SC, none; Spike Jump level-eligible, 5000000 GP, 150000 SC, Emerald × 1920; Ice Jump level-eligible, 10000000 GP, 0 SC, Crab × 2400, Coal_Ore × 4800, Diamond × 1920; Boulder Move level-eligible, 20000000 GP, 0 SC, Dragonite_Bar × 9600, Redwood_Logs × 9600. Affordability and required consecutive tiers are separate. Each previous build discounts item costs 4 percentage points up to 40%; GP and SC are separate. No refunds. Standalone built-course gross GP 1051942.92/h.
  - **coverage:** Built-course-only index does not replay sequential construction, M99 penalty transitions or stock consumption. Compare levels separately, not summed projected times.

- **Book of Scholars; Farming 60, Woodcutting 99, Firemaking 99, Defence 70, Prayer 70, Cooking 60, Mining 60, Slayer 60, Thieving 60, Agility 90; paid course CargoNet → BalanceBeam → BalanceSeesaw → GapJump → MountainClimb → TreeBalance → HeatTrap → SpikeJump → IceJump → BoulderMove; M50, 1 build(s) each; Shield: Book_Of_Scholars** ([state 568](./part-10.md#state-568); economy; Book of Scholars; Farming 60, Woodcutting 99, Firemaking 99, Defence 70, Prayer 70, Cooking 60, Mining 60, Slayer 60, Thieving 60, Agility 90; paid course CargoNet → BalanceBeam → BalanceSeesaw → GapJump → MountainClimb → TreeBalance → HeatTrap → SpikeJump → IceJump → BoulderMove; M50, 1 build(s) each; Shield: Book_Of_Scholars). 45.55 s/lap, 102412.29 XP/h, 918138.31 gross GP/h; recurring inputs none. Current Agility XP modifier -5%, interval -24%.
  - **Planner:** Agility 99 timed complete: route 75.08 h (75.08 training, 0 prep): Agility: Built obstacle course → 95, Agility: Built obstacle course → 99; GP: Agility: Built obstacle course 918138.31 GP/h; overall Agility: Built obstacle course; Mastery: no plan returned
  - Quoted prices, not costs already paid: Balance Seesaw level-eligible, 150000 GP, 0 SC, none; Mountain Climb level-eligible, 500000 GP, 0 SC, Bones × 960; Tree Balance level-eligible, 1000000 GP, 0 SC, none; Spike Jump level-eligible, 5000000 GP, 150000 SC, Emerald × 1920; Ice Jump level-eligible, 10000000 GP, 0 SC, Crab × 2400, Coal_Ore × 4800, Diamond × 1920; Boulder Move level-eligible, 20000000 GP, 0 SC, Dragonite_Bar × 9600, Redwood_Logs × 9600. Affordability and required consecutive tiers are separate. Each previous build discounts item costs 4 percentage points up to 40%; GP and SC are separate. No refunds. Standalone built-course gross GP 918138.31/h.
  - **coverage:** Built-course-only index does not replay sequential construction, M99 penalty transitions or stock consumption. Compare levels separately, not summed projected times.

- **Fine Coinpurse; Farming 60, Woodcutting 99, Firemaking 99, Defence 70, Prayer 70, Cooking 60, Mining 60, Slayer 60, Thieving 60, Agility 90; paid course CargoNet → BalanceBeam → BalanceSeesaw → GapJump → MountainClimb → TreeBalance → HeatTrap → SpikeJump → IceJump → BoulderMove; M50, 1 build(s) each; Shield: Fine_Coinpurse** ([state 569](./part-10.md#state-569); economy; Fine Coinpurse; Farming 60, Woodcutting 99, Firemaking 99, Defence 70, Prayer 70, Cooking 60, Mining 60, Slayer 60, Thieving 60, Agility 90; paid course CargoNet → BalanceBeam → BalanceSeesaw → GapJump → MountainClimb → TreeBalance → HeatTrap → SpikeJump → IceJump → BoulderMove; M50, 1 build(s) each; Shield: Fine_Coinpurse). 45.55 s/lap, 99178.22 XP/h, 1140935.24 gross GP/h; recurring inputs none. Current Agility XP modifier -8%, interval -24%.
  - **Planner:** Agility 99 timed complete: route 77.52 h (77.52 training, 0 prep): Agility: Built obstacle course → 95, Agility: Built obstacle course → 99; GP: Agility: Built obstacle course 1140935.24 GP/h; overall Agility: Built obstacle course; Mastery: no plan returned
  - Quoted prices, not costs already paid: Balance Seesaw level-eligible, 150000 GP, 0 SC, none; Mountain Climb level-eligible, 500000 GP, 0 SC, Bones × 960; Tree Balance level-eligible, 1000000 GP, 0 SC, none; Spike Jump level-eligible, 5000000 GP, 150000 SC, Emerald × 1920; Ice Jump level-eligible, 10000000 GP, 0 SC, Crab × 2400, Coal_Ore × 4800, Diamond × 1920; Boulder Move level-eligible, 20000000 GP, 0 SC, Dragonite_Bar × 9600, Redwood_Logs × 9600. Affordability and required consecutive tiers are separate. Each previous build discounts item costs 4 percentage points up to 40%; GP and SC are separate. No refunds. Standalone built-course gross GP 1140935.24/h.
  - **coverage:** Built-course-only index does not replay sequential construction, M99 penalty transitions or stock consumption. Compare levels separately, not summed projected times.

- **Aorpheats ring; Farming 60, Woodcutting 99, Firemaking 99, Defence 70, Prayer 70, Cooking 60, Mining 60, Slayer 60, Thieving 60, Agility 90; paid course CargoNet → BalanceBeam → BalanceSeesaw → GapJump → MountainClimb → TreeBalance → HeatTrap → SpikeJump → IceJump → BoulderMove; M50, 1 build(s) each; Ring: Aorpheats_Signet_Ring** ([state 570](./part-10.md#state-570); economy; Aorpheats ring; Farming 60, Woodcutting 99, Firemaking 99, Defence 70, Prayer 70, Cooking 60, Mining 60, Slayer 60, Thieving 60, Agility 90; paid course CargoNet → BalanceBeam → BalanceSeesaw → GapJump → MountainClimb → TreeBalance → HeatTrap → SpikeJump → IceJump → BoulderMove; M50, 1 build(s) each; Ring: Aorpheats_Signet_Ring). 45.55 s/lap, 99178.22 XP/h, 1943683.86 gross GP/h; recurring inputs none. Current Agility XP modifier -8%, interval -24%.
  - **Planner:** Agility 99 timed complete: route 77.52 h (77.52 training, 0 prep): Agility: Built obstacle course → 95, Agility: Built obstacle course → 99; GP: Agility: Built obstacle course 1943683.86 GP/h; overall Agility: Built obstacle course; Mastery: no plan returned
  - Quoted prices, not costs already paid: Balance Seesaw level-eligible, 150000 GP, 0 SC, none; Mountain Climb level-eligible, 500000 GP, 0 SC, Bones × 960; Tree Balance level-eligible, 1000000 GP, 0 SC, none; Spike Jump level-eligible, 5000000 GP, 150000 SC, Emerald × 1920; Ice Jump level-eligible, 10000000 GP, 0 SC, Crab × 2400, Coal_Ore × 4800, Diamond × 1920; Boulder Move level-eligible, 20000000 GP, 0 SC, Dragonite_Bar × 9600, Redwood_Logs × 9600. Affordability and required consecutive tiers are separate. Each previous build discounts item costs 4 percentage points up to 40%; GP and SC are separate. No refunds. Standalone built-course gross GP 1943683.86/h.
  - **coverage:** Built-course-only index does not replay sequential construction, M99 penalty transitions or stock consumption. Compare levels separately, not summed projected times.

- **Performance Enhancing IV, Herblore 62 recipe M90; Farming 60, Woodcutting 99, Firemaking 99, Defence 70, Prayer 70, Cooking 60, Mining 60, Slayer 60, Thieving 60, Agility 90, Herblore 62; paid course CargoNet → BalanceBeam → BalanceSeesaw → GapJump → MountainClimb → TreeBalance → HeatTrap → SpikeJump → IceJump → BoulderMove; M50, 1 build(s) each; Herblore mastery: Performance_Enhancing_Potion × 90; active Performance_Enhancing_Potion_IV, one charge** ([state 571](./part-10.md#state-571); economy; Performance Enhancing IV, Herblore 62 recipe M90; Farming 60, Woodcutting 99, Firemaking 99, Defence 70, Prayer 70, Cooking 60, Mining 60, Slayer 60, Thieving 60, Agility 90, Herblore 62; paid course CargoNet → BalanceBeam → BalanceSeesaw → GapJump → MountainClimb → TreeBalance → HeatTrap → SpikeJump → IceJump → BoulderMove; M50, 1 build(s) each; Herblore mastery: Performance_Enhancing_Potion × 90; active Performance_Enhancing_Potion_IV, one charge). 36.6 s/lap, 123430.82 XP/h, 1309180.33 gross GP/h; recurring inputs Performance_Enhancing_Potion_IV × 0.2. Current Agility XP modifier -8%, interval -36%.
  - **Planner:** Agility 99 timed complete: blocked: Restock Performance Enhancing Potion IV (melvorF:Performance_Enhancing_Potion_IV): 1 more needed for Agility: Built obstacle course.; prefix 0 h (0 training, 0 prep): no training step; GP: no Agility pick; overall Smithing: Gold Bar; Mastery: no plan returned
  - Quoted prices, not costs already paid: Balance Seesaw level-eligible, 150000 GP, 0 SC, none; Mountain Climb level-eligible, 500000 GP, 0 SC, Bones × 960; Tree Balance level-eligible, 1000000 GP, 0 SC, none; Spike Jump level-eligible, 5000000 GP, 150000 SC, Emerald × 1920; Ice Jump level-eligible, 10000000 GP, 0 SC, Crab × 2400, Coal_Ore × 4800, Diamond × 1920; Boulder Move level-eligible, 20000000 GP, 0 SC, Dragonite_Bar × 9600, Redwood_Logs × 9600. Affordability and required consecutive tiers are separate. Each previous build discounts item costs 4 percentage points up to 40%; GP and SC are separate. No refunds. Standalone built-course gross GP 1309180.33/h.
  - **coverage:** Built-course-only index does not replay sequential construction, M99 penalty transitions or stock consumption. Compare levels separately, not summed projected times.

<a id="agility-training-leveling--pillar-bank"></a>

#### agility-training-leveling:pillar-bank

**Leveling boosters: XP, time and GP.** Pillar of Generosity gives global GP and bank capacity, but selecting it displaces another active pillar.

**Inputs:** Level 99 and full paid course, identical M50 setup; compare no pillar, paid Skilling pillar and paid Generosity pillar. Acquisition and previous build sunk costs are not included.

**Output:** Bank capacity, source readiness, built-course XP/GP and visible recommendations. **Code:** agility.ts agilityCourseRate; advice/bank-slot.ts computeBankSlotAdvice

<!-- evidence agility-training-leveling:pillar-bank ffbec9aac843a859e6d94db98352840a8585189c0af61470a92346d7552f1bba -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** non-combat-skills-completion.md; skill-and-mastery-formulas.md; bank-and-progression.md

**Not modeled:** Elite Endowment versus Expertise requires the unmodeled ToTH 15-tier course, and Abyssal Sloth requires an unmodeled Abyssal course. No free pillar switch or claimed acquisition time.

- **no pillar; Farming 60, Woodcutting 99, Firemaking 99, Defence 70, Prayer 70, Cooking 60, Mining 60, Slayer 60, Thieving 60, Agility 99; paid course CargoNet → BalanceBeam → BalanceSeesaw → GapJump → MountainClimb → TreeBalance → HeatTrap → SpikeJump → IceJump → BoulderMove; M50, 1 build(s) each** ([state 572](./part-10.md#state-572); economy; no pillar; Farming 60, Woodcutting 99, Firemaking 99, Defence 70, Prayer 70, Cooking 60, Mining 60, Slayer 60, Thieving 60, Agility 99; paid course CargoNet → BalanceBeam → BalanceSeesaw → GapJump → MountainClimb → TreeBalance → HeatTrap → SpikeJump → IceJump → BoulderMove; M50, 1 build(s) each). 45.55 s/lap, 99178.22 XP/h, 1051942.92 gross GP/h; recurring inputs none. Current Agility XP modifier -8%, interval -24%.
  - **Planner:** Agility 99 timed complete: already reached; GP: Agility: Built obstacle course 1051942.92 GP/h; overall Agility: Built obstacle course; Mastery: no plan returned
  - Quoted prices, not costs already paid: Balance Seesaw level-eligible, 150000 GP, 0 SC, none; Mountain Climb level-eligible, 500000 GP, 0 SC, Bones × 960; Tree Balance level-eligible, 1000000 GP, 0 SC, none; Spike Jump level-eligible, 5000000 GP, 150000 SC, Emerald × 1920; Ice Jump level-eligible, 10000000 GP, 0 SC, Crab × 2400, Coal_Ore × 4800, Diamond × 1920; Boulder Move level-eligible, 20000000 GP, 0 SC, Dragonite_Bar × 9600, Redwood_Logs × 9600. Affordability and required consecutive tiers are separate. Each previous build discounts item costs 4 percentage points up to 40%; GP and SC are separate. No refunds. Standalone built-course gross GP 1051942.92/h. Bank: next Shop: Extra Bank Slot (34 GP); 0 modifier slots; PillarofGenerosity +10 unpriced (Lv 99/99 Agility · 25.0M/50M GP · 0/5k Gold · 0/5k Silver); ElitePillarOfEndowment +50 unpriced (Lv 99/120 Agility · 25.0M/250M GP · 0/10k Carrion Logs · 0/10k Divinite Bars)
  - **coverage:** Built-course-only index does not replay sequential construction, M99 penalty transitions or stock consumption. Compare levels separately, not summed projected times.

- **already paid Pillar of Skilling; Farming 60, Woodcutting 99, Firemaking 99, Defence 70, Prayer 70, Cooking 60, Mining 60, Slayer 60, Thieving 60, Agility 99; paid course CargoNet → BalanceBeam → BalanceSeesaw → GapJump → MountainClimb → TreeBalance → HeatTrap → SpikeJump → IceJump → BoulderMove; M50, 1 build(s) each; PillarofSkilling** ([state 573](./part-10.md#state-573); economy; already paid Pillar of Skilling; Farming 60, Woodcutting 99, Firemaking 99, Defence 70, Prayer 70, Cooking 60, Mining 60, Slayer 60, Thieving 60, Agility 99; paid course CargoNet → BalanceBeam → BalanceSeesaw → GapJump → MountainClimb → TreeBalance → HeatTrap → SpikeJump → IceJump → BoulderMove; M50, 1 build(s) each; PillarofSkilling). 45.55 s/lap, 99178.22 XP/h, 1051942.92 gross GP/h; recurring inputs none. Current Agility XP modifier -8%, interval -24%.
  - **Planner:** Agility 99 timed complete: already reached; GP: Agility: Built obstacle course 1051942.92 GP/h; overall Agility: Built obstacle course; Mastery: no plan returned
  - Quoted prices, not costs already paid: Balance Seesaw level-eligible, 150000 GP, 0 SC, none; Mountain Climb level-eligible, 500000 GP, 0 SC, Bones × 960; Tree Balance level-eligible, 1000000 GP, 0 SC, none; Spike Jump level-eligible, 5000000 GP, 150000 SC, Emerald × 1920; Ice Jump level-eligible, 10000000 GP, 0 SC, Crab × 2400, Coal_Ore × 4800, Diamond × 1920; Boulder Move level-eligible, 20000000 GP, 0 SC, Dragonite_Bar × 9600, Redwood_Logs × 9600. Affordability and required consecutive tiers are separate. Each previous build discounts item costs 4 percentage points up to 40%; GP and SC are separate. No refunds. Standalone built-course gross GP 1051942.92/h. Bank: next Shop: Extra Bank Slot (34 GP); 0 modifier slots; PillarofGenerosity +10 unpriced (Lv 99/99 Agility · 25.0M/50M GP · 0/5k Gold · 0/5k Silver); ElitePillarOfEndowment +50 unpriced (Lv 99/120 Agility · 25.0M/250M GP · 0/10k Carrion Logs · 0/10k Divinite Bars)
  - **coverage:** Built-course-only index does not replay sequential construction, M99 penalty transitions or stock consumption. Compare levels separately, not summed projected times.

- **already paid Pillar of Generosity; Farming 60, Woodcutting 99, Firemaking 99, Defence 70, Prayer 70, Cooking 60, Mining 60, Slayer 60, Thieving 60, Agility 99; paid course CargoNet → BalanceBeam → BalanceSeesaw → GapJump → MountainClimb → TreeBalance → HeatTrap → SpikeJump → IceJump → BoulderMove; M50, 1 build(s) each; PillarofGenerosity** ([state 574](./part-10.md#state-574); economy; already paid Pillar of Generosity; Farming 60, Woodcutting 99, Firemaking 99, Defence 70, Prayer 70, Cooking 60, Mining 60, Slayer 60, Thieving 60, Agility 99; paid course CargoNet → BalanceBeam → BalanceSeesaw → GapJump → MountainClimb → TreeBalance → HeatTrap → SpikeJump → IceJump → BoulderMove; M50, 1 build(s) each; PillarofGenerosity). 45.55 s/lap, 99178.22 XP/h, 1140935.24 gross GP/h; recurring inputs none. Current Agility XP modifier -8%, interval -24%.
  - **Planner:** Agility 99 timed complete: already reached; GP: Agility: Built obstacle course 1140935.24 GP/h; overall Agility: Built obstacle course; Mastery: no plan returned
  - Quoted prices, not costs already paid: Balance Seesaw level-eligible, 150000 GP, 0 SC, none; Mountain Climb level-eligible, 500000 GP, 0 SC, Bones × 960; Tree Balance level-eligible, 1000000 GP, 0 SC, none; Spike Jump level-eligible, 5000000 GP, 150000 SC, Emerald × 1920; Ice Jump level-eligible, 10000000 GP, 0 SC, Crab × 2400, Coal_Ore × 4800, Diamond × 1920; Boulder Move level-eligible, 20000000 GP, 0 SC, Dragonite_Bar × 9600, Redwood_Logs × 9600. Affordability and required consecutive tiers are separate. Each previous build discounts item costs 4 percentage points up to 40%; GP and SC are separate. No refunds. Standalone built-course gross GP 1140935.24/h. Bank: next Shop: Extra Bank Slot (34 GP); 10 modifier slots; ElitePillarOfEndowment +50 unpriced (Lv 99/120 Agility · 25.0M/250M GP · 0/10k Carrion Logs · 0/10k Divinite Bars); PillarofGenerosity +10 claimed (Active in Agility course)
  - **coverage:** Built-course-only index does not replay sequential construction, M99 penalty transitions or stock consumption. Compare levels separately, not summed projected times.

<a id="agility-training-leveling--toth-course"></a>

#### agility-training-leveling:toth-course

**Throne of the Herald: levels 100–118; Level 118–120 alternatives.** Build Forest Maze, Forest Jog, Cave Trap and Freezing Climb, then choose Mountain Trail for XP, Waterfall Crossing for combat or Lava Trail for pillar access.

**Inputs:** Other-skill prerequisites, build GP/SC and materials are charged.

**Output:** Level 100–120 route, mastery and combat safety. **Code:** current-skill-methods.ts currentSkillMethods; skillcape-routes.ts

<!-- evidence agility-training-leveling:toth-course e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855 -->

**Evidence:** completion-speedups-and-unlocks.md; non-combat-skills-completion.md

**Not modeled:** Committed catalog only has base-game obstacles, no ToTH course action, build requirements or simulated 100–120 lap; virtual Agility level is capped at 99. Captured modifier effects alone cannot produce the missing route or safety estimate.

[agility-training-mastery](../strategies/agility-training-mastery.md). Last updated for 1.2.2; the guide warns it may be out of date.

<a id="agility-training-mastery--penalties"></a>

#### agility-training-mastery:penalties

**Reduce interval to earn Mastery Tokens faster.** Obstacle mastery 99 halves negative obstacle modifiers; courses require consecutive tiers.

**Inputs:** Three paired combat-checkpoint states reproduce the requested M98/M99 controls and invalid missing tier 2, without claiming unmodeled historical construction prerequisites.

**Output:** Agility XP, GP modifier, raw prayer-source effects, built-lap eligibility and visible choices. **Code:** save/modifiers.ts collectActiveModifiers; current-skill-methods.ts agilityMethods; current-skill-methods.ts currentSkillMethods; skillcape-routes.ts

<!-- evidence agility-training-mastery:penalties 8ab188a28256a53274c3dfabaddd8a8b4eb1d918c5ef392b0eb657445242031d -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Before correction (separate measurement):** Combat with Agility 99, ten obstacles and Pillar of Generosity. Pit Jump, Cliff Balance and Cave Maze at mastery 98 and 99 both gave −4 Agility XP percentage points and +2 / −1 Prayer cost respectively. Removing slot 1 still retained nine obstacles and the pillar, +13% GP and −7% Agility XP. Do not rely on hypothetical unlock or pillar build times across gaps. [Agility](../non-combat-skills-completion.md).

**Evidence:** non-combat-skills-completion.md; skill-and-mastery-formulas.md

- **Combat checkpoint with Agility XP 13034432 and paid specified ten-tier Melvor course, Generosity pillar, build counts 1. Pit Jump, Cliff Balance, Cave Maze mastery XP 11805607 (M98); other obstacle mastery inherited. Consecutive slots 0–9. The checkpoint retains its original other-skill levels and inventory; historical construction prerequisites are not asserted.** ([state 575](./part-10.md#state-575); combat; Combat checkpoint with Agility XP 13034432 and paid specified ten-tier Melvor course, Generosity pillar, build counts 1. Pit Jump, Cliff Balance, Cave Maze mastery XP 11805607 (M98); other obstacle mastery inherited. Consecutive slots 0–9. The checkpoint retains its original other-skill levels and inventory; historical construction prerequisites are not asserted.). Agility XP modifier -7%; global GP modifier 13%; obstacle modifier sources agility:melvorF:CargoNet: currencyGain 3; agility:melvorF:PitJump: skillXP 3; agility:melvorF:PitJump: skillXP -4 (Agility); agility:melvorF:CliffBalance: flatPrayerPointCost 2; agility:melvorF:WaterTrap: skillXP -6; agility:melvorF:CaveMaze: flatPrayerPointCost -1. The collected list is raw adapter input; it is not evidence that the game applied M99 negative-halving.
  - **Planner:** Agility 99 timed complete: already reached; GP: Agility: Built obstacle course 467017.24 GP/h; overall Agility: Built obstacle course; Mastery: no plan returned
  - Built lap 69.6 s, 61043.28 Agility XP/h, 467017.24 GP/h; obstacles Cargo Net, Rope Jump, Pit Jump, Gap Jump, Cliff Balance, Tree Hop, Water Trap, Spike Jump, Cave Maze, Boulder Move. Negative Cliff Balance prayer cost versus beneficial Cave Maze prayer effect must be checked separately from Pit Jump XP and global GP. A gap course is intentionally invalid, so a generated lap is not proof of player eligibility.
  - **evidence:** Compare 98/99 and gap with independent game mechanics evidence. Raw modifiers in save reconstruction do not themselves demonstrate that source-specific halving or course legality is honored.

- **Combat checkpoint with Agility XP 13034432 and paid specified ten-tier Melvor course, Generosity pillar, build counts 1. Pit Jump, Cliff Balance, Cave Maze mastery XP 13034432 (M99); other obstacle mastery inherited. Consecutive slots 0–9. The checkpoint retains its original other-skill levels and inventory; historical construction prerequisites are not asserted.** ([state 576](./part-10.md#state-576); combat; Combat checkpoint with Agility XP 13034432 and paid specified ten-tier Melvor course, Generosity pillar, build counts 1. Pit Jump, Cliff Balance, Cave Maze mastery XP 13034432 (M99); other obstacle mastery inherited. Consecutive slots 0–9. The checkpoint retains its original other-skill levels and inventory; historical construction prerequisites are not asserted.). Agility XP modifier -5%; global GP modifier 13%; obstacle modifier sources agility:melvorF:CargoNet: currencyGain 3; agility:melvorF:PitJump: skillXP 3; agility:melvorF:PitJump: skillXP -2 (Agility); agility:melvorF:CliffBalance: flatPrayerPointCost 1; agility:melvorF:WaterTrap: skillXP -6; agility:melvorF:CaveMaze: flatPrayerPointCost -1. The collected list is raw adapter input; it is not evidence that the game applied M99 negative-halving.
  - **Planner:** Agility 99 timed complete: already reached; GP: Agility: Built obstacle course 467017.24 GP/h; overall Agility: Built obstacle course; Mastery: no plan returned
  - Built lap 69.6 s, 62356.03 Agility XP/h, 467017.24 GP/h; obstacles Cargo Net, Rope Jump, Pit Jump, Gap Jump, Cliff Balance, Tree Hop, Water Trap, Spike Jump, Cave Maze, Boulder Move. Negative Cliff Balance prayer cost versus beneficial Cave Maze prayer effect must be checked separately from Pit Jump XP and global GP. A gap course is intentionally invalid, so a generated lap is not proof of player eligibility.
  - **evidence:** Compare 98/99 and gap with independent game mechanics evidence. Raw modifiers in save reconstruction do not themselves demonstrate that source-specific halving or course legality is honored.

- **Combat checkpoint with Agility XP 13034432 and paid specified ten-tier Melvor course, Generosity pillar, build counts 1. Pit Jump, Cliff Balance, Cave Maze mastery XP 13034432 (M99); other obstacle mastery inherited. Delete tier-2 Rope Jump to create an invalid course gap. The checkpoint retains its original other-skill levels and inventory; historical construction prerequisites are not asserted.** ([state 577](./part-10.md#state-577); combat; Combat checkpoint with Agility XP 13034432 and paid specified ten-tier Melvor course, Generosity pillar, build counts 1. Pit Jump, Cliff Balance, Cave Maze mastery XP 13034432 (M99); other obstacle mastery inherited. Delete tier-2 Rope Jump to create an invalid course gap. The checkpoint retains its original other-skill levels and inventory; historical construction prerequisites are not asserted.). Agility XP modifier 0%; global GP modifier 3%; obstacle modifier sources agility:melvorF:CargoNet: currencyGain 3. The collected list is raw adapter input; it is not evidence that the game applied M99 negative-halving.
  - **Planner:** Agility 99 timed complete: already reached; GP: Agility: Built obstacle course 5400 GP/h; overall Mining: Copper (Gem Gloves); Mastery: no plan returned
  - Built lap 4 s, 7200 Agility XP/h, 5400 GP/h; obstacles Cargo Net. Negative Cliff Balance prayer cost versus beneficial Cave Maze prayer effect must be checked separately from Pit Jump XP and global GP. A gap course is intentionally invalid, so a generated lap is not proof of player eligibility.
  - **evidence:** Compare 98/99 and gap with independent game mechanics evidence. Raw modifiers in save reconstruction do not themselves demonstrate that source-specific halving or course legality is honored.

<a id="agility-training-mastery--tokens"></a>

#### agility-training-mastery:tokens

**Reduce interval to earn Mastery Tokens faster.** Run fast obstacles and spend pool on slow ones, first to M90 and then M99; shorten the course after expansion tiers are complete.

**Inputs:** Paid level-99 guide course with 95% pool; compare obstacles currently at M90 and M99.

**Output:** Token pool rate and action-level mastery diagnostics. **Code:** mastery-sim.ts simulateSkillMastery; rates.ts masteryTokenPoolXpPerAction

<!-- evidence agility-training-mastery:tokens 8ba55a0d17ef2582651f0981d6862fd205bf97c9738cc7348b01f9c06ac7d202 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** non-combat-skills-completion.md; skill-and-mastery-formulas.md

- **level 99 guide course, all built obstacles at M90 and 95% pool; Farming 60, Woodcutting 99, Firemaking 99, Defence 70, Prayer 70, Cooking 60, Mining 60, Slayer 60, Thieving 60, Agility 99; paid course CargoNet → BalanceBeam → BalanceSeesaw → GapJump → MountainClimb → TreeBalance → HeatTrap → SpikeJump → IceJump → BoulderMove; M90, 1 build(s) each; Agility pool 95%** ([state 578](./part-10.md#state-578); economy; level 99 guide course, all built obstacles at M90 and 95% pool; Farming 60, Woodcutting 99, Firemaking 99, Defence 70, Prayer 70, Cooking 60, Mining 60, Slayer 60, Thieving 60, Agility 99; paid course CargoNet → BalanceBeam → BalanceSeesaw → GapJump → MountainClimb → TreeBalance → HeatTrap → SpikeJump → IceJump → BoulderMove; M90, 1 build(s) each; Agility pool 95%). 36.6 s/lap, 10 token rolls/lap; expected 0.2871% of base pool/h from tokens only. Ordinary pool income is additional. Guide figures 2.5–3.4% and ~6.7% require its unspecified late-game setup.
  - **Planner:** Mastery: no plan returned
  - Single-action diagnostic, forced to 99 each: fast slots: unfinished, Agility mastery: changing obstacles and spending pool XP on a course are not priced.; 0 active h, 0 gather h; pool: Keep the pool above 10% and spend the excess.; global mastery slot: unfinished, Agility mastery: changing obstacles and spending pool XP on a course are not priced.; 0 active h, 0 gather h; pool: Keep the pool above 10% and spend the excess.. This is not a legal full-course order or the guide's pool-to-90 strategy.
  - **coverage:** Base-only mastery simulator does not enforce consecutive tiers, rebuilding costs or replay guide pool spending and shortening; no full-course winner inferred.

- **level 99 guide course, all built obstacles at M99 and 95% pool; Farming 60, Woodcutting 99, Firemaking 99, Defence 70, Prayer 70, Cooking 60, Mining 60, Slayer 60, Thieving 60, Agility 99; paid course CargoNet → BalanceBeam → BalanceSeesaw → GapJump → MountainClimb → TreeBalance → HeatTrap → SpikeJump → IceJump → BoulderMove; M99, 1 build(s) each; Agility pool 95%** ([state 579](./part-10.md#state-579); economy; level 99 guide course, all built obstacles at M99 and 95% pool; Farming 60, Woodcutting 99, Firemaking 99, Defence 70, Prayer 70, Cooking 60, Mining 60, Slayer 60, Thieving 60, Agility 99; paid course CargoNet → BalanceBeam → BalanceSeesaw → GapJump → MountainClimb → TreeBalance → HeatTrap → SpikeJump → IceJump → BoulderMove; M99, 1 build(s) each; Agility pool 95%). 36.6 s/lap, 10 token rolls/lap; expected 0.2871% of base pool/h from tokens only. Ordinary pool income is additional. Guide figures 2.5–3.4% and ~6.7% require its unspecified late-game setup.
  - **Planner:** Mastery: no plan returned
  - Single-action diagnostic, forced to 99 each: fast slots: unfinished, Agility mastery: changing obstacles and spending pool XP on a course are not priced.; 0 active h, 0 gather h; pool: Keep the pool above 10% and spend the excess.; global mastery slot: unfinished, Agility mastery: changing obstacles and spending pool XP on a course are not priced.; 0 active h, 0 gather h; pool: Keep the pool above 10% and spend the excess.. This is not a legal full-course order or the guide's pool-to-90 strategy.
  - **coverage:** Base-only mastery simulator does not enforce consecutive tiers, rebuilding costs or replay guide pool spending and shortening; no full-course winner inferred.

<a id="agility-training-mastery--direct"></a>

#### agility-training-mastery:direct

**Direct mastery bonuses instead of token throughput.** Compare Traps Potion, Eagle + Devil and Tree Climb against interval/token throughput.

**Inputs:** Same legal full course; guide estimates about +20% mastery but supplies no separate build.

**Output:** Supplied full-course mastery and token rates. **Code:** mastery-sim.ts simulateSkillMastery; rates.ts masteryTokenPoolXpPerAction

<!-- evidence agility-training-mastery:direct e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855 -->

**Evidence:** non-combat-skills-completion.md; skill-and-mastery-formulas.md; summoning.md

**Not modeled:** Guide omits complete direct-mastery build; ToTH synergy and recipes are absent from the base catalog. The base mastery simulator does not simulate course cadence or pool-to-90 order. An invented +20% modifier would not reproduce the recipe, charges or opportunity cost.

### [Agility/Abyssal Training · revision 86429](https://wiki.melvoridle.com/index.php?title=Agility/Abyssal_Training&oldid=86429)

[agility-abyssal-training](../strategies/agility-abyssal-training.md). Version not stated; marked incomplete (training and skill tree).

<a id="agility-abyssal-training--equipment"></a>

#### agility-abyssal-training:equipment

**Equipment for faster Abyssal courses.** Compare Performance Enhancing IV, Eagle, Stamina Pouch, Hourglass orientation and shared interval equipment.

**Inputs:** Guide setup is conditional on owning the expansion, prerequisites and mode; not a universal base-game route.

**Output:** Supported visible base-effect and bank comparisons or explicit unsupported transition. **Code:** save/modifiers.ts collectActiveModifiers; current-skill-methods.ts currentSkillMethods; skillcape-routes.ts; advice/bank-slot.ts computeBankSlotAdvice

<!-- evidence agility-abyssal-training:equipment f8514d9bd743b45d25795ad936680bf220733d6c381a478e2aa5e26b1ba9e47b -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** non-combat-skills-completion.md; skill-and-mastery-formulas.md; bank-and-progression.md

**Not modeled:** Into the Abyss action and progression catalogs are not modeled in the Base Cape estimator; cannot compute AXP, AP costs, Abyssal mastery, skill-tree unlocks, charges or the sequence. Current Melvor component probes show shared effects only, not Abyssal rates. Eagle, Stamina Pouch and Hourglass compete for specific slots; guide gives no complete course or acquisition costs.

- **Astrology 70 shared baseline; Astrology 70** ([state 580](./part-10.md#state-580); fresh; Astrology 70 shared baseline; Astrology 70). Astrology 70: eligible 8; Astrology: Ko 73200 XP/h, 3 s, Stardust × 0.05, Golden_Stardust × 0.02 per action, inputs none; Astrology: Arachi 63600 XP/h, 3 s, Stardust × 0.05, Golden_Stardust × 0.02 per action, inputs none. Current mastery all 1.
  - **Planner:** Astrology 99 timed complete: route 136.5 h (136.5 training, 0 prep): Astrology: Ko → 80, Astrology: Tellus → 90, Astrology: Hyden → 95, Astrology: Qimican → 99; Mastery: no plan returned; Bank: next Shop: Extra Bank Slot (34 GP); 0 modifier slots; bankSpace +10 unpriced (Lv 70/110 Astrology · Mastery 1/60 · 0/50 Golden Stardust (0/5 bought))
  - self-supply: 3 active + 0 passive s, 61 XP incl. prep, 0 GP up front, idle; saved stock: 3 active + 0 passive s, 61 XP incl. prep, 0 GP up front, idle. These are at the present checkpoint, not a summed 1–99 route. Stardust and Golden Stardust are products; potion replacement and ingredients must be sourced.
  - **coverage:** The action catalog includes base constellations only; ToTH 100–120 constellation actions and route progression are absent, even if their purchased modifiers are captured.

- **Astrology 70 with already obtained Candelabra; Astrology 70; Consumable: Candelabra_Lit** ([state 581](./part-10.md#state-581); fresh; Astrology 70 with already obtained Candelabra; Astrology 70; Consumable: Candelabra_Lit). Astrology 70: eligible 8; Astrology: Ko 73200 XP/h, 3 s, Stardust × 0.05, Golden_Stardust × 0.02 per action, inputs none; Astrology: Arachi 63600 XP/h, 3 s, Stardust × 0.05, Golden_Stardust × 0.02 per action, inputs none. Current mastery all 1.
  - **Planner:** Astrology 99 timed complete: route 136.5 h (136.5 training, 0 prep): Astrology: Ko → 80, Astrology: Tellus → 90, Astrology: Hyden → 95, Astrology: Qimican → 99; Mastery: no plan returned; Bank: next Shop: Extra Bank Slot (34 GP); 0 modifier slots; bankSpace +10 unpriced (Lv 70/110 Astrology · Mastery 1/60 · 0/50 Golden Stardust (0/5 bought))
  - self-supply: 3 active + 0 passive s, 61 XP incl. prep, 0 GP up front, idle; saved stock: 3 active + 0 passive s, 61 XP incl. prep, 0 GP up front, idle. These are at the present checkpoint, not a summed 1–99 route. Stardust and Golden Stardust are products; potion replacement and ingredients must be sourced.
  - **coverage:** The action catalog includes base constellations only; ToTH 100–120 constellation actions and route progression are absent, even if their purchased modifiers are captured.

- **Astrology 70 with already obtained Golem Gloves; Astrology 70; Gloves: Golem_Gloves** ([state 582](./part-10.md#state-582); fresh; Astrology 70 with already obtained Golem Gloves; Astrology 70; Gloves: Golem_Gloves). Astrology 70: eligible 8; Astrology: Ko 69714.29 XP/h, 3.15 s, Stardust × 0.05, Golden_Stardust × 0.02 per action, inputs none; Astrology: Arachi 60571.43 XP/h, 3.15 s, Stardust × 0.05, Golden_Stardust × 0.02 per action, inputs none. Current mastery all 1.
  - **Planner:** Astrology 99 timed complete: route 143.33 h (143.33 training, 0 prep): Astrology: Ko → 80, Astrology: Tellus → 90, Astrology: Hyden → 95, Astrology: Qimican → 99; Mastery: no plan returned; Bank: next Shop: Extra Bank Slot (34 GP); 0 modifier slots; bankSpace +10 unpriced (Lv 70/110 Astrology · Mastery 1/60 · 0/50 Golden Stardust (0/5 bought))
  - self-supply: 3.15 active + 0 passive s, 61 XP incl. prep, 0 GP up front, idle; saved stock: 3.15 active + 0 passive s, 61 XP incl. prep, 0 GP up front, idle. These are at the present checkpoint, not a summed 1–99 route. Stardust and Golden Stardust are products; potion replacement and ingredients must be sourced.
  - **coverage:** The action catalog includes base constellations only; ToTH 100–120 constellation actions and route progression are absent, even if their purchased modifiers are captured.

- **Astrology 70 with already obtained Zon; Astrology 70; melvorItA:Zon** ([state 583](./part-10.md#state-583); fresh; Astrology 70 with already obtained Zon; Astrology 70; melvorItA:Zon). Astrology 70: eligible 8; Astrology: Ko 75724.14 XP/h, 2.9 s, Stardust × 0.05, Golden_Stardust × 0.02 per action, inputs none; Astrology: Arachi 65793.1 XP/h, 2.9 s, Stardust × 0.05, Golden_Stardust × 0.02 per action, inputs none. Current mastery all 1.
  - **Planner:** Astrology 99 timed complete: route 131.95 h (131.95 training, 0 prep): Astrology: Ko → 80, Astrology: Tellus → 90, Astrology: Hyden → 95, Astrology: Qimican → 99; Mastery: no plan returned; Bank: next Shop: Extra Bank Slot (34 GP); 0 modifier slots; bankSpace +10 unpriced (Lv 70/110 Astrology · Mastery 1/60 · 0/50 Golden Stardust (0/5 bought))
  - self-supply: 2.9 active + 0 passive s, 61 XP incl. prep, 0 GP up front, idle; saved stock: 2.9 active + 0 passive s, 61 XP incl. prep, 0 GP up front, idle. These are at the present checkpoint, not a summed 1–99 route. Stardust and Golden Stardust are products; potion replacement and ingredients must be sourced.
  - **coverage:** The action catalog includes base constellations only; ToTH 100–120 constellation actions and route progression are absent, even if their purchased modifiers are captured.

<a id="agility-abyssal-training--tree"></a>

#### agility-abyssal-training:tree

**Agility XP or shared Abyssal XP.** Compare Tier 4-1 and 9-2 Agility speed/XP versus 4-2 and 9-3 global AXP; account for 2-2 maximum-hit penalty.

**Inputs:** Guide setup is conditional on owning the expansion, prerequisites and mode; not a universal base-game route.

**Output:** Supported visible base-effect and bank comparisons or explicit unsupported transition. **Code:** save/modifiers.ts collectActiveModifiers; current-skill-methods.ts currentSkillMethods; skillcape-routes.ts; advice/bank-slot.ts computeBankSlotAdvice

<!-- evidence agility-abyssal-training:tree b9b53e32d2ab8ef0e554922e71f06f40b8bd1904acf53e9e3151e6b891868c70 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** non-combat-skills-completion.md; skill-and-mastery-formulas.md; bank-and-progression.md

**Not modeled:** Into the Abyss action and progression catalogs are not modeled in the Base Cape estimator; cannot compute AXP, AP costs, Abyssal mastery, skill-tree unlocks, charges or the sequence. Current Melvor component probes show shared effects only, not Abyssal rates. The parser captures Abyssal courses but the modifier adapter applies only Melvor course; realm-scoped AXP cannot be credited to a Melvor goal. Sloth Obelisk bank is displayed where available.

- **economy** ([state 2](./part-10.md#state-2); economy). Bank: next Shop: Extra Bank Slot (34 GP); 0 modifier slots; PillarofGenerosity +10 unpriced (Lv 1/99 Agility · 25.0M/50M GP · 0/5k Gold · 0/5k Silver); ElitePillarOfEndowment +50 unpriced (Lv 1/120 Agility · 25.0M/250M GP · 0/10k Carrion Logs · 0/10k Divinite Bars); SlothObelisk +50 unpriced (0/250M AP · 0/30k Voidia Logs · 0/30k Netherite Bars); bankSpace +10 unpriced (Lv 1/110 Astrology · Mastery 1/60 · 0/50 Golden Stardust (0/5 bought))
  - **Planner:** Astrology 99 timed complete: route 149.88 h (149.88 training, 0 prep): Astrology: Deedree → 10, Astrology: Iridan → 20, Astrology: Ameria → 30, Astrology: Terra → 40, Astrology: Vale → 45, Astrology: Vale → 50, Astrology: Syllia → 60, Astrology: Arachi → 70, Astrology: Ko → 80, Astrology: Tellus → 90, Astrology: Hyden → 95, Astrology: Qimican → 99; Agility 99 timed complete: blocked: No modeled Agility training method at Level 1.; prefix 0 h (0 training, 0 prep): no training step
  - Rosaniya requires Astrology 110, M60 and Golden Stardust 50/100/200/400/800 for successive +10-slot ranks. Generosity gives +10 and competes with another base pillar; Endowment gives +50 and competes with Elite Expertise. Sloth is an Abyssal pillar, AP priced. Bank ranking uses heuristics and cannot price loss of other active pillar bonuses or full acquisition.
  - **coverage:** Expansion constellation and pillar acquisition are absent from base action planning; a +10 rank after spending its dust is not free.

### [Summoning/Training · revision 85336](https://wiki.melvoridle.com/index.php?title=Summoning/Training&oldid=85336)

[summoning-training](../strategies/summoning-training.md). Last updated for 1.1.2; the guide warns it may be out of date.

<a id="summoning-training--marks"></a>

#### summoning-training:marks

**Unlock marks and make the first batch.** Unlock a mark, craft once before later marks, and equip its familiar while finding later marks.

**Inputs:** Ent tier-1 source Woodcutting, before/after first craft; active method only, equipment already supplied.

**Output:** Mark probability, first craft, supply and pet choice. **Code:** rates.ts markDiscoveryChancePct; pets-sim.ts markFarm; current-skill-methods.ts currentSkillMethods; skillcape-routes.ts

<!-- evidence summoning-training:marks ae3232eb775001eb45f80c99e3078ea36d17069424c4cc80e16f7ee32323e045 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** non-combat-skills-completion.md; summoning.md

- **Summoning 5; Ent first mark, one mark before tablet discovery; Summoning 5; marks Ent × 1; tablet discovered for counts >1; bank Normal_Logs × 500, Summoning_Shard_Green × 500** ([state 584](./part-10.md#state-584); fresh; Summoning 5; Ent first mark, one mark before tablet discovery; Summoning 5; marks Ent × 1; tablet discovered for counts >1; bank Normal_Logs × 500, Summoning_Shard_Green × 500). Ent 1 marks, tablet not yet discovered; Woodcutting: Normal Tree 3 s raw action; expected 13.33 min/mark without familiar versus 5.33 min equipped, active cycle only. Guide's tier-1 20/10 min are older estimates; v1.3.1 equipped multiplier is 2.5, not 2. Tablet-use XP at Ent level 1 is 2.73/tablet before skill XP modifiers.
  - **Planner:** Summoning 99 timed complete: blocked: Restock Magic Logs (melvorD:Magic_Logs): 3 more needed for Summoning: Ent (Magic Logs).; prefix 0.01 h (0.01 training, 0 prep): Summoning: Ent (Normal Logs) → 5; pet scan complete; Beavis
  - One Ent craft: 5 XP, Summoning_Shard_Green × 6, Normal_Logs × 50 consumed expected, Summoning_Familiar_Ent × 25 produced; self-supply: 155 active + 0 passive s, 5 XP incl. prep, 1200 GP up front (short), idle; saved stock: 5 active + 0 passive s, 5 XP incl. prep, 0 GP up front, idle. Stock run does not credit free recurring stock. First mark alone does not unlock further drops until a batch has actually been crafted.
  - **evidence:** The average is not guaranteed and excludes respawn/downtime beyond this actual method; equipped case requires charges and sourcing.

- **Summoning 5; Ent mark level 2 and existing tablets; Summoning 5; Summon1: Summoning_Familiar_Ent; marks Ent × 6; tablet discovered for counts >1; bank Normal_Logs × 500, Summoning_Shard_Green × 500, Summoning_Familiar_Ent × 500** ([state 585](./part-10.md#state-585); fresh; Summoning 5; Ent mark level 2 and existing tablets; Summoning 5; Summon1: Summoning_Familiar_Ent; marks Ent × 6; tablet discovered for counts >1; bank Normal_Logs × 500, Summoning_Shard_Green × 500, Summoning_Familiar_Ent × 500). Ent 6 marks, tablet discovered; Woodcutting: Normal Tree 3 s raw action; expected 13.33 min/mark without familiar versus 5.33 min equipped, active cycle only. Guide's tier-1 20/10 min are older estimates; v1.3.1 equipped multiplier is 2.5, not 2. Tablet-use XP at Ent level 1 is 2.73/tablet before skill XP modifiers.
  - **Planner:** Summoning 99 timed complete: blocked: Restock Magic Logs (melvorD:Magic_Logs): 3 more needed for Summoning: Ent (Magic Logs).; prefix 0.01 h (0.01 training, 0 prep): Summoning: Ent (Normal Logs) → 5; pet scan complete; Beavis
  - One Ent craft: 5 XP, Summoning_Shard_Green × 6, Normal_Logs × 50 consumed expected, Summoning_Familiar_Ent × 25 produced; self-supply: 155 active + 0 passive s, 5 XP incl. prep, 1200 GP up front (short), idle; saved stock: 5 active + 0 passive s, 5 XP incl. prep, 0 GP up front, idle. Stock run does not credit free recurring stock. First mark alone does not unlock further drops until a batch has actually been crafted.
  - **evidence:** The average is not guaranteed and excludes respawn/downtime beyond this actual method; equipped case requires charges and sourcing.

<a id="summoning-training--usage"></a>

#### summoning-training:usage

**Spend tablets on their source skill for XP.** Use tablets in the source activity and unlock synergies early rather than relying solely on craft XP.

**Inputs:** Conditional Summoning 25, Fishing/Cooking 60; same fish and mark thresholds 1 versus 6, with one finite 2,000-tablet stock variant.

**Output:** Tablet-use XP and cost, same-fish comparison and craft alternative. **Code:** current-gp-activities.ts pigOctopusMethods; rates.ts summoningTabletUseXp; current-skill-methods.ts currentSkillMethods; skillcape-routes.ts

<!-- evidence summoning-training:usage dcebc7d6dc365316b71ec2705be9bf9c6701819c10255ad7e4ed74abd6f04d7d -->

**Evidence:** summoning.md; non-combat-skills-completion.md

- **Summoning 25 and Fishing/Cooking 60, Pig and Octopus marks 1; Summoning 25, Fishing 60, Cooking 60; marks Pig × 1, Octopus × 1; tablet discovered for counts >1** ([state 586](./part-10.md#state-586); fresh; Summoning 25 and Fishing/Cooking 60, Pig and Octopus marks 1; Summoning 25, Fishing 60, Cooking 60; marks Pig × 1, Octopus × 1; tablet discovered for counts >1). Pig+Octopus unlocked false; no eligible Pig+Octopus method generated.
  - **Planner:** Summoning 99 timed complete: blocked: Restock Summoning Shard (Green) (melvorF:Summoning_Shard_Green): 8 more needed for Summoning: Pig (Anglerfish).; prefix 0 h (0 training, 0 prep): no training step; Fishing 99 timed complete: route 165.55 h (165.55 training, 0 prep): Fishing: Raw Fanfish → 65, Fishing: Raw Fanfish → 70, Fishing: Raw Shark → 75, Fishing: Raw Cave Fish → 80, Fishing: Raw Cave Fish → 85, Fishing: Raw Manta Ray → 95, Fishing: Raw Whale → 99
  - Unlocking both marks and crafting tablets are prerequisites, not assumed. Pig craft 10800 gross XP/h, Summoning_Shard_Green × 8, Summoning_Shard_Silver × 6, Shrimp × 50 → Summoning_Familiar_Pig × 25 per batch; self-supply: 710.96 active + 0 passive s, 15 XP incl. prep, 4000 GP up front (short), idle. Batch XP/h and supplied XP/h are not interchangeable.
  - **coverage:** Compare skill XP on same action plus tablet upkeep. Current indexed usage options only implement some synergies; no claim that all pairs or combat usage are covered.

- **Summoning 25 and Fishing/Cooking 60, Pig+Octopus marks 6, tablet stock; Summoning 25, Fishing 60, Cooking 60; marks Pig × 6, Octopus × 6; tablet discovered for counts >1; bank Summoning_Familiar_Pig × 2000, Summoning_Familiar_Octopus × 2000** ([state 587](./part-10.md#state-587); fresh; Summoning 25 and Fishing/Cooking 60, Pig+Octopus marks 6, tablet stock; Summoning 25, Fishing 60, Cooking 60; marks Pig × 6, Octopus × 6; tablet discovered for counts >1; bank Summoning_Familiar_Pig × 2000, Summoning_Familiar_Octopus × 2000). Pig+Octopus unlocked false; no eligible Pig+Octopus method generated.
  - **Planner:** Summoning 99 timed complete: blocked: Restock Summoning Shard (Green) (melvorF:Summoning_Shard_Green): 8 more needed for Summoning: Pig (Anglerfish).; prefix 0 h (0 training, 0 prep): no training step; Fishing 99 timed complete: route 165.55 h (165.55 training, 0 prep): Fishing: Raw Fanfish → 65, Fishing: Raw Fanfish → 70, Fishing: Raw Shark → 75, Fishing: Raw Cave Fish → 80, Fishing: Raw Cave Fish → 85, Fishing: Raw Manta Ray → 95, Fishing: Raw Whale → 99
  - Unlocking both marks and crafting tablets are prerequisites, not assumed. Pig craft 10800 gross XP/h, Summoning_Shard_Green × 8, Summoning_Shard_Silver × 6, Shrimp × 50 → Summoning_Familiar_Pig × 25 per batch; self-supply: 710.96 active + 0 passive s, 15 XP incl. prep, 4000 GP up front (short), idle. Batch XP/h and supplied XP/h are not interchangeable.
  - **coverage:** Compare skill XP on same action plus tablet upkeep. Current indexed usage options only implement some synergies; no claim that all pairs or combat usage are covered.

<a id="summoning-training--craft"></a>

#### summoning-training:craft

**Crafting boosters and the Devil + Fox tradeoff.** Compare tablet recipes and output/XP boosters; Devil + Fox trades output for XP.

**Inputs:** Ent and Devil unlocked with supplied shards/logs; recipe choices compared under the same checkpoint.

**Output:** Recipe XP/h, outputs, ingredient, upfront GP and active/passive supply. **Code:** current-skill-methods.ts currentSummoningMethods; current-skill-methods.ts currentSkillMethods; skillcape-routes.ts

<!-- evidence summoning-training:craft 7f9f560434ca54efa86208d56925a9abcccab27cb2ef9a020651420f5ed2a9f3 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** summoning.md; potion-consumption.md

**Not modeled:** Captured base catalog lacks the expansion Fox synergy, Summoner Altar, and several expansion recipes; no measured +100% XP/−1000 output setup can be asserted.

- **Summoning 90 and Ent/Devil marks at 6, stocked ingredients; Summoning 90, Woodcutting 60, Firemaking 90; marks Ent × 6, Devil × 6; tablet discovered for counts >1; bank Normal_Logs × 2000, Summoning_Shard_Green × 1000, Summoning_Shard_Silver × 1000, Summoning_Shard_Black × 1000** ([state 588](./part-10.md#state-588); economy; Summoning 90 and Ent/Devil marks at 6, stocked ingredients; Summoning 90, Woodcutting 60, Firemaking 90; marks Ent × 6, Devil × 6; tablet discovered for counts >1; bank Normal_Logs × 2000, Summoning_Shard_Green × 1000, Summoning_Shard_Silver × 1000, Summoning_Shard_Black × 1000). Summoning: Ent (Normal Logs): 5 s/craft, 3600 XP/h; Summoning_Shard_Green × 6, Normal_Logs × 50 → Summoning_Familiar_Ent × 25; self-supply: 155 active + 0 passive s, 5 XP incl. prep, 1200 GP up front, idle; saved stock: 5 active + 0 passive s, 5 XP incl. prep, 0 GP up front, idle; Summoning: Ent (Redwood Logs): 5 s/craft, 3600 XP/h; Summoning_Shard_Green × 6, Redwood_Logs × 40 → Summoning_Familiar_Ent × 25; self-supply: no resolved input path; saved stock: no resolved input path
  - **Planner:** Summoning 99 timed complete: blocked: Restock Diamond (melvorD:Diamond): 1 more needed for Summoning: Devil (Diamond).; prefix 0.06 h (0.06 training, 0 prep): Summoning: Ent (Normal Logs) → 90; Mastery: no plan returned
  - One non-shard option is selected per craft; fixed shards and currency remain. Ingredient gathering, initial GP and resource preservation are distinct. Devil + Fox is not an output booster: its +100% skill and mastery XP trades away 1,000 base tablets, but Fox/synergy is not in the base method catalog.

### [Summoning/Abyssal Training · revision 86425](https://wiki.melvoridle.com/index.php?title=Summoning/Abyssal_Training&oldid=86425)

[summoning-abyssal-training](../strategies/summoning-abyssal-training.md). Version not stated; marked incomplete (training and skill tree), but contains two training methods.

<a id="summoning-abyssal-training--craft"></a>

#### summoning-abyssal-training:craft

**Make tablets early with cheap secondary ingredients.** Craft high-level Abyssal tablets using accessible secondaries; compare production setups and Monkey+Fox or Octopus+Fox.

**Inputs:** Guide setup is conditional on owning the expansion, prerequisites and mode; not a universal base-game route.

**Output:** Supported visible base-effect and bank comparisons or explicit unsupported transition. **Code:** save/modifiers.ts collectActiveModifiers; current-skill-methods.ts currentSkillMethods; skillcape-routes.ts; advice/bank-slot.ts computeBankSlotAdvice

<!-- evidence summoning-abyssal-training:craft 7f9f560434ca54efa86208d56925a9abcccab27cb2ef9a020651420f5ed2a9f3 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** non-combat-skills-completion.md; skill-and-mastery-formulas.md; bank-and-progression.md

**Not modeled:** Into the Abyss action and progression catalogs are not modeled in the Base Cape estimator; cannot compute AXP, AP costs, Abyssal mastery, skill-tree unlocks, charges or the sequence. Current Melvor component probes show shared effects only, not Abyssal rates. The fixed base catalog has no Abyssal recipe or Fox pairing; 0.9 s, 50 tablets, 80% preservation and 52% doubling lack the full prerequisite build.

- **Summoning 90 and Ent/Devil marks at 6, stocked ingredients; Summoning 90, Woodcutting 60, Firemaking 90; marks Ent × 6, Devil × 6; tablet discovered for counts >1; bank Normal_Logs × 2000, Summoning_Shard_Green × 1000, Summoning_Shard_Silver × 1000, Summoning_Shard_Black × 1000** ([state 588](./part-10.md#state-588); economy; Summoning 90 and Ent/Devil marks at 6, stocked ingredients; Summoning 90, Woodcutting 60, Firemaking 90; marks Ent × 6, Devil × 6; tablet discovered for counts >1; bank Normal_Logs × 2000, Summoning_Shard_Green × 1000, Summoning_Shard_Silver × 1000, Summoning_Shard_Black × 1000). Summoning: Ent (Normal Logs): 5 s/craft, 3600 XP/h; Summoning_Shard_Green × 6, Normal_Logs × 50 → Summoning_Familiar_Ent × 25; self-supply: 155 active + 0 passive s, 5 XP incl. prep, 1200 GP up front, idle; saved stock: 5 active + 0 passive s, 5 XP incl. prep, 0 GP up front, idle; Summoning: Ent (Redwood Logs): 5 s/craft, 3600 XP/h; Summoning_Shard_Green × 6, Redwood_Logs × 40 → Summoning_Familiar_Ent × 25; self-supply: no resolved input path; saved stock: no resolved input path
  - **Planner:** Summoning 99 timed complete: blocked: Restock Diamond (melvorD:Diamond): 1 more needed for Summoning: Devil (Diamond).; prefix 0.06 h (0.06 training, 0 prep): Summoning: Ent (Normal Logs) → 90; Mastery: no plan returned
  - One non-shard option is selected per craft; fixed shards and currency remain. Ingredient gathering, initial GP and resource preservation are distinct. Devil + Fox is not an output booster: its +100% skill and mastery XP trades away 1,000 base tablets, but Fox/synergy is not in the base method catalog.

<a id="summoning-abyssal-training--use"></a>

#### summoning-abyssal-training:use

**Use high-level tablets on short actions.** Use high-level tablets on short actions, e.g. Abyssal Salamander + Pig Smithing near 0.5 s.

**Inputs:** Guide setup is conditional on owning the expansion, prerequisites and mode; not a universal base-game route.

**Output:** Supported visible base-effect and bank comparisons or explicit unsupported transition. **Code:** save/modifiers.ts collectActiveModifiers; current-skill-methods.ts currentSkillMethods; skillcape-routes.ts; advice/bank-slot.ts computeBankSlotAdvice

<!-- evidence summoning-abyssal-training:use 87d0701e241b5d1c7ca7d92f9d928d48a97c9c9fdbcb03df6b7ab9f4f3dfdd8a -->

**Evidence:** non-combat-skills-completion.md; skill-and-mastery-formulas.md; bank-and-progression.md

**Not modeled:** Into the Abyss action and progression catalogs are not modeled in the Base Cape estimator; cannot compute AXP, AP costs, Abyssal mastery, skill-tree unlocks, charges or the sequence. Current Melvor component probes show shared effects only, not Abyssal rates. Abyssal use XP differs from Melvor use XP; unknown synergy, exact interval, upkeep and multipliers preclude reproducing 100M AXP/h.

- **Summoning 25 and Fishing/Cooking 60, Pig+Octopus marks 6, tablet stock; Summoning 25, Fishing 60, Cooking 60; marks Pig × 6, Octopus × 6; tablet discovered for counts >1; bank Summoning_Familiar_Pig × 2000, Summoning_Familiar_Octopus × 2000** ([state 587](./part-10.md#state-587); fresh; Summoning 25 and Fishing/Cooking 60, Pig+Octopus marks 6, tablet stock; Summoning 25, Fishing 60, Cooking 60; marks Pig × 6, Octopus × 6; tablet discovered for counts >1; bank Summoning_Familiar_Pig × 2000, Summoning_Familiar_Octopus × 2000). Pig+Octopus unlocked false; no eligible Pig+Octopus method generated.
  - **Planner:** Summoning 99 timed complete: blocked: Restock Summoning Shard (Green) (melvorF:Summoning_Shard_Green): 8 more needed for Summoning: Pig (Anglerfish).; prefix 0 h (0 training, 0 prep): no training step; Fishing 99 timed complete: route 165.55 h (165.55 training, 0 prep): Fishing: Raw Fanfish → 65, Fishing: Raw Fanfish → 70, Fishing: Raw Shark → 75, Fishing: Raw Cave Fish → 80, Fishing: Raw Cave Fish → 85, Fishing: Raw Manta Ray → 95, Fishing: Raw Whale → 99
  - Unlocking both marks and crafting tablets are prerequisites, not assumed. Pig craft 10800 gross XP/h, Summoning_Shard_Green × 8, Summoning_Shard_Silver × 6, Shrimp × 50 → Summoning_Familiar_Pig × 25 per batch; self-supply: 710.96 active + 0 passive s, 15 XP incl. prep, 4000 GP up front (short), idle. Batch XP/h and supplied XP/h are not interchangeable.
  - **coverage:** Compare skill XP on same action plus tablet upkeep. Current indexed usage options only implement some synergies; no claim that all pairs or combat usage are covered.

### [Astrology/Training · revision 86125](https://wiki.melvoridle.com/index.php?title=Astrology/Training&oldid=86125)

[astrology-training](../strategies/astrology-training.md). Last updated for 1.2.2; the guide warns it may be out of date.

<a id="astrology-training--leveling"></a>

#### astrology-training:leveling

**Highest unlocked constellation for skill levels.** Use the highest unlocked constellation as Astrology level rises, compare skill-XP and interval gear and Variel upgrades.

**Inputs:** One real checkpoint per base unlock; compare all eligible choices at the same level. Guide also quotes 99→120 and ToTH options.

**Output:** Current XP/h, Stardust products and player-facing 99 route. **Code:** current-skill-methods.ts Astrology; current-skill-methods.ts currentSkillMethods; skillcape-routes.ts

<!-- evidence astrology-training:leveling 5031417bd7175000f0d95a6dc24a75bf92d25c64f2c276e5642d6118a5ce95b0 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** astrology-constellations.md; completion-speedups-and-unlocks.md

**Not modeled:** ToTH constellation actions, post-99 XP and the exact combined Star Gazing set effects/acquisition are not replayed. Variel and Rosaniya purchased modifiers can contribute to Melvor snapshot but not generate their missing action rates.

- **Astrology 1, compare all unlocked constellations; Astrology 1** ([state 187](./part-10.md#state-187); fresh; Astrology 1, compare all unlocked constellations; Astrology 1). Astrology 1: eligible 1; Astrology: Deedree 6000 XP/h, 3 s, Stardust × 0.05, Golden_Stardust × 0.02 per action, inputs none. Current mastery all 1.
  - **Planner:** Astrology 99 timed complete: route 149.88 h (149.88 training, 0 prep): Astrology: Deedree → 10, Astrology: Iridan → 20, Astrology: Ameria → 30, Astrology: Terra → 40, Astrology: Vale → 45, Astrology: Vale → 50, Astrology: Syllia → 60, Astrology: Arachi → 70, Astrology: Ko → 80, Astrology: Tellus → 90, Astrology: Hyden → 95, Astrology: Qimican → 99; Mastery: no plan returned; Bank: next Shop: Extra Bank Slot (34 GP); 0 modifier slots; bankSpace +10 unpriced (Lv 1/110 Astrology · Mastery 1/60 · 0/50 Golden Stardust (0/5 bought))
  - self-supply: 3 active + 0 passive s, 5 XP incl. prep, 0 GP up front, idle; saved stock: 3 active + 0 passive s, 5 XP incl. prep, 0 GP up front, idle. These are at the present checkpoint, not a summed 1–99 route. Stardust and Golden Stardust are products; potion replacement and ingredients must be sourced.
  - **coverage:** The action catalog includes base constellations only; ToTH 100–120 constellation actions and route progression are absent, even if their purchased modifiers are captured.

- **Astrology 10, compare all unlocked constellations; Astrology 10** ([state 589](./part-10.md#state-589); fresh; Astrology 10, compare all unlocked constellations; Astrology 10). Astrology 10: eligible 2; Astrology: Iridan 15600 XP/h, 3 s, Stardust × 0.05, Golden_Stardust × 0.02 per action, inputs none; Astrology: Deedree 6000 XP/h, 3 s, Stardust × 0.05, Golden_Stardust × 0.02 per action, inputs none. Current mastery all 1.
  - **Planner:** Astrology 99 timed complete: route 149.68 h (149.68 training, 0 prep): Astrology: Iridan → 20, Astrology: Ameria → 30, Astrology: Terra → 40, Astrology: Vale → 45, Astrology: Vale → 50, Astrology: Syllia → 60, Astrology: Arachi → 70, Astrology: Ko → 80, Astrology: Tellus → 90, Astrology: Hyden → 95, Astrology: Qimican → 99; Mastery: no plan returned; Bank: next Shop: Extra Bank Slot (34 GP); 0 modifier slots; bankSpace +10 unpriced (Lv 10/110 Astrology · Mastery 1/60 · 0/50 Golden Stardust (0/5 bought))
  - self-supply: 3 active + 0 passive s, 13 XP incl. prep, 0 GP up front, idle; saved stock: 3 active + 0 passive s, 13 XP incl. prep, 0 GP up front, idle. These are at the present checkpoint, not a summed 1–99 route. Stardust and Golden Stardust are products; potion replacement and ingredients must be sourced.
  - **coverage:** The action catalog includes base constellations only; ToTH 100–120 constellation actions and route progression are absent, even if their purchased modifiers are captured.

- **Astrology 20, compare all unlocked constellations; Astrology 20** ([state 590](./part-10.md#state-590); fresh; Astrology 20, compare all unlocked constellations; Astrology 20). Astrology 20: eligible 3; Astrology: Ameria 25200 XP/h, 3 s, Stardust × 0.05, Golden_Stardust × 0.02 per action, inputs none; Astrology: Iridan 15600 XP/h, 3 s, Stardust × 0.05, Golden_Stardust × 0.02 per action, inputs none. Current mastery all 1.
  - **Planner:** Astrology 99 timed complete: route 149.47 h (149.47 training, 0 prep): Astrology: Ameria → 30, Astrology: Terra → 40, Astrology: Vale → 45, Astrology: Vale → 50, Astrology: Syllia → 60, Astrology: Arachi → 70, Astrology: Ko → 80, Astrology: Tellus → 90, Astrology: Hyden → 95, Astrology: Qimican → 99; Mastery: no plan returned; Bank: next Shop: Extra Bank Slot (34 GP); 0 modifier slots; bankSpace +10 unpriced (Lv 20/110 Astrology · Mastery 1/60 · 0/50 Golden Stardust (0/5 bought))
  - self-supply: 3 active + 0 passive s, 21 XP incl. prep, 0 GP up front, idle; saved stock: 3 active + 0 passive s, 21 XP incl. prep, 0 GP up front, idle. These are at the present checkpoint, not a summed 1–99 route. Stardust and Golden Stardust are products; potion replacement and ingredients must be sourced.
  - **coverage:** The action catalog includes base constellations only; ToTH 100–120 constellation actions and route progression are absent, even if their purchased modifiers are captured.

- **Astrology 30, compare all unlocked constellations; Astrology 30** ([state 591](./part-10.md#state-591); fresh; Astrology 30, compare all unlocked constellations; Astrology 30). Astrology 30: eligible 4; Astrology: Terra 34800 XP/h, 3 s, Stardust × 0.05, Golden_Stardust × 0.02 per action, inputs none; Astrology: Ameria 25200 XP/h, 3 s, Stardust × 0.05, Golden_Stardust × 0.02 per action, inputs none. Current mastery all 1.
  - **Planner:** Astrology 99 timed complete: route 149.12 h (149.12 training, 0 prep): Astrology: Terra → 40, Astrology: Vale → 45, Astrology: Vale → 50, Astrology: Syllia → 60, Astrology: Arachi → 70, Astrology: Ko → 80, Astrology: Tellus → 90, Astrology: Hyden → 95, Astrology: Qimican → 99; Mastery: no plan returned; Bank: next Shop: Extra Bank Slot (34 GP); 0 modifier slots; bankSpace +10 unpriced (Lv 30/110 Astrology · Mastery 1/60 · 0/50 Golden Stardust (0/5 bought))
  - self-supply: 3 active + 0 passive s, 29 XP incl. prep, 0 GP up front, idle; saved stock: 3 active + 0 passive s, 29 XP incl. prep, 0 GP up front, idle. These are at the present checkpoint, not a summed 1–99 route. Stardust and Golden Stardust are products; potion replacement and ingredients must be sourced.
  - **coverage:** The action catalog includes base constellations only; ToTH 100–120 constellation actions and route progression are absent, even if their purchased modifiers are captured.

- **Astrology 40, compare all unlocked constellations; Astrology 40** ([state 592](./part-10.md#state-592); fresh; Astrology 40, compare all unlocked constellations; Astrology 40). Astrology 40: eligible 5; Astrology: Vale 44400 XP/h, 3 s, Stardust × 0.05, Golden_Stardust × 0.02 per action, inputs none; Astrology: Terra 34800 XP/h, 3 s, Stardust × 0.05, Golden_Stardust × 0.02 per action, inputs none. Current mastery all 1.
  - **Planner:** Astrology 99 timed complete: route 148.43 h (148.43 training, 0 prep): Astrology: Vale → 45, Astrology: Vale → 50, Astrology: Syllia → 60, Astrology: Arachi → 70, Astrology: Ko → 80, Astrology: Tellus → 90, Astrology: Hyden → 95, Astrology: Qimican → 99; Mastery: no plan returned; Bank: next Shop: Extra Bank Slot (34 GP); 0 modifier slots; bankSpace +10 unpriced (Lv 40/110 Astrology · Mastery 1/60 · 0/50 Golden Stardust (0/5 bought))
  - self-supply: 3 active + 0 passive s, 37 XP incl. prep, 0 GP up front, idle; saved stock: 3 active + 0 passive s, 37 XP incl. prep, 0 GP up front, idle. These are at the present checkpoint, not a summed 1–99 route. Stardust and Golden Stardust are products; potion replacement and ingredients must be sourced.
  - **coverage:** The action catalog includes base constellations only; ToTH 100–120 constellation actions and route progression are absent, even if their purchased modifiers are captured.

- **Astrology 50, compare all unlocked constellations; Astrology 50** ([state 593](./part-10.md#state-593); fresh; Astrology 50, compare all unlocked constellations; Astrology 50). Astrology 50: eligible 6; Astrology: Syllia 54000 XP/h, 3 s, Stardust × 0.05, Golden_Stardust × 0.02 per action, inputs none; Astrology: Vale 44400 XP/h, 3 s, Stardust × 0.05, Golden_Stardust × 0.02 per action, inputs none. Current mastery all 1.
  - **Planner:** Astrology 99 timed complete: route 146.99 h (146.99 training, 0 prep): Astrology: Syllia → 60, Astrology: Arachi → 70, Astrology: Ko → 80, Astrology: Tellus → 90, Astrology: Hyden → 95, Astrology: Qimican → 99; Mastery: no plan returned; Bank: next Shop: Extra Bank Slot (34 GP); 0 modifier slots; bankSpace +10 unpriced (Lv 50/110 Astrology · Mastery 1/60 · 0/50 Golden Stardust (0/5 bought))
  - self-supply: 3 active + 0 passive s, 45 XP incl. prep, 0 GP up front, idle; saved stock: 3 active + 0 passive s, 45 XP incl. prep, 0 GP up front, idle. These are at the present checkpoint, not a summed 1–99 route. Stardust and Golden Stardust are products; potion replacement and ingredients must be sourced.
  - **coverage:** The action catalog includes base constellations only; ToTH 100–120 constellation actions and route progression are absent, even if their purchased modifiers are captured.

- **Astrology 60, compare all unlocked constellations; Astrology 60** ([state 594](./part-10.md#state-594); fresh; Astrology 60, compare all unlocked constellations; Astrology 60). Astrology 60: eligible 7; Astrology: Arachi 63600 XP/h, 3 s, Stardust × 0.05, Golden_Stardust × 0.02 per action, inputs none; Astrology: Syllia 54000 XP/h, 3 s, Stardust × 0.05, Golden_Stardust × 0.02 per action, inputs none. Current mastery all 1.
  - **Planner:** Astrology 99 timed complete: route 143.8 h (143.8 training, 0 prep): Astrology: Arachi → 70, Astrology: Ko → 80, Astrology: Tellus → 90, Astrology: Hyden → 95, Astrology: Qimican → 99; Mastery: no plan returned; Bank: next Shop: Extra Bank Slot (34 GP); 0 modifier slots; bankSpace +10 unpriced (Lv 60/110 Astrology · Mastery 1/60 · 0/50 Golden Stardust (0/5 bought))
  - self-supply: 3 active + 0 passive s, 53 XP incl. prep, 0 GP up front, idle; saved stock: 3 active + 0 passive s, 53 XP incl. prep, 0 GP up front, idle. These are at the present checkpoint, not a summed 1–99 route. Stardust and Golden Stardust are products; potion replacement and ingredients must be sourced.
  - **coverage:** The action catalog includes base constellations only; ToTH 100–120 constellation actions and route progression are absent, even if their purchased modifiers are captured.

- **Astrology 70, compare all unlocked constellations; Astrology 70** ([state 580](./part-10.md#state-580); fresh; Astrology 70, compare all unlocked constellations; Astrology 70). Astrology 70: eligible 8; Astrology: Ko 73200 XP/h, 3 s, Stardust × 0.05, Golden_Stardust × 0.02 per action, inputs none; Astrology: Arachi 63600 XP/h, 3 s, Stardust × 0.05, Golden_Stardust × 0.02 per action, inputs none. Current mastery all 1.
  - **Planner:** Astrology 99 timed complete: route 136.5 h (136.5 training, 0 prep): Astrology: Ko → 80, Astrology: Tellus → 90, Astrology: Hyden → 95, Astrology: Qimican → 99; Mastery: no plan returned; Bank: next Shop: Extra Bank Slot (34 GP); 0 modifier slots; bankSpace +10 unpriced (Lv 70/110 Astrology · Mastery 1/60 · 0/50 Golden Stardust (0/5 bought))
  - self-supply: 3 active + 0 passive s, 61 XP incl. prep, 0 GP up front, idle; saved stock: 3 active + 0 passive s, 61 XP incl. prep, 0 GP up front, idle. These are at the present checkpoint, not a summed 1–99 route. Stardust and Golden Stardust are products; potion replacement and ingredients must be sourced.
  - **coverage:** The action catalog includes base constellations only; ToTH 100–120 constellation actions and route progression are absent, even if their purchased modifiers are captured.

- **Astrology 80, compare all unlocked constellations; Astrology 80** ([state 595](./part-10.md#state-595); fresh; Astrology 80, compare all unlocked constellations; Astrology 80). Astrology 80: eligible 9; Astrology: Tellus 82800 XP/h, 3 s, Stardust × 0.05, Golden_Stardust × 0.02 per action, inputs none; Astrology: Ko 73200 XP/h, 3 s, Stardust × 0.05, Golden_Stardust × 0.02 per action, inputs none. Current mastery all 1.
  - **Planner:** Astrology 99 timed complete: route 119.45 h (119.45 training, 0 prep): Astrology: Tellus → 90, Astrology: Hyden → 95, Astrology: Qimican → 99; Mastery: no plan returned; Bank: next Shop: Extra Bank Slot (34 GP); 0 modifier slots; bankSpace +10 unpriced (Lv 80/110 Astrology · Mastery 1/60 · 0/50 Golden Stardust (0/5 bought))
  - self-supply: 3 active + 0 passive s, 69 XP incl. prep, 0 GP up front, idle; saved stock: 3 active + 0 passive s, 69 XP incl. prep, 0 GP up front, idle. These are at the present checkpoint, not a summed 1–99 route. Stardust and Golden Stardust are products; potion replacement and ingredients must be sourced.
  - **coverage:** The action catalog includes base constellations only; ToTH 100–120 constellation actions and route progression are absent, even if their purchased modifiers are captured.

- **Astrology 90, compare all unlocked constellations; Astrology 90** ([state 596](./part-10.md#state-596); fresh; Astrology 90, compare all unlocked constellations; Astrology 90). Astrology 90: eligible 10; Astrology: Hyden 92400 XP/h, 3 s, Stardust × 0.05, Golden_Stardust × 0.02 per action, inputs none; Astrology: Tellus 82800 XP/h, 3 s, Stardust × 0.05, Golden_Stardust × 0.02 per action, inputs none. Current mastery all 1.
  - **Planner:** Astrology 99 timed complete: route 78.86 h (78.86 training, 0 prep): Astrology: Hyden → 95, Astrology: Qimican → 99; Mastery: no plan returned; Bank: next Shop: Extra Bank Slot (34 GP); 0 modifier slots; bankSpace +10 unpriced (Lv 90/110 Astrology · Mastery 1/60 · 0/50 Golden Stardust (0/5 bought))
  - self-supply: 3 active + 0 passive s, 77 XP incl. prep, 0 GP up front, idle; saved stock: 3 active + 0 passive s, 77 XP incl. prep, 0 GP up front, idle. These are at the present checkpoint, not a summed 1–99 route. Stardust and Golden Stardust are products; potion replacement and ingredients must be sourced.
  - **coverage:** The action catalog includes base constellations only; ToTH 100–120 constellation actions and route progression are absent, even if their purchased modifiers are captured.

- **Astrology 95, compare all unlocked constellations; Astrology 95** ([state 597](./part-10.md#state-597); fresh; Astrology 95, compare all unlocked constellations; Astrology 95). Astrology 95: eligible 11; Astrology: Qimican 102000 XP/h, 3 s, Stardust × 0.05, Golden_Stardust × 0.02 per action, inputs none; Astrology: Hyden 92400 XP/h, 3 s, Stardust × 0.05, Golden_Stardust × 0.02 per action, inputs none. Current mastery all 1.
  - **Planner:** Astrology 99 timed complete: route 41.79 h (41.79 training, 0 prep): Astrology: Qimican → 99; Mastery: no plan returned; Bank: next Shop: Extra Bank Slot (34 GP); 0 modifier slots; bankSpace +10 unpriced (Lv 95/110 Astrology · Mastery 1/60 · 0/50 Golden Stardust (0/5 bought))
  - self-supply: 3 active + 0 passive s, 85 XP incl. prep, 0 GP up front, idle; saved stock: 3 active + 0 passive s, 85 XP incl. prep, 0 GP up front, idle. These are at the present checkpoint, not a summed 1–99 route. Stardust and Golden Stardust are products; potion replacement and ingredients must be sourced.
  - **coverage:** The action catalog includes base constellations only; ToTH 100–120 constellation actions and route progression are absent, even if their purchased modifiers are captured.

<a id="astrology-training--mastery-80"></a>

#### astrology-training:mastery-80

**Mastery 80 detour for cross-skill bonuses.** Stay to M80 before moving if five newly available slots are worth slower leveling.

**Inputs:** Ko at M80; unbought slots do not apply. Same-state forced M99 is only a component diagnostic.

**Output:** Slot thresholds, mastery and leveling choices. **Code:** mastery-sim.ts simulateSkillMastery; rates.ts masteryTokenPoolXpPerAction; unlocks.ts Astrology

<!-- evidence astrology-training:mastery-80 d556cc0493ce1d85a1413cf18ef8cbd1d6d97618a238aa5f5d5bdd5b7798c292 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** astrology-constellations.md; bank-and-progression.md

- **Astrology 70; Ko M80 detour, no purchased upgrades; Astrology 70; Astrology mastery: Ko × 80** ([state 598](./part-10.md#state-598); fresh; Astrology 70; Ko M80 detour, no purchased upgrades; Astrology 70; Astrology mastery: Ko × 80). Ko M80, standard 0 unlock M1, 0/8; standard 1 unlock M40, 0/8; standard 2 unlock M80, 0/8; unique 0 unlock M20, 0/5; unique 1 unlock M60, 0/5; unique 2 unlock M99, 0/5. Five slots unlock by M80, but each rank still costs Stardust or Golden Stardust; M99 opens the sixth.
  - **Planner:** Astrology 99 timed complete: route 136.5 h (136.5 training, 0 prep): Astrology: Ko → 80, Astrology: Tellus → 90, Astrology: Hyden → 95, Astrology: Qimican → 99; Mastery: no plan returned; Bank: next Shop: Extra Bank Slot (34 GP); 0 modifier slots; bankSpace +10 unpriced (Lv 70/110 Astrology · Mastery 1/60 · 0/50 Golden Stardust (0/5 bought))
  - Same-state direct mastery diagnostic, each forced action reaches M99: Ko first: all base M99, Train Ko (Lv 80→99); 442.55 active h, 0 gather h; pool: Build the pool to 95%, then spend the excess on Qimican, Arachi, Tellus, Hyden.; Deedree first: all base M99, Train Deedree (Lv 1→99); 439.18 active h, 0 gather h; pool: Build the pool to 95%, then spend the excess on Qimican, Syllia, Tellus, Vale.. It cannot stop at M80 or automatically buy modifiers; it is not the guide's five-slot detour.
  - **coverage:** A benefit of an M80 detour depends on which upgrades are bought and future activities; no hard-coded detour duration or assumed purchase.

- **Astrology 95; Deedree and Qimican at M80; Astrology 95; Astrology mastery: Deedree × 80, Qimican × 80** ([state 599](./part-10.md#state-599); fresh; Astrology 95; Deedree and Qimican at M80; Astrology 95; Astrology mastery: Deedree × 80, Qimican × 80). Ko M1, standard 0 unlock M1, 0/8; standard 1 unlock M40, 0/8; standard 2 unlock M80, 0/8; unique 0 unlock M20, 0/5; unique 1 unlock M60, 0/5; unique 2 unlock M99, 0/5. Five slots unlock by M80, but each rank still costs Stardust or Golden Stardust; M99 opens the sixth.
  - **Planner:** Astrology 99 timed complete: route 41.79 h (41.79 training, 0 prep): Astrology: Qimican → 99; Mastery: no plan returned; Bank: next Shop: Extra Bank Slot (34 GP); 0 modifier slots; bankSpace +10 unpriced (Lv 95/110 Astrology · Mastery 1/60 · 0/50 Golden Stardust (0/5 bought))
  - Same-state direct mastery diagnostic, each forced action reaches M99: Ko first: all base M99, Train Ko (Lv 1→99); 387.35 active h, 0 gather h; pool: Build the pool to 95%, then spend the excess on Hyden, Vale, Syllia, Arachi.; Deedree first: all base M99, Train Deedree (Lv 80→99); 415.6 active h, 0 gather h; pool: Build the pool to 95%, then spend the excess on Hyden, Syllia, Arachi, Ko.. It cannot stop at M80 or automatically buy modifiers; it is not the guide's five-slot detour.
  - **coverage:** A benefit of an M80 detour depends on which upgrades are bought and future activities; no hard-coded detour duration or assumed purchase.

<a id="astrology-training--potion"></a>

#### astrology-training:potion

**Secret Stardust Potion: trade dust for speed.** Use Secret Stardust Potion IV for interval, making it with high preservation/doubling and optional Alchemist Bag.

**Inputs:** Level 70 Astrology, Herblore 47 and recipe M90; one pre-brewed charge; compare no potion with active IV.

**Output:** Actual XP/h and replacement supply, Stardust production. **Code:** current-skilling-upkeep.ts; current-skill-methods.ts currentSkillMethods; skillcape-routes.ts

<!-- evidence astrology-training:potion a0ceb4bf71b9b931d762a2326f221516f61894dbcc816e8237c51ba87eaaa496 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** potion-consumption.md; astrology-constellations.md

**Not modeled:** No source break-even preservation or Stardust budget is provided. Tier-IV production and bag ownership must be priced; an unresolved supply path is not a free potion.

- **Astrology 70, compare all unlocked constellations; Astrology 70** ([state 580](./part-10.md#state-580); fresh; Astrology 70, compare all unlocked constellations; Astrology 70). Astrology 70: eligible 8; Astrology: Ko 73200 XP/h, 3 s, Stardust × 0.05, Golden_Stardust × 0.02 per action, inputs none; Astrology: Arachi 63600 XP/h, 3 s, Stardust × 0.05, Golden_Stardust × 0.02 per action, inputs none. Current mastery all 1.
  - **Planner:** Astrology 99 timed complete: route 136.5 h (136.5 training, 0 prep): Astrology: Ko → 80, Astrology: Tellus → 90, Astrology: Hyden → 95, Astrology: Qimican → 99; Mastery: no plan returned; Bank: next Shop: Extra Bank Slot (34 GP); 0 modifier slots; bankSpace +10 unpriced (Lv 70/110 Astrology · Mastery 1/60 · 0/50 Golden Stardust (0/5 bought))
  - self-supply: 3 active + 0 passive s, 61 XP incl. prep, 0 GP up front, idle; saved stock: 3 active + 0 passive s, 61 XP incl. prep, 0 GP up front, idle. These are at the present checkpoint, not a summed 1–99 route. Stardust and Golden Stardust are products; potion replacement and ingredients must be sourced.
  - **coverage:** The action catalog includes base constellations only; ToTH 100–120 constellation actions and route progression are absent, even if their purchased modifiers are captured.

- **Astrology 70, Herblore 47, potion recipe M90; already brewed one charge; Astrology 70, Herblore 47; Herblore mastery: Secret_Stardust_Potion × 90; active Secret_Stardust_Potion_IV, one charge** ([state 600](./part-10.md#state-600); fresh; Astrology 70, Herblore 47, potion recipe M90; already brewed one charge; Astrology 70, Herblore 47; Herblore mastery: Secret_Stardust_Potion × 90; active Secret_Stardust_Potion_IV, one charge). Astrology 70: eligible 8; Astrology: Ko 86117.65 XP/h, 2.55 s, Stardust × 0.05, Golden_Stardust × 0.02 per action, inputs Secret_Stardust_Potion_IV × 0.04; Astrology: Arachi 74823.53 XP/h, 2.55 s, Stardust × 0.05, Golden_Stardust × 0.02 per action, inputs Secret_Stardust_Potion_IV × 0.04. Current mastery all 1.
  - **Planner:** Astrology 99 timed complete: blocked: Restock Secret Stardust Potion IV (melvorF:Secret_Stardust_Potion_IV): 1 more needed for Astrology: Ko.; prefix 0 h (0 training, 0 prep): Astrology: Ko → 70; Mastery: no plan returned; Bank: next Shop: Extra Bank Slot (34 GP); 0 modifier slots; bankSpace +10 unpriced (Lv 70/110 Astrology · Mastery 1/60 · 0/50 Golden Stardust (0/5 bought))
  - self-supply: no resolved input path; saved stock: no resolved input path. These are at the present checkpoint, not a summed 1–99 route. Stardust and Golden Stardust are products; potion replacement and ingredients must be sourced.
  - **coverage:** The action catalog includes base constellations only; ToTH 100–120 constellation actions and route progression are absent, even if their purchased modifiers are captured.

<a id="astrology-training--rosaniya-bank"></a>

#### astrology-training:rosaniya-bank

**Highest unlocked constellation for skill levels; Mastery 80 detour for cross-skill bonuses.** Rosaniya mastery and upgrades unlock valuable cross-skill benefits; its M60 unique slot can add bank space.

**Inputs:** Explicit conditional Astrology 110/M59 or M60 and 50 Golden Stardust, versus first rank already purchased; no paid training time inferred.

**Output:** Bank next source and Rosaniya readiness; visible Astrology and Agility routes. **Code:** advice/bank-slot.ts computeBankSlotAdvice

<!-- evidence astrology-training:rosaniya-bank 6f7322e80ccfb479bdd5223d72ff3754e05f62cafd163e532f159f57c45b87d1 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** bank-and-progression.md

- **Astrology 110, Rosaniya M59 and 50 Golden Stardust; Astrology 110; Astrology mastery: Rosaniya × 59; bank Golden_Stardust × 50** ([state 601](./part-10.md#state-601); fresh; Astrology 110, Rosaniya M59 and 50 Golden Stardust; Astrology 110; Astrology mastery: Rosaniya × 59; bank Golden_Stardust × 50). Bank: next Shop: Extra Bank Slot (34 GP); 0 modifier slots; PillarofGenerosity +10 unpriced (Lv 1/99 Agility · 0/50M GP · 0/5k Gold · 0/5k Silver); ElitePillarOfEndowment +50 unpriced (Lv 1/120 Agility · 0/250M GP · 0/10k Carrion Logs · 0/10k Divinite Bars); SlothObelisk +50 unpriced (0/250M AP · 0/30k Voidia Logs · 0/30k Netherite Bars); bankSpace +10 unpriced (Lv 110/110 Astrology · Mastery 59/60 · 50/50 Golden Stardust (0/5 bought))
  - **Planner:** Astrology 99 timed complete: already reached; Agility 99 timed complete: blocked: No modeled Agility training method at Level 1.; prefix 0 h (0 training, 0 prep): no training step
  - Rosaniya requires Astrology 110, M60 and Golden Stardust 50/100/200/400/800 for successive +10-slot ranks. Generosity gives +10 and competes with another base pillar; Endowment gives +50 and competes with Elite Expertise. Sloth is an Abyssal pillar, AP priced. Bank ranking uses heuristics and cannot price loss of other active pillar bonuses or full acquisition.
  - **coverage:** Expansion constellation and pillar acquisition are absent from base action planning; a +10 rank after spending its dust is not free.

- **Astrology 110, Rosaniya M60 and 50 Golden Stardust; Astrology 110; Astrology mastery: Rosaniya × 60; bank Golden_Stardust × 50** ([state 602](./part-10.md#state-602); fresh; Astrology 110, Rosaniya M60 and 50 Golden Stardust; Astrology 110; Astrology mastery: Rosaniya × 60; bank Golden_Stardust × 50). Bank: next Astrology: Rosaniya rank 1/5 (+10 slots, 50 Golden Stardust); 0 modifier slots; bankSpace +10 ready (Lv 110/110 Astrology · Mastery 60/60 · 50/50 Golden Stardust (0/5 bought)); PillarofGenerosity +10 unpriced (Lv 1/99 Agility · 0/50M GP · 0/5k Gold · 0/5k Silver); ElitePillarOfEndowment +50 unpriced (Lv 1/120 Agility · 0/250M GP · 0/10k Carrion Logs · 0/10k Divinite Bars); SlothObelisk +50 unpriced (0/250M AP · 0/30k Voidia Logs · 0/30k Netherite Bars)
  - **Planner:** Astrology 99 timed complete: already reached; Agility 99 timed complete: blocked: No modeled Agility training method at Level 1.; prefix 0 h (0 training, 0 prep): no training step
  - Rosaniya requires Astrology 110, M60 and Golden Stardust 50/100/200/400/800 for successive +10-slot ranks. Generosity gives +10 and competes with another base pillar; Endowment gives +50 and competes with Elite Expertise. Sloth is an Abyssal pillar, AP priced. Bank ranking uses heuristics and cannot price loss of other active pillar bonuses or full acquisition.
  - **coverage:** Expansion constellation and pillar acquisition are absent from base action planning; a +10 rank after spending its dust is not free.

- **Astrology 110, Rosaniya M60; first +10 bank rank bought with prior 50 Golden Stardust; Astrology 110; Astrology mastery: Rosaniya × 60; Rosaniya ranks 0/0/0, unique 0/1/0** ([state 603](./part-10.md#state-603); fresh; Astrology 110, Rosaniya M60; first +10 bank rank bought with prior 50 Golden Stardust; Astrology 110; Astrology mastery: Rosaniya × 60; Rosaniya ranks 0/0/0, unique 0/1/0). Bank: next Shop: Extra Bank Slot (34 GP); 10 modifier slots; PillarofGenerosity +10 unpriced (Lv 1/99 Agility · 0/50M GP · 0/5k Gold · 0/5k Silver); ElitePillarOfEndowment +50 unpriced (Lv 1/120 Agility · 0/250M GP · 0/10k Carrion Logs · 0/10k Divinite Bars); SlothObelisk +50 unpriced (0/250M AP · 0/30k Voidia Logs · 0/30k Netherite Bars); bankSpace +10 unpriced (Lv 110/110 Astrology · Mastery 60/60 · 0/100 Golden Stardust (1/5 bought))
  - **Planner:** Astrology 99 timed complete: already reached; Agility 99 timed complete: blocked: No modeled Agility training method at Level 1.; prefix 0 h (0 training, 0 prep): no training step
  - Rosaniya requires Astrology 110, M60 and Golden Stardust 50/100/200/400/800 for successive +10-slot ranks. Generosity gives +10 and competes with another base pillar; Endowment gives +50 and competes with Elite Expertise. Sloth is an Abyssal pillar, AP priced. Bank ranking uses heuristics and cannot price loss of other active pillar bonuses or full acquisition.
  - **coverage:** Expansion constellation and pillar acquisition are absent from base action planning; a +10 rank after spending its dust is not free.

### [Astrology/Abyssal Training · revision 87030](https://wiki.melvoridle.com/index.php?title=Astrology/Abyssal_Training&oldid=87030)

[astrology-abyssal-training](../strategies/astrology-abyssal-training.md). Wiki warns this may be outdated; last updated for 1.3. Into the Abyss.

<a id="astrology-abyssal-training--rush"></a>

#### astrology-abyssal-training:rush

**Rush Abyssal level 60 and unlock the skill tree.** Study highest unlocked Abyssal constellation and follow the stated A/B/C/D node order; compare −71% base, −78% final interval and AXP gear.

**Inputs:** Guide setup is conditional on owning the expansion, prerequisites and mode; not a universal base-game route.

**Output:** Supported visible base-effect and bank comparisons or explicit unsupported transition. **Code:** save/modifiers.ts collectActiveModifiers; current-skill-methods.ts currentSkillMethods; skillcape-routes.ts; advice/bank-slot.ts computeBankSlotAdvice

<!-- evidence astrology-abyssal-training:rush f8514d9bd743b45d25795ad936680bf220733d6c381a478e2aa5e26b1ba9e47b -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** non-combat-skills-completion.md; skill-and-mastery-formulas.md; bank-and-progression.md

**Not modeled:** Into the Abyss action and progression catalogs are not modeled in the Base Cape estimator; cannot compute AXP, AP costs, Abyssal mastery, skill-tree unlocks, charges or the sequence. Current Melvor component probes show shared effects only, not Abyssal rates. Tree allocations and realm gates cannot be evaluated; guide timings ignore 50 ms ticks and cannot be used as measured intervals.

- **Astrology 70 shared baseline; Astrology 70** ([state 580](./part-10.md#state-580); fresh; Astrology 70 shared baseline; Astrology 70). Astrology 70: eligible 8; Astrology: Ko 73200 XP/h, 3 s, Stardust × 0.05, Golden_Stardust × 0.02 per action, inputs none; Astrology: Arachi 63600 XP/h, 3 s, Stardust × 0.05, Golden_Stardust × 0.02 per action, inputs none. Current mastery all 1.
  - **Planner:** Astrology 99 timed complete: route 136.5 h (136.5 training, 0 prep): Astrology: Ko → 80, Astrology: Tellus → 90, Astrology: Hyden → 95, Astrology: Qimican → 99; Mastery: no plan returned; Bank: next Shop: Extra Bank Slot (34 GP); 0 modifier slots; bankSpace +10 unpriced (Lv 70/110 Astrology · Mastery 1/60 · 0/50 Golden Stardust (0/5 bought))
  - self-supply: 3 active + 0 passive s, 61 XP incl. prep, 0 GP up front, idle; saved stock: 3 active + 0 passive s, 61 XP incl. prep, 0 GP up front, idle. These are at the present checkpoint, not a summed 1–99 route. Stardust and Golden Stardust are products; potion replacement and ingredients must be sourced.
  - **coverage:** The action catalog includes base constellations only; ToTH 100–120 constellation actions and route progression are absent, even if their purchased modifiers are captured.

- **Astrology 70 with already obtained Candelabra; Astrology 70; Consumable: Candelabra_Lit** ([state 581](./part-10.md#state-581); fresh; Astrology 70 with already obtained Candelabra; Astrology 70; Consumable: Candelabra_Lit). Astrology 70: eligible 8; Astrology: Ko 73200 XP/h, 3 s, Stardust × 0.05, Golden_Stardust × 0.02 per action, inputs none; Astrology: Arachi 63600 XP/h, 3 s, Stardust × 0.05, Golden_Stardust × 0.02 per action, inputs none. Current mastery all 1.
  - **Planner:** Astrology 99 timed complete: route 136.5 h (136.5 training, 0 prep): Astrology: Ko → 80, Astrology: Tellus → 90, Astrology: Hyden → 95, Astrology: Qimican → 99; Mastery: no plan returned; Bank: next Shop: Extra Bank Slot (34 GP); 0 modifier slots; bankSpace +10 unpriced (Lv 70/110 Astrology · Mastery 1/60 · 0/50 Golden Stardust (0/5 bought))
  - self-supply: 3 active + 0 passive s, 61 XP incl. prep, 0 GP up front, idle; saved stock: 3 active + 0 passive s, 61 XP incl. prep, 0 GP up front, idle. These are at the present checkpoint, not a summed 1–99 route. Stardust and Golden Stardust are products; potion replacement and ingredients must be sourced.
  - **coverage:** The action catalog includes base constellations only; ToTH 100–120 constellation actions and route progression are absent, even if their purchased modifiers are captured.

- **Astrology 70 with already obtained Golem Gloves; Astrology 70; Gloves: Golem_Gloves** ([state 582](./part-10.md#state-582); fresh; Astrology 70 with already obtained Golem Gloves; Astrology 70; Gloves: Golem_Gloves). Astrology 70: eligible 8; Astrology: Ko 69714.29 XP/h, 3.15 s, Stardust × 0.05, Golden_Stardust × 0.02 per action, inputs none; Astrology: Arachi 60571.43 XP/h, 3.15 s, Stardust × 0.05, Golden_Stardust × 0.02 per action, inputs none. Current mastery all 1.
  - **Planner:** Astrology 99 timed complete: route 143.33 h (143.33 training, 0 prep): Astrology: Ko → 80, Astrology: Tellus → 90, Astrology: Hyden → 95, Astrology: Qimican → 99; Mastery: no plan returned; Bank: next Shop: Extra Bank Slot (34 GP); 0 modifier slots; bankSpace +10 unpriced (Lv 70/110 Astrology · Mastery 1/60 · 0/50 Golden Stardust (0/5 bought))
  - self-supply: 3.15 active + 0 passive s, 61 XP incl. prep, 0 GP up front, idle; saved stock: 3.15 active + 0 passive s, 61 XP incl. prep, 0 GP up front, idle. These are at the present checkpoint, not a summed 1–99 route. Stardust and Golden Stardust are products; potion replacement and ingredients must be sourced.
  - **coverage:** The action catalog includes base constellations only; ToTH 100–120 constellation actions and route progression are absent, even if their purchased modifiers are captured.

- **Astrology 70 with already obtained Zon; Astrology 70; melvorItA:Zon** ([state 583](./part-10.md#state-583); fresh; Astrology 70 with already obtained Zon; Astrology 70; melvorItA:Zon). Astrology 70: eligible 8; Astrology: Ko 75724.14 XP/h, 2.9 s, Stardust × 0.05, Golden_Stardust × 0.02 per action, inputs none; Astrology: Arachi 65793.1 XP/h, 2.9 s, Stardust × 0.05, Golden_Stardust × 0.02 per action, inputs none. Current mastery all 1.
  - **Planner:** Astrology 99 timed complete: route 131.95 h (131.95 training, 0 prep): Astrology: Ko → 80, Astrology: Tellus → 90, Astrology: Hyden → 95, Astrology: Qimican → 99; Mastery: no plan returned; Bank: next Shop: Extra Bank Slot (34 GP); 0 modifier slots; bankSpace +10 unpriced (Lv 70/110 Astrology · Mastery 1/60 · 0/50 Golden Stardust (0/5 bought))
  - self-supply: 2.9 active + 0 passive s, 61 XP incl. prep, 0 GP up front, idle; saved stock: 2.9 active + 0 passive s, 61 XP incl. prep, 0 GP up front, idle. These are at the present checkpoint, not a summed 1–99 route. Stardust and Golden Stardust are products; potion replacement and ingredients must be sourced.
  - **coverage:** The action catalog includes base constellations only; ToTH 100–120 constellation actions and route progression are absent, even if their purchased modifiers are captured.

<a id="astrology-abyssal-training--mastery"></a>

#### astrology-abyssal-training:mastery

**Finish constellation mastery and buy modifiers.** After A60, train constellations to M99, reserve dust until 50% pool, and compare Corrupted Light or Agility 6-2.

**Inputs:** Guide setup is conditional on owning the expansion, prerequisites and mode; not a universal base-game route.

**Output:** Supported visible base-effect and bank comparisons or explicit unsupported transition. **Code:** save/modifiers.ts collectActiveModifiers; current-skill-methods.ts currentSkillMethods; skillcape-routes.ts; advice/bank-slot.ts computeBankSlotAdvice

<!-- evidence astrology-abyssal-training:mastery b90b30708e97809b16e5be64b58d39e9ca56742d01abe2e8b5aa9c8d723b1c1d -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** non-combat-skills-completion.md; skill-and-mastery-formulas.md; bank-and-progression.md

**Not modeled:** Into the Abyss action and progression catalogs are not modeled in the Base Cape estimator; cannot compute AXP, AP costs, Abyssal mastery, skill-tree unlocks, charges or the sequence. Current Melvor component probes show shared effects only, not Abyssal rates. Abyssal slot and skill gates, Stardust, and pool price are absent; quoted 12,750/12,112 dust are guide estimates, not measured production.

- **Astrology 70; Ko M80 detour, no purchased upgrades; Astrology 70; Astrology mastery: Ko × 80** ([state 598](./part-10.md#state-598); fresh; Astrology 70; Ko M80 detour, no purchased upgrades; Astrology 70; Astrology mastery: Ko × 80). Ko M80, standard 0 unlock M1, 0/8; standard 1 unlock M40, 0/8; standard 2 unlock M80, 0/8; unique 0 unlock M20, 0/5; unique 1 unlock M60, 0/5; unique 2 unlock M99, 0/5. Five slots unlock by M80, but each rank still costs Stardust or Golden Stardust; M99 opens the sixth.
  - **Planner:** Astrology 99 timed complete: route 136.5 h (136.5 training, 0 prep): Astrology: Ko → 80, Astrology: Tellus → 90, Astrology: Hyden → 95, Astrology: Qimican → 99; Mastery: no plan returned; Bank: next Shop: Extra Bank Slot (34 GP); 0 modifier slots; bankSpace +10 unpriced (Lv 70/110 Astrology · Mastery 1/60 · 0/50 Golden Stardust (0/5 bought))
  - Same-state direct mastery diagnostic, each forced action reaches M99: Ko first: all base M99, Train Ko (Lv 80→99); 442.55 active h, 0 gather h; pool: Build the pool to 95%, then spend the excess on Qimican, Arachi, Tellus, Hyden.; Deedree first: all base M99, Train Deedree (Lv 1→99); 439.18 active h, 0 gather h; pool: Build the pool to 95%, then spend the excess on Qimican, Syllia, Tellus, Vale.. It cannot stop at M80 or automatically buy modifiers; it is not the guide's five-slot detour.
  - **coverage:** A benefit of an M80 detour depends on which upgrades are bought and future activities; no hard-coded detour duration or assumed purchase.

### [Cartography/Training · revision 86833](https://wiki.melvoridle.com/index.php?title=Cartography/Training&oldid=86833)

[cartography-training](../strategies/cartography-training.md). Version not stated. Atlas of Discovery.

<a id="cartography-training--setup"></a>

#### cartography-training:setup

**Set up the example survey route.** Compare interval and XP gear for finite survey XP, Cartography 120, Nysa and cap-sensitive leveling.

**Inputs:** Guide setup is conditional on owning the expansion, prerequisites and mode; not a universal base-game route.

**Output:** Supported visible base-effect and bank comparisons or explicit unsupported transition. **Code:** save/modifiers.ts collectActiveModifiers; current-skill-methods.ts currentSkillMethods; skillcape-routes.ts; advice/bank-slot.ts computeBankSlotAdvice

<!-- evidence cartography-training:setup f8514d9bd743b45d25795ad936680bf220733d6c381a478e2aa5e26b1ba9e47b -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** non-combat-skills-completion.md; skill-and-mastery-formulas.md; bank-and-progression.md

**Not modeled:** Atlas survey and excavation actions, maps, map exhaustion, tool levels, artefact drop chances and movement are not in the base skill methods. Banking estimates are heuristic and cannot replace a replay of the guide path. Adventure and Ancient Relics cap management cannot be evaluated as Standard rates.

- **Astrology 70 shared baseline; Astrology 70** ([state 580](./part-10.md#state-580); fresh; Astrology 70 shared baseline; Astrology 70). Astrology 70: eligible 8; Astrology: Ko 73200 XP/h, 3 s, Stardust × 0.05, Golden_Stardust × 0.02 per action, inputs none; Astrology: Arachi 63600 XP/h, 3 s, Stardust × 0.05, Golden_Stardust × 0.02 per action, inputs none. Current mastery all 1.
  - **Planner:** Astrology 99 timed complete: route 136.5 h (136.5 training, 0 prep): Astrology: Ko → 80, Astrology: Tellus → 90, Astrology: Hyden → 95, Astrology: Qimican → 99; Mastery: no plan returned; Bank: next Shop: Extra Bank Slot (34 GP); 0 modifier slots; bankSpace +10 unpriced (Lv 70/110 Astrology · Mastery 1/60 · 0/50 Golden Stardust (0/5 bought))
  - self-supply: 3 active + 0 passive s, 61 XP incl. prep, 0 GP up front, idle; saved stock: 3 active + 0 passive s, 61 XP incl. prep, 0 GP up front, idle. These are at the present checkpoint, not a summed 1–99 route. Stardust and Golden Stardust are products; potion replacement and ingredients must be sourced.
  - **coverage:** The action catalog includes base constellations only; ToTH 100–120 constellation actions and route progression are absent, even if their purchased modifiers are captured.

- **Astrology 70 with already obtained Candelabra; Astrology 70; Consumable: Candelabra_Lit** ([state 581](./part-10.md#state-581); fresh; Astrology 70 with already obtained Candelabra; Astrology 70; Consumable: Candelabra_Lit). Astrology 70: eligible 8; Astrology: Ko 73200 XP/h, 3 s, Stardust × 0.05, Golden_Stardust × 0.02 per action, inputs none; Astrology: Arachi 63600 XP/h, 3 s, Stardust × 0.05, Golden_Stardust × 0.02 per action, inputs none. Current mastery all 1.
  - **Planner:** Astrology 99 timed complete: route 136.5 h (136.5 training, 0 prep): Astrology: Ko → 80, Astrology: Tellus → 90, Astrology: Hyden → 95, Astrology: Qimican → 99; Mastery: no plan returned; Bank: next Shop: Extra Bank Slot (34 GP); 0 modifier slots; bankSpace +10 unpriced (Lv 70/110 Astrology · Mastery 1/60 · 0/50 Golden Stardust (0/5 bought))
  - self-supply: 3 active + 0 passive s, 61 XP incl. prep, 0 GP up front, idle; saved stock: 3 active + 0 passive s, 61 XP incl. prep, 0 GP up front, idle. These are at the present checkpoint, not a summed 1–99 route. Stardust and Golden Stardust are products; potion replacement and ingredients must be sourced.
  - **coverage:** The action catalog includes base constellations only; ToTH 100–120 constellation actions and route progression are absent, even if their purchased modifiers are captured.

- **Astrology 70 with already obtained Golem Gloves; Astrology 70; Gloves: Golem_Gloves** ([state 582](./part-10.md#state-582); fresh; Astrology 70 with already obtained Golem Gloves; Astrology 70; Gloves: Golem_Gloves). Astrology 70: eligible 8; Astrology: Ko 69714.29 XP/h, 3.15 s, Stardust × 0.05, Golden_Stardust × 0.02 per action, inputs none; Astrology: Arachi 60571.43 XP/h, 3.15 s, Stardust × 0.05, Golden_Stardust × 0.02 per action, inputs none. Current mastery all 1.
  - **Planner:** Astrology 99 timed complete: route 143.33 h (143.33 training, 0 prep): Astrology: Ko → 80, Astrology: Tellus → 90, Astrology: Hyden → 95, Astrology: Qimican → 99; Mastery: no plan returned; Bank: next Shop: Extra Bank Slot (34 GP); 0 modifier slots; bankSpace +10 unpriced (Lv 70/110 Astrology · Mastery 1/60 · 0/50 Golden Stardust (0/5 bought))
  - self-supply: 3.15 active + 0 passive s, 61 XP incl. prep, 0 GP up front, idle; saved stock: 3.15 active + 0 passive s, 61 XP incl. prep, 0 GP up front, idle. These are at the present checkpoint, not a summed 1–99 route. Stardust and Golden Stardust are products; potion replacement and ingredients must be sourced.
  - **coverage:** The action catalog includes base constellations only; ToTH 100–120 constellation actions and route progression are absent, even if their purchased modifiers are captured.

- **Astrology 70 with already obtained Zon; Astrology 70; melvorItA:Zon** ([state 583](./part-10.md#state-583); fresh; Astrology 70 with already obtained Zon; Astrology 70; melvorItA:Zon). Astrology 70: eligible 8; Astrology: Ko 75724.14 XP/h, 2.9 s, Stardust × 0.05, Golden_Stardust × 0.02 per action, inputs none; Astrology: Arachi 65793.1 XP/h, 2.9 s, Stardust × 0.05, Golden_Stardust × 0.02 per action, inputs none. Current mastery all 1.
  - **Planner:** Astrology 99 timed complete: route 131.95 h (131.95 training, 0 prep): Astrology: Ko → 80, Astrology: Tellus → 90, Astrology: Hyden → 95, Astrology: Qimican → 99; Mastery: no plan returned; Bank: next Shop: Extra Bank Slot (34 GP); 0 modifier slots; bankSpace +10 unpriced (Lv 70/110 Astrology · Mastery 1/60 · 0/50 Golden Stardust (0/5 bought))
  - self-supply: 2.9 active + 0 passive s, 61 XP incl. prep, 0 GP up front, idle; saved stock: 2.9 active + 0 passive s, 61 XP incl. prep, 0 GP up front, idle. These are at the present checkpoint, not a summed 1–99 route. Stardust and Golden Stardust are products; potion replacement and ingredients must be sourced.
  - **coverage:** The action catalog includes base constellations only; ToTH 100–120 constellation actions and route progression are absent, even if their purchased modifiers are captured.

<a id="cartography-training--early-unlocks"></a>

#### cartography-training:early-unlocks

**Early speed unlocks: Old Spyglass and Cartographer’s Enhancement.** Survey Port, open Old Village and Monuments, find Old Spyglass at Coral Wreckage and consider map refinement or Cartographer’s Enhancement.

**Inputs:** Guide setup is conditional on owning the expansion, prerequisites and mode; not a universal base-game route.

**Output:** Supported visible base-effect and bank comparisons or explicit unsupported transition. **Code:** save/modifiers.ts collectActiveModifiers; current-skill-methods.ts currentSkillMethods; skillcape-routes.ts; advice/bank-slot.ts computeBankSlotAdvice

<!-- evidence cartography-training:early-unlocks 3e03166e3193b0df44d45f5f6fc6d750e1fea76c0bf73c98fbfae9d06931ab7e -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** non-combat-skills-completion.md; skill-and-mastery-formulas.md; bank-and-progression.md

**Not modeled:** Atlas survey and excavation actions, maps, map exhaustion, tool levels, artefact drop chances and movement are not in the base skill methods. Banking estimates are heuristic and cannot replace a replay of the guide path. Guide time estimates include uncertain artifact values and unfinished maps, with separate GP and paper costs; they are not fabricated as planner results.

- **economy** ([state 2](./part-10.md#state-2); economy). POIs: OldVillage not recorded as surveyed (catalog q=13, r=11); FishermansEnclave not recorded as surveyed (catalog q=22, r=11); OldMine not recorded as surveyed (catalog q=23, r=3); AbandonedVeinMine not recorded as surveyed (catalog q=22, r=4); Monolith not recorded as surveyed (catalog q=5, r=8); EdgeOfDarkness not recorded as surveyed (catalog q=31, r=-15); PinkKraken not recorded as surveyed (catalog q=4, r=14); WesternLighthouse not recorded as surveyed (catalog q=1, r=18); SouthernLighthouse not recorded as surveyed (catalog q=12, r=12); WatchfulShip not recorded as surveyed (catalog q=14, r=13); SadgeKraken not recorded as surveyed (catalog q=12, r=15); SeaNoodle not recorded as surveyed (catalog q=23, r=14); CapitalCityLighthouse not recorded as surveyed (catalog q=27, r=0); PushySailor not recorded as surveyed (catalog q=29, r=-5). Save coordinates are catalog axial q/r, not necessarily the guide's displayed coordinates.
  - **Planner:** Bank: next Shop: Extra Bank Slot (34 GP); 0 modifier slots; museum-10 +1 unpriced (0 / 10 donations); museum-20 +1 unpriced (0 / 20 donations); museum-30 +1 unpriced (0 / 30 donations); museum-40 +1 unpriced (0 / 40 donations); museum-50 +1 unpriced (0 / 50 donations); museum-60 +1 unpriced (0 / 60 donations); museum-70 +1 unpriced (0 / 70 donations); museum-80 +1 unpriced (0 / 80 donations); museum-90 +1 unpriced (0 / 90 donations); museum-100 +8 unpriced (0 / 100 donations); museum-110 +1 unpriced (0 / 110 donations); museum-120 +1 unpriced (0 / 120 donations); museum-130 +1 unpriced (0 / 130 donations); museum-140 +1 unpriced (0 / 140 donations); museum-150 +1 unpriced (0 / 150 donations); museum-160 +1 unpriced (0 / 160 donations); museum-170 +1 unpriced (0 / 170 donations); museum-180 +1 unpriced (0 / 180 donations); museum-190 +1 unpriced (0 / 190 donations); museum-200 +16 unpriced (0 / 200 donations); museum-210 +1 unpriced (0 / 210 donations); museum-220 +1 unpriced (0 / 220 donations); museum-230 +1 unpriced (0 / 230 donations); museum-240 +1 unpriced (0 / 240 donations); museum-250 +1 unpriced (0 / 250 donations); museum-260 +1 unpriced (0 / 260 donations); museum-271 +30 unpriced (0 / 271 donations); cartography-100 +5 unpriced (0 / 100 mastered hexes); cartography-200 +10 unpriced (0 / 200 mastered hexes); cartography-300 +25 unpriced (0 / 300 mastered hexes); cartography-500 +15 unpriced (0 / 500 mastered hexes); cartography-750 +45 unpriced (0 / 750 mastered hexes); AoD11 +3 unpriced (0 / 20 POIs); AoD17 +10 unpriced (0 / 75 POIs); AoD18 +20 unpriced (0 / 132 POIs); Woodcutting 99 timed complete: route 389.33 h (389.33 training, 0 prep): Woodcutting: Yew Tree → 65, Woodcutting: Yew Tree → 75, Woodcutting: Yew Tree → 80, Woodcutting: Yew Tree → 90, Woodcutting: Redwood Tree → 99; Fishing 99 timed complete: route 165.55 h (165.55 training, 0 prep): Fishing: Raw Fanfish → 65, Fishing: Raw Fanfish → 70, Fishing: Raw Shark → 75, Fishing: Raw Cave Fish → 80, Fishing: Raw Cave Fish → 85, Fishing: Raw Manta Ray → 95, Fishing: Raw Whale → 99
  - No currently eligible Redwood producer. No Cursed Log producer indexed. Ship requirements (28,000 Redwood, 12,000 Cursed and crystals) and combat/Timber routes are not automatically supplied by this comparison.
  - **coverage:** Atlas survey and excavation actions, maps, map exhaustion, tool levels, artefact drop chances and movement are not in the base skill methods. Banking estimates are heuristic and cannot replace a replay of the guide path.

<a id="cartography-training--temporary"></a>

#### cartography-training:temporary

**Bank eight temporary interval bonuses.** Survey eight one-time POIs but defer discovery to preserve −2% survey interval for ten moves each; discover Fisherman’s Enclave and mines.

**Inputs:** Guide setup is conditional on owning the expansion, prerequisites and mode; not a universal base-game route.

**Output:** Supported visible base-effect and bank comparisons or explicit unsupported transition. **Code:** save/modifiers.ts collectActiveModifiers; current-skill-methods.ts currentSkillMethods; skillcape-routes.ts; advice/bank-slot.ts computeBankSlotAdvice

<!-- evidence cartography-training:temporary 7b97910a215ae55fb05f982f5666159112dc4d9275866629a4b45b8126002039 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** non-combat-skills-completion.md; skill-and-mastery-formulas.md; bank-and-progression.md

**Not modeled:** Atlas survey and excavation actions, maps, map exhaustion, tool levels, artefact drop chances and movement are not in the base skill methods. Banking estimates are heuristic and cannot replace a replay of the guide path. POI discovery and save state are observable, but the adapter models only the occupied discovered POI, not temporary travel-duration bonuses. See fishing-areas.md: Shallow Shores itself has no POI gate; Fisherman’s Enclave opens its own fishing area.

- **fresh** ([state 1](./part-10.md#state-1); fresh). POIs: OldVillage not recorded as surveyed (catalog q=13, r=11); FishermansEnclave not recorded as surveyed (catalog q=22, r=11); OldMine not recorded as surveyed (catalog q=23, r=3); AbandonedVeinMine not recorded as surveyed (catalog q=22, r=4); Monolith not recorded as surveyed (catalog q=5, r=8); EdgeOfDarkness not recorded as surveyed (catalog q=31, r=-15); PinkKraken not recorded as surveyed (catalog q=4, r=14); WesternLighthouse not recorded as surveyed (catalog q=1, r=18); SouthernLighthouse not recorded as surveyed (catalog q=12, r=12); WatchfulShip not recorded as surveyed (catalog q=14, r=13); SadgeKraken not recorded as surveyed (catalog q=12, r=15); SeaNoodle not recorded as surveyed (catalog q=23, r=14); CapitalCityLighthouse not recorded as surveyed (catalog q=27, r=0); PushySailor not recorded as surveyed (catalog q=29, r=-5). Save coordinates are catalog axial q/r, not necessarily the guide's displayed coordinates.
  - **Planner:** Bank: next Shop: Extra Bank Slot (34 GP); 0 modifier slots; museum-10 +1 unpriced (0 / 10 donations); museum-20 +1 unpriced (0 / 20 donations); museum-30 +1 unpriced (0 / 30 donations); museum-40 +1 unpriced (0 / 40 donations); museum-50 +1 unpriced (0 / 50 donations); museum-60 +1 unpriced (0 / 60 donations); museum-70 +1 unpriced (0 / 70 donations); museum-80 +1 unpriced (0 / 80 donations); museum-90 +1 unpriced (0 / 90 donations); museum-100 +8 unpriced (0 / 100 donations); museum-110 +1 unpriced (0 / 110 donations); museum-120 +1 unpriced (0 / 120 donations); museum-130 +1 unpriced (0 / 130 donations); museum-140 +1 unpriced (0 / 140 donations); museum-150 +1 unpriced (0 / 150 donations); museum-160 +1 unpriced (0 / 160 donations); museum-170 +1 unpriced (0 / 170 donations); museum-180 +1 unpriced (0 / 180 donations); museum-190 +1 unpriced (0 / 190 donations); museum-200 +16 unpriced (0 / 200 donations); museum-210 +1 unpriced (0 / 210 donations); museum-220 +1 unpriced (0 / 220 donations); museum-230 +1 unpriced (0 / 230 donations); museum-240 +1 unpriced (0 / 240 donations); museum-250 +1 unpriced (0 / 250 donations); museum-260 +1 unpriced (0 / 260 donations); museum-271 +30 unpriced (0 / 271 donations); cartography-100 +5 unpriced (0 / 100 mastered hexes); cartography-200 +10 unpriced (0 / 200 mastered hexes); cartography-300 +25 unpriced (0 / 300 mastered hexes); cartography-500 +15 unpriced (0 / 500 mastered hexes); cartography-750 +45 unpriced (0 / 750 mastered hexes); AoD11 +3 unpriced (0 / 20 POIs); AoD17 +10 unpriced (0 / 75 POIs); AoD18 +20 unpriced (0 / 132 POIs); Woodcutting 99 timed complete: route 403.81 h (403.81 training, 0 prep): Woodcutting: Normal Tree → 10, Woodcutting: Oak Tree → 20, Woodcutting: Oak Tree → 25, Woodcutting: Willow Tree → 35, Woodcutting: Teak Tree → 40, Woodcutting: Teak Tree → 45, Woodcutting: Maple Tree → 50, Woodcutting: Maple Tree → 55, Woodcutting: Mahogany Tree → 60, Woodcutting: Yew Tree → 65, Woodcutting: Yew Tree → 75, Woodcutting: Yew Tree → 80, Woodcutting: Yew Tree → 90, Woodcutting: Redwood Tree → 99; Fishing 99 timed complete: route 177.51 h (177.51 training, 0 prep): Fishing: Raw Shrimp → 5, Fishing: Raw Sardine → 8, Fishing: Raw Blowfish → 10, Fishing: Raw Herring → 15, Fishing: Raw Herring → 20, Fishing: Raw Trout → 30, Fishing: Raw Poison Fish → 35, Fishing: Raw Salmon → 40, Fishing: Raw Lobster → 45, Fishing: Raw Lobster → 50, Fishing: Raw Anglerfish → 55, Fishing: Raw Fanfish → 60, Fishing: Raw Fanfish → 65, Fishing: Raw Fanfish → 70, Fishing: Raw Shark → 75, Fishing: Raw Cave Fish → 80, Fishing: Raw Cave Fish → 85, Fishing: Raw Manta Ray → 95, Fishing: Raw Whale → 99
  - No currently eligible Redwood producer. No Cursed Log producer indexed. Ship requirements (28,000 Redwood, 12,000 Cursed and crystals) and combat/Timber routes are not automatically supplied by this comparison.
  - **coverage:** Atlas survey and excavation actions, maps, map exhaustion, tool levels, artefact drop chances and movement are not in the base skill methods. Banking estimates are heuristic and cannot replace a replay of the guide path.

<a id="cartography-training--ships"></a>

#### cartography-training:ships

**Optional late ship upgrades: compare combat and Woodcutting.** Compare combat chart/witch task with Cursed Tree Woodcutting and the roughly 35-hour ship-upgrade break-even.

**Inputs:** Guide setup is conditional on owning the expansion, prerequisites and mode; not a universal base-game route.

**Output:** Supported visible base-effect and bank comparisons or explicit unsupported transition. **Code:** save/modifiers.ts collectActiveModifiers; current-skill-methods.ts currentSkillMethods; skillcape-routes.ts; advice/bank-slot.ts computeBankSlotAdvice

<!-- evidence cartography-training:ships 3e03166e3193b0df44d45f5f6fc6d750e1fea76c0bf73c98fbfae9d06931ab7e -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** non-combat-skills-completion.md; skill-and-mastery-formulas.md; bank-and-progression.md

**Not modeled:** Atlas survey and excavation actions, maps, map exhaustion, tool levels, artefact drop chances and movement are not in the base skill methods. Banking estimates are heuristic and cannot replace a replay of the guide path. Combat detour, excavation, Cursed Tree acquisition, SC and Refined Pure Crystal cannot be priced as a single path. Quoted 9.5/25.4 h Woodcutting are guide examples, not the current saved rates.

- **economy** ([state 2](./part-10.md#state-2); economy). POIs: OldVillage not recorded as surveyed (catalog q=13, r=11); FishermansEnclave not recorded as surveyed (catalog q=22, r=11); OldMine not recorded as surveyed (catalog q=23, r=3); AbandonedVeinMine not recorded as surveyed (catalog q=22, r=4); Monolith not recorded as surveyed (catalog q=5, r=8); EdgeOfDarkness not recorded as surveyed (catalog q=31, r=-15); PinkKraken not recorded as surveyed (catalog q=4, r=14); WesternLighthouse not recorded as surveyed (catalog q=1, r=18); SouthernLighthouse not recorded as surveyed (catalog q=12, r=12); WatchfulShip not recorded as surveyed (catalog q=14, r=13); SadgeKraken not recorded as surveyed (catalog q=12, r=15); SeaNoodle not recorded as surveyed (catalog q=23, r=14); CapitalCityLighthouse not recorded as surveyed (catalog q=27, r=0); PushySailor not recorded as surveyed (catalog q=29, r=-5). Save coordinates are catalog axial q/r, not necessarily the guide's displayed coordinates.
  - **Planner:** Bank: next Shop: Extra Bank Slot (34 GP); 0 modifier slots; museum-10 +1 unpriced (0 / 10 donations); museum-20 +1 unpriced (0 / 20 donations); museum-30 +1 unpriced (0 / 30 donations); museum-40 +1 unpriced (0 / 40 donations); museum-50 +1 unpriced (0 / 50 donations); museum-60 +1 unpriced (0 / 60 donations); museum-70 +1 unpriced (0 / 70 donations); museum-80 +1 unpriced (0 / 80 donations); museum-90 +1 unpriced (0 / 90 donations); museum-100 +8 unpriced (0 / 100 donations); museum-110 +1 unpriced (0 / 110 donations); museum-120 +1 unpriced (0 / 120 donations); museum-130 +1 unpriced (0 / 130 donations); museum-140 +1 unpriced (0 / 140 donations); museum-150 +1 unpriced (0 / 150 donations); museum-160 +1 unpriced (0 / 160 donations); museum-170 +1 unpriced (0 / 170 donations); museum-180 +1 unpriced (0 / 180 donations); museum-190 +1 unpriced (0 / 190 donations); museum-200 +16 unpriced (0 / 200 donations); museum-210 +1 unpriced (0 / 210 donations); museum-220 +1 unpriced (0 / 220 donations); museum-230 +1 unpriced (0 / 230 donations); museum-240 +1 unpriced (0 / 240 donations); museum-250 +1 unpriced (0 / 250 donations); museum-260 +1 unpriced (0 / 260 donations); museum-271 +30 unpriced (0 / 271 donations); cartography-100 +5 unpriced (0 / 100 mastered hexes); cartography-200 +10 unpriced (0 / 200 mastered hexes); cartography-300 +25 unpriced (0 / 300 mastered hexes); cartography-500 +15 unpriced (0 / 500 mastered hexes); cartography-750 +45 unpriced (0 / 750 mastered hexes); AoD11 +3 unpriced (0 / 20 POIs); AoD17 +10 unpriced (0 / 75 POIs); AoD18 +20 unpriced (0 / 132 POIs); Woodcutting 99 timed complete: route 389.33 h (389.33 training, 0 prep): Woodcutting: Yew Tree → 65, Woodcutting: Yew Tree → 75, Woodcutting: Yew Tree → 80, Woodcutting: Yew Tree → 90, Woodcutting: Redwood Tree → 99; Fishing 99 timed complete: route 165.55 h (165.55 training, 0 prep): Fishing: Raw Fanfish → 65, Fishing: Raw Fanfish → 70, Fishing: Raw Shark → 75, Fishing: Raw Cave Fish → 80, Fishing: Raw Cave Fish → 85, Fishing: Raw Manta Ray → 95, Fishing: Raw Whale → 99
  - No currently eligible Redwood producer. No Cursed Log producer indexed. Ship requirements (28,000 Redwood, 12,000 Cursed and crystals) and combat/Timber routes are not automatically supplied by this comparison.
  - **coverage:** Atlas survey and excavation actions, maps, map exhaustion, tool levels, artefact drop chances and movement are not in the base skill methods. Banking estimates are heuristic and cannot replace a replay of the guide path.

<a id="cartography-training--reveal"></a>

#### cartography-training:reveal

**Reveal the full map without spending the interval boosts on travel.** Get travel discounts, discover eight saved POIs without extra movement, then auto-survey using stated restart points.

**Inputs:** Guide setup is conditional on owning the expansion, prerequisites and mode; not a universal base-game route.

**Output:** Supported visible base-effect and bank comparisons or explicit unsupported transition. **Code:** save/modifiers.ts collectActiveModifiers; current-skill-methods.ts currentSkillMethods; skillcape-routes.ts; advice/bank-slot.ts computeBankSlotAdvice

<!-- evidence cartography-training:reveal 7b97910a215ae55fb05f982f5666159112dc4d9275866629a4b45b8126002039 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** non-combat-skills-completion.md; skill-and-mastery-formulas.md; bank-and-progression.md

**Not modeled:** Atlas survey and excavation actions, maps, map exhaustion, tool levels, artefact drop chances and movement are not in the base skill methods. Banking estimates are heuristic and cannot replace a replay of the guide path. Finite hex grid and one-time buff timing require modeled travel and level gates. Guide omitted intermediate path coordinates; catalog q/r cannot simply be treated as displayed coordinates.

- **fresh** ([state 1](./part-10.md#state-1); fresh). POIs: OldVillage not recorded as surveyed (catalog q=13, r=11); FishermansEnclave not recorded as surveyed (catalog q=22, r=11); OldMine not recorded as surveyed (catalog q=23, r=3); AbandonedVeinMine not recorded as surveyed (catalog q=22, r=4); Monolith not recorded as surveyed (catalog q=5, r=8); EdgeOfDarkness not recorded as surveyed (catalog q=31, r=-15); PinkKraken not recorded as surveyed (catalog q=4, r=14); WesternLighthouse not recorded as surveyed (catalog q=1, r=18); SouthernLighthouse not recorded as surveyed (catalog q=12, r=12); WatchfulShip not recorded as surveyed (catalog q=14, r=13); SadgeKraken not recorded as surveyed (catalog q=12, r=15); SeaNoodle not recorded as surveyed (catalog q=23, r=14); CapitalCityLighthouse not recorded as surveyed (catalog q=27, r=0); PushySailor not recorded as surveyed (catalog q=29, r=-5). Save coordinates are catalog axial q/r, not necessarily the guide's displayed coordinates.
  - **Planner:** Bank: next Shop: Extra Bank Slot (34 GP); 0 modifier slots; museum-10 +1 unpriced (0 / 10 donations); museum-20 +1 unpriced (0 / 20 donations); museum-30 +1 unpriced (0 / 30 donations); museum-40 +1 unpriced (0 / 40 donations); museum-50 +1 unpriced (0 / 50 donations); museum-60 +1 unpriced (0 / 60 donations); museum-70 +1 unpriced (0 / 70 donations); museum-80 +1 unpriced (0 / 80 donations); museum-90 +1 unpriced (0 / 90 donations); museum-100 +8 unpriced (0 / 100 donations); museum-110 +1 unpriced (0 / 110 donations); museum-120 +1 unpriced (0 / 120 donations); museum-130 +1 unpriced (0 / 130 donations); museum-140 +1 unpriced (0 / 140 donations); museum-150 +1 unpriced (0 / 150 donations); museum-160 +1 unpriced (0 / 160 donations); museum-170 +1 unpriced (0 / 170 donations); museum-180 +1 unpriced (0 / 180 donations); museum-190 +1 unpriced (0 / 190 donations); museum-200 +16 unpriced (0 / 200 donations); museum-210 +1 unpriced (0 / 210 donations); museum-220 +1 unpriced (0 / 220 donations); museum-230 +1 unpriced (0 / 230 donations); museum-240 +1 unpriced (0 / 240 donations); museum-250 +1 unpriced (0 / 250 donations); museum-260 +1 unpriced (0 / 260 donations); museum-271 +30 unpriced (0 / 271 donations); cartography-100 +5 unpriced (0 / 100 mastered hexes); cartography-200 +10 unpriced (0 / 200 mastered hexes); cartography-300 +25 unpriced (0 / 300 mastered hexes); cartography-500 +15 unpriced (0 / 500 mastered hexes); cartography-750 +45 unpriced (0 / 750 mastered hexes); AoD11 +3 unpriced (0 / 20 POIs); AoD17 +10 unpriced (0 / 75 POIs); AoD18 +20 unpriced (0 / 132 POIs); Woodcutting 99 timed complete: route 403.81 h (403.81 training, 0 prep): Woodcutting: Normal Tree → 10, Woodcutting: Oak Tree → 20, Woodcutting: Oak Tree → 25, Woodcutting: Willow Tree → 35, Woodcutting: Teak Tree → 40, Woodcutting: Teak Tree → 45, Woodcutting: Maple Tree → 50, Woodcutting: Maple Tree → 55, Woodcutting: Mahogany Tree → 60, Woodcutting: Yew Tree → 65, Woodcutting: Yew Tree → 75, Woodcutting: Yew Tree → 80, Woodcutting: Yew Tree → 90, Woodcutting: Redwood Tree → 99; Fishing 99 timed complete: route 177.51 h (177.51 training, 0 prep): Fishing: Raw Shrimp → 5, Fishing: Raw Sardine → 8, Fishing: Raw Blowfish → 10, Fishing: Raw Herring → 15, Fishing: Raw Herring → 20, Fishing: Raw Trout → 30, Fishing: Raw Poison Fish → 35, Fishing: Raw Salmon → 40, Fishing: Raw Lobster → 45, Fishing: Raw Lobster → 50, Fishing: Raw Anglerfish → 55, Fishing: Raw Fanfish → 60, Fishing: Raw Fanfish → 65, Fishing: Raw Fanfish → 70, Fishing: Raw Shark → 75, Fishing: Raw Cave Fish → 80, Fishing: Raw Cave Fish → 85, Fishing: Raw Manta Ray → 95, Fishing: Raw Whale → 99
  - No currently eligible Redwood producer. No Cursed Log producer indexed. Ship requirements (28,000 Redwood, 12,000 Cursed and crystals) and combat/Timber routes are not automatically supplied by this comparison.
  - **coverage:** Atlas survey and excavation actions, maps, map exhaustion, tool levels, artefact drop chances and movement are not in the base skill methods. Banking estimates are heuristic and cannot replace a replay of the guide path.

<a id="cartography-training--mastery"></a>

#### cartography-training:mastery

**Reach 120, then master all 944 hexes.** Clear high-XP clusters to reach 120, equip the superior cape and then master 944 hexes.

**Inputs:** Guide setup is conditional on owning the expansion, prerequisites and mode; not a universal base-game route.

**Output:** Supported visible base-effect and bank comparisons or explicit unsupported transition. **Code:** save/modifiers.ts collectActiveModifiers; current-skill-methods.ts currentSkillMethods; skillcape-routes.ts; advice/bank-slot.ts computeBankSlotAdvice

<!-- evidence cartography-training:mastery 6f2be6294618d6374df5631253d70a70dafede4c82785677be11a859a27f7d30 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** non-combat-skills-completion.md; skill-and-mastery-formulas.md; bank-and-progression.md

**Not modeled:** Atlas survey and excavation actions, maps, map exhaustion, tool levels, artefact drop chances and movement are not in the base skill methods. Banking estimates are heuristic and cannot replace a replay of the guide path. 944-hex effect and intermediate bank milestones are separate; the guide does not publish its full tile-by-tile level grid.

- **Conditional Atlas Melvor map: first 99 existing hexes already at 864 surveys each, remaining at zero; no bonus claimed; survey time is not free.** ([state 604](./part-10.md#state-604); fresh; Conditional Atlas Melvor map: first 99 existing hexes already at 864 surveys each, remaining at zero; no bonus claimed; survey time is not free.). Bank: next Shop: Extra Bank Slot (34 GP); 0 modifier slots; museum-10 +1 unpriced (0 / 10 donations); museum-20 +1 unpriced (0 / 20 donations); museum-30 +1 unpriced (0 / 30 donations); museum-40 +1 unpriced (0 / 40 donations); museum-50 +1 unpriced (0 / 50 donations); museum-60 +1 unpriced (0 / 60 donations); museum-70 +1 unpriced (0 / 70 donations); museum-80 +1 unpriced (0 / 80 donations); museum-90 +1 unpriced (0 / 90 donations); museum-100 +8 unpriced (0 / 100 donations); museum-110 +1 unpriced (0 / 110 donations); museum-120 +1 unpriced (0 / 120 donations); museum-130 +1 unpriced (0 / 130 donations); museum-140 +1 unpriced (0 / 140 donations); museum-150 +1 unpriced (0 / 150 donations); museum-160 +1 unpriced (0 / 160 donations); museum-170 +1 unpriced (0 / 170 donations); museum-180 +1 unpriced (0 / 180 donations); museum-190 +1 unpriced (0 / 190 donations); museum-200 +16 unpriced (0 / 200 donations); museum-210 +1 unpriced (0 / 210 donations); museum-220 +1 unpriced (0 / 220 donations); museum-230 +1 unpriced (0 / 230 donations); museum-240 +1 unpriced (0 / 240 donations); museum-250 +1 unpriced (0 / 250 donations); museum-260 +1 unpriced (0 / 260 donations); museum-271 +30 unpriced (0 / 271 donations); cartography-100 +5 unpriced (99 / 100 mastered hexes); cartography-200 +10 unpriced (99 / 200 mastered hexes); cartography-300 +25 unpriced (99 / 300 mastered hexes); cartography-500 +15 unpriced (99 / 500 mastered hexes); cartography-750 +45 unpriced (99 / 750 mastered hexes); AoD11 +3 unpriced (0 / 20 discovered · 12 surveyed ready); AoD17 +10 unpriced (0 / 75 discovered · 12 surveyed ready); AoD18 +20 unpriced (0 / 132 discovered · 12 surveyed ready)
  - **Planner:** Bank Shop: Extra Bank Slot (34 GP); next shop 34 GP. Woodcutting 99 timed complete: route 403.81 h (403.81 training, 0 prep): Woodcutting: Normal Tree → 10, Woodcutting: Oak Tree → 20, Woodcutting: Oak Tree → 25, Woodcutting: Willow Tree → 35, Woodcutting: Teak Tree → 40, Woodcutting: Teak Tree → 45, Woodcutting: Maple Tree → 50, Woodcutting: Maple Tree → 55, Woodcutting: Mahogany Tree → 60, Woodcutting: Yew Tree → 65, Woodcutting: Yew Tree → 75, Woodcutting: Yew Tree → 80, Woodcutting: Yew Tree → 90, Woodcutting: Redwood Tree → 99; Fishing 99 timed complete: route 177.51 h (177.51 training, 0 prep): Fishing: Raw Shrimp → 5, Fishing: Raw Sardine → 8, Fishing: Raw Blowfish → 10, Fishing: Raw Herring → 15, Fishing: Raw Herring → 20, Fishing: Raw Trout → 30, Fishing: Raw Poison Fish → 35, Fishing: Raw Salmon → 40, Fishing: Raw Lobster → 45, Fishing: Raw Lobster → 50, Fishing: Raw Anglerfish → 55, Fishing: Raw Fanfish → 60, Fishing: Raw Fanfish → 65, Fishing: Raw Fanfish → 70, Fishing: Raw Shark → 75, Fishing: Raw Cave Fish → 80, Fishing: Raw Cave Fish → 85, Fishing: Raw Manta Ray → 95, Fishing: Raw Whale → 99
  - Hex milestones give 5/10/25/15/45 tokens at 100/200/300/500/750 mastered hexes; Museum gives 78 across its token milestones. Bank estimates for uncompleted hexes, donations and POIs are fixed heuristics, not measured survey, travel or excavation rates. The 944-hex −3% interval is a separate reward, not an extra bank-token milestone.
  - **coverage:** Actual Cartography travel, finite survey XP, one-time POIs, Archaeology excavation, artefacts and map refinement are not represented as current skill methods; prerequisite or sunk survey work is not counted by these instantaneous checkpoint comparisons.

- **Conditional Atlas Melvor map: first 100 existing hexes already at 864 surveys each, remaining at zero; no bonus claimed; survey time is not free.** ([state 605](./part-10.md#state-605); fresh; Conditional Atlas Melvor map: first 100 existing hexes already at 864 surveys each, remaining at zero; no bonus claimed; survey time is not free.). Bank: next Cartography Hex Mastery (100 hexes · +5 slots); 0 modifier slots; cartography-100 +5 ready (100 / 100 mastered hexes); museum-10 +1 unpriced (0 / 10 donations); museum-20 +1 unpriced (0 / 20 donations); museum-30 +1 unpriced (0 / 30 donations); museum-40 +1 unpriced (0 / 40 donations); museum-50 +1 unpriced (0 / 50 donations); museum-60 +1 unpriced (0 / 60 donations); museum-70 +1 unpriced (0 / 70 donations); museum-80 +1 unpriced (0 / 80 donations); museum-90 +1 unpriced (0 / 90 donations); museum-100 +8 unpriced (0 / 100 donations); museum-110 +1 unpriced (0 / 110 donations); museum-120 +1 unpriced (0 / 120 donations); museum-130 +1 unpriced (0 / 130 donations); museum-140 +1 unpriced (0 / 140 donations); museum-150 +1 unpriced (0 / 150 donations); museum-160 +1 unpriced (0 / 160 donations); museum-170 +1 unpriced (0 / 170 donations); museum-180 +1 unpriced (0 / 180 donations); museum-190 +1 unpriced (0 / 190 donations); museum-200 +16 unpriced (0 / 200 donations); museum-210 +1 unpriced (0 / 210 donations); museum-220 +1 unpriced (0 / 220 donations); museum-230 +1 unpriced (0 / 230 donations); museum-240 +1 unpriced (0 / 240 donations); museum-250 +1 unpriced (0 / 250 donations); museum-260 +1 unpriced (0 / 260 donations); museum-271 +30 unpriced (0 / 271 donations); cartography-200 +10 unpriced (100 / 200 mastered hexes); cartography-300 +25 unpriced (100 / 300 mastered hexes); cartography-500 +15 unpriced (100 / 500 mastered hexes); cartography-750 +45 unpriced (100 / 750 mastered hexes); AoD11 +3 unpriced (0 / 20 discovered · 12 surveyed ready); AoD17 +10 unpriced (0 / 75 discovered · 12 surveyed ready); AoD18 +20 unpriced (0 / 132 discovered · 12 surveyed ready)
  - **Planner:** Bank Cartography Hex Mastery (100 hexes · +5 slots); next shop 34 GP. Woodcutting 99 timed complete: route 403.81 h (403.81 training, 0 prep): Woodcutting: Normal Tree → 10, Woodcutting: Oak Tree → 20, Woodcutting: Oak Tree → 25, Woodcutting: Willow Tree → 35, Woodcutting: Teak Tree → 40, Woodcutting: Teak Tree → 45, Woodcutting: Maple Tree → 50, Woodcutting: Maple Tree → 55, Woodcutting: Mahogany Tree → 60, Woodcutting: Yew Tree → 65, Woodcutting: Yew Tree → 75, Woodcutting: Yew Tree → 80, Woodcutting: Yew Tree → 90, Woodcutting: Redwood Tree → 99; Fishing 99 timed complete: route 177.51 h (177.51 training, 0 prep): Fishing: Raw Shrimp → 5, Fishing: Raw Sardine → 8, Fishing: Raw Blowfish → 10, Fishing: Raw Herring → 15, Fishing: Raw Herring → 20, Fishing: Raw Trout → 30, Fishing: Raw Poison Fish → 35, Fishing: Raw Salmon → 40, Fishing: Raw Lobster → 45, Fishing: Raw Lobster → 50, Fishing: Raw Anglerfish → 55, Fishing: Raw Fanfish → 60, Fishing: Raw Fanfish → 65, Fishing: Raw Fanfish → 70, Fishing: Raw Shark → 75, Fishing: Raw Cave Fish → 80, Fishing: Raw Cave Fish → 85, Fishing: Raw Manta Ray → 95, Fishing: Raw Whale → 99
  - Hex milestones give 5/10/25/15/45 tokens at 100/200/300/500/750 mastered hexes; Museum gives 78 across its token milestones. Bank estimates for uncompleted hexes, donations and POIs are fixed heuristics, not measured survey, travel or excavation rates. The 944-hex −3% interval is a separate reward, not an extra bank-token milestone.
  - **coverage:** Actual Cartography travel, finite survey XP, one-time POIs, Archaeology excavation, artefacts and map refinement are not represented as current skill methods; prerequisite or sunk survey work is not counted by these instantaneous checkpoint comparisons.

<a id="cartography-training--bank"></a>

#### cartography-training:bank

**Reach 120, then master all 944 hexes.** Full hex mastery provides a shared interval bonus and intermediate bank tokens.

**Inputs:** Already completed 99 versus 100 real map hexes, no bonus claimed; 864 surveys per mastered hex. No claim that the acquisition is instantaneous.

**Output:** Bank token readiness and normal bank recommendation. **Code:** advice/bank-slot.ts computeBankSlotAdvice

<!-- evidence cartography-training:bank 6f2be6294618d6374df5631253d70a70dafede4c82785677be11a859a27f7d30 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** bank-and-progression.md

- **Conditional Atlas Melvor map: first 99 existing hexes already at 864 surveys each, remaining at zero; no bonus claimed; survey time is not free.** ([state 604](./part-10.md#state-604); fresh; Conditional Atlas Melvor map: first 99 existing hexes already at 864 surveys each, remaining at zero; no bonus claimed; survey time is not free.). Bank: next Shop: Extra Bank Slot (34 GP); 0 modifier slots; museum-10 +1 unpriced (0 / 10 donations); museum-20 +1 unpriced (0 / 20 donations); museum-30 +1 unpriced (0 / 30 donations); museum-40 +1 unpriced (0 / 40 donations); museum-50 +1 unpriced (0 / 50 donations); museum-60 +1 unpriced (0 / 60 donations); museum-70 +1 unpriced (0 / 70 donations); museum-80 +1 unpriced (0 / 80 donations); museum-90 +1 unpriced (0 / 90 donations); museum-100 +8 unpriced (0 / 100 donations); museum-110 +1 unpriced (0 / 110 donations); museum-120 +1 unpriced (0 / 120 donations); museum-130 +1 unpriced (0 / 130 donations); museum-140 +1 unpriced (0 / 140 donations); museum-150 +1 unpriced (0 / 150 donations); museum-160 +1 unpriced (0 / 160 donations); museum-170 +1 unpriced (0 / 170 donations); museum-180 +1 unpriced (0 / 180 donations); museum-190 +1 unpriced (0 / 190 donations); museum-200 +16 unpriced (0 / 200 donations); museum-210 +1 unpriced (0 / 210 donations); museum-220 +1 unpriced (0 / 220 donations); museum-230 +1 unpriced (0 / 230 donations); museum-240 +1 unpriced (0 / 240 donations); museum-250 +1 unpriced (0 / 250 donations); museum-260 +1 unpriced (0 / 260 donations); museum-271 +30 unpriced (0 / 271 donations); cartography-100 +5 unpriced (99 / 100 mastered hexes); cartography-200 +10 unpriced (99 / 200 mastered hexes); cartography-300 +25 unpriced (99 / 300 mastered hexes); cartography-500 +15 unpriced (99 / 500 mastered hexes); cartography-750 +45 unpriced (99 / 750 mastered hexes); AoD11 +3 unpriced (0 / 20 discovered · 12 surveyed ready); AoD17 +10 unpriced (0 / 75 discovered · 12 surveyed ready); AoD18 +20 unpriced (0 / 132 discovered · 12 surveyed ready)
  - **Planner:** Bank Shop: Extra Bank Slot (34 GP); next shop 34 GP. Woodcutting 99 timed complete: route 403.81 h (403.81 training, 0 prep): Woodcutting: Normal Tree → 10, Woodcutting: Oak Tree → 20, Woodcutting: Oak Tree → 25, Woodcutting: Willow Tree → 35, Woodcutting: Teak Tree → 40, Woodcutting: Teak Tree → 45, Woodcutting: Maple Tree → 50, Woodcutting: Maple Tree → 55, Woodcutting: Mahogany Tree → 60, Woodcutting: Yew Tree → 65, Woodcutting: Yew Tree → 75, Woodcutting: Yew Tree → 80, Woodcutting: Yew Tree → 90, Woodcutting: Redwood Tree → 99; Fishing 99 timed complete: route 177.51 h (177.51 training, 0 prep): Fishing: Raw Shrimp → 5, Fishing: Raw Sardine → 8, Fishing: Raw Blowfish → 10, Fishing: Raw Herring → 15, Fishing: Raw Herring → 20, Fishing: Raw Trout → 30, Fishing: Raw Poison Fish → 35, Fishing: Raw Salmon → 40, Fishing: Raw Lobster → 45, Fishing: Raw Lobster → 50, Fishing: Raw Anglerfish → 55, Fishing: Raw Fanfish → 60, Fishing: Raw Fanfish → 65, Fishing: Raw Fanfish → 70, Fishing: Raw Shark → 75, Fishing: Raw Cave Fish → 80, Fishing: Raw Cave Fish → 85, Fishing: Raw Manta Ray → 95, Fishing: Raw Whale → 99
  - Hex milestones give 5/10/25/15/45 tokens at 100/200/300/500/750 mastered hexes; Museum gives 78 across its token milestones. Bank estimates for uncompleted hexes, donations and POIs are fixed heuristics, not measured survey, travel or excavation rates. The 944-hex −3% interval is a separate reward, not an extra bank-token milestone.
  - **coverage:** Actual Cartography travel, finite survey XP, one-time POIs, Archaeology excavation, artefacts and map refinement are not represented as current skill methods; prerequisite or sunk survey work is not counted by these instantaneous checkpoint comparisons.

- **Conditional Atlas Melvor map: first 100 existing hexes already at 864 surveys each, remaining at zero; no bonus claimed; survey time is not free.** ([state 605](./part-10.md#state-605); fresh; Conditional Atlas Melvor map: first 100 existing hexes already at 864 surveys each, remaining at zero; no bonus claimed; survey time is not free.). Bank: next Cartography Hex Mastery (100 hexes · +5 slots); 0 modifier slots; cartography-100 +5 ready (100 / 100 mastered hexes); museum-10 +1 unpriced (0 / 10 donations); museum-20 +1 unpriced (0 / 20 donations); museum-30 +1 unpriced (0 / 30 donations); museum-40 +1 unpriced (0 / 40 donations); museum-50 +1 unpriced (0 / 50 donations); museum-60 +1 unpriced (0 / 60 donations); museum-70 +1 unpriced (0 / 70 donations); museum-80 +1 unpriced (0 / 80 donations); museum-90 +1 unpriced (0 / 90 donations); museum-100 +8 unpriced (0 / 100 donations); museum-110 +1 unpriced (0 / 110 donations); museum-120 +1 unpriced (0 / 120 donations); museum-130 +1 unpriced (0 / 130 donations); museum-140 +1 unpriced (0 / 140 donations); museum-150 +1 unpriced (0 / 150 donations); museum-160 +1 unpriced (0 / 160 donations); museum-170 +1 unpriced (0 / 170 donations); museum-180 +1 unpriced (0 / 180 donations); museum-190 +1 unpriced (0 / 190 donations); museum-200 +16 unpriced (0 / 200 donations); museum-210 +1 unpriced (0 / 210 donations); museum-220 +1 unpriced (0 / 220 donations); museum-230 +1 unpriced (0 / 230 donations); museum-240 +1 unpriced (0 / 240 donations); museum-250 +1 unpriced (0 / 250 donations); museum-260 +1 unpriced (0 / 260 donations); museum-271 +30 unpriced (0 / 271 donations); cartography-200 +10 unpriced (100 / 200 mastered hexes); cartography-300 +25 unpriced (100 / 300 mastered hexes); cartography-500 +15 unpriced (100 / 500 mastered hexes); cartography-750 +45 unpriced (100 / 750 mastered hexes); AoD11 +3 unpriced (0 / 20 discovered · 12 surveyed ready); AoD17 +10 unpriced (0 / 75 discovered · 12 surveyed ready); AoD18 +20 unpriced (0 / 132 discovered · 12 surveyed ready)
  - **Planner:** Bank Cartography Hex Mastery (100 hexes · +5 slots); next shop 34 GP. Woodcutting 99 timed complete: route 403.81 h (403.81 training, 0 prep): Woodcutting: Normal Tree → 10, Woodcutting: Oak Tree → 20, Woodcutting: Oak Tree → 25, Woodcutting: Willow Tree → 35, Woodcutting: Teak Tree → 40, Woodcutting: Teak Tree → 45, Woodcutting: Maple Tree → 50, Woodcutting: Maple Tree → 55, Woodcutting: Mahogany Tree → 60, Woodcutting: Yew Tree → 65, Woodcutting: Yew Tree → 75, Woodcutting: Yew Tree → 80, Woodcutting: Yew Tree → 90, Woodcutting: Redwood Tree → 99; Fishing 99 timed complete: route 177.51 h (177.51 training, 0 prep): Fishing: Raw Shrimp → 5, Fishing: Raw Sardine → 8, Fishing: Raw Blowfish → 10, Fishing: Raw Herring → 15, Fishing: Raw Herring → 20, Fishing: Raw Trout → 30, Fishing: Raw Poison Fish → 35, Fishing: Raw Salmon → 40, Fishing: Raw Lobster → 45, Fishing: Raw Lobster → 50, Fishing: Raw Anglerfish → 55, Fishing: Raw Fanfish → 60, Fishing: Raw Fanfish → 65, Fishing: Raw Fanfish → 70, Fishing: Raw Shark → 75, Fishing: Raw Cave Fish → 80, Fishing: Raw Cave Fish → 85, Fishing: Raw Manta Ray → 95, Fishing: Raw Whale → 99
  - Hex milestones give 5/10/25/15/45 tokens at 100/200/300/500/750 mastered hexes; Museum gives 78 across its token milestones. Bank estimates for uncompleted hexes, donations and POIs are fixed heuristics, not measured survey, travel or excavation rates. The 944-hex −3% interval is a separate reward, not an extra bank-token milestone.
  - **coverage:** Actual Cartography travel, finite survey XP, one-time POIs, Archaeology excavation, artefacts and map refinement are not represented as current skill methods; prerequisite or sunk survey work is not counted by these instantaneous checkpoint comparisons.

### [Archaeology/Training · revision 86033](https://wiki.melvoridle.com/index.php?title=Archaeology/Training&oldid=86033)

[archaeology-training](../strategies/archaeology-training.md). Wiki warns this may be outdated; last updated for 1.2.2. Atlas of Discovery.

<a id="archaeology-training--maps"></a>

#### archaeology-training:maps

**Open dig sites and decide when to upgrade a map.** Use free Excellent maps for ordinary finds, refine a specialized map for rare targets or replace exhausted maps.

**Inputs:** Guide setup is conditional on owning the expansion, prerequisites and mode; not a universal base-game route.

**Output:** Supported visible base-effect and bank comparisons or explicit unsupported transition. **Code:** save/modifiers.ts collectActiveModifiers; current-skill-methods.ts currentSkillMethods; skillcape-routes.ts; advice/bank-slot.ts computeBankSlotAdvice

<!-- evidence archaeology-training:maps 3e03166e3193b0df44d45f5f6fc6d750e1fea76c0bf73c98fbfae9d06931ab7e -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** non-combat-skills-completion.md; skill-and-mastery-formulas.md; bank-and-progression.md

**Not modeled:** Atlas survey and excavation actions, maps, map exhaustion, tool levels, artefact drop chances and movement are not in the base skill methods. Banking estimates are heuristic and cannot replace a replay of the guide path. Exact find probabilities, map use, refining costs, GP and Paper are missing; cannot reproduce a guaranteed find.

- **economy** ([state 2](./part-10.md#state-2); economy). POIs: OldVillage not recorded as surveyed (catalog q=13, r=11); FishermansEnclave not recorded as surveyed (catalog q=22, r=11); OldMine not recorded as surveyed (catalog q=23, r=3); AbandonedVeinMine not recorded as surveyed (catalog q=22, r=4); Monolith not recorded as surveyed (catalog q=5, r=8); EdgeOfDarkness not recorded as surveyed (catalog q=31, r=-15); PinkKraken not recorded as surveyed (catalog q=4, r=14); WesternLighthouse not recorded as surveyed (catalog q=1, r=18); SouthernLighthouse not recorded as surveyed (catalog q=12, r=12); WatchfulShip not recorded as surveyed (catalog q=14, r=13); SadgeKraken not recorded as surveyed (catalog q=12, r=15); SeaNoodle not recorded as surveyed (catalog q=23, r=14); CapitalCityLighthouse not recorded as surveyed (catalog q=27, r=0); PushySailor not recorded as surveyed (catalog q=29, r=-5). Save coordinates are catalog axial q/r, not necessarily the guide's displayed coordinates.
  - **Planner:** Bank: next Shop: Extra Bank Slot (34 GP); 0 modifier slots; museum-10 +1 unpriced (0 / 10 donations); museum-20 +1 unpriced (0 / 20 donations); museum-30 +1 unpriced (0 / 30 donations); museum-40 +1 unpriced (0 / 40 donations); museum-50 +1 unpriced (0 / 50 donations); museum-60 +1 unpriced (0 / 60 donations); museum-70 +1 unpriced (0 / 70 donations); museum-80 +1 unpriced (0 / 80 donations); museum-90 +1 unpriced (0 / 90 donations); museum-100 +8 unpriced (0 / 100 donations); museum-110 +1 unpriced (0 / 110 donations); museum-120 +1 unpriced (0 / 120 donations); museum-130 +1 unpriced (0 / 130 donations); museum-140 +1 unpriced (0 / 140 donations); museum-150 +1 unpriced (0 / 150 donations); museum-160 +1 unpriced (0 / 160 donations); museum-170 +1 unpriced (0 / 170 donations); museum-180 +1 unpriced (0 / 180 donations); museum-190 +1 unpriced (0 / 190 donations); museum-200 +16 unpriced (0 / 200 donations); museum-210 +1 unpriced (0 / 210 donations); museum-220 +1 unpriced (0 / 220 donations); museum-230 +1 unpriced (0 / 230 donations); museum-240 +1 unpriced (0 / 240 donations); museum-250 +1 unpriced (0 / 250 donations); museum-260 +1 unpriced (0 / 260 donations); museum-271 +30 unpriced (0 / 271 donations); cartography-100 +5 unpriced (0 / 100 mastered hexes); cartography-200 +10 unpriced (0 / 200 mastered hexes); cartography-300 +25 unpriced (0 / 300 mastered hexes); cartography-500 +15 unpriced (0 / 500 mastered hexes); cartography-750 +45 unpriced (0 / 750 mastered hexes); AoD11 +3 unpriced (0 / 20 POIs); AoD17 +10 unpriced (0 / 75 POIs); AoD18 +20 unpriced (0 / 132 POIs); Woodcutting 99 timed complete: route 389.33 h (389.33 training, 0 prep): Woodcutting: Yew Tree → 65, Woodcutting: Yew Tree → 75, Woodcutting: Yew Tree → 80, Woodcutting: Yew Tree → 90, Woodcutting: Redwood Tree → 99; Fishing 99 timed complete: route 165.55 h (165.55 training, 0 prep): Fishing: Raw Fanfish → 65, Fishing: Raw Fanfish → 70, Fishing: Raw Shark → 75, Fishing: Raw Cave Fish → 80, Fishing: Raw Cave Fish → 85, Fishing: Raw Manta Ray → 95, Fishing: Raw Whale → 99
  - No currently eligible Redwood producer. No Cursed Log producer indexed. Ship requirements (28,000 Redwood, 12,000 Cursed and crystals) and combat/Timber routes are not automatically supplied by this comparison.
  - **coverage:** Atlas survey and excavation actions, maps, map exhaustion, tool levels, artefact drop chances and movement are not in the base skill methods. Banking estimates are heuristic and cannot replace a replay of the guide path.

<a id="archaeology-training--early-sites"></a>

#### archaeology-training:early-sites

**Train early levels through tools and new sites.** Open sites through chart drops, prioritize common and uncommon artefacts and donate unique finds toward milestones.

**Inputs:** Guide setup is conditional on owning the expansion, prerequisites and mode; not a universal base-game route.

**Output:** Supported visible base-effect and bank comparisons or explicit unsupported transition. **Code:** save/modifiers.ts collectActiveModifiers; current-skill-methods.ts currentSkillMethods; skillcape-routes.ts; advice/bank-slot.ts computeBankSlotAdvice

<!-- evidence archaeology-training:early-sites b70c46d85de71b3bc7a23da14edd8e36fbf00e88219c0ff8b1425568cbe00e90 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** non-combat-skills-completion.md; skill-and-mastery-formulas.md; bank-and-progression.md

**Not modeled:** Atlas survey and excavation actions, maps, map exhaustion, tool levels, artefact drop chances and movement are not in the base skill methods. Banking estimates are heuristic and cannot replace a replay of the guide path. Individual artefacts and dig-site unlocks cannot be generated from the base catalog. Bank milestones exist but their heuristic donation time is not a measured excavation rate.

- **fresh** ([state 1](./part-10.md#state-1); fresh). Bank: next Shop: Extra Bank Slot (34 GP); 0 modifier slots; museum-10 +1 unpriced (0 / 10 donations); museum-20 +1 unpriced (0 / 20 donations); museum-30 +1 unpriced (0 / 30 donations); museum-40 +1 unpriced (0 / 40 donations); museum-50 +1 unpriced (0 / 50 donations); museum-60 +1 unpriced (0 / 60 donations); museum-70 +1 unpriced (0 / 70 donations); museum-80 +1 unpriced (0 / 80 donations); museum-90 +1 unpriced (0 / 90 donations); museum-100 +8 unpriced (0 / 100 donations); museum-110 +1 unpriced (0 / 110 donations); museum-120 +1 unpriced (0 / 120 donations); museum-130 +1 unpriced (0 / 130 donations); museum-140 +1 unpriced (0 / 140 donations); museum-150 +1 unpriced (0 / 150 donations); museum-160 +1 unpriced (0 / 160 donations); museum-170 +1 unpriced (0 / 170 donations); museum-180 +1 unpriced (0 / 180 donations); museum-190 +1 unpriced (0 / 190 donations); museum-200 +16 unpriced (0 / 200 donations); museum-210 +1 unpriced (0 / 210 donations); museum-220 +1 unpriced (0 / 220 donations); museum-230 +1 unpriced (0 / 230 donations); museum-240 +1 unpriced (0 / 240 donations); museum-250 +1 unpriced (0 / 250 donations); museum-260 +1 unpriced (0 / 260 donations); museum-271 +30 unpriced (0 / 271 donations); cartography-100 +5 unpriced (0 / 100 mastered hexes); cartography-200 +10 unpriced (0 / 200 mastered hexes); cartography-300 +25 unpriced (0 / 300 mastered hexes); cartography-500 +15 unpriced (0 / 500 mastered hexes); cartography-750 +45 unpriced (0 / 750 mastered hexes); AoD11 +3 unpriced (0 / 20 POIs); AoD17 +10 unpriced (0 / 75 POIs); AoD18 +20 unpriced (0 / 132 POIs)
  - **Planner:** Bank Shop: Extra Bank Slot (34 GP); next shop 34 GP. Woodcutting 99 timed complete: route 403.81 h (403.81 training, 0 prep): Woodcutting: Normal Tree → 10, Woodcutting: Oak Tree → 20, Woodcutting: Oak Tree → 25, Woodcutting: Willow Tree → 35, Woodcutting: Teak Tree → 40, Woodcutting: Teak Tree → 45, Woodcutting: Maple Tree → 50, Woodcutting: Maple Tree → 55, Woodcutting: Mahogany Tree → 60, Woodcutting: Yew Tree → 65, Woodcutting: Yew Tree → 75, Woodcutting: Yew Tree → 80, Woodcutting: Yew Tree → 90, Woodcutting: Redwood Tree → 99; Fishing 99 timed complete: route 177.51 h (177.51 training, 0 prep): Fishing: Raw Shrimp → 5, Fishing: Raw Sardine → 8, Fishing: Raw Blowfish → 10, Fishing: Raw Herring → 15, Fishing: Raw Herring → 20, Fishing: Raw Trout → 30, Fishing: Raw Poison Fish → 35, Fishing: Raw Salmon → 40, Fishing: Raw Lobster → 45, Fishing: Raw Lobster → 50, Fishing: Raw Anglerfish → 55, Fishing: Raw Fanfish → 60, Fishing: Raw Fanfish → 65, Fishing: Raw Fanfish → 70, Fishing: Raw Shark → 75, Fishing: Raw Cave Fish → 80, Fishing: Raw Cave Fish → 85, Fishing: Raw Manta Ray → 95, Fishing: Raw Whale → 99
  - Hex milestones give 5/10/25/15/45 tokens at 100/200/300/500/750 mastered hexes; Museum gives 78 across its token milestones. Bank estimates for uncompleted hexes, donations and POIs are fixed heuristics, not measured survey, travel or excavation rates. The 944-hex −3% interval is a separate reward, not an extra bank-token milestone.
  - **coverage:** Actual Cartography travel, finite survey XP, one-time POIs, Archaeology excavation, artefacts and map refinement are not represented as current skill methods; prerequisite or sunk survey work is not counted by these instantaneous checkpoint comparisons.

<a id="archaeology-training--late-targets"></a>

#### archaeology-training:late-targets

**Late targets, tool tiers and excavation boosts.** Follow late site targets and shop tool tiers, compare XP, preservation, doubling and interval gear and Museum milestones.

**Inputs:** Guide setup is conditional on owning the expansion, prerequisites and mode; not a universal base-game route.

**Output:** Supported visible base-effect and bank comparisons or explicit unsupported transition. **Code:** save/modifiers.ts collectActiveModifiers; current-skill-methods.ts currentSkillMethods; skillcape-routes.ts; advice/bank-slot.ts computeBankSlotAdvice

<!-- evidence archaeology-training:late-targets f8514d9bd743b45d25795ad936680bf220733d6c381a478e2aa5e26b1ba9e47b -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** non-combat-skills-completion.md; skill-and-mastery-formulas.md; bank-and-progression.md

**Not modeled:** Atlas survey and excavation actions, maps, map exhaustion, tool levels, artefact drop chances and movement are not in the base skill methods. Banking estimates are heuristic and cannot replace a replay of the guide path. Archaeology tool tier, map preservation and post-99 XP are not represented. Avoid donating locked artefacts or Giant Clay Pot and Crumbled Artefact needed for outstanding plots and tasks.

- **Astrology 70 shared baseline; Astrology 70** ([state 580](./part-10.md#state-580); fresh; Astrology 70 shared baseline; Astrology 70). Astrology 70: eligible 8; Astrology: Ko 73200 XP/h, 3 s, Stardust × 0.05, Golden_Stardust × 0.02 per action, inputs none; Astrology: Arachi 63600 XP/h, 3 s, Stardust × 0.05, Golden_Stardust × 0.02 per action, inputs none. Current mastery all 1.
  - **Planner:** Astrology 99 timed complete: route 136.5 h (136.5 training, 0 prep): Astrology: Ko → 80, Astrology: Tellus → 90, Astrology: Hyden → 95, Astrology: Qimican → 99; Mastery: no plan returned; Bank: next Shop: Extra Bank Slot (34 GP); 0 modifier slots; bankSpace +10 unpriced (Lv 70/110 Astrology · Mastery 1/60 · 0/50 Golden Stardust (0/5 bought))
  - self-supply: 3 active + 0 passive s, 61 XP incl. prep, 0 GP up front, idle; saved stock: 3 active + 0 passive s, 61 XP incl. prep, 0 GP up front, idle. These are at the present checkpoint, not a summed 1–99 route. Stardust and Golden Stardust are products; potion replacement and ingredients must be sourced.
  - **coverage:** The action catalog includes base constellations only; ToTH 100–120 constellation actions and route progression are absent, even if their purchased modifiers are captured.

- **Astrology 70 with already obtained Candelabra; Astrology 70; Consumable: Candelabra_Lit** ([state 581](./part-10.md#state-581); fresh; Astrology 70 with already obtained Candelabra; Astrology 70; Consumable: Candelabra_Lit). Astrology 70: eligible 8; Astrology: Ko 73200 XP/h, 3 s, Stardust × 0.05, Golden_Stardust × 0.02 per action, inputs none; Astrology: Arachi 63600 XP/h, 3 s, Stardust × 0.05, Golden_Stardust × 0.02 per action, inputs none. Current mastery all 1.
  - **Planner:** Astrology 99 timed complete: route 136.5 h (136.5 training, 0 prep): Astrology: Ko → 80, Astrology: Tellus → 90, Astrology: Hyden → 95, Astrology: Qimican → 99; Mastery: no plan returned; Bank: next Shop: Extra Bank Slot (34 GP); 0 modifier slots; bankSpace +10 unpriced (Lv 70/110 Astrology · Mastery 1/60 · 0/50 Golden Stardust (0/5 bought))
  - self-supply: 3 active + 0 passive s, 61 XP incl. prep, 0 GP up front, idle; saved stock: 3 active + 0 passive s, 61 XP incl. prep, 0 GP up front, idle. These are at the present checkpoint, not a summed 1–99 route. Stardust and Golden Stardust are products; potion replacement and ingredients must be sourced.
  - **coverage:** The action catalog includes base constellations only; ToTH 100–120 constellation actions and route progression are absent, even if their purchased modifiers are captured.

- **Astrology 70 with already obtained Golem Gloves; Astrology 70; Gloves: Golem_Gloves** ([state 582](./part-10.md#state-582); fresh; Astrology 70 with already obtained Golem Gloves; Astrology 70; Gloves: Golem_Gloves). Astrology 70: eligible 8; Astrology: Ko 69714.29 XP/h, 3.15 s, Stardust × 0.05, Golden_Stardust × 0.02 per action, inputs none; Astrology: Arachi 60571.43 XP/h, 3.15 s, Stardust × 0.05, Golden_Stardust × 0.02 per action, inputs none. Current mastery all 1.
  - **Planner:** Astrology 99 timed complete: route 143.33 h (143.33 training, 0 prep): Astrology: Ko → 80, Astrology: Tellus → 90, Astrology: Hyden → 95, Astrology: Qimican → 99; Mastery: no plan returned; Bank: next Shop: Extra Bank Slot (34 GP); 0 modifier slots; bankSpace +10 unpriced (Lv 70/110 Astrology · Mastery 1/60 · 0/50 Golden Stardust (0/5 bought))
  - self-supply: 3.15 active + 0 passive s, 61 XP incl. prep, 0 GP up front, idle; saved stock: 3.15 active + 0 passive s, 61 XP incl. prep, 0 GP up front, idle. These are at the present checkpoint, not a summed 1–99 route. Stardust and Golden Stardust are products; potion replacement and ingredients must be sourced.
  - **coverage:** The action catalog includes base constellations only; ToTH 100–120 constellation actions and route progression are absent, even if their purchased modifiers are captured.

- **Astrology 70 with already obtained Zon; Astrology 70; melvorItA:Zon** ([state 583](./part-10.md#state-583); fresh; Astrology 70 with already obtained Zon; Astrology 70; melvorItA:Zon). Astrology 70: eligible 8; Astrology: Ko 75724.14 XP/h, 2.9 s, Stardust × 0.05, Golden_Stardust × 0.02 per action, inputs none; Astrology: Arachi 65793.1 XP/h, 2.9 s, Stardust × 0.05, Golden_Stardust × 0.02 per action, inputs none. Current mastery all 1.
  - **Planner:** Astrology 99 timed complete: route 131.95 h (131.95 training, 0 prep): Astrology: Ko → 80, Astrology: Tellus → 90, Astrology: Hyden → 95, Astrology: Qimican → 99; Mastery: no plan returned; Bank: next Shop: Extra Bank Slot (34 GP); 0 modifier slots; bankSpace +10 unpriced (Lv 70/110 Astrology · Mastery 1/60 · 0/50 Golden Stardust (0/5 bought))
  - self-supply: 2.9 active + 0 passive s, 61 XP incl. prep, 0 GP up front, idle; saved stock: 2.9 active + 0 passive s, 61 XP incl. prep, 0 GP up front, idle. These are at the present checkpoint, not a summed 1–99 route. Stardust and Golden Stardust are products; potion replacement and ingredients must be sourced.
  - **coverage:** The action catalog includes base constellations only; ToTH 100–120 constellation actions and route progression are absent, even if their purchased modifiers are captured.

### [Harvesting/Abyssal Training · revision 86426](https://wiki.melvoridle.com/index.php?title=Harvesting/Abyssal_Training&oldid=86426)

[harvesting-abyssal-training](../strategies/harvesting-abyssal-training.md). Version not stated. Into the Abyss; the wiki marks the guide incomplete because the Skill Tree section is unfinished.

<a id="harvesting-abyssal-training--rotation"></a>

#### harvesting-abyssal-training:rotation

**Rotate veins without training other skills.** Rotate highest available veins under M90 to maintain ≥80% intensity; train to 60 while maintaining production.

**Inputs:** Guide setup is conditional on owning the expansion, prerequisites and mode; not a universal base-game route.

**Output:** Supported visible base-effect and bank comparisons or explicit unsupported transition. **Code:** save/modifiers.ts collectActiveModifiers; current-skill-methods.ts currentSkillMethods; skillcape-routes.ts; advice/bank-slot.ts computeBankSlotAdvice

<!-- evidence harvesting-abyssal-training:rotation e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855 -->

**Evidence:** non-combat-skills-completion.md; skill-and-mastery-formulas.md; bank-and-progression.md

**Not modeled:** Into the Abyss action and progression catalogs are not modeled in the Base Cape estimator; cannot compute AXP, AP costs, Abyssal mastery, skill-tree unlocks, charges or the sequence. Current Melvor component probes show shared effects only, not Abyssal rates. Harvesting vein decay, action success and intensity are not modeled; cannot replay the 80% threshold or level-90 permanence.

<a id="harvesting-abyssal-training--low-attention"></a>

#### harvesting-abyssal-training:low-attention

**Lower-attention variant.** Stay at each vein to M90 and 100% intensity and spend pool above 95% on the next.

**Inputs:** Guide setup is conditional on owning the expansion, prerequisites and mode; not a universal base-game route.

**Output:** Supported visible base-effect and bank comparisons or explicit unsupported transition. **Code:** save/modifiers.ts collectActiveModifiers; current-skill-methods.ts currentSkillMethods; skillcape-routes.ts; advice/bank-slot.ts computeBankSlotAdvice

<!-- evidence harvesting-abyssal-training:low-attention e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855 -->

**Evidence:** non-combat-skills-completion.md; skill-and-mastery-formulas.md; bank-and-progression.md

**Not modeled:** Into the Abyss action and progression catalogs are not modeled in the Base Cape estimator; cannot compute AXP, AP costs, Abyssal mastery, skill-tree unlocks, charges or the sequence. Current Melvor component probes show shared effects only, not Abyssal rates. Different attention and decay policies require dynamic state and pool accounting; no comparable rate is supplied.

<a id="harvesting-abyssal-training--boosts"></a>

#### harvesting-abyssal-training:boosts

**Comprehensive gear and boost options.** Compare Harvesting potion, Golem+Abyssal Bear, interval and AXP boosts, including Golem Gloves tradeoff.

**Inputs:** Guide setup is conditional on owning the expansion, prerequisites and mode; not a universal base-game route.

**Output:** Supported visible base-effect and bank comparisons or explicit unsupported transition. **Code:** save/modifiers.ts collectActiveModifiers; current-skill-methods.ts currentSkillMethods; skillcape-routes.ts; advice/bank-slot.ts computeBankSlotAdvice

<!-- evidence harvesting-abyssal-training:boosts f8514d9bd743b45d25795ad936680bf220733d6c381a478e2aa5e26b1ba9e47b -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** non-combat-skills-completion.md; skill-and-mastery-formulas.md; bank-and-progression.md

**Not modeled:** Into the Abyss action and progression catalogs are not modeled in the Base Cape estimator; cannot compute AXP, AP costs, Abyssal mastery, skill-tree unlocks, charges or the sequence. Current Melvor component probes show shared effects only, not Abyssal rates. No legal modeled Harvesting gear/synergy or rate exists. The shared Golem Gloves +6% non-combat interval can still affect base goals.

- **Astrology 70 shared baseline; Astrology 70** ([state 580](./part-10.md#state-580); fresh; Astrology 70 shared baseline; Astrology 70). Astrology 70: eligible 8; Astrology: Ko 73200 XP/h, 3 s, Stardust × 0.05, Golden_Stardust × 0.02 per action, inputs none; Astrology: Arachi 63600 XP/h, 3 s, Stardust × 0.05, Golden_Stardust × 0.02 per action, inputs none. Current mastery all 1.
  - **Planner:** Astrology 99 timed complete: route 136.5 h (136.5 training, 0 prep): Astrology: Ko → 80, Astrology: Tellus → 90, Astrology: Hyden → 95, Astrology: Qimican → 99; Mastery: no plan returned; Bank: next Shop: Extra Bank Slot (34 GP); 0 modifier slots; bankSpace +10 unpriced (Lv 70/110 Astrology · Mastery 1/60 · 0/50 Golden Stardust (0/5 bought))
  - self-supply: 3 active + 0 passive s, 61 XP incl. prep, 0 GP up front, idle; saved stock: 3 active + 0 passive s, 61 XP incl. prep, 0 GP up front, idle. These are at the present checkpoint, not a summed 1–99 route. Stardust and Golden Stardust are products; potion replacement and ingredients must be sourced.
  - **coverage:** The action catalog includes base constellations only; ToTH 100–120 constellation actions and route progression are absent, even if their purchased modifiers are captured.

- **Astrology 70 with already obtained Candelabra; Astrology 70; Consumable: Candelabra_Lit** ([state 581](./part-10.md#state-581); fresh; Astrology 70 with already obtained Candelabra; Astrology 70; Consumable: Candelabra_Lit). Astrology 70: eligible 8; Astrology: Ko 73200 XP/h, 3 s, Stardust × 0.05, Golden_Stardust × 0.02 per action, inputs none; Astrology: Arachi 63600 XP/h, 3 s, Stardust × 0.05, Golden_Stardust × 0.02 per action, inputs none. Current mastery all 1.
  - **Planner:** Astrology 99 timed complete: route 136.5 h (136.5 training, 0 prep): Astrology: Ko → 80, Astrology: Tellus → 90, Astrology: Hyden → 95, Astrology: Qimican → 99; Mastery: no plan returned; Bank: next Shop: Extra Bank Slot (34 GP); 0 modifier slots; bankSpace +10 unpriced (Lv 70/110 Astrology · Mastery 1/60 · 0/50 Golden Stardust (0/5 bought))
  - self-supply: 3 active + 0 passive s, 61 XP incl. prep, 0 GP up front, idle; saved stock: 3 active + 0 passive s, 61 XP incl. prep, 0 GP up front, idle. These are at the present checkpoint, not a summed 1–99 route. Stardust and Golden Stardust are products; potion replacement and ingredients must be sourced.
  - **coverage:** The action catalog includes base constellations only; ToTH 100–120 constellation actions and route progression are absent, even if their purchased modifiers are captured.

- **Astrology 70 with already obtained Golem Gloves; Astrology 70; Gloves: Golem_Gloves** ([state 582](./part-10.md#state-582); fresh; Astrology 70 with already obtained Golem Gloves; Astrology 70; Gloves: Golem_Gloves). Astrology 70: eligible 8; Astrology: Ko 69714.29 XP/h, 3.15 s, Stardust × 0.05, Golden_Stardust × 0.02 per action, inputs none; Astrology: Arachi 60571.43 XP/h, 3.15 s, Stardust × 0.05, Golden_Stardust × 0.02 per action, inputs none. Current mastery all 1.
  - **Planner:** Astrology 99 timed complete: route 143.33 h (143.33 training, 0 prep): Astrology: Ko → 80, Astrology: Tellus → 90, Astrology: Hyden → 95, Astrology: Qimican → 99; Mastery: no plan returned; Bank: next Shop: Extra Bank Slot (34 GP); 0 modifier slots; bankSpace +10 unpriced (Lv 70/110 Astrology · Mastery 1/60 · 0/50 Golden Stardust (0/5 bought))
  - self-supply: 3.15 active + 0 passive s, 61 XP incl. prep, 0 GP up front, idle; saved stock: 3.15 active + 0 passive s, 61 XP incl. prep, 0 GP up front, idle. These are at the present checkpoint, not a summed 1–99 route. Stardust and Golden Stardust are products; potion replacement and ingredients must be sourced.
  - **coverage:** The action catalog includes base constellations only; ToTH 100–120 constellation actions and route progression are absent, even if their purchased modifiers are captured.

- **Astrology 70 with already obtained Zon; Astrology 70; melvorItA:Zon** ([state 583](./part-10.md#state-583); fresh; Astrology 70 with already obtained Zon; Astrology 70; melvorItA:Zon). Astrology 70: eligible 8; Astrology: Ko 75724.14 XP/h, 2.9 s, Stardust × 0.05, Golden_Stardust × 0.02 per action, inputs none; Astrology: Arachi 65793.1 XP/h, 2.9 s, Stardust × 0.05, Golden_Stardust × 0.02 per action, inputs none. Current mastery all 1.
  - **Planner:** Astrology 99 timed complete: route 131.95 h (131.95 training, 0 prep): Astrology: Ko → 80, Astrology: Tellus → 90, Astrology: Hyden → 95, Astrology: Qimican → 99; Mastery: no plan returned; Bank: next Shop: Extra Bank Slot (34 GP); 0 modifier slots; bankSpace +10 unpriced (Lv 70/110 Astrology · Mastery 1/60 · 0/50 Golden Stardust (0/5 bought))
  - self-supply: 2.9 active + 0 passive s, 61 XP incl. prep, 0 GP up front, idle; saved stock: 2.9 active + 0 passive s, 61 XP incl. prep, 0 GP up front, idle. These are at the present checkpoint, not a summed 1–99 route. Stardust and Golden Stardust are products; potion replacement and ingredients must be sourced.
  - **coverage:** The action catalog includes base constellations only; ToTH 100–120 constellation actions and route progression are absent, even if their purchased modifiers are captured.

### [Dark Waters/Guide · revision 85461](https://wiki.melvoridle.com/index.php?title=Dark_Waters/Guide&oldid=85461)

[dark-waters-guide](../strategies/dark-waters-guide.md). Version not stated

<a id="dark-waters-guide--weapon-order"></a>

#### dark-waters-guide:weapon-order

**Level 90 weapon farming priorities.** Into the Mist and Slayer 90; 100 own fragments each (~5,000 kills at 2% pre-doubling). Off-task Shockwave → Ocean Song → Tidal Edge, alternative Tidal → Shockwave → Ocean Song; task with auto-Slayer off, 5,000-kill tasks and one-off fragment exchange; Otto fastest target.

**Inputs:** Conditional forced selector: only named catalog candidates, not purchases or the timed recommendation. Uses actual reconstructed combat levels, HP, mode and other saved passives, not the source’s stated levels unless already met. Rates are fighting only, before resupply. Unselected slots, spells, buffs and prerequisites limit comparison.

**Output:** Items: source and residual time; Monsters: target style and kills; Combat: owned and milestone loadouts. **Code:** combat-sim.ts: buildVirtualCombatLoadout → evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods

<!-- evidence dark-waters-guide:weapon-order 2b785418159a1a690b091ad45eaf0162cf73d7c1879fcbe8423e12ea8566f2c2 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md

**Not modeled:** Dynamic equipment upgrades, task rerolls, one-off task completion and subsequent changing loadouts cannot be chained faithfully.

- **Economy control** ([state 2](./part-10.md#state-2); economy). Cloudburst Staff+Glacia God Helmet+Glacia God Platebody [saved level/HP; guide level 99, HP level 99, Witch only]: Selector omitted Cloudburst Staff, Glacia God Helmet, Glacia God Platebody, Glacia God Platelegs, Glacia God Boots, Glacia God Gloves (requirements/slot conflicts); actual Skull Cape, Fury of the Elemental Zodiacs, Ring of Wealth, Magic Hinder Scroll
  Ocean Song+Magicburn Shield+Glacia God Helmet [saved level/HP; guide level 99, HP level 99, Witch only]: Uncaptured/ambiguous gear: Magicburn Shield
  Fire Imbued Wand+Magicburn Shield+Slayer Wizard Hat (Master) [saved level/HP; guide level 99, HP level 99, Witch only]: Uncaptured/ambiguous gear: Magicburn Shield
  - **Planner:** Tidal Edge Fragment: monster:melvorF:Umbora, 0.02 h average; quickest active pet: Cool Rock, Mining: Mithril, 115.74 h average
  - Actual captured access: Slayer 90, clear melvorF:Into_the_Mist. Rates do not establish ownership or supply. No arbitrary Ancient Magick alternative specified; use Slicing Winds as a conditional control. Combination rune substitutions, Trickery Mirror, Powered Red Crystal, Ring of Malice (m), Slayer Gem and full Witch + Dragon are not all combat candidates. The owned-supply evaluator accepts one familiar, not a chosen pair. No cross-slot synergy, arbitrary POI, course or extra potion is assumed from prose. Named POIs not applied: none.
  - **coverage:** Forced selector probes are conditional and cannot reproduce every guide buff or prove idle safety.

- **Combat control** ([state 9](./part-10.md#state-9); combat). Cloudburst Staff+Glacia God Helmet+Glacia God Platebody [saved level/HP; guide level 99, HP level 99, Witch only]: full guide setup unresolved; paired familiar or named effects are not reproduced, so safety and farming rate are unavailable.
  Ocean Song+Magicburn Shield+Glacia God Helmet [saved level/HP; guide level 99, HP level 99, Witch only]: Uncaptured/ambiguous gear: Magicburn Shield
  Fire Imbued Wand+Magicburn Shield+Slayer Wizard Hat (Master) [saved level/HP; guide level 99, HP level 99, Witch only]: Uncaptured/ambiguous gear: Magicburn Shield
  - **Planner:** Tidal Edge Fragment: monster:melvorF:Umbora, 0.02 h average; quickest active pet: Pudding Duckie, Fishing: Raw Anglerfish, 77.16 h average
  - Actual captured access: Slayer gates satisfied. Rates do not establish ownership or supply. No arbitrary Ancient Magick alternative specified; use Slicing Winds as a conditional control. Combination rune substitutions, Trickery Mirror, Powered Red Crystal, Ring of Malice (m), Slayer Gem and full Witch + Dragon are not all combat candidates. The owned-supply evaluator accepts one familiar, not a chosen pair. No cross-slot synergy, arbitrary POI, course or extra potion is assumed from prose. Named POIs not applied: none.
  - **coverage:** Forced selector probes are conditional and cannot reproduce every guide buff or prove idle safety.

<a id="dark-waters-guide--umbora"></a>

#### dark-waters-guide:umbora

**Umbora: Tidal Edge via standard Magic.** Cloudburst with Master passive/Chapeau 5.09/5.03 fragments/h; Water Wave saves runes. Magicburn benchmarks with Chapeau: Ocean Song + Glacia 3.97, Powered Red Crystal 3.80, Fire Imbued Wand 2.92. Separate Scaled setups. HP levels with/without course 91/101 vs 79/89.

**Inputs:** Conditional forced selector: only named catalog candidates, not purchases or the timed recommendation. Uses actual reconstructed combat levels, HP, mode and other saved passives, not the source’s stated levels unless already met. Rates are fighting only, before resupply. Unselected slots, spells, buffs and prerequisites limit comparison.

**Output:** Items: source and residual time; Monsters: target style and kills; Combat: owned and milestone loadouts. **Code:** combat-sim.ts: buildVirtualCombatLoadout → evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods

<!-- evidence dark-waters-guide:umbora 2b785418159a1a690b091ad45eaf0162cf73d7c1879fcbe8423e12ea8566f2c2 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md

**Not modeled:** No arbitrary Ancient Magick alternative specified; use Slicing Winds as a conditional control. Combination rune substitutions, Trickery Mirror, Powered Red Crystal, Ring of Malice (m), Slayer Gem and full Witch + Dragon are not all combat candidates.

- **Economy control** ([state 2](./part-10.md#state-2); economy). Cloudburst Staff+Glacia God Helmet+Glacia God Platebody [saved level/HP; guide level 99, HP level 99, Witch only]: Selector omitted Cloudburst Staff, Glacia God Helmet, Glacia God Platebody, Glacia God Platelegs, Glacia God Boots, Glacia God Gloves (requirements/slot conflicts); actual Skull Cape, Fury of the Elemental Zodiacs, Ring of Wealth, Magic Hinder Scroll
  Ocean Song+Magicburn Shield+Glacia God Helmet [saved level/HP; guide level 99, HP level 99, Witch only]: Uncaptured/ambiguous gear: Magicburn Shield
  Fire Imbued Wand+Magicburn Shield+Slayer Wizard Hat (Master) [saved level/HP; guide level 99, HP level 99, Witch only]: Uncaptured/ambiguous gear: Magicburn Shield
  - **Planner:** Tidal Edge Fragment: monster:melvorF:Umbora, 0.02 h average; quickest active pet: Cool Rock, Mining: Mithril, 115.74 h average
  - Actual captured access: Slayer 90, clear melvorF:Into_the_Mist. Rates do not establish ownership or supply. No arbitrary Ancient Magick alternative specified; use Slicing Winds as a conditional control. Combination rune substitutions, Trickery Mirror, Powered Red Crystal, Ring of Malice (m), Slayer Gem and full Witch + Dragon are not all combat candidates. The owned-supply evaluator accepts one familiar, not a chosen pair. No cross-slot synergy, arbitrary POI, course or extra potion is assumed from prose. Named POIs not applied: none.
  - **coverage:** Forced selector probes are conditional and cannot reproduce every guide buff or prove idle safety.

- **Combat control** ([state 9](./part-10.md#state-9); combat). Cloudburst Staff+Glacia God Helmet+Glacia God Platebody [saved level/HP; guide level 99, HP level 99, Witch only]: full guide setup unresolved; paired familiar or named effects are not reproduced, so safety and farming rate are unavailable.
  Ocean Song+Magicburn Shield+Glacia God Helmet [saved level/HP; guide level 99, HP level 99, Witch only]: Uncaptured/ambiguous gear: Magicburn Shield
  Fire Imbued Wand+Magicburn Shield+Slayer Wizard Hat (Master) [saved level/HP; guide level 99, HP level 99, Witch only]: Uncaptured/ambiguous gear: Magicburn Shield
  - **Planner:** Tidal Edge Fragment: monster:melvorF:Umbora, 0.02 h average; quickest active pet: Pudding Duckie, Fishing: Raw Anglerfish, 77.16 h average
  - Actual captured access: Slayer gates satisfied. Rates do not establish ownership or supply. No arbitrary Ancient Magick alternative specified; use Slicing Winds as a conditional control. Combination rune substitutions, Trickery Mirror, Powered Red Crystal, Ring of Malice (m), Slayer Gem and full Witch + Dragon are not all combat candidates. The owned-supply evaluator accepts one familiar, not a chosen pair. No cross-slot synergy, arbitrary POI, course or extra potion is assumed from prose. Named POIs not applied: none.
  - **coverage:** Forced selector probes are conditional and cannot reproduce every guide buff or prove idle safety.

<a id="dark-waters-guide--ku-tul"></a>

#### dark-waters-guide:ku-tul

**Ku-tul: Ocean Song via idle Ranged.** At 970 HP 49/50% DR Shockwave 2.4/2.9 and Slayer’s Crossbow 1.85/2.3 fragments/h (Elite+FEZ / Master+Deadeye); Stormsnap 2.2 at 1,040 HP/47% DR. Test Scaled vs Dragonfire, weaker ammo and Stone Skin separately.

**Inputs:** Conditional forced selector: only named catalog candidates, not purchases or the timed recommendation. Uses actual reconstructed combat levels, HP, mode and other saved passives, not the source’s stated levels unless already met. Rates are fighting only, before resupply. Unselected slots, spells, buffs and prerequisites limit comparison.

**Output:** Items: source and residual time; Monsters: target style and kills; Combat: owned and milestone loadouts. **Code:** combat-sim.ts: buildVirtualCombatLoadout → evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods

<!-- evidence dark-waters-guide:ku-tul 76e41ec76918f9b929df756bd3762f3242ec7837ef9d35ab7a09e676a96a3294 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md

**Not modeled:** Stormsnap prayer swap contradicts the Rigour list. No priced gem choice, paired Dragon, Ranged Assistance or prescribed Jadestone supply chain in this forced comparison.

- **Economy control** ([state 2](./part-10.md#state-2); economy). Slayer Cowl (Elite)+Slayer Leather Body (Elite)+Aeris God Platelegs [saved level/HP; guide level 99, HP level 97, Centaur only]: Selector omitted Slayer Cowl (Elite), Slayer Leather Body (Elite), Aeris God Platelegs, Aeris God Boots, Aeris God Gloves, Shockwave, Jadestone Bolts, Scaled Shield (requirements/slot conflicts); actual Infernal Cape, Fury of the Elemental Zodiacs
  Slayer Cowl (Elite)+Slayer Leather Body (Elite)+Aeris God Platelegs [saved level/HP; guide level 99, HP level 97, Centaur only]: Selector omitted Slayer Cowl (Elite), Slayer Leather Body (Elite), Aeris God Platelegs, Aeris God Boots, Aeris God Gloves, Slayer's Crossbow, Jadestone Bolts, Scaled Shield (requirements/slot conflicts); actual Infernal Cape, Fury of the Elemental Zodiacs
  Slayer Cowl (Elite)+Slayer Leather Body (Elite)+Aeris God Platelegs [saved level/HP; guide level 99, HP level 104, Centaur only]: Selector omitted Slayer Cowl (Elite), Slayer Leather Body (Elite), Aeris God Platelegs, Aeris God Boots, Aeris God Gloves, Stormsnap, Ancient Arrows (requirements/slot conflicts); actual Infernal Cape, Fury of the Elemental Zodiacs
  Slayer Cowl (Master)+Slayer Leather Body (Master)+Aeris God Platelegs [saved level/HP; guide level 99, HP level 97, Centaur only]: Selector omitted Slayer Cowl (Master), Slayer Leather Body (Master), Aeris God Platelegs, Aeris God Boots, Aeris God Gloves, Shockwave, Jadestone Bolts, Scaled Shield (requirements/slot conflicts); actual Infernal Cape, Deadeye Amulet
  Slayer Cowl (Master)+Slayer Leather Body (Master)+Aeris God Platelegs [saved level/HP; guide level 99, HP level 97, Centaur only]: Selector omitted Slayer Cowl (Master), Slayer Leather Body (Master), Aeris God Platelegs, Aeris God Boots, Aeris God Gloves, Slayer's Crossbow, Jadestone Bolts, Scaled Shield (requirements/slot conflicts); actual Infernal Cape, Deadeye Amulet
  Slayer Cowl (Master)+Slayer Leather Body (Master)+Aeris God Platelegs [saved level/HP; guide level 99, HP level 104, Centaur only]: Selector omitted Slayer Cowl (Master), Slayer Leather Body (Master), Aeris God Platelegs, Aeris God Boots, Aeris God Gloves, Stormsnap, Ancient Arrows (requirements/slot conflicts); actual Infernal Cape, Deadeye Amulet
  - **Planner:** Ocean Song Fragment: monster:melvorF:Kutul, 0.02 h average; quickest active pet: Cool Rock, Mining: Mithril, 115.74 h average
  - Actual captured access: Slayer 90, clear melvorF:Into_the_Mist. Rates do not establish ownership or supply. Stormsnap prayer swap contradicts the Rigour list. No priced gem choice, paired Dragon, Ranged Assistance or prescribed Jadestone supply chain in this forced comparison. The owned-supply evaluator accepts one familiar, not a chosen pair. No cross-slot synergy, arbitrary POI, course or extra potion is assumed from prose. Named POIs not applied: none.
  - **coverage:** Forced selector probes are conditional and cannot reproduce every guide buff or prove idle safety.

- **Combat control** ([state 9](./part-10.md#state-9); combat). Slayer Cowl (Elite)+Slayer Leather Body (Elite)+Aeris God Platelegs [saved level/HP; guide level 99, HP level 97, Centaur only]: full guide setup unresolved; paired familiar or named effects are not reproduced, so safety and farming rate are unavailable.
  Slayer Cowl (Elite)+Slayer Leather Body (Elite)+Aeris God Platelegs [saved level/HP; guide level 99, HP level 97, Centaur only]: full guide setup unresolved; paired familiar or named effects are not reproduced, so safety and farming rate are unavailable.
  Slayer Cowl (Elite)+Slayer Leather Body (Elite)+Aeris God Platelegs [saved level/HP; guide level 99, HP level 104, Centaur only]: full guide setup unresolved; paired familiar or named effects are not reproduced, so safety and farming rate are unavailable.
  Slayer Cowl (Master)+Slayer Leather Body (Master)+Aeris God Platelegs [saved level/HP; guide level 99, HP level 97, Centaur only]: full guide setup unresolved; paired familiar or named effects are not reproduced, so safety and farming rate are unavailable.
  Slayer Cowl (Master)+Slayer Leather Body (Master)+Aeris God Platelegs [saved level/HP; guide level 99, HP level 97, Centaur only]: full guide setup unresolved; paired familiar or named effects are not reproduced, so safety and farming rate are unavailable.
  Slayer Cowl (Master)+Slayer Leather Body (Master)+Aeris God Platelegs [saved level/HP; guide level 99, HP level 104, Centaur only]: full guide setup unresolved; paired familiar or named effects are not reproduced, so safety and farming rate are unavailable.
  - **Planner:** Ocean Song Fragment: monster:melvorF:Kutul, 0.02 h average; quickest active pet: Pudding Duckie, Fishing: Raw Anglerfish, 77.16 h average
  - Actual captured access: Slayer gates satisfied. Rates do not establish ownership or supply. Stormsnap prayer swap contradicts the Rigour list. No priced gem choice, paired Dragon, Ranged Assistance or prescribed Jadestone supply chain in this forced comparison. The owned-supply evaluator accepts one familiar, not a chosen pair. No cross-slot synergy, arbitrary POI, course or extra potion is assumed from prose. Named POIs not applied: none.
  - **coverage:** Forced selector probes are conditional and cannot reproduce every guide buff or prove idle safety.

<a id="dark-waters-guide--rokken"></a>

#### dark-waters-guide:rokken

**Rokken: Shockwave via Melee.** At 990 HP, 56% DR, survive the stun (+30%) or aim for ≤2.2 s. Ultima/Master 2.7; Tidal Elite/Master 1.9/2.3; Infernal 1.45/1.95 fragments/h. Molten Peak over Dark Waters; Wealth vs Blade Echoes.

**Inputs:** Conditional forced selector: only named catalog candidates, not purchases or the timed recommendation. Uses actual reconstructed combat levels, HP, mode and other saved passives, not the source’s stated levels unless already met. Rates are fighting only, before resupply. Unselected slots, spells, buffs and prerequisites limit comparison.

**Output:** Items: source and residual time; Monsters: target style and kills; Combat: owned and milestone loadouts. **Code:** combat-sim.ts: buildVirtualCombatLoadout → evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods

<!-- evidence dark-waters-guide:rokken 7727e2bf2b8c28df174eaba338c4129f14a33b9936b3e62f9cb8e60e56966e9d -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md

**Not modeled:** Rows name only one prayer, not the full pair. Compare Chivalry or Stone Skin beside Battleheart; no custom accuracy/strength potion, gem or two-familiar preset.

- **Economy control** ([state 2](./part-10.md#state-2); economy). Ultima Godsword+Slayer Helmet (Master)+Slayer Platebody (Master) [saved level/HP; guide level 99, HP level 99, Luck, Minotaur only]: Selector omitted Ultima Godsword, Slayer Helmet (Master), Slayer Platebody (Master), Terran God Platelegs, Terran God Boots, Terran God Gloves (requirements/slot conflicts); actual Chapeau Noir, Infernal Cape, Fury of the Elemental Zodiacs, Ring of Wealth
  Ultima Godsword+Slayer Helmet (Master)+Slayer Platebody (Master) [saved level/HP; guide level 99, HP level 99, Luck, Minotaur only]: Selector omitted Ultima Godsword, Slayer Helmet (Master), Slayer Platebody (Master), Terran God Platelegs, Terran God Boots, Terran God Gloves (requirements/slot conflicts); actual Chapeau Noir, Infernal Cape, Fury of the Elemental Zodiacs, Ring of Wealth
  Tidal Edge+Earth Layered Shield+Slayer Helmet (Master) [saved level/HP; guide level 99, HP level 99, Luck, Minotaur only]: Selector omitted Tidal Edge, Earth Layered Shield, Slayer Helmet (Master), Slayer Platebody (Master), Terran God Platelegs, Terran God Boots, Terran God Gloves (requirements/slot conflicts); actual Chapeau Noir, Infernal Cape, Fury of the Elemental Zodiacs, Ring of Wealth
  Tidal Edge+Earth Layered Shield+Slayer Helmet (Master) [saved level/HP; guide level 99, HP level 99, Luck, Minotaur only]: Selector omitted Tidal Edge, Earth Layered Shield, Slayer Helmet (Master), Slayer Platebody (Master), Terran God Platelegs, Terran God Boots, Terran God Gloves (requirements/slot conflicts); actual Chapeau Noir, Infernal Cape, Fury of the Elemental Zodiacs, Ring of Wealth
  Infernal Claw+Earth Layered Shield+Slayer Helmet (Master) [saved level/HP; guide level 99, HP level 99, Luck, Minotaur only]: Selector omitted Infernal Claw, Earth Layered Shield, Slayer Helmet (Master), Slayer Platebody (Master), Terran God Platelegs, Terran God Boots, Terran God Gloves (requirements/slot conflicts); actual Chapeau Noir, Infernal Cape, Fury of the Elemental Zodiacs, Ring of Wealth
  Infernal Claw+Earth Layered Shield+Slayer Helmet (Master) [saved level/HP; guide level 99, HP level 99, Luck, Minotaur only]: Selector omitted Infernal Claw, Earth Layered Shield, Slayer Helmet (Master), Slayer Platebody (Master), Terran God Platelegs, Terran God Boots, Terran God Gloves (requirements/slot conflicts); actual Chapeau Noir, Infernal Cape, Fury of the Elemental Zodiacs, Ring of Wealth
  Ultima Godsword+Slayer Helmet (Elite)+Slayer Platebody (Elite) [saved level/HP; guide level 99, HP level 99, Luck, Minotaur only]: Selector omitted Ultima Godsword, Slayer Helmet (Elite), Slayer Platebody (Elite), Terran God Platelegs, Terran God Boots, Terran God Gloves (requirements/slot conflicts); actual Chapeau Noir, Infernal Cape, Fury of the Elemental Zodiacs, Ring of Wealth
  Ultima Godsword+Slayer Helmet (Elite)+Slayer Platebody (Elite) [saved level/HP; guide level 99, HP level 99, Luck, Minotaur only]: Selector omitted Ultima Godsword, Slayer Helmet (Elite), Slayer Platebody (Elite), Terran God Platelegs, Terran God Boots, Terran God Gloves (requirements/slot conflicts); actual Chapeau Noir, Infernal Cape, Fury of the Elemental Zodiacs, Ring of Wealth
  Tidal Edge+Earth Layered Shield+Slayer Helmet (Elite) [saved level/HP; guide level 99, HP level 99, Luck, Minotaur only]: Selector omitted Tidal Edge, Earth Layered Shield, Slayer Helmet (Elite), Slayer Platebody (Elite), Terran God Platelegs, Terran God Boots, Terran God Gloves (requirements/slot conflicts); actual Chapeau Noir, Infernal Cape, Fury of the Elemental Zodiacs, Ring of Wealth
  Tidal Edge+Earth Layered Shield+Slayer Helmet (Elite) [saved level/HP; guide level 99, HP level 99, Luck, Minotaur only]: Selector omitted Tidal Edge, Earth Layered Shield, Slayer Helmet (Elite), Slayer Platebody (Elite), Terran God Platelegs, Terran God Boots, Terran God Gloves (requirements/slot conflicts); actual Chapeau Noir, Infernal Cape, Fury of the Elemental Zodiacs, Ring of Wealth
  Infernal Claw+Earth Layered Shield+Slayer Helmet (Elite) [saved level/HP; guide level 99, HP level 99, Luck, Minotaur only]: Selector omitted Infernal Claw, Earth Layered Shield, Slayer Helmet (Elite), Slayer Platebody (Elite), Terran God Platelegs, Terran God Boots, Terran God Gloves (requirements/slot conflicts); actual Chapeau Noir, Infernal Cape, Fury of the Elemental Zodiacs, Ring of Wealth
  Infernal Claw+Earth Layered Shield+Slayer Helmet (Elite) [saved level/HP; guide level 99, HP level 99, Luck, Minotaur only]: Selector omitted Infernal Claw, Earth Layered Shield, Slayer Helmet (Elite), Slayer Platebody (Elite), Terran God Platelegs, Terran God Boots, Terran God Gloves (requirements/slot conflicts); actual Chapeau Noir, Infernal Cape, Fury of the Elemental Zodiacs, Ring of Wealth
  - **Planner:** Shockwave Fragment: monster:melvorF:Rokken, 0.02 h average; quickest active pet: Cool Rock, Mining: Mithril, 115.74 h average
  - Actual captured access: Slayer 90, clear melvorF:Into_the_Mist. Rates do not establish ownership or supply. Rows name only one prayer, not the full pair. Compare Chivalry or Stone Skin beside Battleheart; no custom accuracy/strength potion, gem or two-familiar preset. The owned-supply evaluator accepts one familiar, not a chosen pair. No cross-slot synergy, arbitrary POI, course or extra potion is assumed from prose. Named POIs not applied: none.
  - **coverage:** Forced selector probes are conditional and cannot reproduce every guide buff or prove idle safety.

- **Combat control** ([state 9](./part-10.md#state-9); combat). Ultima Godsword+Slayer Helmet (Master)+Slayer Platebody (Master) [saved level/HP; guide level 99, HP level 99, Luck, Minotaur only]: full guide setup unresolved; paired familiar or named effects are not reproduced, so safety and farming rate are unavailable.
  Ultima Godsword+Slayer Helmet (Master)+Slayer Platebody (Master) [saved level/HP; guide level 99, HP level 99, Luck, Minotaur only]: full guide setup unresolved; paired familiar or named effects are not reproduced, so safety and farming rate are unavailable.
  Tidal Edge+Earth Layered Shield+Slayer Helmet (Master) [saved level/HP; guide level 99, HP level 99, Luck, Minotaur only]: full guide setup unresolved; paired familiar or named effects are not reproduced, so safety and farming rate are unavailable.
  Tidal Edge+Earth Layered Shield+Slayer Helmet (Master) [saved level/HP; guide level 99, HP level 99, Luck, Minotaur only]: full guide setup unresolved; paired familiar or named effects are not reproduced, so safety and farming rate are unavailable.
  Infernal Claw+Earth Layered Shield+Slayer Helmet (Master) [saved level/HP; guide level 99, HP level 99, Luck, Minotaur only]: full guide setup unresolved; paired familiar or named effects are not reproduced, so safety and farming rate are unavailable.
  Infernal Claw+Earth Layered Shield+Slayer Helmet (Master) [saved level/HP; guide level 99, HP level 99, Luck, Minotaur only]: full guide setup unresolved; paired familiar or named effects are not reproduced, so safety and farming rate are unavailable.
  Ultima Godsword+Slayer Helmet (Elite)+Slayer Platebody (Elite) [saved level/HP; guide level 99, HP level 99, Luck, Minotaur only]: full guide setup unresolved; paired familiar or named effects are not reproduced, so safety and farming rate are unavailable.
  Ultima Godsword+Slayer Helmet (Elite)+Slayer Platebody (Elite) [saved level/HP; guide level 99, HP level 99, Luck, Minotaur only]: full guide setup unresolved; paired familiar or named effects are not reproduced, so safety and farming rate are unavailable.
  Tidal Edge+Earth Layered Shield+Slayer Helmet (Elite) [saved level/HP; guide level 99, HP level 99, Luck, Minotaur only]: full guide setup unresolved; paired familiar or named effects are not reproduced, so safety and farming rate are unavailable.
  Tidal Edge+Earth Layered Shield+Slayer Helmet (Elite) [saved level/HP; guide level 99, HP level 99, Luck, Minotaur only]: full guide setup unresolved; paired familiar or named effects are not reproduced, so safety and farming rate are unavailable.
  Infernal Claw+Earth Layered Shield+Slayer Helmet (Elite) [saved level/HP; guide level 99, HP level 99, Luck, Minotaur only]: full guide setup unresolved; paired familiar or named effects are not reproduced, so safety and farming rate are unavailable.
  Infernal Claw+Earth Layered Shield+Slayer Helmet (Elite) [saved level/HP; guide level 99, HP level 99, Luck, Minotaur only]: full guide setup unresolved; paired familiar or named effects are not reproduced, so safety and farming rate are unavailable.
  - **Planner:** Shockwave Fragment: monster:melvorF:Rokken, 0.02 h average; quickest active pet: Pudding Duckie, Fishing: Raw Anglerfish, 77.16 h average
  - Actual captured access: Slayer gates satisfied. Rates do not establish ownership or supply. Rows name only one prayer, not the full pair. Compare Chivalry or Stone Skin beside Battleheart; no custom accuracy/strength potion, gem or two-familiar preset. The owned-supply evaluator accepts one familiar, not a chosen pair. No cross-slot synergy, arbitrary POI, course or extra potion is assumed from prose. Named POIs not applied: none.
  - **coverage:** Forced selector probes are conditional and cannot reproduce every guide buff or prove idle safety.

### [Unhallowed Wasteland/Guide · revision 86869](https://wiki.melvoridle.com/index.php?title=Unhallowed_Wasteland/Guide&oldid=86869)

[unhallowed-wasteland-guide](../strategies/unhallowed-wasteland-guide.md). Version not stated

<a id="unhallowed-wasteland-guide--shared-negation"></a>

#### unhallowed-wasteland-guide:shared-negation

**Shared Slayer negation and Agility.** Keep 100% area effect negation with Slayer cape, Hunter Ring, same-tier passive and course; Atlas Elite + Perilous Peaks vs Master allows freeing a slot.

**Inputs:** Conditional forced selector: only named catalog candidates, not purchases or the timed recommendation. Uses actual reconstructed combat levels, HP, mode and other saved passives, not the source’s stated levels unless already met. Rates are fighting only, before resupply. Unselected slots, spells, buffs and prerequisites limit comparison.

**Output:** Current Base Game completion model and saved equipment. **Code:** game-adapter.ts: buildSnapshotFromSave; combat-sim.ts: evaluateDetailedMonsterFight

<!-- evidence unhallowed-wasteland-guide:shared-negation e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855 -->

**Evidence:** combat-and-drops-mechanics.md

**Not modeled:** The strategy lacks exact baseline level, HP and all astrology/potion states; course and POI cannot be silently substituted into a saved state.

<a id="unhallowed-wasteland-guide--legaran-no-atlas"></a>

#### unhallowed-wasteland-guide:legaran-no-atlas

**Legaran Wurm — without Atlas of Discovery.** Ultima Godsword, Master Slayer helm/body/passive, Ragnar pieces, FEZ, Whetstone, Minotaur + Dragon, Battleheart/Piety; retain 100% area negation.

**Inputs:** Conditional forced selector: only named catalog candidates, not purchases or the timed recommendation. Uses actual reconstructed combat levels, HP, mode and other saved passives, not the source’s stated levels unless already met. Rates are fighting only, before resupply. Unselected slots, spells, buffs and prerequisites limit comparison.

**Output:** Items: source and residual time; Monsters: target style and kills; Combat: owned and milestone loadouts. **Code:** combat-sim.ts: buildVirtualCombatLoadout → evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods

<!-- evidence unhallowed-wasteland-guide:legaran-no-atlas 4223d5169777de0911d40ea3110f28e7e3654a4627515d604a8ef4cef5b5eef5 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md

**Not modeled:** The Master passive conflicts with already-equipped Master armour unless the third distinct item is specified; paired Dragon and the course cannot be reproduced.

- **Economy control** ([state 2](./part-10.md#state-2); economy). Ultima Godsword+Slayer Helmet (Master)+Slayer Platebody (Master) [saved level/HP; guide level 99, HP level 99, Minotaur only]: Selector omitted Ultima Godsword, Slayer Helmet (Master), Slayer Platebody (Master), Ragnar God Platelegs, Ragnar God Boots, Ragnar God Gloves, Slayer Skillcape (requirements/slot conflicts); actual Fury of the Elemental Zodiacs, Hunter's Ring, Whetstone
  - **Planner:** quickest active pet: Cool Rock, Mining: Mithril, 115.74 h average
  - Actual captured access: Slayer 95, purchase melvorF:Map_To_The_Unhallowed_Wasteland. Rates do not establish ownership or supply. The Master passive conflicts with already-equipped Master armour unless the third distinct item is specified; paired Dragon and the course cannot be reproduced. The owned-supply evaluator accepts one familiar, not a chosen pair. No cross-slot synergy, arbitrary POI, course or extra potion is assumed from prose. Named POIs not applied: none.
  - **coverage:** Forced selector probes are conditional and cannot reproduce every guide buff or prove idle safety.

- **Combat control** ([state 9](./part-10.md#state-9); combat). Ultima Godsword+Slayer Helmet (Master)+Slayer Platebody (Master) [saved level/HP; guide level 99, HP level 99, Minotaur only]: full guide setup unresolved; paired familiar or named effects are not reproduced, so safety and farming rate are unavailable.
  - **Planner:** quickest active pet: Pudding Duckie, Fishing: Raw Anglerfish, 77.16 h average
  - Actual captured access: Slayer gates satisfied. Rates do not establish ownership or supply. The Master passive conflicts with already-equipped Master armour unless the third distinct item is specified; paired Dragon and the course cannot be reproduced. The owned-supply evaluator accepts one familiar, not a chosen pair. No cross-slot synergy, arbitrary POI, course or extra potion is assumed from prose. Named POIs not applied: none.
  - **coverage:** Forced selector probes are conditional and cannot reproduce every guide buff or prove idle safety.

<a id="unhallowed-wasteland-guide--lich-no-atlas"></a>

#### unhallowed-wasteland-guide:lich-no-atlas

**Cursed Lich — without Atlas of Discovery.** Shockwave, Scaled Shield/Jadestone, Master Slayer cowl/body/passive, Aeris pieces, Deadeye, Hinder, Centaur + Dragon, Battleheart/Rigour; 100% negation.

**Inputs:** Conditional forced selector: only named catalog candidates, not purchases or the timed recommendation. Uses actual reconstructed combat levels, HP, mode and other saved passives, not the source’s stated levels unless already met. Rates are fighting only, before resupply. Unselected slots, spells, buffs and prerequisites limit comparison.

**Output:** Items: source and residual time; Monsters: target style and kills; Combat: owned and milestone loadouts. **Code:** combat-sim.ts: buildVirtualCombatLoadout → evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods

<!-- evidence unhallowed-wasteland-guide:lich-no-atlas 27144cc4eba9b6cae0d48022831174140a16b4d44f0f42d0eeab49a8698c7835 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md

**Not modeled:** Named Master passive, paired Dragon and course not reproduced.

- **Economy control** ([state 2](./part-10.md#state-2); economy). Shockwave+Scaled Shield+Jadestone Bolts [saved level/HP; guide level 99, HP level 99, Centaur only]: Selector omitted Shockwave, Scaled Shield, Jadestone Bolts, Slayer Cowl (Master), Slayer Leather Body (Master), Aeris God Platelegs, Aeris God Boots, Aeris God Gloves, Slayer Skillcape (requirements/slot conflicts); actual Deadeye Amulet, Hunter's Ring, Ranged Hinder Scroll
  - **Planner:** quickest active pet: Cool Rock, Mining: Mithril, 115.74 h average
  - Actual captured access: Slayer 95, purchase melvorF:Map_To_The_Unhallowed_Wasteland. Rates do not establish ownership or supply. Named Master passive, paired Dragon and course not reproduced. The owned-supply evaluator accepts one familiar, not a chosen pair. No cross-slot synergy, arbitrary POI, course or extra potion is assumed from prose. Named POIs not applied: none.
  - **coverage:** Forced selector probes are conditional and cannot reproduce every guide buff or prove idle safety.

- **Combat control** ([state 9](./part-10.md#state-9); combat). Shockwave+Scaled Shield+Jadestone Bolts [saved level/HP; guide level 99, HP level 99, Centaur only]: full guide setup unresolved; paired familiar or named effects are not reproduced, so safety and farming rate are unavailable.
  - **Planner:** quickest active pet: Pudding Duckie, Fishing: Raw Anglerfish, 77.16 h average
  - Actual captured access: Slayer gates satisfied. Rates do not establish ownership or supply. Named Master passive, paired Dragon and course not reproduced. The owned-supply evaluator accepts one familiar, not a chosen pair. No cross-slot synergy, arbitrary POI, course or extra potion is assumed from prose. Named POIs not applied: none.
  - **coverage:** Forced selector probes are conditional and cannot reproduce every guide buff or prove idle safety.

<a id="unhallowed-wasteland-guide--claw-no-atlas"></a>

#### unhallowed-wasteland-guide:claw-no-atlas

**SpikedRedClaw — without Atlas of Discovery.** Master Slayer, Glacia, FEZ and Witch + Dragon: Ocean Song or Elite Wand + Earth Layered Shield, Fire Surge/Augury; Cloudburst/Water Surge, Stone Skin and DR IV. Anguish III does not work on Greater Skeletal Dragon; Cloudburst there needs HP 103 + DR IV.

**Inputs:** Conditional forced selector: only named catalog candidates, not purchases or the timed recommendation. Uses actual reconstructed combat levels, HP, mode and other saved passives, not the source’s stated levels unless already met. Rates are fighting only, before resupply. Unselected slots, spells, buffs and prerequisites limit comparison.

**Output:** Items: source and residual time; Monsters: target style and kills; Combat: owned and milestone loadouts. **Code:** combat-sim.ts: buildVirtualCombatLoadout → evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods

<!-- evidence unhallowed-wasteland-guide:claw-no-atlas 9afa6f9d9ab6b8d09c49af9b17b7702f272513a5d5a7f2040cca5f980890be69 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md

**Not modeled:** Master Slayer passive, paired Dragon and course omitted; HP 103 is an override, not attainable in the capped base-game save.

- **Economy control** ([state 2](./part-10.md#state-2); economy). Ocean Song+Earth Layered Shield+Slayer Wizard Hat (Master) [saved level/HP; guide level 99, HP level 99, Witch only]: Selector omitted Ocean Song, Earth Layered Shield, Slayer Wizard Hat (Master), Slayer Wizard Robes (Master), Glacia God Platelegs, Glacia God Boots, Glacia God Gloves, Slayer Skillcape (requirements/slot conflicts); actual Fury of the Elemental Zodiacs, Hunter's Ring, Magic Hinder Scroll
  Magic Wand (Elite)+Earth Layered Shield+Slayer Wizard Hat (Master) [saved level/HP; guide level 99, HP level 99, Witch only]: Selector omitted Magic Wand (Elite), Earth Layered Shield, Slayer Wizard Hat (Master), Slayer Wizard Robes (Master), Glacia God Platelegs, Glacia God Boots, Glacia God Gloves, Slayer Skillcape (requirements/slot conflicts); actual Fury of the Elemental Zodiacs, Hunter's Ring, Magic Hinder Scroll
  Cloudburst Staff+Slayer Wizard Hat (Master)+Slayer Wizard Robes (Master) [saved level/HP; guide level 99, HP level 99, DR, Witch only]: Selector omitted Cloudburst Staff, Slayer Wizard Hat (Master), Slayer Wizard Robes (Master), Glacia God Platelegs, Glacia God Boots, Glacia God Gloves, Slayer Skillcape (requirements/slot conflicts); actual Fury of the Elemental Zodiacs, Hunter's Ring, Magic Hinder Scroll
  - **Planner:** quickest active pet: Cool Rock, Mining: Mithril, 115.74 h average
  - Actual captured access: Slayer 95, purchase melvorF:Map_To_The_Unhallowed_Wasteland. Rates do not establish ownership or supply. Master Slayer passive, paired Dragon and course omitted; HP 103 is an override, not attainable in the capped base-game save. The owned-supply evaluator accepts one familiar, not a chosen pair. No cross-slot synergy, arbitrary POI, course or extra potion is assumed from prose. Named POIs not applied: none.
  - **coverage:** Forced selector probes are conditional and cannot reproduce every guide buff or prove idle safety.

- **Combat control** ([state 9](./part-10.md#state-9); combat). Ocean Song+Earth Layered Shield+Slayer Wizard Hat (Master) [saved level/HP; guide level 99, HP level 99, Witch only]: full guide setup unresolved; paired familiar or named effects are not reproduced, so safety and farming rate are unavailable.
  Magic Wand (Elite)+Earth Layered Shield+Slayer Wizard Hat (Master) [saved level/HP; guide level 99, HP level 99, Witch only]: full guide setup unresolved; paired familiar or named effects are not reproduced, so safety and farming rate are unavailable.
  Cloudburst Staff+Slayer Wizard Hat (Master)+Slayer Wizard Robes (Master) [saved level/HP; guide level 99, HP level 99, DR, Witch only]: full guide setup unresolved; paired familiar or named effects are not reproduced, so safety and farming rate are unavailable.
  - **Planner:** quickest active pet: Pudding Duckie, Fishing: Raw Anglerfish, 77.16 h average
  - Actual captured access: Slayer gates satisfied. Rates do not establish ownership or supply. Master Slayer passive, paired Dragon and course omitted; HP 103 is an override, not attainable in the capped base-game save. The owned-supply evaluator accepts one familiar, not a chosen pair. No cross-slot synergy, arbitrary POI, course or extra potion is assumed from prose. Named POIs not applied: none.
  - **coverage:** Forced selector probes are conditional and cannot reproduce every guide buff or prove idle safety.

<a id="unhallowed-wasteland-guide--dragon-no-atlas"></a>

#### unhallowed-wasteland-guide:dragon-no-atlas

**GreaterSkeletalDragon — without Atlas of Discovery.** Master Slayer, Glacia, FEZ and Witch + Dragon: Ocean Song or Elite Wand + Earth Layered Shield, Fire Surge/Augury; Cloudburst/Water Surge, Stone Skin and DR IV. Anguish III does not work on Greater Skeletal Dragon; Cloudburst there needs HP 103 + DR IV.

**Inputs:** Conditional forced selector: only named catalog candidates, not purchases or the timed recommendation. Uses actual reconstructed combat levels, HP, mode and other saved passives, not the source’s stated levels unless already met. Rates are fighting only, before resupply. Unselected slots, spells, buffs and prerequisites limit comparison.

**Output:** Items: source and residual time; Monsters: target style and kills; Combat: owned and milestone loadouts. **Code:** combat-sim.ts: buildVirtualCombatLoadout → evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods

<!-- evidence unhallowed-wasteland-guide:dragon-no-atlas 503abee487b835b135f2b9b33ec10cae9d81c2b3bbd555efaf8c44cd50e68388 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md

**Not modeled:** Master Slayer passive, paired Dragon and course omitted; HP 103 is an override, not attainable in the capped base-game save.

- **Economy control** ([state 2](./part-10.md#state-2); economy). Ocean Song+Earth Layered Shield+Slayer Wizard Hat (Master) [saved level/HP; guide level 99, HP level 99, Witch only]: Selector omitted Ocean Song, Earth Layered Shield, Slayer Wizard Hat (Master), Slayer Wizard Robes (Master), Glacia God Platelegs, Glacia God Boots, Glacia God Gloves, Slayer Skillcape (requirements/slot conflicts); actual Fury of the Elemental Zodiacs, Hunter's Ring, Magic Hinder Scroll
  Magic Wand (Elite)+Earth Layered Shield+Slayer Wizard Hat (Master) [saved level/HP; guide level 99, HP level 99, Witch only]: Selector omitted Magic Wand (Elite), Earth Layered Shield, Slayer Wizard Hat (Master), Slayer Wizard Robes (Master), Glacia God Platelegs, Glacia God Boots, Glacia God Gloves, Slayer Skillcape (requirements/slot conflicts); actual Fury of the Elemental Zodiacs, Hunter's Ring, Magic Hinder Scroll
  Cloudburst Staff+Slayer Wizard Hat (Master)+Slayer Wizard Robes (Master) [saved level/HP; guide level 99, HP level 103, DR, Witch only]: Selector omitted Cloudburst Staff, Slayer Wizard Hat (Master), Slayer Wizard Robes (Master), Glacia God Platelegs, Glacia God Boots, Glacia God Gloves, Slayer Skillcape (requirements/slot conflicts); actual Fury of the Elemental Zodiacs, Hunter's Ring, Magic Hinder Scroll
  - **Planner:** quickest active pet: Cool Rock, Mining: Mithril, 115.74 h average
  - Actual captured access: Slayer 95, purchase melvorF:Map_To_The_Unhallowed_Wasteland. Rates do not establish ownership or supply. Master Slayer passive, paired Dragon and course omitted; HP 103 is an override, not attainable in the capped base-game save. The owned-supply evaluator accepts one familiar, not a chosen pair. No cross-slot synergy, arbitrary POI, course or extra potion is assumed from prose. Named POIs not applied: none.
  - **coverage:** Forced selector probes are conditional and cannot reproduce every guide buff or prove idle safety.

- **Combat control** ([state 9](./part-10.md#state-9); combat). Ocean Song+Earth Layered Shield+Slayer Wizard Hat (Master) [saved level/HP; guide level 99, HP level 99, Witch only]: full guide setup unresolved; paired familiar or named effects are not reproduced, so safety and farming rate are unavailable.
  Magic Wand (Elite)+Earth Layered Shield+Slayer Wizard Hat (Master) [saved level/HP; guide level 99, HP level 99, Witch only]: full guide setup unresolved; paired familiar or named effects are not reproduced, so safety and farming rate are unavailable.
  Cloudburst Staff+Slayer Wizard Hat (Master)+Slayer Wizard Robes (Master) [saved level/HP; guide level 99, HP level 103, DR, Witch only]: full guide setup unresolved; paired familiar or named effects are not reproduced, so safety and farming rate are unavailable.
  - **Planner:** quickest active pet: Pudding Duckie, Fishing: Raw Anglerfish, 77.16 h average
  - Actual captured access: Slayer gates satisfied. Rates do not establish ownership or supply. Master Slayer passive, paired Dragon and course omitted; HP 103 is an override, not attainable in the capped base-game save. The owned-supply evaluator accepts one familiar, not a chosen pair. No cross-slot synergy, arbitrary POI, course or extra potion is assumed from prose. Named POIs not applied: none.
  - **coverage:** Forced selector probes are conditional and cannot reproduce every guide buff or prove idle safety.

<a id="unhallowed-wasteland-guide--legaran-atlas"></a>

#### unhallowed-wasteland-guide:legaran-atlas

**Legaran Wurm — with Atlas of Discovery.** Ultima + Ragnar, Elite Slayer armour/passive, Perilous Peaks, Battleheart/Stone Skin and Minotaur + Dragon.

**Inputs:** Conditional forced selector: only named catalog candidates, not purchases or the timed recommendation. Uses actual reconstructed combat levels, HP, mode and other saved passives, not the source’s stated levels unless already met. Rates are fighting only, before resupply. Unselected slots, spells, buffs and prerequisites limit comparison.

**Output:** Current Base Game completion model and saved equipment. **Code:** game-adapter.ts: buildSnapshotFromSave; combat-sim.ts: evaluateDetailedMonsterFight

<!-- evidence unhallowed-wasteland-guide:legaran-atlas e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855 -->

**Evidence:** combat-and-drops-mechanics.md

**Not modeled:** POI, expansion longbow, complete course and paired familiars are not captured as an equivalent full state; level 101/105 also exceeds the reconstructed Base Game cap. Do not classify sampled zero deaths as idle safety.

<a id="unhallowed-wasteland-guide--lich-atlas"></a>

#### unhallowed-wasteland-guide:lich-atlas

**Cursed Lich — with Atlas of Discovery.** Engulfing Vortex Longbow/Ancient Arrows, Elite Slayer, Perilous Peaks; HP 99 has nonzero risk, use HP 101 or FEZ or Stone Skin instead of Rigour.

**Inputs:** Conditional forced selector: only named catalog candidates, not purchases or the timed recommendation. Uses actual reconstructed combat levels, HP, mode and other saved passives, not the source’s stated levels unless already met. Rates are fighting only, before resupply. Unselected slots, spells, buffs and prerequisites limit comparison.

**Output:** Current Base Game completion model and saved equipment. **Code:** game-adapter.ts: buildSnapshotFromSave; combat-sim.ts: evaluateDetailedMonsterFight

<!-- evidence unhallowed-wasteland-guide:lich-atlas e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855 -->

**Evidence:** combat-and-drops-mechanics.md

**Not modeled:** POI, expansion longbow, complete course and paired familiars are not captured as an equivalent full state; level 101/105 also exceeds the reconstructed Base Game cap. Do not classify sampled zero deaths as idle safety.

<a id="unhallowed-wasteland-guide--claw-atlas"></a>

#### unhallowed-wasteland-guide:claw-atlas

**Spiked Red Claw — with Atlas of Discovery.** Elite Slayer/Glacia, Perilous Peaks, one-handed Fire Surge or Cloudburst Water Surge; Cloudburst needs HP 105 and DR IV.

**Inputs:** Conditional forced selector: only named catalog candidates, not purchases or the timed recommendation. Uses actual reconstructed combat levels, HP, mode and other saved passives, not the source’s stated levels unless already met. Rates are fighting only, before resupply. Unselected slots, spells, buffs and prerequisites limit comparison.

**Output:** Current Base Game completion model and saved equipment. **Code:** game-adapter.ts: buildSnapshotFromSave; combat-sim.ts: evaluateDetailedMonsterFight

<!-- evidence unhallowed-wasteland-guide:claw-atlas e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855 -->

**Evidence:** combat-and-drops-mechanics.md

**Not modeled:** POI, expansion longbow, complete course and paired familiars are not captured as an equivalent full state; level 101/105 also exceeds the reconstructed Base Game cap. Do not classify sampled zero deaths as idle safety.

<a id="unhallowed-wasteland-guide--dragon-atlas"></a>

#### unhallowed-wasteland-guide:dragon-atlas

**Greater Skeletal Dragon — with Atlas of Discovery.** Elite Slayer/Glacia, Perilous Peaks; source rejects Cloudburst and Anguish III does not work on Greater Skeletal Dragon.

**Inputs:** Conditional forced selector: only named catalog candidates, not purchases or the timed recommendation. Uses actual reconstructed combat levels, HP, mode and other saved passives, not the source’s stated levels unless already met. Rates are fighting only, before resupply. Unselected slots, spells, buffs and prerequisites limit comparison.

**Output:** Current Base Game completion model and saved equipment. **Code:** game-adapter.ts: buildSnapshotFromSave; combat-sim.ts: evaluateDetailedMonsterFight

<!-- evidence unhallowed-wasteland-guide:dragon-atlas e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855 -->

**Evidence:** combat-and-drops-mechanics.md

**Not modeled:** POI, expansion longbow, complete course and paired familiars are not captured as an equivalent full state; level 101/105 also exceeds the reconstructed Base Game cap. Do not classify sampled zero deaths as idle safety.

### [Midnight Valley/Guide · revision 85113](https://wiki.melvoridle.com/index.php?title=Midnight_Valley/Guide&oldid=85113)

[midnight-valley-guide](../strategies/midnight-valley-guide.md). Version not stated

<a id="midnight-valley-guide--shared"></a>

#### midnight-valley-guide:shared

**Shared Ectoplasm setup.** Phantom TotH farm; Atlas Dark Waters, Mythical/Vorloran gear, Minotaur + Spectre, Superior enhancements and speed/doubling course with substantial DR and Auto Eat tradeoffs.

**Inputs:** Conditional forced selector: only named catalog candidates, not purchases or the timed recommendation. Uses actual reconstructed combat levels, HP, mode and other saved passives, not the source’s stated levels unless already met. Rates are fighting only, before resupply. Unselected slots, spells, buffs and prerequisites limit comparison.

**Output:** Current Base Game completion model and saved equipment. **Code:** game-adapter.ts: buildSnapshotFromSave; combat-sim.ts: evaluateDetailedMonsterFight

<!-- evidence midnight-valley-guide:shared e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855 -->

**Evidence:** combat-and-drops-mechanics.md

**Not modeled:** Pinned catalog contains only Base Game completion monsters, combat gear and spells. The named expansion target/loadout, its area effect, POI, tier enhancements, food and safety cannot be reconstructed; no guide rate or idle claim can be verified from an absent target.

<a id="midnight-valley-guide--rapier"></a>

#### midnight-valley-guide:rapier

**Phantom — Agile Wings Rapier.** ~962 Ectoplasm/h with Atlas vs ~607 without; source reports a small unspecified death chance without Atlas.

**Inputs:** Conditional forced selector: only named catalog candidates, not purchases or the timed recommendation. Uses actual reconstructed combat levels, HP, mode and other saved passives, not the source’s stated levels unless already met. Rates are fighting only, before resupply. Unselected slots, spells, buffs and prerequisites limit comparison.

**Output:** Current Base Game completion model and saved equipment. **Code:** game-adapter.ts: buildSnapshotFromSave; combat-sim.ts: evaluateDetailedMonsterFight

<!-- evidence midnight-valley-guide:rapier e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855 -->

**Evidence:** combat-and-drops-mechanics.md

**Not modeled:** Pinned catalog contains only Base Game completion monsters, combat gear and spells. The named expansion target/loadout, its area effect, POI, tier enhancements, food and safety cannot be reconstructed; no guide rate or idle claim can be verified from an absent target.

<a id="midnight-valley-guide--spear"></a>

#### midnight-valley-guide:spear

**Phantom — Royal Toxins Spear.** ~785 Ectoplasm/h; no separate no-Atlas result or safety threshold.

**Inputs:** Conditional forced selector: only named catalog candidates, not purchases or the timed recommendation. Uses actual reconstructed combat levels, HP, mode and other saved passives, not the source’s stated levels unless already met. Rates are fighting only, before resupply. Unselected slots, spells, buffs and prerequisites limit comparison.

**Output:** Current Base Game completion model and saved equipment. **Code:** game-adapter.ts: buildSnapshotFromSave; combat-sim.ts: evaluateDetailedMonsterFight

<!-- evidence midnight-valley-guide:spear e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855 -->

**Evidence:** combat-and-drops-mechanics.md

**Not modeled:** Pinned catalog contains only Base Game completion monsters, combat gear and spells. The named expansion target/loadout, its area effect, POI, tier enhancements, food and safety cannot be reconstructed; no guide rate or idle claim can be verified from an absent target.

### [Golden Cloud Mountains/Guide · revision 86532](https://wiki.melvoridle.com/index.php?title=Golden_Cloud_Mountains/Guide&oldid=86532)

[golden-cloud-mountains-guide](../strategies/golden-cloud-mountains-guide.md). Version not stated

<a id="golden-cloud-mountains-guide--shared"></a>

#### golden-cloud-mountains-guide:shared

**Shared assumptions for the proposed idle builds.** 120 combat, all base/TotH pets, max Astrology, Atlas POIs, DR IV, Occultist + Spectre, enhanced gear and course; idle label is not a safety guarantee.

**Inputs:** Conditional forced selector: only named catalog candidates, not purchases or the timed recommendation. Uses actual reconstructed combat levels, HP, mode and other saved passives, not the source’s stated levels unless already met. Rates are fighting only, before resupply. Unselected slots, spells, buffs and prerequisites limit comparison.

**Output:** Current Base Game completion model and saved equipment. **Code:** game-adapter.ts: buildSnapshotFromSave; combat-sim.ts: evaluateDetailedMonsterFight

<!-- evidence golden-cloud-mountains-guide:shared e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855 -->

**Evidence:** combat-and-drops-mechanics.md

**Not modeled:** Pinned catalog contains only Base Game completion monsters, combat gear and spells. The named expansion target/loadout, its area effect, POI, tier enhancements, food and safety cannot be reconstructed; no guide rate or idle claim can be verified from an absent target.

<a id="golden-cloud-mountains-guide--torvair"></a>

#### golden-cloud-mountains-guide:torvair

**Torvair — Magic.** Archaic Wand + Leviathan Shield, Dragon Storm Call, Shimmering Oasis; ~195 kills/h.

**Inputs:** Conditional forced selector: only named catalog candidates, not purchases or the timed recommendation. Uses actual reconstructed combat levels, HP, mode and other saved passives, not the source’s stated levels unless already met. Rates are fighting only, before resupply. Unselected slots, spells, buffs and prerequisites limit comparison.

**Output:** Current Base Game completion model and saved equipment. **Code:** game-adapter.ts: buildSnapshotFromSave; combat-sim.ts: evaluateDetailedMonsterFight

<!-- evidence golden-cloud-mountains-guide:torvair e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855 -->

**Evidence:** combat-and-drops-mechanics.md

**Not modeled:** Pinned catalog contains only Base Game completion monsters, combat gear and spells. The named expansion target/loadout, its area effect, POI, tier enhancements, food and safety cannot be reconstructed; no guide rate or idle claim can be verified from an absent target.

<a id="golden-cloud-mountains-guide--arctair"></a>

#### golden-cloud-mountains-guide:arctair

**Arctair — Melee.** Royal Toxins Spear, Dark Waters; ~320 kills/h, max hit above Auto Eat threshold despite zero deaths in 100,000 runs.

**Inputs:** Conditional forced selector: only named catalog candidates, not purchases or the timed recommendation. Uses actual reconstructed combat levels, HP, mode and other saved passives, not the source’s stated levels unless already met. Rates are fighting only, before resupply. Unselected slots, spells, buffs and prerequisites limit comparison.

**Output:** Current Base Game completion model and saved equipment. **Code:** game-adapter.ts: buildSnapshotFromSave; combat-sim.ts: evaluateDetailedMonsterFight

<!-- evidence golden-cloud-mountains-guide:arctair e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855 -->

**Evidence:** combat-and-drops-mechanics.md

**Not modeled:** Pinned catalog contains only Base Game completion monsters, combat gear and spells. The named expansion target/loadout, its area effect, POI, tier enhancements, food and safety cannot be reconstructed; no guide rate or idle claim can be verified from an absent target.

<a id="golden-cloud-mountains-guide--harkair"></a>

#### golden-cloud-mountains-guide:harkair

**Harkair — Ranged weapon alternatives.** Feather Storm Crossbow ~275 kills/h, Divine Javelin ~116, Engulfing Vortex Longbow ~115; complete separate loadouts not given.

**Inputs:** Conditional forced selector: only named catalog candidates, not purchases or the timed recommendation. Uses actual reconstructed combat levels, HP, mode and other saved passives, not the source’s stated levels unless already met. Rates are fighting only, before resupply. Unselected slots, spells, buffs and prerequisites limit comparison.

**Output:** Current Base Game completion model and saved equipment. **Code:** game-adapter.ts: buildSnapshotFromSave; combat-sim.ts: evaluateDetailedMonsterFight

<!-- evidence golden-cloud-mountains-guide:harkair e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855 -->

**Evidence:** combat-and-drops-mechanics.md

**Not modeled:** Pinned catalog contains only Base Game completion monsters, combat gear and spells. The named expansion target/loadout, its area effect, POI, tier enhancements, food and safety cannot be reconstructed; no guide rate or idle claim can be verified from an absent target.

### [Millennium Gate/Guide · revision 86944](https://wiki.melvoridle.com/index.php?title=Millennium_Gate/Guide&oldid=86944)

[millennium-gate-guide-guardian](../strategies/millennium-gate-guide-guardian.md). Version not stated

<a id="millennium-gate-guide-guardian--guardian"></a>

#### millennium-gate-guide-guardian:guardian

**Guardian of the Herald — Magic.** Golden Shard access; Archaic Wand/Leviathan, Tsunami, DR IV and Academia Arcanum. Enemy max hit 1 HP above Auto Eat threshold despite zero deaths in 100,000 runs; no fix or rate given.

**Inputs:** Conditional forced selector: only named catalog candidates, not purchases or the timed recommendation. Uses actual reconstructed combat levels, HP, mode and other saved passives, not the source’s stated levels unless already met. Rates are fighting only, before resupply. Unselected slots, spells, buffs and prerequisites limit comparison.

**Output:** Current Base Game completion model and saved equipment. **Code:** game-adapter.ts: buildSnapshotFromSave; combat-sim.ts: evaluateDetailedMonsterFight

<!-- evidence millennium-gate-guide-guardian:guardian e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855 -->

**Evidence:** combat-and-drops-mechanics.md

**Not modeled:** Pinned catalog contains only Base Game completion monsters, combat gear and spells. The named expansion target/loadout, its area effect, POI, tier enhancements, food and safety cannot be reconstructed; no guide rate or idle claim can be verified from an absent target.

[millennium-gate-guide-vorloran-armor](../strategies/millennium-gate-guide-vorloran-armor.md). Version not stated

<a id="millennium-gate-guide-vorloran-armor--order"></a>

#### millennium-gate-guide-vorloran-armor:order

**Task batching and progression order.** Golden Shard; auto-Slayer off, Protector → Watcher → Devastator or switch on upgrades, Patchy last. Platebody 3/1300; roughly 493 kills per monster for set, not guarantee.

**Inputs:** Conditional forced selector: only named catalog candidates, not purchases or the timed recommendation. Uses actual reconstructed combat levels, HP, mode and other saved passives, not the source’s stated levels unless already met. Rates are fighting only, before resupply. Unselected slots, spells, buffs and prerequisites limit comparison.

**Output:** Current Base Game completion model and saved equipment. **Code:** game-adapter.ts: buildSnapshotFromSave; combat-sim.ts: evaluateDetailedMonsterFight

<!-- evidence millennium-gate-guide-vorloran-armor:order e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855 -->

**Evidence:** combat-and-drops-mechanics.md

**Not modeled:** Pinned catalog contains only Base Game completion monsters, combat gear and spells. The named expansion target/loadout, its area effect, POI, tier enhancements, food and safety cannot be reconstructed; no guide rate or idle claim can be verified from an absent target.

<a id="millennium-gate-guide-vorloran-armor--protector"></a>

#### millennium-gate-guide-vorloran-armor:protector

**Vorloran Protector — Magic.** Archaic Wand/Leviathan, Natures Bloom, Academia Arcanum and Superior enhancements; no kill rate.

**Inputs:** Conditional forced selector: only named catalog candidates, not purchases or the timed recommendation. Uses actual reconstructed combat levels, HP, mode and other saved passives, not the source’s stated levels unless already met. Rates are fighting only, before resupply. Unselected slots, spells, buffs and prerequisites limit comparison.

**Output:** Current Base Game completion model and saved equipment. **Code:** game-adapter.ts: buildSnapshotFromSave; combat-sim.ts: evaluateDetailedMonsterFight

<!-- evidence millennium-gate-guide-vorloran-armor:protector e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855 -->

**Evidence:** combat-and-drops-mechanics.md

**Not modeled:** Pinned catalog contains only Base Game completion monsters, combat gear and spells. The named expansion target/loadout, its area effect, POI, tier enhancements, food and safety cannot be reconstructed; no guide rate or idle claim can be verified from an absent target.

<a id="millennium-gate-guide-vorloran-armor--watcher"></a>

#### millennium-gate-guide-vorloran-armor:watcher

**Vorloran Watcher — Melee.** Royal Toxins Spear and Dark Waters with the shared Vorloran farm loadout; no kill rate.

**Inputs:** Conditional forced selector: only named catalog candidates, not purchases or the timed recommendation. Uses actual reconstructed combat levels, HP, mode and other saved passives, not the source’s stated levels unless already met. Rates are fighting only, before resupply. Unselected slots, spells, buffs and prerequisites limit comparison.

**Output:** Current Base Game completion model and saved equipment. **Code:** game-adapter.ts: buildSnapshotFromSave; combat-sim.ts: evaluateDetailedMonsterFight

<!-- evidence millennium-gate-guide-vorloran-armor:watcher e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855 -->

**Evidence:** combat-and-drops-mechanics.md

**Not modeled:** Pinned catalog contains only Base Game completion monsters, combat gear and spells. The named expansion target/loadout, its area effect, POI, tier enhancements, food and safety cannot be reconstructed; no guide rate or idle claim can be verified from an absent target.

<a id="millennium-gate-guide-vorloran-armor--devastator"></a>

#### millennium-gate-guide-vorloran-armor:devastator

**Vorloran Devastator — Ranged.** Divine Crossbow, (P) Divine Shield and Meteorite Bolts, Bandit Hideout; no kill rate.

**Inputs:** Conditional forced selector: only named catalog candidates, not purchases or the timed recommendation. Uses actual reconstructed combat levels, HP, mode and other saved passives, not the source’s stated levels unless already met. Rates are fighting only, before resupply. Unselected slots, spells, buffs and prerequisites limit comparison.

**Output:** Current Base Game completion model and saved equipment. **Code:** game-adapter.ts: buildSnapshotFromSave; combat-sim.ts: evaluateDetailedMonsterFight

<!-- evidence millennium-gate-guide-vorloran-armor:devastator e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855 -->

**Evidence:** combat-and-drops-mechanics.md

**Not modeled:** Pinned catalog contains only Base Game completion monsters, combat gear and spells. The named expansion target/loadout, its area effect, POI, tier enhancements, food and safety cannot be reconstructed; no guide rate or idle claim can be verified from an absent target.

### [Introduction to the Dungeon Guides · revision 87111](https://wiki.melvoridle.com/index.php?title=Introduction_to_the_Dungeon_Guides&oldid=87111)

[introduction-to-the-dungeon-guides](../strategies/introduction-to-the-dungeon-guides.md). Version not stated

<a id="introduction-to-the-dungeon-guides--shared"></a>

#### introduction-to-the-dungeon-guides:shared

**Shared dungeon setup assumptions.** Auto Eat I for Chicken/Graveyard, II for Spider, III elsewhere; compare ranked styles and verify DR/HP after substitutions; unlisted boosts excluded.

**Inputs:** The snapshot is fixed and the source advice is a hypothesis, not verified mechanics.

**Output:** Current-save eligibility, comparable time, safety and upkeep where representable.. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight, evaluateDetailedDungeonClear; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab

<!-- evidence introduction-to-the-dungeon-guides:shared e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855 -->

**Evidence:** combat-and-drops-mechanics.md § Combat Rate & Idle-Safety Formulas; combat-status-effects.md § Stun, Freeze and Sleep

**Not modeled:** Individual page overrides (notably Graveyard II) and specific setups must be measured under their own case; there is no one universal gear and HP state.

<a id="introduction-to-the-dungeon-guides--mode"></a>

#### introduction-to-the-dungeon-guides:mode

**Mode, Barrier and food differences.** Standard builds idle under the Normal triangle; Relics first clears use the Hardcore triangle with active eating; Barrier builds have explicit exceptions.

**Inputs:** The snapshot is fixed and the source advice is a hypothesis, not verified mechanics.

**Output:** Current-save eligibility, comparable time, safety and upkeep where representable.. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight, evaluateDetailedDungeonClear; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab

<!-- evidence introduction-to-the-dungeon-guides:mode e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855 -->

**Evidence:** combat-and-drops-mechanics.md § Combat Rate & Idle-Safety Formulas; combat-status-effects.md § Stun, Freeze and Sleep

**Not modeled:** The frozen Base Game catalog lacks Barrier combat and manual input timing; cross-mode reuse is not itself a safety guarantee.

- **Excluded: Ancient Relics progression rules; Adventure.** Relic bonuses, cap increases, dungeon order imposed by caps and Adventure unlock prices do not apply to Standard/Hardcore. Reusable manual sets and explicitly shared idle sets are separate probes.

### [Chicken Coop/Guide · revision 86346](https://wiki.melvoridle.com/index.php?title=Chicken_Coop/Guide&oldid=86346)

[chicken-coop-guide](../strategies/chicken-coop-guide.md). Version not stated

<a id="chicken-coop-guide--standard-idle"></a>

#### chicken-coop-guide:standard-idle

**Standard idle • Magic, Melee, Ranged.** Earth Strike leads Oak Longbow and gilded Steel at Auto Eat I.

**Inputs:** Conditional build: unspecified combat stats are set to 99; listed HP, modes, food, prayers, course, clears and gear are stated per variant. Gear is granted, not earned. Manual first clears do not establish repeat idle.

**Output:** Mode and prerequisites; actual selected kit, per-wave idle threshold and peak, clear time, food healing, prayer and rune usage; timed projection clear credit.. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight, evaluateDetailedDungeonClear; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab

<!-- evidence chicken-coop-guide:standard-idle 9ab78e9d4cb1bc8c6b6f37ce8e3d8c4f822b8986ba2a5e293624f13344e4aace -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md § Combat Rate & Idle-Safety Formulas; combat-status-effects.md § Stun, Freeze and Sleep

- **Standard: Magic** ([state 606](./part-10.md#state-606); fresh; Standard; Auto Eat 1; HP level 26; combat 99, Magic 99, Prayer 99, Slayer 99; owned gear Earth_Acolyte_Wizard_Hat Earth_Acolyte_Wizard_Robes Earth_Acolyte_Wizard_Bottoms Earth_Acolyte_Wizard_Boots Magic_Wand_Basic; prayers none; spell EarthStrike; course none; pet none; potion none; pair none; Volcanic clears 0; Air clears 0. All named gear is granted conditionally, not obtained by a claimed route. Bank supplies are limited to the named gear, ammunition, food, spell runes and named consumables; extra shop bank slots are purchased only as needed. Prayer points are granted; unlisted pets, Astrology and course boosts are removed.; strict idle configuration). Verified idle component: 0.8 min/clear on average, 74.55 clears/h, DR 0%, peak 52 HP, minimum Auto Eat floor 52 HP. Estimated 64.72 food-healing HP, 34.95 runes and 0 prayer points/clear. guide 0% DR, guide 45 clears/h.
  - **Planner:** Timed roadmap complete; no settled dungeon-clear credit shown.
  - Conditional component probe forces magic, melvorD:Magic_Wand_Basic, melvorF:Earth_Acolyte_Wizard_Hat, melvorF:Earth_Acolyte_Wizard_Robes, melvorF:Earth_Acolyte_Wizard_Bottoms, melvorF:Earth_Acolyte_Wizard_Boots, Earth Strike and no prayers. Those are component inputs, not the empty active equipment set in the timed overview. The stock and replenishment chain is not established. 
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Fishing: the action's area or its fish, junk and special roll chances are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Standard: Melee** ([state 607](./part-10.md#state-607); fresh; Standard; Auto Eat 1; HP level 25; combat 99, Magic 99, Prayer 99, Slayer 99; owned gear Steel_Helmet_T_G Steel_Platebody_T_G Steel_Platelegs_T_G Steel_Boots_T_G Steel_Shield_T_G Steel_Gloves Steel_Scimitar; prayers Clarity_of_Thought Burst_of_Strength; spell none; course none; pet none; potion none; pair none; Volcanic clears 0; Air clears 0. All named gear is granted conditionally, not obtained by a claimed route. Bank supplies are limited to the named gear, ammunition, food, spell runes and named consumables; extra shop bank slots are purchased only as needed. Prayer points are granted; unlisted pets, Astrology and course boosts are removed.; strict idle configuration). Verified idle component: 0.65 min/clear on average, 92.5 clears/h, DR 5%, peak 49 HP, minimum Auto Eat floor 50 HP. Estimated 12.98 food-healing HP, 0 runes and 17.43 prayer points/clear. guide 5% DR, guide 18 clears/h.
  - **Planner:** Timed roadmap complete; no settled dungeon-clear credit shown.
  - Conditional component probe forces melee, melvorD:Steel_Scimitar, melvorD:Steel_Shield_T_G, melvorD:Steel_Helmet_T_G, melvorD:Steel_Platebody_T_G, melvorD:Steel_Platelegs_T_G, melvorD:Steel_Boots_T_G, melvorD:Steel_Gloves, no spell and Burst of Strength, Clarity of Thought. Those are component inputs, not the empty active equipment set in the timed overview. The stock and replenishment chain is not established. 
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Fishing: the action's area or its fish, junk and special roll chances are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Standard: Ranged** ([state 608](./part-10.md#state-608); fresh; Standard; Auto Eat 1; HP level 26; combat 99, Magic 99, Prayer 99, Slayer 99; owned gear Hard_Leather_Cowl Hard_Leather_Body Hard_Leather_Chaps Hard_Leather_Boots Hard_Leather_Gloves Oak_Longbow Steel_Arrows; prayers none; spell none; course none; pet none; potion none; pair none; Volcanic clears 0; Air clears 0. All named gear is granted conditionally, not obtained by a claimed route. Bank supplies are limited to the named gear, ammunition, food, spell runes and named consumables; extra shop bank slots are purchased only as needed. Prayer points are granted; unlisted pets, Astrology and course boosts are removed.; strict idle configuration). Verified idle component: 0.66 min/clear on average, 90.47 clears/h, DR 0%, peak 52 HP, minimum Auto Eat floor 52 HP. Estimated 26.78 food-healing HP, 0 runes and 0 prayer points/clear. guide 0% DR, guide 21 clears/h.
  - **Planner:** Timed roadmap complete; no settled dungeon-clear credit shown.
  - Conditional component probe forces ranged, melvorF:Oak_Longbow, melvorD:Steel_Arrows, melvorF:Hard_Leather_Cowl, melvorF:Hard_Leather_Body, melvorF:Hard_Leather_Chaps, melvorF:Hard_Leather_Boots, melvorF:Hard_Leather_Gloves, no spell and no prayers. Those are component inputs, not the empty active equipment set in the timed overview. The stock and replenishment chain is not established. 
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Fishing: the action's area or its fish, junk and special roll chances are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="chicken-coop-guide--hardcore-idle"></a>

#### chicken-coop-guide:hardcore-idle

**Hardcore idle • Magic, Melee.** Wind Blast versus Mithril, not the level-10 active route.

**Inputs:** Conditional build: unspecified combat stats are set to 99; listed HP, modes, food, prayers, course, clears and gear are stated per variant. Gear is granted, not earned. Manual first clears do not establish repeat idle.

**Output:** Mode and prerequisites; actual selected kit, per-wave idle threshold and peak, clear time, food healing, prayer and rune usage; timed projection clear credit.. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight, evaluateDetailedDungeonClear; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab

<!-- evidence chicken-coop-guide:hardcore-idle 16dfcd9377f4650d9587f894611ea4c956257845d5f3b387369bccec6b0524f5 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md § Combat Rate & Idle-Safety Formulas; combat-status-effects.md § Stun, Freeze and Sleep

- **Hardcore: Magic** ([state 609](./part-10.md#state-609); fresh; Hardcore; Auto Eat 1; HP level 20; combat 99, Magic 99, Prayer 99, Slayer 99; owned gear Air_Adept_Wizard_Hat Air_Adept_Wizard_Robes Air_Adept_Wizard_Bottoms Air_Adept_Wizard_Boots Magic_Wand_Powerful Silver_Diamond_Ring Mithril_Gloves Mithril_Shield_T_G; prayers Mystic_Will Mystic_Lore; spell WindBlast; course none; pet none; potion none; pair none; Volcanic clears 0; Air clears 0. All named gear is granted conditionally, not obtained by a claimed route. Bank supplies are limited to the named gear, ammunition, food, spell runes and named consumables; extra shop bank slots are purchased only as needed. Prayer points are granted; unlisted pets, Astrology and course boosts are removed.; strict idle configuration). Verified idle component: 0.55 min/clear on average, 109.96 clears/h, DR 20%, peak 39 HP, minimum Auto Eat floor 40 HP. Estimated 19.18 food-healing HP, 39.68 runes and 17.01 prayer points/clear. guide 20% DR, guide 75 clears/h.
  - **Planner:** Timed roadmap complete; no settled dungeon-clear credit shown.
  - Conditional component probe forces magic, melvorD:Magic_Wand_Powerful, melvorD:Mithril_Shield_T_G, melvorF:Air_Adept_Wizard_Hat, melvorF:Air_Adept_Wizard_Robes, melvorF:Air_Adept_Wizard_Bottoms, melvorF:Air_Adept_Wizard_Boots, melvorD:Mithril_Gloves, melvorF:Silver_Diamond_Ring, Wind Blast and Mystic Lore, Mystic Will. Those are component inputs, not the empty active equipment set in the timed overview. The stock and replenishment chain is not established. 
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; The plain Potato reward or ordinary planting modifiers are not established; recheck them before projecting a harvest. Further Farming projection needs an unchanged setup and funded seed replacement; recheck after any gear, pet, pool-spending or plot change.; Woodcutting: the rate used by the action crossing Normal Tree mastery 10 is not verified.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Hardcore: Melee** ([state 610](./part-10.md#state-610); fresh; Hardcore; Auto Eat 1; HP level 22; combat 99, Magic 99, Prayer 99, Slayer 99; owned gear Mithril_Helmet_T_G Mithril_Platebody_T_G Mithril_Platelegs_T_G Mithril_Boots_T_G Mithril_Shield_T_G Mithril_Gloves Mithril_Scimitar Silver_Diamond_Ring; prayers Burst_of_Strength Clarity_of_Thought; spell none; course none; pet none; potion none; pair none; Volcanic clears 0; Air clears 0. All named gear is granted conditionally, not obtained by a claimed route. Bank supplies are limited to the named gear, ammunition, food, spell runes and named consumables; extra shop bank slots are purchased only as needed. Prayer points are granted; unlisted pets, Astrology and course boosts are removed.; strict idle configuration). Verified idle component: 0.59 min/clear on average, 101.06 clears/h, DR 16%, peak 43 HP, minimum Auto Eat floor 44 HP. Estimated 11.88 food-healing HP, 0 runes and 14.69 prayer points/clear. guide 16% DR, guide 29 clears/h.
  - **Planner:** Timed roadmap complete; no settled dungeon-clear credit shown.
  - Conditional component probe forces melee, melvorD:Mithril_Scimitar, melvorD:Mithril_Shield_T_G, melvorD:Mithril_Helmet_T_G, melvorD:Mithril_Platebody_T_G, melvorD:Mithril_Platelegs_T_G, melvorD:Mithril_Boots_T_G, melvorD:Mithril_Gloves, melvorF:Silver_Diamond_Ring, no spell and Burst of Strength, Clarity of Thought. Those are component inputs, not the empty active equipment set in the timed overview. The stock and replenishment chain is not established. 
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; The plain Potato reward or ordinary planting modifiers are not established; recheck them before projecting a harvest. Further Farming projection needs an unchanged setup and funded seed replacement; recheck after any gear, pet, pool-spending or plot change.; Woodcutting: the rate used by the action crossing Normal Tree mastery 10 is not verified.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="chicken-coop-guide--universal-standard-1"></a>

#### chicken-coop-guide:universal-standard-1

**Ancient Relics • broad idle benchmark.** Check the claim that 260 HP with Tier 1 works in every style regardless of mode, without assuming armour.

**Inputs:** Conditional build: unspecified combat stats are set to 99; listed HP, modes, food, prayers, course, clears and gear are stated per variant. Gear is granted, not earned. Manual first clears do not establish repeat idle.

**Output:** Mode and prerequisites; actual selected kit, per-wave idle threshold and peak, clear time, food healing, prayer and rune usage; timed projection clear credit.. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight, evaluateDetailedDungeonClear; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab

<!-- evidence chicken-coop-guide:universal-standard-1 e85cf7895ccbee53c63d91c5d413f517a73f34431d6a2d3b57078c40559e2d0b -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md § Combat Rate & Idle-Safety Formulas; combat-status-effects.md § Stun, Freeze and Sleep

- **Standard: Magic** ([state 611](./part-10.md#state-611); fresh; Standard; Auto Eat 1; HP level 26; combat 99, Magic 99, Prayer 99, Slayer 99; owned gear Magic_Wand_Basic; prayers none; spell EarthStrike; course none; pet none; potion none; pair none; Volcanic clears 0; Air clears 0. All named gear is granted conditionally, not obtained by a claimed route. Bank supplies are limited to the named gear, ammunition, food, spell runes and named consumables; extra shop bank slots are purchased only as needed. Prayer points are granted; unlisted pets, Astrology and course boosts are removed.; strict idle configuration). Verified idle component: 0.9 min/clear on average, 66.52 clears/h, DR 0%, peak 52 HP, minimum Auto Eat floor 52 HP. Estimated 77.42 food-healing HP, 41.68 runes and 0 prayer points/clear. guide 0% DR.
  - **Planner:** Timed roadmap complete; no settled dungeon-clear credit shown.
  - Conditional component probe forces magic, melvorD:Magic_Wand_Basic, Earth Strike and no prayers. Those are component inputs, not the empty active equipment set in the timed overview. The stock and replenishment chain is not established. 
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Fishing: the action's area or its fish, junk and special roll chances are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Standard: Melee** ([state 612](./part-10.md#state-612); fresh; Standard; Auto Eat 1; HP level 26; combat 99, Magic 99, Prayer 99, Slayer 99; owned gear Steel_Scimitar; prayers none; spell none; course none; pet none; potion none; pair none; Volcanic clears 0; Air clears 0. All named gear is granted conditionally, not obtained by a claimed route. Bank supplies are limited to the named gear, ammunition, food, spell runes and named consumables; extra shop bank slots are purchased only as needed. Prayer points are granted; unlisted pets, Astrology and course boosts are removed.; strict idle configuration). Verified idle component: 0.76 min/clear on average, 79.03 clears/h, DR 0%, peak 52 HP, minimum Auto Eat floor 52 HP. Estimated 60.06 food-healing HP, 0 runes and 0 prayer points/clear. guide 0% DR.
  - **Planner:** Timed roadmap complete; no settled dungeon-clear credit shown.
  - Conditional component probe forces melee, melvorD:Steel_Scimitar, no spell and no prayers. Those are component inputs, not the empty active equipment set in the timed overview. The stock and replenishment chain is not established. 
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Fishing: the action's area or its fish, junk and special roll chances are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Standard: Ranged** ([state 613](./part-10.md#state-613); fresh; Standard; Auto Eat 1; HP level 26; combat 99, Magic 99, Prayer 99, Slayer 99; owned gear Oak_Longbow Steel_Arrows; prayers none; spell none; course none; pet none; potion none; pair none; Volcanic clears 0; Air clears 0. All named gear is granted conditionally, not obtained by a claimed route. Bank supplies are limited to the named gear, ammunition, food, spell runes and named consumables; extra shop bank slots are purchased only as needed. Prayer points are granted; unlisted pets, Astrology and course boosts are removed.; strict idle configuration). Verified idle component: 0.67 min/clear on average, 88.89 clears/h, DR 0%, peak 52 HP, minimum Auto Eat floor 52 HP. Estimated 48.62 food-healing HP, 0 runes and 0 prayer points/clear. guide 0% DR.
  - **Planner:** Timed roadmap complete; no settled dungeon-clear credit shown.
  - Conditional component probe forces ranged, melvorF:Oak_Longbow, melvorD:Steel_Arrows, no spell and no prayers. Those are component inputs, not the empty active equipment set in the timed overview. The stock and replenishment chain is not established. 
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Fishing: the action's area or its fish, junk and special roll chances are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="chicken-coop-guide--universal-hardcore-1"></a>

#### chicken-coop-guide:universal-hardcore-1

**Ancient Relics • broad idle benchmark.** Check the claim that 260 HP with Tier 1 works in every style regardless of mode, without assuming armour.

**Inputs:** Conditional build: unspecified combat stats are set to 99; listed HP, modes, food, prayers, course, clears and gear are stated per variant. Gear is granted, not earned. Manual first clears do not establish repeat idle.

**Output:** Mode and prerequisites; actual selected kit, per-wave idle threshold and peak, clear time, food healing, prayer and rune usage; timed projection clear credit.. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight, evaluateDetailedDungeonClear; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab

<!-- evidence chicken-coop-guide:universal-hardcore-1 767242348da5540531d97066be550eabe8b156b5da9973bdf458e1a0e945d9bd -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md § Combat Rate & Idle-Safety Formulas; combat-status-effects.md § Stun, Freeze and Sleep

- **Hardcore: Magic** ([state 614](./part-10.md#state-614); fresh; Hardcore; Auto Eat 1; HP level 26; combat 99, Magic 99, Prayer 99, Slayer 99; owned gear Magic_Wand_Basic; prayers none; spell EarthStrike; course none; pet none; potion none; pair none; Volcanic clears 0; Air clears 0. All named gear is granted conditionally, not obtained by a claimed route. Bank supplies are limited to the named gear, ammunition, food, spell runes and named consumables; extra shop bank slots are purchased only as needed. Prayer points are granted; unlisted pets, Astrology and course boosts are removed.; strict idle configuration). Verified idle component: 0.9 min/clear on average, 66.52 clears/h, DR 0%, peak 52 HP, minimum Auto Eat floor 52 HP. Estimated 89.28 food-healing HP, 41.68 runes and 0 prayer points/clear. guide 0% DR.
  - **Planner:** Timed roadmap complete; no settled dungeon-clear credit shown.
  - Conditional component probe forces magic, melvorD:Magic_Wand_Basic, Earth Strike and no prayers. Those are component inputs, not the empty active equipment set in the timed overview. The stock and replenishment chain is not established. 
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; The plain Potato reward or ordinary planting modifiers are not established; recheck them before projecting a harvest. Further Farming projection needs an unchanged setup and funded seed replacement; recheck after any gear, pet, pool-spending or plot change.; Woodcutting: the rate used by the action crossing Normal Tree mastery 10 is not verified.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Hardcore: Melee** ([state 615](./part-10.md#state-615); fresh; Hardcore; Auto Eat 1; HP level 26; combat 99, Magic 99, Prayer 99, Slayer 99; owned gear Steel_Scimitar; prayers none; spell none; course none; pet none; potion none; pair none; Volcanic clears 0; Air clears 0. All named gear is granted conditionally, not obtained by a claimed route. Bank supplies are limited to the named gear, ammunition, food, spell runes and named consumables; extra shop bank slots are purchased only as needed. Prayer points are granted; unlisted pets, Astrology and course boosts are removed.; strict idle configuration). Verified idle component: 0.76 min/clear on average, 79.03 clears/h, DR 0%, peak 52 HP, minimum Auto Eat floor 52 HP. Estimated 69.43 food-healing HP, 0 runes and 0 prayer points/clear. guide 0% DR.
  - **Planner:** Timed roadmap complete; no settled dungeon-clear credit shown.
  - Conditional component probe forces melee, melvorD:Steel_Scimitar, no spell and no prayers. Those are component inputs, not the empty active equipment set in the timed overview. The stock and replenishment chain is not established. 
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; The plain Potato reward or ordinary planting modifiers are not established; recheck them before projecting a harvest. Further Farming projection needs an unchanged setup and funded seed replacement; recheck after any gear, pet, pool-spending or plot change.; Woodcutting: the rate used by the action crossing Normal Tree mastery 10 is not verified.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Hardcore: Ranged** ([state 616](./part-10.md#state-616); fresh; Hardcore; Auto Eat 1; HP level 26; combat 99, Magic 99, Prayer 99, Slayer 99; owned gear Oak_Longbow Steel_Arrows; prayers none; spell none; course none; pet none; potion none; pair none; Volcanic clears 0; Air clears 0. All named gear is granted conditionally, not obtained by a claimed route. Bank supplies are limited to the named gear, ammunition, food, spell runes and named consumables; extra shop bank slots are purchased only as needed. Prayer points are granted; unlisted pets, Astrology and course boosts are removed.; strict idle configuration). Verified idle component: 0.72 min/clear on average, 82.76 clears/h, DR 0%, peak 52 HP, minimum Auto Eat floor 52 HP. Estimated 63.96 food-healing HP, 0 runes and 0 prayer points/clear. guide 0% DR.
  - **Planner:** Timed roadmap complete; no settled dungeon-clear credit shown.
  - Conditional component probe forces ranged, melvorF:Oak_Longbow, melvorD:Steel_Arrows, no spell and no prayers. Those are component inputs, not the empty active equipment set in the timed overview. The stock and replenishment chain is not established. 
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; The plain Potato reward or ordinary planting modifiers are not established; recheck them before projecting a harvest. Further Farming projection needs an unchanged setup and funded seed replacement; recheck after any gear, pet, pool-spending or plot change.; Woodcutting: the rate used by the action crossing Normal Tree mastery 10 is not verified.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="chicken-coop-guide--first-clear"></a>

#### chicken-coop-guide:first-clear

**Ancient Relics • manual first-clear branches.** Relics cap-10 Earth Strike and Steel/Mirror Shield manual alternatives; skip Runecrafting-11 robes; task provides body and Slayer Coins.

**Inputs:** The snapshot is fixed and the source advice is a hypothesis, not verified mechanics.

**Output:** Current-save eligibility, comparable time, safety and upkeep where representable.. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight, evaluateDetailedDungeonClear; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab

<!-- evidence chicken-coop-guide:first-clear e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855 -->

**Evidence:** combat-and-drops-mechanics.md § Combat Rate & Idle-Safety Formulas; combat-status-effects.md § Stun, Freeze and Sleep

**Not modeled:** The source describes Ancient Relics combat caps, its special unlock order and manual eating. The Base Game save model cannot represent that mode or replay interruptible eating. Translate only complete builds to a separately declared Standard/Hardcore conditional setup; do not label it a faithful Relics run.

- **Excluded: Ancient Relics progression rules; Adventure.** Relic bonuses, cap increases, dungeon order imposed by caps and Adventure unlock prices do not apply to Standard/Hardcore. Reusable manual sets and explicitly shared idle sets are separate probes.

### [Undead Graveyard/Guide · revision 87132](https://wiki.melvoridle.com/index.php?title=Undead_Graveyard/Guide&oldid=87132)

[undead-graveyard-guide](../strategies/undead-graveyard-guide.md). Version not stated

<a id="undead-graveyard-guide--standard-idle"></a>

#### undead-graveyard-guide:standard-idle

**Standard idle • Magic, Melee, Ranged.** Page-specific Tier II, not the series default I. Fire Bolt before Mithril or Willow.

**Inputs:** Conditional build: unspecified combat stats are set to 99; listed HP, modes, food, prayers, course, clears and gear are stated per variant. Gear is granted, not earned. Manual first clears do not establish repeat idle.

**Output:** Mode and prerequisites; actual selected kit, per-wave idle threshold and peak, clear time, food healing, prayer and rune usage; timed projection clear credit.. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight, evaluateDetailedDungeonClear; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab

<!-- evidence undead-graveyard-guide:standard-idle 5f8018eb9dfa8c518ef162236f5ca069baa5c018c6a043f510f7e7d00e4758a7 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md § Combat Rate & Idle-Safety Formulas; combat-status-effects.md § Stun, Freeze and Sleep

- **Standard: Magic** ([state 617](./part-10.md#state-617); fresh; Standard; Auto Eat 2; HP level 34; combat 99, Magic 99, Prayer 99, Slayer 99; owned gear Fire_Acolyte_Wizard_Hat Fire_Acolyte_Wizard_Robes Fire_Acolyte_Wizard_Bottoms Fire_Acolyte_Wizard_Boots Magic_Wand_Basic Mithril_Shield_T_G; prayers Mystic_Will; spell FireBolt; course none; pet none; potion none; pair none; Volcanic clears 0; Air clears 0. All named gear is granted conditionally, not obtained by a claimed route. Bank supplies are limited to the named gear, ammunition, food, spell runes and named consumables; extra shop bank slots are purchased only as needed. Prayer points are granted; unlisted pets, Astrology and course boosts are removed.; strict idle configuration). Verified idle component: 1.44 min/clear on average, 41.7 clears/h, DR 3%, peak 102 HP, minimum Auto Eat floor 102 HP. Estimated 203.05 food-healing HP, 191.78 runes and 23.97 prayer points/clear. guide 3% DR, guide 28 clears/h.
  - **Planner:** Timed roadmap complete; no settled dungeon-clear credit shown.
  - Conditional component probe forces magic, melvorD:Magic_Wand_Basic, melvorD:Mithril_Shield_T_G, melvorF:Fire_Acolyte_Wizard_Hat, melvorF:Fire_Acolyte_Wizard_Robes, melvorF:Fire_Acolyte_Wizard_Bottoms, melvorF:Fire_Acolyte_Wizard_Boots, Fire Bolt and Mystic Will. Those are component inputs, not the empty active equipment set in the timed overview. The stock and replenishment chain is not established. 
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Fishing: the action's area or its fish, junk and special roll chances are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Standard: Melee** ([state 618](./part-10.md#state-618); fresh; Standard; Auto Eat 2; HP level 30; combat 99, Magic 99, Prayer 99, Slayer 99; owned gear Mithril_Helmet_T_G Mithril_Platebody_T_G Mithril_Platelegs_T_G Mithril_Boots_T_G Mithril_Shield_T_G Hard_Leather_Gloves Mithril_Scimitar; prayers Improved_Reflexes Superhuman_Strength; spell none; course none; pet none; potion none; pair none; Volcanic clears 0; Air clears 0. All named gear is granted conditionally, not obtained by a claimed route. Bank supplies are limited to the named gear, ammunition, food, spell runes and named consumables; extra shop bank slots are purchased only as needed. Prayer points are granted; unlisted pets, Astrology and course boosts are removed.; strict idle configuration). Verified idle component: 1.54 min/clear on average, 39.05 clears/h, DR 15%, peak 90 HP, minimum Auto Eat floor 90 HP. Estimated 75.41 food-healing HP, 0 runes and 113.64 prayer points/clear. guide 15% DR, guide 12.5 clears/h.
  - **Planner:** Timed roadmap complete; no settled dungeon-clear credit shown.
  - Conditional component probe forces melee, melvorD:Mithril_Scimitar, melvorD:Mithril_Shield_T_G, melvorD:Mithril_Helmet_T_G, melvorD:Mithril_Platebody_T_G, melvorD:Mithril_Platelegs_T_G, melvorD:Mithril_Boots_T_G, melvorF:Hard_Leather_Gloves, no spell and Superhuman Strength, Improved Reflexes. Those are component inputs, not the empty active equipment set in the timed overview. The stock and replenishment chain is not established. 
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Fishing: the action's area or its fish, junk and special roll chances are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Standard: Ranged** ([state 619](./part-10.md#state-619); fresh; Standard; Auto Eat 2; HP level 31; combat 99, Magic 99, Prayer 99, Slayer 99; owned gear Mithril_Helmet_T_G Mithril_Platebody_T_G Mithril_Platelegs_T_G Mithril_Boots_T_G Hard_Leather_Gloves Willow_Shortbow Mithril_Arrows; prayers Sharp_Eye; spell none; course none; pet none; potion none; pair none; Volcanic clears 0; Air clears 0. All named gear is granted conditionally, not obtained by a claimed route. Bank supplies are limited to the named gear, ammunition, food, spell runes and named consumables; extra shop bank slots are purchased only as needed. Prayer points are granted; unlisted pets, Astrology and course boosts are removed.; strict idle configuration). Verified idle component: 1.81 min/clear on average, 33.17 clears/h, DR 12%, peak 93 HP, minimum Auto Eat floor 93 HP. Estimated 116.35 food-healing HP, 0 runes and 38.43 prayer points/clear. guide 12% DR, guide 9 clears/h.
  - **Planner:** Timed roadmap complete; no settled dungeon-clear credit shown.
  - Conditional component probe forces ranged, melvorF:Willow_Shortbow, melvorD:Mithril_Arrows, melvorD:Mithril_Helmet_T_G, melvorD:Mithril_Platebody_T_G, melvorD:Mithril_Platelegs_T_G, melvorD:Mithril_Boots_T_G, melvorF:Hard_Leather_Gloves, no spell and Sharp Eye. Those are component inputs, not the empty active equipment set in the timed overview. The stock and replenishment chain is not established. 
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Fishing: the action's area or its fish, junk and special roll chances are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="undead-graveyard-guide--hardcore-idle"></a>

#### undead-graveyard-guide:hardcore-idle

**Hardcore idle • Magic, Melee.** Dedicated Tier I options; higher HP than Standard Tier II.

**Inputs:** Conditional build: unspecified combat stats are set to 99; listed HP, modes, food, prayers, course, clears and gear are stated per variant. Gear is granted, not earned. Manual first clears do not establish repeat idle.

**Output:** Mode and prerequisites; actual selected kit, per-wave idle threshold and peak, clear time, food healing, prayer and rune usage; timed projection clear credit.. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight, evaluateDetailedDungeonClear; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab

<!-- evidence undead-graveyard-guide:hardcore-idle 3e3eb8cfdfcec66837cf2b2c5d3c6e5b14012d702e5f5963b28c27fa74d55dcb -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md § Combat Rate & Idle-Safety Formulas; combat-status-effects.md § Stun, Freeze and Sleep

- **Hardcore: Magic** ([state 620](./part-10.md#state-620); fresh; Hardcore; Auto Eat 1; HP level 39; combat 99, Magic 99, Prayer 99, Slayer 99; owned gear Air_Adept_Wizard_Hat Air_Adept_Wizard_Robes Air_Adept_Wizard_Bottoms Air_Adept_Wizard_Boots Magic_Wand_Powerful Silver_Diamond_Ring Adamant_Shield_T_G; prayers Mystic_Will Mystic_Lore; spell WindBlast; course none; pet none; potion none; pair none; Volcanic clears 0; Air clears 0. All named gear is granted conditionally, not obtained by a claimed route. Bank supplies are limited to the named gear, ammunition, food, spell runes and named consumables; extra shop bank slots are purchased only as needed. Prayer points are granted; unlisted pets, Astrology and course boosts are removed.; strict idle configuration). Verified idle component: 1.29 min/clear on average, 46.55 clears/h, DR 21%, peak 78 HP, minimum Auto Eat floor 78 HP. Estimated 179.78 food-healing HP, 143.61 runes and 61.55 prayer points/clear. guide 21% DR, guide 34 clears/h.
  - **Planner:** Timed roadmap complete; no settled dungeon-clear credit shown.
  - Conditional component probe forces magic, melvorD:Magic_Wand_Powerful, melvorD:Adamant_Shield_T_G, melvorF:Air_Adept_Wizard_Hat, melvorF:Air_Adept_Wizard_Robes, melvorF:Air_Adept_Wizard_Bottoms, melvorF:Air_Adept_Wizard_Boots, melvorF:Silver_Diamond_Ring, Wind Blast and Mystic Lore, Mystic Will. Those are component inputs, not the empty active equipment set in the timed overview. The stock and replenishment chain is not established. 
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; The plain Potato reward or ordinary planting modifiers are not established; recheck them before projecting a harvest. Further Farming projection needs an unchanged setup and funded seed replacement; recheck after any gear, pet, pool-spending or plot change.; Woodcutting: the rate used by the action crossing Normal Tree mastery 10 is not verified.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Hardcore: Melee** ([state 621](./part-10.md#state-621); fresh; Hardcore; Auto Eat 1; HP level 42; combat 99, Magic 99, Prayer 99, Slayer 99; owned gear Adamant_Helmet_T_G Adamant_Platebody_T_G Adamant_Platelegs_T_G Adamant_Boots_T_G Adamant_Shield_T_G Adamant_Scimitar Silver_Diamond_Ring Adamant_Gloves; prayers Improved_Reflexes Superhuman_Strength; spell none; course none; pet none; potion none; pair none; Volcanic clears 0; Air clears 0. All named gear is granted conditionally, not obtained by a claimed route. Bank supplies are limited to the named gear, ammunition, food, spell runes and named consumables; extra shop bank slots are purchased only as needed. Prayer points are granted; unlisted pets, Astrology and course boosts are removed.; strict idle configuration). Verified idle component: 1.34 min/clear on average, 44.68 clears/h, DR 21%, peak 83 HP, minimum Auto Eat floor 84 HP. Estimated 81.43 food-healing HP, 0 runes and 94.3 prayer points/clear. guide 21% DR, guide 15 clears/h.
  - **Planner:** Timed roadmap complete; no settled dungeon-clear credit shown.
  - Conditional component probe forces melee, melvorD:Adamant_Scimitar, melvorD:Adamant_Shield_T_G, melvorD:Adamant_Helmet_T_G, melvorD:Adamant_Platebody_T_G, melvorD:Adamant_Platelegs_T_G, melvorD:Adamant_Boots_T_G, melvorD:Adamant_Gloves, melvorF:Silver_Diamond_Ring, no spell and Superhuman Strength, Improved Reflexes. Those are component inputs, not the empty active equipment set in the timed overview. The stock and replenishment chain is not established. 
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; The plain Potato reward or ordinary planting modifiers are not established; recheck them before projecting a harvest. Further Farming projection needs an unchanged setup and funded seed replacement; recheck after any gear, pet, pool-spending or plot change.; Woodcutting: the rate used by the action crossing Normal Tree mastery 10 is not verified.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="undead-graveyard-guide--tier-one"></a>

#### undead-graveyard-guide:tier-one

**Standard • Tier I fallback.** Tier I players are directed to the separate idle kits; compare those with the same Standard gear at I.

**Inputs:** Conditional build: unspecified combat stats are set to 99; listed HP, modes, food, prayers, course, clears and gear are stated per variant. Gear is granted, not earned. Manual first clears do not establish repeat idle.

**Output:** Mode and prerequisites; actual selected kit, per-wave idle threshold and peak, clear time, food healing, prayer and rune usage; timed projection clear credit.. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight, evaluateDetailedDungeonClear; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab

<!-- evidence undead-graveyard-guide:tier-one f2b1fb17c0cdf15c1ad72778763d10399208076ee280ac3911d67ba0711239ca -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md § Combat Rate & Idle-Safety Formulas; combat-status-effects.md § Stun, Freeze and Sleep

- **Standard: Magic** ([state 622](./part-10.md#state-622); fresh; Standard; Auto Eat 1; HP level 39; combat 99, Magic 99, Prayer 99, Slayer 99; owned gear Air_Adept_Wizard_Hat Air_Adept_Wizard_Robes Air_Adept_Wizard_Bottoms Air_Adept_Wizard_Boots Magic_Wand_Powerful Silver_Diamond_Ring Adamant_Shield_T_G; prayers Mystic_Will Mystic_Lore; spell WindBlast; course none; pet none; potion none; pair none; Volcanic clears 0; Air clears 0. All named gear is granted conditionally, not obtained by a claimed route. Bank supplies are limited to the named gear, ammunition, food, spell runes and named consumables; extra shop bank slots are purchased only as needed. Prayer points are granted; unlisted pets, Astrology and course boosts are removed.; strict idle configuration). Verified idle component: 1.29 min/clear on average, 46.55 clears/h, DR 21%, peak 78 HP, minimum Auto Eat floor 78 HP. Estimated 142.71 food-healing HP, 143.61 runes and 61.55 prayer points/clear. guide 21% DR, guide 34 clears/h.
  - **Planner:** Timed roadmap complete; no settled dungeon-clear credit shown.
  - Conditional component probe forces magic, melvorD:Magic_Wand_Powerful, melvorD:Adamant_Shield_T_G, melvorF:Air_Adept_Wizard_Hat, melvorF:Air_Adept_Wizard_Robes, melvorF:Air_Adept_Wizard_Bottoms, melvorF:Air_Adept_Wizard_Boots, melvorF:Silver_Diamond_Ring, Wind Blast and Mystic Lore, Mystic Will. Those are component inputs, not the empty active equipment set in the timed overview. The stock and replenishment chain is not established. 
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Fishing: the action's area or its fish, junk and special roll chances are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Standard: Melee** ([state 623](./part-10.md#state-623); fresh; Standard; Auto Eat 1; HP level 42; combat 99, Magic 99, Prayer 99, Slayer 99; owned gear Adamant_Helmet_T_G Adamant_Platebody_T_G Adamant_Platelegs_T_G Adamant_Boots_T_G Adamant_Shield_T_G Adamant_Scimitar Silver_Diamond_Ring Adamant_Gloves; prayers Improved_Reflexes Superhuman_Strength; spell none; course none; pet none; potion none; pair none; Volcanic clears 0; Air clears 0. All named gear is granted conditionally, not obtained by a claimed route. Bank supplies are limited to the named gear, ammunition, food, spell runes and named consumables; extra shop bank slots are purchased only as needed. Prayer points are granted; unlisted pets, Astrology and course boosts are removed.; strict idle configuration). Verified idle component: 1.34 min/clear on average, 44.68 clears/h, DR 21%, peak 83 HP, minimum Auto Eat floor 84 HP. Estimated 46.55 food-healing HP, 0 runes and 94.3 prayer points/clear. guide 21% DR, guide 15 clears/h.
  - **Planner:** Timed roadmap complete; no settled dungeon-clear credit shown.
  - Conditional component probe forces melee, melvorD:Adamant_Scimitar, melvorD:Adamant_Shield_T_G, melvorD:Adamant_Helmet_T_G, melvorD:Adamant_Platebody_T_G, melvorD:Adamant_Platelegs_T_G, melvorD:Adamant_Boots_T_G, melvorD:Adamant_Gloves, melvorF:Silver_Diamond_Ring, no spell and Superhuman Strength, Improved Reflexes. Those are component inputs, not the empty active equipment set in the timed overview. The stock and replenishment chain is not established. 
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Fishing: the action's area or its fish, junk and special roll chances are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Standard: Tier II kit at I: Magic** ([state 624](./part-10.md#state-624); fresh; Standard; Auto Eat 1; HP level 34; combat 99, Magic 99, Prayer 99, Slayer 99; owned gear Fire_Acolyte_Wizard_Hat Fire_Acolyte_Wizard_Robes Fire_Acolyte_Wizard_Bottoms Fire_Acolyte_Wizard_Boots Magic_Wand_Basic Mithril_Shield_T_G; prayers Mystic_Will; spell FireBolt; course none; pet none; potion none; pair none; Volcanic clears 0; Air clears 0. All named gear is granted conditionally, not obtained by a claimed route. Bank supplies are limited to the named gear, ammunition, food, spell runes and named consumables; extra shop bank slots are purchased only as needed. Prayer points are granted; unlisted pets, Astrology and course boosts are removed.; strict idle configuration). Clear eligibility unsafe: Worst modeled incoming damage exceeds the Auto Eat threshold.. No repeat-clear rate established.
  - **Planner:** Timed roadmap complete; no settled dungeon-clear credit shown.
  - **safety:** unsafe: Worst modeled incoming damage exceeds the Auto Eat threshold.. A manual first clear cannot establish an idle farm.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Fishing: the action's area or its fish, junk and special roll chances are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Standard: Tier II kit at I: Melee** ([state 625](./part-10.md#state-625); fresh; Standard; Auto Eat 1; HP level 30; combat 99, Magic 99, Prayer 99, Slayer 99; owned gear Mithril_Helmet_T_G Mithril_Platebody_T_G Mithril_Platelegs_T_G Mithril_Boots_T_G Mithril_Shield_T_G Hard_Leather_Gloves Mithril_Scimitar; prayers Improved_Reflexes Superhuman_Strength; spell none; course none; pet none; potion none; pair none; Volcanic clears 0; Air clears 0. All named gear is granted conditionally, not obtained by a claimed route. Bank supplies are limited to the named gear, ammunition, food, spell runes and named consumables; extra shop bank slots are purchased only as needed. Prayer points are granted; unlisted pets, Astrology and course boosts are removed.; strict idle configuration). Clear eligibility unsafe: Worst modeled incoming damage exceeds the Auto Eat threshold.. No repeat-clear rate established.
  - **Planner:** Timed roadmap complete; no settled dungeon-clear credit shown.
  - **safety:** unsafe: Worst modeled incoming damage exceeds the Auto Eat threshold.. A manual first clear cannot establish an idle farm.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Fishing: the action's area or its fish, junk and special roll chances are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Standard: Tier II kit at I: Ranged** ([state 626](./part-10.md#state-626); fresh; Standard; Auto Eat 1; HP level 31; combat 99, Magic 99, Prayer 99, Slayer 99; owned gear Mithril_Helmet_T_G Mithril_Platebody_T_G Mithril_Platelegs_T_G Mithril_Boots_T_G Hard_Leather_Gloves Willow_Shortbow Mithril_Arrows; prayers Sharp_Eye; spell none; course none; pet none; potion none; pair none; Volcanic clears 0; Air clears 0. All named gear is granted conditionally, not obtained by a claimed route. Bank supplies are limited to the named gear, ammunition, food, spell runes and named consumables; extra shop bank slots are purchased only as needed. Prayer points are granted; unlisted pets, Astrology and course boosts are removed.; strict idle configuration). Clear eligibility unsafe: Worst modeled incoming damage exceeds the Auto Eat threshold.. No repeat-clear rate established.
  - **Planner:** Timed roadmap complete; no settled dungeon-clear credit shown.
  - **safety:** unsafe: Worst modeled incoming damage exceeds the Auto Eat threshold.. A manual first clear cannot establish an idle farm.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Fishing: the action's area or its fish, junk and special roll chances are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="undead-graveyard-guide--universal-standard-1"></a>

#### undead-graveyard-guide:universal-standard-1

**Ancient Relics • broad idle benchmark.** Check the claim that 530 HP with Tier 1 works in every style regardless of mode, without assuming armour.

**Inputs:** Conditional build: unspecified combat stats are set to 99; listed HP, modes, food, prayers, course, clears and gear are stated per variant. Gear is granted, not earned. Manual first clears do not establish repeat idle.

**Output:** Mode and prerequisites; actual selected kit, per-wave idle threshold and peak, clear time, food healing, prayer and rune usage; timed projection clear credit.. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight, evaluateDetailedDungeonClear; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab

<!-- evidence undead-graveyard-guide:universal-standard-1 7d8db06e611fbf60da85dfd72807e06691ce6b1bb175de26b6e976756feb4bee -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md § Combat Rate & Idle-Safety Formulas; combat-status-effects.md § Stun, Freeze and Sleep

- **Standard: Magic** ([state 627](./part-10.md#state-627); fresh; Standard; Auto Eat 1; HP level 53; combat 99, Magic 99, Prayer 99, Slayer 99; owned gear Magic_Wand_Basic; prayers none; spell EarthStrike; course none; pet none; potion none; pair none; Volcanic clears 0; Air clears 0. All named gear is granted conditionally, not obtained by a claimed route. Bank supplies are limited to the named gear, ammunition, food, spell runes and named consumables; extra shop bank slots are purchased only as needed. Prayer points are granted; unlisted pets, Astrology and course boosts are removed.; strict idle configuration). Verified idle component: 2.59 min/clear on average, 23.15 clears/h, DR 0%, peak 106 HP, minimum Auto Eat floor 106 HP. Estimated 795.02 food-healing HP, 151.76 runes and 0 prayer points/clear. guide 0% DR.
  - **Planner:** Timed roadmap complete; no settled dungeon-clear credit shown.
  - Conditional component probe forces magic, melvorD:Magic_Wand_Basic, Earth Strike and no prayers. Those are component inputs, not the empty active equipment set in the timed overview. The stock and replenishment chain is not established. 
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Fishing: the action's area or its fish, junk and special roll chances are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Standard: Melee** ([state 628](./part-10.md#state-628); fresh; Standard; Auto Eat 1; HP level 53; combat 99, Magic 99, Prayer 99, Slayer 99; owned gear Steel_Scimitar; prayers none; spell none; course none; pet none; potion none; pair none; Volcanic clears 0; Air clears 0. All named gear is granted conditionally, not obtained by a claimed route. Bank supplies are limited to the named gear, ammunition, food, spell runes and named consumables; extra shop bank slots are purchased only as needed. Prayer points are granted; unlisted pets, Astrology and course boosts are removed.; strict idle configuration). Verified idle component: 2.24 min/clear on average, 26.78 clears/h, DR 0%, peak 106 HP, minimum Auto Eat floor 106 HP. Estimated 734.87 food-healing HP, 0 runes and 0 prayer points/clear. guide 0% DR.
  - **Planner:** Timed roadmap complete; no settled dungeon-clear credit shown.
  - Conditional component probe forces melee, melvorD:Steel_Scimitar, no spell and no prayers. Those are component inputs, not the empty active equipment set in the timed overview. The stock and replenishment chain is not established. 
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Fishing: the action's area or its fish, junk and special roll chances are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Standard: Ranged** ([state 629](./part-10.md#state-629); fresh; Standard; Auto Eat 1; HP level 53; combat 99, Magic 99, Prayer 99, Slayer 99; owned gear Oak_Longbow Steel_Arrows; prayers none; spell none; course none; pet none; potion none; pair none; Volcanic clears 0; Air clears 0. All named gear is granted conditionally, not obtained by a claimed route. Bank supplies are limited to the named gear, ammunition, food, spell runes and named consumables; extra shop bank slots are purchased only as needed. Prayer points are granted; unlisted pets, Astrology and course boosts are removed.; strict idle configuration). Verified idle component: 1.83 min/clear on average, 32.72 clears/h, DR 0%, peak 106 HP, minimum Auto Eat floor 106 HP. Estimated 539.62 food-healing HP, 0 runes and 0 prayer points/clear. guide 0% DR.
  - **Planner:** Timed roadmap complete; no settled dungeon-clear credit shown.
  - Conditional component probe forces ranged, melvorF:Oak_Longbow, melvorD:Steel_Arrows, no spell and no prayers. Those are component inputs, not the empty active equipment set in the timed overview. The stock and replenishment chain is not established. 
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Fishing: the action's area or its fish, junk and special roll chances are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="undead-graveyard-guide--universal-standard-2"></a>

#### undead-graveyard-guide:universal-standard-2

**Ancient Relics • broad idle benchmark.** Check the claim that 360 HP with Tier 2 works in every style regardless of mode, without assuming armour.

**Inputs:** Conditional build: unspecified combat stats are set to 99; listed HP, modes, food, prayers, course, clears and gear are stated per variant. Gear is granted, not earned. Manual first clears do not establish repeat idle.

**Output:** Mode and prerequisites; actual selected kit, per-wave idle threshold and peak, clear time, food healing, prayer and rune usage; timed projection clear credit.. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight, evaluateDetailedDungeonClear; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab

<!-- evidence undead-graveyard-guide:universal-standard-2 88468cbe5e8d9d01f6f841e404d5ea06830426b6e4cb6db84dc9464e02dd7ddf -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md § Combat Rate & Idle-Safety Formulas; combat-status-effects.md § Stun, Freeze and Sleep

- **Standard: Magic** ([state 630](./part-10.md#state-630); fresh; Standard; Auto Eat 2; HP level 36; combat 99, Magic 99, Prayer 99, Slayer 99; owned gear Magic_Wand_Basic; prayers none; spell EarthStrike; course none; pet none; potion none; pair none; Volcanic clears 0; Air clears 0. All named gear is granted conditionally, not obtained by a claimed route. Bank supplies are limited to the named gear, ammunition, food, spell runes and named consumables; extra shop bank slots are purchased only as needed. Prayer points are granted; unlisted pets, Astrology and course boosts are removed.; strict idle configuration). Verified idle component: 2.59 min/clear on average, 23.15 clears/h, DR 0%, peak 106 HP, minimum Auto Eat floor 108 HP. Estimated 635.15 food-healing HP, 151.76 runes and 0 prayer points/clear. guide 0% DR.
  - **Planner:** Timed roadmap complete; no settled dungeon-clear credit shown.
  - Conditional component probe forces magic, melvorD:Magic_Wand_Basic, Earth Strike and no prayers. Those are component inputs, not the empty active equipment set in the timed overview. The stock and replenishment chain is not established. 
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Fishing: the action's area or its fish, junk and special roll chances are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Standard: Melee** ([state 631](./part-10.md#state-631); fresh; Standard; Auto Eat 2; HP level 36; combat 99, Magic 99, Prayer 99, Slayer 99; owned gear Steel_Scimitar; prayers none; spell none; course none; pet none; potion none; pair none; Volcanic clears 0; Air clears 0. All named gear is granted conditionally, not obtained by a claimed route. Bank supplies are limited to the named gear, ammunition, food, spell runes and named consumables; extra shop bank slots are purchased only as needed. Prayer points are granted; unlisted pets, Astrology and course boosts are removed.; strict idle configuration). Verified idle component: 2.24 min/clear on average, 26.78 clears/h, DR 0%, peak 106 HP, minimum Auto Eat floor 108 HP. Estimated 584.76 food-healing HP, 0 runes and 0 prayer points/clear. guide 0% DR.
  - **Planner:** Timed roadmap complete; no settled dungeon-clear credit shown.
  - Conditional component probe forces melee, melvorD:Steel_Scimitar, no spell and no prayers. Those are component inputs, not the empty active equipment set in the timed overview. The stock and replenishment chain is not established. 
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Fishing: the action's area or its fish, junk and special roll chances are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Standard: Ranged** ([state 632](./part-10.md#state-632); fresh; Standard; Auto Eat 2; HP level 36; combat 99, Magic 99, Prayer 99, Slayer 99; owned gear Oak_Longbow Steel_Arrows; prayers none; spell none; course none; pet none; potion none; pair none; Volcanic clears 0; Air clears 0. All named gear is granted conditionally, not obtained by a claimed route. Bank supplies are limited to the named gear, ammunition, food, spell runes and named consumables; extra shop bank slots are purchased only as needed. Prayer points are granted; unlisted pets, Astrology and course boosts are removed.; strict idle configuration). Verified idle component: 1.83 min/clear on average, 32.72 clears/h, DR 0%, peak 106 HP, minimum Auto Eat floor 108 HP. Estimated 432.22 food-healing HP, 0 runes and 0 prayer points/clear. guide 0% DR.
  - **Planner:** Timed roadmap complete; no settled dungeon-clear credit shown.
  - Conditional component probe forces ranged, melvorF:Oak_Longbow, melvorD:Steel_Arrows, no spell and no prayers. Those are component inputs, not the empty active equipment set in the timed overview. The stock and replenishment chain is not established. 
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Fishing: the action's area or its fish, junk and special roll chances are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="undead-graveyard-guide--universal-hardcore-1"></a>

#### undead-graveyard-guide:universal-hardcore-1

**Ancient Relics • broad idle benchmark.** Check the claim that 530 HP with Tier 1 works in every style regardless of mode, without assuming armour.

**Inputs:** Conditional build: unspecified combat stats are set to 99; listed HP, modes, food, prayers, course, clears and gear are stated per variant. Gear is granted, not earned. Manual first clears do not establish repeat idle.

**Output:** Mode and prerequisites; actual selected kit, per-wave idle threshold and peak, clear time, food healing, prayer and rune usage; timed projection clear credit.. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight, evaluateDetailedDungeonClear; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab

<!-- evidence undead-graveyard-guide:universal-hardcore-1 caad4f36da5943eac37edfc9eb2ed6e83858af73640d35e8ae22e8164d4bc4e3 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md § Combat Rate & Idle-Safety Formulas; combat-status-effects.md § Stun, Freeze and Sleep

- **Hardcore: Magic** ([state 633](./part-10.md#state-633); fresh; Hardcore; Auto Eat 1; HP level 53; combat 99, Magic 99, Prayer 99, Slayer 99; owned gear Magic_Wand_Basic; prayers none; spell EarthStrike; course none; pet none; potion none; pair none; Volcanic clears 0; Air clears 0. All named gear is granted conditionally, not obtained by a claimed route. Bank supplies are limited to the named gear, ammunition, food, spell runes and named consumables; extra shop bank slots are purchased only as needed. Prayer points are granted; unlisted pets, Astrology and course boosts are removed.; strict idle configuration). Verified idle component: 2.59 min/clear on average, 23.15 clears/h, DR 0%, peak 106 HP, minimum Auto Eat floor 106 HP. Estimated 924.62 food-healing HP, 151.76 runes and 0 prayer points/clear. guide 0% DR.
  - **Planner:** Timed roadmap complete; no settled dungeon-clear credit shown.
  - Conditional component probe forces magic, melvorD:Magic_Wand_Basic, Earth Strike and no prayers. Those are component inputs, not the empty active equipment set in the timed overview. The stock and replenishment chain is not established. 
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; The plain Potato reward or ordinary planting modifiers are not established; recheck them before projecting a harvest. Further Farming projection needs an unchanged setup and funded seed replacement; recheck after any gear, pet, pool-spending or plot change.; Woodcutting: the rate used by the action crossing Normal Tree mastery 10 is not verified.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Hardcore: Melee** ([state 634](./part-10.md#state-634); fresh; Hardcore; Auto Eat 1; HP level 53; combat 99, Magic 99, Prayer 99, Slayer 99; owned gear Steel_Scimitar; prayers none; spell none; course none; pet none; potion none; pair none; Volcanic clears 0; Air clears 0. All named gear is granted conditionally, not obtained by a claimed route. Bank supplies are limited to the named gear, ammunition, food, spell runes and named consumables; extra shop bank slots are purchased only as needed. Prayer points are granted; unlisted pets, Astrology and course boosts are removed.; strict idle configuration). Verified idle component: 2.24 min/clear on average, 26.78 clears/h, DR 0%, peak 106 HP, minimum Auto Eat floor 106 HP. Estimated 846.88 food-healing HP, 0 runes and 0 prayer points/clear. guide 0% DR.
  - **Planner:** Timed roadmap complete; no settled dungeon-clear credit shown.
  - Conditional component probe forces melee, melvorD:Steel_Scimitar, no spell and no prayers. Those are component inputs, not the empty active equipment set in the timed overview. The stock and replenishment chain is not established. 
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; The plain Potato reward or ordinary planting modifiers are not established; recheck them before projecting a harvest. Further Farming projection needs an unchanged setup and funded seed replacement; recheck after any gear, pet, pool-spending or plot change.; Woodcutting: the rate used by the action crossing Normal Tree mastery 10 is not verified.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Hardcore: Ranged** ([state 635](./part-10.md#state-635); fresh; Hardcore; Auto Eat 1; HP level 53; combat 99, Magic 99, Prayer 99, Slayer 99; owned gear Oak_Longbow Steel_Arrows; prayers none; spell none; course none; pet none; potion none; pair none; Volcanic clears 0; Air clears 0. All named gear is granted conditionally, not obtained by a claimed route. Bank supplies are limited to the named gear, ammunition, food, spell runes and named consumables; extra shop bank slots are purchased only as needed. Prayer points are granted; unlisted pets, Astrology and course boosts are removed.; strict idle configuration). Verified idle component: 2.02 min/clear on average, 29.64 clears/h, DR 0%, peak 106 HP, minimum Auto Eat floor 106 HP. Estimated 715.47 food-healing HP, 0 runes and 0 prayer points/clear. guide 0% DR.
  - **Planner:** Timed roadmap complete; no settled dungeon-clear credit shown.
  - Conditional component probe forces ranged, melvorF:Oak_Longbow, melvorD:Steel_Arrows, no spell and no prayers. Those are component inputs, not the empty active equipment set in the timed overview. The stock and replenishment chain is not established. 
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; The plain Potato reward or ordinary planting modifiers are not established; recheck them before projecting a harvest. Further Farming projection needs an unchanged setup and funded seed replacement; recheck after any gear, pet, pool-spending or plot change.; Woodcutting: the rate used by the action crossing Normal Tree mastery 10 is not verified.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="undead-graveyard-guide--universal-hardcore-2"></a>

#### undead-graveyard-guide:universal-hardcore-2

**Ancient Relics • broad idle benchmark.** Check the claim that 360 HP with Tier 2 works in every style regardless of mode, without assuming armour.

**Inputs:** Conditional build: unspecified combat stats are set to 99; listed HP, modes, food, prayers, course, clears and gear are stated per variant. Gear is granted, not earned. Manual first clears do not establish repeat idle.

**Output:** Mode and prerequisites; actual selected kit, per-wave idle threshold and peak, clear time, food healing, prayer and rune usage; timed projection clear credit.. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight, evaluateDetailedDungeonClear; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab

<!-- evidence undead-graveyard-guide:universal-hardcore-2 58d3e49f9ab0483d84856115696713fe686e85c09a32486d7768b1140a6be7b0 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md § Combat Rate & Idle-Safety Formulas; combat-status-effects.md § Stun, Freeze and Sleep

- **Hardcore: Magic** ([state 636](./part-10.md#state-636); fresh; Hardcore; Auto Eat 2; HP level 36; combat 99, Magic 99, Prayer 99, Slayer 99; owned gear Magic_Wand_Basic; prayers none; spell EarthStrike; course none; pet none; potion none; pair none; Volcanic clears 0; Air clears 0. All named gear is granted conditionally, not obtained by a claimed route. Bank supplies are limited to the named gear, ammunition, food, spell runes and named consumables; extra shop bank slots are purchased only as needed. Prayer points are granted; unlisted pets, Astrology and course boosts are removed.; strict idle configuration). Verified idle component: 2.59 min/clear on average, 23.15 clears/h, DR 0%, peak 106 HP, minimum Auto Eat floor 108 HP. Estimated 693.47 food-healing HP, 151.76 runes and 0 prayer points/clear. guide 0% DR.
  - **Planner:** Timed roadmap complete; no settled dungeon-clear credit shown.
  - Conditional component probe forces magic, melvorD:Magic_Wand_Basic, Earth Strike and no prayers. Those are component inputs, not the empty active equipment set in the timed overview. The stock and replenishment chain is not established. 
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; The plain Potato reward or ordinary planting modifiers are not established; recheck them before projecting a harvest. Further Farming projection needs an unchanged setup and funded seed replacement; recheck after any gear, pet, pool-spending or plot change.; Woodcutting: the rate used by the action crossing Normal Tree mastery 10 is not verified.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Hardcore: Melee** ([state 637](./part-10.md#state-637); fresh; Hardcore; Auto Eat 2; HP level 36; combat 99, Magic 99, Prayer 99, Slayer 99; owned gear Steel_Scimitar; prayers none; spell none; course none; pet none; potion none; pair none; Volcanic clears 0; Air clears 0. All named gear is granted conditionally, not obtained by a claimed route. Bank supplies are limited to the named gear, ammunition, food, spell runes and named consumables; extra shop bank slots are purchased only as needed. Prayer points are granted; unlisted pets, Astrology and course boosts are removed.; strict idle configuration). Verified idle component: 2.24 min/clear on average, 26.78 clears/h, DR 0%, peak 106 HP, minimum Auto Eat floor 108 HP. Estimated 635.16 food-healing HP, 0 runes and 0 prayer points/clear. guide 0% DR.
  - **Planner:** Timed roadmap complete; no settled dungeon-clear credit shown.
  - Conditional component probe forces melee, melvorD:Steel_Scimitar, no spell and no prayers. Those are component inputs, not the empty active equipment set in the timed overview. The stock and replenishment chain is not established. 
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; The plain Potato reward or ordinary planting modifiers are not established; recheck them before projecting a harvest. Further Farming projection needs an unchanged setup and funded seed replacement; recheck after any gear, pet, pool-spending or plot change.; Woodcutting: the rate used by the action crossing Normal Tree mastery 10 is not verified.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Hardcore: Ranged** ([state 638](./part-10.md#state-638); fresh; Hardcore; Auto Eat 2; HP level 36; combat 99, Magic 99, Prayer 99, Slayer 99; owned gear Oak_Longbow Steel_Arrows; prayers none; spell none; course none; pet none; potion none; pair none; Volcanic clears 0; Air clears 0. All named gear is granted conditionally, not obtained by a claimed route. Bank supplies are limited to the named gear, ammunition, food, spell runes and named consumables; extra shop bank slots are purchased only as needed. Prayer points are granted; unlisted pets, Astrology and course boosts are removed.; strict idle configuration). Verified idle component: 2.02 min/clear on average, 29.64 clears/h, DR 0%, peak 106 HP, minimum Auto Eat floor 108 HP. Estimated 536.6 food-healing HP, 0 runes and 0 prayer points/clear. guide 0% DR.
  - **Planner:** Timed roadmap complete; no settled dungeon-clear credit shown.
  - Conditional component probe forces ranged, melvorF:Oak_Longbow, melvorD:Steel_Arrows, no spell and no prayers. Those are component inputs, not the empty active equipment set in the timed overview. The stock and replenishment chain is not established. 
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; The plain Potato reward or ordinary planting modifiers are not established; recheck them before projecting a harvest. Further Farming projection needs an unchanged setup and funded seed replacement; recheck after any gear, pet, pool-spending or plot change.; Woodcutting: the rate used by the action crossing Normal Tree mastery 10 is not verified.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="undead-graveyard-guide--first-clear"></a>

#### undead-graveyard-guide:first-clear

**Ancient Relics • manual first-clear branches.** Relics cap-15 Fire Strike preferred over Earth and Wind fallbacks; Steel/Mirror Shield and crafted accessories are an alternative.

**Inputs:** The snapshot is fixed and the source advice is a hypothesis, not verified mechanics.

**Output:** Current-save eligibility, comparable time, safety and upkeep where representable.. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight, evaluateDetailedDungeonClear; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab

<!-- evidence undead-graveyard-guide:first-clear e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855 -->

**Evidence:** combat-and-drops-mechanics.md § Combat Rate & Idle-Safety Formulas; combat-status-effects.md § Stun, Freeze and Sleep

**Not modeled:** The source describes Ancient Relics combat caps, its special unlock order and manual eating. The Base Game save model cannot represent that mode or replay interruptible eating. Translate only complete builds to a separately declared Standard/Hardcore conditional setup; do not label it a faithful Relics run.

- **Excluded: Ancient Relics progression rules; Adventure.** Relic bonuses, cap increases, dungeon order imposed by caps and Adventure unlock prices do not apply to Standard/Hardcore. Reusable manual sets and explicitly shared idle sets are separate probes.

### [Spider Forest/Guide · revision 86348](https://wiki.melvoridle.com/index.php?title=Spider_Forest/Guide&oldid=86348)

[spider-forest-guide-first-clear](../strategies/spider-forest-guide-first-clear.md). Version not stated.

<a id="spider-forest-guide-first-clear--first-clear"></a>

#### spider-forest-guide-first-clear:first-clear

**Ancient Relics • manual first-clear branches.** Relics cap-20 Earth Bolt/Fire Strike versus Mithril manual first clear; optional gilded body/shield, about 536 Mithril Knights, and source robe-table conflict.

**Inputs:** The snapshot is fixed and the source advice is a hypothesis, not verified mechanics.

**Output:** Current-save eligibility, comparable time, safety and upkeep where representable.. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight, evaluateDetailedDungeonClear; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab

<!-- evidence spider-forest-guide-first-clear:first-clear e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855 -->

**Evidence:** combat-and-drops-mechanics.md § Combat Rate & Idle-Safety Formulas; combat-status-effects.md § Stun, Freeze and Sleep

**Not modeled:** The source describes Ancient Relics combat caps, its special unlock order and manual eating. The Base Game save model cannot represent that mode or replay interruptible eating. Translate only complete builds to a separately declared Standard/Hardcore conditional setup; do not label it a faithful Relics run.

<a id="spider-forest-guide-first-clear--item-drop"></a>

#### spider-forest-guide-first-clear:item-drop

**Optional equipment sourcing.** Mithril Knight platebody: the guide estimates about 536 kills on average for the task item.

**Inputs:** Independent monster drop opportunities, one requested item, no loot modifiers or existing stock; not the full Township task or a risk-free route.

**Output:** Captured per-kill probability and expected kills per first item; distinguish risk and time from drop odds.. **Code:** snapshot.ts: item DropSourceSnapshot; rates.ts: independent drop expectation

<!-- evidence spider-forest-guide-first-clear:item-drop 0ed300e0636de66945225292d40f79436cc7aa1435f97b11d8f660da24603098 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md § Combat Rate & Idle-Safety Formulas; pinned catalog monster drop sources.

- **Fresh • no assumed boost** ([state 1](./part-10.md#state-1); fresh). melvorD:Mithril_Platebody from melvorD:MithrilKnight: 0.187%/kill, 536.00 expected kills
  - **Planner:** Timed roadmap complete; the source route is not automatically a planner recommendation.
  - A drop average is not a kill-time estimate, Township unlock, acquisition sequence or survival guarantee.
  - **evidence:** Compare kill time and safety only for a verified equivalent owned loadout; the source does not specify one for these farms.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Fishing: the action's area or its fish, junk and special roll chances are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Excluded: Ancient Relics progression rules; Adventure.** Relic bonuses, cap increases, dungeon order imposed by caps and Adventure unlock prices do not apply to Standard/Hardcore. Reusable manual sets and explicitly shared idle sets are separate probes.

[spider-forest-guide-idle](../strategies/spider-forest-guide-idle.md). Version not stated.

<a id="spider-forest-guide-idle--standard-idle"></a>

#### spider-forest-guide-idle:standard-idle

**Standard idle • Fire Bolt before 35, Wind Blast at 35, Fire Bolt retained, Adept below unlock, Melee, Ranged.** At Magic 35 trade Fire Bolt for Wind Blast. Test Safeguard against 21/21/7% listed Adept/melee/ranged equipment DR.

**Inputs:** Conditional build: unspecified combat stats are set to 99; listed HP, modes, food, prayers, course, clears and gear are stated per variant. Gear is granted, not earned. Manual first clears do not establish repeat idle.

**Output:** Mode and prerequisites; actual selected kit, per-wave idle threshold and peak, clear time, food healing, prayer and rune usage; timed projection clear credit.. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight, evaluateDetailedDungeonClear; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab

<!-- evidence spider-forest-guide-idle:standard-idle eca28f32887c349513d736314b62e54a2fdb9baf2093d63893ecd6dd163a8ae8 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md § Combat Rate & Idle-Safety Formulas; combat-status-effects.md § Stun, Freeze and Sleep

- **Standard: Fire Bolt before 35** ([state 639](./part-10.md#state-639); fresh; Standard; Auto Eat 2; HP level 44; combat 99, Magic 34, Prayer 99, Slayer 99; owned gear Fire_Acolyte_Wizard_Hat Fire_Acolyte_Wizard_Robes Fire_Acolyte_Wizard_Bottoms Fire_Acolyte_Wizard_Boots Magic_Wand_Powerful Adamant_Shield_T_G Amulet_of_Magic Silver_Diamond_Ring; prayers Mystic_Will Safeguard; spell FireBolt; course none; pet none; potion none; pair none; Volcanic clears 0; Air clears 0. All named gear is granted conditionally, not obtained by a claimed route. Bank supplies are limited to the named gear, ammunition, food, spell runes and named consumables; extra shop bank slots are purchased only as needed. Prayer points are granted; unlisted pets, Astrology and course boosts are removed.; strict idle configuration). Clear eligibility unresolved: Auto Eat ordering within the reachable hit and damage-over-time sequence is unverified.. No repeat-clear rate established.
  - **Planner:** Timed roadmap complete; no settled dungeon-clear credit shown.
  - **coverage:** unresolved: Auto Eat ordering within the reachable hit and damage-over-time sequence is unverified.. A manual first clear cannot establish an idle farm.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Fishing: the action's area or its fish, junk and special roll chances are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Standard: Wind Blast at 35** ([state 640](./part-10.md#state-640); fresh; Standard; Auto Eat 2; HP level 34; combat 99, Magic 35, Prayer 99, Slayer 99; owned gear Air_Adept_Wizard_Hat Air_Adept_Wizard_Robes Air_Adept_Wizard_Bottoms Air_Adept_Wizard_Boots Magic_Wand_Powerful Silver_Diamond_Ring Adamant_Shield_T_G Amulet_of_Magic; prayers Mystic_Will Safeguard; spell WindBlast; course none; pet none; potion none; pair none; Volcanic clears 0; Air clears 0. All named gear is granted conditionally, not obtained by a claimed route. Bank supplies are limited to the named gear, ammunition, food, spell runes and named consumables; extra shop bank slots are purchased only as needed. Prayer points are granted; unlisted pets, Astrology and course boosts are removed.; strict idle configuration). Clear eligibility unresolved: Auto Eat ordering within the reachable hit and damage-over-time sequence is unverified.. No repeat-clear rate established.
  - **Planner:** Timed roadmap complete; no settled dungeon-clear credit shown.
  - **coverage:** unresolved: Auto Eat ordering within the reachable hit and damage-over-time sequence is unverified.. A manual first clear cannot establish an idle farm.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Fishing: the action's area or its fish, junk and special roll chances are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Standard: Fire Bolt retained** ([state 641](./part-10.md#state-641); fresh; Standard; Auto Eat 2; HP level 44; combat 99, Magic 35, Prayer 99, Slayer 99; owned gear Fire_Acolyte_Wizard_Hat Fire_Acolyte_Wizard_Robes Fire_Acolyte_Wizard_Bottoms Fire_Acolyte_Wizard_Boots Magic_Wand_Powerful Adamant_Shield_T_G Amulet_of_Magic Silver_Diamond_Ring; prayers Mystic_Will Safeguard; spell FireBolt; course none; pet none; potion none; pair none; Volcanic clears 0; Air clears 0. All named gear is granted conditionally, not obtained by a claimed route. Bank supplies are limited to the named gear, ammunition, food, spell runes and named consumables; extra shop bank slots are purchased only as needed. Prayer points are granted; unlisted pets, Astrology and course boosts are removed.; strict idle configuration). Clear eligibility unresolved: Auto Eat ordering within the reachable hit and damage-over-time sequence is unverified.. No repeat-clear rate established.
  - **Planner:** Timed roadmap complete; no settled dungeon-clear credit shown.
  - **coverage:** unresolved: Auto Eat ordering within the reachable hit and damage-over-time sequence is unverified.. A manual first clear cannot establish an idle farm.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Fishing: the action's area or its fish, junk and special roll chances are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Standard: Adept below unlock** ([state 642](./part-10.md#state-642); fresh; Standard; Auto Eat 2; HP level 34; combat 99, Magic 34, Prayer 99, Slayer 99; owned gear Air_Adept_Wizard_Hat Air_Adept_Wizard_Robes Air_Adept_Wizard_Bottoms Air_Adept_Wizard_Boots Magic_Wand_Powerful Silver_Diamond_Ring Adamant_Shield_T_G Amulet_of_Magic; prayers Mystic_Will Safeguard; spell WindBlast; course none; pet none; potion none; pair none; Volcanic clears 0; Air clears 0. All named gear is granted conditionally, not obtained by a claimed route. Bank supplies are limited to the named gear, ammunition, food, spell runes and named consumables; extra shop bank slots are purchased only as needed. Prayer points are granted; unlisted pets, Astrology and course boosts are removed.; strict idle configuration). Ineligible or not selected: melvorF:Air_Adept_Wizard_Hat, melvorF:Air_Adept_Wizard_Robes, melvorF:Air_Adept_Wizard_Bottoms, melvorF:Air_Adept_Wizard_Boots. Actual gear: melvorD:Magic_Wand_Powerful, melvorD:Adamant_Shield_T_G, melvorD:Amulet_of_Magic, melvorF:Silver_Diamond_Ring.
  - **Planner:** Timed roadmap complete; no settled dungeon-clear credit shown.
  - **coverage:** The named level, slot compatibility or unlock does not permit this exact kit; no simulated result for a substituted loadout.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Fishing: the action's area or its fish, junk and special roll chances are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Standard: Melee** ([state 643](./part-10.md#state-643); fresh; Standard; Auto Eat 2; HP level 37; combat 99, Magic 99, Prayer 99, Slayer 99; owned gear Adamant_Helmet_T_G Adamant_Platebody_T_G Adamant_Platelegs_T_G Adamant_Boots_T_G Adamant_Shield_T_G Adamant_Scimitar Silver_Diamond_Ring Adamant_Gloves Obsidian_Cape; prayers Improved_Reflexes Safeguard; spell none; course none; pet none; potion none; pair none; Volcanic clears 0; Air clears 0. All named gear is granted conditionally, not obtained by a claimed route. Bank supplies are limited to the named gear, ammunition, food, spell runes and named consumables; extra shop bank slots are purchased only as needed. Prayer points are granted; unlisted pets, Astrology and course boosts are removed.; strict idle configuration). Clear eligibility unresolved: Auto Eat ordering within the reachable hit and damage-over-time sequence is unverified.. No repeat-clear rate established.
  - **Planner:** Timed roadmap complete; no settled dungeon-clear credit shown.
  - **coverage:** unresolved: Auto Eat ordering within the reachable hit and damage-over-time sequence is unverified.. A manual first clear cannot establish an idle farm.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Fishing: the action's area or its fish, junk and special roll chances are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Standard: Ranged** ([state 644](./part-10.md#state-644); fresh; Standard; Auto Eat 2; HP level 44; combat 99, Magic 99, Prayer 99, Slayer 99; owned gear Hard_Leather_Cowl Hard_Leather_Boots  Green_Dhide_Body_U Green_Dhide_Chaps_U Green_Dhide_Vambraces_U Amulet_of_Ranged Obsidian_Cape Silver_Diamond_Ring Yew_Shortbow Rune_Arrows; prayers Hawk_Eye Safeguard; spell none; course none; pet none; potion none; pair none; Volcanic clears 0; Air clears 0. All named gear is granted conditionally, not obtained by a claimed route. Bank supplies are limited to the named gear, ammunition, food, spell runes and named consumables; extra shop bank slots are purchased only as needed. Prayer points are granted; unlisted pets, Astrology and course boosts are removed.; strict idle configuration). Clear eligibility unresolved: Auto Eat ordering within the reachable hit and damage-over-time sequence is unverified.. No repeat-clear rate established.
  - **Planner:** Timed roadmap complete; no settled dungeon-clear credit shown.
  - **coverage:** unresolved: Auto Eat ordering within the reachable hit and damage-over-time sequence is unverified.. A manual first clear cannot establish an idle farm.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Fishing: the action's area or its fish, junk and special roll chances are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="spider-forest-guide-idle--hardcore-idle"></a>

#### spider-forest-guide-idle:hardcore-idle

**Hardcore idle • Magic, Melee.** Use offensive prayers, not Safeguard; no cape or amulet.

**Inputs:** Conditional build: unspecified combat stats are set to 99; listed HP, modes, food, prayers, course, clears and gear are stated per variant. Gear is granted, not earned. Manual first clears do not establish repeat idle.

**Output:** Mode and prerequisites; actual selected kit, per-wave idle threshold and peak, clear time, food healing, prayer and rune usage; timed projection clear credit.. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight, evaluateDetailedDungeonClear; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab

<!-- evidence spider-forest-guide-idle:hardcore-idle ae9fbabb48afd9d5389d50bcf651e0cc70b1a1e9beeee0b6d2b3867bcf67867b -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md § Combat Rate & Idle-Safety Formulas; combat-status-effects.md § Stun, Freeze and Sleep

- **Hardcore: Magic** ([state 645](./part-10.md#state-645); fresh; Hardcore; Auto Eat 2; HP level 35; combat 99, Magic 99, Prayer 99, Slayer 99; owned gear Air_Adept_Wizard_Hat Air_Adept_Wizard_Robes Air_Adept_Wizard_Bottoms Air_Adept_Wizard_Boots Magic_Wand_Powerful Silver_Diamond_Ring Adamant_Shield_T_G; prayers Mystic_Will Mystic_Lore; spell WindBlast; course none; pet none; potion none; pair none; Volcanic clears 0; Air clears 0. All named gear is granted conditionally, not obtained by a claimed route. Bank supplies are limited to the named gear, ammunition, food, spell runes and named consumables; extra shop bank slots are purchased only as needed. Prayer points are granted; unlisted pets, Astrology and course boosts are removed.; strict idle configuration). Clear eligibility unresolved: Auto Eat ordering within the reachable hit and damage-over-time sequence is unverified.. No repeat-clear rate established.
  - **Planner:** Timed roadmap complete; no settled dungeon-clear credit shown.
  - **coverage:** unresolved: Auto Eat ordering within the reachable hit and damage-over-time sequence is unverified.. A manual first clear cannot establish an idle farm.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; The plain Potato reward or ordinary planting modifiers are not established; recheck them before projecting a harvest. Further Farming projection needs an unchanged setup and funded seed replacement; recheck after any gear, pet, pool-spending or plot change.; Woodcutting: the rate used by the action crossing Normal Tree mastery 10 is not verified.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Hardcore: Melee** ([state 646](./part-10.md#state-646); fresh; Hardcore; Auto Eat 2; HP level 38; combat 99, Magic 99, Prayer 99, Slayer 99; owned gear Adamant_Helmet_T_G Adamant_Platebody_T_G Adamant_Platelegs_T_G Adamant_Boots_T_G Adamant_Shield_T_G Adamant_Scimitar Silver_Diamond_Ring Adamant_Gloves; prayers Improved_Reflexes Superhuman_Strength; spell none; course none; pet none; potion none; pair none; Volcanic clears 0; Air clears 0. All named gear is granted conditionally, not obtained by a claimed route. Bank supplies are limited to the named gear, ammunition, food, spell runes and named consumables; extra shop bank slots are purchased only as needed. Prayer points are granted; unlisted pets, Astrology and course boosts are removed.; strict idle configuration). Clear eligibility unresolved: Auto Eat ordering within the reachable hit and damage-over-time sequence is unverified.. No repeat-clear rate established.
  - **Planner:** Timed roadmap complete; no settled dungeon-clear credit shown.
  - **coverage:** unresolved: Auto Eat ordering within the reachable hit and damage-over-time sequence is unverified.. A manual first clear cannot establish an idle farm.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; The plain Potato reward or ordinary planting modifiers are not established; recheck them before projecting a harvest. Further Farming projection needs an unchanged setup and funded seed replacement; recheck after any gear, pet, pool-spending or plot change.; Woodcutting: the rate used by the action crossing Normal Tree mastery 10 is not verified.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Excluded: Ancient Relics progression rules; Adventure.** Relic bonuses, cap increases, dungeon order imposed by caps and Adventure unlock prices do not apply to Standard/Hardcore. Reusable manual sets and explicitly shared idle sets are separate probes.

### [Frozen Cove/Guide · revision 86951](https://wiki.melvoridle.com/index.php?title=Frozen_Cove/Guide&oldid=86951)

[frozen-cove-guide](../strategies/frozen-cove-guide.md). Version not stated

<a id="frozen-cove-guide--standard-idle"></a>

#### frozen-cove-guide:standard-idle

**Standard idle • Magic, Ranged, Melee.** Magic has triangle advantage; compare Yew and Adamant.

**Inputs:** Conditional build: unspecified combat stats are set to 99; listed HP, modes, food, prayers, course, clears and gear are stated per variant. Gear is granted, not earned. Manual first clears do not establish repeat idle.

**Output:** Mode and prerequisites; actual selected kit, per-wave idle threshold and peak, clear time, food healing, prayer and rune usage; timed projection clear credit.. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight, evaluateDetailedDungeonClear; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab

<!-- evidence frozen-cove-guide:standard-idle bedd0cbdca951b9d06eb8726a92011acefde22eff88d2c42cffc965b8d702833 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md § Combat Rate & Idle-Safety Formulas; combat-status-effects.md § Stun, Freeze and Sleep

- **Standard: Magic** ([state 647](./part-10.md#state-647); fresh; Standard; Auto Eat 3; HP level 35; combat 99, Magic 99, Prayer 99, Slayer 99; owned gear Air_Adept_Wizard_Hat Air_Adept_Wizard_Robes Air_Adept_Wizard_Bottoms Air_Adept_Wizard_Boots Magic_Wand_Powerful Obsidian_Cape Amulet_of_Magic; prayers Mystic_Will Mystic_Lore; spell WindBlast; course none; pet none; potion none; pair none; Volcanic clears 0; Air clears 0. All named gear is granted conditionally, not obtained by a claimed route. Bank supplies are limited to the named gear, ammunition, food, spell runes and named consumables; extra shop bank slots are purchased only as needed. Prayer points are granted; unlisted pets, Astrology and course boosts are removed.; strict idle configuration). Clear eligibility unresolved: Auto Eat ordering within the reachable hit and damage-over-time sequence is unverified.. No repeat-clear rate established.
  - **Planner:** Timed roadmap complete; no settled dungeon-clear credit shown.
  - **coverage:** unresolved: Auto Eat ordering within the reachable hit and damage-over-time sequence is unverified.. A manual first clear cannot establish an idle farm.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Fishing: the action's area or its fish, junk and special roll chances are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Standard: Ranged** ([state 648](./part-10.md#state-648); fresh; Standard; Auto Eat 3; HP level 40; combat 99, Magic 99, Prayer 99, Slayer 99; owned gear Hard_Leather_Cowl Hard_Leather_Boots  Green_Dhide_Body_U Green_Dhide_Chaps_U Green_Dhide_Vambraces_U Amulet_of_Ranged Obsidian_Cape Silver_Diamond_Ring Yew_Shortbow Rune_Arrows; prayers Hawk_Eye Sharp_Eye; spell none; course none; pet none; potion none; pair none; Volcanic clears 0; Air clears 0. All named gear is granted conditionally, not obtained by a claimed route. Bank supplies are limited to the named gear, ammunition, food, spell runes and named consumables; extra shop bank slots are purchased only as needed. Prayer points are granted; unlisted pets, Astrology and course boosts are removed.; strict idle configuration). Clear eligibility unresolved: Auto Eat ordering within the reachable hit and damage-over-time sequence is unverified.. No repeat-clear rate established.
  - **Planner:** Timed roadmap complete; no settled dungeon-clear credit shown.
  - **coverage:** unresolved: Auto Eat ordering within the reachable hit and damage-over-time sequence is unverified.. A manual first clear cannot establish an idle farm.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Fishing: the action's area or its fish, junk and special roll chances are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Standard: Melee** ([state 649](./part-10.md#state-649); fresh; Standard; Auto Eat 3; HP level 34; combat 99, Magic 99, Prayer 99, Slayer 99; owned gear Adamant_Helmet_T_G Adamant_Platebody_T_G Adamant_Platelegs_T_G Adamant_Boots_T_G Adamant_Shield_T_G Adamant_Scimitar Silver_Diamond_Ring Obsidian_Cape Amulet_of_Glory; prayers Improved_Reflexes Superhuman_Strength; spell none; course none; pet none; potion none; pair none; Volcanic clears 0; Air clears 0. All named gear is granted conditionally, not obtained by a claimed route. Bank supplies are limited to the named gear, ammunition, food, spell runes and named consumables; extra shop bank slots are purchased only as needed. Prayer points are granted; unlisted pets, Astrology and course boosts are removed.; strict idle configuration). Clear eligibility unresolved: Auto Eat ordering within the reachable hit and damage-over-time sequence is unverified.. No repeat-clear rate established.
  - **Planner:** Timed roadmap complete; no settled dungeon-clear credit shown.
  - **coverage:** unresolved: Auto Eat ordering within the reachable hit and damage-over-time sequence is unverified.. A manual first clear cannot establish an idle farm.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Fishing: the action's area or its fish, junk and special roll chances are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="frozen-cove-guide--hardcore-idle"></a>

#### frozen-cove-guide:hardcore-idle

**Hardcore idle • Magic, Melee.** Wind Blast versus Adamant at Tier III.

**Inputs:** Conditional build: unspecified combat stats are set to 99; listed HP, modes, food, prayers, course, clears and gear are stated per variant. Gear is granted, not earned. Manual first clears do not establish repeat idle.

**Output:** Mode and prerequisites; actual selected kit, per-wave idle threshold and peak, clear time, food healing, prayer and rune usage; timed projection clear credit.. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight, evaluateDetailedDungeonClear; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab

<!-- evidence frozen-cove-guide:hardcore-idle 1dfd03469db7e2bf36deae907431e9a94818cd778cbce05cf4ec0da14964b4f3 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md § Combat Rate & Idle-Safety Formulas; combat-status-effects.md § Stun, Freeze and Sleep

- **Hardcore: Magic** ([state 650](./part-10.md#state-650); fresh; Hardcore; Auto Eat 3; HP level 32; combat 99, Magic 99, Prayer 99, Slayer 99; owned gear Air_Adept_Wizard_Hat Air_Adept_Wizard_Robes Air_Adept_Wizard_Bottoms Air_Adept_Wizard_Boots Magic_Wand_Powerful Silver_Diamond_Ring Adamant_Shield_T_G; prayers Mystic_Will Mystic_Lore; spell WindBlast; course none; pet none; potion none; pair none; Volcanic clears 0; Air clears 0. All named gear is granted conditionally, not obtained by a claimed route. Bank supplies are limited to the named gear, ammunition, food, spell runes and named consumables; extra shop bank slots are purchased only as needed. Prayer points are granted; unlisted pets, Astrology and course boosts are removed.; strict idle configuration). Clear eligibility unresolved: Auto Eat ordering within the reachable hit and damage-over-time sequence is unverified.. No repeat-clear rate established.
  - **Planner:** Timed roadmap complete; no settled dungeon-clear credit shown.
  - **coverage:** unresolved: Auto Eat ordering within the reachable hit and damage-over-time sequence is unverified.. A manual first clear cannot establish an idle farm.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; The plain Potato reward or ordinary planting modifiers are not established; recheck them before projecting a harvest. Further Farming projection needs an unchanged setup and funded seed replacement; recheck after any gear, pet, pool-spending or plot change.; Woodcutting: the rate used by the action crossing Normal Tree mastery 10 is not verified.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Hardcore: Melee** ([state 651](./part-10.md#state-651); fresh; Hardcore; Auto Eat 3; HP level 34; combat 99, Magic 99, Prayer 99, Slayer 99; owned gear Adamant_Helmet_T_G Adamant_Platebody_T_G Adamant_Platelegs_T_G Adamant_Boots_T_G Adamant_Shield_T_G Adamant_Scimitar Silver_Diamond_Ring Adamant_Gloves; prayers Improved_Reflexes Superhuman_Strength; spell none; course none; pet none; potion none; pair none; Volcanic clears 0; Air clears 0. All named gear is granted conditionally, not obtained by a claimed route. Bank supplies are limited to the named gear, ammunition, food, spell runes and named consumables; extra shop bank slots are purchased only as needed. Prayer points are granted; unlisted pets, Astrology and course boosts are removed.; strict idle configuration). Clear eligibility unresolved: Auto Eat ordering within the reachable hit and damage-over-time sequence is unverified.. No repeat-clear rate established.
  - **Planner:** Timed roadmap complete; no settled dungeon-clear credit shown.
  - **coverage:** unresolved: Auto Eat ordering within the reachable hit and damage-over-time sequence is unverified.. A manual first clear cannot establish an idle farm.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; The plain Potato reward or ordinary planting modifiers are not established; recheck them before projecting a harvest. Further Farming projection needs an unchanged setup and funded seed replacement; recheck after any gear, pet, pool-spending or plot change.; Woodcutting: the rate used by the action crossing Normal Tree mastery 10 is not verified.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="frozen-cove-guide--first-clear"></a>

#### frozen-cove-guide:first-clear

**Ancient Relics • manual first-clear branches.** Relics cap-25 Fire Bolt/Strike versus Mithril manual first clear; Mummy and Wet Monster necklaces carry different drop risks.

**Inputs:** The snapshot is fixed and the source advice is a hypothesis, not verified mechanics.

**Output:** Current-save eligibility, comparable time, safety and upkeep where representable.. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight, evaluateDetailedDungeonClear; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab

<!-- evidence frozen-cove-guide:first-clear e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855 -->

**Evidence:** combat-and-drops-mechanics.md § Combat Rate & Idle-Safety Formulas; combat-status-effects.md § Stun, Freeze and Sleep

**Not modeled:** The source describes Ancient Relics combat caps, its special unlock order and manual eating. The Base Game save model cannot represent that mode or replay interruptible eating. Translate only complete builds to a separately declared Standard/Hardcore conditional setup; do not label it a faithful Relics run.

<a id="frozen-cove-guide--item-drop"></a>

#### frozen-cove-guide:item-drop

**Optional equipment sourcing.** Necklace fallbacks: the guide quotes 1.14% for Wet Monster Amulet of Defence, 9.43% for Mummy Amulet of Strength, and 536 Mithril Knights for a platebody.

**Inputs:** Independent monster drop opportunities, one requested item, no loot modifiers or existing stock; not the full Township task or a risk-free route.

**Output:** Captured per-kill probability and expected kills per first item; distinguish risk and time from drop odds.. **Code:** snapshot.ts: item DropSourceSnapshot; rates.ts: independent drop expectation

<!-- evidence frozen-cove-guide:item-drop 034e18c98b4240c6b523e6aba43809bd57f22440254a1e99da48a80f4d97e6b9 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md § Combat Rate & Idle-Safety Formulas; pinned catalog monster drop sources.

- **Fresh • no assumed boost** ([state 1](./part-10.md#state-1); fresh). melvorD:Amulet_of_Defence from melvorD:WetMonster: 1.136%/kill, 88.00 expected kills; melvorD:Amulet_of_Strength from melvorD:Mummy: no captured probability; melvorD:Mithril_Platebody from melvorD:MithrilKnight: 0.187%/kill, 536.00 expected kills
  - **Planner:** Timed roadmap complete; the source route is not automatically a planner recommendation.
  - A drop average is not a kill-time estimate, Township unlock, acquisition sequence or survival guarantee.
  - **evidence:** Compare kill time and safety only for a verified equivalent owned loadout; the source does not specify one for these farms.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Fishing: the action's area or its fish, junk and special roll chances are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Excluded: Ancient Relics progression rules; Adventure.** Relic bonuses, cap increases, dungeon order imposed by caps and Adventure unlock prices do not apply to Standard/Hardcore. Reusable manual sets and explicitly shared idle sets are separate probes.

### [Golem Territory/Guide · revision 87028](https://wiki.melvoridle.com/index.php?title=Golem_Territory/Guide&oldid=87028)

[golem-territory-guide](../strategies/golem-territory-guide.md). Version not stated

<a id="golem-territory-guide--barrier"></a>

#### golem-territory-guide:barrier

**Barrier fundamentals and progression goal.** Summons break barriers; compare interval reducers, early normal weapons and the 11 Draining Gem plus Township task objective.

**Inputs:** The snapshot is fixed and the source advice is a hypothesis, not verified mechanics.

**Output:** Current-save eligibility, comparable time, safety and upkeep where representable.. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight, evaluateDetailedDungeonClear; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab

<!-- evidence golem-territory-guide:barrier e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855 -->

**Evidence:** combat-and-drops-mechanics.md § Combat Rate & Idle-Safety Formulas; combat-status-effects.md § Stun, Freeze and Sleep

**Not modeled:** The pinned capture has only melvorD/melvorF dungeons and monsters; this Atlas Barrier encounter, barrier damage, familiar pairs, expansion gear and POIs are missing. The actual dungeon and full setup must be captured and modeled before deriving safety or a rate; no substitute is valid.

<a id="golem-territory-guide--standard"></a>

#### golem-territory-guide:standard

**Standard — Entry and Maximized farming.** Entry survival, familiar ranking and optional Agility; max 125 chests/hour, Spider Forest POI +10/hour and Big ol Ron doubling.

**Inputs:** The snapshot is fixed and the source advice is a hypothesis, not verified mechanics.

**Output:** Current-save eligibility, comparable time, safety and upkeep where representable.. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight, evaluateDetailedDungeonClear; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab

<!-- evidence golem-territory-guide:standard e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855 -->

**Evidence:** combat-and-drops-mechanics.md § Combat Rate & Idle-Safety Formulas; combat-status-effects.md § Stun, Freeze and Sleep

**Not modeled:** The pinned capture has only melvorD/melvorF dungeons and monsters; this Atlas Barrier encounter, barrier damage, familiar pairs, expansion gear and POIs are missing. The actual dungeon and full setup must be captured and modeled before deriving safety or a rate; no substitute is valid.

<a id="golem-territory-guide--manual"></a>

#### golem-territory-guide:manual

**Ancient Relics first clear — Melee, Ranged and Magic.** Conditional Tier III idle versus manual, 37.5/15/9.5 minutes and Lobster costs; familiar pairs, weapons and spells change rates.

**Inputs:** The snapshot is fixed and the source advice is a hypothesis, not verified mechanics.

**Output:** Current-save eligibility, comparable time, safety and upkeep where representable.. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight, evaluateDetailedDungeonClear; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab

<!-- evidence golem-territory-guide:manual e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855 -->

**Evidence:** combat-and-drops-mechanics.md § Combat Rate & Idle-Safety Formulas; combat-status-effects.md § Stun, Freeze and Sleep

**Not modeled:** The pinned capture has only melvorD/melvorF dungeons and monsters; this Atlas Barrier encounter, barrier damage, familiar pairs, expansion gear and POIs are missing. The actual dungeon and full setup must be captured and modeled before deriving safety or a rate; no substitute is valid.

- **Excluded: Ancient Relics progression rules; Adventure.** Relic bonuses, cap increases, dungeon order imposed by caps and Adventure unlock prices do not apply to Standard/Hardcore. Reusable manual sets and explicitly shared idle sets are separate probes.

### [Unholy Forest/Guide · revision 86488](https://wiki.melvoridle.com/index.php?title=Unholy_Forest/Guide&oldid=86488)

[unholy-forest-guide](../strategies/unholy-forest-guide.md). Version not stated

<a id="unholy-forest-guide--unlock"></a>

#### unholy-forest-guide:unlock

**Unlock and loot goal.** Golem plus Old Route Chart; Ring of Malice (m) and Doubling Gem, melee triangle and no barrier items.

**Inputs:** The snapshot is fixed and the source advice is a hypothesis, not verified mechanics.

**Output:** Current-save eligibility, comparable time, safety and upkeep where representable.. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight, evaluateDetailedDungeonClear; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab

<!-- evidence unholy-forest-guide:unlock e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855 -->

**Evidence:** combat-and-drops-mechanics.md § Combat Rate & Idle-Safety Formulas; combat-status-effects.md § Stun, Freeze and Sleep

**Not modeled:** The pinned capture has only melvorD/melvorF dungeons and monsters; this Atlas Barrier encounter, barrier damage, familiar pairs, expansion gear and POIs are missing. The actual dungeon and full setup must be captured and modeled before deriving safety or a rate; no substitute is valid.

<a id="unholy-forest-guide--standard"></a>

#### unholy-forest-guide:standard

**Standard — Basic and Endgame.** Compare compatible weapon/offhand, familiar and optional Agility choices, checking HP and DR.

**Inputs:** The snapshot is fixed and the source advice is a hypothesis, not verified mechanics.

**Output:** Current-save eligibility, comparable time, safety and upkeep where representable.. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight, evaluateDetailedDungeonClear; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab

<!-- evidence unholy-forest-guide:standard e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855 -->

**Evidence:** combat-and-drops-mechanics.md § Combat Rate & Idle-Safety Formulas; combat-status-effects.md § Stun, Freeze and Sleep

**Not modeled:** The pinned capture has only melvorD/melvorF dungeons and monsters; this Atlas Barrier encounter, barrier damage, familiar pairs, expansion gear and POIs are missing. The actual dungeon and full setup must be captured and modeled before deriving safety or a rate; no substitute is valid.

<a id="unholy-forest-guide--manual"></a>

#### unholy-forest-guide:manual

**Ancient Relics first clear — Melee, Ranged and Magic.** Tier III conditional idle, melee/ranged/magic and alternate familiar pairs; Magic source says 0.003 deaths/hour.

**Inputs:** The snapshot is fixed and the source advice is a hypothesis, not verified mechanics.

**Output:** Current-save eligibility, comparable time, safety and upkeep where representable.. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight, evaluateDetailedDungeonClear; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab

<!-- evidence unholy-forest-guide:manual e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855 -->

**Evidence:** combat-and-drops-mechanics.md § Combat Rate & Idle-Safety Formulas; combat-status-effects.md § Stun, Freeze and Sleep

**Not modeled:** The pinned capture has only melvorD/melvorF dungeons and monsters; this Atlas Barrier encounter, barrier damage, familiar pairs, expansion gear and POIs are missing. The actual dungeon and full setup must be captured and modeled before deriving safety or a rate; no substitute is valid.

- **Excluded: Ancient Relics progression rules; Adventure.** Relic bonuses, cap increases, dungeon order imposed by caps and Adventure unlock prices do not apply to Standard/Hardcore. Reusable manual sets and explicitly shared idle sets are separate probes.

### [Deep Sea Ship/Guide · revision 86356](https://wiki.melvoridle.com/index.php?title=Deep_Sea_Ship/Guide&oldid=86356)

[deep-sea-ship-guide](../strategies/deep-sea-ship-guide.md). Version not stated

<a id="deep-sea-ship-guide--standard-idle"></a>

#### deep-sea-ship-guide:standard-idle

**Standard idle • Book of Eli, No offhand, Mystic Air Staff, Ranged, Melee.** Book of Eli optional with little speed impact; 21/9% equipment DR versus 22/10% targets. Keep Mystic Lore on Ranged.

**Inputs:** Conditional build: unspecified combat stats are set to 99; listed HP, modes, food, prayers, course, clears and gear are stated per variant. Gear is granted, not earned. Manual first clears do not establish repeat idle.

**Output:** Mode and prerequisites; actual selected kit, per-wave idle threshold and peak, clear time, food healing, prayer and rune usage; timed projection clear credit.. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight, evaluateDetailedDungeonClear; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab

<!-- evidence deep-sea-ship-guide:standard-idle e131fe40881b265b9106e62c84e2c8905f6b623d3a96e2a7ba4080a0734585a1 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md § Combat Rate & Idle-Safety Formulas; combat-status-effects.md § Stun, Freeze and Sleep

- **Standard: Book of Eli** ([state 652](./part-10.md#state-652); fresh; Standard; Auto Eat 3; HP level 37; combat 99, Magic 99, Prayer 99, Slayer 99; owned gear Air_Adept_Wizard_Hat Air_Adept_Wizard_Robes Air_Adept_Wizard_Bottoms Air_Adept_Wizard_Boots Paladin_Gloves Silver_Diamond_Ring Obsidian_Cape Amulet_of_Magic Magic_Wand_Powerful Book_of_Eli; prayers Mystic_Lore Safeguard; spell WindBlast; course none; pet none; potion none; pair none; Volcanic clears 0; Air clears 0. All named gear is granted conditionally, not obtained by a claimed route. Bank supplies are limited to the named gear, ammunition, food, spell runes and named consumables; extra shop bank slots are purchased only as needed. Prayer points are granted; unlisted pets, Astrology and course boosts are removed.; strict idle configuration). Verified idle component: 3.26 min/clear on average, 18.4 clears/h, DR 22%, peak 147 HP, minimum Auto Eat floor 148 HP. Estimated 1776.95 food-healing HP, 445.97 runes and 172.87 prayer points/clear. guide 22% DR, guide 13.5 clears/h.
  - **Planner:** Timed roadmap complete; no settled dungeon-clear credit shown.
  - Conditional component probe forces magic, melvorD:Magic_Wand_Powerful, melvorD:Book_of_Eli, melvorF:Air_Adept_Wizard_Hat, melvorF:Air_Adept_Wizard_Robes, melvorF:Air_Adept_Wizard_Bottoms, melvorF:Air_Adept_Wizard_Boots, melvorF:Paladin_Gloves, melvorD:Obsidian_Cape, melvorD:Amulet_of_Magic, melvorF:Silver_Diamond_Ring, Wind Blast and Safeguard, Mystic Lore. Those are component inputs, not the empty active equipment set in the timed overview. The stock and replenishment chain is not established. 
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Fishing: the action's area or its fish, junk and special roll chances are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Standard: No offhand** ([state 653](./part-10.md#state-653); fresh; Standard; Auto Eat 3; HP level 37; combat 99, Magic 99, Prayer 99, Slayer 99; owned gear Air_Adept_Wizard_Hat Air_Adept_Wizard_Robes Air_Adept_Wizard_Bottoms Air_Adept_Wizard_Boots Paladin_Gloves Silver_Diamond_Ring Obsidian_Cape Amulet_of_Magic Magic_Wand_Powerful; prayers Mystic_Lore Safeguard; spell WindBlast; course none; pet none; potion none; pair none; Volcanic clears 0; Air clears 0. All named gear is granted conditionally, not obtained by a claimed route. Bank supplies are limited to the named gear, ammunition, food, spell runes and named consumables; extra shop bank slots are purchased only as needed. Prayer points are granted; unlisted pets, Astrology and course boosts are removed.; strict idle configuration). Verified idle component: 3.51 min/clear on average, 17.12 clears/h, DR 22%, peak 147 HP, minimum Auto Eat floor 148 HP. Estimated 1937.61 food-healing HP, 485.45 runes and 188.16 prayer points/clear. guide 22% DR.
  - **Planner:** Timed roadmap complete; no settled dungeon-clear credit shown.
  - Conditional component probe forces magic, melvorD:Magic_Wand_Powerful, melvorF:Air_Adept_Wizard_Hat, melvorF:Air_Adept_Wizard_Robes, melvorF:Air_Adept_Wizard_Bottoms, melvorF:Air_Adept_Wizard_Boots, melvorF:Paladin_Gloves, melvorD:Obsidian_Cape, melvorD:Amulet_of_Magic, melvorF:Silver_Diamond_Ring, Wind Blast and Safeguard, Mystic Lore. Those are component inputs, not the empty active equipment set in the timed overview. The stock and replenishment chain is not established. 
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Fishing: the action's area or its fish, junk and special roll chances are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Standard: Mystic Air Staff** ([state 654](./part-10.md#state-654); fresh; Standard; Auto Eat 3; HP level 37; combat 99, Magic 99, Prayer 99, Slayer 99; owned gear Air_Adept_Wizard_Hat Air_Adept_Wizard_Robes Air_Adept_Wizard_Bottoms Air_Adept_Wizard_Boots Paladin_Gloves Silver_Diamond_Ring Obsidian_Cape Amulet_of_Magic Mystic_Air_Staff; prayers Mystic_Lore Safeguard; spell WindBlast; course none; pet none; potion none; pair none; Volcanic clears 0; Air clears 0. All named gear is granted conditionally, not obtained by a claimed route. Bank supplies are limited to the named gear, ammunition, food, spell runes and named consumables; extra shop bank slots are purchased only as needed. Prayer points are granted; unlisted pets, Astrology and course boosts are removed.; strict idle configuration). Verified idle component: 3.5 min/clear on average, 17.15 clears/h, DR 22%, peak 147 HP, minimum Auto Eat floor 148 HP. Estimated 1897.16 food-healing HP, 59.98 runes and 169.32 prayer points/clear. guide 22% DR.
  - **Planner:** Timed roadmap complete; no settled dungeon-clear credit shown.
  - Conditional component probe forces magic, melvorD:Mystic_Air_Staff, melvorF:Air_Adept_Wizard_Hat, melvorF:Air_Adept_Wizard_Robes, melvorF:Air_Adept_Wizard_Bottoms, melvorF:Air_Adept_Wizard_Boots, melvorF:Paladin_Gloves, melvorD:Obsidian_Cape, melvorD:Amulet_of_Magic, melvorF:Silver_Diamond_Ring, Wind Blast and Safeguard, Mystic Lore. Those are component inputs, not the empty active equipment set in the timed overview. The stock and replenishment chain is not established. 
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Fishing: the action's area or its fish, junk and special roll chances are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Standard: Ranged** ([state 655](./part-10.md#state-655); fresh; Standard; Auto Eat 3; HP level 46; combat 99, Magic 99, Prayer 99, Slayer 99; owned gear Hard_Leather_Cowl Hard_Leather_Boots  Green_Dhide_Body_U Green_Dhide_Chaps_U Paladin_Gloves Amulet_of_Ranged Obsidian_Cape Silver_Diamond_Ring Yew_Shortbow Rune_Arrows; prayers Mystic_Lore Safeguard; spell none; course none; pet none; potion none; pair none; Volcanic clears 0; Air clears 0. All named gear is granted conditionally, not obtained by a claimed route. Bank supplies are limited to the named gear, ammunition, food, spell runes and named consumables; extra shop bank slots are purchased only as needed. Prayer points are granted; unlisted pets, Astrology and course boosts are removed.; strict idle configuration). Verified idle component: 3.88 min/clear on average, 15.47 clears/h, DR 10%, peak 184 HP, minimum Auto Eat floor 184 HP. Estimated 1389.22 food-healing HP, 0 runes and 239.56 prayer points/clear. guide 10% DR, guide 5.5 clears/h.
  - **Planner:** Timed roadmap complete; no settled dungeon-clear credit shown.
  - Conditional component probe forces ranged, melvorD:Yew_Shortbow, melvorD:Rune_Arrows, melvorF:Hard_Leather_Cowl, melvorD:Green_Dhide_Body_U, melvorD:Green_Dhide_Chaps_U, melvorF:Hard_Leather_Boots, melvorF:Paladin_Gloves, melvorD:Obsidian_Cape, melvorD:Amulet_of_Ranged, melvorF:Silver_Diamond_Ring, no spell and Safeguard, Mystic Lore. Those are component inputs, not the empty active equipment set in the timed overview. The stock and replenishment chain is not established. Food choice: Lobster.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Fishing: the action's area or its fish, junk and special roll chances are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Standard: Melee** ([state 656](./part-10.md#state-656); fresh; Standard; Auto Eat 3; HP level 38; combat 99, Magic 99, Prayer 99, Slayer 99; owned gear Adamant_Helmet_T_G Adamant_Platebody_T_G Adamant_Platelegs_T_G Adamant_Boots_T_G Adamant_Shield_T_G Adamant_Scimitar Silver_Diamond_Ring Paladin_Gloves Obsidian_Cape Amulet_of_Glory; prayers Improved_Reflexes Superhuman_Strength; spell none; course none; pet none; potion none; pair none; Volcanic clears 0; Air clears 0. All named gear is granted conditionally, not obtained by a claimed route. Bank supplies are limited to the named gear, ammunition, food, spell runes and named consumables; extra shop bank slots are purchased only as needed. Prayer points are granted; unlisted pets, Astrology and course boosts are removed.; strict idle configuration). Clear eligibility unsafe: Worst modeled incoming damage exceeds the Auto Eat threshold.. No repeat-clear rate established.
  - **Planner:** Timed roadmap complete; no settled dungeon-clear credit shown.
  - **safety:** unsafe: Worst modeled incoming damage exceeds the Auto Eat threshold.. A manual first clear cannot establish an idle farm.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Fishing: the action's area or its fish, junk and special roll chances are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="deep-sea-ship-guide--hardcore-idle"></a>

#### deep-sea-ship-guide:hardcore-idle

**Hardcore idle • Magic, Melee.** Wind Blast versus full Rune at the same HP.

**Inputs:** Conditional build: unspecified combat stats are set to 99; listed HP, modes, food, prayers, course, clears and gear are stated per variant. Gear is granted, not earned. Manual first clears do not establish repeat idle.

**Output:** Mode and prerequisites; actual selected kit, per-wave idle threshold and peak, clear time, food healing, prayer and rune usage; timed projection clear credit.. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight, evaluateDetailedDungeonClear; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab

<!-- evidence deep-sea-ship-guide:hardcore-idle 6ddaa65df0ebf6b5b0005c0cac40ef175e0378ab9b85fecec90d55e74bac7d31 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md § Combat Rate & Idle-Safety Formulas; combat-status-effects.md § Stun, Freeze and Sleep

- **Hardcore: Magic** ([state 657](./part-10.md#state-657); fresh; Hardcore; Auto Eat 3; HP level 38; combat 99, Magic 99, Prayer 99, Slayer 99; owned gear Air_Adept_Wizard_Hat Air_Adept_Wizard_Robes Air_Adept_Wizard_Bottoms Air_Adept_Wizard_Boots Magic_Wand_Powerful Silver_Diamond_Ring Adamant_Shield_T_G; prayers Mystic_Will Mystic_Lore; spell WindBlast; course none; pet none; potion none; pair none; Volcanic clears 0; Air clears 0. All named gear is granted conditionally, not obtained by a claimed route. Bank supplies are limited to the named gear, ammunition, food, spell runes and named consumables; extra shop bank slots are purchased only as needed. Prayer points are granted; unlisted pets, Astrology and course boosts are removed.; strict idle configuration). Verified idle component: 3.54 min/clear on average, 16.96 clears/h, DR 21%, peak 150 HP, minimum Auto Eat floor 152 HP. Estimated 1523.1 food-healing HP, 490.87 runes and 210.37 prayer points/clear. guide 21% DR, guide 12.5 clears/h.
  - **Planner:** Timed roadmap complete; no settled dungeon-clear credit shown.
  - Conditional component probe forces magic, melvorD:Magic_Wand_Powerful, melvorD:Adamant_Shield_T_G, melvorF:Air_Adept_Wizard_Hat, melvorF:Air_Adept_Wizard_Robes, melvorF:Air_Adept_Wizard_Bottoms, melvorF:Air_Adept_Wizard_Boots, melvorF:Silver_Diamond_Ring, Wind Blast and Mystic Lore, Mystic Will. Those are component inputs, not the empty active equipment set in the timed overview. The stock and replenishment chain is not established. 
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; The plain Potato reward or ordinary planting modifiers are not established; recheck them before projecting a harvest. Further Farming projection needs an unchanged setup and funded seed replacement; recheck after any gear, pet, pool-spending or plot change.; Woodcutting: the rate used by the action crossing Normal Tree mastery 10 is not verified.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Hardcore: Melee** ([state 658](./part-10.md#state-658); fresh; Hardcore; Auto Eat 3; HP level 38; combat 99, Magic 99, Prayer 99, Slayer 99; owned gear Rune_Helmet_T_G Rune_Platebody_T_G Rune_Platelegs_T_G Rune_Boots_T_G Rune_Shield_T_G Silver_Diamond_Ring Rune_Scimitar Rune_Gloves; prayers Improved_Reflexes Ultimate_Strength; spell none; course none; pet none; potion none; pair none; Volcanic clears 0; Air clears 0. All named gear is granted conditionally, not obtained by a claimed route. Bank supplies are limited to the named gear, ammunition, food, spell runes and named consumables; extra shop bank slots are purchased only as needed. Prayer points are granted; unlisted pets, Astrology and course boosts are removed.; strict idle configuration). Verified idle component: 4.47 min/clear on average, 13.43 clears/h, DR 26%, peak 150 HP, minimum Auto Eat floor 152 HP. Estimated 658.39 food-healing HP, 0 runes and 495.85 prayer points/clear. guide 26% DR, guide 4 clears/h.
  - **Planner:** Timed roadmap complete; no settled dungeon-clear credit shown.
  - Conditional component probe forces melee, melvorD:Rune_Scimitar, melvorD:Rune_Shield_T_G, melvorD:Rune_Helmet_T_G, melvorD:Rune_Platebody_T_G, melvorD:Rune_Platelegs_T_G, melvorD:Rune_Boots_T_G, melvorD:Rune_Gloves, melvorF:Silver_Diamond_Ring, no spell and Ultimate Strength, Improved Reflexes. Those are component inputs, not the empty active equipment set in the timed overview. The stock and replenishment chain is not established. 
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; The plain Potato reward or ordinary planting modifiers are not established; recheck them before projecting a harvest. Further Farming projection needs an unchanged setup and funded seed replacement; recheck after any gear, pet, pool-spending or plot change.; Woodcutting: the rate used by the action crossing Normal Tree mastery 10 is not verified.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="deep-sea-ship-guide--first-clear"></a>

#### deep-sea-ship-guide:first-clear

**Ancient Relics • manual first-clear branches.** Relics cap-30 Water Blast/Fire Bolt/Strike versus Adamant manual first clear; idling here is impractical.

**Inputs:** The snapshot is fixed and the source advice is a hypothesis, not verified mechanics.

**Output:** Current-save eligibility, comparable time, safety and upkeep where representable.. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight, evaluateDetailedDungeonClear; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab

<!-- evidence deep-sea-ship-guide:first-clear e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855 -->

**Evidence:** combat-and-drops-mechanics.md § Combat Rate & Idle-Safety Formulas; combat-status-effects.md § Stun, Freeze and Sleep

**Not modeled:** The source describes Ancient Relics combat caps, its special unlock order and manual eating. The Base Game save model cannot represent that mode or replay interruptible eating. Translate only complete builds to a separately declared Standard/Hardcore conditional setup; do not label it a faithful Relics run.

- **Excluded: Ancient Relics progression rules; Adventure.** Relic bonuses, cap increases, dungeon order imposed by caps and Adventure unlock prices do not apply to Standard/Hardcore. Reusable manual sets and explicitly shared idle sets are separate probes.

### [Bandit Base/Guide · revision 86354](https://wiki.melvoridle.com/index.php?title=Bandit_Base/Guide&oldid=86354)

[bandit-base-guide](../strategies/bandit-base-guide.md). Version not stated

<a id="bandit-base-guide--standard-idle"></a>

#### bandit-base-guide:standard-idle

**Standard idle • Magic, Melee, Ranged.** Wind Blast leads Adamant and Maple; check boss speed hazard independently.

**Inputs:** Conditional build: unspecified combat stats are set to 99; listed HP, modes, food, prayers, course, clears and gear are stated per variant. Gear is granted, not earned. Manual first clears do not establish repeat idle.

**Output:** Mode and prerequisites; actual selected kit, per-wave idle threshold and peak, clear time, food healing, prayer and rune usage; timed projection clear credit.. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight, evaluateDetailedDungeonClear; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab

<!-- evidence bandit-base-guide:standard-idle ab55c360206c8ed9ff5e055ffb6769a55be34e9a21413097407381991edc0192 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md § Combat Rate & Idle-Safety Formulas; combat-status-effects.md § Stun, Freeze and Sleep

- **Standard: Magic** ([state 659](./part-10.md#state-659); fresh; Standard; Auto Eat 3; HP level 36; combat 99, Magic 99, Prayer 99, Slayer 99; owned gear Air_Adept_Wizard_Hat Air_Adept_Wizard_Robes Air_Adept_Wizard_Bottoms Air_Adept_Wizard_Boots Magic_Wand_Powerful Silver_Diamond_Ring Amulet_of_Magic Mithril_Shield_T_G; prayers Mystic_Will Mystic_Lore; spell WindBlast; course none; pet none; potion none; pair none; Volcanic clears 0; Air clears 0. All named gear is granted conditionally, not obtained by a claimed route. Bank supplies are limited to the named gear, ammunition, food, spell runes and named consumables; extra shop bank slots are purchased only as needed. Prayer points are granted; unlisted pets, Astrology and course boosts are removed.; strict idle configuration). Clear eligibility unresolved: Auto Eat ordering within the reachable hit and damage-over-time sequence is unverified.. No repeat-clear rate established.
  - **Planner:** Timed roadmap complete; no settled dungeon-clear credit shown.
  - **coverage:** unresolved: Auto Eat ordering within the reachable hit and damage-over-time sequence is unverified.. A manual first clear cannot establish an idle farm.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Fishing: the action's area or its fish, junk and special roll chances are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Standard: Melee** ([state 660](./part-10.md#state-660); fresh; Standard; Auto Eat 3; HP level 32; combat 99, Magic 99, Prayer 99, Slayer 99; owned gear Adamant_Helmet_T_G Adamant_Platebody_T_G Adamant_Platelegs_T_G Adamant_Boots_T_G Adamant_Shield_T_G Adamant_Scimitar Silver_Diamond_Ring Amulet_of_Glory; prayers Improved_Reflexes Superhuman_Strength; spell none; course none; pet none; potion none; pair none; Volcanic clears 0; Air clears 0. All named gear is granted conditionally, not obtained by a claimed route. Bank supplies are limited to the named gear, ammunition, food, spell runes and named consumables; extra shop bank slots are purchased only as needed. Prayer points are granted; unlisted pets, Astrology and course boosts are removed.; strict idle configuration). Clear eligibility unresolved: Auto Eat ordering within the reachable hit and damage-over-time sequence is unverified.. No repeat-clear rate established.
  - **Planner:** Timed roadmap complete; no settled dungeon-clear credit shown.
  - **coverage:** unresolved: Auto Eat ordering within the reachable hit and damage-over-time sequence is unverified.. A manual first clear cannot establish an idle farm.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Fishing: the action's area or its fish, junk and special roll chances are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Standard: Ranged** ([state 661](./part-10.md#state-661); fresh; Standard; Auto Eat 3; HP level 36; combat 99, Magic 99, Prayer 99, Slayer 99; owned gear Adamant_Helmet_T_G Adamant_Platebody_T_G Adamant_Platelegs_T_G Adamant_Boots_T_G Amulet_of_Ranged Silver_Diamond_Ring Maple_Shortbow Adamant_Arrows; prayers Hawk_Eye Sharp_Eye; spell none; course none; pet none; potion none; pair none; Volcanic clears 0; Air clears 0. All named gear is granted conditionally, not obtained by a claimed route. Bank supplies are limited to the named gear, ammunition, food, spell runes and named consumables; extra shop bank slots are purchased only as needed. Prayer points are granted; unlisted pets, Astrology and course boosts are removed.; strict idle configuration). Clear eligibility unresolved: Auto Eat ordering within the reachable hit and damage-over-time sequence is unverified.. No repeat-clear rate established.
  - **Planner:** Timed roadmap complete; no settled dungeon-clear credit shown.
  - **coverage:** unresolved: Auto Eat ordering within the reachable hit and damage-over-time sequence is unverified.. A manual first clear cannot establish an idle farm.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Fishing: the action's area or its fish, junk and special roll chances are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="bandit-base-guide--hardcore-idle"></a>

#### bandit-base-guide:hardcore-idle

**Hardcore idle • Ranged, Magic, Melee.** Rune melee slightly leads the tied magic and ranged builds.

**Inputs:** Conditional build: unspecified combat stats are set to 99; listed HP, modes, food, prayers, course, clears and gear are stated per variant. Gear is granted, not earned. Manual first clears do not establish repeat idle.

**Output:** Mode and prerequisites; actual selected kit, per-wave idle threshold and peak, clear time, food healing, prayer and rune usage; timed projection clear credit.. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight, evaluateDetailedDungeonClear; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab

<!-- evidence bandit-base-guide:hardcore-idle ed9399dfaa4be7aa8ca17f1d282ab834195c419a1295ffaa641ae58d68130a71 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md § Combat Rate & Idle-Safety Formulas; combat-status-effects.md § Stun, Freeze and Sleep

- **Hardcore: Ranged** ([state 662](./part-10.md#state-662); fresh; Hardcore; Auto Eat 3; HP level 38; combat 99, Magic 99, Prayer 99, Slayer 99; owned gear Ice_Helmet Ice_Boots  Green_Dhide_Body_U Green_Dhide_Chaps_U Green_Dhide_Vambraces_U Silver_Diamond_Ring Yew_Shortbow Rune_Arrows; prayers Hawk_Eye Sharp_Eye; spell none; course none; pet none; potion none; pair none; Volcanic clears 0; Air clears 0. All named gear is granted conditionally, not obtained by a claimed route. Bank supplies are limited to the named gear, ammunition, food, spell runes and named consumables; extra shop bank slots are purchased only as needed. Prayer points are granted; unlisted pets, Astrology and course boosts are removed.; strict idle configuration). Clear eligibility unresolved: Auto Eat ordering within the reachable hit and damage-over-time sequence is unverified.. No repeat-clear rate established.
  - **Planner:** Timed roadmap complete; no settled dungeon-clear credit shown.
  - **coverage:** unresolved: Auto Eat ordering within the reachable hit and damage-over-time sequence is unverified.. A manual first clear cannot establish an idle farm.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; The plain Potato reward or ordinary planting modifiers are not established; recheck them before projecting a harvest. Further Farming projection needs an unchanged setup and funded seed replacement; recheck after any gear, pet, pool-spending or plot change.; Woodcutting: the rate used by the action crossing Normal Tree mastery 10 is not verified.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Hardcore: Magic** ([state 663](./part-10.md#state-663); fresh; Hardcore; Auto Eat 3; HP level 37; combat 99, Magic 99, Prayer 99, Slayer 99; owned gear Air_Adept_Wizard_Hat Air_Adept_Wizard_Robes Air_Adept_Wizard_Bottoms Air_Adept_Wizard_Boots Magic_Wand_Powerful Silver_Diamond_Ring Rune_Shield_T_G; prayers Mystic_Will Mystic_Lore; spell WindBlast; course none; pet none; potion none; pair none; Volcanic clears 0; Air clears 0. All named gear is granted conditionally, not obtained by a claimed route. Bank supplies are limited to the named gear, ammunition, food, spell runes and named consumables; extra shop bank slots are purchased only as needed. Prayer points are granted; unlisted pets, Astrology and course boosts are removed.; strict idle configuration). Clear eligibility unresolved: Auto Eat ordering within the reachable hit and damage-over-time sequence is unverified.. No repeat-clear rate established.
  - **Planner:** Timed roadmap complete; no settled dungeon-clear credit shown.
  - **coverage:** unresolved: Auto Eat ordering within the reachable hit and damage-over-time sequence is unverified.. A manual first clear cannot establish an idle farm.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; The plain Potato reward or ordinary planting modifiers are not established; recheck them before projecting a harvest. Further Farming projection needs an unchanged setup and funded seed replacement; recheck after any gear, pet, pool-spending or plot change.; Woodcutting: the rate used by the action crossing Normal Tree mastery 10 is not verified.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Hardcore: Melee** ([state 664](./part-10.md#state-664); fresh; Hardcore; Auto Eat 3; HP level 30; combat 99, Magic 99, Prayer 99, Slayer 99; owned gear Rune_Helmet_T_G Rune_Platebody_T_G Rune_Platelegs_T_G Rune_Boots_T_G Rune_Shield_T_G Silver_Diamond_Ring Rune_Scimitar Rune_Gloves; prayers Improved_Reflexes Ultimate_Strength; spell none; course none; pet none; potion none; pair none; Volcanic clears 0; Air clears 0. All named gear is granted conditionally, not obtained by a claimed route. Bank supplies are limited to the named gear, ammunition, food, spell runes and named consumables; extra shop bank slots are purchased only as needed. Prayer points are granted; unlisted pets, Astrology and course boosts are removed.; strict idle configuration). Clear eligibility unresolved: Auto Eat ordering within the reachable hit and damage-over-time sequence is unverified.. No repeat-clear rate established.
  - **Planner:** Timed roadmap complete; no settled dungeon-clear credit shown.
  - **coverage:** unresolved: Auto Eat ordering within the reachable hit and damage-over-time sequence is unverified.. A manual first clear cannot establish an idle farm.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; The plain Potato reward or ordinary planting modifiers are not established; recheck them before projecting a harvest. Further Farming projection needs an unchanged setup and funded seed replacement; recheck after any gear, pet, pool-spending or plot change.; Woodcutting: the rate used by the action crossing Normal Tree mastery 10 is not verified.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="bandit-base-guide--first-clear"></a>

#### bandit-base-guide:first-clear

**Ancient Relics • manual first-clear branches.** Relics cap-35 matching Earth/Fire spells, Adamant melee or rapid Willow ranged; Bandit Leader can accelerate attacks.

**Inputs:** The snapshot is fixed and the source advice is a hypothesis, not verified mechanics.

**Output:** Current-save eligibility, comparable time, safety and upkeep where representable.. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight, evaluateDetailedDungeonClear; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab

<!-- evidence bandit-base-guide:first-clear e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855 -->

**Evidence:** combat-and-drops-mechanics.md § Combat Rate & Idle-Safety Formulas; combat-status-effects.md § Stun, Freeze and Sleep

**Not modeled:** The source describes Ancient Relics combat caps, its special unlock order and manual eating. The Base Game save model cannot represent that mode or replay interruptible eating. Translate only complete builds to a separately declared Standard/Hardcore conditional setup; do not label it a faithful Relics run.

- **Excluded: Ancient Relics progression rules; Adventure.** Relic bonuses, cap increases, dungeon order imposed by caps and Adventure unlock prices do not apply to Standard/Hardcore. Reusable manual sets and explicitly shared idle sets are separate probes.

### [Hall of Wizards/Guide · revision 86355](https://wiki.melvoridle.com/index.php?title=Hall_of_Wizards/Guide&oldid=86355)

[hall-of-wizards-guide](../strategies/hall-of-wizards-guide.md). Version not stated

<a id="hall-of-wizards-guide--standard-idle"></a>

#### hall-of-wizards-guide:standard-idle

**Standard idle • Magic, Melee, Ranged.** Yew and Adamant Arrows ahead of melee and magic.

**Inputs:** Conditional build: unspecified combat stats are set to 99; listed HP, modes, food, prayers, course, clears and gear are stated per variant. Gear is granted, not earned. Manual first clears do not establish repeat idle.

**Output:** Mode and prerequisites; actual selected kit, per-wave idle threshold and peak, clear time, food healing, prayer and rune usage; timed projection clear credit.. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight, evaluateDetailedDungeonClear; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab

<!-- evidence hall-of-wizards-guide:standard-idle 12fb9bf7e985b39930029dbe7140b3561e0646aaf89b36c7f3f0592cc2eff01b -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md § Combat Rate & Idle-Safety Formulas; combat-status-effects.md § Stun, Freeze and Sleep

- **Standard: Magic** ([state 665](./part-10.md#state-665); fresh; Standard; Auto Eat 3; HP level 42; combat 99, Magic 99, Prayer 99, Slayer 99; owned gear Air_Adept_Wizard_Hat Air_Adept_Wizard_Robes Air_Adept_Wizard_Bottoms Air_Adept_Wizard_Boots Magic_Wand_Powerful Silver_Diamond_Ring Adamant_Shield_T_G Amulet_of_Magic; prayers Mystic_Will Mystic_Lore; spell WindBlast; course none; pet none; potion none; pair none; Volcanic clears 0; Air clears 0. All named gear is granted conditionally, not obtained by a claimed route. Bank supplies are limited to the named gear, ammunition, food, spell runes and named consumables; extra shop bank slots are purchased only as needed. Prayer points are granted; unlisted pets, Astrology and course boosts are removed.; strict idle configuration). Verified idle component: 4.76 min/clear on average, 12.62 clears/h, DR 21%, peak 165 HP, minimum Auto Eat floor 168 HP. Estimated 2975.98 food-healing HP, 695.58 runes and 298.11 prayer points/clear. guide 21% DR, guide 5.5 clears/h.
  - **Planner:** Timed roadmap complete; no settled dungeon-clear credit shown.
  - Conditional component probe forces magic, melvorD:Magic_Wand_Powerful, melvorD:Adamant_Shield_T_G, melvorF:Air_Adept_Wizard_Hat, melvorF:Air_Adept_Wizard_Robes, melvorF:Air_Adept_Wizard_Bottoms, melvorF:Air_Adept_Wizard_Boots, melvorD:Amulet_of_Magic, melvorF:Silver_Diamond_Ring, Wind Blast and Mystic Lore, Mystic Will. Those are component inputs, not the empty active equipment set in the timed overview. The stock and replenishment chain is not established. 
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Fishing: the action's area or its fish, junk and special roll chances are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Standard: Melee** ([state 666](./part-10.md#state-666); fresh; Standard; Auto Eat 3; HP level 44; combat 99, Magic 99, Prayer 99, Slayer 99; owned gear Adamant_Helmet_T_G Adamant_Platebody_T_G Adamant_Platelegs_T_G Adamant_Boots_T_G Adamant_Shield_T_G Adamant_Scimitar Silver_Diamond_Ring Adamant_Gloves Amulet_of_Glory; prayers Improved_Reflexes Superhuman_Strength; spell none; course none; pet none; potion none; pair none; Volcanic clears 0; Air clears 0. All named gear is granted conditionally, not obtained by a claimed route. Bank supplies are limited to the named gear, ammunition, food, spell runes and named consumables; extra shop bank slots are purchased only as needed. Prayer points are granted; unlisted pets, Astrology and course boosts are removed.; strict idle configuration). Verified idle component: 3.28 min/clear on average, 18.32 clears/h, DR 21%, peak 176 HP, minimum Auto Eat floor 176 HP. Estimated 3753.07 food-healing HP, 0 runes and 282.54 prayer points/clear. guide 21% DR, guide 7.5 clears/h.
  - **Planner:** Timed roadmap complete; no settled dungeon-clear credit shown.
  - Conditional component probe forces melee, melvorD:Adamant_Scimitar, melvorD:Adamant_Shield_T_G, melvorD:Adamant_Helmet_T_G, melvorD:Adamant_Platebody_T_G, melvorD:Adamant_Platelegs_T_G, melvorD:Adamant_Boots_T_G, melvorD:Adamant_Gloves, melvorD:Amulet_of_Glory, melvorF:Silver_Diamond_Ring, no spell and Superhuman Strength, Improved Reflexes. Those are component inputs, not the empty active equipment set in the timed overview. The stock and replenishment chain is not established. 
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Fishing: the action's area or its fish, junk and special roll chances are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Standard: Ranged** ([state 667](./part-10.md#state-667); fresh; Standard; Auto Eat 3; HP level 43; combat 99, Magic 99, Prayer 99, Slayer 99; owned gear Adamant_Helmet_T_G Adamant_Boots_T_G  Green_Dhide_Body_U Green_Dhide_Chaps_U Green_Dhide_Vambraces_U Amulet_of_Ranged Silver_Diamond_Ring Yew_Shortbow Adamant_Arrows; prayers Hawk_Eye Sharp_Eye; spell none; course none; pet none; potion none; pair none; Volcanic clears 0; Air clears 0. All named gear is granted conditionally, not obtained by a claimed route. Bank supplies are limited to the named gear, ammunition, food, spell runes and named consumables; extra shop bank slots are purchased only as needed. Prayer points are granted; unlisted pets, Astrology and course boosts are removed.; strict idle configuration). Verified idle component: 2.44 min/clear on average, 24.55 clears/h, DR 15%, peak 170 HP, minimum Auto Eat floor 172 HP. Estimated 1751.7 food-healing HP, 0 runes and 163.18 prayer points/clear. guide 15% DR, guide 11 clears/h.
  - **Planner:** Timed roadmap complete; no settled dungeon-clear credit shown.
  - Conditional component probe forces ranged, melvorD:Yew_Shortbow, melvorD:Adamant_Arrows, melvorD:Adamant_Helmet_T_G, melvorD:Green_Dhide_Body_U, melvorD:Green_Dhide_Chaps_U, melvorD:Adamant_Boots_T_G, melvorD:Green_Dhide_Vambraces_U, melvorD:Amulet_of_Ranged, melvorF:Silver_Diamond_Ring, no spell and Hawk Eye, Sharp Eye. Those are component inputs, not the empty active equipment set in the timed overview. The stock and replenishment chain is not established. 
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Fishing: the action's area or its fish, junk and special roll chances are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="hall-of-wizards-guide--hardcore-idle"></a>

#### hall-of-wizards-guide:hardcore-idle

**Hardcore idle • Ranged, Magic, Melee.** Preserve the unusual Rune melee Potatoes, Mystic Lore and Mystic Will combination.

**Inputs:** Conditional build: unspecified combat stats are set to 99; listed HP, modes, food, prayers, course, clears and gear are stated per variant. Gear is granted, not earned. Manual first clears do not establish repeat idle.

**Output:** Mode and prerequisites; actual selected kit, per-wave idle threshold and peak, clear time, food healing, prayer and rune usage; timed projection clear credit.. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight, evaluateDetailedDungeonClear; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab

<!-- evidence hall-of-wizards-guide:hardcore-idle 6eaff328e8f78cdfe3a5539a272c417665025ac965943729b02b924d394b9c63 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md § Combat Rate & Idle-Safety Formulas; combat-status-effects.md § Stun, Freeze and Sleep

- **Hardcore: Ranged** ([state 668](./part-10.md#state-668); fresh; Hardcore; Auto Eat 3; HP level 44; combat 99, Magic 99, Prayer 99, Slayer 99; owned gear Ice_Helmet Ice_Boots  Green_Dhide_Body_U Green_Dhide_Chaps_U Green_Dhide_Vambraces_U Silver_Diamond_Ring Yew_Shortbow Rune_Arrows; prayers Hawk_Eye Sharp_Eye; spell none; course none; pet none; potion none; pair none; Volcanic clears 0; Air clears 0. All named gear is granted conditionally, not obtained by a claimed route. Bank supplies are limited to the named gear, ammunition, food, spell runes and named consumables; extra shop bank slots are purchased only as needed. Prayer points are granted; unlisted pets, Astrology and course boosts are removed.; strict idle configuration). Verified idle component: 2.22 min/clear on average, 27.04 clears/h, DR 13%, peak 175 HP, minimum Auto Eat floor 176 HP. Estimated 1653.95 food-healing HP, 0 runes and 144.73 prayer points/clear. guide 13% DR, guide 12 clears/h.
  - **Planner:** Timed roadmap complete; no settled dungeon-clear credit shown.
  - Conditional component probe forces ranged, melvorD:Yew_Shortbow, melvorD:Rune_Arrows, melvorD:Ice_Helmet, melvorD:Green_Dhide_Body_U, melvorD:Green_Dhide_Chaps_U, melvorD:Ice_Boots, melvorD:Green_Dhide_Vambraces_U, melvorF:Silver_Diamond_Ring, no spell and Hawk Eye, Sharp Eye. Those are component inputs, not the empty active equipment set in the timed overview. The stock and replenishment chain is not established. 
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; The plain Potato reward or ordinary planting modifiers are not established; recheck them before projecting a harvest. Further Farming projection needs an unchanged setup and funded seed replacement; recheck after any gear, pet, pool-spending or plot change.; Woodcutting: the rate used by the action crossing Normal Tree mastery 10 is not verified.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Hardcore: Magic** ([state 669](./part-10.md#state-669); fresh; Hardcore; Auto Eat 3; HP level 42; combat 99, Magic 99, Prayer 99, Slayer 99; owned gear Air_Adept_Wizard_Hat Air_Adept_Wizard_Robes Air_Adept_Wizard_Bottoms Air_Adept_Wizard_Boots Magic_Wand_Powerful Silver_Diamond_Ring Adamant_Shield_T_G; prayers Mystic_Will Mystic_Lore; spell WindBlast; course none; pet none; potion none; pair none; Volcanic clears 0; Air clears 0. All named gear is granted conditionally, not obtained by a claimed route. Bank supplies are limited to the named gear, ammunition, food, spell runes and named consumables; extra shop bank slots are purchased only as needed. Prayer points are granted; unlisted pets, Astrology and course boosts are removed.; strict idle configuration). Verified idle component: 5.06 min/clear on average, 11.86 clears/h, DR 21%, peak 165 HP, minimum Auto Eat floor 168 HP. Estimated 3588.06 food-healing HP, 744.83 runes and 319.21 prayer points/clear. guide 21% DR, guide 5 clears/h.
  - **Planner:** Timed roadmap complete; no settled dungeon-clear credit shown.
  - Conditional component probe forces magic, melvorD:Magic_Wand_Powerful, melvorD:Adamant_Shield_T_G, melvorF:Air_Adept_Wizard_Hat, melvorF:Air_Adept_Wizard_Robes, melvorF:Air_Adept_Wizard_Bottoms, melvorF:Air_Adept_Wizard_Boots, melvorF:Silver_Diamond_Ring, Wind Blast and Mystic Lore, Mystic Will. Those are component inputs, not the empty active equipment set in the timed overview. The stock and replenishment chain is not established. 
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; The plain Potato reward or ordinary planting modifiers are not established; recheck them before projecting a harvest. Further Farming projection needs an unchanged setup and funded seed replacement; recheck after any gear, pet, pool-spending or plot change.; Woodcutting: the rate used by the action crossing Normal Tree mastery 10 is not verified.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Hardcore: Melee** ([state 670](./part-10.md#state-670); fresh; Hardcore; Auto Eat 3; HP level 45; combat 99, Magic 99, Prayer 99, Slayer 99; owned gear Rune_Helmet_T_G Rune_Platebody_T_G Rune_Platelegs_T_G Rune_Boots_T_G Rune_Shield_T_G Silver_Diamond_Ring Rune_Scimitar Paladin_Gloves; prayers Mystic_Will Mystic_Lore; spell none; course none; pet none; potion none; pair none; Volcanic clears 0; Air clears 0. All named gear is granted conditionally, not obtained by a claimed route. Bank supplies are limited to the named gear, ammunition, food, spell runes and named consumables; extra shop bank slots are purchased only as needed. Prayer points are granted; unlisted pets, Astrology and course boosts are removed.; strict idle configuration). Verified idle component: 3.71 min/clear on average, 16.16 clears/h, DR 30%, peak 178 HP, minimum Auto Eat floor 180 HP. Estimated 4256.63 food-healing HP, 0 runes and 244.77 prayer points/clear. guide 30% DR, guide 6 clears/h.
  - **Planner:** Timed roadmap complete; no settled dungeon-clear credit shown.
  - Conditional component probe forces melee, melvorD:Rune_Scimitar, melvorD:Rune_Shield_T_G, melvorD:Rune_Helmet_T_G, melvorD:Rune_Platebody_T_G, melvorD:Rune_Platelegs_T_G, melvorD:Rune_Boots_T_G, melvorF:Paladin_Gloves, melvorF:Silver_Diamond_Ring, no spell and Mystic Lore, Mystic Will. Those are component inputs, not the empty active equipment set in the timed overview. The stock and replenishment chain is not established. Food choice: Potatoes.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; The plain Potato reward or ordinary planting modifiers are not established; recheck them before projecting a harvest. Further Farming projection needs an unchanged setup and funded seed replacement; recheck after any gear, pet, pool-spending or plot change.; Woodcutting: the rate used by the action crossing Normal Tree mastery 10 is not verified.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="hall-of-wizards-guide--first-clear"></a>

#### hall-of-wizards-guide:first-clear

**Ancient Relics • manual first-clear branches.** Relics cap-40 Water/Fire spells versus Adamant/Rune Shield and rapid Willow ranged, all manual.

**Inputs:** The snapshot is fixed and the source advice is a hypothesis, not verified mechanics.

**Output:** Current-save eligibility, comparable time, safety and upkeep where representable.. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight, evaluateDetailedDungeonClear; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab

<!-- evidence hall-of-wizards-guide:first-clear e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855 -->

**Evidence:** combat-and-drops-mechanics.md § Combat Rate & Idle-Safety Formulas; combat-status-effects.md § Stun, Freeze and Sleep

**Not modeled:** The source describes Ancient Relics combat caps, its special unlock order and manual eating. The Base Game save model cannot represent that mode or replay interruptible eating. Translate only complete builds to a separately declared Standard/Hardcore conditional setup; do not label it a faithful Relics run.

- **Excluded: Ancient Relics progression rules; Adventure.** Relic bonuses, cap increases, dungeon order imposed by caps and Adventure unlock prices do not apply to Standard/Hardcore. Reusable manual sets and explicitly shared idle sets are separate probes.

### [Miolite Caves/Guide · revision 86357](https://wiki.melvoridle.com/index.php?title=Miolite_Caves/Guide&oldid=86357)

[miolite-caves-guide](../strategies/miolite-caves-guide.md). Version not stated

<a id="miolite-caves-guide--standard-idle"></a>

#### miolite-caves-guide:standard-idle

**Standard idle • Ice Shortbow, Yew alternative, Ice synergy, Water Blast, Rune, Rune synergy.** Prefer Ranged (14% gear plus Safeguard); Yew slightly slower. Compare melee disadvantage and summon trade.

**Inputs:** Conditional build: unspecified combat stats are set to 99; listed HP, modes, food, prayers, course, clears and gear are stated per variant. Gear is granted, not earned. Manual first clears do not establish repeat idle.

**Output:** Mode and prerequisites; actual selected kit, per-wave idle threshold and peak, clear time, food healing, prayer and rune usage; timed projection clear credit.. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight, evaluateDetailedDungeonClear; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab

<!-- evidence miolite-caves-guide:standard-idle 77d3f1471e2e5fc508ddfeb765cf6bd57982fc9aac2f64f81ee8e80713f71ea4 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md § Combat Rate & Idle-Safety Formulas; combat-status-effects.md § Stun, Freeze and Sleep

- **Standard: Ice Shortbow** ([state 671](./part-10.md#state-671); fresh; Standard; Auto Eat 3; HP level 41; combat 99, Magic 99, Prayer 99, Slayer 99; owned gear Ice_Helmet Ice_Boots  Green_Dhide_Body_U Green_Dhide_Chaps_U Green_Dhide_Vambraces_U Silver_Diamond_Ring Ice_Shortbow Rune_Arrows Obsidian_Cape Elite_Amulet_of_Ranged; prayers Hawk_Eye Safeguard; spell none; course none; pet none; potion none; pair none; Volcanic clears 0; Air clears 0. All named gear is granted conditionally, not obtained by a claimed route. Bank supplies are limited to the named gear, ammunition, food, spell runes and named consumables; extra shop bank slots are purchased only as needed. Prayer points are granted; unlisted pets, Astrology and course boosts are removed.; strict idle configuration). Clear eligibility unresolved: Drowsy timing and fight-long resource use are unverified.; unresolved: A hit during Sleep could exceed the safe damage limit. Attack and wake order is unverified.. No repeat-clear rate established.
  - **Planner:** Timed roadmap complete; no settled dungeon-clear credit shown.
  - **coverage:** unresolved: Drowsy timing and fight-long resource use are unverified.; unresolved: A hit during Sleep could exceed the safe damage limit. Attack and wake order is unverified.. A manual first clear cannot establish an idle farm.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Fishing: the action's area or its fish, junk and special roll chances are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Standard: Yew alternative** ([state 672](./part-10.md#state-672); fresh; Standard; Auto Eat 3; HP level 41; combat 99, Magic 99, Prayer 99, Slayer 99; owned gear Ice_Helmet Ice_Boots  Green_Dhide_Body_U Green_Dhide_Chaps_U Green_Dhide_Vambraces_U Silver_Diamond_Ring Yew_Shortbow Rune_Arrows Obsidian_Cape Elite_Amulet_of_Ranged; prayers Hawk_Eye Safeguard; spell none; course none; pet none; potion none; pair none; Volcanic clears 0; Air clears 0. All named gear is granted conditionally, not obtained by a claimed route. Bank supplies are limited to the named gear, ammunition, food, spell runes and named consumables; extra shop bank slots are purchased only as needed. Prayer points are granted; unlisted pets, Astrology and course boosts are removed.; strict idle configuration). Clear eligibility unresolved: Drowsy timing and fight-long resource use are unverified.; unresolved: A hit during Sleep could exceed the safe damage limit. Attack and wake order is unverified.. No repeat-clear rate established.
  - **Planner:** Timed roadmap complete; no settled dungeon-clear credit shown.
  - **coverage:** unresolved: Drowsy timing and fight-long resource use are unverified.; unresolved: A hit during Sleep could exceed the safe damage limit. Attack and wake order is unverified.. A manual first clear cannot establish an idle farm.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Fishing: the action's area or its fish, junk and special roll chances are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Standard: Ice synergy** ([state 673](./part-10.md#state-673); fresh; Standard; Auto Eat 3; HP level 41; combat 99, Magic 99, Prayer 99, Slayer 99; owned gear Ice_Helmet Ice_Boots  Green_Dhide_Body_U Green_Dhide_Chaps_U Green_Dhide_Vambraces_U Silver_Diamond_Ring Ice_Shortbow Rune_Arrows Obsidian_Cape Elite_Amulet_of_Ranged; prayers Hawk_Eye Safeguard; spell none; course none; pet none; potion none; pair Occultist + Centaur; Volcanic clears 0; Air clears 0. All named gear is granted conditionally, not obtained by a claimed route. Bank supplies are limited to the named gear, ammunition, food, spell runes and named consumables; extra shop bank slots are purchased only as needed. Prayer points are granted; unlisted pets, Astrology and course boosts are removed.; strict idle configuration). Clear eligibility unresolved: named setup is incomplete. No repeat-clear rate established.
  - **Planner:** Timed roadmap complete; no settled dungeon-clear credit shown.
  - **coverage:** The named familiar pair or other requested effect is not represented; do not certify the substituted setup.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Fishing: the action's area or its fish, junk and special roll chances are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Standard: Water Blast** ([state 674](./part-10.md#state-674); fresh; Standard; Auto Eat 3; HP level 41; combat 99, Magic 99, Prayer 99, Slayer 99; owned gear Water_Adept_Wizard_Hat Water_Adept_Wizard_Robes Water_Adept_Wizard_Bottoms Water_Adept_Wizard_Boots Paladin_Gloves Silver_Diamond_Ring Obsidian_Cape Elite_Amulet_of_Magic Magic_Wand_Powerful Book_of_Eli; prayers Mystic_Will Mystic_Lore; spell WaterBlast; course none; pet none; potion none; pair none; Volcanic clears 0; Air clears 0. All named gear is granted conditionally, not obtained by a claimed route. Bank supplies are limited to the named gear, ammunition, food, spell runes and named consumables; extra shop bank slots are purchased only as needed. Prayer points are granted; unlisted pets, Astrology and course boosts are removed.; strict idle configuration). Clear eligibility unresolved: named setup is incomplete. No repeat-clear rate established.
  - **Planner:** Timed roadmap complete; no settled dungeon-clear credit shown.
  - **coverage:** The named familiar pair or other requested effect is not represented; do not certify the substituted setup.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Fishing: the action's area or its fish, junk and special roll chances are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Standard: Rune** ([state 675](./part-10.md#state-675); fresh; Standard; Auto Eat 3; HP level 42; combat 99, Magic 99, Prayer 99, Slayer 99; owned gear Rune_Helmet_T_G Rune_Platebody_T_G Rune_Platelegs_T_G Rune_Boots_T_G Rune_Shield_T_G Silver_Diamond_Ring Rune_Scimitar Paladin_Gloves Obsidian_Cape Elite_Amulet_of_Defence; prayers Improved_Reflexes Ultimate_Strength; spell none; course none; pet none; potion none; pair none; Volcanic clears 0; Air clears 0. All named gear is granted conditionally, not obtained by a claimed route. Bank supplies are limited to the named gear, ammunition, food, spell runes and named consumables; extra shop bank slots are purchased only as needed. Prayer points are granted; unlisted pets, Astrology and course boosts are removed.; strict idle configuration). Clear eligibility unresolved: Drowsy timing and fight-long resource use are unverified.; unresolved: A hit during Sleep could exceed the safe damage limit. Attack and wake order is unverified.. No repeat-clear rate established.
  - **Planner:** Timed roadmap complete; no settled dungeon-clear credit shown.
  - **coverage:** unresolved: Drowsy timing and fight-long resource use are unverified.; unresolved: A hit during Sleep could exceed the safe damage limit. Attack and wake order is unverified.. A manual first clear cannot establish an idle farm.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Fishing: the action's area or its fish, junk and special roll chances are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Standard: Rune synergy** ([state 676](./part-10.md#state-676); fresh; Standard; Auto Eat 3; HP level 42; combat 99, Magic 99, Prayer 99, Slayer 99; owned gear Rune_Helmet_T_G Rune_Platebody_T_G Rune_Platelegs_T_G Rune_Boots_T_G Rune_Shield_T_G Silver_Diamond_Ring Rune_Scimitar Paladin_Gloves Obsidian_Cape Elite_Amulet_of_Defence; prayers Improved_Reflexes Ultimate_Strength; spell none; course none; pet none; potion none; pair Occultist + Minotaur; Volcanic clears 0; Air clears 0. All named gear is granted conditionally, not obtained by a claimed route. Bank supplies are limited to the named gear, ammunition, food, spell runes and named consumables; extra shop bank slots are purchased only as needed. Prayer points are granted; unlisted pets, Astrology and course boosts are removed.; strict idle configuration). Clear eligibility unresolved: named setup is incomplete. No repeat-clear rate established.
  - **Planner:** Timed roadmap complete; no settled dungeon-clear credit shown.
  - **coverage:** The named familiar pair or other requested effect is not represented; do not certify the substituted setup.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Fishing: the action's area or its fish, junk and special roll chances are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="miolite-caves-guide--hardcore-idle"></a>

#### miolite-caves-guide:hardcore-idle

**Hardcore idle • Magic, Melee.** Wind Wave versus Rune.

**Inputs:** Conditional build: unspecified combat stats are set to 99; listed HP, modes, food, prayers, course, clears and gear are stated per variant. Gear is granted, not earned. Manual first clears do not establish repeat idle.

**Output:** Mode and prerequisites; actual selected kit, per-wave idle threshold and peak, clear time, food healing, prayer and rune usage; timed projection clear credit.. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight, evaluateDetailedDungeonClear; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab

<!-- evidence miolite-caves-guide:hardcore-idle ee1d98cae182c324f17125851ef36a85598d8e0cbe3b5e337f9aa47ff3f67f95 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md § Combat Rate & Idle-Safety Formulas; combat-status-effects.md § Stun, Freeze and Sleep

- **Hardcore: Magic** ([state 677](./part-10.md#state-677); fresh; Hardcore; Auto Eat 3; HP level 37; combat 99, Magic 99, Prayer 99, Slayer 99; owned gear Air_Adept_Wizard_Hat Air_Adept_Wizard_Robes Air_Adept_Wizard_Bottoms Air_Adept_Wizard_Boots Magic_Wand_Powerful Silver_Diamond_Ring Paladin_Gloves Rune_Shield_T_G; prayers Mystic_Will Mystic_Lore; spell WindWave; course none; pet none; potion none; pair none; Volcanic clears 0; Air clears 0. All named gear is granted conditionally, not obtained by a claimed route. Bank supplies are limited to the named gear, ammunition, food, spell runes and named consumables; extra shop bank slots are purchased only as needed. Prayer points are granted; unlisted pets, Astrology and course boosts are removed.; strict idle configuration). Clear eligibility unresolved: Drowsy timing and fight-long resource use are unverified.. No repeat-clear rate established.
  - **Planner:** Timed roadmap complete; no settled dungeon-clear credit shown.
  - **coverage:** unresolved: Drowsy timing and fight-long resource use are unverified.. A manual first clear cannot establish an idle farm.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; The plain Potato reward or ordinary planting modifiers are not established; recheck them before projecting a harvest. Further Farming projection needs an unchanged setup and funded seed replacement; recheck after any gear, pet, pool-spending or plot change.; Woodcutting: the rate used by the action crossing Normal Tree mastery 10 is not verified.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Hardcore: Melee** ([state 678](./part-10.md#state-678); fresh; Hardcore; Auto Eat 3; HP level 43; combat 99, Magic 99, Prayer 99, Slayer 99; owned gear Rune_Helmet_T_G Rune_Platebody_T_G Rune_Platelegs_T_G Rune_Boots_T_G Rune_Shield_T_G Silver_Diamond_Ring Rune_Scimitar Paladin_Gloves; prayers Improved_Reflexes Ultimate_Strength; spell none; course none; pet none; potion none; pair none; Volcanic clears 0; Air clears 0. All named gear is granted conditionally, not obtained by a claimed route. Bank supplies are limited to the named gear, ammunition, food, spell runes and named consumables; extra shop bank slots are purchased only as needed. Prayer points are granted; unlisted pets, Astrology and course boosts are removed.; strict idle configuration). Clear eligibility unresolved: Drowsy timing and fight-long resource use are unverified.; unresolved: A hit during Sleep could exceed the safe damage limit. Attack and wake order is unverified.. No repeat-clear rate established.
  - **Planner:** Timed roadmap complete; no settled dungeon-clear credit shown.
  - **coverage:** unresolved: Drowsy timing and fight-long resource use are unverified.; unresolved: A hit during Sleep could exceed the safe damage limit. Attack and wake order is unverified.. A manual first clear cannot establish an idle farm.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; The plain Potato reward or ordinary planting modifiers are not established; recheck them before projecting a harvest. Further Farming projection needs an unchanged setup and funded seed replacement; recheck after any gear, pet, pool-spending or plot change.; Woodcutting: the rate used by the action crossing Normal Tree mastery 10 is not verified.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="miolite-caves-guide--first-clear"></a>

#### miolite-caves-guide:first-clear

**Ancient Relics • manual first-clear branches.** Relics cap-45 Earth/Fire versus Adamant and Green D-hide ranged; skip until Slayer cap 40 is available.

**Inputs:** The snapshot is fixed and the source advice is a hypothesis, not verified mechanics.

**Output:** Current-save eligibility, comparable time, safety and upkeep where representable.. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight, evaluateDetailedDungeonClear; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab

<!-- evidence miolite-caves-guide:first-clear e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855 -->

**Evidence:** combat-and-drops-mechanics.md § Combat Rate & Idle-Safety Formulas; combat-status-effects.md § Stun, Freeze and Sleep

**Not modeled:** The source describes Ancient Relics combat caps, its special unlock order and manual eating. The Base Game save model cannot represent that mode or replay interruptible eating. Translate only complete builds to a separately declared Standard/Hardcore conditional setup; do not label it a faithful Relics run.

- **Excluded: Ancient Relics progression rules; Adventure.** Relic bonuses, cap increases, dungeon order imposed by caps and Adventure unlock prices do not apply to Standard/Hardcore. Reusable manual sets and explicitly shared idle sets are separate probes.

### [Dragons Den/Guide · revision 86358](https://wiki.melvoridle.com/index.php?title=Dragons_Den/Guide&oldid=86358)

[dragons-den-guide](../strategies/dragons-den-guide.md). Version not stated

<a id="dragons-den-guide--standard-idle"></a>

#### dragons-den-guide:standard-idle

**Standard idle • Earth Surge HP 73, Earth Surge Agility, Finn, Leonardo, Sunset_Rapier, Ancient_Claw, Rune upgrade.** Agility and pets change Magic thresholds; Rune substitutes for Adamant in the melee route.

**Inputs:** Conditional build: unspecified combat stats are set to 99; listed HP, modes, food, prayers, course, clears and gear are stated per variant. Gear is granted, not earned. Manual first clears do not establish repeat idle.

**Output:** Mode and prerequisites; actual selected kit, per-wave idle threshold and peak, clear time, food healing, prayer and rune usage; timed projection clear credit.. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight, evaluateDetailedDungeonClear; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab

<!-- evidence dragons-den-guide:standard-idle 17df3269191f7280cbc25130cf1fa38d278c1b34f71d25e25e37c21488e5c178 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Before correction (separate measurement):** The Standard Sunset Rapier overview exhausted the Node heap before returning advice. An isolated run reached 915 MB of used heap during pet search. This was a supply-search failure, not a measured kill time or a game rule. Use the phase status below to distinguish a completed comparison from a budget cutoff.

**Evidence:** combat-and-drops-mechanics.md § Combat Rate & Idle-Safety Formulas; combat-status-effects.md § Stun, Freeze and Sleep

- **Standard: Earth Surge HP 73** ([state 679](./part-10.md#state-679); fresh; Standard; Auto Eat 3; HP level 73; combat 99, Magic 99, Prayer 99, Slayer 99; owned gear Earth_Adept_Wizard_Hat Earth_Adept_Wizard_Robes Earth_Adept_Wizard_Bottoms Earth_Adept_Wizard_Boots Paladin_Gloves Silver_Diamond_Ring Elite_Amulet_of_Magic Magic_Wand_Powerful Rune_Shield_T_G Skull_Cape; prayers Mystic_Lore Mystic_Might; spell EarthSurge; course none; pet none; potion none; pair none; Volcanic clears 0; Air clears 0. All named gear is granted conditionally, not obtained by a claimed route. Bank supplies are limited to the named gear, ammunition, food, spell runes and named consumables; extra shop bank slots are purchased only as needed. Prayer points are granted; unlisted pets, Astrology and course boosts are removed.; strict idle configuration). Clear eligibility unresolved: Auto Eat ordering within the reachable hit and damage-over-time sequence is unverified.. No repeat-clear rate established.
  - **Planner:** Timed roadmap complete; no settled dungeon-clear credit shown.
  - **coverage:** unresolved: Auto Eat ordering within the reachable hit and damage-over-time sequence is unverified.. A manual first clear cannot establish an idle farm.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Fishing: the action's area or its fish, junk and special roll chances are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Standard: Earth Surge Agility** ([state 680](./part-10.md#state-680); fresh; Standard; Auto Eat 3; HP level 66; combat 99, Magic 99, Prayer 99, Slayer 99; owned gear Earth_Adept_Wizard_Hat Earth_Adept_Wizard_Robes Earth_Adept_Wizard_Bottoms Earth_Adept_Wizard_Boots Paladin_Gloves Silver_Diamond_Ring Elite_Amulet_of_Magic Magic_Wand_Powerful Rune_Shield_T_G Skull_Cape; prayers Mystic_Lore Mystic_Might; spell EarthSurge; course 50; pet none; potion none; pair none; Volcanic clears 0; Air clears 0. All named gear is granted conditionally, not obtained by a claimed route. Bank supplies are limited to the named gear, ammunition, food, spell runes and named consumables; extra shop bank slots are purchased only as needed. Prayer points are granted; unlisted pets, Astrology and course boosts are removed.; strict idle configuration). Clear eligibility unresolved: Auto Eat ordering within the reachable hit and damage-over-time sequence is unverified.. No repeat-clear rate established.
  - **Planner:** Timed roadmap complete; no settled dungeon-clear credit shown.
  - **coverage:** unresolved: Auto Eat ordering within the reachable hit and damage-over-time sequence is unverified.. A manual first clear cannot establish an idle farm.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; The plain Potato reward or ordinary planting modifiers are not established; recheck them before projecting a harvest. Further Farming projection needs an unchanged setup and funded seed replacement; recheck after any gear, pet, pool-spending or plot change.; Fishing: the action's area or its fish, junk and special roll chances are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Standard: Finn** ([state 681](./part-10.md#state-681); fresh; Standard; Auto Eat 3; HP level 72; combat 99, Magic 99, Prayer 99, Slayer 99; owned gear Earth_Adept_Wizard_Hat Earth_Adept_Wizard_Robes Earth_Adept_Wizard_Bottoms Earth_Adept_Wizard_Boots Paladin_Gloves Silver_Diamond_Ring Elite_Amulet_of_Magic Magic_Wand_Powerful Rune_Shield_T_G Skull_Cape; prayers Mystic_Lore Mystic_Might; spell EarthSurge; course none; pet FinnTheCat; potion none; pair none; Volcanic clears 0; Air clears 0. All named gear is granted conditionally, not obtained by a claimed route. Bank supplies are limited to the named gear, ammunition, food, spell runes and named consumables; extra shop bank slots are purchased only as needed. Prayer points are granted; unlisted pets, Astrology and course boosts are removed.; strict idle configuration). Clear eligibility unresolved: Auto Eat ordering within the reachable hit and damage-over-time sequence is unverified.. No repeat-clear rate established.
  - **Planner:** Timed roadmap complete; no settled dungeon-clear credit shown.
  - **coverage:** unresolved: Auto Eat ordering within the reachable hit and damage-over-time sequence is unverified.. A manual first clear cannot establish an idle farm.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Fishing: the action's area or its fish, junk and special roll chances are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Standard: Leonardo** ([state 682](./part-10.md#state-682); fresh; Standard; Auto Eat 3; HP level 71; combat 99, Magic 99, Prayer 99, Slayer 99; owned gear Earth_Adept_Wizard_Hat Earth_Adept_Wizard_Robes Earth_Adept_Wizard_Bottoms Earth_Adept_Wizard_Boots Paladin_Gloves Silver_Diamond_Ring Elite_Amulet_of_Magic Magic_Wand_Powerful Rune_Shield_T_G Skull_Cape; prayers Mystic_Lore Mystic_Might; spell EarthSurge; course none; pet Leonardo; potion none; pair none; Volcanic clears 0; Air clears 0. All named gear is granted conditionally, not obtained by a claimed route. Bank supplies are limited to the named gear, ammunition, food, spell runes and named consumables; extra shop bank slots are purchased only as needed. Prayer points are granted; unlisted pets, Astrology and course boosts are removed.; strict idle configuration). Clear eligibility unresolved: Auto Eat ordering within the reachable hit and damage-over-time sequence is unverified.. No repeat-clear rate established.
  - **Planner:** Timed roadmap complete; no settled dungeon-clear credit shown.
  - **coverage:** unresolved: Auto Eat ordering within the reachable hit and damage-over-time sequence is unverified.. A manual first clear cannot establish an idle farm.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Fishing: the action's area or its fish, junk and special roll chances are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Standard: Sunset_Rapier** ([state 683](./part-10.md#state-683); fresh; Standard; Auto Eat 3; HP level 76; combat 99, Magic 99, Prayer 99, Slayer 99; owned gear Adamant_Helmet_T_G Adamant_Platebody_T_G Adamant_Platelegs_T_G Adamant_Boots_T_G Adamant_Shield_T_G Paladin_Gloves Silver_Diamond_Ring Elite_Amulet_of_Defence Obsidian_Cape Sunset_Rapier; prayers Incredible_Reflexes Chivalry; spell none; course 70; pet none; potion none; pair none; Volcanic clears 0; Air clears 0. All named gear is granted conditionally, not obtained by a claimed route. Bank supplies are limited to the named gear, ammunition, food, spell runes and named consumables; extra shop bank slots are purchased only as needed. Prayer points are granted; unlisted pets, Astrology and course boosts are removed.; strict idle configuration). Clear eligibility unresolved: Auto Eat ordering within the reachable hit and damage-over-time sequence is unverified.. No repeat-clear rate established.
  - **Planner:** Timed roadmap complete; no settled dungeon-clear credit shown.
  - **coverage:** unresolved: Auto Eat ordering within the reachable hit and damage-over-time sequence is unverified.. A manual first clear cannot establish an idle farm.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; The plain Potato reward or ordinary planting modifiers are not established; recheck them before projecting a harvest. Further Farming projection needs an unchanged setup and funded seed replacement; recheck after any gear, pet, pool-spending or plot change.; Fishing: the action's area or its fish, junk and special roll chances are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Standard: Ancient_Claw** ([state 684](./part-10.md#state-684); fresh; Standard; Auto Eat 3; HP level 76; combat 99, Magic 99, Prayer 99, Slayer 99; owned gear Adamant_Helmet_T_G Adamant_Platebody_T_G Adamant_Platelegs_T_G Adamant_Boots_T_G Adamant_Shield_T_G Paladin_Gloves Silver_Diamond_Ring Elite_Amulet_of_Defence Obsidian_Cape Ancient_Claw; prayers Incredible_Reflexes Chivalry; spell none; course 70; pet none; potion none; pair none; Volcanic clears 0; Air clears 0. All named gear is granted conditionally, not obtained by a claimed route. Bank supplies are limited to the named gear, ammunition, food, spell runes and named consumables; extra shop bank slots are purchased only as needed. Prayer points are granted; unlisted pets, Astrology and course boosts are removed.; strict idle configuration). Clear eligibility unresolved: Attack damage or effects have not been verified.. No repeat-clear rate established.
  - **Planner:** Timed roadmap complete; no settled dungeon-clear credit shown.
  - **coverage:** unresolved: Attack damage or effects have not been verified.. A manual first clear cannot establish an idle farm.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; The plain Potato reward or ordinary planting modifiers are not established; recheck them before projecting a harvest. Further Farming projection needs an unchanged setup and funded seed replacement; recheck after any gear, pet, pool-spending or plot change.; Fishing: the action's area or its fish, junk and special roll chances are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Standard: Rune upgrade** ([state 685](./part-10.md#state-685); fresh; Standard; Auto Eat 3; HP level 73; combat 99, Magic 99, Prayer 99, Slayer 99; owned gear Rune_Helmet_T_G Rune_Platebody_T_G Rune_Platelegs_T_G Rune_Boots_T_G Rune_Shield_T_G Paladin_Gloves Silver_Diamond_Ring Elite_Amulet_of_Defence Obsidian_Cape Sunset_Rapier; prayers Incredible_Reflexes Chivalry; spell none; course 50; pet none; potion none; pair none; Volcanic clears 0; Air clears 0. All named gear is granted conditionally, not obtained by a claimed route. Bank supplies are limited to the named gear, ammunition, food, spell runes and named consumables; extra shop bank slots are purchased only as needed. Prayer points are granted; unlisted pets, Astrology and course boosts are removed.; strict idle configuration). Clear eligibility unresolved: Auto Eat ordering within the reachable hit and damage-over-time sequence is unverified.. No repeat-clear rate established.
  - **Planner:** Timed roadmap complete; no settled dungeon-clear credit shown.
  - **coverage:** unresolved: Auto Eat ordering within the reachable hit and damage-over-time sequence is unverified.. A manual first clear cannot establish an idle farm.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; The plain Potato reward or ordinary planting modifiers are not established; recheck them before projecting a harvest. Further Farming projection needs an unchanged setup and funded seed replacement; recheck after any gear, pet, pool-spending or plot change.; Fishing: the action's area or its fish, junk and special roll chances are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="dragons-den-guide--hardcore-idle"></a>

#### dragons-den-guide:hardcore-idle

**Hardcore idle • Magic, Magic with Agility, Melee, Melee with Agility.** Cross-mode thresholds differ by style and by the 70 HP course.

**Inputs:** Conditional build: unspecified combat stats are set to 99; listed HP, modes, food, prayers, course, clears and gear are stated per variant. Gear is granted, not earned. Manual first clears do not establish repeat idle.

**Output:** Mode and prerequisites; actual selected kit, per-wave idle threshold and peak, clear time, food healing, prayer and rune usage; timed projection clear credit.. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight, evaluateDetailedDungeonClear; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab

<!-- evidence dragons-den-guide:hardcore-idle f73252160abae2fccece845d201bb72df251c2d6f20c86d61085461f99997210 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md § Combat Rate & Idle-Safety Formulas; combat-status-effects.md § Stun, Freeze and Sleep

- **Hardcore: Magic** ([state 686](./part-10.md#state-686); fresh; Hardcore; Auto Eat 3; HP level 71; combat 99, Magic 99, Prayer 99, Slayer 99; owned gear Air_Expert_Wizard_Hat Air_Expert_Wizard_Robes Air_Expert_Wizard_Bottoms Air_Expert_Wizard_Boots Paladin_Gloves Silver_Diamond_Ring Elite_Amulet_of_Magic Magic_Wand_Powerful Rune_Shield_T_G; prayers Mystic_Lore Mystic_Might; spell WindSurge; course none; pet none; potion none; pair none; Volcanic clears 0; Air clears 0. All named gear is granted conditionally, not obtained by a claimed route. Bank supplies are limited to the named gear, ammunition, food, spell runes and named consumables; extra shop bank slots are purchased only as needed. Prayer points are granted; unlisted pets, Astrology and course boosts are removed.; strict idle configuration). Clear eligibility unresolved: Auto Eat ordering within the reachable hit and damage-over-time sequence is unverified.. No repeat-clear rate established.
  - **Planner:** Timed roadmap complete; no settled dungeon-clear credit shown.
  - **coverage:** unresolved: Auto Eat ordering within the reachable hit and damage-over-time sequence is unverified.. A manual first clear cannot establish an idle farm.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; The plain Potato reward or ordinary planting modifiers are not established; recheck them before projecting a harvest. Further Farming projection needs an unchanged setup and funded seed replacement; recheck after any gear, pet, pool-spending or plot change.; Woodcutting: the rate used by the action crossing Normal Tree mastery 10 is not verified.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Hardcore: Magic with Agility** ([state 687](./part-10.md#state-687); fresh; Hardcore; Auto Eat 3; HP level 64; combat 99, Magic 99, Prayer 99, Slayer 99; owned gear Air_Expert_Wizard_Hat Air_Expert_Wizard_Robes Air_Expert_Wizard_Bottoms Air_Expert_Wizard_Boots Paladin_Gloves Silver_Diamond_Ring Elite_Amulet_of_Magic Magic_Wand_Powerful Rune_Shield_T_G; prayers Mystic_Lore Mystic_Might; spell WindSurge; course 50; pet none; potion none; pair none; Volcanic clears 0; Air clears 0. All named gear is granted conditionally, not obtained by a claimed route. Bank supplies are limited to the named gear, ammunition, food, spell runes and named consumables; extra shop bank slots are purchased only as needed. Prayer points are granted; unlisted pets, Astrology and course boosts are removed.; strict idle configuration). Clear eligibility unresolved: Auto Eat ordering within the reachable hit and damage-over-time sequence is unverified.. No repeat-clear rate established.
  - **Planner:** Timed roadmap complete; no settled dungeon-clear credit shown.
  - **coverage:** unresolved: Auto Eat ordering within the reachable hit and damage-over-time sequence is unverified.. A manual first clear cannot establish an idle farm.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; The plain Potato reward or ordinary planting modifiers are not established; recheck them before projecting a harvest. Further Farming projection needs an unchanged setup and funded seed replacement; recheck after any gear, pet, pool-spending or plot change.; Woodcutting: the rate used by the action crossing Normal Tree mastery 10 is not verified.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Hardcore: Melee** ([state 688](./part-10.md#state-688); fresh; Hardcore; Auto Eat 3; HP level 80; combat 99, Magic 99, Prayer 99, Slayer 99; owned gear Rune_Helmet_T_G Rune_Platebody_T_G Rune_Platelegs_T_G Rune_Boots_T_G Rune_Shield_T_G Paladin_Gloves Silver_Diamond_Ring Elite_Amulet_of_Defence Rune_Scimitar; prayers Incredible_Reflexes Ultimate_Strength; spell none; course none; pet none; potion none; pair none; Volcanic clears 0; Air clears 0. All named gear is granted conditionally, not obtained by a claimed route. Bank supplies are limited to the named gear, ammunition, food, spell runes and named consumables; extra shop bank slots are purchased only as needed. Prayer points are granted; unlisted pets, Astrology and course boosts are removed.; strict idle configuration). Clear eligibility unresolved: Auto Eat ordering within the reachable hit and damage-over-time sequence is unverified.. No repeat-clear rate established.
  - **Planner:** Timed roadmap complete; no settled dungeon-clear credit shown.
  - **coverage:** unresolved: Auto Eat ordering within the reachable hit and damage-over-time sequence is unverified.. A manual first clear cannot establish an idle farm.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; The plain Potato reward or ordinary planting modifiers are not established; recheck them before projecting a harvest. Further Farming projection needs an unchanged setup and funded seed replacement; recheck after any gear, pet, pool-spending or plot change.; Woodcutting: the rate used by the action crossing Normal Tree mastery 10 is not verified.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Hardcore: Melee with Agility** ([state 689](./part-10.md#state-689); fresh; Hardcore; Auto Eat 3; HP level 73; combat 99, Magic 99, Prayer 99, Slayer 99; owned gear Rune_Helmet_T_G Rune_Platebody_T_G Rune_Platelegs_T_G Rune_Boots_T_G Rune_Shield_T_G Paladin_Gloves Silver_Diamond_Ring Elite_Amulet_of_Defence Rune_Scimitar; prayers Incredible_Reflexes Ultimate_Strength; spell none; course 50; pet none; potion none; pair none; Volcanic clears 0; Air clears 0. All named gear is granted conditionally, not obtained by a claimed route. Bank supplies are limited to the named gear, ammunition, food, spell runes and named consumables; extra shop bank slots are purchased only as needed. Prayer points are granted; unlisted pets, Astrology and course boosts are removed.; strict idle configuration). Clear eligibility unresolved: Auto Eat ordering within the reachable hit and damage-over-time sequence is unverified.. No repeat-clear rate established.
  - **Planner:** Timed roadmap complete; no settled dungeon-clear credit shown.
  - **coverage:** unresolved: Auto Eat ordering within the reachable hit and damage-over-time sequence is unverified.. A manual first clear cannot establish an idle farm.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; The plain Potato reward or ordinary planting modifiers are not established; recheck them before projecting a harvest. Further Farming projection needs an unchanged setup and funded seed replacement; recheck after any gear, pet, pool-spending or plot change.; Woodcutting: the rate used by the action crossing Normal Tree mastery 10 is not verified.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="dragons-den-guide--manual-first"></a>

#### dragons-den-guide:manual-first

**Ancient Relics • Magic and Melee.** Active first clears: Earth Wave about 4 min/140 Lobster, Fire Blast alternative; Ice Sword about 10–15 min/235–325 Lobster, Rune Claw only if already held.

**Inputs:** Conditional build: unspecified combat stats are set to 99; listed HP, modes, food, prayers, course, clears and gear are stated per variant. Gear is granted, not earned. Manual first clears do not establish repeat idle.

**Output:** Mode and prerequisites; actual selected kit, per-wave idle threshold and peak, clear time, food healing, prayer and rune usage; timed projection clear credit.. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight, evaluateDetailedDungeonClear; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab

<!-- evidence dragons-den-guide:manual-first e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855 -->

**Evidence:** combat-and-drops-mechanics.md § Combat Rate & Idle-Safety Formulas; combat-status-effects.md § Stun, Freeze and Sleep

**Not modeled:** This source section is specific to Ancient Relics progression and its level caps. Hardcore is not an equivalent save mode; manual eating and relic unlocks are not replayed.

<a id="dragons-den-guide--loot"></a>

#### dragons-den-guide:loot

**Loot goal and combat style.** Ancient Crossbow, Ancient D-hide Vambraces and Shield for God Dungeons; source simulation for all drops: mean 506, 75% by 657, 95% by 1,165 chests.

**Inputs:** The snapshot is fixed and the source advice is a hypothesis, not verified mechanics.

**Output:** Current-save eligibility, comparable time, safety and upkeep where representable.. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight, evaluateDetailedDungeonClear; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab

<!-- evidence dragons-den-guide:loot e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855 -->

**Evidence:** combat-and-drops-mechanics.md § Combat Rate & Idle-Safety Formulas; combat-status-effects.md § Stun, Freeze and Sleep

**Not modeled:** The source does not specify its precise all-drop target set. Frozen Elder Chest has seven outcomes, including non-equipment hides and Twin Exiles; reproducing a different coupon set would not check the stated statistics. Compare individually named items only after the intended set is documented.

<a id="dragons-den-guide--named-chest"></a>

#### dragons-den-guide:named-chest

**Loot goals • named items.** Ancient Crossbow, Ancient D-hide Vambraces and Shield support the God Dungeons; the source quotes 506 mean, 657 for 75% and 1,165 for 95% for all drops.

**Inputs:** Only melvorF:Ancient_Crossbow, melvorF:Ancient_Dhide_Vambraces, melvorF:Ancient_Dhide_Shield from melvorF:Elder_Chest; one independent chest per clear, no doubling, no prior ownership. The source may mean a different all-drops set.

**Output:** Per-item chest probabilities and average opens for all named items.. **Code:** rates.ts: computeCouponCollectorOpens; items-sim.ts: chestGroups and creditDungeon

<!-- evidence dragons-den-guide:named-chest 972f51cf17dd8a0fce95d4a9afb82b4718b830a01f5a53b11ed495ae1e56b31f -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md § Multi-Item Chest / Drop-Table Coupon-Collector; pinned catalog chest sources.

- **Fresh, zero owned; one chest per clear** ([state 1](./part-10.md#state-1); fresh). Named target drop probabilities: melvorF:Ancient_Crossbow 0.313%, melvorF:Ancient_Dhide_Vambraces 15.674%, melvorF:Ancient_Dhide_Shield 1.567%. Average 329.655 opens to collect the named set.
  - **Planner:** Timed roadmap complete; no dungeon-clear credit returned.
  - The probabilities are per chest, not a measured player clear rate; source figures may use a different set, loot doubling or other assumptions. The average does not establish a chance of completion by a given count.
  - **evidence:** Confirm the source simulation’s exact item set and loot-doubling assumptions before treating disagreement as a mechanics error.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Fishing: the action's area or its fish, junk and special roll chances are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Excluded: Ancient Relics progression rules; Adventure.** Relic bonuses, cap increases, dungeon order imposed by caps and Adventure unlock prices do not apply to Standard/Hardcore. Reusable manual sets and explicitly shared idle sets are separate probes.

### [Trickery Temple/Guide · revision 86487](https://wiki.melvoridle.com/index.php?title=Trickery_Temple/Guide&oldid=86487)

[trickery-temple-guide](../strategies/trickery-temple-guide.md). Version not stated; Atlas of Discovery.

<a id="trickery-temple-guide--basic"></a>

#### trickery-temple-guide:basic

**Standard: accessible ranged clear.** Use low-hit javelins or knives, avoid reflect, compare Cult Grounds shard farm and four Summoner Defenders; do not assume safety.

**Inputs:** The snapshot is fixed and the source advice is a hypothesis, not verified mechanics.

**Output:** Current-save eligibility, comparable time, safety and upkeep where representable.. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight, evaluateDetailedDungeonClear; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab

<!-- evidence trickery-temple-guide:basic e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855 -->

**Evidence:** combat-and-drops-mechanics.md § Combat Rate & Idle-Safety Formulas; combat-status-effects.md § Stun, Freeze and Sleep

**Not modeled:** The pinned capture has only melvorD/melvorF dungeons and monsters; this Atlas Barrier encounter, barrier damage, familiar pairs, expansion gear and POIs are missing. The actual dungeon and full setup must be captured and modeled before deriving safety or a rate; no substitute is valid.

<a id="trickery-temple-guide--endgame"></a>

#### trickery-temple-guide:endgame

**Standard: endgame crossbow.** Feather Storm/Zephyte, Devouring Shield and Gem with stacked summon defenders is a separate high-level setup.

**Inputs:** The snapshot is fixed and the source advice is a hypothesis, not verified mechanics.

**Output:** Current-save eligibility, comparable time, safety and upkeep where representable.. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight, evaluateDetailedDungeonClear; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab

<!-- evidence trickery-temple-guide:endgame e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855 -->

**Evidence:** combat-and-drops-mechanics.md § Combat Rate & Idle-Safety Formulas; combat-status-effects.md § Stun, Freeze and Sleep

**Not modeled:** The pinned capture has only melvorD/melvorF dungeons and monsters; this Atlas Barrier encounter, barrier damage, familiar pairs, expansion gear and POIs are missing. The actual dungeon and full setup must be captured and modeled before deriving safety or a rate; no substitute is valid.

<a id="trickery-temple-guide--relic"></a>

#### trickery-temple-guide:relic

**Ancient Relics: pre-God manual and post-God idle.** Dragon versus Ancient Crossbow and specified familiar pairs; pre-God 20 min/750 Lobster/850 tablets; post-God 30 min/360 Lobster with alternatives.

**Inputs:** The snapshot is fixed and the source advice is a hypothesis, not verified mechanics.

**Output:** Current-save eligibility, comparable time, safety and upkeep where representable.. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight, evaluateDetailedDungeonClear; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab

<!-- evidence trickery-temple-guide:relic e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855 -->

**Evidence:** combat-and-drops-mechanics.md § Combat Rate & Idle-Safety Formulas; combat-status-effects.md § Stun, Freeze and Sleep

**Not modeled:** The pinned capture has only melvorD/melvorF dungeons and monsters; this Atlas Barrier encounter, barrier damage, familiar pairs, expansion gear and POIs are missing. The actual dungeon and full setup must be captured and modeled before deriving safety or a rate; no substitute is valid.

- **Excluded: Ancient Relics progression rules; Adventure.** Relic bonuses, cap increases, dungeon order imposed by caps and Adventure unlock prices do not apply to Standard/Hardcore. Reusable manual sets and explicitly shared idle sets are separate probes.

### [Volcanic Cave/Guide · revision 86850](https://wiki.melvoridle.com/index.php?title=Volcanic_Cave/Guide&oldid=86850)

[volcanic-cave-guide](../strategies/volcanic-cave-guide.md). Version not stated.

<a id="volcanic-cave-guide--standard-idle"></a>

#### volcanic-cave-guide:standard-idle

**Standard idle • Rune + Raft, Dragon + Rocky Waters, Rune Sandstorm, Dragon Sandstorm.** Rune and Dragon have similar ~20 clears/hour; Sandstorm is ~3.5–4 more at +1 HP level.

**Inputs:** Conditional build: unspecified combat stats are set to 99; listed HP, modes, food, prayers, course, clears and gear are stated per variant. Gear is granted, not earned. Manual first clears do not establish repeat idle.

**Output:** Mode and prerequisites; actual selected kit, per-wave idle threshold and peak, clear time, food healing, prayer and rune usage; timed projection clear credit.. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight, evaluateDetailedDungeonClear; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab

<!-- evidence volcanic-cave-guide:standard-idle f16f493015dac5c61f3792106fff814ad9993c5330c155733e21af77e7457a6e -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md § Combat Rate & Idle-Safety Formulas; combat-status-effects.md § Stun, Freeze and Sleep

- **Standard: Rune + Raft** ([state 690](./part-10.md#state-690); fresh; Standard; Auto Eat 3; HP level 78; combat 99, Magic 99, Prayer 99, Slayer 99; owned gear Rune_Helmet_T_G Rune_Platebody_T_G Rune_Platelegs_T_G Rune_Boots_T_G Rune_Shield_T_G Paladin_Gloves Silver_Diamond_Ring Elite_Amulet_of_Defence Obsidian_Cape Sunset_Rapier; prayers Incredible_Reflexes Chivalry; spell none; course 70; pet none; potion none; pair Occultist + Minotaur; Volcanic clears 0; Air clears 0. All named gear is granted conditionally, not obtained by a claimed route. Bank supplies are limited to the named gear, ammunition, food, spell runes and named consumables; extra shop bank slots are purchased only as needed. Prayer points are granted; unlisted pets, Astrology and course boosts are removed.; strict idle configuration). Clear eligibility unresolved: named setup is incomplete. No repeat-clear rate established.
  - **Planner:** Timed roadmap complete; no settled dungeon-clear credit shown.
  - **coverage:** The named familiar pair or other requested effect is not represented; do not certify the substituted setup.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; The plain Potato reward or ordinary planting modifiers are not established; recheck them before projecting a harvest. Further Farming projection needs an unchanged setup and funded seed replacement; recheck after any gear, pet, pool-spending or plot change.; Fishing: the action's area or its fish, junk and special roll chances are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Standard: Dragon + Rocky Waters** ([state 691](./part-10.md#state-691); fresh; Standard; Auto Eat 3; HP level 75; combat 99, Magic 99, Prayer 99, Slayer 99; owned gear Dragon_Helmet_T_G Dragon_Platebody_T_G Dragon_Platelegs_T_G Dragon_Boots_T_G Dragon_Shield_T_G Paladin_Gloves Silver_Diamond_Ring Elite_Amulet_of_Defence Obsidian_Cape Sunset_Rapier; prayers Incredible_Reflexes Chivalry; spell none; course 50; pet none; potion none; pair Occultist + Minotaur; Volcanic clears 0; Air clears 0. All named gear is granted conditionally, not obtained by a claimed route. Bank supplies are limited to the named gear, ammunition, food, spell runes and named consumables; extra shop bank slots are purchased only as needed. Prayer points are granted; unlisted pets, Astrology and course boosts are removed.; strict idle configuration). Clear eligibility unresolved: named setup is incomplete. No repeat-clear rate established.
  - **Planner:** Timed roadmap complete; no settled dungeon-clear credit shown.
  - **coverage:** The named familiar pair or other requested effect is not represented; do not certify the substituted setup.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; The plain Potato reward or ordinary planting modifiers are not established; recheck them before projecting a harvest. Further Farming projection needs an unchanged setup and funded seed replacement; recheck after any gear, pet, pool-spending or plot change.; Fishing: the action's area or its fish, junk and special roll chances are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Standard: Rune Sandstorm** ([state 692](./part-10.md#state-692); fresh; Standard; Auto Eat 3; HP level 79; combat 99, Magic 99, Prayer 99, Slayer 99; owned gear Rune_Helmet_T_G Rune_Platebody_T_G Rune_Platelegs_T_G Rune_Boots_T_G Rune_Shield_T_G Paladin_Gloves Sandstorm_Ring Elite_Amulet_of_Defence Obsidian_Cape Sunset_Rapier; prayers Incredible_Reflexes Chivalry; spell none; course 70; pet none; potion none; pair Occultist + Minotaur; Volcanic clears 0; Air clears 0. All named gear is granted conditionally, not obtained by a claimed route. Bank supplies are limited to the named gear, ammunition, food, spell runes and named consumables; extra shop bank slots are purchased only as needed. Prayer points are granted; unlisted pets, Astrology and course boosts are removed.; strict idle configuration). Clear eligibility unresolved: named setup is incomplete. No repeat-clear rate established.
  - **Planner:** Timed roadmap complete; no settled dungeon-clear credit shown.
  - **coverage:** The named familiar pair or other requested effect is not represented; do not certify the substituted setup.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; The plain Potato reward or ordinary planting modifiers are not established; recheck them before projecting a harvest. Further Farming projection needs an unchanged setup and funded seed replacement; recheck after any gear, pet, pool-spending or plot change.; Fishing: the action's area or its fish, junk and special roll chances are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Standard: Dragon Sandstorm** ([state 693](./part-10.md#state-693); fresh; Standard; Auto Eat 3; HP level 76; combat 99, Magic 99, Prayer 99, Slayer 99; owned gear Dragon_Helmet_T_G Dragon_Platebody_T_G Dragon_Platelegs_T_G Dragon_Boots_T_G Dragon_Shield_T_G Paladin_Gloves Sandstorm_Ring Elite_Amulet_of_Defence Obsidian_Cape Sunset_Rapier; prayers Incredible_Reflexes Chivalry; spell none; course 50; pet none; potion none; pair Occultist + Minotaur; Volcanic clears 0; Air clears 0. All named gear is granted conditionally, not obtained by a claimed route. Bank supplies are limited to the named gear, ammunition, food, spell runes and named consumables; extra shop bank slots are purchased only as needed. Prayer points are granted; unlisted pets, Astrology and course boosts are removed.; strict idle configuration). Clear eligibility unresolved: named setup is incomplete. No repeat-clear rate established.
  - **Planner:** Timed roadmap complete; no settled dungeon-clear credit shown.
  - **coverage:** The named familiar pair or other requested effect is not represented; do not certify the substituted setup.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; The plain Potato reward or ordinary planting modifiers are not established; recheck them before projecting a harvest. Further Farming projection needs an unchanged setup and funded seed replacement; recheck after any gear, pet, pool-spending or plot change.; Fishing: the action's area or its fish, junk and special roll chances are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="volcanic-cave-guide--pre-100-magic"></a>

#### volcanic-cave-guide:pre-100-magic

**Standard • pre-100 magic idle.** Fire Surge (~15/hour) requires Weakening III; guide prose says magic is faster despite melee ~20/hour.

**Inputs:** Conditional build: unspecified combat stats are set to 99; listed HP, modes, food, prayers, course, clears and gear are stated per variant. Gear is granted, not earned. Manual first clears do not establish repeat idle.

**Output:** Mode and prerequisites; actual selected kit, per-wave idle threshold and peak, clear time, food healing, prayer and rune usage; timed projection clear credit.. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight, evaluateDetailedDungeonClear; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab

<!-- evidence volcanic-cave-guide:pre-100-magic 9719bdd052b393b2292507fcf0c59d023a92c610bea3c083e13e8de39dc9c823 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md § Combat Rate & Idle-Safety Formulas; combat-status-effects.md § Stun, Freeze and Sleep

- **Standard: Agility** ([state 694](./part-10.md#state-694); fresh; Standard; Auto Eat 3; HP level 72; combat 99, Magic 99, Prayer 99, Slayer 99; owned gear Fire_Expert_Wizard_Hat Fire_Expert_Wizard_Robes Fire_Expert_Wizard_Bottoms Fire_Expert_Wizard_Boots Paladin_Gloves Silver_Diamond_Ring Elite_Amulet_of_Magic Magic_Wand_Powerful Rune_Shield_T_G Skull_Cape; prayers Mystic_Lore Mystic_Might; spell FireSurge; course 50; pet none; potion none; pair Occultist + Witch; Volcanic clears 0; Air clears 0. All named gear is granted conditionally, not obtained by a claimed route. Bank supplies are limited to the named gear, ammunition, food, spell runes and named consumables; extra shop bank slots are purchased only as needed. Prayer points are granted; unlisted pets, Astrology and course boosts are removed.; strict idle configuration). Clear eligibility unresolved: named setup is incomplete. No repeat-clear rate established.
  - **Planner:** Timed roadmap complete; no settled dungeon-clear credit shown.
  - **coverage:** The named familiar pair or other requested effect is not represented; do not certify the substituted setup.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; The plain Potato reward or ordinary planting modifiers are not established; recheck them before projecting a harvest. Further Farming projection needs an unchanged setup and funded seed replacement; recheck after any gear, pet, pool-spending or plot change.; Fishing: the action's area or its fish, junk and special roll chances are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Standard: No Agility** ([state 695](./part-10.md#state-695); fresh; Standard; Auto Eat 3; HP level 78; combat 99, Magic 99, Prayer 99, Slayer 99; owned gear Fire_Expert_Wizard_Hat Fire_Expert_Wizard_Robes Fire_Expert_Wizard_Bottoms Fire_Expert_Wizard_Boots Paladin_Gloves Silver_Diamond_Ring Elite_Amulet_of_Magic Magic_Wand_Powerful Rune_Shield_T_G Skull_Cape; prayers Mystic_Lore Mystic_Might; spell FireSurge; course none; pet none; potion none; pair Occultist + Witch; Volcanic clears 0; Air clears 0. All named gear is granted conditionally, not obtained by a claimed route. Bank supplies are limited to the named gear, ammunition, food, spell runes and named consumables; extra shop bank slots are purchased only as needed. Prayer points are granted; unlisted pets, Astrology and course boosts are removed.; strict idle configuration). Clear eligibility unresolved: named setup is incomplete. No repeat-clear rate established.
  - **Planner:** Timed roadmap complete; no settled dungeon-clear credit shown.
  - **coverage:** The named familiar pair or other requested effect is not represented; do not certify the substituted setup.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Fishing: the action's area or its fish, junk and special roll chances are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="volcanic-cave-guide--post-100-magic"></a>

#### volcanic-cave-guide:post-100-magic

**Standard • 100+ Volcanic magic idle.** Icicle Volley after 100 clears: 77 HP, Agility 80, Prayer 80; ~32/hour with rune expense.

**Inputs:** Conditional build: unspecified combat stats are set to 99; listed HP, modes, food, prayers, course, clears and gear are stated per variant. Gear is granted, not earned. Manual first clears do not establish repeat idle.

**Output:** Mode and prerequisites; actual selected kit, per-wave idle threshold and peak, clear time, food healing, prayer and rune usage; timed projection clear credit.. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight, evaluateDetailedDungeonClear; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab

<!-- evidence volcanic-cave-guide:post-100-magic 8ffea0cd6ec8dd648c2a5514f628445834a62fade394bb44e25f0a8b108cba40 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md § Combat Rate & Idle-Safety Formulas; combat-status-effects.md § Stun, Freeze and Sleep

- **Standard: Icicle Volley** ([state 696](./part-10.md#state-696); fresh; Standard; Auto Eat 3; HP level 77; combat 99, Magic 74, Prayer 80, Slayer 99; owned gear Fire_Expert_Wizard_Hat Fire_Expert_Wizard_Robes Fire_Expert_Wizard_Bottoms Fire_Expert_Wizard_Boots Paladin_Gloves Silver_Diamond_Ring Elite_Amulet_of_Magic Magic_Wand_Powerful Rune_Shield_T_G Skull_Cape; prayers Mystic_Might Stone_Skin; spell IcicleVolley; course 80; pet none; potion none; pair Occultist + Witch; Volcanic clears 100; Air clears 0. All named gear is granted conditionally, not obtained by a claimed route. Bank supplies are limited to the named gear, ammunition, food, spell runes and named consumables; extra shop bank slots are purchased only as needed. Prayer points are granted; unlisted pets, Astrology and course boosts are removed.; strict idle configuration). Ineligible or not selected: melvorF:Fire_Expert_Wizard_Hat, melvorF:Fire_Expert_Wizard_Robes, melvorF:Fire_Expert_Wizard_Bottoms, melvorF:Fire_Expert_Wizard_Boots. Actual gear: melvorD:Magic_Wand_Powerful, melvorD:Rune_Shield_T_G, melvorF:Paladin_Gloves, melvorF:Skull_Cape, melvorD:Elite_Amulet_of_Magic, melvorF:Silver_Diamond_Ring.
  - **Planner:** Timed roadmap complete; no settled dungeon-clear credit shown.
  - **coverage:** The named level, slot compatibility or unlock does not permit this exact kit; no simulated result for a substituted loadout.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; The plain Potato reward or ordinary planting modifiers are not established; recheck them before projecting a harvest. Further Farming projection needs an unchanged setup and funded seed replacement; recheck after any gear, pet, pool-spending or plot change.; Woodcutting: the rate used by the action crossing Normal Tree mastery 10 is not verified.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Standard: Icicle Volley + Surge II** ([state 697](./part-10.md#state-697); fresh; Standard; Auto Eat 3; HP level 77; combat 99, Magic 74, Prayer 80, Slayer 99; owned gear Fire_Expert_Wizard_Hat Fire_Expert_Wizard_Robes Fire_Expert_Wizard_Bottoms Fire_Expert_Wizard_Boots Paladin_Gloves Silver_Diamond_Ring Elite_Amulet_of_Magic Magic_Wand_Powerful Rune_Shield_T_G Skull_Cape; prayers Mystic_Might Stone_Skin; spell IcicleVolley; course 80; pet none; potion none; pair Occultist + Witch; Volcanic clears 100; Air clears 0. All named gear is granted conditionally, not obtained by a claimed route. Bank supplies are limited to the named gear, ammunition, food, spell runes and named consumables; extra shop bank slots are purchased only as needed. Prayer points are granted; unlisted pets, Astrology and course boosts are removed.; strict idle configuration). Ineligible or not selected: melvorF:Fire_Expert_Wizard_Hat, melvorF:Fire_Expert_Wizard_Robes, melvorF:Fire_Expert_Wizard_Bottoms, melvorF:Fire_Expert_Wizard_Boots. Actual gear: melvorD:Magic_Wand_Powerful, melvorD:Rune_Shield_T_G, melvorF:Paladin_Gloves, melvorF:Skull_Cape, melvorD:Elite_Amulet_of_Magic, melvorF:Silver_Diamond_Ring.
  - **Planner:** Timed roadmap complete; no settled dungeon-clear credit shown.
  - **coverage:** The named level, slot compatibility or unlock does not permit this exact kit; no simulated result for a substituted loadout.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; The plain Potato reward or ordinary planting modifiers are not established; recheck them before projecting a harvest. Further Farming projection needs an unchanged setup and funded seed replacement; recheck after any gear, pet, pool-spending or plot change.; Woodcutting: the rate used by the action crossing Normal Tree mastery 10 is not verified.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Standard: Below 100 clears** ([state 698](./part-10.md#state-698); fresh; Standard; Auto Eat 3; HP level 77; combat 99, Magic 74, Prayer 80, Slayer 99; owned gear Fire_Expert_Wizard_Hat Fire_Expert_Wizard_Robes Fire_Expert_Wizard_Bottoms Fire_Expert_Wizard_Boots Paladin_Gloves Silver_Diamond_Ring Elite_Amulet_of_Magic Magic_Wand_Powerful Rune_Shield_T_G Skull_Cape; prayers Mystic_Might Stone_Skin; spell IcicleVolley; course 80; pet none; potion none; pair none; Volcanic clears 99; Air clears 0. All named gear is granted conditionally, not obtained by a claimed route. Bank supplies are limited to the named gear, ammunition, food, spell runes and named consumables; extra shop bank slots are purchased only as needed. Prayer points are granted; unlisted pets, Astrology and course boosts are removed.; strict idle configuration). Ineligible or not selected: melvorF:Fire_Expert_Wizard_Hat, melvorF:Fire_Expert_Wizard_Robes, melvorF:Fire_Expert_Wizard_Bottoms, melvorF:Fire_Expert_Wizard_Boots, melvorF:IcicleVolley. Actual gear: melvorD:Magic_Wand_Powerful, melvorD:Rune_Shield_T_G, melvorF:Paladin_Gloves, melvorF:Skull_Cape, melvorD:Elite_Amulet_of_Magic, melvorF:Silver_Diamond_Ring.
  - **Planner:** Timed roadmap complete; no settled dungeon-clear credit shown.
  - **coverage:** The named level, slot compatibility or unlock does not permit this exact kit; no simulated result for a substituted loadout.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; The plain Potato reward or ordinary planting modifiers are not established; recheck them before projecting a harvest. Further Farming projection needs an unchanged setup and funded seed replacement; recheck after any gear, pet, pool-spending or plot change.; Woodcutting: the rate used by the action crossing Normal Tree mastery 10 is not verified.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="volcanic-cave-guide--manual-first"></a>

#### volcanic-cave-guide:manual-first

**Standard • manual eating.** Level-40 Adamant and a fast weapon are an active example (~13 minutes), not idle-safe; use high-healing food and preferably better gear.

**Inputs:** Conditional build: unspecified combat stats are set to 99; listed HP, modes, food, prayers, course, clears and gear are stated per variant. Gear is granted, not earned. Manual first clears do not establish repeat idle.

**Output:** Mode and prerequisites; actual selected kit, per-wave idle threshold and peak, clear time, food healing, prayer and rune usage; timed projection clear credit.. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight, evaluateDetailedDungeonClear; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab

<!-- evidence volcanic-cave-guide:manual-first a5990ef94dca910d7c24b34e0e82f55afe407278ef8736666acdbcca32027ffe -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md § Combat Rate & Idle-Safety Formulas; combat-status-effects.md § Stun, Freeze and Sleep

- **Standard: Adamant Sword** ([state 699](./part-10.md#state-699); fresh; Standard; Auto Eat 3; HP level 40; combat 40, Magic 40, Prayer 40, Slayer 40; owned gear Adamant_Helmet_T_G Adamant_Platebody_T_G Adamant_Platelegs_T_G Adamant_Boots_T_G Adamant_Shield_T_G Adamant_Gloves Adamant_Sword Knights_Cape Silver_Topaz_Necklace Silver_Diamond_Ring; prayers none; spell none; course none; pet none; potion none; pair Occultist + Minotaur; Volcanic clears 0; Air clears 0. All named gear is granted conditionally, not obtained by a claimed route. Bank supplies are limited to the named gear, ammunition, food, spell runes and named consumables; extra shop bank slots are purchased only as needed. Prayer points are granted; unlisted pets, Astrology and course boosts are removed.). Clear eligibility unresolved: named setup is incomplete. No repeat-clear rate established.
  - **Planner:** Timed roadmap complete; no settled dungeon-clear credit shown.
  - **coverage:** The named familiar pair or other requested effect is not represented; do not certify the substituted setup.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Fishing: the action's area or its fish, junk and special roll chances are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Standard: Safeguard option** ([state 699](./part-10.md#state-699); fresh; Standard; Auto Eat 3; HP level 40; combat 40, Magic 40, Prayer 40, Slayer 40; owned gear Adamant_Helmet_T_G Adamant_Platebody_T_G Adamant_Platelegs_T_G Adamant_Boots_T_G Adamant_Shield_T_G Adamant_Gloves Adamant_Sword Knights_Cape Silver_Topaz_Necklace Silver_Diamond_Ring; prayers Ultimate_Strength Safeguard; spell none; course none; pet none; potion none; pair Occultist + Minotaur; Volcanic clears 0; Air clears 0. All named gear is granted conditionally, not obtained by a claimed route. Bank supplies are limited to the named gear, ammunition, food, spell runes and named consumables; extra shop bank slots are purchased only as needed. Prayer points are granted; unlisted pets, Astrology and course boosts are removed.). Clear eligibility unresolved: named setup is incomplete. No repeat-clear rate established.
  - **Planner:** Timed roadmap complete; no settled dungeon-clear credit shown.
  - **coverage:** The named familiar pair or other requested effect is not represented; do not certify the substituted setup.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Fishing: the action's area or its fish, junk and special roll chances are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="volcanic-cave-guide--hardcore-idle"></a>

#### volcanic-cave-guide:hardcore-idle

**Hardcore idle • Melee, Melee Agility, Magic, Magic Agility.** Separate Hardcore Triangle idle builds need 890/950 HP, or 820/880 with Agility 50.

**Inputs:** Conditional build: unspecified combat stats are set to 99; listed HP, modes, food, prayers, course, clears and gear are stated per variant. Gear is granted, not earned. Manual first clears do not establish repeat idle.

**Output:** Mode and prerequisites; actual selected kit, per-wave idle threshold and peak, clear time, food healing, prayer and rune usage; timed projection clear credit.. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight, evaluateDetailedDungeonClear; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab

<!-- evidence volcanic-cave-guide:hardcore-idle 1c4039f70d7d252f63cd9a1f57f8b3fed37a9ea30780a1f89f466d4c3cb8b169 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md § Combat Rate & Idle-Safety Formulas; combat-status-effects.md § Stun, Freeze and Sleep

- **Hardcore: Melee** ([state 700](./part-10.md#state-700); fresh; Hardcore; Auto Eat 3; HP level 89; combat 99, Magic 99, Prayer 99, Slayer 99; owned gear Rune_Helmet_T_G Rune_Platebody_T_G Rune_Platelegs_T_G Rune_Boots_T_G Rune_Shield_T_G Paladin_Gloves Silver_Diamond_Ring Elite_Amulet_of_Defence Sunset_Rapier; prayers Incredible_Reflexes Chivalry; spell none; course none; pet none; potion none; pair none; Volcanic clears 0; Air clears 0. All named gear is granted conditionally, not obtained by a claimed route. Bank supplies are limited to the named gear, ammunition, food, spell runes and named consumables; extra shop bank slots are purchased only as needed. Prayer points are granted; unlisted pets, Astrology and course boosts are removed.; strict idle configuration). Verified idle component: 3.26 min/clear on average, 18.42 clears/h, DR 32%, peak 353 HP, minimum Auto Eat floor 356 HP. Estimated 14653.74 food-healing HP, 0 runes and 623.41 prayer points/clear. guide 32% DR, guide 11 clears/h.
  - **Planner:** Timed roadmap complete; no settled dungeon-clear credit shown.
  - Conditional component probe forces melee, melvorD:Sunset_Rapier, melvorD:Rune_Shield_T_G, melvorD:Rune_Helmet_T_G, melvorD:Rune_Platebody_T_G, melvorD:Rune_Platelegs_T_G, melvorD:Rune_Boots_T_G, melvorF:Paladin_Gloves, melvorD:Elite_Amulet_of_Defence, melvorF:Silver_Diamond_Ring, no spell and Chivalry, Incredible Reflexes. Those are component inputs, not the empty active equipment set in the timed overview. The stock and replenishment chain is not established. 
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; The plain Potato reward or ordinary planting modifiers are not established; recheck them before projecting a harvest. Further Farming projection needs an unchanged setup and funded seed replacement; recheck after any gear, pet, pool-spending or plot change.; Woodcutting: the rate used by the action crossing Normal Tree mastery 10 is not verified.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Hardcore: Melee Agility** ([state 701](./part-10.md#state-701); fresh; Hardcore; Auto Eat 3; HP level 82; combat 99, Magic 99, Prayer 99, Slayer 99; owned gear Rune_Helmet_T_G Rune_Platebody_T_G Rune_Platelegs_T_G Rune_Boots_T_G Rune_Shield_T_G Paladin_Gloves Silver_Diamond_Ring Elite_Amulet_of_Defence Sunset_Rapier; prayers Incredible_Reflexes Chivalry; spell none; course 50; pet none; potion none; pair none; Volcanic clears 0; Air clears 0. All named gear is granted conditionally, not obtained by a claimed route. Bank supplies are limited to the named gear, ammunition, food, spell runes and named consumables; extra shop bank slots are purchased only as needed. Prayer points are granted; unlisted pets, Astrology and course boosts are removed.; strict idle configuration). Verified idle component: 3.09 min/clear on average, 19.42 clears/h, DR 32%, peak 353 HP, minimum Auto Eat floor 356 HP. Estimated 12324.14 food-healing HP, 0 runes and 586.92 prayer points/clear. guide 32% DR, guide 11 clears/h.
  - **Planner:** Timed roadmap complete; no settled dungeon-clear credit shown.
  - Conditional component probe forces melee, melvorD:Sunset_Rapier, melvorD:Rune_Shield_T_G, melvorD:Rune_Helmet_T_G, melvorD:Rune_Platebody_T_G, melvorD:Rune_Platelegs_T_G, melvorD:Rune_Boots_T_G, melvorF:Paladin_Gloves, melvorD:Elite_Amulet_of_Defence, melvorF:Silver_Diamond_Ring, no spell and Chivalry, Incredible Reflexes. Those are component inputs, not the empty active equipment set in the timed overview. The stock and replenishment chain is not established. 
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; The plain Potato reward or ordinary planting modifiers are not established; recheck them before projecting a harvest. Further Farming projection needs an unchanged setup and funded seed replacement; recheck after any gear, pet, pool-spending or plot change.; Woodcutting: the rate used by the action crossing Normal Tree mastery 10 is not verified.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Hardcore: Magic** ([state 702](./part-10.md#state-702); fresh; Hardcore; Auto Eat 3; HP level 95; combat 99, Magic 99, Prayer 99, Slayer 99; owned gear Air_Expert_Wizard_Hat Air_Expert_Wizard_Robes Air_Expert_Wizard_Bottoms Air_Expert_Wizard_Boots Paladin_Gloves Silver_Diamond_Ring Elite_Amulet_of_Magic Magic_Wand_Powerful Rune_Shield_T_G; prayers Mystic_Lore Mystic_Might; spell WindSurge; course none; pet none; potion none; pair none; Volcanic clears 0; Air clears 0. All named gear is granted conditionally, not obtained by a claimed route. Bank supplies are limited to the named gear, ammunition, food, spell runes and named consumables; extra shop bank slots are purchased only as needed. Prayer points are granted; unlisted pets, Astrology and course boosts are removed.; strict idle configuration). Verified idle component: 4.37 min/clear on average, 13.72 clears/h, DR 32%, peak 380 HP, minimum Auto Eat floor 380 HP. Estimated 24377.09 food-healing HP, 1008.57 runes and 458.44 prayer points/clear. guide 32% DR, guide 9 clears/h.
  - **Planner:** Timed roadmap complete; no settled dungeon-clear credit shown.
  - Conditional component probe forces magic, melvorD:Magic_Wand_Powerful, melvorD:Rune_Shield_T_G, melvorF:Air_Expert_Wizard_Hat, melvorF:Air_Expert_Wizard_Robes, melvorF:Air_Expert_Wizard_Bottoms, melvorF:Air_Expert_Wizard_Boots, melvorF:Paladin_Gloves, melvorD:Elite_Amulet_of_Magic, melvorF:Silver_Diamond_Ring, Wind Surge and Mystic Might, Mystic Lore. Those are component inputs, not the empty active equipment set in the timed overview. The stock and replenishment chain is not established. 
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; The plain Potato reward or ordinary planting modifiers are not established; recheck them before projecting a harvest. Further Farming projection needs an unchanged setup and funded seed replacement; recheck after any gear, pet, pool-spending or plot change.; Woodcutting: the rate used by the action crossing Normal Tree mastery 10 is not verified.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Hardcore: Magic Agility** ([state 703](./part-10.md#state-703); fresh; Hardcore; Auto Eat 3; HP level 88; combat 99, Magic 99, Prayer 99, Slayer 99; owned gear Air_Expert_Wizard_Hat Air_Expert_Wizard_Robes Air_Expert_Wizard_Bottoms Air_Expert_Wizard_Boots Paladin_Gloves Silver_Diamond_Ring Elite_Amulet_of_Magic Magic_Wand_Powerful Rune_Shield_T_G; prayers Mystic_Lore Mystic_Might; spell WindSurge; course 50; pet none; potion none; pair none; Volcanic clears 0; Air clears 0. All named gear is granted conditionally, not obtained by a claimed route. Bank supplies are limited to the named gear, ammunition, food, spell runes and named consumables; extra shop bank slots are purchased only as needed. Prayer points are granted; unlisted pets, Astrology and course boosts are removed.; strict idle configuration). Verified idle component: 4.26 min/clear on average, 14.09 clears/h, DR 32%, peak 380 HP, minimum Auto Eat floor 380 HP. Estimated 21321.37 food-healing HP, 979.1 runes and 445.04 prayer points/clear. guide 32% DR, guide 9 clears/h.
  - **Planner:** Timed roadmap complete; no settled dungeon-clear credit shown.
  - Conditional component probe forces magic, melvorD:Magic_Wand_Powerful, melvorD:Rune_Shield_T_G, melvorF:Air_Expert_Wizard_Hat, melvorF:Air_Expert_Wizard_Robes, melvorF:Air_Expert_Wizard_Bottoms, melvorF:Air_Expert_Wizard_Boots, melvorF:Paladin_Gloves, melvorD:Elite_Amulet_of_Magic, melvorF:Silver_Diamond_Ring, Wind Surge and Mystic Might, Mystic Lore. Those are component inputs, not the empty active equipment set in the timed overview. The stock and replenishment chain is not established. 
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; The plain Potato reward or ordinary planting modifiers are not established; recheck them before projecting a harvest. Further Farming projection needs an unchanged setup and funded seed replacement; recheck after any gear, pet, pool-spending or plot change.; Woodcutting: the rate used by the action crossing Normal Tree mastery 10 is not verified.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="volcanic-cave-guide--manual-melee"></a>

#### volcanic-cave-guide:manual-melee

**Ancient Relics • pre-God manual melee.** At combat cap 65 Rune and Adamant armour take similar time; Rune Claw ~4.5 minutes vs Ice Sword ~6 and ~230 vs 260 Lobster.

**Inputs:** Conditional build: unspecified combat stats are set to 99; listed HP, modes, food, prayers, course, clears and gear are stated per variant. Gear is granted, not earned. Manual first clears do not establish repeat idle.

**Output:** Mode and prerequisites; actual selected kit, per-wave idle threshold and peak, clear time, food healing, prayer and rune usage; timed projection clear credit.. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight, evaluateDetailedDungeonClear; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab

<!-- evidence volcanic-cave-guide:manual-melee e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855 -->

**Evidence:** combat-and-drops-mechanics.md § Combat Rate & Idle-Safety Formulas; combat-status-effects.md § Stun, Freeze and Sleep

**Not modeled:** This source section is specific to Ancient Relics progression and its level caps. Hardcore is not an equivalent save mode; manual eating and relic unlocks are not replayed.

<a id="volcanic-cave-guide--manual-magic"></a>

#### volcanic-cave-guide:manual-magic

**Ancient Relics • pre-God manual magic.** Earth Surge is about 4 minutes/200 Lobster versus Earth Bolt ~5 minutes/270 Lobster; Witch + Yak helps avoid interruptions.

**Inputs:** Conditional build: unspecified combat stats are set to 99; listed HP, modes, food, prayers, course, clears and gear are stated per variant. Gear is granted, not earned. Manual first clears do not establish repeat idle.

**Output:** Mode and prerequisites; actual selected kit, per-wave idle threshold and peak, clear time, food healing, prayer and rune usage; timed projection clear credit.. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight, evaluateDetailedDungeonClear; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab

<!-- evidence volcanic-cave-guide:manual-magic e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855 -->

**Evidence:** combat-and-drops-mechanics.md § Combat Rate & Idle-Safety Formulas; combat-status-effects.md § Stun, Freeze and Sleep

**Not modeled:** This source section is specific to Ancient Relics progression and its level caps. Hardcore is not an equivalent save mode; manual eating and relic unlocks are not replayed.

<a id="volcanic-cave-guide--progression"></a>

#### volcanic-cave-guide:progression

**Goals and progression.** One clear unlocks Air God and Fire Cape; 50/100 clear tasks, Infernal Stronghold and Ancient Magicks; Ancient Armour set probabilities 640/817/1,377 clears and alternative 2–5 manual Air clears.

**Inputs:** The snapshot is fixed and the source advice is a hypothesis, not verified mechanics.

**Output:** Current-save eligibility, comparable time, safety and upkeep where representable.. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight, evaluateDetailedDungeonClear; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab

<!-- evidence volcanic-cave-guide:progression e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855 -->

**Evidence:** combat-and-drops-mechanics.md § Combat Rate & Idle-Safety Formulas; combat-status-effects.md § Stun, Freeze and Sleep

**Not modeled:** The set goal and full multi-stage route are not specified as a shared planner objective. Run 0/1/50/99/100 clear decision points and compare same-target stages only when unlocks, tasks, stock and manual transition can be tracked without inventing a sequence.

<a id="volcanic-cave-guide--named-chest"></a>

#### volcanic-cave-guide:named-chest

**Loot goals • named items.** Ancient Armour set probabilities are stated as 50% by 640 clears, 75% by 817 and 95% by 1,377.

**Inputs:** Only melvorD:Ancient_Helmet, melvorD:Ancient_Platebody, melvorD:Ancient_Platelegs, melvorD:Ancient_Shield from melvorD:Elite_Chest; one independent chest per clear, no doubling, no prior ownership. The source may mean a different all-drops set.

**Output:** Per-item chest probabilities and average opens for all named items.. **Code:** rates.ts: computeCouponCollectorOpens; items-sim.ts: chestGroups and creditDungeon

<!-- evidence volcanic-cave-guide:named-chest 4c9d1aae96cdb89ba1f591bb3970cbd3a01761ffc7ee236f1a945bf54f1d518e -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md § Multi-Item Chest / Drop-Table Coupon-Collector; pinned catalog chest sources.

- **Fresh, zero owned; one chest per clear** ([state 1](./part-10.md#state-1); fresh). Named target drop probabilities: melvorD:Ancient_Helmet 0.415%, melvorD:Ancient_Platebody 0.277%, melvorD:Ancient_Platelegs 0.277%, melvorD:Ancient_Shield 0.415%. Average 640.371 opens to collect the named set.
  - **Planner:** Timed roadmap complete; no dungeon-clear credit returned.
  - The probabilities are per chest, not a measured player clear rate; source figures may use a different set, loot doubling or other assumptions. The average does not establish a chance of completion by a given count.
  - **evidence:** Confirm the source simulation’s exact item set and loot-doubling assumptions before treating disagreement as a mechanics error.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Fishing: the action's area or its fish, junk and special roll chances are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Excluded: Ancient Relics progression rules; Adventure.** Relic bonuses, cap increases, dungeon order imposed by caps and Adventure unlock prices do not apply to Standard/Hardcore. Reusable manual sets and explicitly shared idle sets are separate probes.

### [Infernal Stronghold/Guide · revision 86950](https://wiki.melvoridle.com/index.php?title=Infernal_Stronghold/Guide&oldid=86950)

[infernal-stronghold-guide](../strategies/infernal-stronghold-guide.md). Version not stated.

<a id="infernal-stronghold-guide--standard-manual"></a>

#### infernal-stronghold-guide:standard-manual

**Standard • pre-Ancient manual first clear.** Rune + Sunset Rapier with Chivalry/Stone Skin and DR III before Infernal Cape; spam eat after stuns.

**Inputs:** Conditional build: unspecified combat stats are set to 99; listed HP, modes, food, prayers, course, clears and gear are stated per variant. Gear is granted, not earned. Manual first clears do not establish repeat idle.

**Output:** Mode and prerequisites; actual selected kit, per-wave idle threshold and peak, clear time, food healing, prayer and rune usage; timed projection clear credit.. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight, evaluateDetailedDungeonClear; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab

<!-- evidence infernal-stronghold-guide:standard-manual 0d5f72afd450a20b6454182cd050af70ee243a2ef9f90b590144a3b9d6dcacc3 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md § Combat Rate & Idle-Safety Formulas; combat-status-effects.md § Stun, Freeze and Sleep

- **Standard: Pre-Ancient** ([state 704](./part-10.md#state-704); fresh; Standard; Auto Eat 3; HP level 80; combat 80, Magic 80, Prayer 80, Slayer 75; owned gear Rune_Helmet_T_G Rune_Platebody_T_G Rune_Platelegs_T_G Rune_Boots_T_G Rune_Shield_T_G Paladin_Gloves Silver_Diamond_Ring Elite_Amulet_of_Defence Fire_Cape Sunset_Rapier; prayers Stone_Skin Chivalry; spell none; course none; pet none; potion III; pair Witch + Yak; Volcanic clears 100; Air clears 0. All named gear is granted conditionally, not obtained by a claimed route. Bank supplies are limited to the named gear, ammunition, food, spell runes and named consumables; extra shop bank slots are purchased only as needed. Prayer points are granted; unlisted pets, Astrology and course boosts are removed.). Clear eligibility unresolved: named setup is incomplete. No repeat-clear rate established.
  - **Planner:** Timed roadmap complete; no settled dungeon-clear credit shown.
  - **coverage:** The named familiar pair or other requested effect is not represented; do not certify the substituted setup.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Fishing: the action's area or its fish, junk and special roll chances are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="infernal-stronghold-guide--standard-ancient"></a>

#### infernal-stronghold-guide:standard-ancient

**Standard • Ancient auto-eat clears.** Ancient melee can auto-eat but upkeep discourages unattended farming; defence swaps only after checking DR.

**Inputs:** Conditional build: unspecified combat stats are set to 99; listed HP, modes, food, prayers, course, clears and gear are stated per variant. Gear is granted, not earned. Manual first clears do not establish repeat idle.

**Output:** Mode and prerequisites; actual selected kit, per-wave idle threshold and peak, clear time, food healing, prayer and rune usage; timed projection clear credit.. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight, evaluateDetailedDungeonClear; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab

<!-- evidence infernal-stronghold-guide:standard-ancient 2c0609d0f87a5351b9cd7a250cd5068c7d4803d5fc0561b5c6d6b35c36dc72e7 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md § Combat Rate & Idle-Safety Formulas; combat-status-effects.md § Stun, Freeze and Sleep

- **Standard: Fire Cape** ([state 705](./part-10.md#state-705); fresh; Standard; Auto Eat 3; HP level 94; combat 90, Magic 90, Prayer 90, Slayer 75; owned gear Ancient_Helmet_T_G Ancient_Platebody_T_G Ancient_Platelegs_T_G Rune_Boots_T_G Paladin_Gloves Fire_Cape Elite_Amulet_of_Defence Silver_Diamond_Ring Ancient_Claw Ancient_Shield_T_G; prayers Stone_Skin Chivalry; spell none; course none; pet none; potion IV; pair Witch + Yak; Volcanic clears 100; Air clears 0. All named gear is granted conditionally, not obtained by a claimed route. Bank supplies are limited to the named gear, ammunition, food, spell runes and named consumables; extra shop bank slots are purchased only as needed. Prayer points are granted; unlisted pets, Astrology and course boosts are removed.; strict idle configuration). Clear eligibility unresolved: named setup is incomplete. No repeat-clear rate established.
  - **Planner:** Timed roadmap complete; no settled dungeon-clear credit shown.
  - **coverage:** The named familiar pair or other requested effect is not represented; do not certify the substituted setup.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Fishing: the action's area or its fish, junk and special roll chances are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Standard: Leonardo** ([state 706](./part-10.md#state-706); fresh; Standard; Auto Eat 3; HP level 92; combat 90, Magic 90, Prayer 90, Slayer 75; owned gear Ancient_Helmet_T_G Ancient_Platebody_T_G Ancient_Platelegs_T_G Rune_Boots_T_G Paladin_Gloves Fire_Cape Elite_Amulet_of_Defence Silver_Diamond_Ring Ancient_Claw Ancient_Shield_T_G; prayers Stone_Skin Chivalry; spell none; course none; pet Leonardo; potion IV; pair Witch + Yak; Volcanic clears 100; Air clears 0. All named gear is granted conditionally, not obtained by a claimed route. Bank supplies are limited to the named gear, ammunition, food, spell runes and named consumables; extra shop bank slots are purchased only as needed. Prayer points are granted; unlisted pets, Astrology and course boosts are removed.; strict idle configuration). Clear eligibility unresolved: named setup is incomplete. No repeat-clear rate established.
  - **Planner:** Timed roadmap complete; no settled dungeon-clear credit shown.
  - **coverage:** The named familiar pair or other requested effect is not represented; do not certify the substituted setup.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Fishing: the action's area or its fish, junk and special roll chances are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Standard: Infernal Cape** ([state 707](./part-10.md#state-707); fresh; Standard; Auto Eat 3; HP level 94; combat 90, Magic 90, Prayer 90, Slayer 75; owned gear Ancient_Helmet_T_G Ancient_Platebody_T_G Ancient_Platelegs_T_G Rune_Boots_T_G Paladin_Gloves Infernal_Cape Elite_Amulet_of_Defence Silver_Diamond_Ring Ancient_Claw Ancient_Shield_T_G; prayers Stone_Skin Chivalry; spell none; course none; pet none; potion IV; pair Witch + Yak; Volcanic clears 100; Air clears 0. All named gear is granted conditionally, not obtained by a claimed route. Bank supplies are limited to the named gear, ammunition, food, spell runes and named consumables; extra shop bank slots are purchased only as needed. Prayer points are granted; unlisted pets, Astrology and course boosts are removed.; strict idle configuration). Clear eligibility unresolved: named setup is incomplete. No repeat-clear rate established.
  - **Planner:** Timed roadmap complete; no settled dungeon-clear credit shown.
  - **coverage:** The named familiar pair or other requested effect is not represented; do not certify the substituted setup.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Fishing: the action's area or its fish, junk and special roll chances are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Standard: Dragonfire Shield** ([state 708](./part-10.md#state-708); fresh; Standard; Auto Eat 3; HP level 94; combat 90, Magic 90, Prayer 90, Slayer 75; owned gear Ancient_Helmet_T_G Ancient_Platebody_T_G Ancient_Platelegs_T_G Rune_Boots_T_G Paladin_Gloves Fire_Cape Elite_Amulet_of_Defence Silver_Diamond_Ring Ancient_Claw Dragonfire_Shield; prayers Stone_Skin Chivalry; spell none; course none; pet none; potion IV; pair Witch + Yak; Volcanic clears 100; Air clears 0. All named gear is granted conditionally, not obtained by a claimed route. Bank supplies are limited to the named gear, ammunition, food, spell runes and named consumables; extra shop bank slots are purchased only as needed. Prayer points are granted; unlisted pets, Astrology and course boosts are removed.; strict idle configuration). Clear eligibility unresolved: named setup is incomplete. No repeat-clear rate established.
  - **Planner:** Timed roadmap complete; no settled dungeon-clear credit shown.
  - **coverage:** The named familiar pair or other requested effect is not represented; do not certify the substituted setup.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Fishing: the action's area or its fish, junk and special roll chances are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Standard: Diamond Luck** ([state 709](./part-10.md#state-709); fresh; Standard; Auto Eat 3; HP level 94; combat 90, Magic 90, Prayer 90, Slayer 75; owned gear Ancient_Helmet_T_G Ancient_Platebody_T_G Ancient_Platelegs_T_G Rune_Boots_T_G Paladin_Gloves Fire_Cape Elite_Amulet_of_Defence Silver_Diamond_Ring Ancient_Claw Ancient_Shield_T_G; prayers Stone_Skin Chivalry; spell none; course none; pet none; potion Luck; pair Witch + Yak; Volcanic clears 100; Air clears 0. All named gear is granted conditionally, not obtained by a claimed route. Bank supplies are limited to the named gear, ammunition, food, spell runes and named consumables; extra shop bank slots are purchased only as needed. Prayer points are granted; unlisted pets, Astrology and course boosts are removed.; strict idle configuration). Clear eligibility unresolved: named setup is incomplete. No repeat-clear rate established.
  - **Planner:** Timed roadmap complete; no settled dungeon-clear credit shown.
  - **coverage:** The named familiar pair or other requested effect is not represented; do not certify the substituted setup.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Fishing: the action's area or its fish, junk and special roll chances are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Standard: Sandstorm** ([state 710](./part-10.md#state-710); fresh; Standard; Auto Eat 3; HP level 94; combat 90, Magic 90, Prayer 90, Slayer 75; owned gear Ancient_Helmet_T_G Ancient_Platebody_T_G Ancient_Platelegs_T_G Rune_Boots_T_G Paladin_Gloves Fire_Cape Elite_Amulet_of_Defence Sandstorm_Ring Ancient_Claw Ancient_Shield_T_G; prayers Stone_Skin Chivalry; spell none; course none; pet none; potion IV; pair Witch + Yak; Volcanic clears 100; Air clears 0. All named gear is granted conditionally, not obtained by a claimed route. Bank supplies are limited to the named gear, ammunition, food, spell runes and named consumables; extra shop bank slots are purchased only as needed. Prayer points are granted; unlisted pets, Astrology and course boosts are removed.; strict idle configuration). Clear eligibility unresolved: named setup is incomplete. No repeat-clear rate established.
  - **Planner:** Timed roadmap complete; no settled dungeon-clear credit shown.
  - **coverage:** The named familiar pair or other requested effect is not represented; do not certify the substituted setup.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Fishing: the action's area or its fish, junk and special roll chances are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="infernal-stronghold-guide--standard-idle"></a>

#### infernal-stronghold-guide:standard-idle

**Standard • dedicated melee idle.** 1,030 HP and uninterrupted DR potion/tablet supplies; Infernal Cape, Dragonfire Shield and Ancient Claw.

**Inputs:** Conditional build: unspecified combat stats are set to 99; listed HP, modes, food, prayers, course, clears and gear are stated per variant. Gear is granted, not earned. Manual first clears do not establish repeat idle.

**Output:** Mode and prerequisites; actual selected kit, per-wave idle threshold and peak, clear time, food healing, prayer and rune usage; timed projection clear credit.. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight, evaluateDetailedDungeonClear; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab

<!-- evidence infernal-stronghold-guide:standard-idle f06f60226451aa8ec44dedd92b612e6a304a2ad818c0ab72dd429bb37d198c9a -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md § Combat Rate & Idle-Safety Formulas; combat-status-effects.md § Stun, Freeze and Sleep

- **Standard: Infernal_Cape** ([state 711](./part-10.md#state-711); fresh; Standard; Auto Eat 3; HP level 96; combat 99, Magic 99, Prayer 99, Slayer 99; owned gear Ancient_Helmet_T_G Ancient_Platebody_T_G Ancient_Platelegs_T_G Rune_Boots_T_G Ancient_Dhide_Vambraces_U Infernal_Cape Elite_Amulet_of_Defence Silver_Diamond_Ring Ancient_Claw Dragonfire_Shield; prayers Stone_Skin Chivalry; spell none; course 50; pet none; potion III; pair Witch + Yak; Volcanic clears 100; Air clears 0. All named gear is granted conditionally, not obtained by a claimed route. Bank supplies are limited to the named gear, ammunition, food, spell runes and named consumables; extra shop bank slots are purchased only as needed. Prayer points are granted; unlisted pets, Astrology and course boosts are removed.; strict idle configuration). Clear eligibility unresolved: named setup is incomplete. No repeat-clear rate established.
  - **Planner:** Timed roadmap complete; no settled dungeon-clear credit shown.
  - **coverage:** The named familiar pair or other requested effect is not represented; do not certify the substituted setup.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; The plain Potato reward or ordinary planting modifiers are not established; recheck them before projecting a harvest. Further Farming projection needs an unchanged setup and funded seed replacement; recheck after any gear, pet, pool-spending or plot change.; Fishing: the action's area or its fish, junk and special roll chances are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Standard: Fire_Cape** ([state 712](./part-10.md#state-712); fresh; Standard; Auto Eat 3; HP level 96; combat 99, Magic 99, Prayer 99, Slayer 99; owned gear Ancient_Helmet_T_G Ancient_Platebody_T_G Ancient_Platelegs_T_G Rune_Boots_T_G Ancient_Dhide_Vambraces_U Fire_Cape Elite_Amulet_of_Defence Silver_Diamond_Ring Ancient_Claw Dragonfire_Shield; prayers Stone_Skin Chivalry; spell none; course 50; pet none; potion III; pair Witch + Yak; Volcanic clears 100; Air clears 0. All named gear is granted conditionally, not obtained by a claimed route. Bank supplies are limited to the named gear, ammunition, food, spell runes and named consumables; extra shop bank slots are purchased only as needed. Prayer points are granted; unlisted pets, Astrology and course boosts are removed.; strict idle configuration). Clear eligibility unresolved: named setup is incomplete. No repeat-clear rate established.
  - **Planner:** Timed roadmap complete; no settled dungeon-clear credit shown.
  - **coverage:** The named familiar pair or other requested effect is not represented; do not certify the substituted setup.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; The plain Potato reward or ordinary planting modifiers are not established; recheck them before projecting a harvest. Further Farming projection needs an unchanged setup and funded seed replacement; recheck after any gear, pet, pool-spending or plot change.; Fishing: the action's area or its fish, junk and special roll chances are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="infernal-stronghold-guide--standard-late-magic"></a>

#### infernal-stronghold-guide:standard-late-magic

**Standard • late magic idle.** Post-Water Slicing Winds with Glacia is claimed faster than melee; Signet adds GP but loses Infernal Core doubling versus Ring of Wealth.

**Inputs:** Conditional build: unspecified combat stats are set to 99; listed HP, modes, food, prayers, course, clears and gear are stated per variant. Gear is granted, not earned. Manual first clears do not establish repeat idle.

**Output:** Mode and prerequisites; actual selected kit, per-wave idle threshold and peak, clear time, food healing, prayer and rune usage; timed projection clear credit.. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight, evaluateDetailedDungeonClear; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab

<!-- evidence infernal-stronghold-guide:standard-late-magic 3678194223e745b84e054c25dc1901179adf3bfc8e81a9d0764ef8539aad31dd -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md § Combat Rate & Idle-Safety Formulas; combat-status-effects.md § Stun, Freeze and Sleep

- **Standard: Ring_Of_Wealth** ([state 713](./part-10.md#state-713); fresh; Standard; Auto Eat 3; HP level 99; combat 99, Magic 99, Prayer 99, Slayer 99; owned gear Glacia_God_Helmet Glacia_God_Platebody Glacia_God_Platelegs Glacia_God_Boots Glacia_God_Gloves Skull_Cape Elite_Amulet_of_Magic Air_Imbued_Wand Scaled_Shield Chapeau_Noir Ring_Of_Wealth; prayers Mystic_Might Mystic_Mastery; spell SlicingWinds; course none; pet none; potion none; pair none; Volcanic clears 100; Air clears 1. All named gear is granted conditionally, not obtained by a claimed route. Bank supplies are limited to the named gear, ammunition, food, spell runes and named consumables; extra shop bank slots are purchased only as needed. Prayer points are granted; unlisted pets, Astrology and course boosts are removed.; strict idle configuration). Ineligible or not selected: melvorF:Chapeau_Noir. Actual gear: melvorF:Air_Imbued_Wand, melvorF:Scaled_Shield, melvorF:Glacia_God_Helmet, melvorF:Glacia_God_Platebody, melvorF:Glacia_God_Platelegs, melvorF:Glacia_God_Boots, melvorF:Glacia_God_Gloves, melvorF:Skull_Cape, melvorD:Elite_Amulet_of_Magic, melvorF:Ring_Of_Wealth.
  - **Planner:** Timed roadmap complete; no settled dungeon-clear credit shown.
  - **coverage:** The named level, slot compatibility or unlock does not permit this exact kit; no simulated result for a substituted loadout.
  - **Limits:** Cape blocked: Combat food, rune and prayer resupply rates are not individually verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Fishing: the action's area or its fish, junk and special roll chances are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Standard: Aorpheats_Signet_Ring** ([state 714](./part-10.md#state-714); fresh; Standard; Auto Eat 3; HP level 99; combat 99, Magic 99, Prayer 99, Slayer 99; owned gear Glacia_God_Helmet Glacia_God_Platebody Glacia_God_Platelegs Glacia_God_Boots Glacia_God_Gloves Skull_Cape Elite_Amulet_of_Magic Air_Imbued_Wand Scaled_Shield Chapeau_Noir Aorpheats_Signet_Ring; prayers Mystic_Might Mystic_Mastery; spell SlicingWinds; course none; pet none; potion none; pair none; Volcanic clears 100; Air clears 1. All named gear is granted conditionally, not obtained by a claimed route. Bank supplies are limited to the named gear, ammunition, food, spell runes and named consumables; extra shop bank slots are purchased only as needed. Prayer points are granted; unlisted pets, Astrology and course boosts are removed.; strict idle configuration). Ineligible or not selected: melvorF:Chapeau_Noir. Actual gear: melvorF:Air_Imbued_Wand, melvorF:Scaled_Shield, melvorF:Glacia_God_Helmet, melvorF:Glacia_God_Platebody, melvorF:Glacia_God_Platelegs, melvorF:Glacia_God_Boots, melvorF:Glacia_God_Gloves, melvorF:Skull_Cape, melvorD:Elite_Amulet_of_Magic, melvorD:Aorpheats_Signet_Ring.
  - **Planner:** Timed roadmap complete; no settled dungeon-clear credit shown.
  - **coverage:** The named level, slot compatibility or unlock does not permit this exact kit; no simulated result for a substituted loadout.
  - **Limits:** Cape blocked: Combat food, rune and prayer resupply rates are not individually verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Fishing: the action's area or its fish, junk and special roll chances are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="infernal-stronghold-guide--post-god-melee"></a>

#### infernal-stronghold-guide:post-god-melee

**Ancient Relics • post-God melee.** Terran/Claw ~8 min/290 Lobster; Rapier ~9 min/310; manual unless DR IV.

**Inputs:** Conditional build: unspecified combat stats are set to 99; listed HP, modes, food, prayers, course, clears and gear are stated per variant. Gear is granted, not earned. Manual first clears do not establish repeat idle.

**Output:** Mode and prerequisites; actual selected kit, per-wave idle threshold and peak, clear time, food healing, prayer and rune usage; timed projection clear credit.. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight, evaluateDetailedDungeonClear; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab

<!-- evidence infernal-stronghold-guide:post-god-melee e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855 -->

**Evidence:** combat-and-drops-mechanics.md § Combat Rate & Idle-Safety Formulas; combat-status-effects.md § Stun, Freeze and Sleep

**Not modeled:** This source section is specific to Ancient Relics progression and its level caps. Hardcore is not an equivalent save mode; manual eating and relic unlocks are not replayed.

<a id="infernal-stronghold-guide--hardcore-idle"></a>

#### infernal-stronghold-guide:hardcore-idle

**Hardcore idle • Pre-God magic no Agility, Pre-God magic Agility, Pre-God melee no Agility, Pre-God melee Agility, Post-God Gust no Agility, Post-God Gust Agility, Cloudburst no Agility, Cloudburst Agility, Post-God melee no Agility, Post-God melee Agility.** Pre/post-God Hardcore idle and 70-HP Agility alternatives are distinct from active clears.

**Inputs:** Conditional build: unspecified combat stats are set to 99; listed HP, modes, food, prayers, course, clears and gear are stated per variant. Gear is granted, not earned. Manual first clears do not establish repeat idle.

**Output:** Mode and prerequisites; actual selected kit, per-wave idle threshold and peak, clear time, food healing, prayer and rune usage; timed projection clear credit.. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight, evaluateDetailedDungeonClear; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab

<!-- evidence infernal-stronghold-guide:hardcore-idle 66cf6b76f1133f439734ad7b41a3434db3c3b0f1c3f6e291f21197e76e26c10c -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md § Combat Rate & Idle-Safety Formulas; combat-status-effects.md § Stun, Freeze and Sleep

- **Hardcore: Pre-God magic no Agility** ([state 715](./part-10.md#state-715); fresh; Hardcore; Auto Eat 3; HP level 93; combat 99, Magic 99, Prayer 99, Slayer 99; owned gear Air_Expert_Wizard_Hat Air_Expert_Wizard_Robes Air_Expert_Wizard_Bottoms Air_Expert_Wizard_Boots Paladin_Gloves Fire_Cape Elite_Amulet_of_Magic Silver_Diamond_Ring Magic_Wand_Powerful Rune_Shield_T_G; prayers Augury Mystic_Mastery; spell SlicingWinds; course none; pet none; potion IV; pair Witch + Yak; Volcanic clears 100; Air clears 0. All named gear is granted conditionally, not obtained by a claimed route. Bank supplies are limited to the named gear, ammunition, food, spell runes and named consumables; extra shop bank slots are purchased only as needed. Prayer points are granted; unlisted pets, Astrology and course boosts are removed.; strict idle configuration). Clear eligibility unresolved: named setup is incomplete. No repeat-clear rate established.
  - **Planner:** Timed roadmap complete; no settled dungeon-clear credit shown.
  - **coverage:** The named familiar pair or other requested effect is not represented; do not certify the substituted setup.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; The plain Potato reward or ordinary planting modifiers are not established; recheck them before projecting a harvest. Further Farming projection needs an unchanged setup and funded seed replacement; recheck after any gear, pet, pool-spending or plot change.; Woodcutting: the rate used by the action crossing Normal Tree mastery 10 is not verified.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Hardcore: Pre-God magic Agility** ([state 716](./part-10.md#state-716); fresh; Hardcore; Auto Eat 3; HP level 86; combat 99, Magic 99, Prayer 99, Slayer 99; owned gear Air_Expert_Wizard_Hat Air_Expert_Wizard_Robes Air_Expert_Wizard_Bottoms Air_Expert_Wizard_Boots Paladin_Gloves Fire_Cape Elite_Amulet_of_Magic Silver_Diamond_Ring Magic_Wand_Powerful Rune_Shield_T_G; prayers Augury Mystic_Mastery; spell SlicingWinds; course 50; pet none; potion IV; pair Witch + Yak; Volcanic clears 100; Air clears 0. All named gear is granted conditionally, not obtained by a claimed route. Bank supplies are limited to the named gear, ammunition, food, spell runes and named consumables; extra shop bank slots are purchased only as needed. Prayer points are granted; unlisted pets, Astrology and course boosts are removed.; strict idle configuration). Clear eligibility unresolved: named setup is incomplete. No repeat-clear rate established.
  - **Planner:** Timed roadmap complete; no settled dungeon-clear credit shown.
  - **coverage:** The named familiar pair or other requested effect is not represented; do not certify the substituted setup.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; The plain Potato reward or ordinary planting modifiers are not established; recheck them before projecting a harvest. Further Farming projection needs an unchanged setup and funded seed replacement; recheck after any gear, pet, pool-spending or plot change.; Woodcutting: the rate used by the action crossing Normal Tree mastery 10 is not verified.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Hardcore: Pre-God melee no Agility** ([state 717](./part-10.md#state-717); fresh; Hardcore; Auto Eat 3; HP level 92; combat 99, Magic 99, Prayer 99, Slayer 99; owned gear Ancient_Helmet_T_G Ancient_Platebody_T_G Ancient_Platelegs_T_G Dragon_Boots_T_G Paladin_Gloves Fire_Cape Elite_Amulet_of_Defence Silver_Diamond_Ring Sunset_Rapier Ancient_Shield_T_G; prayers Stone_Skin Piety; spell none; course none; pet none; potion IV; pair Witch + Yak; Volcanic clears 100; Air clears 0. All named gear is granted conditionally, not obtained by a claimed route. Bank supplies are limited to the named gear, ammunition, food, spell runes and named consumables; extra shop bank slots are purchased only as needed. Prayer points are granted; unlisted pets, Astrology and course boosts are removed.; strict idle configuration). Clear eligibility unresolved: named setup is incomplete. No repeat-clear rate established.
  - **Planner:** Timed roadmap complete; no settled dungeon-clear credit shown.
  - **coverage:** The named familiar pair or other requested effect is not represented; do not certify the substituted setup.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; The plain Potato reward or ordinary planting modifiers are not established; recheck them before projecting a harvest. Further Farming projection needs an unchanged setup and funded seed replacement; recheck after any gear, pet, pool-spending or plot change.; Woodcutting: the rate used by the action crossing Normal Tree mastery 10 is not verified.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Hardcore: Pre-God melee Agility** ([state 718](./part-10.md#state-718); fresh; Hardcore; Auto Eat 3; HP level 85; combat 99, Magic 99, Prayer 99, Slayer 99; owned gear Ancient_Helmet_T_G Ancient_Platebody_T_G Ancient_Platelegs_T_G Dragon_Boots_T_G Paladin_Gloves Fire_Cape Elite_Amulet_of_Defence Silver_Diamond_Ring Sunset_Rapier Ancient_Shield_T_G; prayers Stone_Skin Piety; spell none; course 50; pet none; potion IV; pair Witch + Yak; Volcanic clears 100; Air clears 0. All named gear is granted conditionally, not obtained by a claimed route. Bank supplies are limited to the named gear, ammunition, food, spell runes and named consumables; extra shop bank slots are purchased only as needed. Prayer points are granted; unlisted pets, Astrology and course boosts are removed.; strict idle configuration). Clear eligibility unresolved: named setup is incomplete. No repeat-clear rate established.
  - **Planner:** Timed roadmap complete; no settled dungeon-clear credit shown.
  - **coverage:** The named familiar pair or other requested effect is not represented; do not certify the substituted setup.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; The plain Potato reward or ordinary planting modifiers are not established; recheck them before projecting a harvest. Further Farming projection needs an unchanged setup and funded seed replacement; recheck after any gear, pet, pool-spending or plot change.; Woodcutting: the rate used by the action crossing Normal Tree mastery 10 is not verified.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Hardcore: Post-God Gust no Agility** ([state 719](./part-10.md#state-719); fresh; Hardcore; Auto Eat 3; HP level 81; combat 99, Magic 99, Prayer 99, Slayer 99; owned gear Glacia_God_Helmet Glacia_God_Platebody Glacia_God_Platelegs Glacia_God_Boots Glacia_God_Gloves Fire_Cape Elite_Amulet_of_Magic Silver_Diamond_Ring Magic_Wand_Elite Rune_Shield_T_G; prayers Mystic_Mastery Augury; spell Gust; course none; pet none; potion none; pair Witch + Yak; Volcanic clears 100; Air clears 100. All named gear is granted conditionally, not obtained by a claimed route. Bank supplies are limited to the named gear, ammunition, food, spell runes and named consumables; extra shop bank slots are purchased only as needed. Prayer points are granted; unlisted pets, Astrology and course boosts are removed.; strict idle configuration). Clear eligibility unresolved: named setup is incomplete. No repeat-clear rate established.
  - **Planner:** Timed roadmap complete; no settled dungeon-clear credit shown.
  - **coverage:** The named familiar pair or other requested effect is not represented; do not certify the substituted setup.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; The plain Potato reward or ordinary planting modifiers are not established; recheck them before projecting a harvest. Further Farming projection needs an unchanged setup and funded seed replacement; recheck after any gear, pet, pool-spending or plot change.; Woodcutting: the rate used by the action crossing Normal Tree mastery 10 is not verified.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Hardcore: Post-God Gust Agility** ([state 720](./part-10.md#state-720); fresh; Hardcore; Auto Eat 3; HP level 74; combat 99, Magic 99, Prayer 99, Slayer 99; owned gear Glacia_God_Helmet Glacia_God_Platebody Glacia_God_Platelegs Glacia_God_Boots Glacia_God_Gloves Fire_Cape Elite_Amulet_of_Magic Silver_Diamond_Ring Magic_Wand_Elite Rune_Shield_T_G; prayers Mystic_Mastery Augury; spell Gust; course 50; pet none; potion none; pair Witch + Yak; Volcanic clears 100; Air clears 100. All named gear is granted conditionally, not obtained by a claimed route. Bank supplies are limited to the named gear, ammunition, food, spell runes and named consumables; extra shop bank slots are purchased only as needed. Prayer points are granted; unlisted pets, Astrology and course boosts are removed.; strict idle configuration). Clear eligibility unresolved: named setup is incomplete. No repeat-clear rate established.
  - **Planner:** Timed roadmap complete; no settled dungeon-clear credit shown.
  - **coverage:** The named familiar pair or other requested effect is not represented; do not certify the substituted setup.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; The plain Potato reward or ordinary planting modifiers are not established; recheck them before projecting a harvest. Further Farming projection needs an unchanged setup and funded seed replacement; recheck after any gear, pet, pool-spending or plot change.; Woodcutting: the rate used by the action crossing Normal Tree mastery 10 is not verified.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Hardcore: Cloudburst no Agility** ([state 721](./part-10.md#state-721); fresh; Hardcore; Auto Eat 3; HP level 90; combat 99, Magic 99, Prayer 99, Slayer 99; owned gear Glacia_God_Helmet Glacia_God_Platebody Glacia_God_Platelegs Glacia_God_Boots Glacia_God_Gloves Fire_Cape Elite_Amulet_of_Magic Silver_Diamond_Ring Cloudburst_Staff; prayers Mystic_Mastery Augury; spell WaterSurge; course none; pet none; potion none; pair Witch + Yak; Volcanic clears 100; Air clears 100. All named gear is granted conditionally, not obtained by a claimed route. Bank supplies are limited to the named gear, ammunition, food, spell runes and named consumables; extra shop bank slots are purchased only as needed. Prayer points are granted; unlisted pets, Astrology and course boosts are removed.; strict idle configuration). Clear eligibility unresolved: named setup is incomplete. No repeat-clear rate established.
  - **Planner:** Timed roadmap complete; no settled dungeon-clear credit shown.
  - **coverage:** The named familiar pair or other requested effect is not represented; do not certify the substituted setup.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; The plain Potato reward or ordinary planting modifiers are not established; recheck them before projecting a harvest. Further Farming projection needs an unchanged setup and funded seed replacement; recheck after any gear, pet, pool-spending or plot change.; Woodcutting: the rate used by the action crossing Normal Tree mastery 10 is not verified.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Hardcore: Cloudburst Agility** ([state 722](./part-10.md#state-722); fresh; Hardcore; Auto Eat 3; HP level 83; combat 99, Magic 99, Prayer 99, Slayer 99; owned gear Glacia_God_Helmet Glacia_God_Platebody Glacia_God_Platelegs Glacia_God_Boots Glacia_God_Gloves Fire_Cape Elite_Amulet_of_Magic Silver_Diamond_Ring Cloudburst_Staff; prayers Mystic_Mastery Augury; spell WaterSurge; course 50; pet none; potion none; pair Witch + Yak; Volcanic clears 100; Air clears 100. All named gear is granted conditionally, not obtained by a claimed route. Bank supplies are limited to the named gear, ammunition, food, spell runes and named consumables; extra shop bank slots are purchased only as needed. Prayer points are granted; unlisted pets, Astrology and course boosts are removed.; strict idle configuration). Clear eligibility unresolved: named setup is incomplete. No repeat-clear rate established.
  - **Planner:** Timed roadmap complete; no settled dungeon-clear credit shown.
  - **coverage:** The named familiar pair or other requested effect is not represented; do not certify the substituted setup.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; The plain Potato reward or ordinary planting modifiers are not established; recheck them before projecting a harvest. Further Farming projection needs an unchanged setup and funded seed replacement; recheck after any gear, pet, pool-spending or plot change.; Woodcutting: the rate used by the action crossing Normal Tree mastery 10 is not verified.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Hardcore: Post-God melee no Agility** ([state 723](./part-10.md#state-723); fresh; Hardcore; Auto Eat 3; HP level 94; combat 99, Magic 99, Prayer 99, Slayer 99; owned gear Terran_God_Helmet Terran_God_Platebody Terran_God_Platelegs Terran_God_Boots Terran_God_Gloves Fire_Cape Elite_Amulet_of_Defence Silver_Diamond_Ring Sunset_Rapier Ancient_Shield_T_G; prayers Stone_Skin Piety; spell none; course none; pet none; potion none; pair Witch + Yak; Volcanic clears 100; Air clears 0. All named gear is granted conditionally, not obtained by a claimed route. Bank supplies are limited to the named gear, ammunition, food, spell runes and named consumables; extra shop bank slots are purchased only as needed. Prayer points are granted; unlisted pets, Astrology and course boosts are removed.; strict idle configuration). Clear eligibility unresolved: named setup is incomplete. No repeat-clear rate established.
  - **Planner:** Timed roadmap complete; no settled dungeon-clear credit shown.
  - **coverage:** The named familiar pair or other requested effect is not represented; do not certify the substituted setup.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; The plain Potato reward or ordinary planting modifiers are not established; recheck them before projecting a harvest. Further Farming projection needs an unchanged setup and funded seed replacement; recheck after any gear, pet, pool-spending or plot change.; Woodcutting: the rate used by the action crossing Normal Tree mastery 10 is not verified.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Hardcore: Post-God melee Agility** ([state 724](./part-10.md#state-724); fresh; Hardcore; Auto Eat 3; HP level 87; combat 99, Magic 99, Prayer 99, Slayer 99; owned gear Terran_God_Helmet Terran_God_Platebody Terran_God_Platelegs Terran_God_Boots Terran_God_Gloves Fire_Cape Elite_Amulet_of_Defence Silver_Diamond_Ring Sunset_Rapier Ancient_Shield_T_G; prayers Stone_Skin Piety; spell none; course 50; pet none; potion none; pair Witch + Yak; Volcanic clears 100; Air clears 0. All named gear is granted conditionally, not obtained by a claimed route. Bank supplies are limited to the named gear, ammunition, food, spell runes and named consumables; extra shop bank slots are purchased only as needed. Prayer points are granted; unlisted pets, Astrology and course boosts are removed.; strict idle configuration). Clear eligibility unresolved: named setup is incomplete. No repeat-clear rate established.
  - **Planner:** Timed roadmap complete; no settled dungeon-clear credit shown.
  - **coverage:** The named familiar pair or other requested effect is not represented; do not certify the substituted setup.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; The plain Potato reward or ordinary planting modifiers are not established; recheck them before projecting a harvest. Further Farming projection needs an unchanged setup and funded seed replacement; recheck after any gear, pet, pool-spending or plot change.; Woodcutting: the rate used by the action crossing Normal Tree mastery 10 is not verified.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="infernal-stronghold-guide--hazards"></a>

#### infernal-stronghold-guide:hazards

**Goals and hazards.** At 100 Volcanic clears, first Infernal Cape; ten cores for task and claw, 100 for Stronghold of Dragons. Malcs stun raises damage and multi-hit claws require early eating.

**Inputs:** The snapshot is fixed and the source advice is a hypothesis, not verified mechanics.

**Output:** Current-save eligibility, comparable time, safety and upkeep where representable.. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight, evaluateDetailedDungeonClear; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab

<!-- evidence infernal-stronghold-guide:hazards e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855 -->

**Evidence:** combat-and-drops-mechanics.md § Combat Rate & Idle-Safety Formulas; combat-status-effects.md § Stun, Freeze and Sleep

**Not modeled:** The simulator approximates special attacks but does not replay player input, consecutive hit timing or the full task and equipment progression. Never use its average clear as a proof of manual survival.

<a id="infernal-stronghold-guide--relic-pre-god"></a>

#### infernal-stronghold-guide:relic-pre-god

**Ancient Relics • pre-God manual melee and magic.** Cap 90; Adamant or Rune and Ancient Claw manual, about 14 min and 790/690 Lobster; Adept/Expert Slicing Winds about 11/9 min and 690/520 Lobster.

**Inputs:** The snapshot is fixed and the source advice is a hypothesis, not verified mechanics.

**Output:** Current-save eligibility, comparable time, safety and upkeep where representable.. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight, evaluateDetailedDungeonClear; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab

<!-- evidence infernal-stronghold-guide:relic-pre-god e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855 -->

**Evidence:** combat-and-drops-mechanics.md § Combat Rate & Idle-Safety Formulas; combat-status-effects.md § Stun, Freeze and Sleep

**Not modeled:** The source describes Ancient Relics combat caps, its special unlock order and manual eating. The Base Game save model cannot represent that mode or replay interruptible eating. Translate only complete builds to a separately declared Standard/Hardcore conditional setup; do not label it a faithful Relics run.

<a id="infernal-stronghold-guide--relic-post-god-magic"></a>

#### infernal-stronghold-guide:relic-post-god-magic

**Ancient Relics • post-God magic idle.** Glacia Frostbite wand ~3.6 min/49 Lobster, Gust ~30 seconds slower; Cloudburst Water Surge ~2.8 min/56 Lobster only with the stated relic or Agility/pet/FEZ survival combination.

**Inputs:** The snapshot is fixed and the source advice is a hypothesis, not verified mechanics.

**Output:** Current-save eligibility, comparable time, safety and upkeep where representable.. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight, evaluateDetailedDungeonClear; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab

<!-- evidence infernal-stronghold-guide:relic-post-god-magic e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855 -->

**Evidence:** combat-and-drops-mechanics.md § Combat Rate & Idle-Safety Formulas; combat-status-effects.md § Stun, Freeze and Sleep

**Not modeled:** Glacia, spells and basic kill math are in the Base Game catalog, but the source depends on named two-familiar synergies and a special relic or jointly required Agility plus pet/item. The current component loadout cannot represent the complete synergy and active setup.

- **Excluded: Ancient Relics progression rules; Adventure.** Relic bonuses, cap increases, dungeon order imposed by caps and Adventure unlock prices do not apply to Standard/Hardcore. Reusable manual sets and explicitly shared idle sets are separate probes.

### [Cult Grounds/Guide · revision 86489](https://wiki.melvoridle.com/index.php?title=Cult_Grounds/Guide&oldid=86489)

[cult-grounds-guide](../strategies/cult-grounds-guide.md). Version not stated; Atlas of Discovery.

<a id="cult-grounds-guide--basic"></a>

#### cult-grounds-guide:basic

**Standard: bootstrap barrier gear.** Potion requirement at HP 111 and below without Shade set; upgrade cheapest Aeris piece from Exalted Shards, Gems and 2,000 imbued bars in each dust step.

**Inputs:** The snapshot is fixed and the source advice is a hypothesis, not verified mechanics.

**Output:** Current-save eligibility, comparable time, safety and upkeep where representable.. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight, evaluateDetailedDungeonClear; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab

<!-- evidence cult-grounds-guide:basic e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855 -->

**Evidence:** combat-and-drops-mechanics.md § Combat Rate & Idle-Safety Formulas; combat-status-effects.md § Stun, Freeze and Sleep

**Not modeled:** The pinned capture has only melvorD/melvorF dungeons and monsters; this Atlas Barrier encounter, barrier damage, familiar pairs, expansion gear and POIs are missing. The actual dungeon and full setup must be captured and modeled before deriving safety or a rate; no substitute is valid.

<a id="cult-grounds-guide--dust"></a>

#### cult-grounds-guide:dust

**Standard: Cult Imp vs. Cult Member dust farming.** With Big ol Ron compare Cult Imp against Cult Member; source estimates 2,400–5,200 dust/hour for two Imp setups.

**Inputs:** The snapshot is fixed and the source advice is a hypothesis, not verified mechanics.

**Output:** Current-save eligibility, comparable time, safety and upkeep where representable.. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight, evaluateDetailedDungeonClear; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab

<!-- evidence cult-grounds-guide:dust e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855 -->

**Evidence:** combat-and-drops-mechanics.md § Combat Rate & Idle-Safety Formulas; combat-status-effects.md § Stun, Freeze and Sleep

**Not modeled:** The pinned capture has only melvorD/melvorF dungeons and monsters; this Atlas Barrier encounter, barrier damage, familiar pairs, expansion gear and POIs are missing. The actual dungeon and full setup must be captured and modeled before deriving safety or a rate; no substitute is valid.

<a id="cult-grounds-guide--endgame"></a>

#### cult-grounds-guide:endgame

**Standard: endgame ranged chest farming.** Two distinct endgame ranged setups have equal chests/hour; swapping Weakness Exploiter for Ancient Infernal Cape costs about 0.3 chest/hour.

**Inputs:** The snapshot is fixed and the source advice is a hypothesis, not verified mechanics.

**Output:** Current-save eligibility, comparable time, safety and upkeep where representable.. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight, evaluateDetailedDungeonClear; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab

<!-- evidence cult-grounds-guide:endgame e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855 -->

**Evidence:** combat-and-drops-mechanics.md § Combat Rate & Idle-Safety Formulas; combat-status-effects.md § Stun, Freeze and Sleep

**Not modeled:** The pinned capture has only melvorD/melvorF dungeons and monsters; this Atlas Barrier encounter, barrier damage, familiar pairs, expansion gear and POIs are missing. The actual dungeon and full setup must be captured and modeled before deriving safety or a rate; no substitute is valid.

<a id="cult-grounds-guide--relic"></a>

#### cult-grounds-guide:relic

**Ancient Relics: pre-God manual and post-God idle.** Pre-God 33 min/2,450 Lobster/850 tablets and alternative weapon/pair; post-God four crossbow/pair combinations.

**Inputs:** The snapshot is fixed and the source advice is a hypothesis, not verified mechanics.

**Output:** Current-save eligibility, comparable time, safety and upkeep where representable.. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight, evaluateDetailedDungeonClear; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab

<!-- evidence cult-grounds-guide:relic e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855 -->

**Evidence:** combat-and-drops-mechanics.md § Combat Rate & Idle-Safety Formulas; combat-status-effects.md § Stun, Freeze and Sleep

**Not modeled:** The pinned capture has only melvorD/melvorF dungeons and monsters; this Atlas Barrier encounter, barrier damage, familiar pairs, expansion gear and POIs are missing. The actual dungeon and full setup must be captured and modeled before deriving safety or a rate; no substitute is valid.

- **Excluded: Ancient Relics progression rules; Adventure.** Relic bonuses, cap increases, dungeon order imposed by caps and Adventure unlock prices do not apply to Standard/Hardcore. Reusable manual sets and explicitly shared idle sets are separate probes.

