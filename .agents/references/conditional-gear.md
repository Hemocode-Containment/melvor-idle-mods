# Conditional Combat Gear (v1.3.1)

Read this file when modeling base-game equipment whose effect applies only under a condition.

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
