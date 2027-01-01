# Fishing Area Requirements and Special Drops (v1.3.1)

Verified live against Melvor Idle `v1.3.1` (`game.fishing.areas.allObjects`, `game.fishing.specialItemTables`, and `node_modules/melvor-idle-mod-dts/src/gameTypes/fishing.d.ts`).

## Fishing Areas

| Area ID | Area Name | Realm | Requirement | Fish (`itemId: level`) |
| --- | --- | --- | --- | --- |
| `melvorD:ShallowShores` | Shallow Shores | `melvorD:Melvor` | None | `Raw_Shrimp: 1`, `Raw_Lobster: 40`, `Raw_Crab: 60` |
| `melvorD:ShrapnelRiver` | Shrapnel River | `melvorD:Melvor` | None | `Raw_Sardine: 5`, `Raw_Herring: 10`, `Raw_Carp: 65` |
| `melvorD:TrenchOfDespair` | Trench of Despair | `melvorD:Melvor` | None | `Raw_Blowfish: 8`, `Raw_Poison_Fish: 30`, `Raw_Anglerfish: 50`, `Raw_Cave_Fish: 75` |
| `melvorD:LemvorPier` | Lemvor Pier | `melvorD:Melvor` | None | `Raw_Trout: 20`, `Raw_Salmon: 35`, `Raw_Fanfish: 55` |
| `melvorD:OpenWaters` | Open Waters | `melvorD:Melvor` | None | `Raw_Swordfish: 50`, `Raw_Manta_Ray: 85` |
| `melvorD:BarrenOcean` | Barren Ocean | `melvorD:Melvor` | None | `Raw_Shark: 70`, `Raw_Whale: 95` |
| `melvorD:BarbarianFishing` | Barbarian Fishing | `melvorD:Melvor` | `requiredItem`: `melvorD:Barbarian_Gloves` (`EquipmentItem`, slot `melvorD:Gloves`) | `Leaping_Trout: 20`, `Leaping_Salmon: 35`, `Leaping_Broad_Fish: 70` |
| `melvorD:SecretArea` | Secret Area | `melvorD:Melvor` | `isSecret: true` (`game.fishing.secretAreaUnlocked === false` until `melvorD:Message_In_A_Bottle` is read) | `Raw_Seahorse: 15`, `Raw_Skeleton_Fish: 45`, `Raw_Magic_Fish: 80` |
| `melvorAoD:FishermansEnclave` | Fisherman's Enclave | `melvorD:Melvor` | `poiRequirement` (Cartography POI discovery; no item) | `Raw_Mackerel: 20`, `Raw_Halibut: 40`, `Raw_Tilapia: 75` |

## Secret Area Unlock & Special Drop Weights

- **Secret Area unlock item**: `melvorD:Message_In_A_Bottle` (`ReadableItem`, `category: "Fishing"`, `type: "Special"`). Reading it calls `game.fishing.unlockSecretArea()`, which sets `game.fishing.secretAreaUnlocked = true`.
- [Fishing Areas (v1.3.1)](https://wiki.melvoridle.com/w/Fishing#Fishing_Areas) requires **reading** the Bottle in the Bank and **wearing** the Barbarian Gloves. A discovery count or banked Bottle does not prove it was read. Selling it after reading does not revoke access. Gloves in the Bank or an inactive equipment set do not count as worn.
- [Junk and Special](https://wiki.melvoridle.com/w/Fishing#Junk): junk grants 1 Fishing XP, while a special grants the intended fish's Fishing XP. [Mastery Unlocks](https://wiki.melvoridle.com/w/Fishing#Mastery_Unlocks): level 50 adds 3% special chance, level 65 removes junk for that fish, and the 25% pool checkpoint removes junk in the Melvor Realm.
- [Raw Salmon controls](./fishing-thresholds.md) show that, in the tested setup, mastery 50 shifts three points from junk to special, while pool or mastery 65 suppression moves remaining junk to fish. An action crossing a threshold uses its starting chances. These observations do not establish internal arithmetic order or the behavior with less than 3% positive base junk.
- **Mastery unlock check**: `game.fishing.isMasteryActionUnlocked(fish)` delegates to `this.isBasicSkillRecipeUnlocked(fish)`.
- **Special drop table (`melvorD:Melvor`)**: `Topaz` (2000), `Sapphire` (1600), `Ruby` (1400), `Emerald` (1000), `Diamond` (400), `Treasure_Chest` (250), `Barbarian_Gloves` (50), `Pirates_Lost_Ring` (10), `Message_In_A_Bottle` (10), `Ancient_Ring_Of_Skills` (1), `Ancient_Ring_Of_Mastery` (1).
- **Junk items**: `Old_Boot`, `Old_Hat`, `Seaweed`, `Rusty_Key`, `Shell`, `Rope`, `Glass_Bottle`, `Rubber_Ducky`.
