# Static Item & Skill Reference (Melvor Idle v1.3.1)

Read this file when interpreting item roles, Archaeology Museum mechanics, or skill-level requirements without querying the wiki.

## Archaeology & Grand Museum (`melvorAoD`)

- **Donation vs. Generic Artefacts**:
  - Unique artefacts should be donated once to the Museum (`skills.melvorAoD:Archaeology.skillSpecific.museum.donated`).
  - Generic artefacts (e.g., \`melvorAoD:Giant_Clay_Pot\`, \`melvorAoD:Crumbled_Artefact\`) can be donated/converted into \`melvorAoD:Museum_Token\`s once logged — **caveat**: never dump \`melvorAoD:Giant_Clay_Pot\` while AoD Farming plots remain locked (\`1,340\` needed total; see [farming.md](./farming.md)), and never dump \`melvorAoD:Crumbled_Artefact\` while \`melvorAoD:AoD4\` is open (\`200\` needed; see [township-tasks.md](./township-tasks.md)).
  - **Upgraded artefacts vs. raw artefacts**: Crafted/upgraded items like \`melvorAoD:Fishing_Net\` (upgraded from 10× \`melvorAoD:Torn_Fishing_Net\` via \`bank.itemUpgrades\`) may carry \`category: "Archaeology"\` with \`item.isArtefact === false\`. Only items where \`item.isArtefact\` (or dig-site \`artefactLocationCache\`) is true belong in the Museum; \`museum.donatedItems\` and \`museum.isItemDonated(item)\` track \`Torn_Fishing_Net\`, not \`Fishing_Net\`.
  - **Lock caveat**: Locked bank items are excluded from Museum donation/conversion until unlocked.
- **Museum milestone thresholds** tracked in `museum.items`:
  `10, 20, 25, 30, 40, 50, 60, 70, 75, 80, 90, 100, 110, 120, 125, 130, 140, 150, 160, 170, 175, 180, 190, 200, 210, 220, 230, 240, 250, 260, 271`.
- **Dig Site progression**: `Old_Village` → `Ancient_Market` (unlocked via Large Artefact `Torn_Chart`).
- **Astrology constellation `melvorAoD:Nysa`**: provides Cartography/Archaeology buffs (survey interval, XP).

## Equipment Tier Requirements (Base Game)

- **Melee / Armour**: Bronze (Lv 1), Iron (Lv 1), Steel (Lv 10), Black (Lv 10), Mithril (Lv 20), Adamant (Lv 30), Rune (Lv 40), Dragon (Lv 60).
- **Ranged (Crossbows & Arrows)**: Adamant Crossbow / Adamant Arrows (Lv 40 Ranged), Rune Arrows (Lv 50 Ranged), Dragon Arrows (Lv 60 Ranged).
- **Skill / Utility items**:
  - `melvorD:Circlet_of_Rhaelyx` + `melvorD:Jewel_of_Rhaelyx` → `Crown_of_Rhaelyx` (rare skilling drop; keep).
  - `melvorD:Signet_Ring_Half_A` (skilling) + `Signet_Ring_Half_B` (combat) → `Aorpheats_Signet_Ring` (keep).
  - `melvorF:Chapeau_Noir`, `melvorF:Thievers_Cape`, `melvorF:Boots_Of_Stealth`, `melvorF:Fine_Coinpurse`, `melvorF:Golbin_Mask` (Thieving utility; keep).

## Shop-Buyable & Openable Items

- **Shop-buyable Cooking staples**: `melvorD:Bag_of_Flour`, `melvorD:Cream` (infinite in Shop for GP).
- **Openable containers (can drop multiple new item IDs)**: `melvorD:Bird_Nest`, `melvorAoD:Trader_Crate`, `melvorF:Bobbys_Pocket`, `melvorF:Herb_Sack`, `melvorAoD:Bag_of_Coal`, `melvorAoD:Bag_of_Shards`, `melvorAoD:Small_Lockbox`, `melvorAoD:Old_Pirate_Treasure`.
- **Farming/Herblore pairings**: `melvorD:Strawberries` are used in `Gentle_Hands_Potion` (Thieving); `melvorD:Snape_Grass` and herbs feed Herblore potions.
