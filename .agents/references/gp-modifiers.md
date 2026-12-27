# GP Modifiers (v1.3.1)

- `+X% Global GP (except Item Sales)` does not change the sale value of ores, gems, fish, ammunition or loot.
- Agility and Thieving apply global and skill GP percentages, round down, then add `flatCurrencyGain`. For example, a 100 GP obstacle with +100% GP and +10 flat GP pays 210 GP.
- Thieving adds `flatThievingCurrencyGain` **before** the percentages. `minThievingCurrencyGain` raises the low end of the roll. Both use `currency.modQuery` alone.
- Thieving includes the NPC when querying `currencyGain` and `flatCurrencyGain`. NPC mastery increases `currencyGain`.
- Item doubling rolls once per pickpocket and multiplies the items received. The model treats pickpocketed GP and the `Leprechaun + Monkey` auto-sale as unaffected (the wiki states this outright only for the auto-sale).

Sources: wiki `Thieving` (Loot, Item Doubling), `Thieving/Boosts` (Currency Boosts), `Money_Making/Thieving_with_Leprechaun_+_Monkey_Synergy`; v1.3.1 client `Thieving.getMinCurrencyRoll`, `Thieving.modifyCurrencyReward`, and `Skill.modifyCurrencyReward`.
