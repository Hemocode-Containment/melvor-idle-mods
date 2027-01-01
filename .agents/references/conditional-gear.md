# Conditional Combat Gear (v1.3.1)

Read this file when modeling base-game equipment whose effect applies only under a condition.

The [Combat Passive Slot](https://wiki.melvoridle.com/w/Combat_Passive_Slot) grants passive effects, including modifiers whose conditions are met, but no equipment stats. In [GameData](https://wiki.melvoridle.com/w/Module:GameData/data), `equipmentSlots[].providesEquipStats` is `false` for `melvorD:Passive` and `true` for `melvorD:Gloves`. Thus [Spiked Shell Gloves](https://wiki.melvoridle.com/w/Spiked_Shell_Gloves) keep their 10% Bleed ignore chance in Passive but lose their 8% armour damage reduction. [Guardian Amulet](https://wiki.melvoridle.com/w/Guardian_Amulet) keeps its 5% damage reduction from its `modifiers.flatResistance` ([GameData/data2](https://wiki.melvoridle.com/w/Module:GameData/data2), `items[melvorF:Guardian_Amulet]`).

[Wasteful Ring](https://wiki.melvoridle.com/index.php?title=Wasteful_Ring&oldid=59682) has a passive `+5%` Auto Eat Threshold and `-25%` Auto Eat Efficiency in either the Ring or Passive slot. These modifiers apply while equipped, not while merely owned; virtual swaps must replace the active equipment's contribution rather than retaining or counting it twice.

| Item | Condition | Effect | Model |
| --- | --- | --- | --- |
| `Ancient_Sword` | HP below 100% | `-20%` damage (cancels its `+20%`) | always met in combat |
| `Guardian_Amulet` | HP below 50% | extra damage reduction and slower attacks | never met (auto-eat keeps HP higher) |
| `Gold_Sapphire_Necklace` | melee vs ranged | `+1%` damage reduction | per fight |
| `Gold_Emerald_Necklace` | ranged vs magic | `+1%` damage reduction | per fight |
| `Gold_Diamond_Necklace` | magic vs melee | `+1%` damage reduction | per fight |
| `Elder_Crown` | Normal damage | `-100 ms` attack interval, `+10%` lifesteal (and bleed lifesteal) | always |
| `Sand_Treaders` | Normal damage | `-100 ms` attack interval | always |
| `Knights_Defender` | melee and Normal damage | `-100 ms` attack interval, `+7` melee defence, `-3%` damage reduction | melee loadouts |

For random-style enemies, idle safety uses the highest incoming hit across the three styles. Each style includes only its matching necklace bonus, combined with other resistance modifiers before clamping.

`Looter_Pouch`, `Monster_Hunter_Scroll`, `Slayer_Harvest_Scroll` (Normal damage) and `Crown_of_Rhaelyx` (stone in bank) are read from the save's live modifiers.

Source: wiki `Module:GameData/data2` item definitions.

## Enhancement slots and special attack styles

The three Enhancement slots are Base Game equipment slots with no separate slot-unlock requirements ([v1.3 changelog — Equipment Slots](https://wiki.melvoridle.com/w/V1.3#Equipment_Slots), `Module:GameData/data.equipmentSlots`). In [Strongholds — Enhancements](https://wiki.melvoridle.com/w/Strongholds#Enhancements), each Standard or Augmented Enhancement occupies the matching numbered slot; a Superior Enhancement may occupy any one of the three. The Superior items exclude Standard and Augmented items from the same stronghold (`Module:GameData/data2.items[].validSlots` and `cantEquipWith`). The estimator uses owned Enhancements in both loadout modes; it does not assume future Stronghold rewards or fill multiple slots with one owned ID.

The Ring of Barrage's `BarragePlayer` requires Ranged and the Ring of Spirit Power's `SpiritPower` requires Magic. The restriction belongs to the attack, not the ring (`Module:GameData/data3.attacks[].attackTypes`).
